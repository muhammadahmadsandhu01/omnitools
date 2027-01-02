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
  Image as ImageIcon,
  LayoutGrid,
  LockKeyhole,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import { SALARY_COUNTRIES, type SalaryRegion } from '@/config/salaryCountries';
import { HOME_FAQS } from '@/config/homeFaqs';
import RedesignSectionHeader from '@/components/redesign/RedesignSectionHeader';
import RedesignToolCard from '@/components/redesign/RedesignToolCard';
import CountryFlag from '@/components/redesign/CountryFlag';

export { HOME_FAQS };

type FilterCategory = 'all' | CategoryId;
type RegionFilter = 'All' | SalaryRegion;

interface RecentToolEntry {
  href: string;
  name: string;
}

const RECENT_STORAGE_KEY = 'kivarotools_recent_tools_v1';
const INITIAL_VISIBLE_TOOLS = 12;

const LIVE_API_TOOL_SLUGS = new Set([
  'precious-metals',
  'crypto-converter',
  'meta-generator',
]);

const SHORT_TOOL_LABELS: Record<string, string> = {
  'sqlite-viewer': 'SQLite & DuckDB Browser Studio',
  'parquet-viewer': 'Parquet, Avro & Feather Viewer',
  'json-formatter': 'JSON Formatter & Tree Viewer',
  'har-analyzer': 'HAR File Analyzer & Secret Sanitizer',
  'pdf-merge-split': 'PDF Merge & Split (750 MB)',
  'compress-pdf': 'Compress PDF (Target KB)',
  'pdf-scrubber': 'PDF Statement & Invoice Scrubber',
  'pdf-signer-bates-stamper': 'PDF Signer, Watermark & Bates Stamper',
  'openapi-to-typescript': 'OpenAPI to TypeScript & Zod',
  'image-compressor': 'Image Compressor (Target KB)',
  'heic-to-jpg': 'HEIC & AVIF Batch Converter',
  'qr-generator': 'Custom QR Code Generator',
  'mortgage-calculator': 'Mortgage Calculator (PITI & PMI)',
  'invoice-generator': 'Free PDF Invoice Generator',
};

const WORKFLOW_LANE_DEFS = [
  {
    id: 'inspect-data',
    title: 'Inspect & Query Data',
    subtitle: 'Open binary databases, columnar files, and network traces locally.',
    icon: Database,
    accent: 'text-emerald-600 dark:text-emerald-400',
    categoryFallback: 'developer' as CategoryId,
    preferredSlugs: [
      'sqlite-viewer',
      'parquet-viewer',
      'json-formatter',
      'har-analyzer',
    ],
  },
  {
    id: 'documents-pdf',
    title: 'Edit & Sanitize PDFs',
    subtitle: 'Merge, compress, redact, sign, and convert documents in browser RAM.',
    icon: FileText,
    accent: 'text-orange-600 dark:text-orange-400',
    categoryFallback: 'document' as CategoryId,
    preferredSlugs: [
      'pdf-merge-split',
      'compress-pdf',
      'pdf-scrubber',
      'pdf-signer-bates-stamper',
    ],
  },
  {
    id: 'code-media',
    title: 'Transform Code, Media & SEO',
    subtitle: 'Compile API schemas, optimize images, and generate static QR or meta tags.',
    icon: Code2,
    accent: 'text-blue-600 dark:text-blue-400',
    categoryFallback: 'media' as CategoryId,
    preferredSlugs: [
      'openapi-to-typescript',
      'image-compressor',
      'heic-to-jpg',
      'qr-generator',
    ],
  },
  {
    id: 'finance-tax',
    title: 'Calculate Salaries & Finance',
    subtitle: 'Model take-home pay, mortgages, loans, investments, and clean PDF invoices.',
    icon: Calculator,
    accent: 'text-indigo-600 dark:text-indigo-400',
    categoryFallback: 'finance' as CategoryId,
    preferredSlugs: [
      'salary-calculator',
      'mortgage-calculator',
      'emi-calculator',
      'invoice-generator',
    ],
  },
] as const;

const REGION_TABS: RegionFilter[] = ['All', 'Americas', 'Europe', 'APAC', 'MENA', 'Africa'];

export default function HomeClient() {
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [inlineFilter, setInlineFilter] = useState('');
  const [activeRegion, setActiveRegion] = useState<RegionFilter>('All');
  const [recentTools, setRecentTools] = useState<RecentToolEntry[]>([]);
  const [showAllTools, setShowAllTools] = useState(false);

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
      // Ignore storage errors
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

  const toolCount = publishedTools.length;
  const countryCount = SALARY_COUNTRIES.length;

  const localOnlyCount = useMemo(
    () => publishedTools.filter((tool) => !LIVE_API_TOOL_SLUGS.has(tool.slug)).length,
    [publishedTools]
  );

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
          label:
            tool.slug === 'salary-calculator'
              ? `Salary Calculator (${countryCount} Countries)`
              : SHORT_TOOL_LABELS[tool.slug] || tool.name,
          href: `/${tool.categoryId}/${tool.slug}`,
        })),
      };
    });
  }, [publishedTools, countryCount]);

  const normalizedFilter = inlineFilter.trim().toLowerCase();
  const isFiltering = activeCategory !== 'all' || normalizedFilter.length > 0;

  const matchedToolIds = useMemo(() => {
    const set = new Set<string>();
    for (const tool of publishedTools) {
      if (activeCategory !== 'all' && tool.categoryId !== activeCategory) continue;
      if (
        normalizedFilter &&
        !tool.name.toLowerCase().includes(normalizedFilter) &&
        !tool.slug.toLowerCase().includes(normalizedFilter) &&
        !tool.description.toLowerCase().includes(normalizedFilter)
      ) {
        continue;
      }
      set.add(tool.id);
    }
    return set;
  }, [publishedTools, activeCategory, normalizedFilter]);

  const filteredCountries = useMemo(() => {
    if (activeRegion === 'All') return SALARY_COUNTRIES;
    return SALARY_COUNTRIES.filter((c) => c.region === activeRegion);
  }, [activeRegion]);

  const getCategory = (categoryId: CategoryId) =>
    categories.find((category) => category.id === categoryId);

  const shouldCollapseGrid = !isFiltering && !showAllTools && toolCount > INITIAL_VISIBLE_TOOLS;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      {/* 1. CENTERED HERO */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50 to-slate-50 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
        <div className="mx-auto flex max-w-[1334px] flex-col items-center justify-center px-4 py-12 text-center lg:py-16">
          <h1 className="max-w-4xl text-[36px] font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-[58px] lg:leading-[1.08] dark:text-white">
            Powerful Browser Tools.
            <span className="hero-accent-text mt-1 block">
              Private by Design.
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-[770px] text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-400">
            Work with PDFs, code, images and salaries right in your browser. {toolCount} free tools
            and {countryCount} country salary calculators, with no signup and no watermarks.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#tool-library"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:hover:bg-blue-500"
            >
              <span>Browse all {toolCount} tools</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <Link
              href="/finance/salary-calculator"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              <span>Open Global Salary Hub</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <dl className="mt-7 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">Utilities</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                {toolCount} Published
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">Salary Models</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                {countryCount} Countries
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">Local Engine</dt>
              <dd className="mt-0.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {localOnlyCount} In-Browser
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">Access</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                Zero Signup
              </dd>
            </div>
          </dl>

          {recentTools.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Recent on this device:
              </span>
              {recentTools.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
                >
                  {item.name}
                </Link>
              ))}
              <button
                type="button"
                onClick={clearRecentTools}
                aria-label="Clear recently used tools stored locally in your browser"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
              <span className="text-xs text-slate-600 dark:text-slate-400">
                (Saved locally in browser storage only)
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 2. START BY TASK */}
      <section
        aria-labelledby="workflow-lanes-heading"
        className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20">
          <RedesignSectionHeader
            id="workflow-lanes-heading"
            title="Start by Task"
            description="Jump straight into common developer, document, media, and financial workflows."
            action={
              <a
                href="#tool-library"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
              >
                Browse all {toolCount} tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            }
          />

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedWorkflowLanes.map((lane) => {
              const Icon = lane.icon;
              return (
                <div
                  key={lane.id}
                  className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                      <Icon className={`h-5 w-5 shrink-0 ${lane.accent}`} aria-hidden="true" />
                    </div>
                    <h3 className="mt-3 text-[17px] font-semibold text-slate-900 dark:text-white">
                      {lane.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-5 text-slate-600 dark:text-slate-400">
                      {lane.subtitle}
                    </p>
                  </div>

                  <ul className="mt-3 space-y-0.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {lane.links.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => recordToolVisit(item.href, item.label)}
                          className="group flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm font-medium leading-snug text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:text-slate-300 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-blue-700 dark:group-hover:text-blue-400"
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

      {/* 3. COMPLETE DIRECTORY */}
      <section
        id="tool-library"
        aria-labelledby="tool-library-heading"
        className="mx-auto max-w-[1334px] scroll-mt-24 px-4 py-12 lg:py-20"
      >
        <RedesignSectionHeader
          id="tool-library-heading"
          eyebrow={
            <>
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Complete Directory</span>
            </>
          }
          title={<>All {toolCount} Browser Tools</>}
          action={
            <div className="relative w-full sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={inlineFilter}
                onChange={(e) => setInlineFilter(e.target.value)}
                placeholder="Filter tools by name or format..."
                aria-label="Filter tools in directory"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>
          }
        />

        <div className="mt-6 overflow-x-auto pb-2">
          <div className="flex min-w-max gap-2" role="tablist" aria-label="Filter tools by category">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                activeCategory === 'all'
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400'
              }`}
            >
              All ({toolCount})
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
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                    isActive
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400'
                  }`}
                >
                  {category.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {matchedToolIds.size === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No matching tools found
            </p>
            <button
              type="button"
              onClick={() => {
                setInlineFilter('');
                setActiveCategory('all');
              }}
              className="mt-3 inline-flex min-h-[44px] items-center px-4 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              Reset filters
            </button>
          </div>
        ) : null}

        <div
          className={`mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
            matchedToolIds.size === 0 ? 'hidden' : ''
          }`}
        >
          {publishedTools.map((tool, index) => {
            const category = getCategory(tool.categoryId);
            const Icon = category?.icon || ImageIcon;
            const isLiveApi = LIVE_API_TOOL_SLUGS.has(tool.slug);
            const href = `/${tool.categoryId}/${tool.slug}`;
            const isHidden =
              !matchedToolIds.has(tool.id) ||
              (shouldCollapseGrid && index >= INITIAL_VISIBLE_TOOLS);

            return (
              <div key={tool.id} className={isHidden ? 'hidden' : 'h-full'}>
                <RedesignToolCard
                  href={href}
                  title={tool.name}
                  description={tool.description}
                  icon={Icon}
                  metaLeft={category?.name}
                  badgeText={isLiveApi ? 'Local + API' : 'In-Browser'}
                  badgeTone={isLiveApi ? 'api' : 'local'}
                  actionLabel="Open workspace"
                  onClick={() => recordToolVisit(href, tool.name)}
                />
              </div>
            );
          })}
        </div>

        {shouldCollapseGrid && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllTools(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              Show all {toolCount} tools
            </button>
          </div>
        )}
      </section>

      {/* 4. COUNTRY SALARY CALCULATORS */}
      <section
        aria-labelledby="country-salary-heading"
        className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20">
          <RedesignSectionHeader
            id="country-salary-heading"
            eyebrow={
              <>
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>International Payroll &amp; Tax</span>
              </>
            }
            title={<>{countryCount} Country Salary &amp; Take-Home Pay Calculators</>}
            description="Dedicated gross-to-net calculators with national tax brackets, social security caps, and employer cost breakdowns."
            action={
              <Link
                href="/finance/salary-calculator"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
              >
                Open Global Salary Hub
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          <div className="mt-6 flex flex-wrap gap-2">
            {REGION_TABS.map((region) => {
              const active = activeRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setActiveRegion(region)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400'
                  }`}
                >
                  {region === 'All' ? `All (${countryCount})` : region}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredCountries.map((country) => (
              <Link
                key={country.slug}
                href={`/finance/salary-calculator/${country.slug}`}
                onClick={() =>
                  recordToolVisit(
                    `/finance/salary-calculator/${country.slug}`,
                    `${country.name} Salary Calculator`
                  )
                }
                className="group flex min-h-[56px] items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-sm transition-colors hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
              >
                <CountryFlag slug={country.slug} fallback={country.flag} />
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                    {country.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {country.currency}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW KIVAROTOOLS WORKS */}
      <section
        aria-labelledby="architecture-transparency-heading"
        className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20"
      >
        <RedesignSectionHeader
          id="architecture-transparency-heading"
          align="center"
          title="How KivaroTools Works & Handles Your Data"
          description="Most online utility portals upload your PDFs, database files, or code snippets to remote servers before returning a download link. KivaroTools is built to keep routine file and code processing on your own device whenever technically possible, while clearly labeling the few tools that require live network lookups."
        />

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-[17px] font-semibold text-slate-900 dark:text-white">
              Local-First File &amp; Code Processing
            </h3>
            <p className="mt-2 text-sm leading-[1.6] text-slate-600 dark:text-slate-400">
              Utilities marked <strong>In-Browser</strong> run directly in your browser using standard Web APIs (Canvas, Web Workers, Web Crypto, and TypeScript parsers). Your documents, SQLite databases, Parquet datasets, and JSON payloads stay in local memory.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-[17px] font-semibold text-slate-900 dark:text-white">
              Transparent Live-API Boundaries
            </h3>
            <p className="mt-2 text-sm leading-[1.6] text-slate-600 dark:text-slate-400">
              Tools marked <strong>Local + API</strong> (Precious Metals, Currency &amp; Crypto Converter, and Meta Tag URL Auditor) make targeted outbound requests only to fetch market quotes or inspect a public URL you explicitly submit.
            </p>
          </div>
        </div>
      </section>

      {/* 6. FREQUENTLY ASKED QUESTIONS */}
      <section
        aria-labelledby="home-faq-heading"
        className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-[850px] px-4 py-12 lg:py-20">
          <RedesignSectionHeader
            id="home-faq-heading"
            align="center"
            title="Frequently Asked Questions"
          />

          <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {HOME_FAQS.map((faq, index) => (
              <details key={index} className="group p-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 marker:hidden sm:text-base dark:text-white">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-xl text-slate-400 transition group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-[1.6] text-slate-600 dark:text-slate-400">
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
