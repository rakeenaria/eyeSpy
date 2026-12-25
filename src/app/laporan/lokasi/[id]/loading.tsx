import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import skeleton from '@/components/ui/PageSkeleton.module.css';
import { Skeleton, TableSkeletonRows } from '@/components/ui/Skeleton';

export default function LokasiLaporanLoading() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} aria-busy="true">
      <Skeleton width={220} height={16} />
      <Skeleton width={340} height={28} />
      <Card className={skeleton.card}>
        <CardHeader
          title="Riwayat Kasus"
          description="Daftar kejadian yang tercatat di lokasi ini."
        />
        <CardBody padding="flush">
          <TableSkeletonRows rows={6} cols={5} />
        </CardBody>
      </Card>
    </div>
  );
}
