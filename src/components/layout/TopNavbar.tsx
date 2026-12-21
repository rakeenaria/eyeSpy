'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import styles from './TopNavbar.module.css';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', match: (p: string) => p === '/' },
  { href: '/cctv', label: 'CCTV', match: (p: string) => p.startsWith('/cctv') },
  { href: '/laporan', label: 'Laporan', match: (p: string) => p.startsWith('/laporan') },
];

export function TopNavbar() {
  const pathname = usePathname();
  const innerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [inHero, setInHero] = useState(() => pathname === '/');
  const { theme, mounted, setTheme } = useTheme();
  const isDark = mounted && theme === 'dark';

  useEffect(() => {
    if (pathname !== '/') {
      setInHero(false);
      return;
    }

    let rafId = 0;
    let mo: MutationObserver | null = null;

    const update = () => {
      rafId = 0;
      const hero = document.getElementById('landing-hero');
      if (!hero) {
        setInHero(false);
        return false;
      }
      const navHeight = innerRef.current?.offsetHeight || 56;
      setInHero(hero.getBoundingClientRect().bottom > navHeight);
      return true;
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    if (!update()) {
      mo = new MutationObserver(() => {
        if (document.getElementById('landing-hero')) {
          mo?.disconnect();
          mo = null;
          scheduleUpdate();
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } else {
      scheduleUpdate();
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      mo?.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [pathname]);

  const isTransparent = pathname === '/' && inHero && !open;

  return (
    <header
      className={
        isTransparent ? `${styles.navbar} ${styles.navbarTransparent}` : styles.navbar
      }
    >
      <div ref={innerRef} className={styles.inner}>
        <Link href="/" className={styles.brand} onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="EyeSpy" className={styles.brandLogo} />
        </Link>

        <nav className={styles.nav} aria-label="Navigasi utama">
          <ul className={styles.navList}>
            {NAV_ITEMS.map((item) => {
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
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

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
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </header>
  );
}
