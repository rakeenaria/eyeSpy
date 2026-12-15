import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Heading level for the title; use 'h2' when the page already has its own h1. */
  as?: 'h1' | 'h2';
}

export function PageHeader({ title, subtitle, actions, as: Heading = 'h1' }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Heading className={styles.title}>{title}</Heading>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </header>
  );
}
