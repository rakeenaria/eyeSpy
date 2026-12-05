import { NextResponse } from 'next/server';
import { listPublicCctvCameras } from '@/lib/services/jogja-cctv';
import { getCrimeTypeOptions } from '@/lib/services/reports';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [catalog, crimeTypes] = await Promise.all([
      listPublicCctvCameras(),
      getCrimeTypeOptions().catch(() => []),
    ]);
    return NextResponse.json({ ...catalog, crimeTypes });
  } catch (error) {
    console.error('[GET /api/cctv]', error);
    return NextResponse.json(
      { error: 'Gagal memuat katalog CCTV publik.' },
      { status: 500 }
    );
  }
}
