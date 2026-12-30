'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

import { categories } from '@/config/toolsData';
import ToolSearch from '@/components/layout/ToolSearch';
import { KtMonogram } from '@/components/brand/KivaroLogo';

const DESKTOP_SHORT_LABELS: Record<string, string> = {
  finance: 'Finance',
  developer: 'Developer',
  document: 'Document',
  media: 'Media',
  seo: 'SEO & Text',
};

export default function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const isHome = pathname === '/';

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleCategories = categories.filter((category) => !category.hidden);

  useEffect(() => {
    if (isHome) setMobileSearchOpen(false);
  }, [isHome]);

  useEffect(() => {
    if (mobileSearchOpen) setMobileMenuOpen(false);
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (mobileMenuOpen) setMobileSearchOpen(false);
  }, [mobileMenuOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  function toggleTheme() {
    const currentlyDark =
      resolvedTheme === 'dark' ||
      (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
    setTheme(currentlyDark ? 'light' : 'dark');
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/95 backdrop-blur-sm">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          aria-label="KivaroTools home"
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <KtMonogram className="h-8 w-8 shrink-0" />
          <span className="font-sans text-xl font-bold tracking-tight">
            <span className="text-[var(--ink-primary)]">Kivaro</span>
            <span className="text-[var(--accent-primary)]">Tools</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {visibleCategories.map((category) => {
            const href = `/${category.id}`;
            const isActive = pathname === href || pathname?.startsWith(`${href}/`);
            return (
              <Link
                key={category.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                  isActive
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {DESKTOP_SHORT_LABELS[category.id] || category.name}
              </Link>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isHome && (
            <div className="hidden w-56 md:block lg:w-60">
              <ToolSearch size="sm" enableShortcut />
            </div>
          )}

          <div className="flex items-center gap-1">
            {!isHome && (
              <button
                type="button"
                onClick={() => setMobileSearchOpen((c) => !c)}
                aria-label={mobileSearchOpen ? 'Close search' : 'Search tools'}
                aria-expanded={mobileSearchOpen}
                className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] md:hidden"
              >
                {mobileSearchOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Search className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title="Toggle color theme"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            >
              <Moon className="h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
              <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((c) => !c)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {!isHome && mobileSearchOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-3 md:hidden">
          <ToolSearch size="sm" onNavigate={() => setMobileSearchOpen(false)} />
        </div>
      )}

      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleCategories.map((category) => (
              <Link
                key={category.id}
                href={`/${category.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {DESKTOP_SHORT_LABELS[category.id] || category.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
