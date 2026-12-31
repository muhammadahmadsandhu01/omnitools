import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const AUSTRALIA_SALARY_FAQS: FaqItem[] = [
  {
    question:
      'What are the FY 2026–27 Australian resident tax rates — and how much does the 15% tax cut save?',
    answer:
      'From 1 July 2026 (FY 2026–27), the A$18,201–A$45,000 resident tax bracket dropped from 16% to 15%, saving A$268/year (A$10.31/fortnight) for everyone earning A$45,000 or more. The full FY 2026–27 brackets are 0% ($0–$18,200), 15% ($18,201–$45,000), 30% ($45,001–$135,000), 37% ($135,001–$190,000), and 45% (over $190,000), plus the 2.0% Medicare Levy. A further legislated cut reduces the second bracket to 14% on 1 July 2027.',
  },
  {
    question: 'What is the tax-free threshold for FY 2026–27 in Australia?',
    answer:
      'The tax-free threshold is A$18,200 for full-year Australian tax residents. Foreign residents and Working Holiday Makers (subclass 417 and 462 visas) do not receive the A$18,200 tax-free threshold and are taxed under separate ATO schedules.',
  },
  {
    question: 'How much tax and take-home pay do you get on A$100,000 in Australia in 2026–27?',
    answer:
      'For a full-year Australian tax resident claiming the tax-free threshold with no HECS/HELP debt or Medicare Levy Surcharge: A$100,000 base salary incurs A$20,520.00 in ATO income tax (20.52% effective tax rate) and A$2,000.00 in 2% Medicare Levy, leaving A$77,480.00 net take-home pay (A$6,456.67/month or A$2,980.00/fortnight), plus A$12,000.00 in mandatory 12% employer super.',
  },
  {
    question: 'How much does the Low Income Tax Offset (LITO) save on a A$50,000 or A$60,000 salary?',
    answer:
      'The non-refundable Low Income Tax Offset provides up to A$700 for taxable incomes of A$37,500 or less. It phases out by 5 cents per dollar between A$37,501 and A$45,000 (down to A$325), then by 1.5 cents per dollar between A$45,001 and A$66,667—giving A$250 at A$50,000, A$100 at A$60,000 (total tax A$8,420 and net A$50,380), and A$0 at A$66,667 or above.',
  },
  {
    question:
      'What are the FY 2026–27 Superannuation Guarantee rate, concessional cap, and Payday Super MCB?',
    answer:
      'The statutory Superannuation Guarantee (SG) rate is 12.0% of Qualifying Earnings (OTE). Under ATO Payday Super rules effective 1 July 2026, the general concessional contributions cap increased from A$30,000 to A$32,500, and the annual Maximum Superannuation Contribution Base (MCB) is A$270,830—capping mandatory employer SG at A$32,499.60/year and replacing the old A$62,500 quarterly base.',
  },
  {
    question:
      'Does salary sacrifice reduce my employer’s 12% super — and does it cut both tax and Medicare Levy?',
    answer:
      'No—under ATO Qualifying Earnings rules, salary sacrifice does not reduce your Ordinary Time Earnings (OTE), so your employer must still pay 12% SG on your pre-sacrifice salary. Pre-tax salary sacrifice lowers both your ATO PAYG income tax and your 2.0% Medicare Levy, while concessional super contributions are generally taxed at 15% inside your super fund (up to the A$32,500 annual cap).',
  },
  {
    question:
      'What is the difference between “plus super” and “including super” salary packages in Australia?',
    answer:
      '“A$100,000 plus super” means A$100,000 base salary plus A$12,000 employer super (A$112,000 total package). “A$100,000 including super” means the 12% SG is carved out of the total package, resulting in A$89,285.71 base salary plus A$10,714.29 super. Use the Plus 12% Super / Incl. 12% Super toggle in the calculator to switch instantly.',
  },
  {
    question:
      'How do I calculate gross pay from a target net pay in Australia (e.g., A$6,000/month net)?',
    answer:
      'Because ATO income tax brackets, LITO, and Medicare Levy are progressive, use the built-in Reverse Net-to-Gross Target Solver inside the results panel. In FY 2026–27, a target take-home pay of A$6,000/month (A$72,000/year) requires A$7,661.76/month (A$91,941.18/year) in contractual base gross salary (plus A$11,032.94 in 12% employer super).',
  },
  {
    question: 'How much does a A$100,000 employee cost an employer in Australia in 2026–27?',
    answer:
      'On a A$100,000 base salary, mandatory 12% employer Superannuation Guarantee adds A$12,000, bringing Base Employer Cost (Salary + 12% SG) to A$112,000/year. Note that total business on-costs can also include state payroll tax (4.0%–6.85% above state wage thresholds), workers’ compensation insurance, and leave loading, which are excluded from this calculator.',
  },
  {
    question: 'How is fortnightly take-home pay calculated in Australia?',
    answer:
      'Standard annualized salary calculators divide annual net take-home pay by 26 fortnights (for example, A$77,480 ÷ 26 = A$2,980.00/fortnight on a A$100,000 salary). Some Australian payroll systems divide by 26.07 or 26.09 in exact 365-day years, which can create minor per-payslip rounding differences.',
  },
  {
    question:
      'Why might my actual Australian payslip differ if I have HECS/HELP or salary sacrifice?',
    answer:
      'Employers withhold PAYG using ATO weekly/fortnightly/monthly rounding tables rather than exact annual division. In addition, reportable employer super contributions and fringe benefits add back to Repayment Income for HECS/HELP student loans and Medicare Levy Surcharge testing, which are reconciled when you lodge your ATO tax return.',
  },
  {
    question: 'Who pays the Medicare Levy Surcharge (MLS) in FY 2026–27?',
    answer:
      'In FY 2026–27, singles earning over A$105,000 or families earning over A$210,000 (plus A$1,500 per dependent child after the first) without an appropriate private patient hospital insurance policy pay a 1.0% to 1.5% Medicare Levy Surcharge. MLS is transparently excluded from this base calculator.',
  },
  {
    question: 'How does HECS/HELP student loan repayment work in FY 2026–27?',
    answer:
      'In FY 2026–27, compulsory HECS/HELP study and training support loan repayments apply on a marginal basis above the indexed repayment threshold (A$69,528). HECS/HELP repayments are excluded from this calculator; use the official ATO Study and Training Support Loans calculator if you carry a student debt balance.',
  },
];

export default function AustraliaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: AUSTRALIA_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate FY 2026–27 Australia Take-Home Pay, Reverse Net-to-Gross & 12% Super',
    description:
      'Step-by-step guide to calculating Australian net salary, ATO FY 2026–27 15% tax brackets, LITO, 2% Medicare Levy, 12% Payday Super, salary sacrifice savings, and CSV payslip exports.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary, Super Basis & Pay Frequency',
        text: 'Enter your AUD salary, select Plus 12% Super or Incl. 12% Super (Total Package), and choose Annual, Monthly, Fortnightly, Weekly, Daily, or Hourly frequency.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Add Optional Salary Sacrifice Superannuation',
        text: 'Open the Pre-Tax Deductions drawer to model salary sacrifice super contributions while keeping 12% Employer SG anchored to pre-sacrifice OTE under the A$32,500 concessional cap.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Inspect ATO Bracket Audit, Medicare Levy & Employer Cost',
        text: 'Review your net take-home pay across 9 output periods, FY 2026–27 progressive bracket audit, LITO relief, and base employer cost (capped at the A$270,830 MCB).',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Run Reverse Net-to-Gross Solver or Export CSV Payslip',
        text: 'Use the Reverse Net-to-Gross target solver to find the exact gross salary for any target take-home pay, or download australia-payslip-2026-2027.csv directly in your browser.',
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

      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Australia Salary Calculator 2026–27: ATO 15% Tax Brackets, Reverse Net-to-Gross &amp; 12% Payday Super
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Calculate your exact <strong>FY 2026–27 Australian gross-to-net take-home pay</strong> in AUD—or work backward with our inline{' '}
        <strong>reverse tax calculator Australia (net to gross)</strong>. Built for Australian residents, skilled migrants, and HR teams, this free no-signup <strong>pay calculator Australia</strong> applies official{' '}
        <a
          href="https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ATO FY 2026–27 resident income tax rates
        </a>{' '}
        (including the 1 July 2026 cut to the 15% bracket), the{' '}
        <a
          href="https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/low-income-tax-offset"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Low Income Tax Offset (LITO)
        </a>
        , the 2.0% Medicare Levy with low-income shade-in, and{' '}
        <a
          href="https://www.ato.gov.au/businesses-and-organisations/super-for-employers/about-payday-super"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          12.0% Payday Super
        </a>{' '}
        with OTE protection and the A$270,830 annual Maximum Contribution Base.
      </p>

      {/* Section 1: FY 2026–27 ATO Tax Brackets, 15% Cut & Medicare Levy */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        FY 2026–27 ATO Tax Brackets, 15% Tax Cut (−A$268/yr) &amp; 2% Medicare Levy
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Under the{' '}
        <a
          href="https://www.ato.gov.au/about-ato/new-legislation/in-detail/individuals/personal-income-tax-new-tax-cuts-for-every-australian-taxpayer"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ATO Personal Income Tax Cuts
        </a>
        , the second marginal tax rate (A$18,201 – A$45,000) dropped from 16% in FY 2025–26 to <strong>15% from 1 July 2026</strong>—delivering an automatic <strong>A$268/year</strong> (A$10.31/fortnight) tax reduction for anyone earning A$45,000 or above. A further legislated cut reduces this bracket to <strong>14% on 1 July 2027</strong>.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[580px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Taxable Income (FY 2026–27)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Marginal Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">ATO Tax Formula</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$0 – A$18,200</td>
              <td className="p-3 font-semibold">0%</td>
              <td className="p-3">Nil (Tax-free threshold for Australian residents)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$18,201 – A$45,000</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">15%</td>
              <td className="p-3">15c for each A$1 over A$18,200 (cut from 16% on 1 Jul 2026)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$45,001 – A$135,000</td>
              <td className="p-3 font-semibold">30%</td>
              <td className="p-3">A$4,020 plus 30c for each A$1 over A$45,000</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$135,001 – A$190,000</td>
              <td className="p-3 font-semibold">37%</td>
              <td className="p-3">A$31,020 plus 37c for each A$1 over A$135,000</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$190,001 and over</td>
              <td className="p-3 font-semibold">45%</td>
              <td className="p-3">A$51,370 plus 45c for each A$1 over A$190,000</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Low Income Tax Offset (LITO):</strong> Non-refundable offset up to <strong>A$700</strong> for taxable incomes up to A$37,500, phasing out at 5c per dollar to A$325 at A$45,000, and then at 1.5c per dollar until reaching A$0 at A$66,667 (giving A$100 relief at A$60,000).
        </li>
        <li>
          <strong>Medicare Levy (2.0%):</strong> Standard 2.0% levy on taxable income for Australian residents. Single low-income earners are exempt up to <strong>A$28,011</strong> and pay a reduced 10c/$1 shade-in between A$28,012 and <strong>A$35,013</strong>.
        </li>
      </ul>

      {/* Section 2: Reverse Net-to-Gross Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver (Target Take-Home to Gross Pay)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a job offer or relocation package and want to know the exact gross salary needed for a target take-home paycheck? Open the <strong>Reverse Net-to-Gross Target Solver</strong> in the results panel to work backward across FY 2026–27 ATO brackets, LITO, and the 2% Medicare Levy with 1-click Apply:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Take-Home Pay</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Annual Gross (Base)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Period Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">+ 12% Employer Super</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$1,000 / week net (A$52,000/yr)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">A$62,436.09</td>
              <td className="p-3">A$1,200.69 / week</td>
              <td className="p-3">+A$7,492.33</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$1,500 / week net (A$78,000/yr)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">A$100,764.71</td>
              <td className="p-3">A$1,937.78 / week</td>
              <td className="p-3">+A$12,091.76</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$3,000 / fortnight net (A$78,000/yr)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">A$100,764.71</td>
              <td className="p-3">A$3,875.57 / fortnight</td>
              <td className="p-3">+A$12,091.76</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$6,000 / month net (A$72,000/yr)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">A$91,941.18</td>
              <td className="p-3">A$7,661.76 / month</td>
              <td className="p-3">+A$11,032.94</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 3: Salary Sacrifice Super & Plus-Super vs. Including-Super Packages */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Salary Sacrifice to Super (A$32,500 Cap) &amp; Plus-Super vs. Package Math
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        From 1 July 2026, the general{' '}
        <a
          href="https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/contributions-caps"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ATO concessional super contributions cap
        </a>{' '}
        increased from A$30,000 to <strong>A$32,500/year</strong>. Under{' '}
        <a
          href="https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/what-payments-are-qualifying-earnings"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ATO Payday Super Qualifying Earnings rules
        </a>
        , pre-tax salary sacrifice does <strong>not</strong> reduce your Ordinary Time Earnings (OTE), so your employer&apos;s mandatory 12% SG stays protected at full pre-sacrifice pay. Here is the FY 2026–27 net tax benefit of sacrificing <strong>A$6,000/year</strong> into super (after 15% super fund tax = A$900):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Base Salary (Marginal Rate)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">12% SG (OTE Protected)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">PAYG + Medicare Avoided</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">15% Super Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Annual Tax Saved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$80,000 (32% incl. Medicare)</td>
              <td className="p-3">A$9,600</td>
              <td className="p-3">A$1,920</td>
              <td className="p-3">−A$900</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">+A$1,020 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$125,000 (32% incl. Medicare)</td>
              <td className="p-3">A$15,000</td>
              <td className="p-3">A$1,920</td>
              <td className="p-3">−A$900</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">+A$1,020 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$160,000 (39% incl. Medicare)</td>
              <td className="p-3">A$19,200</td>
              <td className="p-3">A$2,340</td>
              <td className="p-3">−A$900</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">+A$1,440 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$220,000 (47% incl. Medicare)</td>
              <td className="p-3">A$26,400 (A$100 cap left)</td>
              <td className="p-3">A$2,820</td>
              <td className="p-3">−A$900</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">+A$1,920 / yr</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 4: 12% Employer Super Guarantee & $270,830 Payday Super MCB */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        12% Employer Superannuation Guarantee &amp; A$270,830 Payday Super Cap
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Under the{' '}
        <a
          href="https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/what-payments-are-qualifying-earnings/maximum-contributions-base"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          ATO FY 2026–27 Maximum Contribution Base (MCB)
        </a>{' '}
        effective 1 July 2026, the old quarterly A$62,500 cap is replaced by an annual ceiling derived from the concessional cap (A$32,500 × 100 ÷ 12 rounded down to the nearest A$10) = <strong>A$270,830/year</strong>. That caps mandatory 12% Employer SG at <strong>A$32,499.60/year</strong>. For employers budgeting Australian hires, this calculator reports <strong>Base Total Employment Cost (Gross Salary + 12% SG)</strong>—for example, a A$100k salary plus super equals A$100,000 + A$12,000 = A$112,000—while transparently excluding state payroll tax (4.0%–6.85%), workers&apos; compensation insurance, and leave loading.
      </p>

      {/* Section 5: Representative FY 2026–27 Australian Salaries & Fortnightly Breakdown */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Representative FY 2026–27 Australia Salary After Tax Examples (A$60k – A$300k)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every figure below matches our live FY 2026–27 ATO engine for a full-year Australian resident claiming the tax-free threshold (Plus 12% Super, no salary sacrifice, HECS/HELP, or MLS). You can switch across 6 input frequencies—including hourly to annual, daily, weekly, fortnightly (biweekly 26 periods), monthly, and annual and view all 9 output schedules—or download an RFC-4180 CSV payslip breakdown in one click:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Base Gross (AUD)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">ATO Tax (post-LITO)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Medicare (2%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Annual (Fortnightly / Monthly)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">12% Employer Super</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$60,000</td>
              <td className="p-3">A$8,420.00 (incl. A$100 LITO)</td>
              <td className="p-3">A$1,200.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$50,380.00 (A$1,937.69/fn · A$4,198.33/mo)
              </td>
              <td className="p-3">+A$7,200.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$80,000</td>
              <td className="p-3">A$14,520.00</td>
              <td className="p-3">A$1,600.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$63,880.00 (A$2,456.92/fn · A$5,323.33/mo)
              </td>
              <td className="p-3">+A$9,600.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$100,000</td>
              <td className="p-3">A$20,520.00</td>
              <td className="p-3">A$2,000.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$77,480.00 (A$2,980.00/fn · A$6,456.67/mo)
              </td>
              <td className="p-3">+A$12,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$150,000</td>
              <td className="p-3">A$36,570.00</td>
              <td className="p-3">A$3,000.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$110,430.00 (A$4,247.31/fn · A$9,202.50/mo)
              </td>
              <td className="p-3">+A$18,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$220,000</td>
              <td className="p-3">A$64,870.00</td>
              <td className="p-3">A$4,400.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$150,730.00 (A$5,797.31/fn · A$12,560.83/mo)
              </td>
              <td className="p-3">+A$26,400.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">A$300,000</td>
              <td className="p-3">A$100,870.00</td>
              <td className="p-3">A$6,000.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                A$193,130.00 (A$7,428.08/fn · A$16,094.17/mo)
              </td>
              <td className="p-3">+A$32,499.60 (MCB cap)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Competitor Comparison Table (Factually Grounded) */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Australia Salary Calculator Comparison: KivaroTools vs. PayCalculator, WageCalculator &amp; Moneysmart
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        How KivaroTools compares against leading Australian pay calculators across FY 2026–27 ATO features, reverse net-to-gross solving, Payday Super caps, and CSV export:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Feature / Capability
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (Free)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                PayCalculator.com.au
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                WageCalculator.com.au
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                ASIC Moneysmart / ATO
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                FY 2026–27 15% Bracket &amp; LITO
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Full 2026–27 bracket audit + LITO + Medicare shade-in
              </td>
              <td className="p-3">Yes (multi-year + HECS/WHM)</td>
              <td className="p-3">Yes (CPA reviewed + HECS/MLS)</td>
              <td className="p-3">Moneysmart omits LITO &amp; super</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Payday Super (12% SG, OTE &amp; A$270,830 MCB)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Plus/Incl. Super toggle, OTE protection, A$270,830 MCB &amp; A$32.5k cap
              </td>
              <td className="p-3">Super + salary sacrifice supported</td>
              <td className="p-3">OTE-protected super &amp; sacrifice</td>
              <td className="p-3">Omitted on Moneysmart &amp; ATO Gross Pay</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Unified inline solver + 1-click Apply on same screen
              </td>
              <td className="p-3">Yes (reverse mode supported)</td>
              <td className="p-3">Yes (separate reverse page)</td>
              <td className="p-3">ATO Gross Pay only (no LITO/super)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Pay Periods, Employer Cost &amp; CSV Export
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                6 inputs / 9 output periods + Base Employer Cost + dual CSV
              </td>
              <td className="p-3">6 periods · no dedicated Employer CTC or CSV</td>
              <td className="p-3">6 periods · CSV &amp; Print · no Employer CTC</td>
              <td className="p-3">4 periods · no CSV or Employer Cost</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                HECS/HELP, MLS &amp; Visa Schedules
              </th>
              <td className="p-3">Excluded (disclosed clearly)</td>
              <td className="p-3">Supported (HECS, MLS, WHM)</td>
              <td className="p-3">Supported (HECS, MLS, spouse)</td>
              <td className="p-3">Separate ATO calculators</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance & Exclusions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope &amp; Documented Exclusions
      </h2>
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> AU-ATO-2026.2
        </div>
        <div>
          <strong>Source Authority:</strong> Australian Taxation Office (ATO)
        </div>
        <div>
          <strong>Active Financial Year:</strong> FY 2026–2027 (1 July 2026 – 30 June 2027)
        </div>
        <div>
          <strong>Last Verified:</strong> 2026-11-30
        </div>
        <div>
          <strong>Excluded from This Resident Calculator:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>HECS / HELP / VET student loan compulsory repayments (marginal above A$69,528)</li>
            <li>
              <a
                href="https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy-surcharge/medicare-levy-surcharge-income-thresholds-and-rates"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 underline"
              >
                Medicare Levy Surcharge (MLS 1.0%–1.5%)
              </a>{' '}
              for singles over A$105,000 or families over A$210,000 without private hospital cover
            </li>
            <li>Division 293 tax (additional 15% on super for combined income + super over A$250,000) and LISTO</li>
            <li>Foreign resident, Working Holiday Maker (417/462), and second-job no-tax-free-threshold rates</li>
            <li>State payroll tax (4.0%–6.85%), workers&apos; compensation insurance, novated lease FBT, and leave loading</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions (13 Grounded FAQs) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (FY 2026–27 Australia Tax &amp; Super)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {AUSTRALIA_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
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
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Complementary Financial &amp; International Salary Tools
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/new-zealand"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            New Zealand Salary Calculator (IRD)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC PAYE)
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator (IRAS &amp; CPF)
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (BMF)
          </Link>
          <Link
            href="/finance/salary-calculator/south-korea"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            South Korea Salary Calculator (NTS)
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

      {/* ATO-Specific Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
        <strong>Disclaimer:</strong> This calculator estimates FY 2026–27 Australian resident PAYG income tax, LITO, 2.0% Medicare Levy, and 12.0% Employer Superannuation Guarantee for personal planning. Actual ATO assessments and employer payslips may vary due to HECS/HELP repayments, Medicare Levy Surcharge, Division 293, private health rebates, fringe benefits, novated leases, or periodic PAYG rounding tables. It does not constitute formal tax, financial, or legal advice. Spotted an ATO rate change? Email{' '}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="underline font-semibold"
        >
          {CONTACT_EMAIL}
        </a>{' '}
        or visit{' '}
        <Link href="/contact" className="underline font-semibold">
          /contact
        </Link>
        .
      </div>
    </article>
  );
}