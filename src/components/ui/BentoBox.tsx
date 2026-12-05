'use client';

import type { CSSProperties, ReactNode } from 'react';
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
  return (
    <MagicBento
      {...BENTO_DEFAULT_PROPS}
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
