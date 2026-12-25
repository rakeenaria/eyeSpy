import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CctvPlayer } from '@/components/cctv/CctvPlayer';
import { ReportIncidentForm } from '@/components/cctv/ReportIncidentForm';
import { AppLink } from '@/components/layout/AppLink';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { BentoCard } from '@/components/ui/BentoBox';
import { CardBody, CardHeader } from '@/components/ui/Card';
import { findPublicCctvCamera } from '@/lib/services/jogja-cctv';
import { getCrimeTypeOptions } from '@/lib/services/reports';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export default async function CctvDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const [{ camera, nearbyLive }, crimeTypes] = await Promise.all([
    findPublicCctvCamera(decodedId),
    getCrimeTypeOptions(),
  ]);

  if (!camera) {
    notFound();
  }

  return (
    <div>
      <AppLink href="/cctv" className={styles.backLink}>
        <ArrowLeft size={14} />
        <span>Kembali ke Peta &amp; Daftar CCTV Publik</span>
      </AppLink>

      <PageHeader
        title={camera.displayName}
        subtitle={`${camera.groupName} • ${camera.sourceLabel}`}
        actions={
          <Badge tone={camera.connected ? 'success' : 'danger'} withDot>
            {camera.connected ? 'Live Aktif' : 'Pemeliharaan'}
          </Badge>
        }
      />

      <div className={styles.detailGrid}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <CctvPlayer
            cameraName={camera.displayName}
            sourceLabel={camera.sourceLabel}
            liveUrl={camera.streamUrl}
            connected={camera.connected}
          />

          {!camera.connected && nearbyLive.length > 0 ? (
            <BentoCard id="cctv-nearby-live" tiltStrength={2}>
              <CardHeader
                title="Kamera Aktif Lainnya"
                description="Siaran langsung lain yang sedang aktif."
              />
              <CardBody padding="compact">
                <div className={styles.nearbyGrid}>
                  {nearbyLive.map((cam) => (
                    <AppLink
                      key={cam.slug}
                      href={`/cctv/${encodeURIComponent(cam.slug)}`}
                      className={styles.nearbyLink}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cam.displayName}
                      </span>
                      <ArrowRight size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
                    </AppLink>
                  ))}
                </div>
              </CardBody>
            </BentoCard>
          ) : null}
        </div>

        <ReportIncidentForm
          cameraId={camera.externalCameraId}
          cameraName={camera.displayName}
          groupName={camera.groupName}
          crimeTypes={crimeTypes}
        />
      </div>
    </div>
  );
}
