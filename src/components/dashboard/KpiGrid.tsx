'use client';

import { Building2, MapPin, ShieldCheck, TrendingUp } from 'lucide-react';
import MagicBento, { type MagicBentoItem } from '@/components/ui/MagicBento';
import { formatNumber } from '@/lib/format';
import type { DashboardAnalytics } from '@/types/eyespy';
import { BENTO_FLUSH_STYLE, DASHBOARD_BENTO_PROPS } from './dashboardBentoConfig';
import styles from './KpiGrid.module.css';

interface KpiGridProps {
  data: DashboardAnalytics;
}

export function KpiGrid({ data }: KpiGridProps) {
  const { selectedYear, kpi, activeOfficial } = data;
  const is2026 = selectedYear === '2026';

  const firstTitle = is2026
    ? 'Tindak Pidana Terdokumentasi (Pusiknas)'
    : 'Total Kasus Polda DIY';

  const firstValue = formatNumber(kpi.officialCrimeTotal);

  const firstSub = is2026
    ? 'Data Pusiknas Polri • Tren Okt 466 (+6,88% vs Sep 436)'
    : selectedYear === 'all'
      ? 'Akumulasi laporan resmi wilayah hukum Polda DIY'
      : activeOfficial?.sumberResmi ?? 'Rilis Akhir Tahun Polda DIY';

  const secondTitle = is2026 ? 'Lonjakan Bulanan Terbaru' : 'Penyelesaian Perkara';

  const secondValue = is2026
    ? '+6,88%'
    : kpi.officialClearanceRate !== null
      ? `${kpi.officialClearanceRate}%`
      : '—';

  const secondSub = is2026
    ? 'Sep (436 kasus) → Okt (466 kasus) • Pusiknas Polri'
    : kpi.officialClearanceCount
      ? `${formatNumber(kpi.officialClearanceCount)} perkara selesai ditangani`
      : 'Data resmi Polda DIY';

  const kpiItems: MagicBentoItem[] = [
    {
      id: 'kpi-total',
      content: (
        <article className={styles.card}>
          <div className={styles.labelRow}>
            <span className={styles.label}>{firstTitle}</span>
            <TrendingUp size={15} strokeWidth={1.75} className={styles.icon} />
          </div>
          <div className={styles.value}>{firstValue}</div>
          <span className={styles.sub}>{firstSub}</span>
        </article>
      ),
    },
    {
      id: 'kpi-clearance',
      content: (
        <article className={styles.card}>
          <div className={styles.labelRow}>
            <span className={styles.label}>{secondTitle}</span>
            <ShieldCheck size={15} strokeWidth={1.75} className={styles.icon} />
          </div>
          <div className={`${styles.value} ${styles.accentValue}`}>{secondValue}</div>
          <span className={styles.sub}>{secondSub}</span>
        </article>
      ),
    },
    {
      id: 'kpi-region',
      content: (
        <article className={styles.card}>
          <div className={styles.labelRow}>
            <span className={styles.label}>Wilayah Hukum Tertinggi</span>
            <MapPin size={15} strokeWidth={1.75} className={styles.icon} />
          </div>
          <div className={styles.value} title={kpi.topRegionPolres}>
            {kpi.topRegionName}
          </div>
          <span className={styles.sub}>
            {kpi.topRegionPolres}: {formatNumber(kpi.topRegionCount)}{' '}
            {is2026 ? 'kasus terdokumentasi' : 'perkara tercatat'}
          </span>
        </article>
      ),
    },
    {
      id: 'kpi-tkp',
      content: (
        <article className={styles.card}>
          <div className={styles.labelRow}>
            <span className={styles.label}>TKP Paling Sering (Pusiknas)</span>
            <Building2 size={15} strokeWidth={1.75} className={styles.icon} />
          </div>
          <div className={styles.value} title={kpi.topTkpName}>
            {kpi.topTkpName}
          </div>
          <span className={styles.sub}>
            {formatNumber(kpi.topTkpCount)} kasus di jalan umum (Pusiknas Polri)
          </span>
        </article>
      ),
    },
  ];

  return (
    <section className={styles.section} aria-label="Ringkasan metrik resmi utama">
      <MagicBento
        {...DASHBOARD_BENTO_PROPS}
        items={kpiItems}
        columns={4}
        minCellWidth={220}
        style={{
          ...BENTO_FLUSH_STYLE,
          gridAutoRows: 'minmax(122px, auto)',
        }}
      />
    </section>
  );
}
