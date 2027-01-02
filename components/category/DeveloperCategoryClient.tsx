'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    ChevronRight,
    Home,
    ShieldCheck,
} from 'lucide-react';

import { categories, tools, type CategoryId } from '@/config/toolsData';
import AdUnit from '@/components/ads/AdUnit';
import {
    DEVELOPER_ADJACENT_SEO_SLUGS,
    DEVELOPER_CATEGORY_FAQS,
    DEVELOPER_CATEGORY_SEO,
    DEVELOPER_DEVTOOLS_VERIFICATION_STEPS,
    DEVELOPER_TOOL_SPECS,
} from '@/config/developerCategoryConfig';

export default function DeveloperCategoryClient() {
    const developerTools = useMemo(
        () =>
            tools.filter(
                (tool) =>
                    tool.categoryId === 'developer' &&
                    tool.status === 'published' &&
                    !tool.hidden
            ),
        []
    );

    const adjacentSeoTools = useMemo(() => {
        const bySlug = new Map(
            tools
                .filter(
                    (tool) =>
                        tool.categoryId === 'seo' &&
                        tool.status === 'published' &&
                        !tool.hidden
                )
                .map((tool) => [tool.slug, tool])
        );

        return DEVELOPER_ADJACENT_SEO_SLUGS.map((slug) => bySlug.get(slug)).filter(
            (tool): tool is (typeof tools)[number] => Boolean(tool)
        );
    }, []);

    const siblingCategories = useMemo(
        () =>
            categories.filter(
                (cat) => !cat.hidden && cat.id !== ('developer' as CategoryId)
            ),
        []
    );

    const categoryAdSlot = process.env.NEXT_PUBLIC_ADSENSE_CATEGORY_SLOT || '';

    return (
        <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
            {/* 1. CLEAN DEVELOPER CATEGORY HERO */}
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
                                Developer Tools
                            </li>
                        </ol>
                    </nav>

                    <div className="max-w-3xl">
                        <h1 className="text-[34px] font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
                            {DEVELOPER_CATEGORY_SEO.h1Primary}
                            <span className="hero-accent-text mt-1 block">
                                {DEVELOPER_CATEGORY_SEO.h1Accent}
                            </span>
                        </h1>

                        <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-400">
                            {DEVELOPER_CATEGORY_SEO.heroLead}
                        </p>
                    </div>
                </div>
            </section>

            {/* 2. FLAT DEVELOPER TOOLS GRID */}
            <section
                id="developer-directory"
                aria-label="Developer tools directory"
                className="mx-auto max-w-[1334px] scroll-mt-24 px-4 py-10 lg:py-14"
            >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {developerTools.map((tool) => {
                        const specBadge =
                            DEVELOPER_TOOL_SPECS[tool.slug] || 'Client-Side';

                        return (
                            <Link
                                key={tool.id}
                                href={`/developer/${tool.slug}`}
                                className="group flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                            {specBadge}
                                        </span>
                                        <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                            In-Browser
                                        </span>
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
                                    <span>Open workspace</span>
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

            {/* 3. DEVELOPER-ADJACENT TOOLS IN SEO & TEXT */}
            {adjacentSeoTools.length > 0 && (
                <section
                    aria-labelledby="adjacent-seo-tools-heading"
                    className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
                >
                    <div className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div>
                                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                                    Cross-Category Utilities
                                </span>
                                <h2
                                    id="adjacent-seo-tools-heading"
                                    className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
                                >
                                    Related Developer-Adjacent Tools in SEO &amp; Text
                                </h2>
                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                    Additional engineering utilities hosted in our SEO &amp; Text hub for AI crawler files, identifier casing, and Next.js metadata.
                                </p>
                            </div>
                            <Link
                                href="/seo"
                                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
                            >
                                Explore SEO &amp; Text Tools
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </div>

                        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                            {adjacentSeoTools.map((tool) => (
                                <Link
                                    key={tool.id}
                                    href={`/seo/${tool.slug}`}
                                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
                                >
                                    <div>
                                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            SEO &amp; Text Hub
                                        </span>
                                        <h3 className="mt-1.5 text-sm font-bold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                                            {tool.name}
                                        </h3>
                                        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                                            {tool.description}
                                        </p>
                                    </div>
                                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-blue-700 dark:border-slate-800 dark:text-blue-400">
                                        <span>Open tool</span>
                                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 4. ORIGINAL PUBLISHER CONTENT: ARCHITECTURE & DEVTOOLS VERIFICATION */}
            <section
                aria-labelledby="developer-architecture-heading"
                className="mx-auto max-w-[1334px] px-4 py-12 lg:py-20"
            >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                                Zero-Upload Engineering Standards
                            </span>
                        </div>
                        <h2
                            id="developer-architecture-heading"
                            className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            Client-Side Execution &amp; DevTools Verification
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            Production logs, HAR captures, SQLite snapshots, OpenAPI specs, and JWT or SAML assertions routinely contain internal hostnames, session cookies, and customer records. Every utility in this developer directory executes locally inside your browser using Web Workers, TypedArrays, and the Web Crypto API so sensitive payloads never cross a third-party server.
                        </p>
                        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            Each workspace follows formal specifications—including RFC 8259 JSON, RFC 4648 Base64/Base64URL, RFC 9901 SD-JWT, OASIS SAML 2.0, HAR 1.2, OpenAPI 3.1/3.0, and 19 SQL dialects—giving you deterministic output without installing local CLI packages.
                        </p>
                    </div>

                    <div className="lg:col-span-7">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                                        Verify Zero-Upload Execution in DevTools (F12)
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                        Audit any tool on this page in under 30 seconds before loading production data.
                                    </p>
                                </div>
                                <span className="hidden shrink-0 rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800 sm:inline-block dark:bg-emerald-950/60 dark:text-emerald-300">
                                    Network: 0 Uploads
                                </span>
                            </div>

                            <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {DEVELOPER_DEVTOOLS_VERIFICATION_STEPS.map((item) => (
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

                {/* Sibling Category Hub Links */}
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
                aria-labelledby="developer-faq-heading"
                className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40"
            >
                <div className="mx-auto max-w-[850px] px-4 py-12 lg:py-20">
                    <h2
                        id="developer-faq-heading"
                        className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Developer Tools — Frequently Asked Questions
                    </h2>

                    <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                        {DEVELOPER_CATEGORY_FAQS.map((faq, index) => (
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
