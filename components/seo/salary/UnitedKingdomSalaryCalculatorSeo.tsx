import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const UK_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the UK Income Tax and National Insurance rates for 2026/27?',
    answer:
      'For the 2026/27 tax year (6 April 2026 to 5 April 2027) in England, Wales, and Northern Ireland, the Personal Allowance is £12,570 (tax code 1257L), followed by 20% Basic rate (£12,571–£50,270), 40% Higher rate (£50,271–£125,140), and 45% Additional rate (above £125,140). Class 1 Employee National Insurance (Category A) is 8% on earnings between £12,570 and £50,270 and 2% above £50,270. Employer NI is 15% on earnings above £5,000.',
  },
  {
    question: 'How much is take-home pay on a £50,000 salary in the UK in 2026/27?',
    answer:
      'On a £50,000 annual salary in England, Wales, or Northern Ireland (standard tax code 1257L, no student loan or salary sacrifice), you pay £7,486.00 in PAYE Income Tax and £2,994.40 in Employee National Insurance, leaving £39,519.60 per year (£3,293.30 per month). In Scotland under 2026/27 devolved bands, the same £50,000 salary incurs £8,982.05 in Scottish Income Tax and £2,994.40 in NI, leaving £38,023.55 per year (£3,168.63 per month — £1,496.05 less than England).',
  },
  {
    question: 'Why does earning between £100,000 and £125,140 create a 60% marginal tax trap?',
    answer:
      'Once adjusted net income exceeds £100,000, HMRC reduces your £12,570 Personal Allowance by £1 for every £2 earned, tapering it to £0 at £125,140. In England, Wales, and Northern Ireland, every £2 earned in this corridor is taxed at 40% plus 40% on the £1 of lost allowance — creating an effective 60% Income Tax rate (62% including 2% Employee NI; 67.5% Income Tax / 69.5% combined in Scotland). For example, at £115,000 in England, sacrificing £15,000 into a workplace pension restores your full £12,570 allowance, saving £9,300 in employee Income Tax and NI (plus £2,250 in Employer NI) so a £15,000 pension contribution costs just £5,700 in net pay.',
  },
  {
    question: 'How much tax and National Insurance does salary sacrifice save in the UK?',
    answer:
      'Under a qualifying salary sacrifice pension arrangement, your contractual gross pay is reduced before PAYE Income Tax, Employee National Insurance, Student Loan repayments, and 15% Employer NI are calculated. For example, on a £50,000 salary in England, sacrificing £5,000 per year reduces PAYE Income Tax by £1,000 (20%) and Employee NI by £400 (8%) — a total employee saving of £1,400 — while also saving your employer £750 in 15% Employer NI.',
  },
  {
    question: 'How is Employer National Insurance (15%) calculated in 2026/27?',
    answer:
      'For the 2026/27 tax year, employers pay Class 1 Secondary (Employer) National Insurance at 15% on employee earnings above the £5,000 annual Secondary Threshold (£417/month or £96/week) for standard Category A employees. On a £50,000 salary, Employer NI is £6,750.00, bringing baseline Total Employer Payroll Cost (CTC) to £56,750.00. Note that the calculator does not automatically add the 3% statutory auto-enrolment employer pension (on £6,240–£50,270 qualifying earnings) or subtract the £10,500 Employment Allowance available to eligible employers.',
  },
  {
    question: 'How do Scottish Income Tax bands compare to England, Wales, and Northern Ireland in 2026/27?',
    answer:
      'Scotland operates six devolved Income Tax bands above the £12,570 Personal Allowance for 2026/27: Starter 19% (£12,571–£16,537), Basic 20% (£16,538–£29,526), Intermediate 21% (£29,527–£43,662), Higher 42% (£43,663–£75,000), Advanced 45% (£75,001–£125,140), and Top 48% (above £125,140). National Insurance rates are identical UK-wide. Switching between England/Wales/NI and Scotland in the jurisdiction dropdown updates your net pay and bracket audit immediately.',
  },
  {
    question: 'Which UK Student Loan plans and thresholds are supported for 2026/27?',
    answer:
      'This calculator natively supports all five 2026/27 HMRC student loan repayment plans in the main interface: Plan 1 (9% above £26,900/yr), Plan 2 (9% above £29,385/yr), Plan 4 Scotland (9% above £33,795/yr), Plan 5 post-August 2023 (9% above £25,000/yr), and Postgraduate Loan (6% above £21,000/yr, which can be combined with any undergraduate plan).',
  },
  {
    question: 'How do I calculate reverse net-to-gross salary in the UK?',
    answer:
      'Enter any starting salary to open the results panel, then use the built-in Reverse Net-to-Gross Target Salary Solver to enter your desired net monthly or annual take-home pay. The solver runs a 60-iteration bisection search across your active UK jurisdiction, Student Loan plan, and Salary Sacrifice settings. For example, in England (no student loan), £3,000/month net requires £45,111.67/year gross (£3,759.31/month), and £3,500/month net requires £54,211.38/year gross (£4,517.62/month).',
  },
  {
    question: 'Why might my actual UK payslip differ slightly from this calculator?',
    answer:
      'This calculator assumes standard cumulative tax code 1257L, Category A National Insurance, and annualized evaluation across 6 standard pay frequencies (Annual, Monthly, Biweekly, Weekly, Daily, Hourly). Your actual payslip can differ if you are on an emergency or non-standard tax code (such as BR, D0, or K-code), receive Benefit-in-Kind perks (company car or private medical insurance), claim Marriage Allowance or Blind Person’s Allowance, or have relief-at-source pension contributions instead of salary sacrifice.',
  },
  {
    question: 'Can I export my UK payslip breakdown and employer cost to CSV?',
    answer:
      'Yes. Click the Export CSV Payslip button inside the Annual Payroll Waterfall Ledger to download a formula-safe, RFC-4180 CSV file containing your per-period and annualized Gross Salary, Salary Sacrifice, Personal Allowance, PAYE Income Tax, Employee NI, Student Loan repayments, Net Take-Home Pay, 15% Employer NI, Total Employer Cost (CTC), and Ruleset ID (UK-HMRC-2026.2).',
  },
  {
    question: 'Are my salary inputs stored or uploaded when I use this calculator?',
    answer:
      'No. All UK PAYE, Scottish Income Tax, National Insurance, Student Loan, reverse net-to-gross, and CSV export calculations run locally in your browser. Your salary numbers are never stored or transmitted to KivaroTools servers.',
  },
];

export default function UnitedKingdomSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: UK_SALARY_FAQS.map((faq) => ({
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
      {/* FAQ Schema (100% matched to visible FAQ accordion below) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: 'How to Calculate 2026/27 UK Take-Home Pay, £100k Tax Trap & Employer NI',
            description:
              'Step-by-step guide to calculating UK gross-to-net and reverse net-to-gross salary, England vs. Scotland PAYE bands, Class 1 Employee and 15% Employer NI, Salary Sacrifice, and Student Loans for 2026/27.',
            step: [
              {
                '@type': 'HowToStep',
                position: 1,
                name: 'Enter Gross Salary & Choose One of 6 Pay Frequencies',
                text: 'Type your GBP gross salary or pick a preset, then select Annual, Monthly, Biweekly, Weekly, Daily, or Hourly.',
              },
              {
                '@type': 'HowToStep',
                position: 2,
                name: 'Select UK Jurisdiction, Student Loan Plan & Salary Sacrifice',
                text: 'Choose England/Wales/NI or Scotland (6 devolved bands), optionally add Student Loan Plan 1, 2, 4, 5 and/or Postgraduate Loan, and open the Pre-Tax Salary Sacrifice drawer to model pension savings.',
              },
              {
                '@type': 'HowToStep',
                position: 3,
                name: 'Audit Take-Home Pay, £100k Taper & 15% Employer Cost (CTC)',
                text: 'Review your take-home pay, effective vs. marginal tax rate (including the 60%/62% Personal Allowance taper), bracket-by-bracket slab table, and 15% Employer NI total cost.',
              },
              {
                '@type': 'HowToStep',
                position: 4,
                name: 'Run Reverse Net-to-Gross or Export CSV Payslip',
                text: 'Use the Reverse Net-to-Gross solver to find the exact gross salary needed for a target monthly net, or download an RFC-4180 CSV payslip locally.',
              },
            ],
          }),
        }}
      />

      {/* Section 1: Overview & 2026/27 HMRC + Scottish Rates */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        UK Salary Calculator 2026/27: Take-Home Pay, Net-to-Gross, Scottish Tax &amp; 15% Employer NI
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Calculate your exact <strong>2026/27 UK take-home pay</strong> (effective 6 April 2026 to 5 April 2027) using
        official{' '}
        <a
          href="https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          HM Revenue &amp; Customs (HMRC) 2026 to 2027 employer rates and thresholds
        </a>{' '}
        and{' '}
        <a
          href="https://www.mygov.scot/scottish-income-tax/current-income-tax-rates"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Scottish Government 2026/27 Income Tax bands
        </a>
        . Whether you need a <strong>gross to net salary calculator UK</strong>, a{' '}
        <strong>net to gross salary calculator UK</strong> for job offer negotiations, a{' '}
        <strong>100k tax trap calculator UK</strong> with <strong>salary sacrifice</strong> pension modelling, or an{' '}
        <strong>employer cost calculator UK</strong> with 15% Employer NI above £5,000, every calculation updates
        instantly across 6 synchronized pay periods (Annual, Monthly, Biweekly, Weekly, Daily, and Hourly).
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026/27 UK Tax Component</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">England, Wales &amp; NI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Scotland (Devolved 6 Bands)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Personal Allowance (1257L)</td>
              <td className="p-3">£12,570 (0%; tapers £1 per £2 &gt;£100k to £0 at £125,140)</td>
              <td className="p-3">£12,570 (0%; same UK-wide £100k taper)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Income Tax Bands (Gross Pay)</td>
              <td className="p-3">
                Basic 20% (£12,571–£50,270) · Higher 40% (£50,271–£125,140) · Additional 45% (&gt;£125,140)
              </td>
              <td className="p-3">
                Starter 19% (£12,571–£16,537) · Basic 20% (£16,538–£29,526) · Intermediate 21% (£29,527–£43,662) · Higher 42% (£43,663–£75,000) · Advanced 45% (£75,001–£125,140) · Top 48% (&gt;£125,140)
              </td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Class 1 Employee NI (Cat A)</td>
              <td className="p-3" colSpan={2}>
                0% up to £12,570 (PT) · 8% from £12,570 to £50,270 (UEL) · 2% above £50,270 (UK-wide)
              </td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Class 1 Employer NI (Cat A)</td>
              <td className="p-3" colSpan={2}>
                15% on earnings above £5,000/yr (£417/mo Secondary Threshold) · £10,500 Employment Allowance for eligible employers (not auto-deducted)
              </td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Student &amp; Postgrad Loans</td>
              <td className="p-3" colSpan={2}>
                Plan 1: 9% &gt;£26,900 · Plan 2: 9% &gt;£29,385 · Plan 4: 9% &gt;£33,795 · Plan 5: 9% &gt;£25,000 · Postgrad: 6% &gt;£21,000
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: Worked Examples (Verified 2026/27 Outputs) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026/27 UK Salary Examples: England vs. Scotland, £100k Tax Trap &amp; Salary Sacrifice
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every row below is verified directly against our 2026/27 statutory engine (<code>UK-HMRC-2026.2</code>,
        standard tax code 1257L, Category A NI, no student loan unless noted) so you can benchmark a{' '}
        <strong>Scotland vs England salary tax calculator</strong> comparison, see the real impact of the{' '}
        <strong>£100k tax trap</strong>, and measure <strong>15% Employer NI</strong> hiring costs:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026/27 Scenario</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">PAYE Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee NI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual / Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer NI (15%) / CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">£30,000 · England/Wales/NI</td>
              <td className="p-3 tabular-nums">£3,486.00</td>
              <td className="p-3 tabular-nums">£1,394.40</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                £25,119.60 (£2,093.30/mo)
              </td>
              <td className="p-3 tabular-nums">£3,750.00 / £33,750.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">£50,000 · England/Wales/NI</td>
              <td className="p-3 tabular-nums">£7,486.00</td>
              <td className="p-3 tabular-nums">£2,994.40</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                £39,519.60 (£3,293.30/mo)
              </td>
              <td className="p-3 tabular-nums">£6,750.00 / £56,750.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                £50,000 · Scotland (2026/27 Bands)
              </td>
              <td className="p-3 tabular-nums">£8,982.05</td>
              <td className="p-3 tabular-nums">£2,994.40</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                £38,023.55 (£3,168.63/mo)
              </td>
              <td className="p-3 tabular-nums">£6,750.00 / £56,750.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                £110,000 · England (PA £7,570 · 60% Trap)
              </td>
              <td className="p-3 tabular-nums">£33,432.00</td>
              <td className="p-3 tabular-nums">£4,210.60</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                £72,357.40 (£6,029.78/mo)
              </td>
              <td className="p-3 tabular-nums">£15,750.00 / £125,750.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                £115,000 · England + £15k Salary Sacrifice
              </td>
              <td className="p-3 tabular-nums">£27,432.00</td>
              <td className="p-3 tabular-nums">£4,010.60</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                £68,557.40 (£5,713.12/mo)*
              </td>
              <td className="p-3 tabular-nums">£14,250.00 / £129,250.00</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 -mt-3 mb-6">
        *In the £115,000 example, sacrificing £15,000 into a pension restores the full £12,570 Personal Allowance: net
        cash drops by only £5,700 (from £74,257.40 to £68,557.40) while £15,000 goes into your pension — saving{' '}
        <strong>£9,300</strong> in employee Income Tax &amp; NI plus <strong>£2,250</strong> in Employer NI.
      </p>

      {/* Section 3: Reverse Net-to-Gross & Employer Cost Breakdown */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross UK Benchmarks &amp; Employer Payroll Cost (CTC)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4 not-prose">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
            Reverse Net-to-Gross Examples (England, 2026/27)
          </h3>
          <ul className="list-disc pl-4 space-y-1.5 m-0">
            <li>
              <strong>£3,000/month net (£36,000/yr):</strong> Requires <strong>£45,111.67/year</strong> gross
              (£3,759.31/month) with no student loan.
            </li>
            <li>
              <strong>£3,500/month net (£42,000/yr):</strong> Requires <strong>£54,211.38/year</strong> gross
              (£4,517.62/month), crossing the £50,270 Higher rate threshold.
            </li>
            <li>
              Use the interactive <strong>Reverse Net-to-Gross Target Salary Solver</strong> inside the results panel to
              solve any custom monthly or annual target with Scotland, Student Loans, or Salary Sacrifice active.
            </li>
          </ul>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
            Employer Cost of Employment (15% Employer NI)
          </h3>
          <ul className="list-disc pl-4 space-y-1.5 m-0">
            <li>
              <strong>Secondary Threshold:</strong> £5,000/year (£417/month). Every pound above £5,000 incurs{' '}
              <strong>15% Employer Class 1 NI</strong>.
            </li>
            <li>
              <strong>Salary Sacrifice Employer Saving:</strong> Every £1,000 sacrificed by an employee saves the
              employer £150 in Class 1 Employer NI.
            </li>
            <li>
              <strong>Budgeting Note:</strong> Add 3% statutory auto-enrolment employer pension (on £6,240–£50,270
              qualifying earnings, max £1,320.90/yr) and check eligibility for the £10,500 Employment Allowance
              separately.
            </li>
          </ul>
        </div>
      </div>

      {/* Section 4: Competitor Comparison Matrix */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        UK Salary Calculator Comparison: KivaroTools vs. TheSalaryCalculator.co.uk, ListenToTaxman &amp; MSE
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An objective comparison of how KivaroTools stacks up against the most widely used UK take-home pay and payroll
        calculators for the 2026/27 tax year:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Capability / Feature (2026/27)
              </th>
              <th
                scope="col"
                className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap"
              >
                KivaroTools
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                TheSalaryCalculator.co.uk
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                ListenToTaxman.com
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                MoneySavingExpert (MSE)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                £100k Taper (60% / 67.5% Badge) &amp; Scottish 6 Bands
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                2026/27 England &amp; Scotland bands + explicit 60% / 67.5% taper alert &amp; bracket audit
              </td>
              <td className="p-3">Yes (ad-heavy multi-tab UI)</td>
              <td className="p-3">Yes (legacy layout)</td>
              <td className="p-3">Summary totals only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Student Loans (Plans 1, 2, 4, 5 &amp; Postgrad)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                All 5 2026/27 plans itemized in Waterfall Ledger
              </td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (basic selector)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                15% Employer NI (&gt;£5,000) &amp; CTC Ledger
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Built-in Employer NI &amp; Total CTC with clear auto-enrolment disclosure
              </td>
              <td className="p-3">Yes (checkbox on main tab)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Employee view only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Salary Sacrifice &amp; Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Inline Salary Sacrifice drawer + 60-iter Reverse Solver on same page
              </td>
              <td className="p-3">Split into separate &ldquo;Required Salary&rdquo; tab</td>
              <td className="p-3">No reverse solver</td>
              <td className="p-3">No reverse solver</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Pay Periods, CSV Payslip Export &amp; Local Privacy
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                6 synchronized pay periods + 1-click RFC-4180 CSV + local browser math
              </td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">No CSV export</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 5: Statutory Provenance, Exclusions & Update Notice */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Limitations &amp; Tax Year Updates
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> <code>UK-HMRC-2026.2</code>
        </div>
        <div>
          <strong>Primary Authorities:</strong>{' '}
          <a
            href="https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            HMRC Rates &amp; Thresholds 2026 to 2027 (GOV.UK)
          </a>{' '}
          &amp;{' '}
          <a
            href="https://www.mygov.scot/scottish-income-tax/current-income-tax-rates"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Scottish Income Tax 2026/27 (mygov.scot)
          </a>
        </div>
        <div>
          <strong>Active Tax Year:</strong> 2026/27 (6 April 2026 – 5 April 2027) · <strong>Last Verified:</strong>{' '}
          2026-11-30
        </div>
        <div>
          <strong>Documented Statutory Limitations &amp; Exclusions:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>
              Assumes standard cumulative HMRC tax code <code>1257L</code> and Category A National Insurance (does not
              model custom/emergency codes, Marriage Allowance transfers, or Blind Person&apos;s Allowance).
            </li>
            <li>
              Does not model Benefit-in-Kind (company car, private medical insurance), relief-at-source pension top-ups,
              or irregular single-month bonus/overtime NI spikes.
            </li>
            <li>
              Employer Cost (CTC) includes mandatory 15% Class 1 Employer NI above £5,000, but does not automatically
              add the 3% statutory auto-enrolment employer pension (on £6,240–£50,270 qualifying earnings) or subtract
              the £10,500 Employment Allowance.
            </li>
          </ul>
        </div>
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <strong>Spot a new UK tax year or Budget change?</strong> The UK tax year resets every 6 April. Email{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
              'UK Salary Calculator — Tax Year Update Request'
            )}`}
            className="text-blue-600 dark:text-blue-400 underline font-medium"
          >
            {CONTACT_EMAIL}
          </a>{' '}
          or reach out via{' '}
          <Link href="/contact" className="text-blue-600 dark:text-blue-400 underline font-medium">
            Contact
          </Link>{' '}
          so we can verify and update the bands promptly.
        </div>
      </div>

      {/* Section 6: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (2026/27 UK PAYE, NI, Scotland &amp; Student Loans)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {UK_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h3>
              <span className="text-slate-400 group-open:rotate-180 transition-transform">&#9662;</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      {/* Related Calculators & Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related UK &amp; International Financial Tools
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/contractor-vs-employee-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Contractor vs. Employee Calculator (IR35 / Umbrella)
          </Link>
          <Link
            href="/finance/invoice-generator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Contractor Invoice Generator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            ISA &amp; Pension Compound Growth
          </Link>
          <Link
            href="/finance/salary-calculator/ireland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Ireland Salary Calculator (PAYE/USC)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS/FICA)
          </Link>
        </div>
      </div>

      {/* YMYL Not-Advice Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides educational 2026/27 UK gross-to-net and employer payroll
        estimates under standard tax code 1257L. It is not affiliated with or endorsed by HM Revenue &amp; Customs
        (HMRC) and does not constitute formal tax, payroll, legal, or financial advice. Verify final figures against
        your official payslip, P60, or a qualified UK accountant.
      </div>
    </article>
  );
}