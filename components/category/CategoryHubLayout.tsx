import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import type { ReactNode } from 'react';

import type { Tool } from '@/config/toolsData';
import { getToolShortName, getToolSummary, isHybridTool } from '@/config/toolPresentation';
import AdUnit from '@/components/ads/AdUnit';

export interface HubToolGroup {
  id: string;
  heading: string;
  description?: string;
  tools: Tool[];
}

export interface HubFaqItem {
  question: string;
  answer: string;
}

interface CategoryHubLayoutProps {
  breadcrumbLabel: string;
  h1: string;
  lead: string;
  groups: HubToolGroup[];
  localNote: ReactNode;
  faqs: readonly HubFaqItem[];
  extraSection?: ReactNode;
}

export default function CategoryHubLayout({
  breadcrumbLabel,
  h1,
  lead,
  groups,
  localNote,
  faqs,
  extraSection,
}: CategoryHubLayoutProps) {
  const categoryAdSlot = process.env.NEXT_PUBLIC_ADSENSE_CATEGORY_SLOT || '';

  return (
    <main className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 1. Short One-Color Heading */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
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
                {breadcrumbLabel}
              </li>
            </ol>
          </nav>

          <h1 className="max-w-2xl text-balance text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {h1}
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-6 text-[var(--ink-secondary)]">
            {lead}
          </p>
        </div>
      </section>

      {/* 2. Grouped Compact Tool Cards */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-10">
          {groups.map((group) => (
            <section
              key={group.id}
              id={group.id}
              aria-labelledby={`${group.id}-heading`}
              className="scroll-mt-24"
            >
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2
                  id={`${group.id}-heading`}
                  className="text-lg font-semibold tracking-tight text-[var(--ink-primary)] sm:text-xl"
                >
                  {group.heading}
                </h2>
                <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)]">
                  {group.tools.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.tools.map((tool) => {
                  const network = isHybridTool(tool);
                  return (
                    <Link
                      key={tool.id}
                      href={`/${tool.categoryId}/${tool.slug}`}
                      className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition-colors hover:border-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                    >
                      <div>
                        <h3 className="text-sm font-semibold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                          {getToolShortName(tool)}
                        </h3>
                        <p className="mt-2 text-sm leading-5 text-[var(--ink-secondary)]">
                          {getToolSummary(tool)}
                        </p>
                      </div>
                      {network && (
                        <p className="mt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                          Uses network
                        </p>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </section>

      {extraSection}

      {categoryAdSlot && (
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
          <AdUnit slotId={categoryAdSlot} />
        </div>
      )}

      {/* 3. Single Sentence on Local Processing Linking to /privacy */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <p className="max-w-3xl text-sm leading-6 text-[var(--ink-secondary)]">
            {localNote}
          </p>
        </div>
      </section>

      {/* 4. 4 Concise FAQs */}
      <section
        aria-labelledby="hub-faq-heading"
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
      >
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <h2
            id="hub-faq-heading"
            className="text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
          >
            Frequently Asked Questions
          </h2>

          <div className="mt-5 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
            {faqs.map((faq, index) => (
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
