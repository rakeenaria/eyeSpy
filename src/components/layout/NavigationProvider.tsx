'use client';

import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface NavigationState {
  /** Path of the page being opened; null once that page is on screen. */
  pendingPath: string | null;
  /** True after the first switch between pages without a full reload. */
  hasNavigated: boolean;
  begin: (href: string) => void;
}

const NavigationContext = createContext<NavigationState>({
  pendingPath: null,
  hasNavigated: false,
  begin: () => {},
});

/**
 * Next.js keeps the old page on screen until the new one is ready. This remembers which page was
 * asked for, so the navbar and the page area can switch at the moment of the click.
 */
export function NavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [firstPath] = useState(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);

  // Set while rendering, so the new page already sees it on its first render.
  if (!hasNavigated && pathname !== firstPath) setHasNavigated(true);

  // Tied to the page it started from, so it ends in the same render that shows the new page.
  const pendingPath = pending && pending.from === pathname ? pending.to : null;

  useEffect(() => setPending(null), [pathname]);

  useEffect(() => {
    const cancel = () => setPending(null);
    window.addEventListener('popstate', cancel);
    return () => window.removeEventListener('popstate', cancel);
  }, []);

  const begin = useCallback(
    (href: string) => {
      const to = new URL(href, window.location.href).pathname;
      setPending(to === pathname ? null : { from: pathname, to });
    },
    [pathname]
  );

  const value = useMemo(
    () => ({ pendingPath, hasNavigated, begin }),
    [pendingPath, hasNavigated, begin]
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation() {
  return useContext(NavigationContext);
}
