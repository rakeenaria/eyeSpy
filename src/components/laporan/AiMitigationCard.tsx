'use client';

import { BentoCard } from '@/components/ui/BentoBox';
import { CardBody, CardHeader } from '@/components/ui/Card';
import { MarkdownView } from '@/components/ui/MarkdownView';
import { Skeleton } from '@/components/ui/Skeleton';
import styles from './AiMitigationCard.module.css';

export const AI_CARD_HEADER = {
  title: 'Analisis AI & Rekomendasi Mitigasi',
  description: 'Ringkasan pola kejahatan dan langkah pencegahan di D.I. Yogyakarta.',
};

export function AiSummarySkeleton() {
  return (
    <div className={styles.scrollArea} aria-busy="true">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <Skeleton width="38%" height={16} />
        <Skeleton width="100%" height={13} />
        <Skeleton width="94%" height={13} />
        <Skeleton width="78%" height={13} />
        <Skeleton width="42%" height={16} style={{ marginTop: 8 }} />
        <Skeleton width="96%" height={13} />
        <Skeleton width="88%" height={13} />
      </div>
    </div>
  );
}

interface AiMitigationCardProps {
  content: string;
  model?: string;
  loading: boolean;
}

export function AiMitigationCard({ content, loading }: AiMitigationCardProps) {
  return (
    <BentoCard id="ai-mitigation" tiltStrength={2}>
      <CardHeader {...AI_CARD_HEADER} />
      <CardBody padding="flush">
        {loading ? (
          <AiSummarySkeleton />
        ) : (
          <div className={styles.scrollArea}>
            <MarkdownView content={content} animate />
          </div>
        )}
      </CardBody>
    </BentoCard>
  );
}
