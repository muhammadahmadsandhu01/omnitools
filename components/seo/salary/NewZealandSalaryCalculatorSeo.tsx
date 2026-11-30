import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const NEW_ZEALAND_SALARY_FAQS: FaqItem[] = [
  {
    question: "Did New Zealand's default KiwiSaver rate change to 3.5% on 1 April 2026?",
    answer:
      'Yes. Effective 1 April 2026, both the statutory default employee KiwiSaver deduction and the compulsory minimum employer contribution rose from 3% to 3.5% (with a further legislated increase to 4% scheduled for 1 April 2028). Employees who wish to stay at 3% can apply to Inland Revenue for a temporary rate reduction lasting 3 to 12 months, during which employers may match the reduced 3% rate.',
  },
  {
    question: "What are the 2026/27 New Zealand IRD PAYE tax brackets and ACC Earners' Levy rate & cap?",
    answer:
      "For the 2026–27 tax year (1 April 2026 to 31 March 2027), IRD PAYE brackets under Tax Code M are 10.5% ($0–$15,600), 17.5% ($15,601–$53,500), 30.0% ($53,501–$78,100), 33.0% ($78,101–$180,000), and 39.0% (over $180,000). The 2026–27 ACC Earners' Levy is 1.75% (GST inclusive) capped at NZ$156,641 maximum liable earnings (NZ$2,741.22 maximum annual levy), scheduled to rise to 1.83% on 1 April 2027.",
  },
  {
    question: 'Does New Zealand have a tax-free threshold?',
    answer:
      'No. Unlike Australia, New Zealand taxes income from the very first dollar earned. Under main Tax Code M, every dollar from NZ$1 to NZ$15,600 is taxed at the lowest 10.5% PAYE bracket.',
  },
  {
    question: 'How do I calculate gross annual salary from a target net take-home pay in New Zealand?',
    answer:
      "Use the built-in Reverse Net-to-Gross Solver inside the calculator's analysis panel. Enter your desired monthly, fortnightly, or annual take-home target in NZD and the solver iteratively works backward through IRD's five PAYE brackets, the 1.75% ACC Earners' Levy cap (NZ$156,641), and your selected KiwiSaver rate—for example, a NZ$5,000/month net target at 3.5% KiwiSaver requires NZ$80,773.28/year gross (NZ$6,731.11/month), or NZ$80,124.50/year (NZ$6,677.04/month) under a 3% temporary rate reduction.",
  },
  {
    question: 'How do I convert fortnightly NZ pay into monthly or weekly pay accurately?',
    answer:
      'Always annualize first: multiply your fortnightly figure by 26 pay periods, then divide by 12 for monthly pay or by 52 for weekly pay. Never simply double a fortnightly paycheck to estimate monthly income, because most calendar months have 30 or 31 days rather than 28.',
  },
  {
    question: 'What is ESCT, and how is total employer cost calculated in New Zealand?',
    answer:
      "Base employer payroll cost adds the compulsory employer KiwiSaver match (3.5% default from 1 April 2026) on top of contractual gross salary. Employer Superannuation Contribution Tax (ESCT) is deducted from the employer's KiwiSaver contribution before it enters your KiwiSaver account—it does not reduce your cash take-home pay. Industry-rated Employer ACC Work Levies are separate and not included in the base employer cost figure.",
  },
  {
    question: 'Does KiwiSaver reduce my PAYE income tax?',
    answer:
      'No. Employee KiwiSaver contributions are calculated as a percentage of gross before-tax pay and deducted from your pay alongside PAYE and the ACC Earners’ Levy—they do not lower your taxable income for PAYE.',
  },
  {
    question: 'Can I export my NZ PAYE and ACC calculation into Excel or CSV?',
    answer:
      'Yes. Click Export CSV Payslip in the Annual Payroll Waterfall Ledger to download new-zealand-payslip-2026-2027.csv containing per-period and annualized gross salary, PAYE tax, 1.75% ACC levy, KiwiSaver employee and employer amounts, net take-home pay, base employer cost, and Ruleset ID NZ-IRD-2026.2.',
  },
  {
    question: 'Why might my actual NZ payslip differ slightly from this calculator?',
    answer:
      'This calculator models main-job Tax Code M PAYE, the 1.75% ACC Earners’ Levy, and KiwiSaver (0%–10%). It does not include Student Loan repayments (12% above NZ$24,128 for 2026–27), the Independent Earner Tax Credit (IETC, up to NZ$520/year for eligible NZ$24,000–$70,000 earners), secondary tax codes (SB, S, SH, ST, SA), ESCT, Working for Families Tax Credits, or employer ACC Work Levies.',
  },
];

export default function NewZealandSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: NEW_ZEALAND_SALARY_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
      {/* FAQ Schema (1:1 match with visible accordion below) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Intro Overview */}
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>New Zealand salary calculator</strong> estimates 2026–27 take-home pay in NZD under Inland Revenue (IRD) Tax Code M. Whether you need a <strong>PAYE calculator NZ 2026 2027</strong> for a new job offer, an <strong>NZ fortnightly take home pay calculator</strong> across 26 pay periods, a <strong>reverse PAYE calculator NZ</strong> to hit a target net income, or an <strong>employer cost calculator NZ</strong> with the 1 April 2026 3.5% KiwiSaver rate, every figure updates instantly in your browser and exports cleanly to CSV.
      </p>

      {/* H2 #1: 2026/27 IRD PAYE Tax Brackets & 1.75% ACC Earners' Levy Cap */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026/27 IRD PAYE Tax Brackets &amp; 1.75% ACC Earners&apos; Levy Cap
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        New Zealand uses a five-tier progressive personal income tax scale with no tax-free threshold, meaning every dollar of taxable salary is taxed from NZ$1 under{' '}
        <a
          href="https://www.ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-rates-for-individuals"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Inland Revenue&apos;s individual tax rates
        </a>
        . Alongside PAYE, employees pay the{' '}
        <a
          href="https://www.ird.govt.nz/income-tax/income-tax-for-individuals/acc-clients-and-carers/acc-earners-levy-rates"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ACC Earners&apos; Levy
        </a>{' '}
        at <strong>1.75% (GST inclusive)</strong> on liable earnings up to <strong>NZ$156,641</strong> for the 1 April 2026 – 31 March 2027 tax year (a maximum levy of <strong>NZ$2,741.22</strong>). Unlike IRD&apos;s form, which bundles ACC inside PAYE, this <strong>ACC earners levy 1.75% calculator NZ</strong> and <strong>ACC earners levy calculator NZ 2026</strong> itemizes your ACC deduction separately so you can see exactly when the cap kicks in.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Taxable Income (NZD)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">IRD PAYE Rate</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">2026–27 ACC Levy</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Combined Marginal Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$0 – $15,600</td>
              <td className="p-3">10.5%</td>
              <td className="p-3">1.75%</td>
              <td className="p-3 font-semibold">12.25%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$15,601 – $53,500</td>
              <td className="p-3">17.5%</td>
              <td className="p-3">1.75%</td>
              <td className="p-3 font-semibold">19.25%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$53,501 – $78,100</td>
              <td className="p-3">30.0%</td>
              <td className="p-3">1.75%</td>
              <td className="p-3 font-semibold">31.75%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$78,101 – $156,641</td>
              <td className="p-3">33.0%</td>
              <td className="p-3">1.75%</td>
              <td className="p-3 font-semibold">34.75%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$156,642 – $180,000</td>
              <td className="p-3">33.0%</td>
              <td className="p-3">0% (Capped at $2,741.22)</td>
              <td className="p-3 font-semibold">33.00%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Over $180,000</td>
              <td className="p-3">39.0%</td>
              <td className="p-3">0% (Capped at $2,741.22)</td>
              <td className="p-3 font-semibold">39.00%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        Statutory calendar note: The ACC Earners&apos; Levy is scheduled to increase from 1.75% to 1.83% on 1 April 2027 for the 2027–28 tax year.
      </p>

      {/* H2 #2: 1 April 2026 KiwiSaver 3.5% Default Rate */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        1 April 2026 KiwiSaver 3.5% Default Rate (Take-Home &amp; Employer Impact)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Under{' '}
        <a
          href="https://www.ird.govt.nz/kiwisaver-changes"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Inland Revenue&apos;s 1 April 2026 KiwiSaver changes
        </a>
        , both the default employee contribution and the compulsory minimum employer match increased from 3.0% to <strong>3.5%</strong> (with a further legislated rise to 4.0% on 1 April 2028). Using this <strong>KiwiSaver 3.5% take home pay calculator</strong> and <strong>NZ salary calculator 3.5% KiwiSaver</strong> mode, you can also test 4%, 6%, 8%, 10%, 0% (savings suspension/opt-out), or the <strong>3% IRD temporary rate reduction</strong> (available for 3 to 12 months via IRD).
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross (NZD)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">3.0% Temp. Reduction</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">3.5% Default (2026–27)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Take-Home Diff.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$60,000</td>
              <td className="p-3">$1,800.00 / yr</td>
              <td className="p-3 font-semibold">$2,100.00 / yr</td>
              <td className="p-3">−$300.00 / yr (−$11.54 / fn)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$90,000</td>
              <td className="p-3">$2,700.00 / yr</td>
              <td className="p-3 font-semibold">$3,150.00 / yr</td>
              <td className="p-3">−$450.00 / yr (−$17.31 / fn)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$130,000</td>
              <td className="p-3">$3,900.00 / yr</td>
              <td className="p-3 font-semibold">$4,550.00 / yr</td>
              <td className="p-3">−$650.00 / yr (−$25.00 / fn)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$200,000</td>
              <td className="p-3">$6,000.00 / yr</td>
              <td className="p-3 font-semibold">$7,000.00 / yr</td>
              <td className="p-3">−$1,000.00 / yr (−$38.46 / fn)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #3: Reverse PAYE & Net-to-Gross Target Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse PAYE &amp; Net-to-Gross Target Salary Solver (Fortnightly, Monthly &amp; Annual)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a contract or relocating to Auckland or Wellington often starts with a take-home budget rather than a gross salary. While IRD&apos;s official calculator restricts net-to-gross mode to monthly employer pay, KivaroTools includes an inline <strong>net to gross salary calculator NZ</strong> (also searchable as an <strong>NZ net to gross salary calculator</strong> or <strong>reverse PAYE calculator NZ</strong>) right below your ledger. Enter a desired monthly, fortnightly, or annual net figure and apply the solved gross salary back into the main calculator in one click—across all 6 supported pay frequencies (Annual, Monthly, Fortnightly, Weekly, Daily, and Hourly).
      </p>

      {/* H2 #4: Employer Cost of Employment in New Zealand */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Employer Cost of Employment in New Zealand (3.5% KiwiSaver, ESCT &amp; ACC Notes)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        For founders, hiring managers, and HR teams needing an ungated <strong>employer cost of employee calculator NZ</strong>, the Annual Payroll Waterfall Ledger calculates your base employer payroll cost alongside employee take-home pay: contractual gross salary plus the compulsory <strong>3.5% employer KiwiSaver match</strong> (or 3.0% if the employee holds an active IRD temporary rate reduction). You can download the full breakdown via the <strong>NZ salary calculator CSV export</strong> button for budgeting in Excel or Google Sheets.
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        <strong>Employer Cost Scope Note:</strong> Base employer cost excludes Employer Superannuation Contribution Tax (ESCT, which is withheld from the employer&apos;s KiwiSaver contribution before it enters the employee&apos;s fund rather than deducted from cash pay) and industry-rated ACC Work Levies, which vary by business classification unit (BIC code).
      </p>

      {/* H2 #5: Worked 2026/27 NZ Payslip Examples & Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Worked 2026/27 NZ Payslip Examples ($60k–$200k) &amp; Competitor Comparison
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every row below is verified against the 2026–27 <strong>NZ PAYE calculator 2026</strong> engine (Ruleset <code>NZ-IRD-2026.2</code>) assuming Tax Code M, 1.75% ACC Earners&apos; Levy (capped at NZ$156,641), and the 1 April 2026 <strong>3.5%</strong> employee and employer KiwiSaver default, excluding Student Loan repayments, IETC, ESCT, and ACC Work Levies:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">IRD PAYE</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">ACC (1.75%)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">KiwiSaver (3.5%)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Net Pay</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Fortnightly / Monthly Net</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Base Employer Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$60,000</td>
              <td className="p-3">$10,220.50</td>
              <td className="p-3">$1,050.00</td>
              <td className="p-3">$2,100.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$46,629.50</td>
              <td className="p-3">$1,793.44 / fn · $3,885.79 / mo</td>
              <td className="p-3">$62,100.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$90,000</td>
              <td className="p-3">$19,577.50</td>
              <td className="p-3">$1,575.00</td>
              <td className="p-3">$3,150.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$65,697.50</td>
              <td className="p-3">$2,526.83 / fn · $5,474.79 / mo</td>
              <td className="p-3">$93,150.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$130,000</td>
              <td className="p-3">$32,777.50</td>
              <td className="p-3">$2,275.00</td>
              <td className="p-3">$4,550.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$90,397.50</td>
              <td className="p-3">$3,476.83 / fn · $7,533.13 / mo</td>
              <td className="p-3">$134,550.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">NZ$200,000</td>
              <td className="p-3">$57,077.50</td>
              <td className="p-3">$2,741.22 (capped)</td>
              <td className="p-3">$7,000.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$133,181.28</td>
              <td className="p-3">$5,122.36 / fn · $11,098.44 / mo</td>
              <td className="p-3">$207,000.00</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Honest Competitor Comparison Table */}
      <h3 id="competitor-comparison" className="text-lg font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        How KivaroTools Compares Against Leading New Zealand PAYE Calculators
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every <strong>PAYE calculator NZ</strong> tool makes different trade-offs. Here is an honest feature comparison so you can choose the right calculator for your exact payroll scenario:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools NZ</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">PAYE.net.nz</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">PayCalculator.co.nz</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">IRD PAYE Calculator</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026–27 IRD Brackets &amp; 1.75% ACC Cap</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes — itemized 5-tier PAYE + separate ACC line</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (plus 2027–28 1.83% preview)</td>
              <td className="p-3">Yes (bundles ACC inside PAYE)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">3.5% KiwiSaver Default (1 Apr 2026)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (3.5% default + 3% temp. reduction)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Inline (Annual, Fortnightly &amp; Monthly)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (separate Reverse Pay page)</td>
              <td className="p-3">Monthly employer mode only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Base Employer Cost + CSV Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Unified single page + 1-click CSV</td>
              <td className="p-3">Employer KS % only; no CSV</td>
              <td className="p-3">CSV included; separate Employer page</td>
              <td className="p-3">No CSV export</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Student Loan (12%), IETC &amp; Secondary Tax</th>
              <td className="p-3">Not modeled (Tax Code M baseline)</td>
              <td className="p-3">Yes (SL, IETC, Secondary Tax)</td>
              <td className="p-3">Yes (SL &amp; IETC)</td>
              <td className="p-3">Yes (all official IRD tax codes)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance Box */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 my-6 space-y-1.5 not-prose">
        <div><strong>Ruleset Identifier:</strong> NZ-IRD-2026.2</div>
        <div><strong>Source Authority:</strong> Inland Revenue (Te Tari Taake) &amp; Accident Compensation Corporation (ACC)</div>
        <div><strong>Active Tax Year:</strong> 2026–2027 (1 April 2026 – 31 March 2027)</div>
        <div><strong>Pay Periods Supported:</strong> 6 (Annual, Monthly, Fortnightly, Weekly, Daily, Hourly)</div>
        <div><strong>Last Verified:</strong> 2026-11-30</div>
      </div>

      {/* H2 #6: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        New Zealand PAYE, ACC &amp; KiwiSaver Frequently Asked Questions
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {NEW_ZEALAND_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h3>
              <span className="text-slate-400 group-open:rotate-180 transition-transform" aria-hidden="true">
                &#9662;
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      {/* Verified Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Salary &amp; Financial Calculators
        </h4>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Australia Salary Calculator (ATO)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC PAYE)
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator (CRA)
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (BMF)
          </Link>
          <Link
            href="/finance/salary-calculator/switzerland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Switzerland Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/south-africa"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            South Africa Salary Calculator (SARS)
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mortgage Payment Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Compound Interest &amp; Retirement
          </Link>
        </div>
      </div>

      {/* YMYL Accuracy Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 not-prose">
        <strong>YMYL Planning Disclaimer:</strong> This calculator is an independent planning tool and is not affiliated with Inland Revenue (IRD) or ACC. Actual take-home pay may differ based on Student Loan deductions (12% above NZ$24,128), IETC eligibility, secondary tax codes, ESCT, Working for Families, or customized tax rates. It does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}