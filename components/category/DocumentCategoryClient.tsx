'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Home, Search, X } from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import { getToolShortName, getToolSummary, isHybridTool } from '@/config/toolPresentation';
import AdUnit from '@/components/ads/AdUnit';
import {
  ADJACENT_DOCUMENT_TOOL_REFS,
  DOCUMENT_ARCHITECTURE_COMPARISON,
  DOCUMENT_DEVTOOLS_VERIFICATION_STEPS,
  DOCUMENT_TOOL_SPECS,
  getDocumentCategoryFaqs,
  getDocumentCategorySeo,
  resolveDocumentToolGroups,
} from '@/config/documentCategoryConfig';

type GroupFilter = 'all' | string;

export default function DocumentCategoryClient() {
  const [activeGroup, setActiveGroup] = useState<GroupFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const documentTools = useMemo(
    () =>
      tools.filter(
        (tool) =>
          tool.categoryId === 'document' &&
          tool.status === 'published' &&
          !tool.hidden
      ),
    []
  );

  const documentSeo = useMemo(
    () => getDocumentCategorySeo(documentTools),
    [documentTools]
  );

  const documentFaqs = useMemo(
    () => getDocumentCategoryFaqs(documentTools),
    [documentTools]
  );

  const allGroups = useMemo(
    () => resolveDocumentToolGroups(documentTools),
    [documentTools]
  );

  const adjacentDocumentTools = useMemo(() => {
    return ADJACENT_DOCUMENT_TOOL_REFS.map((ref) => {
      const matched = tools.find(
        (tool) =>
          tool.categoryId === ref.categoryId &&
          tool.slug === ref.slug &&
          tool.status === 'published' &&
          !tool.hidden
      );
      if (!matched) return null;
      return { tool: matched, hubLabel: ref.hubLabel };
    }).filter(
      (item): item is { tool: (typeof tools)[number]; hubLabel: string } =>
        Boolean(item)
    );
  }, []);

  const siblingCategories = useMemo(
    () =>
      categories.filter(
        (cat) => !cat.hidden && cat.id !== ('document' as CategoryId)
      ),
    []
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return allGroups
      .filter((group) => activeGroup === 'all' || group.id === activeGroup)
      .map((group) => {
        if (!normalizedQuery) return group;
        const matchedTools = group.tools.filter((tool) => {
          const spec = (DOCUMENT_TOOL_SPECS[tool.slug] || '').toLowerCase();
          const shortName = getToolShortName(tool).toLowerCase();
          const summary = getToolSummary(tool).toLowerCase();
          return (
            shortName.includes(normalizedQuery) ||
            summary.includes(normalizedQuery) ||
            tool.name.toLowerCase().includes(normalizedQuery) ||
            tool.slug.toLowerCase().includes(normalizedQuery) ||
            spec.includes(normalizedQuery)
          );
        });
        return { ...group, tools: matchedTools };
      })
      .filter((group) => group.tools.length > 0);
  }, [allGroups, activeGroup, normalizedQuery]);

  const categoryAdSlot = process.env.NEXT_PUBLIC_ADSENSE_CATEGORY_SLOT || '';

  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 1. Short One-Color Heading + Filter Bar */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded transition-colors hover:text-[var(--accent-primary)]"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Home</span>
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li aria-current="page" className="font-semibold text-[var(--ink-primary)]">
                Document &amp; PDF
              </li>
            </ol>
          </nav>

          <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {documentSeo.h1Primary}
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-6 text-[var(--ink-secondary)]">
            {documentSeo.heroLead}
          </p>

          <div className="mt-6 max-w-xl">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter PDF tools (merge, 100KB, Word, Bates, redact)..."
                aria-label="Filter PDF and document tools"
                className="h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] pl-10 pr-10 text-sm text-[var(--ink-primary)] outline-none transition-colors placeholder:text-[var(--ink-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 overflow-x-auto pb-1">
            <div className="flex min-w-max gap-2" role="tablist" aria-label="Filter PDF tools by workflow">
              <button
                type="button"
                role="tab"
                aria-selected={activeGroup === 'all'}
                onClick={() => setActiveGroup('all')}
                className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                  activeGroup === 'all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0f17]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                }`}
              >
                All ({documentTools.length})
              </button>
              {allGroups.map((group) => {
                const isActive = activeGroup === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveGroup(group.id)}
                    className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                      isActive
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0f17]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {group.label} ({group.tools.length})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Grouped Tool Directory */}
      <section
        id="document-directory"
        aria-label="PDF and document tools"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      >
        {visibleGroups.length > 0 ? (
          <div className="space-y-12">
            {visibleGroups.map((group) => (
              <section
                key={group.id}
                id={group.id}
                aria-labelledby={`${group.id}-heading`}
                className="scroll-mt-24"
              >
                <div className="mb-4 flex items-baseline justify-between gap-4">
                  <div>
                    <h2
                      id={`${group.id}-heading`}
                      className="text-lg font-semibold tracking-tight text-[var(--ink-primary)] sm:text-xl"
                    >
                      {group.heading}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                      {group.description}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)]">
                    {group.tools.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.tools.map((tool) => {
                    const specBadge = DOCUMENT_TOOL_SPECS[tool.slug];
                    const network = isHybridTool(tool);

                    return (
                      <Link
                        key={tool.id}
                        href={`/document/${tool.slug}`}
                        className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-semibold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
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

                        {specBadge && (
                          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                            {specBadge}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              No PDF tools match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveGroup('all');
              }}
              className="mt-3 inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-subtle)] px-4 text-xs font-medium text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {categoryAdSlot && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <AdUnit slotId={categoryAdSlot} />
        </div>
      )}

      {/* 3. Related PDF-Output Tools in Other Hubs */}
      {adjacentDocumentTools.length > 0 && (
        <section
          aria-labelledby="adjacent-document-tools-heading"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <h2
              id="adjacent-document-tools-heading"
              className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              Related PDF Tools in Other Categories
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {adjacentDocumentTools.map(({ tool, hubLabel }) => (
                <Link
                  key={tool.id}
                  href={`/${tool.categoryId}/${tool.slug}`}
                  className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                      {getToolShortName(tool)}
                    </h3>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {hubLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[var(--ink-secondary)]">
                    {getToolSummary(tool)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Data Handling & DevTools Verification */}
      <section
        id="pdf-privacy-verification"
        aria-labelledby="document-architecture-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <h2
            id="document-architecture-heading"
            className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]"
          >
            How Document Processing Works
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-secondary)]">
            All {documentTools.length} PDF utilities on this page process files in your browser RAM
            using pdf-lib, pdf.js, SheetJS, JSZip, and HTML5 Canvas—no document bytes are uploaded.
            You can confirm this in 30 seconds with your browser&apos;s DevTools Network tab.
          </p>

          <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DOCUMENT_DEVTOOLS_VERIFICATION_STEPS.map((item) => (
              <li
                key={item.step}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {item.step}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-8 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                      Criteria
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                      KivaroTools (Local)
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-[var(--ink-muted)]">
                      Upload-Based PDF Sites
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--surface-card)]">
                  {DOCUMENT_ARCHITECTURE_COMPARISON.map((row) => (
                    <tr key={row.criterion}>
                      <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--ink-primary)]">
                        {row.criterion}
                      </th>
                      <td className="px-4 py-3 leading-5 text-[var(--ink-primary)]">
                        {row.kivaroClientSide}
                      </td>
                      <td className="px-4 py-3 leading-5 text-[var(--ink-secondary)]">
                        {row.cloudUploadSites}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-6">
            {siblingCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.id}`}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 4 FAQs */}
      <section
        aria-labelledby="document-faq-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
      >
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <h2
            id="document-faq-heading"
            className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
          >
            Frequently Asked Questions
          </h2>

          <div className="mt-5 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
            {documentFaqs.map((faq, index) => (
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
