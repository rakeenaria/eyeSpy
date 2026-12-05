'use client';

import { Badge } from '@/components/ui/Badge';
import { BentoCard } from '@/components/ui/BentoBox';
import { CardBody, CardHeader } from '@/components/ui/Card';
import { MarkdownView } from '@/components/ui/MarkdownView';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './AiMitigationCard.module.css';

interface AiMitigationCardProps {
  content: string;
  model: string;
  loading: boolean;
  basisLabel?: string;
}

export function AiMitigationCard({
  content,
  model,
  loading,
  basisLabel,
}: AiMitigationCardProps) {
  return (
    <BentoCard id="ai-mitigation" tiltStrength={2}>
      <CardHeader
        title="Analisis AI & Rekomendasi Mitigasi"
        description={
          basisLabel ||
          'Menguasai seluruh statistik resmi kepolisian, pola kerawanan wilayah, dan arsip insiden kejahatan di D.I. Yogyakarta.'
        }
        action={
          <Badge tone="accent">
            {model === 'database-summary' ? 'Analitik AI' : 'Groq AI'}
          </Badge>
        }
      />
      <CardBody padding="flush">
        <div className={styles.scrollArea}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }} aria-busy="true">
              <Skeleton width="38%" height={16} />
              <Skeleton width="100%" height={13} />
              <Skeleton width="94%" height={13} />
              <Skeleton width="78%" height={13} />
              <Skeleton width="42%" height={16} style={{ marginTop: 8 }} />
              <Skeleton width="96%" height={13} />
              <Skeleton width="88%" height={13} />
            </div>
          ) : (
            <MarkdownView content={content} animate />
          )}
        </div>
      </CardBody>
    </BentoCard>
  );
}
