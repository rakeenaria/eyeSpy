'use client';

import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { useNavigation } from '@/components/layout/NavigationProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import MagicBento, { type MagicBentoProps } from './MagicBento';

export const BENTO_DEFAULT_PROPS: Omit<
  MagicBentoProps,
  'items' | 'columns' | 'className' | 'style'
> = {
  rowHeight: 200,
  gap: 16,
  radius: 20,
  enableBorderGlow: true,
  enableSpotlight: false,
  spotlightRadius: 300,
  clickEffect: true,
  enableStars: false,
  particleCount: 24,
  enableTilt: false,
  enableMagnetism: false,
  textAutoHide: true,
  intro: true,
  theme: 'light',
  glowColor: '#2563EB',
};

export function useBentoProps() {
  const { theme } = useTheme();
  const { hasNavigated } = useNavigation();
  return useMemo(
    () => ({
      ...BENTO_DEFAULT_PROPS,
      theme,
      glowColor: theme === 'dark' ? '#D4D4D4' : '#2563EB',
      // After a page switch the cards take over from their placeholders without fading in again.
      intro: !hasNavigated,
    }),
    [theme, hasNavigated]
  );
}

export const BENTO_FLUSH_STYLE = {
  ['--mb-pad' as string]: '0px',
  ['--mb-content-gap' as string]: '0px',
} as CSSProperties;

interface BentoCardProps {
  id?: string;
  children: ReactNode;
  tiltStrength?: number;
  fullHeight?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function BentoCard({
  id = 'bento-card',
  children,
  tiltStrength = 3,
  fullHeight = false,
  className,
  style,
}: BentoCardProps) {
  const bentoProps = useBentoProps();

  return (
    <MagicBento
      {...bentoProps}
      items={[
        {
          id,
          content: (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: '1 1 auto',
                minHeight: 0,
                width: '100%',
                height: fullHeight ? '100%' : undefined,
              }}
            >
              {children}
            </div>
          ),
        },
      ]}
      columns={1}
      tiltStrength={tiltStrength}
      className={className}
      style={{
        ...BENTO_FLUSH_STYLE,
        gridAutoRows: fullHeight ? '1fr' : 'auto',
        height: fullHeight ? '100%' : undefined,
        ...style,
      }}
    />
  );
}
