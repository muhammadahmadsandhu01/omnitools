import React from 'react';
import Link from 'next/link';

export const SAAS_PRICING_LTV_CAC_FAQS = [
    {
        question: 'Why do traditional 80% SaaS gross margin calculators break for AI-native products?',
        answer:
            'Pure software SaaS has near-zero marginal cost per user action, which is why legacy calculators assume a static 75% to 85% gross margin. AI-native SaaS incurs real variable LLM inference COGS (input and output tokens) on every task. Without modeling tokens per task, prompt caching, hybrid routing, and P90 heavy users, flat-rate subscription tiers can easily go underwater on your most active accounts.',
    },
    {
        question: 'What is P50 vs. P90 "Whale" profitability, and how does the break-even cap work?',
        answer:
            'Your median customer (P50) might run 450 AI tasks per month at a healthy gross margin, while your top 10% power users (P90) run 4x to 4.5x as many tasks and cost more in raw inference tokens than their monthly subscription. The modeler flags any underwater P90 tier automatically, computes the exact monthly break-even task limit, and lets you click "Cap P90 Whales at Break-Even" to set safe quotas in one step.',
    },
    {
        question: 'How does churn-adjusted Annual Prepay payback differ from standard CAC payback?',
        answer:
            'Standard CAC payback divides Customer Acquisition Cost by monthly gross profit per paid user. When a share of customers prepays 12 months upfront, Month 1 cash collection rises immediately, while Months 2 through 12 collect cash only from the remaining monthly-billed cohort (decayed by monthly churn), and Month 13+ adds retained annual renewals. If cumulative cash never recovers CAC within 120 months, the modeler displays an em-dash (—) instead of an optimistic linear estimate.',
    },
    {
        question: 'How does the modeler handle $0 / organic CAC and very low churn rates?',
        answer:
            'If you set CAC to 0 for an organic or product-led growth motion with positive LTV, the engine flags the model as organic, displays "Organic (∞)" for LTV:CAC, and awards full LTV:CAC rubric points instead of penalizing you with a 0.0x ratio. For very low churn rates (such as 1% monthly churn, which implies an unrealistic 100-month lifespan), you can cap customer lifetime using the optional LTV Horizon selector (Uncapped, 36 mo, 60 mo, or 120 mo).',
    },
    {
        question: 'What payment processor fees and VAT/GST rules are built into the engine?',
        answer:
            'Built-in presets cover Stripe US (2.9% + $0.30), Stripe International (4.4% + $0.30), Merchant of Record / Paddle (5.0% + $0.50), plus a Custom Fee % + Fixed option. When you enter a VAT/GST Included percentage (for example, 20% VAT-inclusive pricing in the UK or EU), the engine strips tax from the listed price first so gross margin is calculated on true net revenue rather than tax collected for the government.',
    },
    {
        question: 'What is inside the 3-Sheet Investor Excel (.xlsx), CSV, and JSON exports?',
        answer:
            'The dynamically loaded Excel workbook contains three sheets: Tier_Economics_COGS (P50 and P90 margins, break-even caps, and target-margin prices), 24Mo_Cohort_CashFlow (monthly survival, revenue, COGS, gross profit, and net position vs. CAC), and Executive_KPI_Summary. All text cells in CSV and Excel exports are sanitized against spreadsheet formula injection (CWE-1236). JSON exports can also be re-imported later (up to 2 MB).',
    },
    {
        question: 'How do Scenario A/B pinning and the 5-Lever CFO Impact Ranker help pricing decisions?',
        answer:
            'Click "Pin Baseline" to lock your current model as Scenario A, then adjust prices, routing, caching, or CAC to see live deltas for MRR, Gross Margin, LTV:CAC, and Payback—or click "Restore Baseline" to revert. On the "LLM Sensitivity & CFO Levers" tab, the 5-Lever CFO Impact Ranker tests five isolated moves (+15% Paid Tier Prices, -1.0% Monthly Churn, +20% Fast-Model Routing, +20% Prompt Cache Hit Rate, and -20% Acquisition Cost) and ranks them by LTV:CAC lift alongside your Max Affordable CAC for a 3:1 ratio.',
    },
    {
        question: 'Are my pricing assumptions, share links, or exports sent to any server?',
        answer:
            'No. All unit economics math, Recharts visualizations, JSON imports, and Excel/CSV exports execute 100% locally in your browser with zero network requests. Clicking "Share Link" encodes your model into a client-side URL hash (#model=...), which browsers do not transmit to web servers.',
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

            {/* 1. Direct Intro */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Why AI SaaS Pricing Needs Bottom-Up Token COGS and Unit Economics Together
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Pricing an AI-powered or hybrid SaaS product requires connecting two models that generic online
                    calculators split apart: bottom-up variable serving costs (LLM input/output tokens, prompt caching,
                    fast-model routing, payment fees, VAT stripping, and free-tier subsidies) and top-down SaaS unit
                    economics (gross-margin LTV, LTV:CAC ratio, churn-adjusted annual prepay payback, and 24-month
                    cohort cash flow).
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    This browser-local CFO workbench links both layers across four pricing tiers so founders and finance
                    teams can stress-test P90 heavy users, simulate up to +200% API price shocks, compare Scenario A vs.
                    B deltas, and export board-ready 3-sheet Excel workbooks without uploading sensitive numbers to a
                    server.
                </p>
            </div>

            {/* 2. How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Use the SaaS Pricing &amp; LTV:CAC Modeler
                </h2>
                <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong>Load a starting preset and currency:</strong> Pick one of the four built-in presets
                        (<em>AI Writing SaaS</em>, <em>B2B DevTools</em>, <em>Enterprise Vertical AI</em>, or{' '}
                        <em>Bootstrapped Micro-SaaS</em>) and select any of the 10 supported currencies. When switching
                        away from USD, you can optionally scale prices and costs by the reference FX rate or edit the{' '}
                        <code>1 USD =</code> field directly.
                    </li>
                    <li>
                        <strong>Configure your 4 tiers on &ldquo;Pricing Tiers &amp; P90 Whales&rdquo;:</strong> Edit
                        tier names, listed monthly prices, active user counts, monthly AI tasks, P90 heavy-user
                        multipliers, churn, and support costs. Expand{' '}
                        <em>Advanced Tier Economics</em> inside any tier card to adjust monthly expansion (%) or
                        free-tier support cost.
                    </li>
                    <li>
                        <strong>Dial in inference &amp; billing on &ldquo;AI Token &amp; Inference COGS&rdquo;:</strong>{' '}
                        Set average input/output tokens per task, primary model USD/1M token pricing,{' '}
                        <em>Prompt Cache Hit Rate</em>, <em>Hybrid Routing to Fast/Mini Model</em>, and the{' '}
                        <em>API Price Shock Stress Test</em> (+0% to +200%). Open{' '}
                        <em>Edit Fast/Mini Model Rates &amp; Cache Discount</em> to customize fast-model rates and cache
                        discount %. On the right panel, set CAC, fixed infrastructure, target gross margin %, payment
                        processor, VAT/GST %, annual billing share/discount, and optional <em>LTV Horizon</em> cap.
                    </li>
                    <li>
                        <strong>Inspect cohorts, charts, and CFO levers:</strong> Open{' '}
                        <em>LTV:CAC &amp; 24-Mo Cohort</em> to review the 24-month cumulative gross profit vs. CAC
                        recovery curve and per-tier P50/P90 COGS bars. Open <em>LLM Sensitivity &amp; CFO Levers</em> to
                        see your <em>Max Affordable CAC (for 3:1 LTV:CAC)</em>, the 5-Lever CFO Impact Ranker, and model
                        tier sensitivity.
                    </li>
                    <li>
                        <strong>Compare, undo, share, or export:</strong> Use <em>Pin Baseline</em> to track live
                        Scenario A vs. B deltas, press <code>Ctrl/⌘+Z</code> to undo bulk changes (up to 25 steps),
                        click <em>Share Link</em> for a client-side URL hash, or export to <em>Excel (.xlsx)</em>,{' '}
                        <em>CSV</em>, or <em>JSON</em> (re-importable via <em>Import JSON</em>).
                    </li>
                </ol>
            </div>

            {/* 3. Core Features */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Core Capabilities Built Into the Upgraded Modeler
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Multi-Tier Hybrid Pricing &amp; 1-Click Whale Remediation
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            Tracks Free, Starter, Pro, and Enterprise tiers simultaneously, separating Paid-Only Gross
                            Margin from True Blended Gross Margin (including Free-Tier subsidy). When P90 heavy users
                            push a tier negative, click <em>Cap P90 Whales at Break-Even</em> or{' '}
                            <em>Apply Recommended GM Prices</em> (or click any individual tier&rsquo;s recommended
                            price) to fix margin leaks immediately.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Bottom-Up AI Token COGS &amp; API Price Shock Testing
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            Computes per-task inference cost from input/output token counts, prompt cache hit rate and
                            discount %, and hybrid routing between a primary reasoning model and a fast/mini model. The
                            +0% to +200% API Price Shock slider carries through into both tier margins and the Tab 4
                            model sensitivity matrix with an active shock badge.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Churn-Adjusted Annual Prepay &amp; LTV Horizon Caps
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            Models exact monthly cash collection for mixed monthly/annual plans—crediting 12 months of
                            upfront cash in Month 1 for annual subscribers, decaying monthly cohorts by survival in
                            Months 2–12, and adding retained annual renewals in Month 13+. Supports organic $0 CAC
                            grading and optional 36-, 60-, or 120-month LTV caps.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Scenario A/B Comparator &amp; 5-Lever CFO Impact Ranker
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            Pin any configuration as Scenario A to watch live deltas in MRR, Gross Margin, LTV:CAC, and
                            Payback as you test changes. Use the 5-Lever CFO Impact Ranker to see whether raising prices
                            15%, cutting monthly churn by 1 point, increasing fast-model routing, boosting prompt
                            caching, or lowering CAC by 20% delivers the largest LTV:CAC gain.
                        </p>
                    </div>
                </div>
            </div>

            {/* 4. Worked Example (Clearly Labeled Fictional Sample) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Example: Fictional Sample &ldquo;AI Writing SaaS&rdquo; Preset
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed">
                    The figures below come directly from the tool&rsquo;s default fictional <em>AI Writing SaaS</em>{' '}
                    sample preset (4,000 Free users at $0, 600 Starter at $19, 350 Pro at $49, and 50 Team at $149;
                    Stripe US 2.9% + $0.30; 0% VAT; 30% annual billing at a 20% discount; $180 CAC; $1,200/mo fixed
                    infra; 2,500 input + 1,200 output tokens/task; 40% fast-model routing; 35% prompt cache hit rate at
                    75% discount):
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong>AI Cost per Task:</strong> $0.0104 per task ($0.01036 exact), yielding a Free-Tier
                        subsidy of <strong>$1,781.86/mo</strong> across 4,000 free accounts.
                    </li>
                    <li>
                        <strong>Revenue &amp; Gross Margin:</strong> Blended net MRR is <strong>$33,840</strong>{' '}
                        ($406,080 ARR). Paid-Only Gross Margin is <strong>82.3%</strong>, while True Blended Gross
                        Margin (after absorbing the free tier) is <strong>77.0%</strong>—above the 75% target.
                    </li>
                    <li>
                        <strong>LTV, LTV:CAC &amp; Max Affordable CAC:</strong> Gross-margin LTV is{' '}
                        <strong>$608.64</strong> against a $180 CAC, producing a <strong>3.4x</strong> LTV:CAC ratio
                        (Grade <strong>A</strong>) and a Max Affordable CAC of <strong>$202.88</strong> for a 3:1 floor.
                    </li>
                    <li>
                        <strong>Linear vs. Churn-Adjusted Annual Prepay Payback:</strong> Standard linear CAC payback is{' '}
                        <strong>6.9 months</strong>. Accounting for 30% annual prepay in Month 1 and 4.3%/mo churn on
                        remaining monthly cohorts reduces cash payback to <strong>5.2 months</strong>.
                    </li>
                    <li>
                        <strong>Stress-Test Insight:</strong> Dragging the <em>API Price Shock Stress Test</em> slider
                        to +200% pushes heavy P90 Pro and Team users underwater, immediately surfacing the{' '}
                        <em>Cap P90 Whales at Break-Even</em> action button so you can test quota caps before launch.
                    </li>
                </ul>
            </div>

            {/* 5. Privacy, Architecture & Limitations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Browser-Local Privacy &amp; Export Security
                    </h2>
                    <p className="text-xs sm:text-sm leading-relaxed">
                        Every calculation runs synchronously inside your browser tab—there are no backend API calls,
                        account walls, or telemetry uploads of your financial model. Heavy dependencies (SheetJS{' '}
                        <code>xlsx</code> for Excel generation and <code>recharts</code> for cohort/tier charts) are
                        dynamically imported only when you export to Excel or open Tab 3, keeping initial page load
                        lightweight.
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed">
                        Shared scenarios are serialized into the URL fragment (<code>#model=...</code>) using UTF-8
                        base64url encoding, which stays client-side. All string fields in CSV and Excel exports pass
                        through a CWE-1236 sanitizer to neutralize leading formula characters (<code>=</code>,{' '}
                        <code>+</code>, <code>-</code>, <code>@</code>).
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Honest Limitations &amp; Accuracy Caveats
                    </h2>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                        <li>
                            <strong>Static reference FX rates:</strong> Default non-USD exchange rates are built-in
                            reference values; enter today&rsquo;s live spot rate in the <code>1 USD =</code> box for
                            exact local accounting.
                        </li>
                        <li>
                            <strong>Input &amp; file caps:</strong> Imported JSON files are capped at 2 MB and shared
                            URL hashes are capped at 16,384 characters to protect browser memory.
                        </li>
                        <li>
                            <strong>120-month payback horizon:</strong> Churn-adjusted annual prepay simulation runs up
                            to 120 months; if CAC is not recovered within 10 years, payback renders as <code>—</code>.
                        </li>
                        <li>
                            <strong>Simplified cohort model:</strong> The 24-month cohort assumes constant blended
                            monthly churn and expansion rates without seasonal spikes, deferred revenue accounting
                            rules, or multi-seat tiered discounts.
                        </li>
                    </ul>
                </div>
            </div>

            {/* 6. Practical Tips & Common Mistakes */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Practical Pricing Tips &amp; Common Modeling Mistakes
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong>Never compute LTV on top-line revenue:</strong> Revenue-based LTV ignores AI token COGS,
                        payment fees, and support. Always use gross-margin LTV (<code>Monthly GP ÷ Monthly Churn</code>)
                        and compare it against your CAC.
                    </li>
                    <li>
                        <strong>Cap unrealistic lifespans when churn is under 1.5%/mo:</strong> A 0.5% monthly churn
                        rate mathematically implies a 200-month (16.7-year) customer lifespan. Switch{' '}
                        <em>LTV Horizon</em> to 36 or 60 months for conservative investor decks.
                    </li>
                    <li>
                        <strong>Strip VAT/GST before evaluating margin:</strong> If a UK or EU plan is listed at £29/mo
                        including 20% VAT, net revenue is £24.17—yet payment fees are charged on the full £29 gross
                        charge. Enter your VAT % so both effects are captured accurately.
                    </li>
                    <li>
                        <strong>Watch target gross margin feasibility:</strong> Setting a 95% target gross margin while
                        paying a 5% Merchant of Record fee leaves zero headroom for inference or infrastructure—the
                        modeler flags these tiers as <em>Unachievable</em> rather than suggesting a broken price.
                    </li>
                </ul>
            </div>

            {/* 7. Neutral Comparison Table (Verified 2026-12-09 Facts Only) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How This Modeler Compares to Other Free SaaS Unit Economics Calculators
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed">
                    Different calculators fit different stages. Simple single-ARPU calculators work well for a quick
                    sanity check, while multi-tier AI products need variable token COGS and heavy-user modeling. The
                    comparison below reflects publicly stated features on each calculator page:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-4 font-semibold">Calculator</th>
                                <th scope="col" className="py-3 px-4 font-semibold">Core Modeling Scope</th>
                                <th scope="col" className="py-3 px-4 font-semibold">AI Token COGS &amp; P90 Whales</th>
                                <th scope="col" className="py-3 pl-4 font-semibold">Stated Processing</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                                    KivaroTools SaaS Pricing &amp; LTV:CAC Modeler
                                </td>
                                <td className="py-3 px-4">
                                    4-tier pricing, Free subsidy, LTV:CAC, churn-adjusted annual prepay payback,
                                    24-mo cohort, 5-lever ranker, Scenario A/B, 3-sheet Excel/CSV/JSON
                                </td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    Yes (tokens, cache, routing, +200% shock, P90 cap)
                                </td>
                                <td className="py-3 pl-4">100% browser-local, no signup</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Margin Levers Unit Economics</td>
                                <td className="py-3 px-4">
                                    Single ARPU, CAC, monthly churn, gross margin, Rule of 40, lever sensitivity
                                </td>
                                <td className="py-3 px-4">Not included</td>
                                <td className="py-3 pl-4">Local browser processing stated</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Founderpath LTV Calculator</td>
                                <td className="py-3 px-4">
                                    Single ARPU, gross margin, churn, lifespan, LTV:CAC, profit accumulation chart
                                </td>
                                <td className="py-3 px-4">Not included</td>
                                <td className="py-3 pl-4">Free, no signup stated</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Cometly LTV Calculator</td>
                                <td className="py-3 px-4">
                                    Single ARPU, gross margin, churn or lifespan toggle, LTV:CAC, CAC payback
                                </td>
                                <td className="py-3 px-4">Not included</td>
                                <td className="py-3 pl-4">Free web calculator</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">SHAREDTEAMS CAC Payback</td>
                                <td className="py-3 px-4">
                                    CAC payback with and without gross-margin adjustment + worked example
                                </td>
                                <td className="py-3 px-4">Not included</td>
                                <td className="py-3 pl-4">Browser-local stated</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 8. FAQs */}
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

            {/* 9. Related Finance Tools (5 Verified Internal Links) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Startup &amp; Financial Modeling Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        SaaS Burn Rate, Runway &amp; Equity Dilution Calculator →
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Contractor vs. Full-Time Employee Cost Calculator →
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free Online PDF Invoice Generator →
                    </Link>
                    <Link
                        href="/finance/crypto-converter"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Live Currency &amp; Cryptocurrency Converter →
                    </Link>
                    <Link
                        href="/finance/compound-interest"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Compound Interest &amp; Wealth Accumulation Calculator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
// END OF FILE: SaasPricingLtvCacModelerSeo.tsx