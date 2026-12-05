import React from 'react';
import Link from 'next/link';
import {
    AlertTriangle,
    Building2,
    Calendar,
    Cpu,
    FileSpreadsheet,
    HelpCircle,
    Layers,
    Scale,
    ShieldCheck,
} from 'lucide-react';

export interface FaqItem {
    question: string;
    answer: string;
}

export const SA_PROVISIONAL_TAX_FAQS: FaqItem[] = [
    {
        question: 'Who must pay provisional tax in South Africa for 2026/27?',
        answer:
            'Under Paragraph 1 of the Fourth Schedule to the Income Tax Act 58 of 1962, any individual who derives income other than remuneration (such as freelance fees, consulting revenue, business profit, rental income, or taxable interest/capital gains) above the annual tax-free threshold (R99,000 if under 65 for 2026/27) is generally a provisional taxpayer. All registered South African companies, including Small Business Corporations (SBCs), are automatically provisional taxpayers.',
    },
    {
        question: 'When are SARS IRP6 provisional tax payments due for 2026/27?',
        answer:
            'For the 2026/27 year of assessment (1 March 2026 to 28 February 2027), the first provisional tax payment (IRP6 Period 1) is due by 31 August 2026, the second provisional tax payment (IRP6 Period 2) is due by Friday, 26 February 2027 (because 28 February 2027 falls on a Sunday), and the optional third provisional tax top-up payment is due by 30 September 2027 to stop Section 89quat interest.',
    },
    {
        question: 'How does the SARS Paragraph 20 (20%) underestimation penalty work?',
        answer:
            'SARS tests your 2nd IRP6 taxable income estimate against your final assessed ITR12/ITR14 taxable income. If actual taxable income is R1,000,000 or less (Tier 1), the 20% Paragraph 20 underestimation penalty applies only when your estimate is below both 90% of actual taxable income and your SARS Basic Amount. Above R1,000,000 (Tier 2), the Basic Amount safe harbor falls away and your 2nd estimate must reach at least 80% of actual taxable income.',
    },
    {
        question: 'How does Paragraph 20(2B) interact with the 10% late payment penalty?',
        answer:
            'If you pay your 2nd IRP6 late, SARS levies a 10% Paragraph 27 late payment penalty. Under Paragraph 20(2B) of the Fourth Schedule, any Paragraph 27 late payment penalty imposed on the 2nd period is deducted from the 20% Paragraph 20 underestimation penalty so you are not double-penalised on the same shortfall.',
    },
    {
        question: 'What is the difference between SARS source code 9990 and 9988 on an ITA34 assessment?',
        answer:
            'On a SARS ITA34 Notice of Assessment, SARS source code 9990 identifies the Paragraph 20 (20%) underestimation penalty, while SARS source code 9988 identifies Section 89quat(2) underpayment interest. Each item is disputed separately on SARS eFiling.',
    },
    {
        question: 'What is the SARS Basic Amount and when does the basic amount 8% escalation apply?',
        answer:
            'The SARS Basic Amount is the taxable income reflected on your latest preceding SARS assessment (ITA34), excluding taxable capital gains and retirement lump sums, provided the assessment was issued at least 14 days before the IRP6 due date. If your estimate is submitted more than 18 months after the end of that assessed tax year, SARS applies a basic amount 8% escalation for each elapsed year.',
    },
    {
        question: 'What changed between the 2025/26 and 2026/27 SARS provisional tax tables?',
        answer:
            'In Budget 2026 (effective 1 March 2026), SARS adjusted all seven individual brackets upward by roughly 3.4%, increased the primary rebate from R17,235 to R17,820 (raising the under-65 threshold to R99,000), lifted the Section 11F retirement annuity cap from R350,000 to R430,000, raised the individual CGT annual exclusion from R40,000 to R50,000, increased Section 6A medical tax credits to R376/month (main and first dependant) and R254/month (additional dependants), and raised the SBC 0% band to R99,000.',
    },
    {
        question: 'How does the Section 6B additional medical credit (AMTC) work?',
        answer:
            'Taxpayers under 65 without a SARS-recognised disability receive 25% of the amount by which excess medical scheme contributions (above 4x annual Section 6A medical tax credits) plus qualifying out-of-pocket medical expenses exceed 7.5% of taxable income. Taxpayers aged 65 or older, or with a SARS-recognised disability (ITR-DD), receive 33.3% of contributions above 3x MTC plus 33.3% of qualifying out-of-pocket expenses with no 7.5% income floor.',
    },
    {
        question: 'How much tax can a Small Business Corporation (SBC) save compared to a standard 27% company?',
        answer:
            'For financial years ending between 1 April 2026 and 31 March 2027, a qualifying Section 12E SBC pays 0% on the first R99,000 of taxable income, 7% up to R365,000, 21% up to R550,000, and 27% above R550,000. On R550,000 of taxable profit, an SBC pays R57,470 versus R148,500 for a standard 27% company — an exact R91,030 annual corporate provisional tax saving before dividends tax.',
    },
    {
        question: 'How are South African local interest and capital gains taxed for provisional taxpayers?',
        answer:
            'Under the Section 10(1)(i) local interest exemption, natural persons receive an annual local interest exemption of R23,800 (under 65) or R34,500 (65 and older); foreign interest has no local exemption. For capital gains in 2026/27, individuals deduct the R50,000 annual exclusion and include 40% of the net gain in taxable income, while companies include 80% with no annual exclusion.',
    },
    {
        question: 'When does Section 89quat interest apply on provisional tax?',
        answer:
            'Section 89quat interest runs from the effective date (30 September, seven months after a February year-end) on unpaid final tax whenever an individual has taxable income exceeding R50,000 (or a company exceeding R20,000). Making a voluntary 3rd provisional tax top-up payment by 30 September stops Section 89quat interest on that balance.',
    },
    {
        question: 'Are my South African tax numbers or company profits uploaded to any server?',
        answer:
            'No. All IRP6 calculations, Section 6A/6B medical credit audits, SBC comparisons, Paragraph 20 penalty simulations, and RFC-4180 CSV exports run locally in your browser memory (RAM) with zero server uploads, zero lead-capture forms, and zero account sign-up.',
    },
];

export default function SaProvisionalTaxCalculatorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: SA_PROVISIONAL_TAX_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };

    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Calculate South Africa 2026/27 SARS Provisional Tax (IRP6) Payments and Paragraph 20 Penalty Risk',
        description:
            'Step-by-step statutory workflow to calculate first, second, and third IRP6 provisional tax payments, Section 11F retirement annuity caps, Section 6A/6B medical credits, and Paragraph 20 safe harbor thresholds in South Africa.',
        step: [
            {
                '@type': 'HowToStep',
                name: 'Select Tax Year and Entity Regime',
                text: 'Choose 2026/27 (current) or 2025/26 (prior year) and select Individual, Small Business Corporation (SBC Section 12E), or Standard Company (27% CIT).',
            },
            {
                '@type': 'HowToStep',
                name: 'Enter Non-PAYE Profit, Salary, Interest & Capital Gains',
                text: 'Input business revenue, Section 11(a) deductible expenses, optional salaried remuneration, local interest (automatically applying the Section 10(1)(i) local interest exemption), and any net capital gains.',
            },
            {
                '@type': 'HowToStep',
                name: 'Apply Section 11F RA, Section 6A/6B Medical Credits & PAYE',
                text: 'Enter retirement fund contributions (capped at 27.5% up to R430,000 for 2026/27), medical aid beneficiaries and out-of-pocket costs, and PAYE already withheld by employers.',
            },
            {
                '@type': 'HowToStep',
                name: 'Run Paragraph 20 Penalty & Section 89quat Audit',
                text: 'Enter your latest SARS ITA34 Basic Amount and simulated actual ITR12/ITR14 taxable income to test the R1,000,000 two-tier safe harbor and calculate any voluntary 3rd provisional tax top-up payment.',
            },
        ],
    };

    return (
        <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* Section 1: Working Structure */}
            <h2 className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Complete Working Structure: 5-Stage SARS IRP6 Provisional Tax Engine
            </h2>
            <p>
                Provisional tax under the Fourth Schedule to the South African Income Tax Act (Act 58 of
                1962) is an advance collection mechanism — not a separate tax. This South Africa provisional
                tax calculator models the full five-stage statutory pipeline for individuals, Small Business
                Corporations (SBC), and standard 27% companies:
            </p>
            <ol>
                <li>
                    <strong>Gross-to-Net Income &amp; Statutory Exemptions:</strong> Deducts Section 11(a)
                    business expenses, applies the Section 10(1)(i) local interest exemption (R23,800 under 65
                    / R34,500 age 65+ for individuals; R0 for companies), and computes Capital Gains Tax
                    inclusion (40% after the R50,000 annual exclusion for individuals in 2026/27; 80% for
                    companies).
                </li>
                <li>
                    <strong>Section 11F Retirement Annuity Cap:</strong> Enforces the statutory 27.5% ceiling
                    on the greater of remuneration or non-CGT taxable income, capped at{' '}
                    <strong>R430,000</strong> for 2026/27 (R350,000 for 2025/26), and calculates excess
                    contributions carried forward to future tax years.
                </li>
                <li>
                    <strong>Entity-Specific Tax Tables &amp; Medical Credits:</strong> Evaluates all seven
                    progressive individual brackets minus age rebates, Section 6A medical tax credits, and
                    full Section 6B additional medical credit (AMTC) — or switches directly to Section 12E SBC
                    provisional tax brackets (0%–27%) or 27% standard company provisional tax.
                </li>
                <li>
                    <strong>First, Second &amp; Voluntary Third IRP6 Payment Schedule:</strong> Credits
                    six-month and full-year employer PAYE and foreign tax credits to compute exact August
                    (first provisional tax payment), February (second provisional tax payment), and September
                    (voluntary provisional tax top-up payment) amounts plus a 12-month cash-flow tax reserve.
                </li>
                <li>
                    <strong>Paragraph 20, Paragraph 27 &amp; Section 89quat Risk Simulator:</strong> Tests
                    your 2nd IRP6 estimate against SARS&apos;s R1,000,000 two-tier safe harbor, applies
                    Paragraph 20(2B) late-payment penalty offsets, and estimates Section 89quat interest.
                </li>
            </ol>

            {/* Section 2: Engineering & Technical Architecture */}
            <h2 className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Engineering &amp; Technical Architecture: Deterministic Local Execution
            </h2>
            <p>
                Every calculation is isolated inside a pure, framework-agnostic TypeScript module
                (<code>lib/saProvisionalTaxEngine.ts</code>) with zero React state, zero DOM access, and
                zero outbound network calls. Key engineering guarantees include:
            </p>
            <ul>
                <li>
                    <strong>Deterministic Currency Rounding &amp; Input Sanitization:</strong> All numeric
                    inputs pass through <code>clampNonNegative()</code> (guarding against <code>NaN</code>,{' '}
                    <code>Infinity</code>, and negative values), and every intermediate Rand figure uses{' '}
                    <code>Math.round((v + Number.EPSILON) * 100) / 100</code> to prevent floating-point drift.
                </li>
                <li>
                    <strong>Verified Bracket Continuity:</strong> Every progressive threshold in both{' '}
                    <code>2026-27</code> and <code>2025-26</code> (Individual and Section 12E SBC) is
                    mathematically continuous: <code>baseTax[i] + (max[i] - min[i]) * rate[i] === baseTax[i+1]</code>.
                </li>
                <li>
                    <strong>Section 11F Non-CGT Base Isolation:</strong> Per Section 11F(2)(b) of the Income
                    Tax Act, taxable capital gains are excluded from the 27.5% retirement annuity base before
                    applying the R430,000 (2026/27) or R350,000 (2025/26) ceiling.
                </li>
                <li>
                    <strong>RFC-4180 Formula-Safe CSV Export:</strong> Exported CSV cells escape quotes and
                    prefix leading <code>=</code>, <code>+</code>, <code>-</code>, or <code>@</code>{' '}
                    characters with a single quote to neutralize spreadsheet formula injection (CSV injection)
                    when opened in Excel or Google Sheets.
                </li>
            </ul>

            {/* Section 3: 2026/27 vs 2025/26 Statutory Reference Table */}
            <h2 className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Statutory Proof: 2026/27 vs. 2025/26 SARS Rates &amp; Rulesets
            </h2>
            <p>
                All statutory constants are sourced from published SARS tax tables and the 2026 National
                Budget (effective 1 March 2026 for individuals and financial years ending 1 April 2026 – 31
                March 2027 for companies and SBCs):
            </p>

            <div className="overflow-x-auto not-prose my-6">
                <table className="w-full text-sm text-left border-collapse border border-gray-200 dark:border-slate-700">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700">
                            <th className="p-3 font-semibold text-slate-900 dark:text-white">Statutory Parameter</th>
                            <th className="p-3 font-semibold text-slate-900 dark:text-white">2025/26 Ruleset</th>
                            <th className="p-3 font-semibold text-blue-700 dark:text-blue-400">2026/27 Ruleset (Current)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                        <tr>
                            <td className="p-3 font-medium">Primary / Secondary / Tertiary Rebates</td>
                            <td className="p-3">R17,235 / R9,444 / R3,145</td>
                            <td className="p-3 font-semibold">R17,820 / R9,765 / R3,249</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Tax-Free Threshold (Under 65 / 65–74 / 75+)</td>
                            <td className="p-3">R95,750 / R148,217 / R165,689</td>
                            <td className="p-3 font-semibold">R99,000 / R153,250 / R171,300</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Individual 18% Band Ceiling / 45% Top Threshold</td>
                            <td className="p-3">R237,100 / R1,817,000</td>
                            <td className="p-3 font-semibold">R245,100 / R1,878,600</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Section 11F Retirement Annuity Cap (27.5%)</td>
                            <td className="p-3">R350,000</td>
                            <td className="p-3 font-semibold">R430,000</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Section 6A Medical Tax Credits (Main / 1st / Extra)</td>
                            <td className="p-3">R364 / R364 / R246 per mo</td>
                            <td className="p-3 font-semibold">R376 / R376 / R254 per mo</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Section 10(1)(i) Local Interest Exemption</td>
                            <td className="p-3">R23,800 (&lt;65) / R34,500 (65+)</td>
                            <td className="p-3 font-semibold">R23,800 (&lt;65) / R34,500 (65+)</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">CGT Individual Annual Exclusion (40% incl.)</td>
                            <td className="p-3">R40,000</td>
                            <td className="p-3 font-semibold">R50,000</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">SBC Progressive Bands (Sec 12E)</td>
                            <td className="p-3">0% to R95,750 • 7% to R365k • 21% to R550k • 27%</td>
                            <td className="p-3 font-semibold">0% to R99,000 • 7% to R365k • 21% to R550k • 27%</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Section 4: 4 Reconciled Worked Examples */}
            <h2 className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Reconciled 2026/27 Worked Examples (Arithmetic Proof)
            </h2>
            <ul>
                <li>
                    <strong>Example 1 — Solo Consultant (R450,000 Taxable Income, Under 65, 2 Medical Members):</strong>{' '}
                    Bracket 3 formula: R79,998 + 31% &times; (R450,000 &minus; R383,100) = R79,998 + R20,739 ={' '}
                    <strong>R100,737</strong>. Less primary rebate (R17,820) and Section 6A medical tax credits
                    (R376 &times; 2 &times; 12 = R9,024) = <strong>R73,893</strong> net annual tax. First
                    provisional tax payment (31 Aug 2026) = <strong>R36,946.50</strong>; second provisional
                    tax payment (26 Feb 2027) = <strong>R36,946.50</strong>.
                </li>
                <li>
                    <strong>Example 2 — Hybrid Salaried Employee + Side Business:</strong> Gross salary R600,000
                    + net consulting profit R240,000 &minus; R60,000 Section 11F RA = <strong>R780,000</strong>{' '}
                    taxable income. Employer PAYE withheld (R68,000 in Period 1; R136,000 full year) is
                    credited directly against each IRP6 installment so you only pay the provisional tax
                    attributable to your non-PAYE income.
                </li>
                <li>
                    <strong>Example 3 — High-Earner Paragraph 20 Underestimation Penalty Trap (&gt; R1,000,000):</strong>{' '}
                    Actual 2026/27 ITR12 taxable income reaches <strong>R1,350,000</strong>. Because taxable
                    income exceeds R1,000,000, the R850,000 SARS Basic Amount safe harbor no longer applies —
                    SARS requires at least <strong>80% of actual income (R1,080,000)</strong> on the 2nd IRP6.
                    Declaring R950,000 triggers a 20% Paragraph 20 underestimation penalty (SARS source code{' '}
                    <code>9990</code>) on the tax shortfall below the 80% threshold, while unpaid tax after 30
                    September accrues Section 89quat interest (SARS source code <code>9988</code>).
                </li>
                <li>
                    <strong>Example 4 — Section 12E SBC vs. Standard 27% Pty Ltd on R550,000 Profit:</strong>{' '}
                    Standard 27% CIT = R550,000 &times; 27% = <strong>R148,500</strong>. Qualifying 2026/27
                    SBC tax = R0 (first R99k) + 7% &times; R266,000 (R18,620) + 21% &times; R185,000 (R38,850)
                    = <strong>R57,470</strong> — an exact <strong>R91,030</strong> corporate tax saving.
                </li>
            </ul>

            {/* Section 5: Factual Feature Comparison */}
            <h2 className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Feature Comparison: KivaroTools vs. Typical Online SA Provisional Tax Calculators
            </h2>
            <div className="overflow-x-auto not-prose my-6">
                <table className="w-full text-sm text-left border-collapse border border-gray-200 dark:border-slate-700">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700">
                            <th className="p-3 font-semibold text-slate-900 dark:text-white">Capability</th>
                            <th className="p-3 font-semibold text-blue-700 dark:text-blue-400">KivaroTools IRP6 Studio</th>
                            <th className="p-3 font-semibold text-slate-700 dark:text-slate-300">Typical 3-Field Online Calculators</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                        <tr>
                            <td className="p-3 font-medium">2026/27 &amp; 2025/26 Tax Year Toggle</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">Built-in (Budget 2026 verified)</td>
                            <td className="p-3">Often single-year or static table</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Entity Regimes (Individual + SBC + 27% CIT)</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">All 3 in one tool + side-by-side tab</td>
                            <td className="p-3">Individual only (separate SBC tools)</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Section 6A MTC + Section 6B Additional Medical Credit</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">Both 6A &amp; 6B (25% / 33.3% ITR-DD)</td>
                            <td className="p-3">Usually requires pre-calculating taxable income</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Sec 10(1)(i) Local Interest &amp; CGT Inclusion</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">Automatic R23.8k/R34.5k &amp; R50k CGT</td>
                            <td className="p-3">Manual pre-calculation outside calculator</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Para 20 (9990), Para 20(2B) &amp; Sec 89quat (9988)</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">Interactive two-tier penalty &amp; interest audit</td>
                            <td className="p-3">General text disclaimer only</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium">Privacy &amp; Export</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">100% client-side + CSV &amp; Print ledger</td>
                            <td className="p-3">Often paired with lead-capture forms</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Section 6: Common Mistakes & Scope Limitations */}
            <h2 className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                Common SARS IRP6 Mistakes &amp; Honest Scope Boundaries
            </h2>
            <ul>
                <li>
                    <strong>Relying on the Basic Amount above R1,000,000:</strong> Once actual taxable income
                    exceeds R1,000,000, the Basic Amount safe harbor no longer applies — your 2nd IRP6 must
                    reach at least 80% of actual taxable income.
                </li>
                <li>
                    <strong>Missing the Basic Amount 8% Escalation:</strong> When your latest assessment is
                    more than 18 months past that tax year-end, SARS escalates the Basic Amount by 8% per year.
                </li>
                <li>
                    <strong>Scope Boundaries (What to Confirm with a Tax Practitioner):</strong> This tool
                    does not automatically model Section 18A PBO donation caps, Section 8(1) travel allowance
                    logbook deductions, assessed losses carried forward, or Paragraph 20(2) formal penalty
                    remission applications. Subtract any additional allowable deductions from your non-PAYE
                    income or expenses field when modeling those items.
                </li>
            </ul>

            {/* Section 7: FAQ */}
            <h2 className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Frequently Asked Questions
            </h2>
            <div className="space-y-4 not-prose mt-4">
                {SA_PROVISIONAL_TAX_FAQS.map((faq) => (
                    <div
                        key={faq.question}
                        className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-900/50"
                    >
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">
                            {faq.question}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {faq.answer}
                        </p>
                    </div>
                ))}
            </div>

            {/* Section 8: Related Tools */}
            <h2 className="flex items-center gap-2 mt-8">
                <FileSpreadsheet className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                Related South Africa &amp; Finance Tools on KivaroTools
            </h2>
            <ul>
                <li>
                    <Link href="/finance/salary-calculator/south-africa">
                        South Africa 2026/27 SARS PAYE Salary Calculator
                    </Link>{' '}
                    — Model salaried gross-to-net PAYE, UIF, SDL, and Employer Cost to Company.
                </li>
                <li>
                    <Link href="/finance/contractor-vs-employee-calculator">
                        Contractor vs. Employee Calculator
                    </Link>{' '}
                    — Compare independent consulting rates against full-time employment packages.
                </li>
                <li>
                    <Link href="/finance/invoice-generator">
                        Free Client-Side PDF Invoice Generator
                    </Link>{' '}
                    — Create print-ready ZAR client invoices locally in your browser.
                </li>
            </ul>

            <div className="not-prose mt-6 p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="m-0">
                    <strong>Statutory Provenance &amp; Disclaimer:</strong> All rates reflect published SARS
                    2025/26 and 2026/27 individual, Section 12E SBC, and corporate tax tables, Section 6A/6B
                    medical credit formulas, Section 10(1)(i) local interest exemptions, Section 11F caps, and
                    Fourth Schedule Paragraphs 19, 20, 20(2B), 21 &amp; 27. This tool is for planning and
                    educational verification and does not constitute formal tax advice; verify final eFiling
                    submissions with a registered South African tax practitioner.
                </p>
            </div>
        </article>
    );
}