import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function loadEnvFile(filename) {
  const envPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function loadEnv() {
  loadEnvFile('.env.local');
  loadEnvFile('.env');
}

function parseBooleanEnv(value) {
  if (value === undefined || value === null) return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'require', 'required', 'verify_ca', 'verify_identity'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no', 'disabled', 'off'].includes(normalized)) {
    return false;
  }
  return undefined;
}

function normalizeCaCert(raw) {
  if (!raw || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (trimmed.includes('BEGIN CERTIFICATE')) {
    return trimmed.replace(/\\n/g, '\n');
  }
  try {
    const decoded = Buffer.from(trimmed, 'base64').toString('utf8');
    if (decoded.includes('BEGIN CERTIFICATE')) {
      return decoded;
    }
  } catch {
    // Ignore decode failure
  }
  return trimmed.replace(/\\n/g, '\n');
}

function getConnectionConfig() {
  const rawUrl = (process.env.MYSQL_URL || process.env.DATABASE_URL || '').trim();
  let host = process.env.MYSQL_HOST || '127.0.0.1';
  let port = Number(process.env.MYSQL_PORT || 3306);
  let user = process.env.MYSQL_USER || 'root';
  let password = process.env.MYSQL_PASSWORD || '';
  let database = process.env.MYSQL_DATABASE || 'eyeSpy';
  let urlSslFlag;

  if (rawUrl && /^mysql2?:\/\//i.test(rawUrl)) {
    const parsed = new URL(rawUrl);
    host = decodeURIComponent(parsed.hostname) || host;
    port = parsed.port ? Number(parsed.port) : 3306;
    user = decodeURIComponent(parsed.username) || user;
    password = decodeURIComponent(parsed.password) || '';
    const pathDb = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    if (pathDb) database = pathDb;

    const sslParam =
      parsed.searchParams.get('ssl-mode') ??
      parsed.searchParams.get('sslmode') ??
      parsed.searchParams.get('ssl');
    if (sslParam !== null) {
      urlSslFlag = parseBooleanEnv(sslParam) ?? true;
    }
  }

  const envSslFlag = parseBooleanEnv(process.env.MYSQL_SSL);
  const autoCloudSsl =
    /\.(tidbcloud\.com|aivencloud\.com|psdb\.cloud|db\.ondigitalocean\.com)$/i.test(host);
  const useSsl = envSslFlag ?? urlSslFlag ?? autoCloudSsl;

  let ssl;
  if (useSsl) {
    const ca = normalizeCaCert(process.env.MYSQL_CA_CERT);
    const explicitReject = parseBooleanEnv(process.env.MYSQL_SSL_REJECT_UNAUTHORIZED);
    const trustedPublicCa = /\.(tidbcloud\.com|psdb\.cloud)$/i.test(host);
    const rejectUnauthorized = explicitReject ?? (Boolean(ca) || trustedPublicCa);
    ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized,
      ...(ca ? { ca } : {}),
    };
  }

  return { host, port, user, password, database, ssl };
}

function stripDatabaseDirectives(sql) {
  return sql
    .replace(/^\s*CREATE\s+DATABASE\s+IF\s+NOT\s+EXISTS[\s\S]*?;\s*$/gim, '')
    .replace(/^\s*USE\s+`?eyeSpy`?\s*;\s*$/gim, '');
}

async function openTargetConnection(cfg) {
  const baseOptions = {
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    ...(cfg.ssl ? { ssl: cfg.ssl } : {}),
    multipleStatements: true,
    connectTimeout: 15000,
  };

  try {
    return await mysql.createConnection({ ...baseOptions, database: cfg.database });
  } catch (err) {
    if (err && (err.code === 'ER_BAD_DB_ERROR' || err.errno === 1049)) {
      const adminConn = await mysql.createConnection(baseOptions);
      try {
        await adminConn.query(
          `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
        );
      } finally {
        await adminConn.end();
      }
      return await mysql.createConnection({ ...baseOptions, database: cfg.database });
    }
    throw err;
  }
}

async function ensureColumns(conn, database) {
  const checks = [
    {
      table: 'laporan_kejahatan',
      column: 'sumber_referensi',
      ddl: 'ALTER TABLE `laporan_kejahatan` ADD COLUMN `sumber_referensi` VARCHAR(255) DEFAULT NULL AFTER `pelapor`',
    },
    {
      table: 'laporan_kejahatan',
      column: 'cctv_camera_id',
      ddl: 'ALTER TABLE `laporan_kejahatan` ADD COLUMN `cctv_camera_id` VARCHAR(64) DEFAULT NULL AFTER `sumber_referensi`',
    },
  ];

  for (const item of checks) {
    const [rows] = await conn.query(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [database, item.table, item.column]
    );
    if (Number(rows[0]?.cnt ?? 0) === 0) {
      await conn.query(item.ddl);
      console.log(`+ Added column ${item.table}.${item.column}`);
    }
  }
}

async function applySqlFile(conn, file) {
  const sql = stripDatabaseDirectives(fs.readFileSync(path.resolve(process.cwd(), file), 'utf8'));
  await conn.query(sql);
  console.log(`✓ Applied ${file}`);
}

async function main() {
  loadEnv();

  // The 2024–2026 seed empties its tables first. This flag leaves it out, so an existing
  // database gets the 2021–2023 data and keeps everything else, citizen reports included.
  const addOnly = process.argv.includes('--add-2021-2023');

  const cfg = getConnectionConfig();
  console.log(`→ Connecting to MySQL ${cfg.host}:${cfg.port}/${cfg.database} (SSL: ${cfg.ssl ? 'on' : 'off'})`);

  const conn = await openTargetConnection(cfg);

  try {
    await applySqlFile(conn, 'database/schema.sql');
    await ensureColumns(conn, cfg.database);

    if (!addOnly) await applySqlFile(conn, 'database/seed-real-diy-2024-2026.sql');
    await applySqlFile(conn, 'database/seed-real-diy-2021-2023.sql');

    // Summaries written before this data existed would otherwise be shown for up to six hours.
    await conn.query('DELETE FROM ai_summary_cache');

    const [[counts]] = await conn.query(`
      SELECT
        (SELECT COUNT(*) FROM tempat) AS tempat_count,
        (SELECT COUNT(*) FROM jenis_kejahatan) AS jenis_count,
        (SELECT COUNT(*) FROM laporan_kejahatan) AS laporan_count,
        (SELECT COUNT(*) FROM statistik_polda_diy) AS stat_polda_count,
        (SELECT COUNT(*) FROM statistik_wilayah) AS stat_wilayah_count,
        (SELECT COUNT(*) FROM cctv_camera) AS cctv_count
    `);
    console.log('✓ Verification counts:', counts);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Database setup failed:', err);
  process.exit(1);
});
