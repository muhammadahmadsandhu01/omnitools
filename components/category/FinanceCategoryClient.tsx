'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import CategoryHubLayout from '@/components/category/CategoryHubLayout';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';
import {
  getFinanceCategoryFaqs,
  getFinanceCategorySeo,
  getPublishedFinanceTools,
  resolveFinanceToolGroups,
} from '@/config/financeCategoryConfig';
import { getToolShortName, isHybridTool } from '@/config/toolPresentation';

export default function FinanceCategoryClient() {
  const financeTools = useMemo(() => getPublishedFinanceTools(), []);
  const seo = useMemo(() => getFinanceCategorySeo(financeTools), [financeTools]);
  const groups = useMemo(() => resolveFinanceToolGroups(financeTools), [financeTools]);
  const faqs = useMemo(() => getFinanceCategoryFaqs(financeTools), [financeTools]);

  const networkTools = useMemo(
    () => financeTools.filter((t) => isHybridTool(t)),
    [financeTools]
  );
  const localCount = financeTools.length - networkTools.length;
  const networkNames = networkTools.map((t) => getToolShortName(t)).join(' and ');

  const countryLinksSection = (
    <section
      aria-labelledby="finance-countries-heading"
      className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h2
          id="finance-countries-heading"
          className="text-lg font-semibold tracking-tight text-[var(--ink-primary)] sm:text-xl"
        >
          Country Salary Calculators ({SALARY_COUNTRIES.length})
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {SALARY_COUNTRIES.map((country) => (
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
  );

  return (
    <CategoryHubLayout
      breadcrumbLabel="Finance"
      h1={seo.h1Primary}
      lead={seo.heroLead}
      groups={groups}
      extraSection={countryLinksSection}
      localNote={
        <>
          {localCount} of {financeTools.length} calculators and all {SALARY_COUNTRIES.length}{' '}
          country salary models run locally in your browser, while {networkTools.length} tools
          marked Uses network ({networkNames}) fetch live public rates—see our{' '}
          <Link
            href="/privacy#verify-local-processing"
            className="font-medium text-[var(--accent-primary)] underline underline-offset-2"
          >
            Privacy Policy
          </Link>{' '}
          for details.
        </>
      }
      faqs={faqs}
    />
  );
}
