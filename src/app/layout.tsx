import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { NavigationProvider } from '@/components/layout/NavigationProvider';
import { PageFrame } from '@/components/layout/PageFrame';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { ThemedBackground } from '@/components/theme/ThemedBackground';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { THEME_STORAGE_KEY } from '@/components/theme/themeConstants';
import '@/styles/globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var t=(s==='dark'||s==='light')?s:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'eyeSpy — Intelijen Keamanan & CCTV Publik D.I. Yogyakarta',
  description:
    'Platform pemantauan CCTV publik Jogja Istimewa, analitik data kriminalitas riil D.I. Yogyakarta, dan asisten AI keamanan.',
  icons: {
    icon: '/images/icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <ThemedBackground />
          <NavigationProvider>
            <TopNavbar />
            <PageFrame>{children}</PageFrame>
          </NavigationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
