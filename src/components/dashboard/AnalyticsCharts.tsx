'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Badge } from '@/components/ui/Badge';
import { CardBody, CardHeader } from '@/components/ui/Card';
import MagicBento, { type MagicBentoItem } from '@/components/ui/MagicBento';
import { formatNumber } from '@/lib/format';
import type { DashboardAnalytics } from '@/types/eyespy';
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
    legendColor: isDark ? '#D4D4D4' : '#52525B',
    barPrimary: isDark ? '#3B82F6' : '#2563EB',
    barMid: isDark ? '#60A5FA' : '#60A5FA',
    barSecondary: isDark ? '#93C5FD' : '#93C5FD',
  };
}

export function TrendChartCard({ data }: { data: DashboardAnalytics }) {
  const bentoProps = useDashboardBentoProps();
  const palette = useChartPalette();
  const { selectedYear, officialStats, tkpDistribution } = data;
  const stat2024 = officialStats.find((s) => s.tahun === 2024);
  const stat2025 = officialStats.find((s) => s.tahun === 2025);
  const stat2026 = officialStats.find((s) => s.tahun === 2026);

  // Build authentic chart dataset directly from official Polda DIY & Pusiknas figures
  const yearlyComparison = officialStats.map((s) => ({
    label: String(s.tahun),
    totalKasus: s.crimeTotal ?? 0,
    kasusSelesai: s.crimeClearance ?? 0,
  }));

  const year2024Breakdown = [
    { label: 'Crime Total', nilai: stat2024?.crimeTotal ?? 10764 },
    { label: 'Selesai', nilai: stat2024?.crimeClearance ?? 8589 },
    { label: 'Laka Lantas', nilai: stat2024?.lakaLantas ?? 6646 },
    { label: 'Crime Index', nilai: stat2024?.crimeIndex ?? 1529 },
    { label: 'Puncak Agu', nilai: 1045 },
    { label: 'Terendah Nov', nilai: 860 },
  ];

  const year2025Breakdown = [
    { label: 'Crime Total', nilai: stat2025?.crimeTotal ?? 10768 },
    { label: 'Selesai', nilai: stat2025?.crimeClearance ?? 8940 },
    { label: 'Laka Lantas', nilai: stat2025?.lakaLantas ?? 6533 },
    { label: 'Penipuan', nilai: 860 },
    { label: 'Narkotika', nilai: 690 },
    { label: 'Anak', nilai: 156 },
  ];

  const year2026Breakdown = [
    { label: 'September', nilai: 436 },
    { label: 'Oktober', nilai: 466 },
    ...tkpDistribution.map((t) => ({ label: `TKP ${t.lokasiTkp}`, nilai: t.jumlah })),
  ];

  const titleMap: Record<string, string> = {
    all: 'Perbandingan Statistik Tahunan',
    '2024': 'Rincian Indikator Kriminalitas',
    '2025': 'Rincian Indikator Kriminalitas',
    '2026': 'Statistik Tindak Pidana Terkini',
  };

  const descMap: Record<string, string> = {
    all: 'Total laporan dibanding penyelesaian perkara.',
    '2024': 'Ringkasan indikator resmi Polda DIY.',
    '2025': 'Ringkasan indikator resmi Polda DIY.',
    '2026': 'Tren bulanan dan sebaran TKP utama.',
  };

  const singleYearSeries =
    selectedYear === '2024'
      ? year2024Breakdown
      : selectedYear === '2025'
        ? year2025Breakdown
        : year2026Breakdown;

  const axisTickMuted = { fill: palette.axisMuted, fontSize: 11 };

  const trendContent = (
    <div className={styles.cardInner}>
      <CardHeader
        title={titleMap[selectedYear]}
        description={descMap[selectedYear]}
        action={
          <Badge tone="neutral">
            {selectedYear === '2026' ? 'Pusiknas Polri' : 'Resmi Polda DIY'}
          </Badge>
        }
      />
      <CardBody>
        <div className={styles.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            {selectedYear === 'all' ? (
              <BarChart data={yearlyComparison} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                <CartesianGrid stroke={palette.gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: palette.axisPrimary, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={axisTickMuted} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={palette.cursorStyle}
                  contentStyle={palette.tooltipStyle}
                  itemStyle={{ color: '#F4F4F5', padding: '1px 0' }}
                  labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
                  formatter={(value, name) => [
                    `${formatNumber(Number(value))} kasus`,
                    name === 'totalKasus' ? 'Total Kasus' : 'Perkara Selesai',
                  ]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, paddingTop: 6, color: palette.legendColor }}
                  formatter={(v) => (v === 'totalKasus' ? 'Total Kasus' : 'Perkara Selesai')}
                />
                <Bar
                  dataKey="totalKasus"
                  fill={palette.barPrimary}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                />
                <Bar
                  dataKey="kasusSelesai"
                  fill={palette.barSecondary}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            ) : (
              <BarChart data={singleYearSeries} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                <CartesianGrid stroke={palette.gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: palette.axisPrimary, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={axisTickMuted} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={palette.cursorStyle}
                  contentStyle={palette.tooltipStyle}
                  itemStyle={{ color: '#F4F4F5' }}
                  labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
                  formatter={(value) => [`${formatNumber(Number(value))} kasus`, 'Jumlah Resmi']}
                />
                <Bar dataKey="nilai" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {singleYearSeries.map((entry, idx) => (
                    <Cell
                      key={entry.label}
                      fill={idx === 0 ? palette.barPrimary : palette.barMid}
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className={styles.statStrip}>
          <div className={styles.statCell}>
            <span className={styles.statCellLabel}>Puncak vs Terendah Bulanan</span>
            <span className={styles.statCellValue}>Agu 1.045 • Nov 860 kasus</span>
          </div>
          <div className={styles.statCell}>
            <span className={styles.statCellLabel}>Tren Penyelesaian Perkara</span>
            <span className={styles.statCellValue}>
              {stat2024?.clearanceRate ?? '79,79'}% → {stat2025?.clearanceRate ?? '83,02'}%
            </span>
          </div>
          <div className={styles.statCell}>
            <span className={styles.statCellLabel}>Tren Pusiknas Terkini</span>
            <span className={styles.statCellValue}>
              {formatNumber(stat2026?.crimeTotal)} pidana (Sep 436 → Okt 466)
            </span>
          </div>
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

export function SecondaryChartsGrid({ data }: { data: DashboardAnalytics }) {
  const bentoProps = useDashboardBentoProps();
  const palette = useChartPalette();
  const { regionDistribution, categoryDistribution, tkpDistribution } = data;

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
            description="Jumlah kasus di 5 kabupaten/kota DIY."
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
                  <Tooltip
                    cursor={palette.cursorStyle}
                    contentStyle={palette.tooltipStyle}
                    itemStyle={{ color: '#F4F4F5' }}
                    labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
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
            description="Jenis tindak pidana terbanyak."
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
                  <Tooltip
                    cursor={palette.cursorStyle}
                    contentStyle={palette.tooltipStyle}
                    itemStyle={{ color: '#F4F4F5' }}
                    labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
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
    {
      id: 'chart-tkp',
      content: (
        <div className={styles.cardInner}>
          <CardHeader
            title="Lokasi TKP Dominan"
            description="Jenis lokasi paling sering terjadi kejahatan."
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
                  <Tooltip
                    cursor={palette.cursorStyle}
                    contentStyle={palette.tooltipStyle}
                    itemStyle={{ color: '#F4F4F5' }}
                    labelStyle={{ color: '#94A3B8', marginBottom: 4 }}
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
    },
  ];

  return (
    <section className={styles.secondarySection} aria-label="Distribusi wilayah, kategori, dan TKP">
      <MagicBento
        {...bentoProps}
        items={chartItems}
        columns={3}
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
