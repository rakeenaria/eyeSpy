'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import skeleton from '@/components/ui/PageSkeleton.module.css';
import { Skeleton, TableSkeletonRows } from '@/components/ui/Skeleton';
import { AI_CARD_HEADER, AiSummarySkeleton } from './AiMitigationCard';
import styles from './LaporanClient.module.css';

export const LAPORAN_HEADER = {
  title: 'Rekapitulasi Laporan Kejahatan DIY',
  subtitle: 'Daftar laporan kejadian dan rekap lokasi rawan di DIY.',
};

export const INCIDENTS_HEADER = {
  title: 'Daftar Laporan Kejadian',
  description: 'Diurutkan dari kejadian terbaru.',
};

/** Loading version of the reports page. */
export function LaporanSkeleton() {
  return (
    <div className={styles.stack} aria-busy="true">
      <PageHeader {...LAPORAN_HEADER} actions={<Skeleton width={196} height={35} radius={8} />} />

      <Card className={skeleton.card}>
        <CardHeader {...AI_CARD_HEADER} />
        <CardBody padding="flush">
          <AiSummarySkeleton />
        </CardBody>
      </Card>

      <Card className={skeleton.card}>
        <div className={styles.toolbar}>
          <Skeleton width={124} height={36} radius={8} />
          <Skeleton width={124} height={36} radius={8} />
          <Skeleton width={138} height={36} radius={8} />
          <div className={styles.searchWrap}>
            <Skeleton height={36} radius={8} />
          </div>
        </div>
      </Card>

      <Card className={skeleton.card}>
        <CardHeader {...INCIDENTS_HEADER} />
        <CardBody padding="flush">
          <TableSkeletonRows rows={7} cols={6} />
        </CardBody>
      </Card>
    </div>
  );
}
