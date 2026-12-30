'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Clock,
  Code2,
  Database,
  FileText,
  Globe,
  LayoutGrid,
  LockKeyhole,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import { getToolShortName, getToolSummary, isHybridTool } from '@/config/toolPresentation';
import { SALARY_COUNTRIES, type SalaryRegion } from '@/config/salaryCountries';
import { HOME_FAQS } from '@/config/homeFaqs';

export { HOME_FAQS };

type FilterCategory = 'all' | CategoryId;
type RegionFilter = 'All' | SalaryRegion;

interface RecentToolEntry {
  href: string;
  name: string;
}

const RECENT_STORAGE_KEY = 'kivarotools_recent_tools_v1';

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  document: 'Document & PDF',
  developer: 'Developer',
  finance: 'Finance & Tax',
  media: 'Media & Images',
  seo: 'SEO & Text',
};

const CATEGORY_DOT_COLORS: Record<string, string> = {
  document: 'bg-[var(--cat-document)]',
  developer: 'bg-[var(--cat-developer)]',
  finance: 'bg-[var(--cat-finance)]',
  media: 'bg-[var(--cat-media)]',
  seo: 'bg-[var(--cat-seo)]',
};

const WORKFLOW_LANE_DEFS = [
  {
    id: 'documents-pdf',
    title: 'Edit & Sanitize PDFs',
    subtitle: 'Merge, compress, redact PII, sign, and convert documents locally.',
    icon: FileText,
    dotClass: 'bg-[var(--cat-document)]',
    iconClass: 'text-[var(--cat-document)]',
    categoryFallback: 'document' as CategoryId,
    preferredSlugs: ['compress-pdf', 'pdf-merge-split', 'pdf-scrubber', 'pdf-signer-bates-stamper'],
  },
  {
    id: 'inspect-data',
    title: 'Inspect & Query Data',
    subtitle: 'Open SQLite, DuckDB, Parquet, JSON, and HAR captures in browser RAM.',
    icon: Database,
    dotClass: 'bg-[var(--cat-developer)]',
    iconClass: 'text-[var(--cat-developer)]',
    categoryFallback: 'developer' as CategoryId,
    preferredSlugs: ['sqlite-viewer', 'parquet-viewer', 'json-formatter', 'har-analyzer'],
  },
  {
    id: 'finance-tax',
    title: 'Model Salaries & Finance',
    subtitle: 'Estimate take-home pay, mortgages, EMIs, and watermark-free PDF invoices.',
    icon: Calculator,
    dotClass: 'bg-[var(--cat-finance)]',
    iconClass: 'text-[var(--cat-finance)]',
    categoryFallback: 'finance' as CategoryId,
    preferredSlugs: ['salary-calculator', 'mortgage-calculator', 'emi-calculator', 'invoice-generator'],
  },
  {
    id: 'code-media',
    title: 'Optimize Media & SEO',
    subtitle: 'Transcode HEIC/WebP images, generate static QRs, and validate llms.txt.',
    icon: Code2,
    dotClass: 'bg-[var(--cat-media)]',
    iconClass: 'text-[var(--cat-media)]',
    categoryFallback: 'media' as CategoryId,
    preferredSlugs: ['heic-to-jpg', 'image-compressor', 'llms-txt-generator', 'qr-generator'],
  },
] as const;

const REGION_TABS: RegionFilter[] = ['All', 'Americas', 'Europe', 'APAC', 'MENA', 'Africa'];

export default function HomeClient() {
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [inlineFilter, setInlineFilter] = useState('');
  const [activeRegion, setActiveRegion] = useState<RegionFilter>('All');
  const [recentTools, setRecentTools] = useState<RecentToolEntry[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setRecentTools(
          parsed
            .filter(
              (item): item is RecentToolEntry =>
                Boolean(item && typeof item.href === 'string' && typeof item.name === 'string')
            )
            .slice(0, 5)
        );
      }
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  function recordToolVisit(href: string, name: string) {
    try {
      const next = [{ href, name }, ...recentTools.filter((item) => item.href !== href)].slice(0, 5);
      setRecentTools(next);
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function clearRecentTools() {
    setRecentTools([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  const visibleCategories = useMemo(
    () => categories.filter((category) => !category.hidden),
    []
  );

  const publishedTools = useMemo(
    () => tools.filter((tool) => tool.status === 'published' && !tool.hidden),
    []
  );

  const hybridTools = useMemo(
    () => publishedTools.filter((tool) => isHybridTool(tool)),
    [publishedTools]
  );

  const localOnlyCount = publishedTools.length - hybridTools.length;

  const resolvedWorkflowLanes = useMemo(() => {
    const bySlug = new Map(publishedTools.map((t) => [t.slug, t]));

    return WORKFLOW_LANE_DEFS.map((lane) => {
      const matched = lane.preferredSlugs
        .map((slug) => bySlug.get(slug))
        .filter((t): t is (typeof publishedTools)[number] => Boolean(t));

      if (matched.length < 4) {
        const used = new Set(matched.map((t) => t.slug));
        for (const candidate of publishedTools) {
          if (candidate.categoryId === lane.categoryFallback && !used.has(candidate.slug)) {
            matched.push(candidate);
            used.add(candidate.slug);
            if (matched.length === 4) break;
          }
        }
      }

      return {
        ...lane,
        links: matched.map((tool) => ({
          label: getToolShortName(tool),
          href: `/${tool.categoryId}/${tool.slug}`,
          hybrid: isHybridTool(tool),
        })),
      };
    });
  }, [publishedTools]);

  const filteredTools = useMemo(() => {
    const q = inlineFilter.trim().toLowerCase();
    return publishedTools.filter((tool) => {
      if (activeCategory !== 'all' && tool.categoryId !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const shortName = getToolShortName(tool).toLowerCase();
      const summary = getToolSummary(tool).toLowerCase();
      return (
        shortName.includes(q) ||
        summary.includes(q) ||
        tool.name.toLowerCase().includes(q) ||
        tool.slug.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q)
      );
    });
  }, [publishedTools, activeCategory, inlineFilter]);

  const filteredCountries = useMemo(() => {
    if (activeRegion === 'All') return SALARY_COUNTRIES;
    return SALARY_COUNTRIES.filter((c) => c.region === activeRegion);
  }, [activeRegion]);

  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* =====================================================================
         1. PRECISION WORKBENCH HERO
         ===================================================================== */}
      <section className="workbench-grid-bg border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-local-ink)]" aria-hidden="true" />
              <span>{localOnlyCount} In-Browser</span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
              <span>{hybridTools.length} Local + API</span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
              <span>No Signup</span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[46px] lg:leading-[1.12]">
              Fast browser utilities.
              <span className="mt-1 block text-[var(--accent-primary)]">
                Built to keep files on your device.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-secondary)] sm:text-lg">
              {publishedTools.length} free tools for PDFs, developer data, media, SEO, and{' '}
              {SALARY_COUNTRIES.length} country salary calculators—no account walls, no watermarks,
              and clear labels wherever a live API lookup is used.
            </p>

            {/* Hub Jump Pills (Crawlable SSR + 44px touch targets) */}
            <div className="mt-7 flex flex-wrap items-center gap-2">
              {visibleCategories.map((cat) => {
                const count = publishedTools.filter((t) => t.categoryId === cat.id).length;
                return (
                  <Link
                    key={cat.id}
                    href={`/${cat.id}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${CATEGORY_DOT_COLORS[cat.id] || 'bg-[var(--accent-primary)]'}`}
                      aria-hidden="true"
                    />
                    <span>{CATEGORY_SHORT_LABELS[cat.id] || cat.name}</span>
                    <span className="font-mono text-[11px] font-normal text-[var(--ink-muted)]">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Precision Spec Strip */}
            <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--border-subtle)] pt-5 font-mono text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[var(--ink-muted)]">Published</dt>
                <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  {publishedTools.length} Utilities
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Salary Tax Models</dt>
                <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  {SALARY_COUNTRIES.length} Countries
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Local Only</dt>
                <dd className="mt-0.5 font-semibold text-[var(--signal-local-ink)]">
                  {localOnlyCount} In-Browser
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Live Lookup</dt>
                <dd className="mt-0.5 font-semibold text-[var(--signal-hybrid-ink)]">
                  {hybridTools.length} Local + API
                </dd>
              </div>
            </dl>
          </div>

          {/* Recently Used Strip (Rendered only after >=1 visit; localStorage only) */}
          {recentTools.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-5">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--ink-muted)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Recent:
              </span>
              {recentTools.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  {item.name}
                </Link>
              ))}
              <button
                type="button"
                onClick={clearRecentTools}
                aria-label="Clear recently used tools stored locally in your browser"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
         2. FOUR TASK-FIRST WORKFLOW LANES
         ===================================================================== */}
      <section
        aria-labelledby="workflow-lanes-heading"
        className="border-b border-[var(--border-subtle)] bg-[var(--surface-card)]"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2
                id="workflow-lanes-heading"
                className="font-display text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
              >
                Start by Task
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Jump directly into common document, data, finance, and media workflows.
              </p>
            </div>
            <a
              href="#tool-library"
              className="inline-flex min-h-[44px] items-center gap-1 self-start text-sm font-semibold text-[var(--accent-primary)] hover:underline sm:self-auto"
            >
              Browse all {publishedTools.length} tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedWorkflowLanes.map((lane) => {
              const Icon = lane.icon;
              return (
                <div
                  key={lane.id}
                  className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${lane.iconClass}`} aria-hidden="true" />
                    <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)]">
                      {lane.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[var(--ink-secondary)]">
                    {lane.subtitle}
                  </p>
                  <ul className="mt-4 space-y-1 border-t border-[var(--border-subtle)] pt-3">
                    {lane.links.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => recordToolVisit(item.href, item.label)}
                          className="group flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-card)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                        >
                          <span className="truncate">{item.label}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
         3. UNIFIED TOOL DIRECTORY (SINGLE SSR-CRAWLABLE LIBRARY)
         ===================================================================== */}
      <section
        id="tool-library"
        aria-labelledby="tool-library-heading"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-[var(--accent-primary)]">
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                Complete Directory
              </span>
            </div>
            <h2
              id="tool-library-heading"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
            >
              All {publishedTools.length} Browser Tools
            </h2>
          </div>

          {/* Inline Filter */}
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              type="search"
              value={inlineFilter}
              onChange={(e) => setInlineFilter(e.target.value)}
              placeholder="Filter by tool, format, or task..."
              aria-label="Filter tools in directory"
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] pl-9 pr-9 text-sm text-[var(--ink-primary)] outline-none transition-colors placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-soft)] motion-reduce:transition-none"
            />
            {inlineFilter && (
              <button
                type="button"
                onClick={() => setInlineFilter('')}
                aria-label="Clear tool filter"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 overflow-x-auto pb-2">
          <div className="flex min-w-max gap-2" role="tablist" aria-label="Filter tools by category">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                activeCategory === 'all'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0d12]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              All ({publishedTools.length})
            </button>

            {visibleCategories.map((category) => {
              const count = publishedTools.filter((t) => t.categoryId === category.id).length;
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category.id)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                    isActive
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0d12]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {CATEGORY_SHORT_LABELS[category.id] || category.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Tool Cards Grid */}
        {filteredTools.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => {
              const hybrid = isHybridTool(tool);
              const shortName = getToolShortName(tool);
              const summary = getToolSummary(tool);
              const href = `/${tool.categoryId}/${tool.slug}`;

              return (
                <Link
                  key={tool.id}
                  href={href}
                  onClick={() => recordToolVisit(href, shortName)}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT_COLORS[tool.categoryId] || 'bg-[var(--accent-primary)]'}`}
                          aria-hidden="true"
                        />
                        {CATEGORY_SHORT_LABELS[tool.categoryId] || tool.categoryId}
                      </span>

                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          hybrid
                            ? 'border-[var(--signal-hybrid-border)] bg-[var(--signal-hybrid-bg)] text-[var(--signal-hybrid-ink)]'
                            : 'border-[var(--signal-local-border)] bg-[var(--signal-local-bg)] text-[var(--signal-local-ink)]'
                        }`}
                      >
                        {hybrid ? 'Local + API' : 'In-Browser'}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-base font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                      {shortName}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[var(--ink-secondary)]">
                      {summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>Open tool</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              No tools match &ldquo;{inlineFilter}&rdquo;
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Try searching for PDF, JSON, SQLite, Parquet, HEIC, Mortgage, or llms.txt.
            </p>
            <button
              type="button"
              onClick={() => {
                setInlineFilter('');
                setActiveCategory('all');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* =====================================================================
         4. GLOBAL STATUTORY SALARY CALCULATORS (22 COUNTRIES)
         ===================================================================== */}
      <section
        aria-labelledby="salary-countries-heading"
        className="border-y border-[var(--border-subtle)] bg-[var(--surface-card)]"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  2026 Statutory Tax Engines
                </span>
              </div>
              <h2
                id="salary-countries-heading"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
              >
                Country Salary Calculators ({SALARY_COUNTRIES.length})
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Estimate net take-home pay, income tax brackets, and mandatory payroll contributions locally.
              </p>
            </div>

            <Link
              href="/finance/salary-calculator"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Open Global Salary Hub
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Region Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            {REGION_TABS.map((region) => {
              const active = activeRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setActiveRegion(region)}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0d12]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {region === 'All' ? `All (${SALARY_COUNTRIES.length})` : region}
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredCountries.map((country) => (
              <Link
                key={country.slug}
                href={`/finance/salary-calculator/${country.slug}`}
                onClick={() =>
                  recordToolVisit(
                    `/finance/salary-calculator/${country.slug}`,
                    `${country.name} Salary`
                  )
                }
                className="group flex min-h-[54px] items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
              >
                <span className="text-base leading-none" aria-hidden="true">
                  {country.flag}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                    {country.name}
                  </div>
                  <div className="truncate font-mono text-[10px] text-[var(--ink-muted)]">
                    {country.currency}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
         5. HOW KIVAROTOOLS WORKS & DATA HANDLING (TRUTHFUL BOUNDARIES)
         ===================================================================== */}
      <section
        aria-labelledby="architecture-transparency-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Execution Model
            </span>
            <h2
              id="architecture-transparency-heading"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
            >
              How KivaroTools Handles Your Data
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)]">
              Most online utility sites upload your PDFs, database files, or code snippets to remote
              servers before returning a download link. KivaroTools keeps routine file and code
              processing on your own device and explicitly marks the {hybridTools.length} utilities
              that make optional live network lookups.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5">
              <div className="flex items-center gap-2 text-[var(--signal-local-ink)]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  In-Browser Processing ({localOnlyCount} Tools)
                </h3>
              </div>
              <p className="mt-2 text-xs leading-6 text-[var(--ink-secondary)]">
                Tools badged <strong>In-Browser</strong> run directly in your browser using Canvas,
                Web Workers, Web Crypto, and local parsers. Your PDFs, SQLite/DuckDB databases,
                Parquet datasets, images, and JSON payloads stay in local memory.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5">
              <div className="flex items-center gap-2 text-[var(--signal-hybrid-ink)]">
                <LockKeyhole className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Local + API Boundaries ({hybridTools.length} Tools)
                </h3>
              </div>
              <p className="mt-2 text-xs leading-6 text-[var(--ink-secondary)]">
                Tools badged <strong>Local + API</strong> (Precious Metals, Currency &amp; Crypto
                FX, Meta Tags &amp; SEO Auditor, and llms.txt &amp; AI Robots Studio) make outbound
                requests only to fetch live market quotes or inspect a public URL you explicitly
                submit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
         6. FREQUENTLY ASKED QUESTIONS (SYNCED WITH JSON-LD FAQPage)
         ===================================================================== */}
      <section
        aria-labelledby="home-faq-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)]"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h2
            id="home-faq-heading"
            className="font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            Frequently Asked Questions
          </h2>

          <div className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
            {HOME_FAQS.map((faq, index) => (
              <details key={index} className="group p-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--ink-primary)] marker:hidden sm:text-base">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-mono text-lg text-[var(--ink-muted)] transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
