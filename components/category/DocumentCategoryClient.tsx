'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  FileDown,
  FileText,
  FileUp,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import { getToolShortName, getToolSummary } from '@/config/toolPresentation';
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

const GROUP_ICONS: Record<string, typeof FileText> = {
  'organize-compress-pdfs': Layers,
  'convert-from-pdf': FileDown,
  'convert-to-pdf': FileUp,
  'sign-watermark-redact': Lock,
};

const GROUP_ACCENTS: Record<string, string> = {
  'organize-compress-pdfs': 'text-[var(--cat-document)]',
  'convert-from-pdf': 'text-[var(--accent-primary)]',
  'convert-to-pdf': 'text-[var(--cat-media)]',
  'sign-watermark-redact': 'text-[var(--signal-local-ink)]',
};

const CATEGORY_DOT_COLORS: Record<string, string> = {
  document: 'bg-[var(--cat-document)]',
  developer: 'bg-[var(--cat-developer)]',
  finance: 'bg-[var(--cat-finance)]',
  media: 'bg-[var(--cat-media)]',
  seo: 'bg-[var(--cat-seo)]',
};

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
          const features = (tool.featureList || []).join(' ').toLowerCase();
          return (
            shortName.includes(normalizedQuery) ||
            summary.includes(normalizedQuery) ||
            tool.name.toLowerCase().includes(normalizedQuery) ||
            tool.slug.toLowerCase().includes(normalizedQuery) ||
            tool.description.toLowerCase().includes(normalizedQuery) ||
            spec.includes(normalizedQuery) ||
            features.includes(normalizedQuery)
          );
        });
        return { ...group, tools: matchedTools };
      })
      .filter((group) => group.tools.length > 0);
  }, [allGroups, activeGroup, normalizedQuery]);

  const visibleToolCount = useMemo(
    () => visibleGroups.reduce((sum, group) => sum + group.tools.length, 0),
    [visibleGroups]
  );

  const categoryAdSlot = process.env.NEXT_PUBLIC_ADSENSE_CATEGORY_SLOT || '';

  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* =====================================================================
         1. DOCUMENT WORKBENCH HERO
         ===================================================================== */}
      <section className="workbench-grid-bg border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Home</span>
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-4 w-4 text-[var(--border-strong)]" />
              </li>
              <li aria-current="page" className="font-semibold text-[var(--ink-primary)]">
                Document &amp; PDF
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--cat-document)]" aria-hidden="true" />
              <span>Document Hub</span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
              <span className="text-[var(--signal-local-ink)]">All {documentTools.length} In-Browser</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
              {documentSeo.h1Primary}
              <span className="mt-1 block text-[var(--accent-primary)]">
                {documentSeo.h1Accent}
              </span>
            </h1>

            <p className="mt-4 text-base leading-7 text-[var(--ink-secondary)] sm:text-lg">
              {documentSeo.heroLead}
            </p>

            {/* Subtopic Jump Pills */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {allGroups.map((group) => {
                const GroupIcon = GROUP_ICONS[group.id] || FileText;
                const accent = GROUP_ACCENTS[group.id] || 'text-[var(--cat-document)]';
                return (
                  <a
                    key={group.id}
                    href={`#${group.id}`}
                    onClick={() => {
                      setActiveGroup('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                  >
                    <GroupIcon className={`h-4 w-4 shrink-0 ${accent}`} aria-hidden="true" />
                    <span>{group.label}</span>
                    <span className="font-mono text-[11px] font-normal text-[var(--ink-muted)]">
                      {group.tools.length}
                    </span>
                  </a>
                );
              })}

              <a
                href="#pdf-privacy-verification"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--signal-local-border)] bg-[var(--signal-local-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--signal-local-ink)] transition-colors hover:border-[var(--signal-local-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>F12 Privacy Check</span>
              </a>
            </div>

            {/* Precision Spec Strip */}
            <dl className="mt-7 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--border-subtle)] pt-5 font-mono text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[var(--ink-muted)]">PDF Tools</dt>
                <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  {documentTools.length} Published
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Workflows</dt>
                <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  {allGroups.length} Suites
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Execution</dt>
                <dd className="mt-0.5 font-semibold text-[var(--signal-local-ink)]">
                  Zero File Uploads
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Access</dt>
                <dd className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  No Signup
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* =====================================================================
         2. SUBTOPIC DIRECTORY + INSTANT FILTER
         ===================================================================== */}
      <section
        id="document-directory"
        aria-label="PDF and document tools directory"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-[var(--cat-document)]">
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                Client-Side PDF Directory
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Showing{' '}
              <span className="font-semibold text-[var(--ink-primary)]">
                {visibleToolCount}
              </span>{' '}
              of {documentTools.length} browser-local PDF utilities grouped by task.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter merge, 100KB, Word, Bates, PII..."
              aria-label="Filter PDF and document tools by name, format, or capability"
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] pl-9 pr-9 text-sm text-[var(--ink-primary)] outline-none transition-colors placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-soft)] motion-reduce:transition-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear PDF tool filter"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Subtopic Tabs */}
        <div className="mt-6 overflow-x-auto pb-2">
          <div className="flex min-w-max gap-2" role="tablist" aria-label="Filter PDF tools by subtopic">
            <button
              type="button"
              role="tab"
              aria-selected={activeGroup === 'all'}
              onClick={() => setActiveGroup('all')}
              className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                activeGroup === 'all'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0d12]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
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
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none ${
                    isActive
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white dark:text-[#0b0d12]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {group.label} ({group.tools.length})
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Tool Cards */}
        {visibleGroups.length > 0 ? (
          <div className="mt-8 space-y-12">
            {visibleGroups.map((group) => {
              const GroupIcon = GROUP_ICONS[group.id] || FileText;
              const accent = GROUP_ACCENTS[group.id] || 'text-[var(--cat-document)]';

              return (
                <section
                  key={group.id}
                  id={group.id}
                  aria-labelledby={`${group.id}-heading`}
                  className="scroll-mt-24"
                >
                  <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div className="max-w-3xl">
                      <div className="flex items-center gap-2">
                        <GroupIcon className={`h-5 w-5 shrink-0 ${accent}`} aria-hidden="true" />
                        <h2
                          id={`${group.id}-heading`}
                          className="font-display text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
                        >
                          {group.heading}
                        </h2>
                      </div>
                      <p className="mt-1.5 text-sm leading-6 text-[var(--ink-secondary)]">
                        {group.description}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium text-[var(--ink-muted)]">
                      {group.tools.length} {group.tools.length === 1 ? 'tool' : 'tools'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.tools.map((tool) => {
                      const specBadge = DOCUMENT_TOOL_SPECS[tool.slug] || 'Client-Side PDF';
                      const shortName = getToolShortName(tool);
                      const summary = getToolSummary(tool);

                      return (
                        <Link
                          key={tool.id}
                          href={`/document/${tool.slug}`}
                          className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                                {specBadge}
                              </span>
                              <span className="shrink-0 rounded-md border border-[var(--signal-local-border)] bg-[var(--signal-local-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal-local-ink)]">
                                In-Browser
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
                            <span>Open PDF tool</span>
                            <ArrowUpRight
                              className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                              aria-hidden="true"
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              No PDF tools match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Try Merge, Split, Compress, 100KB, Word, Excel, PowerPoint, JPG, Sign, Bates, or Redact.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveGroup('all');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {categoryAdSlot && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AdUnit slotId={categoryAdSlot} />
        </div>
      )}

      {/* =====================================================================
         3. RELATED PDF-OUTPUT TOOLS IN FINANCE & MEDIA
         ===================================================================== */}
      {adjacentDocumentTools.length > 0 && (
        <section
          aria-labelledby="adjacent-document-tools-heading"
          className="border-y border-[var(--border-subtle)] bg-[var(--surface-card)]"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Cross-Category Workflows
                </span>
                <h2
                  id="adjacent-document-tools-heading"
                  className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
                >
                  Related PDF-Output Utilities in Finance &amp; Media
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Generate watermark-free A4 PDF invoices or strip EXIF/GPS metadata when converting HEIC and AVIF photos to PDF.
                </p>
              </div>
              <Link
                href="/media"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Explore Media &amp; Images
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {adjacentDocumentTools.map(({ tool, hubLabel }) => (
                <Link
                  key={tool.id}
                  href={`/${tool.categoryId}/${tool.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      {hubLabel}
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                      {getToolShortName(tool)}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[var(--ink-secondary)]">
                      {getToolSummary(tool)}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>Open tool</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
         4. CLIENT-SIDE VS UPLOAD ARCHITECTURE & 30-SECOND F12 AUDIT
         ===================================================================== */}
      <section
        id="pdf-privacy-verification"
        aria-labelledby="document-architecture-heading"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-[var(--signal-local-ink)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                Zero-Upload Document Privacy
              </span>
            </div>
            <h2
              id="document-architecture-heading"
              className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
            >
              Client-Side vs. Upload-Based PDF Sites
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)]">
              Bank statements, tax returns, contracts, and legal exhibits should not need to travel
              through remote servers just to be merged, compressed, converted, or redacted. All{' '}
              {documentTools.length} PDF utilities here process files locally in browser RAM using
              pdf-lib, pdf.js, SheetJS, JSZip, and HTML5 Canvas.
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)]">
              Rather than relying on a server-deletion promise, you can verify every tool in 30
              seconds using your browser&apos;s Network inspector before loading confidential files.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                    Verify Zero-Upload Execution in DevTools (F12)
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Audit any PDF utility on this page before processing confidential documents.
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-md border border-[var(--signal-local-border)] bg-[var(--signal-local-bg)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--signal-local-ink)] sm:inline-block">
                  File Bytes: 0 Uploads
                </span>
              </div>

              <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DOCUMENT_DEVTOOLS_VERIFICATION_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">
                        {item.step}
                      </span>
                      <span className="text-xs font-bold text-[var(--ink-primary)]">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-[var(--ink-secondary)]">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-10 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                    Criteria
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[var(--signal-local-ink)]">
                    KivaroTools (Client-Side)
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-[var(--ink-muted)]">
                    Typical Upload-Based PDF Sites
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {DOCUMENT_ARCHITECTURE_COMPARISON.map((row) => (
                  <tr key={row.criterion}>
                    <th
                      scope="row"
                      className="whitespace-nowrap px-4 py-3 font-semibold text-[var(--ink-primary)]"
                    >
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

        {/* Sibling Hubs */}
        <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-6">
          <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Other Hubs:
          </span>
          {siblingCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.id}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
            >
              <span
                className={`h-2 w-2 rounded-full ${CATEGORY_DOT_COLORS[cat.id] || 'bg-[var(--accent-primary)]'}`}
                aria-hidden="true"
              />
              <span>{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* =====================================================================
         5. CATEGORY FAQS (SYNCED WITH JSON-LD FAQPage)
         ===================================================================== */}
      <section
        aria-labelledby="document-faq-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)]"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h2
            id="document-faq-heading"
            className="font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            PDF &amp; Document Tools — Frequently Asked Questions
          </h2>

          <div className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
            {documentFaqs.map((faq, index) => (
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
