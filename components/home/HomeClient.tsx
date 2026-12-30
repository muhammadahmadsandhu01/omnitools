'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { categories, getPublicTools } from '@/config/toolsData';
import { getToolShortName, getToolSummary, isHybridTool } from '@/config/toolPresentation';
import { SALARY_COUNTRIES, type SalaryRegion } from '@/config/salaryCountries';
import { HOME_FAQS } from '@/config/homeFaqs';
import ToolSearch from '@/components/layout/ToolSearch';

export { HOME_FAQS };

type RegionFilter = 'All' | SalaryRegion;

const FEATURED_TOOL_SLUGS = [
  'compress-pdf',
  'pdf-merge-split',
  'pdf-scrubber',
  'sqlite-viewer',
  'json-formatter',
  'salary-calculator',
  'heic-to-jpg',
  'llms-txt-generator',
] as const;

const REGION_TABS: RegionFilter[] = ['All', 'Americas', 'Europe', 'APAC', 'MENA', 'Africa'];

const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
  document: 'Document & PDF',
  developer: 'Developer Tools',
  finance: 'Finance & Tax',
  media: 'Media & Images',
  seo: 'SEO & Text',
};

export default function HomeClient() {
  const [activeRegion, setActiveRegion] = useState<RegionFilter>('All');

  const visibleCategories = useMemo(
    () => categories.filter((category) => !category.hidden),
    []
  );

  const publishedTools = useMemo(() => getPublicTools(), []);

  const networkTools = useMemo(
    () => publishedTools.filter((tool) => isHybridTool(tool)),
    [publishedTools]
  );

  const localOnlyCount = publishedTools.length - networkTools.length;

  const featuredTools = useMemo(() => {
    const bySlug = new Map(publishedTools.map((t) => [t.slug, t]));
    return FEATURED_TOOL_SLUGS.map((slug) => bySlug.get(slug)).filter(
      (tool): tool is (typeof publishedTools)[number] => Boolean(tool)
    );
  }, [publishedTools]);

  const toolsByCategory = useMemo(
    () =>
      visibleCategories.map((cat) => ({
        category: cat,
        label: CATEGORY_DISPLAY_NAMES[cat.id] || cat.name,
        items: publishedTools.filter((t) => t.categoryId === cat.id),
      })),
    [visibleCategories, publishedTools]
  );

  const filteredCountries = useMemo(() => {
    if (activeRegion === 'All') return SALARY_COUNTRIES;
    return SALARY_COUNTRIES.filter((c) => c.region === activeRegion);
  }, [activeRegion]);

  const networkToolNames = useMemo(
    () => networkTools.map((t) => getToolShortName(t)),
    [networkTools]
  );

  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 1. Short One-Color Heading + Large Search */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Browser tools for files, code, and finance.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-6 text-[var(--ink-secondary)]">
            {publishedTools.length} free utilities and {SALARY_COUNTRIES.length} country salary
            calculators. No account required.
          </p>

          <div className="mt-6 max-w-2xl">
            <ToolSearch size="lg" />
          </div>
        </div>
      </section>

      {/* 2. 8 Featured Tools */}
      <section
        aria-labelledby="featured-tools-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <h2
          id="featured-tools-heading"
          className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
        >
          Featured Tools
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredTools.map((tool) => {
            const network = isHybridTool(tool);
            return (
              <Link
                key={tool.id}
                href={`/${tool.categoryId}/${tool.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                      {getToolShortName(tool)}
                    </h3>
                    {network && (
                      <span className="shrink-0 rounded border border-[var(--signal-network-border)] bg-[var(--signal-network-bg)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--signal-network-ink)]">
                        Network
                      </span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ink-secondary)]">
                    {getToolSummary(tool)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Compact Name-Only Index of All 44 Tools by Category */}
      <section
        id="tool-library"
        aria-labelledby="all-tools-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <h2
            id="all-tools-heading"
            className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
          >
            All {publishedTools.length} Tools
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {toolsByCategory.map(({ category, label, items }) => (
              <div key={category.id}>
                <div className="flex items-baseline justify-between border-b border-[var(--border-subtle)] pb-2">
                  <Link
                    href={`/${category.id}`}
                    className="text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    {label}
                  </Link>
                  <span className="font-mono text-xs text-[var(--ink-muted)]">
                    {items.length}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {items.map((tool) => {
                    const network = isHybridTool(tool);
                    return (
                      <li key={tool.id}>
                        <Link
                          href={`/${tool.categoryId}/${tool.slug}`}
                          className="inline-flex min-h-[32px] items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                        >
                          <span>{getToolShortName(tool)}</span>
                          {network && (
                            <span className="rounded border border-[var(--signal-network-border)] bg-[var(--signal-network-bg)] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-[var(--signal-network-ink)]">
                              Network
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Country Salary Links */}
      <section
        aria-labelledby="salary-countries-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2
              id="salary-countries-heading"
              className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
            >
              Country Salary Calculators ({SALARY_COUNTRIES.length})
            </h2>
            <Link
              href="/finance/salary-calculator"
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-[var(--accent-primary)] hover:underline"
            >
              Global Salary Hub
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {REGION_TABS.map((region) => {
              const active = activeRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setActiveRegion(region)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0f17]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {region === 'All' ? `All (${SALARY_COUNTRIES.length})` : region}
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredCountries.map((country) => (
              <Link
                key={country.slug}
                href={`/finance/salary-calculator/${country.slug}`}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  {country.flag}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-medium text-[var(--ink-primary)]">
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

      {/* 5. One Short Data Paragraph */}
      <section
        aria-labelledby="data-handling-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <h2
            id="data-handling-heading"
            className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]"
          >
            How Your Data Is Handled
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-secondary)]">
            {localOnlyCount} of {publishedTools.length} tools run entirely in your browser memory
            with no file uploads. {networkTools.length} tools marked{' '}
            <span className="font-mono text-xs text-[var(--signal-network-ink)]">Network</span>{' '}
            make optional or live outbound requests when you use their lookup features (
            {networkToolNames.join(', ')}), including the Password Generator&apos;s optional
            k-anonymity breach check. Standard web analytics also load on the site.
          </p>
        </div>
      </section>

      {/* 6. 4 FAQs */}
      <section
        aria-labelledby="home-faq-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
      >
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <h2
            id="home-faq-heading"
            className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
          >
            Frequently Asked Questions
          </h2>

          <div className="mt-5 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
            {HOME_FAQS.map((faq, index) => (
              <details key={index} className="group p-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--ink-primary)] marker:hidden sm:text-base">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-mono text-base text-[var(--ink-muted)] transition-transform group-open:rotate-45 motion-reduce:transition-none"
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
