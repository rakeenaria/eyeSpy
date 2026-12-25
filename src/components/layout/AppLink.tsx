'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useNavigation } from './NavigationProvider';

type AppLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string };

/** Internal link that shows the target page's placeholder as soon as it is clicked. */
export function AppLink({ href, ...props }: AppLinkProps) {
  const { begin } = useNavigation();
  // onNavigate skips clicks that leave this page open, such as ctrl+click for a new tab.
  return <Link {...props} href={href} onNavigate={() => begin(href)} />;
}
