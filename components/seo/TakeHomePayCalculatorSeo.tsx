import Link from 'next/link';
import { ISO_COUNTRY_COUNT } from '@/lib/isoCountries';
import { CONTACT_EMAIL } from '@/config/site';

export interface TakeHomePayFaqItem {
    question: string;
    answer: string;
}

export const TAKE_HOME_PAY_CALCULATOR_FAQS: TakeHomePayFaqItem[] = [
    {
        question: 'Which countries and currencies are supported by this Take-Home Pay Calculator?',
        answer: `All ${ISO_COUNTRY_COUNT} officially assigned ISO 3166-1 alpha-2 countries and territories are supported—including Türkiye (TR), Nepal (NP), Holy See / Vatican City (VA), Poland (PL), the Philippines (PH), Nigeria (NG), Indonesia (ID), Colombia (CO), and every other recognized jurisdiction worldwide. Each entry includes its ISO 4217 currency code, symbol, and typical full-time workweek benchmark, plus an optional foreign-currency override if you live in one country but are paid in USD, EUR, or GBP.`,
    },
    {
        question: 'How is this tool different from KivaroTools’ 22 Statutory Country Salary Calculators?',
        answer:
            'KivaroTools’ 22 dedicated statutory country calculators (/finance/salary-calculator) embed pre-configured national tax slabs, statutory rebates, and social insurance wage ceilings for 22 major economies. This Take-Home Pay Calculator covers all 249 ISO countries worldwide by letting you define your own flat tax rate, custom progressive brackets, personal allowances, social security caps, and employer costs—ideal for countries without a dedicated statutory page or for custom expat/freelance tax arrangements.',
    },
    {
        question: 'Does this calculator automatically fetch official local tax laws for all 249 countries?',
        answer:
            'No. To avoid presenting outdated or inaccurate statutory claims across 249 jurisdictions, this calculator is transparently designed as a user-configured estimation engine. You control every tax rate, progressive bracket, allowance, rebate, and social security cap. If you select one of the 22 countries where KivaroTools maintains a dedicated statutory engine, a banner links you directly to that statutory calculator.',
    },
    {
        question: 'How does the Reverse Net-to-Gross Goal Solver calculate required gross salary?',
        answer:
            'When you switch to "Net → Gross" mode and enter your target take-home pay (hourly, monthly, or annual), the engine runs a deterministic 60-iteration binary search (bisection) solver. It repeatedly evaluates your exact tax model (flat or progressive slabs), pre-tax deductions, personal allowances, rebates, and capped social security rates until the resulting net pay matches your target within 0.01 currency units.',
    },
    {
        question: 'What is the difference between effective tax rate and marginal tax rate?',
        answer:
            'Your marginal tax rate is the percentage applied only to the last unit of taxable income inside your highest progressive bracket—not your entire salary. Your effective tax rate is your total annual income tax divided by your total annual gross pay. Because tax-free allowances, pre-tax deductions, and lower initial brackets shield part of your income, your effective tax rate is always lower than or equal to your top marginal rate.',
    },
    {
        question: 'Why are biweekly and semi-monthly paychecks different amounts?',
        answer:
            'Biweekly payroll pays every two weeks—26 paychecks per year—so each biweekly check equals Annual Pay ÷ 26. Semi-monthly payroll pays twice per month (typically the 15th and last day)—24 paychecks per year—so each semi-monthly check equals Annual Pay ÷ 24. On a $60,000 annual net salary, biweekly net is $2,307.69 while semi-monthly net is $2,500.00.',
    },
    {
        question: 'How does Holidays & Vacation (PTO) Adjusted pay work for hourly and freelance workers?',
        answer:
            'Unadjusted annualization assumes a full 52-week / 260-weekday year (e.g., 40 hours/week × 52 = 2,080 hours). Holidays & Vacation Adjusted figures subtract your annual public holidays and vacation days from total working days (for example, 260 − 25 = 235 working days), showing hourly contractors and freelancers their realistic earnings after unpaid time off.',
    },
    {
        question: 'Can I model 13th-month salary, overtime multipliers, and Total Employer Cost (CTC)?',
        answer:
            'Yes. Open the "Work Schedule, PTO, Overtime & 13th-Month Bonus" drawer to add annual bonuses, extra monthly pay (such as 13th- or 14th-month salary common in Europe, Asia, and Latin America), and weekly overtime hours with custom multipliers (1.5x, 2.0x, etc.). Open the "Employer Payroll Cost (CTC)" drawer to calculate employer social taxes (with optional wage caps), employer pension matching, and fixed annual benefits.',
    },
    {
        question: 'How does the Offer A vs. Offer B comparison work?',
        answer:
            'Click "Compare A/B" in the top mode bar to evaluate a second job offer or compensation package alongside your primary calculation. You can adjust Offer B’s gross salary, tax rate, social contribution rate, and annual bonus to immediately see the exact monthly net difference, annual net difference, and percentage change.',
    },
    {
        question: 'Is my salary data stored, logged, or uploaded to any server when I calculate or export CSV?',
        answer:
            'No. Every calculation, reverse goal solve, offer comparison, and CSV export executes 100% locally in your web browser memory with zero network requests and zero account requirements. Exported CSV files follow RFC-4180 quoting and include CWE-1236 spreadsheet formula-injection protection so custom labels open safely in Excel and Google Sheets.',
    },
];

const WORKED_EXAMPLES = [
    {
        scenario: 'Flat Tax + Social + Pre-Tax Pension',
        inputs: '$60,000/yr gross · 20% flat tax · 8% social · 5% pre-tax pension',
        taxable: '$57,000.00',
        incomeTax: '$11,400.00 (19.00% eff.)',
        socialAndOther: '$4,800.00 social + $3,000.00 pension',
        netAnnual: '$40,800.00 ($3,400.00/mo)',
    },
    {
        scenario: '4-Slab Progressive + Allowance + Rebate',
        inputs: '$120,000/yr · $10,000 allowance · $1,000 rebate · 0%/15%/25%/32% slabs · 0% social',
        taxable: '$110,000.00',
        incomeTax: '$20,450.00 (17.04% eff. / 32% marg.)',
        socialAndOther: '$0.00',
        netAnnual: '$99,550.00 ($8,295.83/mo)',
    },
    {
        scenario: 'Hourly + Overtime + 13th-Month + Bonus',
        inputs: '$50/hr · 40h/wk · 5h/wk OT @ 1.5x · 13th month · $5,000 bonus · 0% tax/social',
        taxable: '$137,166.67',
        incomeTax: '$0.00 (Gross compensation model)',
        socialAndOther: '$104k base + $19.5k OT + $8.67k 13th + $5k bonus',
        netAnnual: '$137,166.67 ($11,430.56/mo)',
    },
    {
        scenario: 'Employer Cost-to-Company (CTC) with Cap',
        inputs: '$200,000/yr gross · 12% employer social capped at $100k · 5% pension match',
        taxable: 'Employer burden model',
        incomeTax: 'Employer Social: $12,000.00 (capped)',
        socialAndOther: 'Employer Pension Match: $10,000.00',
        netAnnual: 'Total CTC: $222,000.00 (+11.0%)',
    },
];

const PAY_PERIOD_BENCHMARK = [
    { period: 'Hourly', formula: 'Annual ÷ (Hours/Wk × 52)', unadjusted: '$50.00', adjusted: '$45.19' },
    { period: 'Daily', formula: 'Annual ÷ (Days/Wk × 52)', unadjusted: '$400.00', adjusted: '$361.54' },
    { period: 'Weekly', formula: 'Annual ÷ 52', unadjusted: '$2,000.00', adjusted: '$1,807.69' },
    { period: 'Bi-Weekly (26/yr)', formula: 'Annual ÷ 26', unadjusted: '$4,000.00', adjusted: '$3,615.38' },
    { period: 'Semi-Monthly (24/yr)', formula: 'Annual ÷ 24', unadjusted: '$4,333.33', adjusted: '$3,916.67' },
    { period: 'Monthly (12/yr)', formula: 'Annual ÷ 12', unadjusted: '$8,666.67', adjusted: '$7,833.33' },
    { period: 'Quarterly (4/yr)', formula: 'Annual ÷ 4', unadjusted: '$26,000.00', adjusted: '$23,500.00' },
    { period: 'Annual (1/yr)', formula: 'Hourly × 8 × Working Days', unadjusted: '$104,000.00', adjusted: '$94,000.00' },
];

export default function TakeHomePayCalculatorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: TAKE_HOME_PAY_CALCULATOR_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Calculate Take-Home Pay, Reverse Net-to-Gross Salary & Employer Cost for Any Country',
        description: `Step-by-step guide to estimating net take-home pay, custom progressive tax brackets, PTO-adjusted hourly wages, and total employer cost across all ${ISO_COUNTRY_COUNT} ISO 3166-1 countries.`,
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Select Any ISO 3166-1 Country & Currency',
                text: `Search all ${ISO_COUNTRY_COUNT} ISO-registered countries by name, alpha-2 code, or ISO 4217 currency. Optionally enable the foreign-currency override if you are paid in USD, EUR, or another currency.`,
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Choose Gross-to-Net or Reverse Net-to-Gross Mode',
                text: 'Select Gross → Net to compute take-home pay from a salary offer, or Net → Gross to solve for the exact gross salary needed to hit your target take-home pay across 8 pay frequencies.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Configure Flat or Custom Progressive Tax Brackets & Deductions',
                text: 'Enter a flat effective tax rate or build custom progressive tax slabs with allowances, tax rebates, capped social security contributions, and pre-tax or post-tax deductions.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Review Multi-Period Breakdown, Compare Offers & Export CSV',
                text: 'Inspect unadjusted vs. PTO-adjusted pay across 8 frequencies, toggle Employer CTC or Offer A vs. Offer B comparison, and export a formula-safe CSV payslip.',
            },
        ],
    };

    return (
        <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8">
            {/* Structured Data: FAQPage + HowTo (SoftwareApplication is emitted centrally by app/[category]/[slug]/page.tsx) */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* 1. OVERVIEW & CORE FORMULAS */}
            <section aria-labelledby="thp-overview" className="mb-10">
                <h2
                    id="thp-overview"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Take-Home Pay Calculator for Any Country: {ISO_COUNTRY_COUNT} ISO Jurisdictions, Custom Tax &amp; Employer Cost
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Most online paycheck calculators cover only a small list of major Western economies, leaving
                    remote workers, expats, international contractors, and global HR teams without a clean
                    planning tool when calculating net pay in countries like <strong>Türkiye</strong>,{' '}
                    <strong>Nepal</strong>, <strong>Vatican City</strong>, <strong>Poland</strong>,{' '}
                    <strong>Kenya</strong>, <strong>the Philippines</strong>, <strong>Colombia</strong>, or{' '}
                    <strong>Vietnam</strong>. This <strong>Take-Home Pay Calculator</strong> pairs the complete{' '}
                    <strong>{ISO_COUNTRY_COUNT}-jurisdiction ISO 3166-1 alpha-2 country directory</strong> with
                    a deterministic, browser-local payroll modeling engine.
                </p>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Whether you need a quick flat-rate take-home estimate, a multi-tier custom progressive tax
                    bracket breakdown, a <strong>Reverse Net-to-Gross Goal Solver</strong>, an{' '}
                    <strong>Unadjusted vs. Holidays &amp; PTO Adjusted</strong> hourly-to-annual conversion, or
                    a full <strong>Employer Cost-to-Company (CTC)</strong> budget, every figure updates
                    instantly in your browser with zero signup walls.
                </p>

                <div className="p-4 my-5 bg-slate-50 dark:bg-[#0a0f1a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 not-prose text-xs sm:text-sm">
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                        Core Deterministic Formulas Used by This Engine
                    </p>
                    <p className="font-mono text-slate-700 dark:text-slate-300">
                        Total Gross = Base Annual Gross + Annual Bonus + (Base ÷ 12 × Extra Pay Months) + Annual Overtime Pay
                    </p>
                    <p className="font-mono text-slate-700 dark:text-slate-300">
                        Taxable Income = max(0, Total Gross − Pre-Tax Deductions − Tax-Free Allowance)
                    </p>
                    <p className="font-mono text-slate-700 dark:text-slate-300">
                        Net Take-Home Pay = max(0, Total Gross − Pre-Tax − max(0, Income Tax − Rebate) − Employee Social − Post-Tax)
                    </p>
                    <p className="font-mono text-slate-700 dark:text-slate-300">
                        Employer Cost (CTC) = Total Gross + Capped Employer Social + Employer Pension Match + Fixed Employer Benefits
                    </p>
                </div>

                <blockquote className="p-4 my-5 bg-blue-50 border-l-4 border-blue-600 rounded-r-lg dark:bg-slate-800/80 not-italic">
                    <p className="text-sm text-slate-700 dark:text-slate-300 m-0">
                        <strong>100% Client-Side &amp; Zero-Upload Privacy:</strong> All gross-to-net math,
                        60-iteration reverse goal solving, offer comparisons, and CSV exports run entirely in
                        your browser memory. No salary inputs are logged, stored, or sent to any server.
                    </p>
                </blockquote>
            </section>

            {/* 2. STEP-BY-STEP HOW-TO GUIDE */}
            <section aria-labelledby="thp-howto" className="mb-10">
                <h2
                    id="thp-howto"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    How to Use This Universal Take-Home Pay Calculator
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 not-prose">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                            1
                        </span>
                        <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                            Pick Any of the {ISO_COUNTRY_COUNT} ISO Countries
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Search by country name, ISO alpha-2 code (such as <code>TR</code>, <code>NP</code>,{' '}
                            <code>VA</code>, <code>PK</code>), or ISO 4217 currency. Paid in a foreign currency by
                            a remote employer? Tick the remote currency override to enter USD, EUR, or GBP.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                            2
                        </span>
                        <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                            Select Forward, Reverse, or Offer Compare Mode
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Use <strong>Gross → Net</strong> to break down an offer,{' '}
                            <strong>Net → Gross</strong> to solve for the exact gross salary required to hit a
                            monthly or annual take-home goal, or <strong>Compare A/B</strong> to test two offers
                            side by side.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                            3
                        </span>
                        <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                            Set Flat or Progressive Tax Brackets &amp; Deductions
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Use the slider for a quick flat rate or switch to <strong>Progressive Slabs</strong>{' '}
                            to enter unlimited custom brackets, tax-free allowances, tax credits, capped social
                            security rates, and pre-tax or post-tax deductions.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                            4
                        </span>
                        <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                            Inspect 8 Pay Periods, Employer CTC &amp; Export CSV
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Review both unadjusted and PTO-adjusted figures from hourly to annual, open Employer
                            CTC for total hiring cost, and download an RFC-4180 formula-safe CSV payslip or print
                            directly to PDF.
                        </p>
                    </div>
                </div>
            </section>

            {/* 3. COMPLETE 249 ISO COUNTRY COVERAGE & STATUTORY BRIDGE */}
            <section aria-labelledby="thp-iso-coverage" className="mb-10">
                <h2
                    id="thp-iso-coverage"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    All {ISO_COUNTRY_COUNT} ISO 3166-1 Countries &amp; Remote Foreign-Currency Payroll
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Every officially assigned ISO 3166-1 alpha-2 country and territory is pre-loaded with its
                    ISO 4217 currency code, display symbol, geographic region filter (Africa, Americas, Asia,
                    Europe, Oceania), and standard full-time weekly hours benchmark (for example, 35 hours/week
                    in France, 37.5 in the UK, 40 in Nepal and the US, 44 in Brazil, and 45 in Türkiye).
                </p>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    For remote employees and international freelancers who reside in one country (such as
                    Pakistan, Nepal, Türkiye, or Poland) but receive contractual pay in USD or EUR, the
                    built-in <strong>foreign-currency override</strong> lets you keep your selected country
                    metadata while formatting all outputs, brackets, and CSV exports in your actual payment
                    currency.
                </p>
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200 not-prose">
                    <p className="font-semibold">Need Pre-Loaded Official Statutory Tax Slabs?</p>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed">
                        For 22 major economies (including the United States, United Kingdom, Germany, Pakistan,
                        India, Canada, Australia, UAE, Singapore, Switzerland, and South Africa), selecting that
                        country automatically displays a one-click link to our dedicated statutory calculator on
                        the{' '}
                        <Link
                            href="/finance/salary-calculator"
                            className="font-semibold underline underline-offset-2"
                        >
                            Global Statutory Salary Calculator Hub
                        </Link>
                        .
                    </p>
                </div>
            </section>

            {/* 4. 6-STEP PAYROLL DEDUCTION WATERFALL */}
            <section aria-labelledby="thp-waterfall" className="mb-10">
                <h2
                    id="thp-waterfall"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    How the 6-Step Gross-to-Net Payroll Deduction Waterfall Works
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    To prevent order-of-operations mistakes common in basic percentage calculators, the engine
                    follows a strict 6-step payroll waterfall:
                </p>
                <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Annualize Base Gross:</strong>{' '}
                        Converts your entered hourly, daily, weekly, biweekly, semi-monthly, monthly, quarterly,
                        or annual figure into an annual base salary, then adds annual bonuses, extra pay months
                        (e.g., 13th-month salary), and overtime pay.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Subtract Pre-Tax Deductions:</strong>{' '}
                        Deducts custom pre-tax items (such as pension, 401(k), provident fund, or pre-tax health
                        insurance) before income tax is computed, lowering your taxable base.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Apply Tax-Free Allowance:</strong>{' '}
                        Subtracts your annual personal allowance or standard deduction (floored at zero).
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Compute Income Tax &amp; Rebates:</strong>{' '}
                        Applies either your flat rate or your sorted custom progressive tax brackets slice by
                        slice, then subtracts any direct annual tax credit or rebate (floored at zero).
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Deduct Capped Social Security:</strong>{' '}
                        Calculates employee social insurance as a percentage of total gross up to your optional
                        annual wage ceiling.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Subtract Post-Tax Deductions:</strong>{' '}
                        Deducts post-tax items (such as union dues, loan repayments, or voluntary savings) to
                        arrive at final Net Take-Home Pay.
                    </li>
                </ol>
            </section>

            {/* 5. WORKED EXAMPLES TABLE (100% ENGINE-VERIFIED) */}
            <section aria-labelledby="thp-examples" className="mb-10">
                <h2
                    id="thp-examples"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Worked Examples: Flat Tax, Progressive Brackets, Overtime &amp; Employer CTC
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Every figure below is an illustrative user-configured scenario verified directly against
                    this calculator&apos;s deterministic engine (not a statutory tax filing):
                </p>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 not-prose">
                    <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <tr>
                                <th className="px-4 py-3 font-semibold">Scenario</th>
                                <th className="px-4 py-3 font-semibold">User-Entered Inputs</th>
                                <th className="px-4 py-3 font-semibold">Tax / Employer Line</th>
                                <th className="px-4 py-3 text-right font-semibold">Engine Output</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {WORKED_EXAMPLES.map((row) => (
                                <tr key={row.scenario} className="align-top">
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                        {row.scenario}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{row.inputs}</td>
                                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                        <div>{row.incomeTax}</div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {row.socialAndOther}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                        {row.netAnnual}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 6. PAY PERIOD NORMALIZATION & PTO ADJUSTMENT */}
            <section aria-labelledby="thp-pay-periods" className="mb-10">
                <h2
                    id="thp-pay-periods"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Pay Period Conversion: Unadjusted vs. Holidays &amp; Vacation (PTO) Adjusted Pay
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Comparing an hourly freelance contract against a salaried monthly offer requires
                    accounting for unpaid public holidays and vacation days. At <strong>$50.00/hour</strong>{' '}
                    working <strong>40 hours/week</strong> (5 days/week = 260 weekdays/year) with{' '}
                    <strong>10 public holidays</strong> and <strong>15 vacation days</strong> (235 active
                    working days), the unadjusted vs. PTO-adjusted conversion works as follows:
                </p>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 not-prose">
                    <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <tr>
                                <th className="px-4 py-3 font-semibold">Pay Period</th>
                                <th className="px-4 py-3 font-semibold">Conversion Formula</th>
                                <th className="px-4 py-3 text-right font-semibold">Unadjusted (260d)</th>
                                <th className="px-4 py-3 text-right font-semibold">PTO-Adjusted (235d)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {PAY_PERIOD_BENCHMARK.map((row) => (
                                <tr
                                    key={row.period}
                                    className={
                                        row.period.startsWith('Monthly') || row.period.startsWith('Annual')
                                            ? 'bg-slate-50/70 font-semibold dark:bg-slate-800/40'
                                            : ''
                                    }
                                >
                                    <td className="px-4 py-2.5 text-slate-900 dark:text-slate-100">{row.period}</td>
                                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                                        {row.formula}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono text-slate-800 dark:text-slate-200">
                                        {row.unadjusted}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                        {row.adjusted}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 7. OVERTIME, 13TH-MONTH PAY & EMPLOYER CTC */}
            <section aria-labelledby="thp-ctc" className="mb-10">
                <h2
                    id="thp-ctc"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Overtime Multipliers, 13th-Month Salary &amp; Global Employer Cost (CTC)
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Contractual base pay rarely tells the whole financial story—especially when hiring or
                    relocating across borders:
                </p>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">13th- &amp; 14th-Month Pay:</strong>{' '}
                        Mandatory or customary in many European, Latin American, and Asian jurisdictions. Adding{' '}
                        <code>1</code> extra pay month adds <code>Base Annual Gross ÷ 12</code> to total annual
                        compensation automatically.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Overtime Multipliers:</strong>{' '}
                        Weekly overtime hours are multiplied by your implied base hourly rate and your custom
                        overtime multiplier (for example, <code>1.5x</code> for time-and-a-half or{' '}
                        <code>2.0x</code> for double time) across 52 weeks.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-slate-100">Employer Payroll Burden (CTC):</strong>{' '}
                        Hiring budgets must account for employer social security contributions (often 10% to 40%+
                        depending on country and wage ceilings), employer pension matching, and fixed annual
                        stipends or health plans. The CTC card shows both the absolute annual/monthly employer
                        cost and the exact percentage burden above gross salary.
                    </li>
                </ul>
            </section>

            {/* 8. OFFER A VS B COMPARISON & CSV EXPORT */}
            <section aria-labelledby="thp-compare-csv" className="mb-10">
                <h2
                    id="thp-compare-csv"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Side-by-Side Offer Comparison &amp; Formula-Safe CSV Payslip Export
                </h2>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    When deciding between two job offers—such as a higher gross salary in a higher-tax bracket
                    versus a lower gross salary with a larger annual bonus or lower social rate—enable{' '}
                    <strong>Compare A/B</strong> to view the exact monthly net delta, annual net delta, and
                    percentage difference on one screen.
                </p>
                <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                    Need to share your calculation with HR, a financial planner, or a spreadsheet budget? Click{' '}
                    <strong>Export CSV</strong> to generate a clean two-column (Monthly &amp; Annual) payslip
                    file. All user-entered labels and country names are sanitized against CWE-1236 spreadsheet
                    formula injection (neutralizing leading <code>=</code>, <code>+</code>, <code>-</code>,
                    and <code>@</code> characters) and formatted to RFC-4180 CSV standards.
                </p>
            </section>

            {/* 9. TRANSPARENT CAPABILITY COMPARISON (ZERO FAKE CLAIMS) */}
            <section aria-labelledby="thp-comparison" className="mb-10">
                <h2
                    id="thp-comparison"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    How This Tool Compares to Typical Online Salary Calculators
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 not-prose">
                    <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <tr>
                                <th className="px-4 py-3 font-semibold">Capability</th>
                                <th className="px-4 py-3 font-semibold">KivaroTools Take-Home Pay</th>
                                <th className="px-4 py-3 font-semibold">Single-Country / Basic Converters</th>
                                <th className="px-4 py-3 font-semibold">B2B EOR Cost Calculators</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            <tr>
                                <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                                    Jurisdiction Coverage
                                </td>
                                <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                    All {ISO_COUNTRY_COUNT} ISO 3166-1 countries + FX override
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Usually 1 country or currency-agnostic gross only
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Typically 45–150 supported EOR markets
                                </td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                                    Tax Rule Source
                                </td>
                                <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                                    User-defined flat % or custom progressive slabs
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Fixed single-country tables or no tax modeling
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Pre-configured statutory estimates per EOR market
                                </td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                                    Reverse Net → Gross &amp; PTO Table
                                </td>
                                <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                    Included (60-iter bisection + 8-period PTO table)
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Rarely combined on one screen
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Usually employer-cost focused; no PTO table
                                </td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">
                                    Privacy &amp; Access
                                </td>
                                <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                    100% browser-local · No signup · Free CSV export
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Ad-heavy or limited export options
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                    Often gated behind email capture or sales demos
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 10. FREQUENTLY ASKED QUESTIONS */}
            <section aria-labelledby="thp-faqs" className="mb-10">
                <h2
                    id="thp-faqs"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Frequently Asked Questions (Global Take-Home Pay &amp; Custom Tax Modeling)
                </h2>
                <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/50 not-prose">
                    {TAKE_HOME_PAY_CALCULATOR_FAQS.map((faq, idx) => (
                        <div key={idx} className="p-5">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">{faq.question}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 11. METHODOLOGY, LIMITATIONS, DISCLAIMER & RELATED TOOLS */}
            <section aria-labelledby="thp-methodology" className="mb-8">
                <h2
                    id="thp-methodology"
                    className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Methodology, Limitations &amp; Disclaimer
                </h2>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400 not-prose space-y-2.5">
                    <p>
                        <strong className="text-slate-900 dark:text-slate-100">User-Configured Estimate:</strong>{' '}
                        This calculator computes exact mathematical results from the tax rates, progressive
                        brackets, allowances, social security caps, and deductions you enter. It does not claim
                        statutory tax compliance for any jurisdiction and does not replace official withholding
                        tables issued by national revenue authorities.
                    </p>
                    <p>
                        <strong className="text-slate-900 dark:text-slate-100">Known Real-World Variations:</strong>{' '}
                        Actual payslips may differ due to mid-year tax-year changes, local municipal or church
                        taxes, individualized tax codes, taxable benefits-in-kind, student loan repayments, or
                        mandatory statutory insurances specific to your industry or residency status. Always
                        verify final payroll figures with a qualified accountant or local tax authority.
                    </p>
                    <p>
                        <strong className="text-slate-900 dark:text-slate-100">Request a Statutory Country Page:</strong>{' '}
                        Want KivaroTools to add a dedicated pre-configured statutory salary calculator for your
                        country? Email us at{' '}
                        <a
                            href={`mailto:${CONTACT_EMAIL}?subject=Statutory%20Salary%20Calculator%20Request`}
                            className="font-semibold text-blue-600 underline underline-offset-2 dark:text-blue-400"
                        >
                            {CONTACT_EMAIL}
                        </a>{' '}
                        or submit a request via{' '}
                        <Link
                            href="/contact"
                            className="font-semibold text-blue-600 underline underline-offset-2 dark:text-blue-400"
                        >
                            /contact
                        </Link>
                        .
                    </p>
                </div>
            </section>

            <section aria-labelledby="thp-related">
                <h2
                    id="thp-related"
                    className="text-xl font-bold mb-4 text-slate-900 dark:text-slate-100"
                >
                    Related Compensation, Tax &amp; Financial Calculators
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 not-prose">
                    <Link
                        href="/finance/salary-calculator"
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900/50"
                    >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Global Statutory Salary Calculator (22 Countries)
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Pre-configured national tax slabs, allowances, and social insurance caps for 22 major
                            economies.
                        </p>
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900/50"
                    >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Contractor vs. Employee Calculator
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Compare W-2/PAYE employment against freelance, 1099, S-Corp, IR35, and PSEB billing
                            rates.
                        </p>
                    </Link>
                    <Link
                        href="/finance/crypto-converter"
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900/50"
                    >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Currency &amp; Crypto Converter
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Convert 160+ fiat currencies and simulate bank FX spreads for international salaries.
                        </p>
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900/50"
                    >
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Free PDF Invoice Generator
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Create clean, watermark-free A4 PDF client invoices across 150+ ISO currencies.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}