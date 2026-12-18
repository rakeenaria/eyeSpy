import mysql, { type Pool, type PoolOptions } from 'mysql2/promise';

const globalForDb = globalThis as unknown as {
  eyeSpyPool?: Pool;
};

function parseBooleanEnv(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim().toLowerCase();
  if (['1', 'true', 'yes', 'require', 'required', 'verify_ca', 'verify_identity'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no', 'disabled', 'off'].includes(normalized)) {
    return false;
  }
  return undefined;
}

function normalizeCaCert(raw: string | undefined): string | undefined {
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
    // Fall back to raw value
  }
  return trimmed.replace(/\\n/g, '\n');
}

function buildPoolConfig(): PoolOptions {
  const rawUrl = (process.env.MYSQL_URL || process.env.DATABASE_URL || '').trim();
  let host = process.env.MYSQL_HOST || '127.0.0.1';
  let port = Number(process.env.MYSQL_PORT || 3306);
  let user = process.env.MYSQL_USER || 'root';
  let password = process.env.MYSQL_PASSWORD || '';
  let database = process.env.MYSQL_DATABASE || 'eyeSpy';
  let urlSslFlag: boolean | undefined;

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

  let ssl: PoolOptions['ssl'];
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

  return {
    host,
    port,
    user,
    password,
    database,
    ...(ssl ? { ssl } : {}),
    waitForConnections: true,
    connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 5),
    queueLimit: 0,
    connectTimeout: 15000,
    enableKeepAlive: true,
    charset: 'utf8mb4',
    dateStrings: true,
  };
}

export function getDbPool(): Pool {
  if (!globalForDb.eyeSpyPool) {
    globalForDb.eyeSpyPool = mysql.createPool(buildPoolConfig());
  }
  return globalForDb.eyeSpyPool;
}
