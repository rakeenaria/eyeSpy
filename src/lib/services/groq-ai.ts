import Groq from 'groq-sdk';
import type { RowDataPacket } from 'mysql2/promise';
import { RELEASE_YEARS, totalIncludesTraffic } from '@/lib/data-scope';
import { getDbPool } from '@/lib/db/pool';
import { MONTH_OPTIONS, formatNumber, formatPercent } from '@/lib/format';
import type { ChatMessage, YearFilter } from '@/types/eyespy';

const PRIMARY_MODEL = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
const FALLBACK_MODEL =
  PRIMARY_MODEL === 'qwen/qwen3.8-27b' ? 'openai/gpt-oss-20b' : 'qwen/qwen3.8-27b';

function getGroqClient(): Groq | null {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_groq_api_key_here') return null;
  return new Groq({ apiKey });
}

interface YearTotals {
  tahun: number;
  total: number | null;
  solved: number | null;
  rate: number | null;
  traffic: number | null;
  periode: string;
  sumber: string;
  catatan: string;
}

interface DynamicContext {
  summaryText: string;
  stats: {
    years: YearTotals[];
    regions: { tahun: number; kabupaten: string; polres: string; total: number }[];
    tkpList: { lokasi: string; jumlah: number }[];
  };
}

/** Both prompts carry these, because the figures of different years do not all count the same things. */
const SCOPE_RULES = [
  'Total Polda DIY 2022–2025 memuat kecelakaan lalu lintas (laka lantas), sedangkan total 2021 dan 2026 tidak. JANGAN membandingkan atau menjumlahkan total dari kedua kelompok tahun itu.',
  'Angka per wilayah dan per kategori tahun 2021–2023 berasal dari BPS DIY, sedangkan 2024–2025 dari rilis Polres/Polda. Cara menghitungnya berbeda, jadi JANGAN membandingkan atau menjumlahkan keduanya.',
];

function toYearTotals(row: RowDataPacket): YearTotals {
  const num = (value: unknown) => (value === null || value === undefined ? null : Number(value));
  return {
    tahun: Number(row.tahun),
    total: num(row.crime_total),
    solved: num(row.crime_clearance),
    rate: num(row.clearance_rate),
    traffic: num(row.laka_lantas),
    periode: String(row.periode_label),
    sumber: String(row.sumber_resmi),
    catatan: String(row.catatan ?? ''),
  };
}

function scopeNote(year: number): string {
  return `${totalIncludesTraffic(year) ? 'termasuk' : 'di luar'} kecelakaan lalu lintas`;
}

function describeYearForPrompt(y: YearTotals): string {
  const solved = y.solved !== null ? `, selesai ${formatNumber(y.solved)} (${formatPercent(y.rate)})` : '';
  const traffic = y.traffic !== null ? `, laka lantas ${formatNumber(y.traffic)}` : '';
  return `- Tahun ${y.tahun} (${y.periode}): total ${formatNumber(y.total)} kasus ${scopeNote(y.tahun)}${solved}${traffic} — ${y.sumber}. ${y.catatan}`;
}

/** One line per year with its source, such as "- 2021 (BPS DIY): Polresta Sleman 2.610; ...". */
function linesPerYear(
  rows: RowDataPacket[],
  describe: (row: RowDataPacket) => string,
  releaseLabel: string
): string {
  const byYear = new Map<number, string[]>();
  for (const row of rows) {
    const year = Number(row.tahun);
    byYear.set(year, [...(byYear.get(year) ?? []), describe(row)]);
  }
  return Array.from(byYear, ([year, items]) => {
    const source = RELEASE_YEARS.includes(year) ? releaseLabel : 'BPS DIY';
    return `- ${year} (${source}): ${items.join('; ')}`;
  }).join('\n');
}

const describeRegion = (r: RowDataPacket) =>
  `${r.polres} ${formatNumber(Number(r.total_kasus))}${r.kasus_selesai !== null ? ` (selesai ${formatNumber(Number(r.kasus_selesai))})` : ''}`;

const describeCategory = (r: RowDataPacket) =>
  `${r.nama_jenis} ${formatNumber(Number(r.jumlah))}${RELEASE_YEARS.includes(Number(r.tahun)) ? ` (${r.cakupan})` : ''}`;

async function fetchDatabaseContext(query: string): Promise<DynamicContext> {
  const pool = getDbPool();

  const [officialRows] = await pool.query<RowDataPacket[]>(
    `SELECT tahun, crime_total, crime_clearance, clearance_rate, laka_lantas, periode_label, sumber_resmi, catatan
     FROM statistik_polda_diy ORDER BY tahun ASC`
  );

  const [wilayahRows] = await pool.query<RowDataPacket[]>(
    `SELECT tahun, kabupaten, polres, total_kasus, kasus_selesai
     FROM statistik_wilayah ORDER BY tahun DESC, total_kasus DESC`
  );

  const [kategoriRows] = await pool.query<RowDataPacket[]>(
    `SELECT tahun, nama_jenis, jumlah, cakupan
     FROM statistik_kategori ORDER BY tahun DESC, jumlah DESC`
  );

  const [tkpRows] = await pool.query<RowDataPacket[]>(
    `SELECT lokasi_tkp, jumlah, sumber_resmi FROM statistik_tkp ORDER BY jumlah DESC`
  );

  const [docCountRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM laporan_kejahatan`
  );

  // Targeted retrieval matching user question terms
  const words = query
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)
    .slice(0, 5);

  const specificCases: string[] = [];
  if (words.length > 0) {
    const clauses: string[] = [];
    const params: string[] = [];
    for (const w of words) {
      const like = `%${w}%`;
      clauses.push(
        't.nama_tempat LIKE ?',
        't.kabupaten LIKE ?',
        'jk.nama_jenis LIKE ?',
        'lk.keterangan LIKE ?'
      );
      params.push(like, like, like, like);
    }
    const [matchedRows] = await pool.query<RowDataPacket[]>(
      `SELECT t.nama_tempat, t.kabupaten, jk.nama_jenis, lk.waktu, lk.keterangan, lk.sumber_referensi
       FROM laporan_kejahatan lk
       JOIN tempat t ON lk.tempat_kejadian = t.id_tempat
       JOIN jenis_kejahatan jk ON lk.jenis_kejahatan = jk.id_jenis
       WHERE ${clauses.join(' OR ')}
       ORDER BY lk.waktu DESC
       LIMIT 6`,
      params
    );
    for (const r of matchedRows) {
      specificCases.push(
        `- [${r.waktu}] ${r.nama_tempat} (${r.kabupaten}) | ${r.nama_jenis}: ${String(r.keterangan).slice(0, 140)} (Sumber: ${r.sumber_referensi ?? 'eyeSpy'})`
      );
    }
  }

  const years = officialRows.map(toYearTotals);
  const tkpLines = tkpRows.map((r) => `- ${r.lokasi_tkp}: ${r.jumlah} kasus (${r.sumber_resmi})`);

  let summaryText =
    `1. STATISTIK RESMI TAHUNAN POLDA DIY & PUSIKNAS BARESKRIM POLRI:\n${years.map(describeYearForPrompt).join('\n')}\n\n` +
    `2. JUMLAH KASUS PER WILAYAH POLRES/POLRESTA DIY:\n${linesPerYear(wilayahRows, describeRegion, 'rilis Polres')}\n\n` +
    `3. JUMLAH KASUS PER KATEGORI:\n${linesPerYear(kategoriRows, describeCategory, 'rilis Polda/Polres')}\n\n` +
    `4. LOKASI TKP TERBANYAK POLDA DIY (PUSIKNAS POLRI 2026):\n${tkpLines.join('\n')}\n\n` +
    `5. TOTAL LOG INSIDEN SPESIFIK TERDOKUMENTASI (2021–2026 YTD): ${docCountRows[0]?.total ?? 0} kasus terverifikasi.`;

  if (specificCases.length > 0) {
    summaryText += `\n\n6. KASUS RIIL TERDOKUMENTASI YANG RELEVAN:\n${specificCases.join('\n')}`;
  }

  return {
    summaryText,
    stats: {
      years,
      regions: wilayahRows.map((r) => ({
        tahun: Number(r.tahun),
        kabupaten: String(r.kabupaten),
        polres: String(r.polres),
        total: Number(r.total_kasus),
      })),
      tkpList: tkpRows.map((r) => ({
        lokasi: String(r.lokasi_tkp),
        jumlah: Number(r.jumlah),
      })),
    },
  };
}

function buildLocalChatFallback(query: string, ctx: DynamicContext): string {
  const q = query.toLowerCase();
  const { stats } = ctx;
  // Questions about several years get the overview of all years.
  const askedYears = new Set(q.match(/\b20\d{2}\b/g));
  const askedYear = askedYears.size === 1 ? Number([...askedYears][0]) : 0;

  if (q.includes('tkp') || q.includes('lokasi') || q.includes('jalan') || q.includes('rawan')) {
    const list = stats.tkpList
      .map((t, i) => `${i + 1}. **${t.lokasi}**: ${t.jumlah} kasus (Pusiknas Polri 2026)`)
      .join('\n');
    return `### Lokasi TKP Dominan Polda DIY (Pusiknas 2026)\n${list}\n\nBerdasarkan analisis Pusiknas Polri, jam paling rawan secara umum berada pada rentang **18:00–21:59 WIB** dan dini hari untuk kejahatan jalanan.`;
  }

  if (
    q.includes('sleman') ||
    q.includes('bantul') ||
    q.includes('kulon') ||
    q.includes('gunung') ||
    q.includes('wilayah')
  ) {
    const regionYears = stats.regions.map((r) => r.tahun);
    const year = regionYears.includes(askedYear) ? askedYear : Math.max(...regionYears);
    const list = stats.regions
      .filter((r) => r.tahun === year)
      .map((r, i) => `${i + 1}. **${r.polres} (${r.kabupaten})**: ${formatNumber(r.total)} perkara`)
      .join('\n');
    const total = stats.years.find((y) => y.tahun === year);
    const closing = !RELEASE_YEARS.includes(year)
      ? 'BPS menghitung dengan cara yang berbeda dari rilis Polres 2024–2025, jadi kedua data itu tidak bisa dibandingkan langsung.'
      : total
        ? `Secara regional, Polda DIY mencatat **${formatNumber(total.total)} kasus** sepanjang ${year} (${scopeNote(year)}) dengan tingkat penyelesaian **${formatPercent(total.rate)}**.`
        : '';
    const intro =
      askedYear && askedYear !== year
        ? `Data wilayah tahun ${askedYear} belum tersedia. Berikut data tahun ${year}.\n\n`
        : '';
    return `${intro}### Sebaran Kriminalitas per Polres DIY (${RELEASE_YEARS.includes(year) ? 'Rilis Resmi' : 'Data BPS'} ${year})\n${list}\n\n${closing}`;
  }

  const asked = stats.years.find((y) => y.tahun === askedYear);
  if (asked) {
    return [
      `### Data Resmi Kriminalitas DIY ${asked.tahun}`,
      `- **Total:** ${formatNumber(asked.total)} kasus (${scopeNote(asked.tahun)}).`,
      asked.solved !== null
        ? `- **Penyelesaian:** ${formatPercent(asked.rate)} (${formatNumber(asked.solved)} perkara).`
        : '',
      asked.traffic !== null
        ? `- **Kecelakaan lalu lintas:** ${formatNumber(asked.traffic)} kasus.`
        : '',
      asked.catatan ? `- **Catatan:** ${asked.catatan}` : '',
      `- **Sumber:** ${asked.sumber}.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const list = stats.years
    .map((y) => {
      const rate = y.rate !== null ? `, penyelesaian **${formatPercent(y.rate)}**` : '';
      return `- **${y.tahun}:** ${formatNumber(y.total)} kasus ${scopeNote(y.tahun)}${rate}.`;
    })
    .join('\n');
  const intro = askedYear ? `Data tahun ${askedYear} belum tersedia. Berikut data yang ada.\n\n` : '';
  return (
    `${intro}### Ringkasan Data Resmi Kriminalitas DIY\n${list}\n\n` +
    `Angka 2026 berasal dari Pusiknas (1 Januari–7 November). Total yang memuat kecelakaan lalu lintas tidak bisa dibandingkan dengan yang tidak.\n\n` +
    `Tanyakan perbandingan antar-Polres, lokasi TKP terbanyak, atau kasus spesifik di DIY.`
  );
}

async function runGroqChat(
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  maxTokens: number,
  temperature = 0.3
): Promise<{ content: string; model: string } | null> {
  const groq = getGroqClient();
  if (!groq) return null;

  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL]) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      });
      const content = completion.choices[0]?.message?.content?.trim();
      if (content) {
        return { content, model };
      }
    } catch {
      // Fallback to secondary model
    }
  }
  return null;
}

export async function askEyeSpyAssistant(
  userMessage: string,
  history: ChatMessage[]
): Promise<{ reply: string; model: string }> {
  const ctx = await fetchDatabaseContext(userMessage);

  const systemPrompt = [
    'Anda adalah "eyeSpy AI", sistem intelijen dan asisten analitik keamanan publik yang menguasai seluruh data kejahatan di Daerah Istimewa Yogyakarta (DIY).',
    'Seluruh jawaban WAJIB berdasar pada data resmi & arsip kasus terverifikasi eyeSpy berikut:',
    '',
    '=== KONTEKS INTELIJEN KEJAHATAN DIY ===',
    ctx.summaryText,
    '=======================================',
    '',
    'Aturan penulisan:',
    '- Gunakan bahasa Indonesia formal yang ringkas, lugas, dan objektif tanpa emoji.',
    '- Jangan pernah menyebut istilah teknis seperti MySQL atau SQL.',
    '- Jangan mengarang angka di luar data di atas; sebutkan sumber resminya (Polda DIY / Pusiknas Bareskrim Polri / BPS DIY / Polres terkait).',
    ...SCOPE_RULES.map((rule) => `- ${rule}`),
    '- Gunakan format markdown terstruktur (heading ###, poin bernomor atau bullet, dan **tebal** untuk angka kunci).',
  ].join('\n');

  const sanitizedHistory = history
    .slice(-6)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim() !== '')
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 800),
    }));

  const groqResult = await runGroqChat(
    [{ role: 'system', content: systemPrompt }, ...sanitizedHistory, { role: 'user', content: userMessage }],
    700
  );

  if (groqResult) {
    return { reply: groqResult.content, model: groqResult.model };
  }

  return {
    reply: buildLocalChatFallback(userMessage, ctx),
    model: 'database-live-query',
  };
}

function buildMitigationCacheKey(
  year: YearFilter,
  month: number | null,
  region: string | null
): string {
  const monthKey = month ? String(month).padStart(2, '0') : '00';
  const regionKey = region
    ? region.toLowerCase().replace(/[^a-z0-9]+/g, '_')
    : 'all';
  return `mitigasi_v5_${year}_${monthKey}_${regionKey}`;
}

export async function getCachedMitigationSummary(
  year: YearFilter = 'all',
  month: number | null = null,
  region: string | null = null
): Promise<{ content: string; model: string } | null> {
  const pool = getDbPool();
  const cacheKey = buildMitigationCacheKey(year, month, region);

  const [cacheRows] = await pool.query<RowDataPacket[]>(
    `SELECT content, model
     FROM ai_summary_cache
     WHERE cache_key = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 6 HOUR)
     LIMIT 1`,
    [cacheKey]
  );

  if (cacheRows.length > 0 && cacheRows[0].content) {
    return {
      content: String(cacheRows[0].content),
      model: String(cacheRows[0].model ?? 'cached'),
    };
  }
  return null;
}

/** Opening paragraph of the summary that is shown when no AI model answers. */
function describeTotals(years: YearTotals[], yearInt: number | null): string {
  const current = years.find((y) => y.tahun === 2026);
  const pusiknas = current
    ? `Data Pusiknas Bareskrim Polri mencatat **${formatNumber(current.total)} tindak pidana** pada 1 Januari–7 November 2026, dengan kenaikan 6,88% dari September (**436 kasus**) ke Oktober (**466 kasus**).`
    : '';
  if (yearInt === 2026) return pusiknas;

  if (yearInt) {
    const y = years[0];
    if (!y) return `Data resmi tahun ${yearInt} belum tersedia.`;
    const solved =
      y.solved !== null
        ? `, dengan tingkat penyelesaian **${formatPercent(y.rate)}** (${formatNumber(y.solved)} perkara selesai)`
        : '';
    return `Pada ${yearInt}, Polda DIY mencatat **${formatNumber(y.total)} kasus** (${scopeNote(yearInt)})${solved}.`;
  }

  // Only years that count the same things are compared.
  const comparable = years.filter((y) => totalIncludesTraffic(y.tahun) && y.total && y.rate);
  if (comparable.length < 2) return pusiknas;
  const first = comparable[0];
  const last = comparable[comparable.length - 1];
  const direction = (from: number | null, to: number | null) =>
    Number(to) > Number(from) ? 'naik' : Number(to) < Number(from) ? 'turun' : 'tetap';
  return (
    `Total kasus Polda DIY, termasuk kecelakaan lalu lintas, ${direction(first.total, last.total)} dari **${formatNumber(first.total)}** pada ${first.tahun} menjadi **${formatNumber(last.total)}** pada ${last.tahun}. ` +
    `Tingkat penyelesaian perkara ${direction(first.rate, last.rate)} dari **${formatPercent(first.rate)}** menjadi **${formatPercent(last.rate)}**. ${pusiknas}`
  );
}

/** Region and category paragraph for the latest year in the rows, which come newest first. */
function describeFigures(
  regionRows: RowDataPacket[],
  categoryRows: RowDataPacket[],
  region: string | null
): string {
  const top = regionRows[0];
  if (!top) return '';
  const year = Number(top.tahun);
  const source = RELEASE_YEARS.includes(year) ? 'rilis Polres' : 'data BPS';
  const join = (items: string[]) => new Intl.ListFormat('id').format(items);

  if (region) {
    const solved =
      top.kasus_selesai !== null ? `, ${formatNumber(Number(top.kasus_selesai))} di antaranya selesai` : '';
    return `Di ${region}, ${source} ${year} mencatat **${formatNumber(Number(top.total_kasus))} perkara**${solved}.`;
  }

  const regions = regionRows
    .filter((r) => Number(r.tahun) === year)
    .slice(0, 3)
    .map((r) => `**${r.polres}** (${formatNumber(Number(r.total_kasus))} perkara)`);
  const categories = categoryRows
    .filter((r) => Number(r.tahun) === year)
    .slice(0, 2)
    .map((r) => `**${r.nama_jenis}** (${formatNumber(Number(r.jumlah))} kasus)`);
  const categoryText = categories.length
    ? ` Kategori terbanyak pada tahun yang sama adalah ${join(categories)}.`
    : '';
  return `Menurut ${source} ${year}, beban perkara tertinggi berada di ${join(regions)}.${categoryText}`;
}

export async function getMitigationSummary(
  year: YearFilter = 'all',
  month: number | null = null,
  region: string | null = null
): Promise<{ content: string; model: string; cached: boolean; basisLabel: string }> {
  const pool = getDbPool();
  const cleanRegion = region && region !== 'Semua Wilayah' ? region : null;
  const cacheKey = buildMitigationCacheKey(year, month, cleanRegion);

  const yearInt = year === 'all' ? null : Number(year);
  const monthLabel = month
    ? MONTH_OPTIONS.find((m) => Number(m.value) === month)?.label ?? `Bulan ${month}`
    : 'Sepanjang Tahun';
  const periodLabel = year === 'all' ? `2021–2026 YTD (${monthLabel})` : `${year} (${monthLabel})`;
  const regionScopeLabel = cleanRegion ?? 'Seluruh DIY (5 Kab/Kota)';

  const conds: string[] = [];
  const params: (string | number)[] = [];
  if (yearInt) {
    conds.push('YEAR(lk.waktu) = ?');
    params.push(yearInt);
  }
  if (month) {
    conds.push('MONTH(lk.waktu) = ?');
    params.push(month);
  }
  if (cleanRegion) {
    conds.push('t.kabupaten = ?');
    params.push(cleanRegion);
  }
  const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(lk.id) AS total
     FROM laporan_kejahatan lk
     JOIN tempat t ON lk.tempat_kejadian = t.id_tempat
     ${whereSql}`,
    params
  );
  const totalDocCount = Number(countRows[0]?.total ?? 0);

  const polresDisplayName =
    cleanRegion === 'Sleman'
      ? 'Polresta Sleman'
      : cleanRegion === 'Yogyakarta'
        ? 'Polresta Yogyakarta'
        : cleanRegion === 'Gunung Kidul'
          ? 'Polres Gunungkidul'
          : cleanRegion
            ? `Polres ${cleanRegion}`
            : null;
  const basisLabel = 'Ringkasan pola kejahatan dan langkah pencegahan di D.I. Yogyakarta.';

  const [cacheRows] = await pool.query<RowDataPacket[]>(
    `SELECT content, model, created_at
     FROM ai_summary_cache
     WHERE cache_key = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 6 HOUR)
     LIMIT 1`,
    [cacheKey]
  );

  if (cacheRows.length > 0 && cacheRows[0].content) {
    return {
      content: String(cacheRows[0].content),
      model: String(cacheRows[0].model ?? 'cached'),
      cached: true,
      basisLabel,
    };
  }

  if (totalDocCount === 0 && month !== null) {
    return {
      content: `### Ringkasan Periode ${periodLabel}\nBelum terdapat arsip insiden terdokumentasi secara spesifik untuk wilayah **${regionScopeLabel}** pada bulan **${monthLabel}**. Pilih filter **Semua Bulan** untuk melihat analisis menyeluruh berbasis data resmi Polda DIY, 5 Polres, dan Pusiknas Bareskrim Polri.`,
      model: 'database-summary',
      cached: false,
      basisLabel,
    };
  }

  // Region and category figures: the chosen year, or the last full releases while 2026 is running.
  const figureYears = year === 'all' ? null : year === '2026' ? RELEASE_YEARS : [Number(year)];

  // Fetch FULL official Polda DIY / 5 Polres / Pusiknas stats + complete incident aggregation in parallel
  const [
    [officialRows],
    [wilayahRows],
    [kategoriRows],
    [tkpRows],
    [docByRegionRows],
    [docByTypeRows],
    [caseRows],
  ] = await Promise.all([
    pool.query<RowDataPacket[]>(
      yearInt
        ? `SELECT tahun, crime_total, crime_clearance, clearance_rate, crime_index, laka_lantas, periode_label, sumber_resmi, catatan
           FROM statistik_polda_diy WHERE tahun = ?`
        : `SELECT tahun, crime_total, crime_clearance, clearance_rate, crime_index, laka_lantas, periode_label, sumber_resmi, catatan
           FROM statistik_polda_diy ORDER BY tahun ASC`,
      yearInt ? [yearInt] : []
    ),
    pool.query<RowDataPacket[]>(
      `SELECT tahun, kabupaten, polres, total_kasus, kasus_selesai, catatan, sumber_resmi
       FROM statistik_wilayah
       WHERE (? IS NULL OR kabupaten = ?) ${figureYears ? 'AND tahun IN (?)' : ''}
       ORDER BY tahun DESC, total_kasus DESC`,
      [cleanRegion, cleanRegion, ...(figureYears ? [figureYears] : [])]
    ),
    pool.query<RowDataPacket[]>(
      `SELECT tahun, nama_jenis, jumlah, cakupan
       FROM statistik_kategori
       ${figureYears ? 'WHERE tahun IN (?)' : ''}
       ORDER BY tahun DESC, jumlah DESC`,
      figureYears ? [figureYears] : []
    ),
    year === 'all' || year === '2026'
      ? pool.query<RowDataPacket[]>(
          `SELECT lokasi_tkp, jumlah, sumber_resmi FROM statistik_tkp ORDER BY jumlah DESC`
        )
      : Promise.resolve([[] as RowDataPacket[]]),
    pool.query<RowDataPacket[]>(
      `SELECT t.kabupaten, COUNT(lk.id) AS jml
       FROM laporan_kejahatan lk
       JOIN tempat t ON lk.tempat_kejadian = t.id_tempat
       ${whereSql}
       GROUP BY t.kabupaten
       ORDER BY jml DESC`,
      params
    ),
    pool.query<RowDataPacket[]>(
      `SELECT jk.nama_jenis, COUNT(lk.id) AS jml
       FROM laporan_kejahatan lk
       JOIN jenis_kejahatan jk ON lk.jenis_kejahatan = jk.id_jenis
       JOIN tempat t ON lk.tempat_kejadian = t.id_tempat
       ${whereSql}
       GROUP BY jk.id_jenis, jk.nama_jenis
       ORDER BY jml DESC`,
      params
    ),
    pool.query<RowDataPacket[]>(
      `SELECT t.nama_tempat, t.kabupaten, jk.nama_jenis, DATE_FORMAT(lk.waktu, '%Y-%m-%d') AS tgl, lk.keterangan
       FROM laporan_kejahatan lk
       JOIN tempat t ON lk.tempat_kejadian = t.id_tempat
       JOIN jenis_kejahatan jk ON lk.jenis_kejahatan = jk.id_jenis
       ${whereSql}
       ORDER BY lk.waktu DESC
       LIMIT 25`,
      params
    ),
  ]);

  if (officialRows.length === 0 && totalDocCount === 0) {
    return {
      content: `### Ringkasan Periode ${periodLabel}\nData untuk periode ini belum tersedia. Pilih tahun lain untuk melihat analisisnya.`,
      model: 'database-summary',
      cached: false,
      basisLabel,
    };
  }

  const years = officialRows.map(toYearTotals);
  const officialText = years.map(describeYearForPrompt).join('\n');

  const wilayahSectionTitle =
    year === '2026'
      ? '=== 2. BASELINE RESMI POLRES / POLRESTA DIY (DATA 2024–2025 — BELUM ADA RILIS AKHIR TAHUN 2026) ==='
      : cleanRegion
        ? `=== 2. STATISTIK RESMI POLRES WILAYAH ${cleanRegion.toUpperCase()} ===`
        : '=== 2. SEBARAN RESMI PER POLRES / POLRESTA DIY ===';

  // Without a region filter every year fits on one line; a single region keeps its notes.
  const wilayahText = cleanRegion
    ? wilayahRows
        .map((r) => `- Tahun ${r.tahun}: ${describeRegion(r)} — ${r.catatan ?? ''} (${r.sumber_resmi})`)
        .join('\n')
    : linesPerYear(wilayahRows, describeRegion, 'rilis Polres');

  const kategoriText = linesPerYear(kategoriRows, describeCategory, 'rilis Polda/Polres');

  const tkpBlock =
    tkpRows.length > 0
      ? [
          '',
          '=== 4. LOKASI TKP DOMINAN POLDA DIY (PUSIKNAS BARESKRIM POLRI, NOV 2026) ===',
          ...tkpRows.map(
            (r) => `- ${r.lokasi_tkp}: ${formatNumber(Number(r.jumlah))} kasus (${r.sumber_resmi})`
          ),
        ].join('\n')
      : '';

  const docRegionText = docByRegionRows
    .map((r) => `${r.kabupaten}: ${r.jml}`)
    .join(', ');

  const docTypeText = docByTypeRows
    .slice(0, 6)
    .map((r) => `${r.nama_jenis}: ${r.jml}`)
    .join(', ');

  // Build balanced incident sample (max 15) and strict whitelist of real location names
  const selectedCases = caseRows.slice(0, 15);
  const allowedLocations = Array.from(
    new Set(selectedCases.map((r) => `${r.nama_tempat} (${r.kabupaten})`))
  );

  const sampleHighlights = selectedCases
    .map(
      (r) =>
        `- [${r.tgl}] ${r.nama_tempat} (${r.kabupaten}) | ${r.nama_jenis}: ${String(r.keterangan).slice(0, 120)}`
    )
    .join('\n');

  const prompt = [
    `Susun analisis kriminalitas dan rekomendasi mitigasi keamanan untuk wilayah **${regionScopeLabel}** pada periode **${periodLabel}**.`,
    '',
    '=== 1. STATISTIK RESMI POLDA DIY & PUSIKNAS BARESKRIM POLRI ===',
    officialText || '- Data resmi skala DIY terlampir.',
    '',
    wilayahSectionTitle,
    wilayahText || '- Mengacu pada data resmi regional Polda DIY.',
    '',
    year === '2026'
      ? '=== 3. BASELINE KATEGORI TINDAK PIDANA MENONJOL RESMI (2024–2025) ==='
      : '=== 3. KATEGORI TINDAK PIDANA MENONJOL RESMI ===',
    kategoriText,
    tkpBlock,
    '',
    `=== 5. ARSIP INSIDEN SPESIFIK TERDOKUMENTASI (${totalDocCount} kasus pada filter aktif) ===`,
    `Sebaran arsip: ${docRegionText || '-'} | Kategori dominan di arsip: ${docTypeText || '-'}`,
    sampleHighlights || '- Tidak ada rincian insiden tambahan pada filter ini.',
    '',
    `=== DAFTAR LOKASI SPESIFIK YANG BOLEH DISEBUT (WHITELIST KETAT) ===`,
    allowedLocations.length > 0
      ? allowedLocations.map((loc) => `- ${loc}`).join('\n')
      : `- Hanya sebut nama kabupaten/kota: ${regionScopeLabel}`,
    '',
    'ATURAN WAJIB (WAJIB DIPATUHI 100%):',
    '1. Gunakan angka RESMI dari bagian 1–4 sebagai dasar utama perbandingan wilayah dan skala kasus. JANGAN pernah menyimpulkan peringkat wilayah tertinggi dari sampel arsip bagian 5.',
    '2. Setiap angka wilayah atau kategori WAJIB ditulis bersama tahunnya (misal "756 kasus pada 2024 dan 860 kasus pada 2025").',
    '3. DILARANG KERAS menyebut nama jalan, alun-alun, kecamatan, atau tempat spesifik apa pun yang TIDAK tertulis persis dalam WHITELIST di atas (contoh pelanggaran yang dilarang: mengarang nama alun-alun atau landmark di luar daftar).',
    '4. Fokuskan analisis secara tepat pada periode dan wilayah yang diminta tanpa mencampur data tahun lain yang tidak relevan.',
    ...SCOPE_RULES.map((rule, i) => `${5 + i}. ${rule}`),
    `${5 + SCOPE_RULES.length}. Tulis dalam bahasa Indonesia formal, padat, objektif, TANPA emoji, dan selesaikan setiap kalimat secara tuntas dengan format persis:`,
    '### Ringkasan Dinamika Kejahatan',
    '(2 paragraf ringkas, masing-masing 2–3 kalimat faktual dengan angka kunci dicetak **tebal**)',
    '### Rekomendasi Mitigasi Keamanan',
    '(3 poin bernomor, masing-masing 1–2 kalimat konkret dan operasional untuk aparat dan warga)',
  ].join('\n');

  const groqResult = await runGroqChat(
    [
      {
        role: 'system',
        content:
          'Anda adalah analis keamanan publik resmi Daerah Istimewa Yogyakarta (DIY). Setiap angka, tahun, peringkat Polres, dan nama lokasi WAJIB 100% akurat sesuai data resmi Polda DIY, 5 Polres, BPS DIY, Pusiknas Bareskrim Polri, dan whitelist lokasi dalam prompt. Dilarang mengarang lokasi atau angka apa pun.',
      },
      { role: 'user', content: prompt },
    ],
    1500,
    0.2
  );

  if (groqResult) {
    await pool
      .query(
        `INSERT INTO ai_summary_cache (cache_key, content, model, created_at)
         VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE content = VALUES(content), model = VALUES(model), created_at = NOW()`,
        [cacheKey, groqResult.content, groqResult.model]
      )
      .catch(() => {});

    return { content: groqResult.content, model: groqResult.model, cached: false, basisLabel };
  }

  const fallbackContent = [
    `### Ringkasan Dinamika Kejahatan`,
    describeTotals(years, yearInt),
    describeFigures(wilayahRows, kategoriRows, cleanRegion),
    `Arsip eyeSpy memuat **${totalDocCount} insiden terdokumentasi** pada filter ini${docByTypeRows[0] ? `, terbanyak kategori **${docByTypeRows[0].nama_jenis}**` : ''}.`,
    '',
    '### Rekomendasi Mitigasi Keamanan',
    `1. **Patroli Terfokus di Titik Rawan ${cleanRegion ?? 'Aglomerasi DIY'}:** Perkuat patroli malam Satgas PAGAR dan Operasi KRYD di koridor jalan utama untuk mencegah kejahatan jalanan dan pencurian kendaraan bermotor.`,
    '2. **Pemanfaatan CCTV Publik & Pengamanan Kendaraan:** Gunakan pemantauan CCTV publik sebelum melintas malam hari serta pastikan kendaraan dikunci ganda agar terhindar dari modus kunci kontak tertinggal.',
    '3. **Kewaspadaan Penipuan Daring & Pelaporan Cepat 110:** Lakukan verifikasi transaksi daring dan fasilitas ATM secara cermat, serta laporkan segera potensi gangguan kamtibmas melalui Call Center 110 atau portal pelaporan eyeSpy.',
  ].join('\n');

  return { content: fallbackContent, model: 'database-summary', cached: false, basisLabel };
}
