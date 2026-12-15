'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BarChart3, Camera, FileText, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import styles from './TopNavbar.module.css';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: BarChart3, match: (p: string) => p === '/' },
  { href: '/cctv', label: 'CCTV Publik', icon: Camera, match: (p: string) => p.startsWith('/cctv') },
  { href: '/laporan', label: 'Laporan', icon: FileText, match: (p: string) => p.startsWith('/laporan') },
];

export function TopNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { theme, mounted, setTheme } = useTheme();
  const isDark = mounted && theme === 'dark';

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <div className={styles.brandGroup}>
          <Link href="/" className={styles.brand} onClick={() => setOpen(false)}>
            <img src="/logo.png" alt="EyeSpy" className={styles.brandLogo} />
          </Link>

          <nav aria-label="Navigasi utama">
            <ul className={styles.navList}>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      className={
                        active ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                      }
                    >
                      <Icon size={15} strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className={styles.actions}>
          <div className={styles.themeSwitch} role="group" aria-label="Pilih tema tampilan">
            <span className={styles.themeThumb} aria-hidden="true" />
            <button
              type="button"
              className={`${styles.themeOption} ${styles.themeOptionLight}`}
              onClick={() => setTheme('light')}
              aria-pressed={!isDark}
              aria-label="Mode Terang"
              title="Mode Terang"
            >
              <Sun size={15} strokeWidth={2} className={styles.themeIcon} />
            </button>
            <button
              type="button"
              className={`${styles.themeOption} ${styles.themeOptionDark}`}
              onClick={() => setTheme('dark')}
              aria-pressed={isDark}
              aria-label="Mode Gelap"
              title="Mode Gelap"
            >
              <Moon size={15} strokeWidth={2} className={styles.themeIcon} />
            </button>
          </div>

          <button
            type="button"
            className={styles.menuToggle}
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className={styles.mobileMenu}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={
                  active ? `${styles.mobileLink} ${styles.mobileLinkActive}` : styles.mobileLink
                }
              >
                <Icon size={16} strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </header>
  );
}
