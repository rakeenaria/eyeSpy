'use client';

import Grainient from '@/components/ui/Grainient';
import { useTheme } from './ThemeProvider';

const LIGHT_BG_COLORS = ['#2191ff', '#4991ff', '#6db6fb', '#8bc7ff', '#def3ff'];
const DARK_BG_COLORS = ["#000000","#000000","#00041f","#002671"];

export function ThemedBackground() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="page-bg-layer" aria-hidden="true">
      <Grainient
        colors={isDark ? DARK_BG_COLORS : LIGHT_BG_COLORS}
        angle={55}
        flow={0.8}
        silk={0.35}
        grainAmount={0}
        lightMode={!isDark}
      />
    </div>
  );
}
