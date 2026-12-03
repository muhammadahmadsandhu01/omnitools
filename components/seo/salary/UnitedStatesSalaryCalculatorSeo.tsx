import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const US_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the 2026 federal standard deduction amounts?',
    answer:
      'Under IRS Revenue Procedure 2025-32, the 2026 federal standard deduction is $16,100 for Single and Married Filing Separately filers, $32,200 for Married Filing Jointly, and $24,150 for Head of Household. Your standard deduction is subtracted from federal taxable income after eligible pre-tax deferrals (such as a traditional 401(k) or HSA) before progressive tax brackets apply.',
  },
  {
    question: 'What is the 2026 Social Security (OASDI) wage base cap?',
    answer:
      'For 2026, the Social Security Administration (SSA) taxable wage base is $184,500. Both employees and employers pay 6.20% Social Security tax only up to $184,500, capping annual OASDI tax at $11,439.00 each. Wages earned above $184,500 in 2026 pay 0% Social Security tax.',
  },
  {
    question: 'Who pays the 0.9% Additional Medicare Tax in 2026?',
    answer:
      'All W-2 wages are subject to the standard 1.45% Medicare tax with no cap. Employees also pay an extra 0.90% Additional Medicare Tax (bringing marginal Medicare to 2.35%) on wages above $200,000 for Single or Head of Household filers, $250,000 for Married Filing Jointly, and $125,000 for Married Filing Separately. Employers do not match the 0.90% surtax.',
  },
  {
    question: 'What is the 2026 401(k) contribution limit, and does it reduce FICA taxes?',
    answer:
      'Under IRS Notice 2025-67, the 2026 employee 401(k), 403(b), and governmental 457(b) elective deferral limit is $24,500, with an additional $8,000 catch-up at age 50+ ($32,500 total) or $11,250 super catch-up for ages 60–63 ($35,750 total). Traditional pre-tax 401(k) contributions reduce federal and most state income taxes, but they do not reduce Social Security or Medicare (FICA) taxes.',
  },
  {
    question: 'How does the reverse net-to-gross US paycheck calculator work?',
    answer:
      'Switch the calculator to Reverse Net → Gross mode, pick your filing status, state, pay frequency, and any pre-tax 401(k) deferral, then enter your target take-home pay. The solver runs a 60-iteration binary search across federal brackets, FICA caps, state tax, and California 1.3% SDI to find the exact gross salary required—for example, $5,000/month net in Texas (Single) requires $6,061.36/month ($72,736.32/year) gross.',
  },
  {
    question: 'What is the difference between bi-weekly (26) and semi-monthly (24) paychecks?',
    answer:
      'Bi-weekly payroll pays every two weeks (26 paychecks per year, including two months with three paychecks), while semi-monthly payroll pays twice a month on fixed dates such as the 1st and 15th (24 paychecks per year). Because annual take-home pay is divided by 24 instead of 26, each semi-monthly paycheck is 8.33% larger than a bi-weekly paycheck on the same annual salary.',
  },
  {
    question: 'Which 9 US states have 0% state income tax on W-2 wages in 2026?',
    answer:
      'Nine US states levy 0% state income tax on W-2 wages in 2026: Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington, and Wyoming. Selecting any of these nine states applies 0% state withholding in both forward and reverse modes.',
  },
  {
    question: 'Does this calculator include 2026 California SDI (1.3% uncapped)?',
    answer:
      'Yes. When you select California (CA), the calculator models both California’s 10-bracket progressive state income tax (1% to 13.3%) and the 2026 California State Disability Insurance (CA SDI) employee withholding rate of 1.3% on all gross wages with no wage cap (per CA EDD).',
  },
  {
    question: 'How is Employer FICA Cost calculated on $100,000 or $250,000?',
    answer:
      'Employers match 6.20% Social Security up to the $184,500 cap plus 1.45% Medicare on all wages (no 0.90% Additional Medicare match and no CA SDI). On a $100,000 salary, employer FICA is $7,650.00 ($107,650.00 base cost). On $250,000, employer FICA is $15,064.00 ($11,439.00 OASDI + $3,625.00 Medicare). Note that FUTA ($42 net / CA credit reduction), SUTA, and benefits are excluded.',
  },
  {
    question: 'What is the difference between effective tax rate and combined marginal rate?',
    answer:
      'Your effective income tax rate is total federal and state income tax divided by gross salary. Your combined marginal rate is the percentage deducted from your very next dollar earned—combining your top federal bracket, state marginal rate, and active employee FICA/CA SDI rate.',
  },
  {
    question: 'What taxes or deductions are excluded from this US paycheck calculator?',
    answer:
      'This tool excludes local and municipal income taxes (such as NYC resident tax, Yonkers, or Philadelphia), Form W-4 Steps 2–4 adjustments, Schedule A itemized deductions, Alternative Minimum Tax (AMT), Child Tax Credit/EITC phaseouts, employer FUTA/SUTA, and non-California state disability/PFML programs. Non-CA/NY progressive states use single statutory flat or median rates for fast estimation.',
  },
];

export default function UnitedStatesSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: US_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 US Net Take-Home Pay or Reverse Gross Salary',
    description:
      'Step-by-step guide to estimating 2026 US federal income tax, FICA ($184,500 Social Security cap), state income tax, California 1.3% SDI, 401(k) tax savings, and employer FICA cost.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Choose Gross-to-Net or Reverse Net-to-Gross Mode',
        text: 'Select Gross → Net Paycheck to break down a salary offer, or switch to Reverse Net → Gross to calculate the gross pay needed for a target take-home amount.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select Filing Status, State, and Pay Frequency',
        text: 'Pick Single, Married Filing Jointly, Married Filing Separately, or Head of Household, choose any of the 50 US states or DC, and select from 7 pay frequencies including Semi-Monthly (24) and Bi-Weekly (26).',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Add Pre-Tax 401(k) or HSA Deferrals (Optional)',
        text: 'Open the pre-tax drawer to enter annual 401(k) (2026 cap $24,500) or HSA contributions and immediately see your federal and state tax savings alongside unchanged FICA.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Review Breakdown, Bracket Audit & Export CSV',
        text: 'Inspect your Annual Payroll Waterfall Ledger, 2026 federal tax bracket audit, 9-period schedule, employer FICA cost, and download a CSV payslip with one click.',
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

      {/* H2 #1: 2026 IRS Federal Tax Brackets, Standard Deduction & Worked Examples */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        2026 US Salary Calculator: IRS Federal Tax Brackets, Standard Deduction &amp; Take-Home Examples
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>US gross to net salary calculator</strong> models the active <strong>2026 federal tax year</strong>{' '}
        (January 1 – December 31, 2026) using{' '}
        <strong>IRS Revenue Procedure 2025-32</strong> brackets, the <strong>$184,500 SSA Social Security cap</strong>,{' '}
        <strong>IRS Notice 2025-67</strong> ($24,500 401(k) deferral limit), and <strong>2026 California 1.3% uncapped SDI</strong>.
        Federal income tax is progressive: after subtracting your 2026 standard deduction (<strong>$16,100</strong> Single or Married Filing Separately,{' '}
        <strong>$32,200</strong> Married Filing Jointly, or <strong>$24,150</strong> Head of Household) and eligible pre-tax 401(k)/HSA deferrals,
        each dollar is taxed only within its respective bracket (10%, 12%, 22%, 24%, 32%, 35%, or 37%).
      </p>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        The worked examples below show exact 2026 take-home pay for a Single W-2 earner in a zero-income-tax state (such as a{' '}
        <strong>Texas paycheck calculator 2026</strong> baseline) alongside California (including 10-bracket CA income tax and 1.3% uncapped CA SDI):
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[680px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Annual Gross (Single)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Federal Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">State Tax + CA SDI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee FICA</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual &amp; Bi-Weekly Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$50,000 (TX — 0% State)</td>
              <td className="p-3">$3,820.00 (7.6%)</td>
              <td className="p-3">$0.00</td>
              <td className="p-3">$3,825.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$42,355.00 ($1,629.04 bi-wk)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$100,000 (TX — 0% State)</td>
              <td className="p-3">$13,170.00 (13.2%)</td>
              <td className="p-3">$0.00</td>
              <td className="p-3">$7,650.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$79,180.00 ($3,045.38 bi-wk)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$100,000 (CA + 1.3% SDI)</td>
              <td className="p-3">$13,170.00 (13.2%)</td>
              <td className="p-3">$5,327.14 + $1,300.00</td>
              <td className="p-3">$7,650.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$72,552.86 ($2,790.49 bi-wk)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$200,000 (TX — OASDI Cap)</td>
              <td className="p-3">$36,734.00 (18.4%)</td>
              <td className="p-3">$0.00</td>
              <td className="p-3">$14,339.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$148,927.00 ($5,727.96 bi-wk)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$250,000 (CA + 1.3% SDI)</td>
              <td className="p-3">$51,304.00 (20.5%)</td>
              <td className="p-3">$19,277.14 + $3,250.00</td>
              <td className="p-3">$15,514.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$160,654.86 ($6,179.03 bi-wk)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$300,000 (TX — Addl Med)</td>
              <td className="p-3">$68,134.25 (22.7%)</td>
              <td className="p-3">$0.00</td>
              <td className="p-3">$16,689.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$215,176.75 ($8,276.03 bi-wk)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #2: Reverse Net-to-Gross Paycheck Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Paycheck Calculator for US Job Offers (2026)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        When negotiating a US job offer or relocating between states, knowing your required gross salary is often more useful than starting from gross.
        Unlike forward-only paycheck tools, KivaroTools includes a built-in <strong>reverse paycheck calculator</strong> and{' '}
        <strong>gross up salary calculator</strong> right at the top of the workspace. Switch to <strong>Reverse Net → Gross</strong> to solve backwards from any monthly, semi-monthly, bi-weekly, or annual target take-home pay across all 50 states and DC:
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Monthly Take-Home (Single)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Gross — Texas (0% State)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Gross — California (incl. 1.3% SDI)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$4,000 / mo ($48,000 / yr net)</td>
              <td className="p-3">$57,025.51 / yr ($4,752.13 / mo)</td>
              <td className="p-3">$60,321.92 / yr ($5,026.83 / mo)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$5,000 / mo ($60,000 / yr net)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">$72,736.32 / yr ($6,061.36 / mo)</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">$78,991.03 / yr ($6,582.59 / mo)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">$7,500 / mo ($90,000 / yr net)</td>
              <td className="p-3">$115,380.24 / yr ($9,615.02 / mo)</td>
              <td className="p-3">$129,456.52 / yr ($10,788.04 / mo)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #3: 2026 FICA Taxes & Employer FICA Cost */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 FICA Taxes: $184,500 Social Security Cap, Additional Medicare &amp; Employer FICA Cost
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        FICA payroll taxes fund Social Security and Medicare separately from federal income tax:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Social Security (OASDI — 6.20% up to $184,500):</strong> In 2026, the SSA wage base cap is{' '}
          <strong>$184,500</strong>, limiting employee Social Security tax to <strong>$11,439.00</strong> per year.
          Earnings above $184,500 incur 0% OASDI.
        </li>
        <li>
          <strong>Medicare (1.45% uncapped) + 0.90% Additional Medicare Tax:</strong> Every dollar of W-2 wages is taxed at 1.45%.
          High earners pay an extra <strong>0.90%</strong> employee-only surtax (2.35% total Medicare) on wages exceeding{' '}
          <strong>$200,000</strong> (Single / Head of Household), <strong>$250,000</strong> (Married Filing Jointly), or{' '}
          <strong>$125,000</strong> (Married Filing Separately). At $300,000 Single, Additional Medicare adds $900.00.
        </li>
        <li>
          <strong>Employer FICA Tax Cost:</strong> Your employer matches 6.20% OASDI (up to $184,500) and 1.45% Medicare on all wages,
          but never matches the 0.90% Additional Medicare surtax. That puts mandatory employer FICA at{' '}
          <strong>$7,650.00</strong> on a $100,000 salary, <strong>$15,064.00</strong> on $250,000, and{' '}
          <strong>$15,789.00</strong> on $300,000. Our employer cost readout scopes strictly to{' '}
          <strong>Base Gross + Employer FICA</strong> (FUTA—$42 net federal or higher in credit-reduction states like CA—SUTA, workers’ comp, and benefits are excluded).
        </li>
      </ul>

      {/* H2 #4: Pre-Tax 401(k) & HSA Tax Savings */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        How 2026 Pre-Tax 401(k) &amp; HSA Deductions Lower Federal Tax (Without Changing FICA)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Under IRS Notice 2025-67, employees can defer up to <strong>$24,500</strong> into a traditional 401(k), 403(b), or 457(b) in 2026
        (plus an <strong>$8,000</strong> catch-up at age 50+ or <strong>$11,250</strong> for ages 60–63). One of the most common paycheck surprises
        is that pre-tax 401(k) contributions reduce <strong>federal and state income taxes</strong>, but{' '}
        <strong>do not reduce Social Security or Medicare (FICA)</strong>:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>$100,000 Single (TX) + $10,000 401(k):</strong> Cuts federal income tax by <strong>$2,200.00</strong> (22% bracket),
          while employee FICA stays unchanged at <strong>$7,650.00</strong>.
        </li>
        <li>
          <strong>$100,000 Single (TX) + $24,500 Max 401(k):</strong> Cuts federal income tax by <strong>$5,390.00</strong>,
          while employee FICA stays <strong>$7,650.00</strong>.
        </li>
        <li>
          <strong>Higher Brackets ($150k / $250k / $350k Single):</strong> Maxing a $24,500 401(k) saves{' '}
          <strong>$5,880</strong> (24% bracket), <strong>$7,840</strong> (32% bracket), and <strong>$8,575</strong> (35% bracket) in federal tax alone.
        </li>
      </ul>

      {/* H2 #5: 50 States + DC, Semi-Monthly vs Bi-Weekly & CSV Export */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        50 States + DC, Semi-Monthly (24) vs. Bi-Weekly (26) Paychecks &amp; CSV Export
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        State taxes create huge take-home pay gaps on identical offers. Nine states charge <strong>0% tax on W-2 wages</strong>{' '}
        (Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington, and Wyoming), while progressive states such as{' '}
        <strong>California</strong> (1%–13.3% income tax plus <strong>1.3% uncapped CA SDI</strong>) and <strong>New York</strong> (4%–10.9%)
        significantly reduce net pay. On a $100,000 Single salary, moving from Texas to California lowers annual take-home pay by{' '}
        <strong>$6,627.14</strong> ($5,327.14 state tax + $1,300.00 CA SDI).
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Use the <strong>7 interactive pay-frequency buttons</strong>—Annual (1), Monthly (12), <strong>Semi-Monthly (24)</strong>,{' '}
        <strong>Bi-Weekly (26)</strong>, Weekly (52), Daily (260), and Hourly (2,080)—to match your exact pay cycle. On $100,000 in Texas (Single),
        your net paycheck is <strong>$3,299.17 semi-monthly (24 checks)</strong> versus <strong>$3,045.38 bi-weekly (26 checks)</strong>.
        Below the ledger, the multi-period schedule expands to 9 rows (adding Semi-Annual and Quarterly) with 1-click{' '}
        <strong>CSV payslip export</strong> and print support.
      </p>

      {/* H2 #6: Competitor Comparison, Provenance, Limitations & FAQs */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        US Paycheck Calculator Comparison: KivaroTools vs. SmartAsset, ADP &amp; TimeTrex
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An honest look at how KivaroTools compares with major US paycheck calculators on 2026 rules, reverse gross-up solving, employer FICA, and export tools:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[680px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">SmartAsset Paycheck</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">ADP Salary Calculator</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">TimeTrex Net-to-Gross</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">2026 IRS Brackets &amp; $184,500 OASDI Cap</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Full 7-bracket audit (Single, MFJ, MFS, HOH) + exact $184,500 cap</td>
              <td className="p-3">2026 IRS + ZIP-level local tax &amp; CA/NY/NJ SDI/PFL</td>
              <td className="p-3">All 50 states; summary tax output</td>
              <td className="p-3">2026 IRS Pub 15-T + W-4 + YTD FICA</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">Reverse Net-to-Gross Solver (50 States + DC)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Built-in above the fold with 51-jurisdiction selector &amp; CA 1.3% SDI</td>
              <td className="p-3">Not available (forward-only)</td>
              <td className="p-3">Separate Gross Pay URL</td>
              <td className="p-3">Reverse solver, but no built-in state tax tables</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">Pre-Tax Deductions &amp; 401(k) Savings</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Pre-tax 401(k)/HSA/IRA + instant tax-savings delta (FICA preserved)</td>
              <td className="p-3">Medical, Dental, Vision, 401(k), HSA, FSA &amp; post-tax</td>
              <td className="p-3">401(k) &amp; benefit fields</td>
              <td className="p-3">Basic pre-tax fields + bonus flat rate</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">Employer FICA Cost &amp; CSV Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Employer FICA match included + 1-click CSV payslip &amp; 9-period table</td>
              <td className="p-3">Employee FICA only; no CSV export</td>
              <td className="p-3">Employee FICA only; no CSV export</td>
              <td className="p-3">Employer FICA/FUTA/SUTA + CSV/PDF</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">User Experience</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Zero advisor popups, zero signup gates</td>
              <td className="p-3">Financial advisor lead-gen prompts</td>
              <td className="p-3">B2B payroll sales banners</td>
              <td className="p-3">Clean B2B form (manual state %)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance & Honest Limitations */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Statutory Methodology, Provenance &amp; Known Exclusions
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> US-FED-2026.3</div>
        <div><strong>Tax Year:</strong> 2026 (January 1 – December 31, 2026)</div>
        <div><strong>Primary Sources:</strong> IRS Rev. Proc. 2025-32 (federal brackets &amp; standard deductions), IRS Notice 2025-67 ($24,500 401(k) limit), SSA 2026 Wage Base ($184,500), CA EDD 2026 SDI (1.3% uncapped)</div>
        <div><strong>Last Verified:</strong> 2026-11-30</div>
        <div>
          <strong>Known Scope Limitations:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>Excludes municipal/local income taxes (e.g., NYC resident tax, Yonkers, Philadelphia) and Form W-4 Steps 2–4 adjustments.</li>
            <li>Excludes Schedule A itemized deductions, Alternative Minimum Tax (AMT), and Child Tax Credit / EITC phaseouts.</li>
            <li>Employer cost models Gross + Employer FICA only (excludes FUTA, SUTA, workers’ compensation, and health/401(k) match).</li>
            <li>California (10 brackets + 1.3% SDI), New York (8 brackets), and all 9 zero-tax states are modeled directly; other progressive states (such as OR, NJ, MN, VA, DC) use single statutory flat or median rates for quick planning estimates.</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (2026 US Salary &amp; Paycheck Tax)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {US_SALARY_FAQS.map((faq, index) => (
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

      {/* Verified Internal Links Only */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Financial &amp; International Salary Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/contractor-vs-employee-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            1099 Contractor vs. W-2 Employee
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Compound Interest &amp; 401(k) Growth
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Mortgage Payment Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Canada Salary Calculator (CRA)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            UK Salary Calculator (HMRC)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Australia Salary Calculator (ATO)
          </Link>
          <Link
            href="/finance/salary-calculator/india"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            India Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/pakistan"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Pakistan Salary Calculator (FBR)
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 hover:underline font-medium"
          >
            Report a Tax-Year Rate Update
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator is designed for individual financial planning and gross-to-net estimation under 2026 IRS, SSA, and state baseline rules. Actual payroll withholding can differ based on Form W-4 elections, local/city income taxes, pre-tax health premiums, and personal tax credits. It does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}