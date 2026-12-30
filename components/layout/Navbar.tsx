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
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleCategories = categories.filter((category) => !category.hidden);

  useEffect(() => {
    setMounted(true);
  }, []);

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
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/92 backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
      >
        {/* Brand */}
        <Link
          href="/"
          aria-label="KivaroTools home"
          className="group flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <KtMonogram className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none" />
          <span className="font-display text-xl font-extrabold tracking-tight sm:text-[22px]">
            <span className="text-[var(--ink-primary)]">Kivaro</span>
            <span className="text-[var(--accent-primary)]">Tools</span>
          </span>
        </Link>

        {/* Desktop Hub Links */}
        <div className="hidden items-center gap-1 lg:flex">
          {visibleCategories.map((category) => {
            const href = `/${category.id}`;
            const isActive = pathname === href || pathname?.startsWith(`${href}/`);
            return (
              <Link
                key={category.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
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

        {/* Desktop Search */}
        <div className="hidden w-full max-w-xs md:block lg:max-w-[300px]">
          <ToolSearch />
        </div>

        {/* Utility Controls (44x44px touch targets) */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((current) => !current)}
            aria-label={mobileSearchOpen ? 'Close search' : 'Search tools'}
            aria-expanded={mobileSearchOpen}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none md:hidden"
          >
            {mobileSearchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {mounted ? (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
            >
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          ) : (
            <div aria-hidden="true" className="h-11 w-11" />
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((current) => !current)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Search Panel */}
      {mobileSearchOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 md:hidden">
          <ToolSearch onNavigate={() => setMobileSearchOpen(false)} />
        </div>
      )}

      {/* Mobile / Tablet Category Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-4 lg:hidden">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Tool Hubs
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.id}
                  href={`/${category.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <Icon className={`h-4 w-4 shrink-0 ${category.color}`} aria-hidden="true" />
                  <span className="truncate">{DESKTOP_SHORT_LABELS[category.id] || category.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
