'use client';

import type { ReactNode } from 'react';
import { useNavigation } from './NavigationProvider';
import styles from './PageFrame.module.css';
import { RoutePlaceholder } from './RoutePlaceholder';

/** Page area: swaps the old page for the next page's placeholder until that page is ready. */
export function PageFrame({ children }: { children: ReactNode }) {
  const { pendingPath, hasNavigated } = useNavigation();

  return (
    <>
      <main
        className={pendingPath ? `page-shell ${styles.leaving}` : 'page-shell'}
        data-navigated={hasNavigated ? '' : undefined}
      >
        {children}
      </main>
      {pendingPath ? (
        <div className={styles.placeholder} role="status" aria-label="Memuat halaman">
          <div className="page-shell">
            <RoutePlaceholder path={pendingPath} />
          </div>
        </div>
      ) : null}
    </>
  );
}
