import { Suspense } from 'react';
import { LaporanClient } from '@/components/laporan/LaporanClient';
import { LaporanSkeleton } from '@/components/laporan/LaporanSkeleton';

export default function LaporanPage() {
  return (
    <Suspense fallback={<LaporanSkeleton />}>
      <LaporanClient />
    </Suspense>
  );
}
