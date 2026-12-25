import { Skeleton } from '@/components/ui/Skeleton';
import styles from './LandingHero.module.css';

/** Widths of the four lines of the real title. */
const TITLE_LINES = ['8.6em', '7.7em', '7.9em', '5.8em'];

export function LandingHeroSkeleton() {
  return (
    <section className={styles.hero} aria-busy="true" aria-label="Memuat halaman">
      <div className={`${styles.title} ${styles.titleSkeleton}`}>
        {TITLE_LINES.map((width) => (
          <Skeleton key={width} width={width} height="0.76em" radius="0.16em" />
        ))}
      </div>
      <div className={`${styles.visual} ${styles.visualSkeleton}`}>
        <Skeleton height="auto" radius={24} style={{ aspectRatio: 2.1 }} />
      </div>
    </section>
  );
}
