'use client';

import { usePathname } from 'next/navigation';
import CctvDetailLoading from '@/app/cctv/[id]/loading';
import LaporanDetailLoading from '@/app/laporan/[id]/loading';
import LokasiLaporanLoading from '@/app/laporan/lokasi/[id]/loading';
import { CctvSkeleton } from '@/components/cctv/CctvSkeleton';
import { LandingHeroSkeleton } from '@/components/landing/LandingHeroSkeleton';
import { LaporanSkeleton } from '@/components/laporan/LaporanSkeleton';

/** Loading version of the page at `path`, or of the current page when no path is given. */
export function RoutePlaceholder({ path }: { path?: string }) {
  const pathname = usePathname();
  const target = path ?? pathname;

  if (target === '/cctv') return <CctvSkeleton />;
  if (target.startsWith('/cctv/')) return <CctvDetailLoading />;
  if (target === '/laporan') return <LaporanSkeleton />;
  if (target.startsWith('/laporan/lokasi/')) return <LokasiLaporanLoading />;
  if (target.startsWith('/laporan/')) return <LaporanDetailLoading />;
  return <LandingHeroSkeleton />;
}
