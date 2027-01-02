'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useRef, useState } from 'react';

import { categories, tools } from '@/config/toolsData';
import ToolSearch from '@/components/layout/ToolSearch';
import { KtMonogram } from '@/components/brand/KivaroLogo';

const DESKTOP_SHORT_LABELS: Record<string, string> = {
  finance: 'Finance',
  developer: 'Developer',
  document: 'Document',
  media: 'Media',
  seo: 'SEO & Text',
};

export default function RedesignHeader() {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const navRowRef = useRef<HTMLDivElement>(null);

  const visibleCategories = useMemo(
    () => categories.filter((category) => !category.hidden),
    []
  );

  const toolsByCategory = useMemo(() => {
    const map = new Map<string, typeof tools>();
    for (const cat of visibleCategories) {
      map.set(
        cat.id,
        tools.filter(
          (t) => t.categoryId === cat.id && t.status === 'published' && !t.hidden
        )
      );
    }
    return map;
  }, [visibleCategories]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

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
        setOpenDropdown(null);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (navRowRef.current && !navRowRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Row 1: ~64px — Logo left, wide centered search (up to 670px), theme toggle right */}
      <div className="mx-auto flex h-16 w-full max-w-[1334px] items-center justify-between gap-4 px-4">
        <Link
          href="/"
          aria-label="KivaroTools home"
          className="group flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <KtMonogram className="h-9 w-9 shrink-0" />
          <span className="font-sans text-xl font-extrabold tracking-tight sm:text-2xl">
            <span className="text-slate-900 dark:text-white">Kivaro</span>
            <span className="text-blue-600 dark:text-blue-500">Tools</span>
          </span>
        </Link>

        {/* Centered wide search on desktop */}
        <div className="hidden w-full max-w-[670px] flex-1 md:block">
          <ToolSearch />
        </div>

        {/* Right actions (44x44 touch targets) */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((c) => !c)}
            aria-label={mobileSearchOpen ? 'Close search' : 'Search tools'}
            aria-expanded={mobileSearchOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none md:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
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
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          ) : (
            <div aria-hidden="true" className="h-11 w-11" />
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((c) => !c)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: ~48px — Centered category navigation with chevron tool dropdowns (desktop >= 1024px) */}
      <nav
        aria-label="Main navigation"
        className="hidden border-t border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          ref={navRowRef}
          className="mx-auto flex h-12 w-full max-w-[1334px] items-center justify-center gap-2 px-4"
        >
          {visibleCategories.map((category) => {
            const href = `/${category.id}`;
            const isActive = pathname === href || pathname?.startsWith(`${href}/`);
            const isDropdownOpen = openDropdown === category.id;
            const catTools = toolsByCategory.get(category.id) || [];
            const label = DESKTOP_SHORT_LABELS[category.id] || category.name;

            return (
              <div key={category.id} className="relative flex items-center">
                <Link
                  href={href}
                  className={`inline-flex min-h-[44px] items-center rounded-l-lg pl-2.5 pr-0.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {label}
                </Link>

                <button
                  type="button"
                  data-parity-allowed="category-dropdown"
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="menu"
                  aria-label={`Show ${label} tools`}
                  onClick={() =>
                    setOpenDropdown((prev) => (prev === category.id ? null : category.id))
                  }
                  className={`inline-flex h-11 w-6 items-center justify-center rounded-r-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                    isDropdownOpen || isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-400 hover:text-slate-900 dark:text-slate-500 dark:hover:text-white'
                  }`}
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                      isDropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isDropdownOpen && catTools.length > 0 && (
                  <div
                    role="menu"
                    data-parity-allowed="category-dropdown"
                    className="absolute left-0 top-full z-[60] mt-1 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900"
                  >
                    {catTools.map((tool) => (
                      <Link
                        key={tool.id}
                        role="menuitem"
                        href={`/${tool.categoryId}/${tool.slug}`}
                        onClick={() => setOpenDropdown(null)}
                        className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
                      >
                        {tool.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Mobile search panel */}
      {mobileSearchOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-900">
          <ToolSearch onNavigate={() => setMobileSearchOpen(false)} />
        </div>
      )}

      {/* Mobile / Tablet category menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Categories
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.id}
                  href={`/${category.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:text-slate-300 dark:hover:border-blue-900 dark:hover:bg-blue-950/30 dark:hover:text-blue-400"
                >
                  <Icon className={`h-4 w-4 shrink-0 ${category.color}`} aria-hidden="true" />
                  <span className="truncate">{category.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
