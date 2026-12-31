import Link from 'next/link';

export interface FaqItem {
    question: string;
    answer: string;
}

export const SA_PROVISIONAL_TAX_FAQS: FaqItem[] = [
    {
        question: 'Who must pay provisional tax in South Africa for 2026/27?',
        answer:
            'Under Paragraph 1 of the Fourth Schedule to the Income Tax Act 58 of 1962, any individual who earns income other than remuneration (such as freelance fees, consulting revenue, business profit, rental income, or taxable interest/capital gains) above the annual tax-free threshold (R99,000 if under 65 for 2026/27) is generally a provisional taxpayer. All registered South African companies, including Small Business Corporations (SBCs), are automatically provisional taxpayers.',
    },
    {
        question: 'When are SARS IRP6 provisional tax payments due for 2026/27?',
        answer:
            'For the 2026/27 year of assessment (1 March 2026 to 28 February 2027), the first provisional tax payment (IRP6 Period 1) is due by 31 August 2026, the second provisional tax payment (IRP6 Period 2) is due by Friday, 26 February 2027 (because 28 February 2027 falls on a Sunday), and the optional third provisional tax top-up payment is due by 30 September 2027 to stop Section 89quat interest.',
    },
    {
        question: 'How does the SARS Paragraph 20 (20%) underestimation penalty work?',
        answer:
            'SARS tests your 2nd IRP6 taxable income estimate against your final assessed ITR12/ITR14 taxable income. If actual taxable income is R1,000,000 or less (Tier 1), the 20% Paragraph 20 underestimation penalty applies only when your estimate is below both 90% of actual taxable income and your SARS Basic Amount. Above R1,000,000 (Tier 2), the Basic Amount safe harbor falls away completely and your 2nd estimate must reach at least 80% of actual taxable income.',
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
        name: 'How to Calculate South Africa 2026/27 SARS Provisional Tax (IRP6) Payments & Paragraph 20 Penalty Risk',
        description:
            'Step-by-step statutory guide to calculating South Africa 1st, 2nd, and 3rd IRP6 provisional tax payments, SBC vs. 27% company tax, Section 11F RA caps, Section 6A/6B medical credits, and Paragraph 20 underestimation penalties.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Select Tax Year & Entity Regime',
                text: 'Choose 2026/27 (current Budget 2026 rates) or 2025/26 (prior year reconciliation) and select Individual, Small Business Corporation (SBC Section 12E), or Standard Company (27% CIT).',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Enter Non-PAYE Profit, Salary, Interest & Capital Gains',
                text: 'Type your estimated annual non-PAYE/business revenue, Section 11(a) deductible expenses, optional salaried remuneration, local interest (automatically applying Section 10(1)(i)), and net capital gains.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Apply Section 11F RA, Section 6A/6B Medical Credits & PAYE',
                text: 'Enter annual retirement fund contributions (capped at 27.5% up to R430,000 for 2026/27), medical aid beneficiaries and out-of-pocket costs, and PAYE already withheld by employers.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Audit Paragraph 20 Penalty Risk, Section 89quat Interest & Export CSV',
                text: 'Enter your latest SARS ITA34 Basic Amount and expected final ITR12/ITR14 taxable income to test the R1,000,000 two-tier safe harbor, check voluntary 3rd top-up needs, and export an RFC-4180 CSV ledger.',
            },
        ],
    };

    return (
        <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
            {/* Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* H2 #1: Official SARS 2026/27 Provisional Tax (IRP6) Rates, Deadlines & Statutory Tables */}
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
                Official SARS 2026/27 Provisional Tax (IRP6) Brackets, Deadlines &amp; SBC Rates
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                This <strong>South Africa provisional tax calculator</strong> and <strong>SARS IRP6 calculator</strong> models the active{' '}
                <strong>2026/27 year of assessment (1 March 2026 – 28 February 2027)</strong> alongside the prior{' '}
                <strong>2025/26</strong> tax year using official rates published by the{' '}
                <a
                    href="https://www.sars.gov.za/guide-to-provisional-tax/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                >
                    South African Revenue Service (SARS)
                </a>
                . Provisional tax under the Fourth Schedule to the Income Tax Act 58 of 1962 is not an extra tax — it is a pay-as-you-go advance payment system requiring two mandatory <strong>IRP6</strong> installments (31 August and end of February) plus an optional third voluntary top-up payment by 30 September.
            </p>

            <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
                <table className="w-full min-w-[600px] text-left text-sm border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
                        <tr>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Statutory Parameter
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                2025/26 Ruleset
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400">
                                2026/27 Ruleset (Current)
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Primary / Secondary / Tertiary Rebates</td>
                            <td className="p-3">R17,235 / R9,444 / R3,145</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R17,820 / R9,765 / R3,249</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tax-Free Threshold (&lt;65 / 65–74 / 75+)</td>
                            <td className="p-3">R95,750 / R148,217 / R165,689</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R99,000 / R153,250 / R171,300</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Individual 18% Band / 45% Top Threshold</td>
                            <td className="p-3">R237,100 / R1,817,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R245,100 / R1,878,600</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Section 11F Retirement Annuity Cap (27.5%)</td>
                            <td className="p-3">R350,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R430,000</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Section 6A Medical Tax Credits (Monthly)</td>
                            <td className="p-3">R364 / R364 / R246</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R376 / R376 / R254</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Section 10(1)(i) Local Interest Exemption</td>
                            <td className="p-3">R23,800 (&lt;65) / R34,500 (65+)</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R23,800 (&lt;65) / R34,500 (65+)</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">CGT Individual Annual Exclusion (40% incl.)</td>
                            <td className="p-3">R40,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R50,000</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">SBC Progressive Bands (Section 12E)</td>
                            <td className="p-3">0% to R95,750 • 7% • 21% • 27%</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">0% to R99,000 • 7% • 21% • 27%</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-5 not-prose">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        2026/27 SARS IRP6 Payment Deadlines
                    </h3>
                    <ul className="space-y-1.5 list-disc pl-4">
                        <li>
                            <strong>1st Provisional Payment (Period 1):</strong> Due <strong>31 August 2026</strong> (50% of estimated annual tax minus 6-month PAYE)
                        </li>
                        <li>
                            <strong>2nd Provisional Payment (Period 2):</strong> Due <strong>26 February 2027</strong> (100% of estimated tax minus full-year PAYE &amp; Period 1 paid)
                        </li>
                        <li>
                            <strong>3rd Voluntary Top-Up (Period 3):</strong> Due <strong>30 September 2027</strong> (stops Section 89quat underpayment interest)
                        </li>
                    </ul>
                    <p className="text-[11px] text-slate-400 pt-1">
                        Source:{' '}
                        <a
                            href="https://www.sars.gov.za/types-of-tax/provisional-tax/how-to-work-out-amounts-due-for-provisional-tax-example/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                            SARS Provisional Tax Calculation Guide
                        </a>
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        2026/27 SBC (Section 12E) vs. Standard 27% CIT
                    </h3>
                    <ul className="space-y-1.5 list-disc pl-4">
                        <li>
                            <strong>R0 – R99,000:</strong> 0% tax on qualifying SBC profit
                        </li>
                        <li>
                            <strong>R99,001 – R365,000:</strong> 7% above R99,000 (max R18,620)
                        </li>
                        <li>
                            <strong>R365,001 – R550,000:</strong> R18,620 + 21% above R365,000 (R57,470 at R550k)
                        </li>
                        <li>
                            <strong>Above R550,000:</strong> R57,470 + 27% above R550,000
                        </li>
                    </ul>
                    <p className="text-[11px] text-slate-400 pt-1">
                        Source:{' '}
                        <a
                            href="https://www.sars.gov.za/tax-rates/income-tax/companies-trusts-and-small-business-corporations-sbc/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                            SARS Companies &amp; Small Business Corporations Rates (2027)
                        </a>
                    </p>
                </div>
            </div>

            {/* H2 #2: Paragraph 20 Underestimation Penalty, Paragraph 20(2B) & Section 89quat */}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
                Paragraph 20 Underestimation Penalty (Code 9990), Basic Amount &amp; Section 89quat Interest (Code 9988)
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                The most expensive mistake for South African provisional taxpayers happens on the{' '}
                <strong>second provisional tax payment (IRP6 Period 2)</strong> due at the end of February. Under{' '}
                <strong>Paragraph 20 of the Fourth Schedule</strong>, SARS applies a strict two-tier safe harbor test once your final ITR12 or ITR14 return is assessed:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
                <li>
                    <strong>Tier 1 (Actual Taxable Income ≤ R1,000,000):</strong> You avoid the 20% underestimation penalty if your 2nd IRP6 estimate equals at least <strong>90% of actual taxable income</strong> OR at least your <strong>SARS Basic Amount</strong> (latest assessed ITA34 taxable income, escalated by <strong>8% per year</strong> if older than 18 months).
                </li>
                <li>
                    <strong>Tier 2 (Actual Taxable Income &gt; R1,000,000):</strong> The Basic Amount safe harbor falls away completely. Your 2nd IRP6 estimate must reach at least <strong>80% of actual taxable income</strong>, or SARS levies a 20% penalty (source code <code>9990</code>) on the unpaid tax shortfall against the 80% threshold.
                </li>
                <li>
                    <strong>Paragraph 20(2B) Late-Payment Offset:</strong> If your 2nd IRP6 payment is late, SARS levies a 10% Paragraph 27 late-payment penalty — and under Paragraph 20(2B), that 10% penalty is deducted from the 20% Paragraph 20 underestimation penalty.
                </li>
                <li>
                    <strong>Section 89quat Interest (Source Code 9988):</strong> Even without a Paragraph 20 penalty, any unpaid tax balance remaining after <strong>30 September</strong> accrues non-deductible Section 89quat interest when taxable income exceeds R50,000 (individuals) or R20,000 (companies).
                </li>
            </ul>

            <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs sm:text-sm text-slate-700 dark:text-slate-300 my-4 not-prose">
                <strong className="text-blue-900 dark:text-blue-200 block mb-1">
                    Worked Paragraph 20 Penalty Trap Example (2026/27 — Above R1,000,000 Tier):
                </strong>
                Suppose a director&apos;s prior-year SARS Basic Amount is <strong>R850,000</strong>, they declare <strong>R950,000</strong> on their 2nd IRP6, and final assessed 2026/27 taxable income reaches <strong>R1,350,000</strong>. Because actual income exceeds R1,000,000, the Basic Amount offers zero protection — SARS tests against <strong>80% &times; R1,350,000 = R1,080,000</strong> and levies a <strong>20% penalty (code 9990)</strong> on the unpaid tax gap between R950,000 and R1,080,000.
            </div>

            {/* H2 #3: Worked 2026/27 IRP6 Examples Table */}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
                Reconciled 2026/27 South Africa Provisional Tax Examples (Individual, Hybrid &amp; SBC)
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                The worked scenarios below demonstrate exact 2026/27 SARS arithmetic verified by our deterministic engine (<code>ZA-SARS-IRP6-2026-27</code>) across common South African provisional taxpayer profiles:
            </p>
            <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
                <table className="w-full min-w-[700px] text-left text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
                        <tr>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Taxpayer Profile (2026/27)
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Taxable Income
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Annual Normal Tax
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                1st IRP6 (31 Aug)
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                2nd IRP6 (26 Feb)
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-right">
                                Eff. / Marg.
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                                Solo Consultant <span className="text-slate-400 font-normal">(Under 65, 2 Med)</span>
                            </td>
                            <td className="p-3">R450,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R73,893.00</td>
                            <td className="p-3 text-blue-600 dark:text-blue-400 font-semibold">R36,946.50</td>
                            <td className="p-3 font-semibold">R36,946.50</td>
                            <td className="p-3 text-right">16.4% / 31%</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                                Salary + Side Hustle <span className="text-slate-400 font-normal">(R136k PAYE)</span>
                            </td>
                            <td className="p-3">R780,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R200,233.00</td>
                            <td className="p-3 text-blue-600 dark:text-blue-400 font-semibold">R32,116.50</td>
                            <td className="p-3 font-semibold">R32,116.50</td>
                            <td className="p-3 text-right">25.7% / 39%</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                                Qualifying SBC <span className="text-slate-400 font-normal">(Sec 12E Pty Ltd)</span>
                            </td>
                            <td className="p-3">R550,000</td>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R57,470.00</td>
                            <td className="p-3 text-blue-600 dark:text-blue-400 font-semibold">R28,735.00</td>
                            <td className="p-3 font-semibold">R28,735.00</td>
                            <td className="p-3 text-right">10.4% / 21%</td>
                        </tr>
                        <tr>
                            <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                                Standard Company <span className="text-slate-400 font-normal">(27% Flat CIT)</span>
                            </td>
                            <td className="p-3">R550,000</td>
                            <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">R148,500.00</td>
                            <td className="p-3 text-blue-600 dark:text-blue-400 font-semibold">R74,250.00</td>
                            <td className="p-3 font-semibold">R74,250.00</td>
                            <td className="p-3 text-right">27.0% / 27%</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* H2 #4: Engineering & Statutory Architecture */}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
                Engineering Architecture &amp; Statutory Calculation Pipeline
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
                All statutory math runs inside a pure, zero-dependency TypeScript engine (<code>lib/saProvisionalTaxEngine.ts</code>) directly in your browser RAM with zero server calls. The engine executes five audited stages in sequence:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
                <li>
                    <strong>Income Exemptions &amp; CGT Inclusion:</strong> Automatically applies the{' '}
                    <a
                        href="https://www.sars.gov.za/tax-rates/income-tax/interest-and-dividends/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                        Section 10(1)(i) local interest exemption
                    </a>{' '}
                    (R23,800 under 65 / R34,500 age 65+ for individuals; R0 for companies) and Capital Gains Tax inclusion (40% after the R50,000 annual exclusion for individuals in 2026/27; 80% for companies).
                </li>
                <li>
                    <strong>Section 11F Non-CGT Base Isolation:</strong> Per Section 11F(2)(b) of the Income Tax Act, taxable capital gains are excluded from the 27.5% retirement annuity base before applying the{' '}
                    <strong>R430,000</strong> (2026/27) or <strong>R350,000</strong> (2025/26) ceiling and tracking excess carry-forward.
                </li>
                <li>
                    <strong>Section 6A MTC + Section 6B AMTC:</strong> Deducts monthly{' '}
                    <a
                        href="https://www.sars.gov.za/tax-rates/medical-tax-credit-rates/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                        Section 6A medical tax credits
                    </a>{' '}
                    (R376 / R376 / R254) and evaluates Section 6B Additional Medical Expenses Tax Credits (25% above 4&times; MTC + 7.5% taxable income floor for under 65, or 33.3% above 3&times; MTC with no floor for 65+ or SARS ITR-DD disability).
                </li>
                <li>
                    <strong>Deterministic Precision &amp; Formula-Safe CSV:</strong> Every progressive bracket threshold is mathematically continuous across both tax years, intermediate Rand values use epsilon-guarded cent rounding, and exported RFC-4180 CSV cells neutralize leading formula characters (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>).
                </li>
            </ul>

            {/* H2 #5: Competitor Comparison */}
            <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
                South Africa Provisional Tax Calculator Comparison: KivaroTools vs. TaxTim, Accounter &amp; Govchain
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
                An objective comparison of how KivaroTools compares against leading South African IRP6 calculators across 2026/27 rules, entity modes, medical credits, and penalty auditing:
            </p>
            <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
                <table className="w-full min-w-[740px] text-left text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
                        <tr>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Capability / Feature
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">
                                KivaroTools (Unified)
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                TaxTim ZA
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Accounter.co.za
                            </th>
                            <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                                Govchain ZA
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
                        <tr>
                            <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                                2026/27 &amp; 2025/26 SARS Tax Years
                            </th>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                                Yes (Instant switcher + full bracket audit)
                            </td>
                            <td className="p-3">Yes (Year dropdown)</td>
                            <td className="p-3">Yes (2024–2027)</td>
                            <td className="p-3">Yes (2025/26 &amp; 2026/27)</td>
                        </tr>
                        <tr>
                            <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                                Individual + SBC (Sec 12E) + 27% Company
                            </th>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                                All 3 + side-by-side savings tab
                            </td>
                            <td className="p-3">Individual only (SBC on separate URL)</td>
                            <td className="p-3">Individual only</td>
                            <td className="p-3">All 3 (single-period output)</td>
                        </tr>
                        <tr>
                            <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                                Sec 11F RA, Sec 6A/6B Medical, Interest &amp; CGT
                            </th>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                                All built-in (R430k RA, 6A+6B, R23.8k, R50k CGT)
                            </td>
                            <td className="p-3">Pre-calculated taxable income only</td>
                            <td className="p-3">Sec 6A &amp; PAYE credits only</td>
                            <td className="p-3">Pre-calculated taxable income only</td>
                        </tr>
                        <tr>
                            <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                                Paragraph 20 (9990), Para 20(2B) &amp; Sec 89quat (9988)
                            </th>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                                Interactive two-tier penalty &amp; interest simulator
                            </td>
                            <td className="p-3">Text warning only</td>
                            <td className="p-3">Basic Amount field only</td>
                            <td className="p-3">Not modeled</td>
                        </tr>
                        <tr>
                            <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                                Export &amp; Lead-Gen Experience
                            </th>
                            <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                                Instant CSV &amp; Print, zero signup/upsells
                            </td>
                            <td className="p-3">Paid filing upsells; no CSV</td>
                            <td className="p-3">Accounting SaaS CTA; no CSV</td>
                            <td className="p-3">Paid IRP6 filing CTA; no CSV</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Statutory Provenance & Known Exclusions Box */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-400 my-6 space-y-1.5 not-prose">
                <div>
                    <strong className="text-slate-800 dark:text-slate-200">Ruleset Identifiers:</strong>{' '}
                    <span className="font-mono">ZA-SARS-IRP6-2026-27</span> &amp;{' '}
                    <span className="font-mono">ZA-SARS-IRP6-2025-26</span>
                </div>
                <div>
                    <strong className="text-slate-800 dark:text-slate-200">Source Authority:</strong> South African Revenue Service (SARS — Income Tax Act 58 of 1962, Fourth Schedule Paragraphs 19, 20, 20(2B), 21 &amp; 27; National Budget 2026)
                </div>
                <div>
                    <strong className="text-slate-800 dark:text-slate-200">Fiscal Basis:</strong> 2026/27 (1 March 2026 – 28 February 2027) &amp; 2025/26 (1 March 2025 – 28 February 2026)
                </div>
                <div>
                    <strong className="text-slate-800 dark:text-slate-200">Last Verified:</strong> 2026-12-05
                </div>
                <div className="pt-1">
                    <strong className="text-slate-800 dark:text-slate-200">Known Scope Limitations:</strong>
                    <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
                        <li>Excludes Section 18A PBO donation caps, Section 8(1) travel allowance logbook claims, and assessed losses brought forward (subtract any additional allowable deductions from business expenses to model them).</li>
                        <li>Does not model Trusts (45% flat rate), Turnover Tax for micro-businesses, or formal Paragraph 20(2) SARS penalty remission applications.</li>
                        <li>Section 89quat prescribed interest rate is user-configurable to match the exact SARS Table 1 rate active during your assessment period.</li>
                    </ul>
                </div>
            </div>

            {/* H2 #6: Frequently Asked Questions */}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
                South Africa Provisional Tax (IRP6) Frequently Asked Questions
            </h2>
            <div className="space-y-3 mb-6 not-prose">
                {SA_PROVISIONAL_TAX_FAQS.map((faq, index) => (
                    <details
                        key={index}
                        className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
                    >
                        <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
                            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                                {faq.question}
                            </h3>
                            <span className="text-slate-400 group-open:rotate-180 transition-transform shrink-0">
                                &#9662;
                            </span>
                        </summary>
                        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                            {faq.answer}
                        </p>
                    </details>
                ))}
            </div>

            {/* Related Calculators & Verified Internal Links */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                    Complementary South Africa &amp; Financial Planning Tools
                </h3>
                <div className="flex flex-wrap gap-2 text-xs">
                    <Link
                        href="/finance/salary-calculator/south-africa"
                        className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
                    >
                        South Africa 2026/27 PAYE Salary Calculator
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
                    >
                        Contractor vs. Employee Calculator
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
                    >
                        Free ZAR PDF Invoice Generator
                    </Link>
                    <Link
                        href="/finance/compound-interest"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
                    >
                        Compound Interest &amp; RA Growth
                    </Link>
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
                    >
                        SaaS Burn Rate &amp; Runway Calculator
                    </Link>
                    <Link
                        href="/finance/salary-calculator"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
                    >
                        22-Country Salary Hub
                    </Link>
                    <Link
                        href="/contact"
                        className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 hover:underline font-medium"
                    >
                        Report Tax Table Update
                    </Link>
                </div>
            </div>

            {/* YMYL Accuracy & Non-Advice Disclaimer */}
            <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 not-prose">
                <strong>Disclaimer:</strong> This calculator provides provisional tax (IRP6), Paragraph 20 underestimation penalty, and Section 89quat interest estimates based on official SARS 2026/27 and 2025/26 statutory tables. Final SARS ITA34 assessments may differ based on Section 18A donations, travel logbook deductions, assessed losses, fringe benefits, or SARS penalty remission decisions. This tool is for informational planning only and does not constitute formal tax, legal, or accounting advice.
            </div>
        </article>
    );
}
