'use client';

import { Building2, MapPin, ShieldCheck, Tag, TrendingUp } from 'lucide-react';
import MagicBento, { type MagicBentoItem } from '@/components/ui/MagicBento';
import { figureSource, hasTkpFigures } from '@/lib/data-scope';
import { formatNumber, formatPercent } from '@/lib/format';
import type { DashboardAnalytics } from '@/types/eyespy';
import { BENTO_FLUSH_STYLE, useDashboardBentoProps } from './dashboardBentoConfig';
import styles from './KpiGrid.module.css';

interface KpiGridProps {
  data: DashboardAnalytics;
}

const REGION_SOURCE = {
  bps: 'kasus, data BPS',
  release: 'kasus, rilis Polres',
  archive: 'kasus terdokumentasi',
};

/** Longer names wrap at a smaller size instead of being cut off. */
const LONG_NAME = 16;

export function KpiGrid({ data }: KpiGridProps) {
  const bentoProps = useDashboardBentoProps();
  const { selectedYear, kpi, activeOfficial, officialStats } = data;
  const is2026 = selectedYear === '2026';

  // The multi-year total only adds the years whose releases count the same things.
  const addedYears = officialStats.filter((s) => s.includesTraffic).map((s) => s.tahun);
  const addedRange = `${addedYears[0]}–${addedYears[addedYears.length - 1]}`;

  const firstTitle = is2026
    ? 'Total Tindak Pidana'
    : selectedYear === 'all'
      ? `Total Kasus ${addedRange}`
      : 'Total Kasus Polda DIY';

  const firstValue = formatNumber(kpi.officialCrimeTotal);

  const firstSub = is2026
    ? 'Data Pusiknas Polri s.d. 7 November'
    : selectedYear === 'all' || activeOfficial?.includesTraffic
      ? 'Termasuk kecelakaan lalu lintas'
      : 'Di luar kecelakaan lalu lintas';

  const secondTitle = is2026 ? 'Lonjakan Bulanan Terbaru' : 'Penyelesaian Perkara';

  const secondValue = is2026
    ? '+6,88%'
    : kpi.officialClearanceRate !== null
      ? formatPercent(kpi.officialClearanceRate)
      : '—';

  const secondSub = is2026
    ? 'Kenaikan kasus Sep ke Okt'
    : kpi.officialClearanceCount
      ? `${formatNumber(kpi.officialClearanceCount)} perkara selesai`
      : 'Data resmi Polda DIY';

  const showTkp = hasTkpFigures(selectedYear);
  const fourth = showTkp
    ? {
        id: 'kpi-tkp',
        title: 'TKP Paling Sering (Pusiknas)',
        value: kpi.topTkpName,
        sub: `${formatNumber(kpi.topTkpCount)} kasus, data 2026`,
      }
    : {
        id: 'kpi-category',
        title: 'Kategori Terbanyak',
        value: kpi.topCategoryName,
        sub: `${formatNumber(kpi.topCategoryCount)} kasus (${kpi.topCategoryScope})`,
      };
  const FourthIcon = showTkp ? Building2 : Tag;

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
            {kpi.topRegionPolres} ({formatNumber(kpi.topRegionCount)}{' '}
            {REGION_SOURCE[figureSource(selectedYear)]})
          </span>
        </article>
      ),
    },
    {
      id: fourth.id,
      content: (
        <article className={styles.card}>
          <div className={styles.labelRow}>
            <span className={styles.label}>{fourth.title}</span>
            <FourthIcon size={15} strokeWidth={1.75} className={styles.icon} />
          </div>
          <div
            className={
              fourth.value.length > LONG_NAME ? `${styles.value} ${styles.longValue}` : styles.value
            }
            title={fourth.value}
          >
            {fourth.value}
          </div>
          <span className={styles.sub}>{fourth.sub}</span>
        </article>
      ),
    },
  ];

  return (
    <section className={styles.section} aria-label="Ringkasan metrik resmi utama">
      <MagicBento
        {...bentoProps}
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
