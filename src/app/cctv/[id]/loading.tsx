import { Card, CardBody } from '@/components/ui/Card';
import skeleton from '@/components/ui/PageSkeleton.module.css';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './page.module.css';

export default function CctvDetailLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-busy="true">
      <Skeleton width={210} height={16} />
      <Skeleton width={320} height={28} />
      <div className={styles.detailGrid}>
        <Card className={skeleton.card}>
          <CardBody>
            <Skeleton width="100%" height="auto" radius={8} style={{ aspectRatio: '16 / 9' }} />
          </CardBody>
        </Card>
        <Card className={skeleton.card}>
          <CardBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Skeleton width="55%" height={18} />
              <Skeleton width="100%" height={36} />
              <Skeleton width="100%" height={120} />
              <Skeleton width="100%" height={36} />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
