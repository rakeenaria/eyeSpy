import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import skeleton from '@/components/ui/PageSkeleton.module.css';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './CctvCatalogClient.module.css';

export const CCTV_HEADER = {
  title: 'Peta & Daftar CCTV Publik DIY',
  subtitle: 'Pantau siaran langsung kamera CCTV publik di DIY.',
};

export const INSPECTOR_HEADER = {
  title: 'Pratinjau Siaran Kamera',
  description: 'Pilih titik di peta untuk menonton.',
};

export function InspectorSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton width="72%" height={18} />
      <Skeleton width="50%" height={12} />
      <Skeleton width="100%" height={195} radius={8} />
      <Skeleton width="100%" height={36} radius={8} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        <Skeleton width="100%" height={34} />
        <Skeleton width="100%" height={34} />
        <Skeleton width="100%" height={34} />
      </div>
    </div>
  );
}

/** Loading version of the CCTV page. */
export function CctvSkeleton() {
  return (
    <div aria-busy="true">
      <PageHeader {...CCTV_HEADER} actions={<Skeleton width={208} height={35} radius={8} />} />

      <div className={`${styles.statsWrap} ${styles.statsSkeleton}`}>
        {['58%', '54%', '56%'].map((width) => (
          <Card key={width} className={skeleton.card}>
            <div className={styles.statCard}>
              <Skeleton width={width} height={14} />
              <Skeleton width={56} height={24} />
            </div>
          </Card>
        ))}
      </div>

      <div className={styles.toolbarWrap}>
        <Card className={skeleton.card}>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Skeleton height={36} radius={8} />
            </div>
            <Skeleton width={150} height={36} radius={8} />
            <Skeleton width={220} height={36} radius={8} />
          </div>
        </Card>
      </div>

      <div className={styles.mapLayout}>
        <div className={styles.mapSkeleton}>
          <Skeleton width="86%" height={28} />
          <Skeleton className={styles.mapSkeletonCanvas} />
        </div>
        <Card className={skeleton.card}>
          <CardHeader {...INSPECTOR_HEADER} />
          <CardBody padding="compact">
            <InspectorSkeleton />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
