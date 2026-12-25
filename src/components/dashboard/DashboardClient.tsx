'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { BentoCard } from '@/components/ui/BentoBox';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import MagicBento from '@/components/ui/MagicBento';
import { Skeleton, TableSkeletonRows } from '@/components/ui/Skeleton';
import { YEAR_OPTIONS } from '@/lib/format';
import type { DashboardAnalytics, YearFilter } from '@/types/eyespy';
import { AiChatbot } from './AiChatbot';
import { SecondaryChartsGrid, TrendChartCard } from './AnalyticsCharts';
import { BENTO_FLUSH_STYLE, useDashboardBentoProps } from './dashboardBentoConfig';
import { HotspotTable } from './HotspotTable';
import { KpiGrid } from './KpiGrid';
import styles from './DashboardClient.module.css';

// In-memory client cache so switching back between navbar tabs is 0ms instant
const analyticsCache = new Map<YearFilter, DashboardAnalytics>();

function KpiGridSkeleton() {
  return (
    <section
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: 16,
        marginBottom: 20,
      }}
      aria-busy="true"
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={styles.kpiSkeletonCard}>
          <Skeleton width="62%" height={12} />
          <Skeleton width="48%" height={28} />
          <Skeleton width="84%" height={11} />
        </div>
      ))}
    </section>
  );
}

function ChartCardSkeleton({ title, height = 280 }: { title: string; height?: number }) {
  return (
    <Card>
      <CardHeader title={title} description="Memuat data..." />
      <CardBody>
        <Skeleton width="100%" height={height} radius={8} />
      </CardBody>
    </Card>
  );
}

function EmptyYearCard({ year }: { year: YearFilter }) {
  return (
    <BentoCard id="empty-year">
      <CardHeader
        title={`Data tahun ${year} belum tersedia`}
        description="Pilih tahun lain untuk melihat statistiknya."
      />
    </BentoCard>
  );
}

export function DashboardClient() {
  const bentoProps = useDashboardBentoProps();
  const [selectedYear, setSelectedYear] = useState<YearFilter>('2026');
  const [data, setData] = useState<DashboardAnalytics | null>(
    () => analyticsCache.get('2026') ?? null
  );
  const [loading, setLoading] = useState<boolean>(() => !analyticsCache.has('2026'));

  useEffect(() => {
    const cached = analyticsCache.get(selectedYear);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetch(`/api/analytics?year=${encodeURIComponent(selectedYear)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: DashboardAnalytics | null) => {
        if (!cancelled && json) {
          analyticsCache.set(selectedYear, json);
          setData(json);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear]);

  // A year can be missing when its seed file has not been loaded into the database.
  const isEmpty = data !== null && (!data.activeOfficial || data.regionDistribution.length === 0);

  return (
    <div>
      <PageHeader
        as="h2"
        title="Dashboard Analitik Kriminalitas DIY"
        subtitle="Ringkasan statistik dan tren keamanan D.I. Yogyakarta."
        actions={
          <div className={styles.segmented} role="tablist" aria-label="Filter tahun data">
            {YEAR_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={selectedYear === opt.value}
                className={
                  selectedYear === opt.value
                    ? `${styles.segmentBtn} ${styles.segmentBtnActive}`
                    : styles.segmentBtn
                }
                onClick={() => setSelectedYear(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {/* The chatbot keeps one place in the tree, so its conversation survives loading and filters. */}
      <div className={data && loading ? styles.loadingOverlay : undefined}>
        {!data ? <KpiGridSkeleton /> : isEmpty ? null : <KpiGrid data={data} />}

        <section className={styles.mainRow}>
          {!data ? (
            <ChartCardSkeleton title="Perbandingan Statistik Resmi Polda DIY" height={310} />
          ) : isEmpty ? (
            <EmptyYearCard year={data.selectedYear} />
          ) : (
            <TrendChartCard data={data} />
          )}
          <AiChatbot />
        </section>

        {!data ? (
          <>
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 16,
                marginBottom: 20,
              }}
            >
              <ChartCardSkeleton title="Sebaran per Polres / Wilayah" height={230} />
              <ChartCardSkeleton title="Kategori Tindak Pidana Menonjol" height={230} />
              <ChartCardSkeleton title="Lokasi TKP Dominan (Pusiknas)" height={230} />
            </section>

            <Card>
              <CardHeader title="Rekapitulasi Resmi per Wilayah Hukum Polres / Polresta DIY" />
              <CardBody padding="flush">
                <TableSkeletonRows rows={5} cols={5} />
              </CardBody>
            </Card>
          </>
        ) : isEmpty ? null : (
          <>
            <SecondaryChartsGrid data={data} />

            <HotspotTable
              selectedYear={data.selectedYear}
              regions={data.regionDistribution}
              recentIncidents={data.recentIncidents}
            />

            <div className={styles.sourceWrap}>
              <MagicBento
                {...bentoProps}
                items={[
                  {
                    id: 'source-banner',
                    content: (
                      <footer className={styles.sourceBanner}>
                        <span>
                          <strong>Sumber:</strong> Polda DIY, Pusiknas Polri, BPS DIY, dan 5
                          Polres/Polresta DIY.
                        </span>
                      </footer>
                    ),
                  },
                ]}
                columns={1}
                tiltStrength={2}
                style={{
                  ...BENTO_FLUSH_STYLE,
                  gridAutoRows: 'auto',
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
