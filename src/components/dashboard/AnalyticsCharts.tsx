'use client';

import { useState, type CSSProperties } from 'react';
import {
  Bar,
  BarChart,
  BarStack,
  CartesianGrid,
  Cell,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  usePlotArea,
  type BarShapeProps,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';
import { useTheme } from '@/components/theme/ThemeProvider';
import { CardBody, CardHeader } from '@/components/ui/Card';
import MagicBento, { type MagicBentoItem } from '@/components/ui/MagicBento';
import { figureSource, hasTkpFigures } from '@/lib/data-scope';
import { formatNumber, formatPercent } from '@/lib/format';
import type { DashboardAnalytics, OfficialAnnualStat, YearFilter } from '@/types/eyespy';
import { BENTO_FLUSH_STYLE, useDashboardBentoProps } from './dashboardBentoConfig';
import styles from './AnalyticsCharts.module.css';

function useChartPalette() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return {
    tooltipStyle: {
      backgroundColor: isDark ? '#141414' : '#09090B',
      border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : 'none',
      borderRadius: '6px',
      padding: '8px 12px',
      color: '#FFFFFF',
      fontSize: '12px',
      boxShadow: isDark ? '0 8px 24px rgba(0, 0, 0, 0.55)' : '0 4px 12px rgba(9, 9, 11, 0.18)',
    },
    cursorStyle: {
      fill: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(37, 99, 235, 0.06)',
    },
    axisPrimary: isDark ? '#E5E5E5' : '#09090B',
    axisMuted: isDark ? '#A3A3A3' : '#52525B',
    gridStroke: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.08)',
    barPrimary: isDark ? '#3B82F6' : '#2563EB',
    onBarPrimary: isDark ? '#0A0A0A' : '#FFFFFF',
    barMid: isDark ? '#60A5FA' : '#60A5FA',
    barSecondary: isDark ? '#93C5FD' : '#93C5FD',
    barTraffic: isDark ? '#6B7280' : '#748094',
  };
}

interface TrendRow {
  label: string;
  /** Blue segment: crimes without traffic accidents, or the value of a single indicator. */
  crime: number | null;
  /** Gray segment on top of it: traffic accidents. */
  traffic: number | null;
  solved?: number | null;
  /** Marks the total, so it stands out from the other indicators. */
  isTotal?: boolean;
  details: { label: string; value: string }[];
}

/** Figures from each year's official release that have no column in the database. */
const RELEASE_HIGHLIGHTS: Partial<Record<YearFilter, { label: string; value: number }[]>> = {
  '2021': [
    { label: 'Narkoba', value: 527 },
    { label: 'Klitih', value: 58 },
  ],
  '2022': [
    { label: 'Narkoba', value: 601 },
    { label: 'Curat', value: 499 },
    { label: 'Penganiayaan', value: 404 },
  ],
  '2023': [{ label: 'Narkoba', value: 693 }],
  '2024': [
    { label: 'Puncak Agu', value: 1045 },
    { label: 'Terendah Nov', value: 860 },
  ],
  '2025': [
    { label: 'Penipuan', value: 860 },
    { label: 'Narkotika', value: 690 },
    { label: 'Anak', value: 156 },
  ],
  '2026': [
    { label: 'September', value: 436 },
    { label: 'Oktober', value: 466 },
  ],
};

/** Below this chart width the indicator names no longer fit side by side. */
const SLANTED_LABELS_BELOW = 560;

const cases = (value: number | null) => `${formatNumber(value)} kasus`;

function totalDetails(stat: OfficialAnnualStat): TrendRow['details'] {
  const traffic = stat.lakaLantas === null ? 'belum ada data' : cases(stat.lakaLantas);
  const rows = stat.includesTraffic
    ? [
        { label: 'Total rilis', value: cases(stat.crimeTotal) },
        {
          label: 'Di luar laka lantas (dihitung)',
          value: stat.nonTrafficTotal === null ? 'belum ada data' : cases(stat.nonTrafficTotal),
        },
        { label: 'Laka lantas', value: traffic },
      ]
    : [
        { label: 'Kejahatan', value: cases(stat.crimeTotal) },
        { label: 'Laka lantas (di luar total)', value: traffic },
      ];
  if (stat.crimeClearance !== null) {
    rows.push({
      label: 'Perkara selesai',
      value: `${formatNumber(stat.crimeClearance)} (${formatPercent(stat.clearanceRate)})`,
    });
  }
  if (stat.tahun === 2026) rows.push({ label: 'Periode', value: '1 Januari–7 November' });
  return rows;
}

function indicatorRow(label: string, value: number | null): TrendRow {
  return { label, crime: value, traffic: null, details: [{ label: 'Jumlah', value: cases(value) }] };
}

/** Bars of a single year: the official total first, then the indicators named in its release. */
function buildYearRows(data: DashboardAnalytics): TrendRow[] {
  const { selectedYear, activeOfficial: stat, tkpDistribution } = data;
  const rows: TrendRow[] = [];

  if (stat && selectedYear !== '2026') {
    rows.push({
      label: 'Total',
      crime: stat.nonTrafficTotal ?? stat.crimeTotal,
      traffic: stat.includesTraffic ? stat.lakaLantas : null,
      isTotal: true,
      details: totalDetails(stat),
    });
    if (stat.crimeClearance !== null) rows.push(indicatorRow('Selesai', stat.crimeClearance));
    if (!stat.includesTraffic && stat.lakaLantas !== null) {
      rows.push({
        label: 'Laka Lantas',
        crime: null,
        traffic: stat.lakaLantas,
        details: [{ label: 'Jumlah', value: cases(stat.lakaLantas) }],
      });
    }
    if (stat.crimeIndex !== null) rows.push(indicatorRow('Crime Index', stat.crimeIndex));
  }

  for (const item of RELEASE_HIGHLIGHTS[selectedYear] ?? []) {
    rows.push(indicatorRow(item.label, item.value));
  }
  if (selectedYear === '2026') {
    rows[0].isTotal = true;
    for (const t of tkpDistribution) rows.push(indicatorRow(`TKP ${t.lokasiTkp}`, t.jumlah));
  }
  return rows;
}

/** Change between the first and last year that have the figure, such as "4.886 → 4.235". */
function describeChange(
  stats: OfficialAnnualStat[],
  pick: (stat: OfficialAnnualStat) => number | null,
  format: (value: number | null) => string
): { years: string; value: string } {
  const known = stats.filter((s) => pick(s) !== null);
  if (known.length === 0) return { years: '', value: 'Belum ada data' };
  const first = known[0];
  const last = known[known.length - 1];
  if (first === last) return { years: ` (${first.tahun})`, value: format(pick(first)) };
  return {
    years: ` (${first.tahun} → ${last.tahun})`,
    value: `${format(pick(first))} → ${format(pick(last))}`,
  };
}

function buildFacts(data: DashboardAnalytics): { label: string; value: string }[] {
  const { selectedYear, officialStats, activeOfficial: stat } = data;

  if (selectedYear === 'all') {
    // 2026 is still running, so it would distort a comparison between full years.
    const fullYears = officialStats.filter((s) => s.tahun !== 2026);
    const crime = describeChange(fullYears, (s) => s.nonTrafficTotal, formatNumber);
    const traffic = describeChange(fullYears, (s) => s.lakaLantas, formatNumber);
    const solved = describeChange(
      fullYears.filter((s) => s.includesTraffic),
      (s) => s.clearanceRate,
      formatPercent
    );
    return [
      { label: `Di luar laka lantas${crime.years}`, value: crime.value },
      { label: `Kecelakaan lalu lintas${traffic.years}`, value: traffic.value },
      { label: `Penyelesaian perkara${solved.years}`, value: solved.value },
    ];
  }

  if (!stat) return [];

  const trafficFact = {
    label: 'Kecelakaan lalu lintas',
    value: stat.lakaLantas === null ? 'Belum ada data' : cases(stat.lakaLantas),
  };

  if (selectedYear === '2026') {
    return [
      { label: 'Tindak pidana s.d. 7 November', value: cases(stat.crimeTotal) },
      { label: 'September ke Oktober', value: '436 → 466 kasus' },
      trafficFact,
    ];
  }

  const previous = officialStats.find((s) => s.tahun === stat.tahun - 1);
  let change = 'Belum ada data';
  if (previous?.crimeTotal && stat.crimeTotal) {
    if (previous.includesTraffic !== stat.includesTraffic) {
      change = 'Cakupan data berbeda';
    } else {
      const diff = stat.crimeTotal - previous.crimeTotal;
      const share = formatPercent((Math.abs(diff) / previous.crimeTotal) * 100);
      change =
        diff === 0
          ? 'Tetap'
          : `${diff > 0 ? 'Naik' : 'Turun'} ${share} (${formatNumber(Math.abs(diff))} kasus)`;
    }
  }

  return [
    {
      label: 'Kejahatan di luar laka lantas',
      value: stat.nonTrafficTotal === null ? 'Belum ada data' : cases(stat.nonTrafficTotal),
    },
    trafficFact,
    { label: `Total dibanding ${stat.tahun - 1}`, value: change },
  ];
}

/** Tooltip that wraps its text at the width of the plot, so a small screen never cuts it off. */
function ChartTooltip(props: TooltipProps) {
  const palette = useChartPalette();
  const plot = usePlotArea();
  return (
    <Tooltip
      cursor={palette.cursorStyle}
      contentStyle={{ ...palette.tooltipStyle, whiteSpace: 'normal' }}
      itemStyle={{ color: '#F4F4F5' }}
      labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
      wrapperStyle={{ maxWidth: plot?.width }}
      {...props}
    />
  );
}

function TrendTooltip({
  active,
  payload,
  label,
  boxStyle,
}: TooltipContentProps & { boxStyle: CSSProperties }) {
  const row = payload?.[0]?.payload as TrendRow | undefined;
  if (!active || !row) return null;
  return (
    <div style={boxStyle}>
      <div className={styles.tooltipTitle}>{label}</div>
      {row.details.map((detail) => (
        <div key={detail.label} className={styles.tooltipRow}>
          <span>{detail.label}</span>
          <strong>{detail.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function TrendChartCard({ data }: { data: DashboardAnalytics }) {
  const bentoProps = useDashboardBentoProps();
  const palette = useChartPalette();
  const [isNarrow, setIsNarrow] = useState(false);
  const { selectedYear, officialStats } = data;
  const isAll = selectedYear === 'all';

  // The official totals count different things per year, so the chart splits off traffic accidents.
  const rows: TrendRow[] = isAll
    ? officialStats.map((s) => ({
        label: String(s.tahun),
        crime: s.nonTrafficTotal ?? s.crimeTotal,
        traffic: s.lakaLantas,
        solved: s.crimeClearance,
        isTotal: true,
        details: totalDetails(s),
      }))
    : buildYearRows(data);

  const title = isAll
    ? 'Perbandingan Statistik Tahunan'
    : selectedYear === '2026'
      ? 'Statistik Tindak Pidana Terkini'
      : 'Rincian Indikator Kriminalitas';

  const description = isAll
    ? 'Kecelakaan lalu lintas dipisah karena cakupan total tiap rilis berbeda.'
    : selectedYear === '2026'
      ? 'Tren bulanan dan sebaran TKP utama.'
      : 'Ringkasan indikator resmi Polda DIY.';

  const legend = rows.some((r) => r.traffic !== null)
    ? [
        { label: 'Kejahatan di luar laka lantas', color: palette.barPrimary },
        { label: 'Kecelakaan lalu lintas', color: palette.barTraffic },
        ...(isAll ? [{ label: 'Perkara selesai', color: palette.barSecondary }] : []),
      ]
    : [];

  const crimeShape = ({ x, y, width, height, payload }: BarShapeProps) => {
    const row = payload as TrendRow;
    if (height <= 0) return <g />;
    return (
      <g>
        <Rectangle
          x={x}
          y={y}
          width={width}
          height={height}
          fill={row.isTotal ? palette.barPrimary : palette.barMid}
        />
        {isAll && width >= 34 && height >= 26 ? (
          <text
            x={x + width / 2}
            y={y + 17}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill={palette.onBarPrimary}
          >
            {formatNumber(row.crime)}
          </text>
        ) : null}
      </g>
    );
  };

  // The gap keeps the two segments apart where they touch.
  const trafficShape = ({ x, y, width, height, payload }: BarShapeProps) => {
    const gap = (payload as TrendRow).crime ? 2 : 0;
    if (height <= gap) return <g />;
    return (
      <Rectangle x={x} y={y} width={width} height={height - gap} fill={palette.barTraffic} />
    );
  };

  const trendContent = (
    <div className={styles.cardInner}>
      <CardHeader title={title} description={description} />
      <CardBody>
        <div className={styles.chartWrap}>
          <ResponsiveContainer
            width="100%"
            height="100%"
            onResize={(width) => setIsNarrow(width < SLANTED_LABELS_BELOW)}
          >
            <BarChart data={rows} margin={{ top: 8, right: 12, left: -6, bottom: 0 }} barGap={3}>
              <CartesianGrid stroke={palette.gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                interval={0}
                tick={{ fill: palette.axisPrimary, fontSize: isAll ? 11.5 : 11 }}
                axisLine={false}
                tickLine={false}
                {...(isNarrow && !isAll ? { angle: -35, textAnchor: 'end', height: 64 } : null)}
              />
              <YAxis
                tick={{ fill: palette.axisMuted, fontSize: 11 }}
                tickFormatter={(value) => formatNumber(Number(value))}
                axisLine={false}
                tickLine={false}
              />
              <ChartTooltip
                content={(props) => <TrendTooltip {...props} boxStyle={palette.tooltipStyle} />}
              />
              <BarStack radius={[4, 4, 0, 0]}>
                <Bar dataKey="crime" maxBarSize={48} shape={crimeShape} />
                <Bar dataKey="traffic" maxBarSize={48} shape={trafficShape} />
              </BarStack>
              {isAll ? (
                <Bar
                  dataKey="solved"
                  fill={palette.barSecondary}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              ) : null}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {legend.length > 0 ? (
          <div className={styles.legendRow}>
            {legend.map((item) => (
              <span key={item.label} className={styles.legendItem}>
                <span className={styles.swatch} style={{ background: item.color }} />
                {item.label}
              </span>
            ))}
          </div>
        ) : null}

        <div className={styles.statStrip}>
          {buildFacts(data).map((fact) => (
            <div key={fact.label} className={styles.statCell}>
              <span className={styles.statCellLabel}>{fact.label}</span>
              <span className={styles.statCellValue}>{fact.value}</span>
            </div>
          ))}
        </div>
      </CardBody>
    </div>
  );

  return (
    <MagicBento
      {...bentoProps}
      items={[{ id: 'trend-chart', content: trendContent }]}
      columns={1}
      tiltStrength={3.5}
      style={{
        ...BENTO_FLUSH_STYLE,
        height: '100%',
        gridAutoRows: '1fr',
      }}
    />
  );
}

const REGION_DESCRIPTION = {
  bps: 'Data BPS DIY di 5 kabupaten/kota.',
  release: 'Rilis akhir tahun 5 Polres/Polresta.',
  archive: 'Kasus terdokumentasi di arsip, bukan total resmi.',
};

const CATEGORY_DESCRIPTION = {
  bps: 'Kelompok kejahatan menurut BPS DIY.',
  release: 'Rilis akhir tahun Polda DIY dan jajaran.',
  archive: 'Kasus terdokumentasi di arsip, bukan total resmi.',
};

export function SecondaryChartsGrid({ data }: { data: DashboardAnalytics }) {
  const bentoProps = useDashboardBentoProps();
  const palette = useChartPalette();
  const { selectedYear, regionDistribution, categoryDistribution, tkpDistribution } = data;
  const source = figureSource(selectedYear);
  const period = selectedYear === 'all' ? ' Jumlah 2024–2025.' : '';

  const maxRegion = Math.max(...regionDistribution.map((r) => r.totalKasus), 1);
  const maxCat = Math.max(...categoryDistribution.map((c) => c.jumlah), 1);
  const maxTkp = Math.max(...tkpDistribution.map((t) => t.jumlah), 1);
  const axisTickMuted = { fill: palette.axisMuted, fontSize: 11 };

  const chartItems: MagicBentoItem[] = [
    {
      id: 'chart-region',
      content: (
        <div className={styles.cardInner}>
          <CardHeader
            title="Sebaran per Wilayah"
            description={`${REGION_DESCRIPTION[source]}${period}`}
          />
          <CardBody>
            <div className={styles.chartWrapSm}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionDistribution}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 10, bottom: 0 }}
                >
                  <CartesianGrid stroke={palette.gridStroke} horizontal={false} />
                  <XAxis type="number" tick={axisTickMuted} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="kabupaten"
                    width={92}
                    tick={{ fill: palette.axisPrimary, fontSize: 11.5 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ChartTooltip
                    formatter={(value) => [`${formatNumber(Number(value))} kasus`, 'Jumlah']}
                  />
                  <Bar dataKey="totalKasus" radius={[0, 4, 4, 0]} barSize={18}>
                    {regionDistribution.map((entry) => (
                      <Cell
                        key={entry.kabupaten}
                        fill={
                          entry.totalKasus === maxRegion
                            ? palette.barPrimary
                            : palette.barSecondary
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </div>
      ),
    },
    {
      id: 'chart-category',
      content: (
        <div className={styles.cardInner}>
          <CardHeader
            title="Kategori Kejahatan Menonjol"
            description={`${CATEGORY_DESCRIPTION[source]}${period}`}
          />
          <CardBody>
            <div className={styles.chartWrapSm}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryDistribution.slice(0, 6)}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 8, bottom: 0 }}
                >
                  <CartesianGrid stroke={palette.gridStroke} horizontal={false} />
                  <XAxis type="number" tick={axisTickMuted} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="namaJenis"
                    width={118}
                    tick={{ fill: palette.axisPrimary, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ChartTooltip
                    formatter={(value) => [`${formatNumber(Number(value))} kasus`, 'Jumlah']}
                  />
                  <Bar dataKey="jumlah" radius={[0, 4, 4, 0]} barSize={16}>
                    {categoryDistribution.slice(0, 6).map((entry) => (
                      <Cell
                        key={entry.namaJenis}
                        fill={entry.jumlah === maxCat ? palette.barPrimary : palette.barSecondary}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </div>
      ),
    },
  ];

  if (hasTkpFigures(selectedYear)) {
    chartItems.push({
      id: 'chart-tkp',
      content: (
        <div className={styles.cardInner}>
          <CardHeader
            title="Lokasi TKP Dominan"
            description="Jenis lokasi paling sering, data Pusiknas 2026."
          />
          <CardBody>
            <div className={styles.chartWrapSm}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={tkpDistribution}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke={palette.gridStroke} vertical={false} />
                  <XAxis
                    dataKey="lokasiTkp"
                    tick={{ fill: palette.axisPrimary, fontSize: 11.5 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={axisTickMuted} axisLine={false} tickLine={false} />
                  <ChartTooltip
                    formatter={(value) => [`${formatNumber(Number(value))} kasus`, 'TKP Resmi']}
                  />
                  <Bar dataKey="jumlah" radius={[4, 4, 0, 0]} maxBarSize={56}>
                    {tkpDistribution.map((entry) => (
                      <Cell
                        key={entry.lokasiTkp}
                        fill={entry.jumlah === maxTkp ? palette.barPrimary : palette.barSecondary}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </div>
      ),
    });
  }

  return (
    <section className={styles.secondarySection} aria-label="Distribusi wilayah, kategori, dan TKP">
      <MagicBento
        {...bentoProps}
        items={chartItems}
        columns={chartItems.length}
        minCellWidth={340}
        tiltStrength={4}
        style={{
          ...BENTO_FLUSH_STYLE,
          gridAutoRows: 'auto',
        }}
      />
    </section>
  );
}
