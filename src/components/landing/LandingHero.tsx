import { DiyMap3D } from './DiyMap3D';
import styles from './LandingHero.module.css';

export function LandingHero() {
  return (
    <section id="landing-hero" className={styles.hero} aria-labelledby="landing-hero-title">
      <div className={styles.copy}>
        <h1 id="landing-hero-title" className={styles.title}>
          Semua Mata untuk Jogja yang Lebih{' '}
          <span className={styles.highlight}>Aman, Tenteram, dan Nyaman</span>
        </h1>
      </div>

      <div className={styles.visual}>
        <DiyMap3D />
      </div>
    </section>
  );
}
