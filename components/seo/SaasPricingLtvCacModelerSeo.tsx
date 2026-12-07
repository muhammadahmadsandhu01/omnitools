import React from 'react';
import Link from 'next/link';

export const SAAS_PRICING_LTV_CAC_FAQS = [
    {
        question: 'Why do traditional 80% SaaS gross margin calculators fail for AI-native products?',
        answer:
            'Pure software SaaS has near-zero marginal cost per request, yielding 75%–85% gross margins. AI-native SaaS incurs real variable inference COGS (input/output LLM tokens) on every user action. Without modeling tokens per task, prompt caching, and heavy-user (P90) cohorts, founders routinely underprice flat tiers and lose money on their most active customers.',
    },
    {
        question: 'What is P50 vs. P90 "Whale" profitability in AI SaaS pricing?',
        answer:
            'Your median user (P50) may run 300 AI tasks per month and yield a healthy 72% gross margin, while your top 10% power users (P90) run 4x–5x more tasks and cost more in raw tokens than their monthly subscription. Our modeler flags underwater P90 tiers automatically and calculates the exact monthly break-even request cap.',
    },
    {
        question: 'How does hybrid model routing protect AI gross margins?',
        answer:
            'Instead of sending 100% of requests to expensive frontier reasoning models, hybrid routing sends simpler classification, extraction, or summarization tasks (e.g., 50%–70% of volume) to fast mini/flash models at 10x lower token cost—lifting blended gross margin by 15–25 percentage points without hurting UX.',
    },
    {
        question: 'How is Free-Tier subsidy accounted for in Blended Gross Margin?',
        answer:
            'Free users still consume AI inference tokens, shared database/hosting capacity, and support time while contributing zero revenue. KivaroTools shows both Paid-Only Gross Margin and True Blended Gross Margin (including the monthly Free-Tier subsidy cost) so your board deck reflects real P&L economics.',
    },
    {
        question: 'What are healthy LTV:CAC and CAC Payback benchmarks for SaaS in 2026?',
        answer:
            'Investors generally look for an LTV:CAC ratio of 3.0x or higher (5x+ is elite) and a CAC Payback Period of 12 months or less for SMB/mid-market SaaS (under 6 months is best-in-class). Remember to always calculate LTV on gross-margin dollars (ARPA x Gross Margin % / Monthly Churn), never raw top-line revenue.',
    },
    {
        question: 'How does Annual Prepay affect effective CAC Payback?',
        answer:
            'Even when you offer a 15%–20% annual billing discount, collecting 12 months of cash upfront in Month 1 immediately recovers a large portion of Customer Acquisition Cost, dramatically shrinking cash payback and funding growth without diluting equity.',
    },
    {
        question: 'Why should VAT or GST be stripped before calculating SaaS gross margin?',
        answer:
            'If you sell VAT-inclusive plans in the UK, EU, or Australia (e.g., £29/mo including 20% VAT), the VAT portion belongs to the tax authority—not your business. Stripping VAT first gives your true net revenue (£24.17) before deducting payment fees and AI token COGS.',
    },
    {
        question: 'What is the difference between Stripe Billing and a Merchant of Record (Paddle / LemonSqueezy)?',
        answer:
            'Stripe US + Stripe Billing typically costs ~3.6% + $0.30 per charge (higher for international cards), while you handle global sales tax/VAT remittance yourself. A Merchant of Record like Paddle or LemonSqueezy charges ~5% + $0.50 but handles global VAT/sales tax compliance on your behalf.',
    },
    {
        question: 'What is included in the 3-Sheet Investor Excel (.xlsx) export?',
        answer:
            'The Excel workbook includes Sheet 1 (Tier_Economics_COGS with P50/P90 margins, break-even caps, and recommended prices), Sheet 2 (24Mo_Cohort_CashFlow tracking monthly survival, gross profit, and CAC recovery), and Sheet 3 (Executive_KPI_Summary)—all formatted with CWE-1236 formula-injection protection.',
    },
    {
        question: 'Are my SaaS pricing numbers or investor projections sent to a server?',
        answer:
            'No. All unit economics, AI token COGS calculations, Recharts projections, and Excel/CSV exports run 100% locally in your browser memory with zero tracking or server storage.',
    },
];

export default function SaasPricingLtvCacModelerSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: SAAS_PRICING_LTV_CAC_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <section className="w-full max-w-5xl mx-auto mt-12 space-y-10 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Model Real AI SaaS Gross Margins, Pricing Tiers &amp; LTV:CAC Payback Without Spreadsheets Breaking
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Pricing an AI-powered or hybrid SaaS product requires connecting two worlds that standard online calculators
                    keep separate: bottom-up variable AI inference costs (tokens, prompt caching, hybrid model routing, payment
                    fees, and free-tier subsidies) and top-down SaaS unit economics (LTV, CAC Payback Months, Net Revenue
                    Retention, and 24-month cohort cash flow).
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools unifies both layers in a single browser-local CFO workbench—helping founders stress-test P90
                    heavy users, simulate +100% API price shocks, solve exact break-even request caps, and export board-ready
                    3-sheet Excel models in one click.
                </p>
            </div>

            {/* Benchmark Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    2026 SaaS &amp; AI-Native Unit Economics Benchmarks
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Metric</th>
                                <th className="py-3 px-4 font-semibold">Traditional SaaS</th>
                                <th className="py-3 px-4 font-semibold">AI-Native SaaS (2026)</th>
                                <th className="py-3 pl-4 font-semibold">Investor Target</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Blended Gross Margin</td>
                                <td className="py-3 px-4">75% – 85%</td>
                                <td className="py-3 px-4">55% – 72%</td>
                                <td className="py-3 pl-4 font-semibold text-emerald-700 dark:text-emerald-400">70%+</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">LTV : CAC Ratio</td>
                                <td className="py-3 px-4">3.0x – 5.0x</td>
                                <td className="py-3 px-4">3.0x – 4.5x</td>
                                <td className="py-3 pl-4 font-semibold text-emerald-700 dark:text-emerald-400">&ge; 3.0x</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">CAC Payback Period</td>
                                <td className="py-3 px-4">6 – 14 months</td>
                                <td className="py-3 px-4">8 – 15 months</td>
                                <td className="py-3 pl-4 font-semibold text-emerald-700 dark:text-emerald-400">&le; 12 months</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Annualized NRR</td>
                                <td className="py-3 px-4">100% – 120%</td>
                                <td className="py-3 px-4">105% – 130% (usage expansion)</td>
                                <td className="py-3 pl-4 font-semibold text-emerald-700 dark:text-emerald-400">&ge; 110%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FAQs */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {SAAS_PRICING_LTV_CAC_FAQS.map((faq, idx) => (
                        <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                {faq.question}
                            </h3>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Internal Related Finance Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Startup &amp; CFO Financial Modeling Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        SaaS Burn Rate, Runway &amp; Cap Table Simulator →
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Contractor vs. Full-Time Employee Cost Comparator →
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
