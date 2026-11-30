import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SOUTH_AFRICA_SALARY_FAQS: FaqItem[] = [
  {
    question:
      'When does the South African tax year start and end — and why is 2026/27 called the "2027 tax year"?',
    answer:
      'Every South African tax year runs from 1 March to 28 February. The South African Revenue Service (SARS) names each tax year after the calendar year in which it ends (28 February 2027), so 1 March 2026 – 28 February 2027 is officially the 2027 year of assessment (commonly written 2026/27).',
  },
  {
    question:
      'What are the official SARS 2026/27 income tax brackets, rebates, and tax-free thresholds?',
    answer:
      'For the 2026/27 (SARS 2027) tax year, the seven progressive PAYE brackets start at 18% on taxable income up to R245,100 and rise to 45% above R1,878,600. Tax-free thresholds are R99,000/year for individuals under 65 (Primary Rebate R17,820), R153,250/year for ages 65–74 (Primary + Secondary Rebate R27,585), and R171,300/year for ages 75+ (Primary + Secondary + Tertiary Rebate R30,834).',
  },
  {
    question: 'How is UIF calculated in South Africa, and what is the maximum monthly cap?',
    answer:
      'Unemployment Insurance Fund (UIF) contributions are 1.0% deducted from the employee and 1.0% contributed by the employer, capped at a statutory monthly earnings ceiling of R17,712 (R212,544 per year). As a result, the maximum employee UIF deduction is R177.12 per month (R2,125.44 per year), matched by R177.12 per month from the employer.',
  },
  {
    question: 'What is Cost to Company (CTC) in South Africa, and when must employers pay 1% SDL?',
    answer:
      'Cost to Company (CTC) represents total employer payroll spend: contractual gross salary plus 1.0% Employer UIF (capped at R177.12/month) and the 1.0% Skills Development Levy (SDL) if the company expects total annual payroll to exceed R500,000 (declared monthly on EMP201). Employers with annual payroll of R500,000 or less are exempt from SDL. SDL is strictly an employer cost and is never deducted from an employee’s payslip. Industry-variable COIDA assessments are excluded.',
  },
  {
    question:
      'How do I calculate required gross salary from a desired monthly net take-home pay (e.g., R40,000 net)?',
    answer:
      'Because SARS PAYE is progressive across seven brackets and UIF caps at R17,712/month, there is no flat markup from net to gross. Use the built-in reverse tax calculator South Africa solver (Target Take-Home Pay Solver), enter your desired monthly or annual ZAR take-home amount, and click "Apply This Gross". Under 2026/27 SARS brackets (under 65, no RA or medical aid credits), achieving R40,000/month net requires approximately R51,957.35/month gross (R623,488.19/year).',
  },
  {
    question:
      'How much Retirement Annuity (RA) or pension contribution is tax deductible under Section 11F in 2026/27?',
    answer:
      'Under Section 11F of the Income Tax Act for the 2026/27 (SARS 2027) tax year, combined contributions to approved pension, provident, and retirement annuity (RA) funds are tax-deductible up to the lesser of 27.5% of the greater of remuneration or taxable income, capped at R430,000 per year (increased from R350,000 in Budget 2026). For example, contributing R100,000/year to an RA on a R750,000 gross salary reduces annual PAYE by R37,626 under 2026/27 brackets.',
  },
  {
    question:
      'Does this calculator include Age 65+/75+ rebates and Section 6A Medical Aid Tax Credits?',
    answer:
      'Yes. You can select your age bracket (Under 65, 65–74, or 75+) to apply the official 2026/27 Primary (R17,820), Secondary (R9,765), and Tertiary (R3,249) rebates, and choose your number of medical aid beneficiaries to apply monthly Section 6A Medical Scheme Fees Tax Credits (R376/month for the main member, R376/month for the first dependant, and R254/month for each additional dependant). Out-of-pocket Section 6B additional medical credits claimed on annual ITR12 assessment are excluded.',
  },
  {
    question:
      'What is the difference between gross and net salary in South Africa — and how is PAYE calculated?',
    answer:
      'The difference between gross and net salary comes down to statutory payroll deductions. Gross salary is your contractual pay before tax; net take-home pay is the cash deposited into your bank account after deducting SARS PAYE (calculated by applying the seven progressive tax slabs to your annualized taxable income, then subtracting your age rebate and Section 6A medical credits) and 1% employee UIF (capped at R177.12/month).',
  },
  {
    question:
      'How do the 6 input pay frequencies and 9-period compensation breakdown schedule work?',
    answer:
      'You can enter your gross pay in 6 input frequencies (Annual, Monthly, Biweekly, Weekly, Daily, or Hourly), and the calculator automatically annualizes your income to evaluate SARS brackets accurately before displaying a 9-period compensation schedule covering Annual, Semi-Annual, Quarterly, Monthly, Semi-Monthly (24), Bi-Weekly (26), Weekly (52), Daily (260 workdays), and Hourly (2,080 work hours).',
  },
  {
    question:
      'Can I export my South Africa PAYE, UIF, and CTC breakdown to CSV — and how do I report new SARS tax tables?',
    answer:
      'Yes. Click "Export CSV Payslip" inside the Payroll Waterfall Ledger to download an RFC-4180, formula-safe .csv file containing Per-Period and Annualized Gross Pay, Section 11F RA deductions, Age Rebates, Medical Credits, PAYE, Employee UIF, Net Take-Home Pay, Employer UIF, Employer SDL, Total Employer CTC, and Ruleset ID ZA-SARS-2027.1. If SARS publishes new Budget Speech tax tables, notify us via the Contact page so we can update the engine.',
  },
];

export default function SouthAfricaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SOUTH_AFRICA_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate South Africa Net Take-Home Pay, SARS 2026/27 PAYE & Employer CTC',
    description:
      'Step-by-step guide to calculating South Africa gross-to-net salary, SARS 2027 PAYE brackets, age rebates, Section 6A medical credits, UIF, 1% Employer SDL, and reverse net-to-gross pay.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary & Select Pay Frequency',
        text: 'Type your contractual ZAR salary and choose Annual, Monthly, Biweekly, Weekly, Daily, or Hourly pay frequency, or click a quick South African salary preset.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Set Age Group, Medical Aid Members, Section 11F RA & SDL',
        text: 'Select your taxpayer age bracket (Under 65, 65–74, 75+), number of Section 6A medical scheme beneficiaries, optional annual Retirement Annuity/Pension deduction (up to 27.5% / R430,000), and whether your employer exceeds the R500,000 annual payroll SDL threshold.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Review PAYE Waterfall Ledger, Bracket Audit & Reverse Net-to-Gross Solver',
        text: 'Inspect your net take-home pay, effective vs. marginal tax rate, 7-tier SARS bracket breakdown, Employer Cost to Company (CTC), 9-period compensation schedule, or solve backwards from a target net salary.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Export RFC-4180 CSV Payslip',
        text: 'Click Export CSV Payslip to download a spreadsheet-ready breakdown including per-period and annualized figures and Ruleset ID ZA-SARS-2027.1.',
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

      {/* H2 #1: Official SARS 2026/27 Brackets, Rebates & Thresholds */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Official SARS 2026/27 (2027 Tax Year) Brackets, Rebates &amp; Thresholds
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>South Africa salary calculator</strong> and <strong>PAYE calculator South Africa</strong> tool works as a complete <strong>South African income tax calculator</strong> (and <strong>SA income tax calculator</strong> / <strong>salary tax calculator</strong>) updated for the <strong>SARS tax calculator 2026</strong> and 2026/27 assessment period. South Africa&apos;s tax year runs from <strong>1 March to 28 February</strong>. Because the{' '}
        <a
          href="https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
        >
          South African Revenue Service (SARS)
        </a>{' '}
        names each assessment period after its closing calendar year, the current period from{' '}
        <strong>1 March 2026 to 28 February 2027</strong> is officially the{' '}
        <strong>2027 year of assessment</strong> (commonly written <strong>2026/27</strong>). Following Budget 2026, all seven individual PAYE brackets, age rebates, and tax-free thresholds were adjusted upward for inflation.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[560px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Taxable Income (ZAR / Year)
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                SARS 2026/27 Rate of Tax
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-right">
                Marginal Rate
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R0 – R245,100</td>
              <td className="p-3">18% of taxable income</td>
              <td className="p-3 text-right font-semibold">18%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R245,101 – R383,100</td>
              <td className="p-3">R44,118 + 26% of taxable income above R245,100</td>
              <td className="p-3 text-right font-semibold">26%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R383,101 – R530,200</td>
              <td className="p-3">R79,998 + 31% of taxable income above R383,100</td>
              <td className="p-3 text-right font-semibold">31%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R530,201 – R695,800</td>
              <td className="p-3">R125,599 + 36% of taxable income above R530,200</td>
              <td className="p-3 text-right font-semibold">36%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R695,801 – R887,000</td>
              <td className="p-3">R185,215 + 39% of taxable income above R695,800</td>
              <td className="p-3 text-right font-semibold">39%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R887,001 – R1,878,600</td>
              <td className="p-3">R259,783 + 41% of taxable income above R887,000</td>
              <td className="p-3 text-right font-semibold">41%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R1,878,601 and above</td>
              <td className="p-3">R666,339 + 45% of taxable income above R1,878,600</td>
              <td className="p-3 text-right font-semibold">45%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-5 not-prose">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            2026/27 Age Rebates &amp; Tax-Free Thresholds
          </h3>
          <ul className="space-y-1.5 list-disc pl-4">
            <li>
              <strong>Under 65 (Primary):</strong> R17,820 rebate &rarr; <strong>R99,000/yr</strong> threshold (R8,250/mo)
            </li>
            <li>
              <strong>Ages 65–74 (Primary + Secondary):</strong> +R9,765 (total R27,585) &rarr;{' '}
              <strong>R153,250/yr</strong> threshold
            </li>
            <li>
              <strong>Ages 75+ (All 3 Rebates):</strong> +R3,249 (total R30,834) &rarr;{' '}
              <strong>R171,300/yr</strong> threshold
            </li>
          </ul>
          <p className="text-[11px] text-slate-400 pt-1">
            Source:{' '}
            <a
              href="https://www.sars.gov.za/guide-for-employers-in-respect-of-tax-deduction-tables/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              SARS Guide for Employers in Respect of Tax Deduction Tables (2027)
            </a>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            2026/27 Section 6A Medical Aid Tax Credits
          </h3>
          <ul className="space-y-1.5 list-disc pl-4">
            <li>
              <strong>Main member (taxpayer):</strong> R376/month (R4,512/year)
            </li>
            <li>
              <strong>First dependant:</strong> R376/month (R752/month combined = R9,024/year)
            </li>
            <li>
              <strong>Each additional dependant:</strong> R254/month (R3,048/year each)
            </li>
          </ul>
          <p className="text-[11px] text-slate-400 pt-1">
            Source:{' '}
            <a
              href="https://www.sars.gov.za/tax-rates/medical-tax-credit-rates/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              SARS Medical Tax Credit Rates (2027)
            </a>
          </p>
        </div>
      </div>

      {/* H2 #2: Reverse Net-to-Gross Target Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Calculator South Africa (Target Take-Home to CTC)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Negotiating a job offer or salary increase in South Africa often starts with a target monthly cash figure rather than a gross number. Because SARS PAYE climbs progressively across seven bands while employee UIF stops growing at R17,712/month, a dedicated <strong>net to gross salary calculator South Africa</strong> and <strong>reverse tax calculator South Africa</strong> workflow cannot rely on a flat percentage markup.
      </p>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Once you enter any initial salary above, open the built-in <strong>Target Take-Home Pay Solver</strong> inside the results suite, type your desired monthly or annual ZAR take-home amount, and click <strong>Apply This Gross &rarr;</strong>. The solver runs iterative bisection against the exact 2026/27 SARS PAYE brackets, your chosen age rebate, Section 6A medical credits, and Section 11F RA deductions.
      </p>
      <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs sm:text-sm text-slate-700 dark:text-slate-300 my-4 not-prose">
        <strong className="text-blue-900 dark:text-blue-200 block mb-1">
          Worked Reverse Tax Example (2026/27 SARS, Under 65, No RA/Medical Credits):
        </strong>
        To take home exactly <strong>R40,000.00/month</strong> net (R480,000.00/year), you need a gross salary of approximately{' '}
        <strong>R51,957.35/month (R623,488.19/year)</strong>. That produces R141,362.75/year in SARS PAYE (36% marginal bracket), R2,125.44/year in capped UIF, and an Employer Cost to Company (CTC with 1% SDL) of{' '}
        <strong>R52,654.04/month (R631,848.51/year)</strong>.
      </div>

      {/* H2 #3: Employer Cost (CTC), UIF, SDL & COIDA Exclusion */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Employer Cost (CTC), UIF &amp; SDL Calculator South Africa (COIDA Excluded)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        For South African employers, HR teams, and remote hiring managers needing a <strong>cost to company calculator South Africa</strong>, <strong>employer cost calculator South Africa</strong>, or unified <strong>UIF and SDL calculator South Africa</strong>, contractual gross pay is only part of total payroll spend. You can also evaluate <strong>cost to company to net salary</strong> side-by-side and download a <strong>South Africa payslip calculator CSV</strong> directly from the ledger. Statutory employer contributions declared monthly on the SARS <strong>EMP201</strong> return include:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
        <li>
          <strong>
            <a
              href="https://www.sars.gov.za/types-of-tax/unemployment-insurance-fund/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Unemployment Insurance Fund (UIF)
            </a>
            :
          </strong>{' '}
          1.0% deducted from the employee plus 1.0% paid by the employer, capped at the statutory monthly remuneration ceiling of <strong>R17,712/month (R212,544/year)</strong>. Any employee earning R17,712/month or more pays the maximum <strong>R177.12/month (R2,125.44/year)</strong>, matched by R177.12/month from the employer.
        </li>
        <li>
          <strong>
            <a
              href="https://www.sars.gov.za/types-of-tax/skills-development-levy/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Skills Development Levy (SDL — 1.0%)
            </a>
            :
          </strong>{' '}
          Payable strictly by employers whose total annual leviable payroll exceeds <strong>R500,000</strong>. SDL is calculated at 1.0% of the balance of remuneration after allowable retirement deductions and is <strong>never deducted from an employee&apos;s salary</strong>. Small businesses with annual payroll of R500,000 or less can switch off the SDL toggle in the calculator above.
        </li>
        <li>
          <strong>COIDA Exclusion:</strong> Compensation for Occupational Injuries and Diseases Act (COIDA) assessments paid to the Compensation Fund depend on your employer&apos;s industry risk classification and annual earnings cap, so COIDA is intentionally excluded from this CTC ledger.
        </li>
      </ul>

      {/* H2 #4: Worked South Africa Payslip Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Worked South Africa Net Salary &amp; Payslip Examples (2026/27 SARS Tax Year)
      </h2>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        Using this <strong>net salary calculator South Africa</strong> (and <strong>net pay calculator</strong>) engine, the table below models six standard South African salary tiers for an employee <strong>under age 65</strong> with no Section 11F RA deduction or Section 6A medical credits, and with 1% Employer SDL active (company payroll &gt; R500,000):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Annual Gross (Monthly)
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Annual PAYE (Monthly)
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Employee UIF
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Monthly Net Pay
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Monthly CTC (incl. SDL)
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-right">
                Eff. / Marg.
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R240,000 <span className="text-slate-400 font-normal">(R20k/mo)</span>
              </td>
              <td className="p-3">R25,380 (R2,115.00)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R17,707.88</td>
              <td className="p-3">R20,377.12</td>
              <td className="p-3 text-right">10.6% / 18%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R360,000 <span className="text-slate-400 font-normal">(R30k/mo)</span>
              </td>
              <td className="p-3">R56,172 (R4,681.00)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R25,141.88</td>
              <td className="p-3">R30,477.12</td>
              <td className="p-3 text-right">15.6% / 26%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R500,000 <span className="text-slate-400 font-normal">(R41.7k/mo)</span>
              </td>
              <td className="p-3">R98,417 (R8,201.42)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R33,288.13</td>
              <td className="p-3">R42,260.45</td>
              <td className="p-3 text-right">19.7% / 31%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R600,000 <span className="text-slate-400 font-normal">(R50k/mo)</span>
              </td>
              <td className="p-3">R132,907 (R11,075.58)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R38,747.30</td>
              <td className="p-3">R50,677.12</td>
              <td className="p-3 text-right">22.2% / 36%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R750,000 <span className="text-slate-400 font-normal">(R62.5k/mo)</span>
              </td>
              <td className="p-3">R188,533 (R15,711.08)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R46,611.80</td>
              <td className="p-3">R63,302.12</td>
              <td className="p-3 text-right">25.1% / 39%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                R1,200,000 <span className="text-slate-400 font-normal">(R100k/mo)</span>
              </td>
              <td className="p-3">R370,293 (R30,857.75)</td>
              <td className="p-3">R177.12/mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R68,965.13</td>
              <td className="p-3">R101,177.12</td>
              <td className="p-3 text-right">30.9% / 41%</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #5: Section 11F RA, Statutory Scope & Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Section 11F Retirement Annuity, Statutory Scope &amp; Competitor Comparison
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Per the{' '}
        <a
          href="https://www.sars.gov.za/guide-for-employers-in-respect-of-employees-tax-2027/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
        >
          SARS Guide for Employers in Respect of Employees&apos; Tax (2027)
        </a>
        , contributions to approved pension, provident, and retirement annuity (RA) funds qualify for a <strong>Section 11F tax deduction</strong> up to the lesser of <strong>27.5%</strong> of the higher of remuneration or taxable income, capped at <strong>R430,000/year</strong> for 2026/27 (up from R350,000). For example, on a <strong>R750,000</strong> annual salary, contributing <strong>R100,000/year</strong> to an RA lowers taxable income to R650,000 and cuts annual SARS PAYE from R188,533 to R150,907 — a direct tax saving of <strong>R37,626/year</strong>.
      </p>

      <h3 id="competitor-comparison" className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-6 mb-3">
        How KivaroTools Compares Against Leading South African Salary Calculators (2026/27)
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        All major South African calculators have moved to 2026/27 SARS tables, but most split employee tax, reverse net-to-gross solving, and employer SDL/CTC across separate pages or gate payroll tools behind lead forms:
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
                Old Mutual ZA
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                SA Reverse Tax
              </th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">
                Accounter.co.za
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                2026/27 SARS Brackets + Age 65+/75+ + s6A Medical
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (Full 7-tier audit + s11F R430k cap)
              </td>
              <td className="p-3">Yes (Plus travel allowance)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Built-in on same page + Apply Gross
              </td>
              <td className="p-3">Yes, on a separate URL</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (Core focus)</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Employer CTC (UIF + 1% SDL Toggle)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Unified CTC Ledger + R500k SDL toggle
              </td>
              <td className="p-3">Yes, on a separate Payroll URL</td>
              <td className="p-3">No (Employee only)</td>
              <td className="p-3">No (Employee only)</td>
              <td className="p-3">Yes (Core focus)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Pay Frequencies &amp; Schedule
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                6 input cycles + 9-period matrix
              </td>
              <td className="p-3">Monthly / Annual (Hourly separate)</td>
              <td className="p-3">Monthly / Annual</td>
              <td className="p-3">Monthly / Annual</td>
              <td className="p-3">Monthly / Annual</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Formula-Safe CSV Payslip Export
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Instant RFC-4180 CSV (Zero login)
              </td>
              <td className="p-3">On separate Payroll tool</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Lead Forms / Upsells
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                None (Ungated, client-side math)
              </td>
              <td className="p-3">eFiling &amp; partner upsells</td>
              <td className="p-3">Insurance / callback forms</td>
              <td className="p-3">HR waitlist capture</td>
              <td className="p-3">Accounting SaaS demo CTA</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance Box */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-400 my-6 space-y-1.5 not-prose">
        <div>
          <strong className="text-slate-800 dark:text-slate-200">Ruleset Identifier:</strong>{' '}
          <span className="font-mono">ZA-SARS-2027.1</span>
        </div>
        <div>
          <strong className="text-slate-800 dark:text-slate-200">Source Authority:</strong> South African Revenue Service (SARS — Budget 2026)
        </div>
        <div>
          <strong className="text-slate-800 dark:text-slate-200">Tax Year / Fiscal Basis:</strong> 2026–2027 (SARS 2027 Year of Assessment: 1 March 2026 – 28 February 2027)
        </div>
        <div>
          <strong className="text-slate-800 dark:text-slate-200">Last Verified:</strong> 2026-11-30
        </div>
      </div>

      {/* H2 #6: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        South Africa Salary, PAYE, UIF &amp; SDL Frequently Asked Questions
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {SOUTH_AFRICA_SALARY_FAQS.map((faq, index) => (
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
          Complementary Financial Planning Tools
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            Global Salary Calculator Hub
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Mortgage Payment Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Compound Interest &amp; Retirement
          </Link>
          <Link
            href="/finance/crypto-converter"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Currency &amp; Crypto Converter
          </Link>
          <Link
            href="/finance/precious-metals"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Gold &amp; Precious Metals Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            UK Salary Calculator (HMRC PAYE)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Australia Salary Calculator (ATO)
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            UAE Salary Calculator
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Report Tax Table Update
          </Link>
        </div>
      </div>

      {/* YMYL Accuracy & Non-Advice Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 not-prose">
        <strong>Disclaimer:</strong> This calculator provides gross-to-net, reverse net-to-gross, and employer Cost to Company (CTC) estimates based on official SARS 2026/27 (2027 year of assessment: 1 March 2026 – 28 February 2027) statutory tables. Actual monthly payslips and annual ITR12 assessments may differ based on company fringe benefits, travel allowances, irregular bonuses/13th cheques, Section 6B out-of-pocket medical credits, COIDA industry assessments, or SARS tax directives. This tool is for informational planning only and does not constitute formal tax, legal, or accounting advice.
      </div>
    </article>
  );
}