'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
    AlertCircle,
    ArrowUpRight,
    CheckCircle2,
    ChevronRight,
    Globe,
    Home,
    ShieldCheck,
} from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import { SALARY_COUNTRIES, type SalaryRegion } from '@/config/salaryCountries';
import AdUnit from '@/components/ads/AdUnit';
import CountryFlag from '@/components/redesign/CountryFlag';
import {
    FINANCE_LIVE_API_SLUGS,
    FINANCE_TOOL_SPECS,
    getFinanceArchitecturePillars,
    getFinanceCategoryFaqs,
    getFinanceCategorySeo,
} from '@/config/financeCategoryConfig';

type RegionFilter = 'All' | SalaryRegion;

const REGION_OPTIONS: readonly RegionFilter[] = [
    'All',
    'Americas',
    'Europe',
    'APAC',
    'MENA',
    'Africa',
] as const;

export default function FinanceCategoryClient() {
    const [activeRegion, setActiveRegion] = useState<RegionFilter>('All');

    const financeTools = useMemo(
        () =>
            tools.filter(
                (tool) =>
                    tool.categoryId === 'finance' &&
                    tool.status === 'published' &&
                    !tool.hidden
            ),
        []
    );

    const financeSeo = useMemo(
        () => getFinanceCategorySeo(financeTools),
        [financeTools]
    );

    const financeArchitecturePillars = useMemo(
        () => getFinanceArchitecturePillars(financeTools),
        [financeTools]
    );

    const financeFaqs = useMemo(
        () => getFinanceCategoryFaqs(financeTools),
        [financeTools]
    );

    const localToolCount = useMemo(
        () =>
            financeTools.filter((tool) => !FINANCE_LIVE_API_SLUGS.has(tool.slug))
                .length,
        [financeTools]
    );

    const liveApiToolCount = financeTools.length - localToolCount;

    const siblingCategories = useMemo(
        () =>
            categories.filter(
                (cat) => !cat.hidden && cat.id !== ('finance' as CategoryId)
            ),
        []
    );

    const filteredSalaryCountries = useMemo(() => {
        if (activeRegion === 'All') return SALARY_COUNTRIES;
        return SALARY_COUNTRIES.filter((c) => c.region === activeRegion);
    }, [activeRegion]);

    const categoryAdSlot = process.env.NEXT_PUBLIC_ADSENSE_CATEGORY_SLOT || '';

    return (
        <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
            {/* 1. CLEAN FINANCE CATEGORY HERO */}
            <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50 to-slate-50 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                <div className="mx-auto max-w-[1334px] px-4 py-10 sm:py-12">
                    <nav aria-label="Breadcrumb" className="mb-5">
                        <ol className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                            <li>
                                <Link
                                    href="/"
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:text-blue-400"
                                >
                                    <Home className="h-4 w-4" aria-hidden="true" />
                                    <span>Home</span>
                                </Link>
                            </li>
                            <li aria-hidden="true">
                                <ChevronRight className="h-4 w-4 text-slate-400" />
                            </li>
                            <li
                                aria-current="page"
                                className="font-semibold text-slate-900 dark:text-slate-100"
                            >
                                Finance &amp; Calculators
                            </li>
                        </ol>
                    </nav>

                    <div className="max-w-3xl">
                        <h1 className="text-[34px] font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
                            {financeSeo.h1Primary}
                            <span className="hero-accent-text mt-1 block">
                                {financeSeo.h1Accent}
                            </span>
                        </h1>

                        <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-400">
                            {financeSeo.heroLead}
                        </p>
                    </div>
                </div>
            </section>

            {/* 2. FLAT FINANCIAL CALCULATORS GRID */}
            <section
                id="finance-directory"
                aria-label="Financial calculators directory"
                className="mx-auto max-w-[1334px] scroll-mt-24 px-4 py-10 lg:py-14"
            >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {financeTools.map((tool) => {
                        const specBadge =
                            FINANCE_TOOL_SPECS[tool.slug] || 'Multi-Currency';
                        const isLiveApi = FINANCE_LIVE_API_SLUGS.has(tool.slug);

                        return (
                            <Link
                                key={tool.id}
                                href={`/finance/${tool.slug}`}
                                className="group flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                            {specBadge}
                                        </span>
                                        {isLiveApi ? (
                                            <span className="shrink-0 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                Local + API
                                            </span>
                                        ) : (
                                            <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                In-Browser
                                            </span>
                                        )}
                                    </div>

                                    <h2 className="mt-3 text-[17px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                                        {tool.name}
                                    </h2>

                                    <p className="mt-2 line-clamp-3 text-sm leading-[1.6] text-slate-600 dark:text-slate-400">
                                        {tool.description}
                                    </p>

                                    {tool.featureList && tool.featureList.length > 0 && (
                                        <ul className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                                            {tool.featureList.slice(0, 2).map((feat, idx) => (
                                                <li
                                                    key={idx}
                                                    className="flex items-start gap-1.5"
                                                >
                                                    <CheckCircle2
                                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="line-clamp-2">{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-blue-700 dark:border-slate-800 dark:text-blue-400">
                                    <span>Open calculator</span>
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

            {/* Optional AdSense Unit */}
            {categoryAdSlot && (
                <div className="mx-auto max-w-[1334px] px-4">
                    <AdUnit slotId={categoryAdSlot} />
                </div>
            )}

            {/* 3. STATUTORY COUNTRY SALARY & TAX CALCULATORS (REGION FILTERED) */}
            <section
                id="country-salary-engines"
                aria-labelledby="country-salary-engines-heading"
                className="scroll-mt-24 border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
            >
                <div className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="max-w-3xl">
                            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                                <Globe className="h-4 w-4" aria-hidden="true" />
                                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                                    Global Statutory Payroll &amp; Tax Engines
                                </span>
                            </div>
                            <h2
                                id="country-salary-engines-heading"
                                className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
                            >
                                {SALARY_COUNTRIES.length} Country Salary &amp; Net Take-Home Pay Calculators
                            </h2>
                            <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                                Filter by region to jump directly into country-specific income tax brackets, social security caps, and employer payroll breakdowns across Americas, Europe, APAC, MENA, and Africa.
                            </p>
                        </div>

                        <Link
                            href="/finance/salary-calculator"
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
                        >
                            Open Global Salary Hub
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="mt-6 overflow-x-auto pb-2">
                        <div
                            className="flex min-w-max gap-2"
                            role="tablist"
                            aria-label="Filter country salary calculators by region"
                        >
                            {REGION_OPTIONS.map((region) => {
                                const isActive = activeRegion === region;
                                const count =
                                    region === 'All'
                                        ? SALARY_COUNTRIES.length
                                        : SALARY_COUNTRIES.filter((c) => c.region === region).length;

                                return (
                                    <button
                                        key={region}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setActiveRegion(region)}
                                        className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none ${
                                            isActive
                                                ? 'border-blue-600 bg-blue-600 text-white'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400'
                                        }`}
                                    >
                                        {region} ({count})
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                        {filteredSalaryCountries.map((country) => (
                            <Link
                                key={country.slug}
                                href={`/finance/salary-calculator/${country.slug}`}
                                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                                            <CountryFlag slug={country.slug} fallback={country.flag} />
                                            <span>{country.name}</span>
                                        </span>
                                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {country.currency}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                                        {country.shortLabel}
                                    </p>
                                </div>
                                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-blue-700 dark:border-slate-800 dark:text-blue-400">
                                    <span>Calculate net pay</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* 4. ORIGINAL PUBLISHER CONTENT: METHODOLOGY, PRIVACY & YMYL DISCLAIMER */}
            <section
                aria-labelledby="finance-methodology-heading"
                className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20"
            >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                                Methodology &amp; Privacy Standards
                            </span>
                        </div>
                        <h2
                            id="finance-methodology-heading"
                            className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            Transparent Financial Modeling &amp; Local Privacy
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            Salary offers, mortgage down payments, startup burn schedules, and client invoices contain sensitive personal and corporate figures. {localToolCount} of our {financeTools.length} finance calculators run completely inside your browser with zero server uploads, while our {liveApiToolCount} live-rate converters (Precious Metals and Currency &amp; Crypto) connect to public market feeds strictly to retrieve live spot and mid-market exchange rates.
                        </p>
                        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            Every calculator pairs transparent formulas—reducing-balance amortization, CFPB 80%/78% LTV PMI thresholds, statutory payroll tax waterfalls, and multi-path Monte Carlo simulations—with clean CSV, Excel, or A4 PDF exports and zero bank upsells.
                        </p>

                        <div
                            role="note"
                            aria-label="Financial and tax disclaimer"
                            className="mt-5 rounded-xl border border-amber-200/90 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30"
                        >
                            <div className="flex items-start gap-2.5">
                                <AlertCircle
                                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                                    aria-hidden="true"
                                />
                                <div className="text-xs leading-5 text-amber-950 dark:text-amber-200">
                                    <p className="font-bold">
                                        Educational Estimates Only — Not Financial, Tax, or Legal Advice
                                    </p>
                                    <p className="mt-1 text-amber-900/90 dark:text-amber-300/90">
                                        Results on KivaroTools are mathematical estimates for planning and comparison purposes only. Statutory tax rules, lender terms, and spot market rates change frequently; consult a qualified CPA, tax advisor, or licensed financial professional before making binding decisions.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-7">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                                        How KivaroTools Finance Architecture Works
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                        Clear separation between local browser calculation and public live market rate lookups.
                                    </p>
                                </div>
                                <span className="hidden shrink-0 rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800 sm:inline-block dark:bg-emerald-950/60 dark:text-emerald-300">
                                    {localToolCount} Local · {liveApiToolCount} Live API
                                </span>
                            </div>

                            <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {financeArchitecturePillars.map((item) => (
                                    <li
                                        key={item.step}
                                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                                                {item.step}
                                            </span>
                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                {item.title}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-slate-400">
                                            {item.detail}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </div>

                <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-6 dark:border-slate-800">
                    <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Other Categories:
                    </span>
                    {siblingCategories.map((cat) => {
                        const CatIcon = cat.icon;
                        return (
                            <Link
                                key={cat.id}
                                href={`/${cat.id}`}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
                            >
                                <CatIcon className={`h-4 w-4 ${cat.color}`} aria-hidden="true" />
                                <span>{cat.name}</span>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* 5. CATEGORY FAQS */}
            <section
                aria-labelledby="finance-faq-heading"
                className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
            >
                <div className="mx-auto max-w-[850px] px-4 py-12 lg:py-20">
                    <h2
                        id="finance-faq-heading"
                        className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Financial Calculators — Frequently Asked Questions
                    </h2>

                    <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                        {financeFaqs.map((faq, index) => (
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
