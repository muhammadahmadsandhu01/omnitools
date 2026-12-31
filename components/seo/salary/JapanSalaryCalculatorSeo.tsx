import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const JAPAN_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What changed in Japan’s 2026 income tax deductions (Basic Deduction & EID)?',
    answer:
      'For the 2026 (Reiwa 8) and 2027 tax years, Japan raised the minimum Employment Income Deduction (Kyuyo Shotoku Kojo) from ¥550,000 to ¥740,000 for salaries up to ¥2,200,000 (the cap remains ¥1,950,000 above ¥8,500,000). The National Basic Deduction (Kiso Kojo) also moved from a flat ¥480,000 to a tiered schedule based on total income: ¥1,040,000 up to ¥4,890,000; ¥670,000 up to ¥6,550,000; and ¥620,000 up to ¥23,500,000 (phasing down to ¥0 above ¥25,000,000). Local Resident Tax basic deduction remains ¥430,000.',
  },
  {
    question: 'How much is an 8 million yen salary after tax in Japan in 2026?',
    answer:
      'For a single resident under age 40 in Tokyo (Year 2+ steady state) earning ¥8,000,000 gross in 2026, Employee Shakai Hoken is ¥1,156,900 (capped at the ¥650,000/month pension ceiling), National Income Tax plus the 2.1% Reconstruction Surtax is ¥436,069, and 10% Local Resident Tax (including the ¥5,000 per-capita/Forest Environment Tax) is ¥456,300. That leaves ¥5,950,731 per year (¥495,894 per month, or 74.4% take-home pay). In your first year in Japan before Resident Tax billing begins, annual take-home pay is ¥6,407,031.',
  },
  {
    question: 'Do first-year foreign employees pay Resident Tax (Juminzei) in Japan?',
    answer:
      'No. Local Resident Tax (10% of taxable income plus the ¥5,000 per-capita equalization and Forest Environment Tax) is assessed on prior-year Japan-source income for residents registered on January 1 and withheld starting in June of Year 2. Use the Resident Tax dropdown above to toggle between First Year in Japan (¥0 Juminzei) and Year 2+ steady-state take-home pay.',
  },
  {
    question: 'What are Tokyo’s FY 2026 Shakai Hoken rates, ceilings, and the April 2026 Child Support Levy?',
    answer:
      'Under age 40 in Tokyo (Kyokai Kenpo), employee social insurance totals 14.69% below the statutory caps: 4.925% Health Insurance (Tokyo March 2026 rate), 0.115% Child and Childcare Support Levy (new from April 2026), 9.15% Employees’ Pension Insurance (Kosei Nenkin), and 0.50% Employment Insurance (FY 2026 general business rate). Pension caps at ¥650,000/month standard remuneration (¥713,700/year employee max) and Health/Child Levy cap at ¥1,390,000/month. Employees aged 40–64 pay an additional 0.81% Nursing Care Insurance (Kaigo Hoken).',
  },
  {
    question: 'Are iDeCo and NISA contributions both tax-deductible, and does iDeCo reduce Shakai Hoken?',
    answer:
      'iDeCo (individual defined contribution pension) contributions are 100% deductible from National Income Tax and Local Resident Tax, but they never reduce Shakai Hoken social insurance premiums (which are calculated on contractual gross pay). NISA is funded with after-tax yen and is NOT deductible from salary income—it only shields investment gains and dividends from capital gains tax.',
  },
  {
    question: 'How much does a Japanese employee cost an employer in 2026 (Total Cost of Employment)?',
    answer:
      'For a Tokyo office employee under age 40, mandatory employer social insurance adds roughly 15.70% above gross salary up to the monthly ceilings: 4.925% Health, 0.115% Child Support Levy, 9.15% Pension (capped at ¥650,000/month), 0.36% employer-only Child-Rearing Contribution (capped at ¥650,000/month), 0.85% Employment Insurance, and ~0.30% office Workers’ Accident Insurance (Rosai Hoken). For an ¥8,000,000 salary, Total Employer Cost is ¥9,236,980.',
  },
  {
    question: 'How does the Reverse Net-to-Gross (Tedori to Gakumen) salary solver work?',
    answer:
      'Open the Reverse Net-to-Gross Goal Solver inside the results suite and enter your target take-home pay (for example, ¥500,000/month or ¥6,000,000/year). The calculator runs a 60-iteration bisection over the exact 2026 NTA brackets, tiered Basic Deduction, capped Shakai Hoken, and 10% Juminzei to find the required gross salary—¥8,071,480/year (¥672,623/month) for a ¥500,000/month net target in Tokyo (under 40, Year 2+).',
  },
  {
    question: 'How does the calculator convert hourly, daily, weekly, biweekly, monthly, and annual pay in Japan?',
    answer:
      'You can enter gross pay in 6 input frequencies—Annual (1), Monthly (12), Biweekly (26), Weekly (52), Daily (260 working days), or Hourly (2,080 working hours)—and inspect a synchronized 9-row pay schedule matrix (including Semi-Monthly and Quarterly) with 1-click RFC-4180 CSV payslip export.',
  },
  {
    question: 'When do Japan’s income tax and social insurance rates change each year?',
    answer:
      'National income tax follows the 1 January – 31 December calendar year (note that on 1 January 2027, the 2.1% Reconstruction Surtax is legislated to shift to a 1.1% reconstruction surtax plus a 1% defence surtax). Kyokai Kenpo health and Kaigo Hoken rates update in March, and MHLW Employment Insurance rates update on 1 April.',
  },
];

export default function JapanSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: JAPAN_SALARY_FAQS.map((faq) => ({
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
      {/* FAQ Schema (100% matched to visible FAQ items below) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Japan Salary Calculator 2026 (JPY Tedori, NTA Tax, Shakai Hoken &amp; Employer Cost)
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Estimate your true 2026 Japan take-home pay (<strong>Tedori / 手取り</strong>) from gross compensation (<strong>Gakumen / 額面</strong>) in Japanese Yen (¥). This updated <strong>Reiwa 8 (2026)</strong> payroll engine combines the National Tax Agency&apos;s 2026 tiered Basic Deduction and ¥740,000 minimum Employment Income Deduction, 7 progressive <strong>Shotokuzei</strong> brackets plus the 2.1% Reconstruction Surtax, 10% <strong>Juminzei</strong> Resident Tax (with a First-Year expat toggle), FY 2026 capped Tokyo <strong>Shakai Hoken</strong> (including the April 2026 0.115% Child Support Levy and optional Age 40–64 <strong>Kaigo Hoken</strong>), tax-only <strong>iDeCo</strong> relief, an inline reverse net-to-gross solver, total employer payroll cost, and free CSV payslip export.
      </p>

      {/* H2 #1: 2026 NTA Income Tax, Surtax & Resident Tax */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 NTA Income Tax (Shotokuzei), 2.1% Surtax &amp; 10% Resident Tax (Juminzei)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Japan&apos;s 2025–2026 tax reforms introduced the largest personal deduction expansion in three decades. Under{' '}
        <a
          href="https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/302_en.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          NTA 2026 Deduction Pamphlet (302_en)
        </a>{' '}
        and{' '}
        <a
          href="https://taxsummaries.pwc.com/japan/individual/deductions"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          PwC Worldwide Tax Summaries (Japan 2026)
        </a>
        , taxable salary income is computed in four sequential steps:
      </p>
      <ol className="list-decimal pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>2026 Employment Income Deduction (給与所得控除):</strong> Automatically deducted from gross salary—minimum <strong>¥740,000</strong> for salaries up to ¥2,200,000 (up from ¥550,000 pre-2025), scaling by statutory formula up to the <strong>¥1,950,000</strong> ceiling above ¥8,500,000.
        </li>
        <li>
          <strong>Social Insurance Deduction (社会保険料控除):</strong> 100% of employee Shakai Hoken contributions are deducted before calculating both National Income Tax and Local Resident Tax.
        </li>
        <li>
          <strong>2026 Tiered National Basic Deduction (基礎控除):</strong> Based on total income after EID, residents receive <strong>¥1,040,000</strong> (≤¥4.89M), <strong>¥670,000</strong> (≤¥6.55M), or <strong>¥620,000</strong> (≤¥23.5M), phasing down to ¥0 above ¥25M. Together with the ¥740,000 EID floor, a salary-only earner pays ¥0 national income tax up to <strong>¥1,780,000</strong>.
        </li>
        <li>
          <strong>7 Progressive NTA Brackets + 2.1% Surtax &amp; 10% Juminzei:</strong> National taxable income (truncated to the nearest ¥1,000) is taxed at 5%, 10%, 20%, 23%, 33%, 40%, and 45%, plus the 2.1% Special Reconstruction Income Tax (per{' '}
          <a
            href="https://taxsummaries.pwc.com/japan/individual/taxes-on-personal-income"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            PwC Japan Personal Income Taxes
          </a>
          ). Local Resident Tax applies a flat <strong>10%</strong> (6% municipal + 4% prefectural) using the unchanged <strong>¥430,000</strong> basic deduction, plus <strong>¥5,000</strong> (¥4,000 per-capita equalization + ¥1,000 National Forest Environment Tax).
        </li>
      </ol>

      {/* Worked Examples Table (Exact Engine Output) */}
      <h3 className="text-lg font-bold tracking-tight mt-6 mb-3 text-slate-900 dark:text-white">
        2026 Japan Take-Home Pay (Tedori) &amp; Employer Cost Benchmarks (Tokyo, Under 40, Year 2+)
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
        Every row below is computed directly by this calculator&apos;s <code>JP-NTA-2026.2</code> engine assuming a single resident under age 40 in Tokyo with ¥0 iDeCo and steady-state Year 2+ Resident Tax.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-4 not-prose">
        <table className="w-full min-w-[740px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Shakai Hoken (Capped)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">National Tax + 2.1%</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Resident Tax (10%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net (Tedori)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥4,000,000</td>
              <td className="p-3">¥587,600</td>
              <td className="p-3">¥57,789</td>
              <td className="p-3">¥179,200</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥3,175,411 (79.4%)</td>
              <td className="p-3">¥264,618</td>
              <td className="p-3">¥4,628,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥6,000,000</td>
              <td className="p-3">¥881,400</td>
              <td className="p-3">¥149,372</td>
              <td className="p-3">¥309,800</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥4,659,428 (77.7%)</td>
              <td className="p-3">¥388,286</td>
              <td className="p-3">¥6,942,000</td>
            </tr>
            <tr className="bg-blue-50/30 dark:bg-blue-950/20">
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥8,000,000</td>
              <td className="p-3">¥1,156,900</td>
              <td className="p-3">¥436,069</td>
              <td className="p-3">¥456,300</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥5,950,731 (74.4%)</td>
              <td className="p-3">¥495,894</td>
              <td className="p-3">¥9,236,980</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥10,000,000</td>
              <td className="p-3">¥1,267,700</td>
              <td className="p-3">¥821,803</td>
              <td className="p-3">¥640,200</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥7,270,297 (72.7%)</td>
              <td className="p-3">¥605,858</td>
              <td className="p-3">¥11,360,780</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥12,000,000</td>
              <td className="p-3">¥1,378,500</td>
              <td className="p-3">¥1,241,260</td>
              <td className="p-3">¥829,100</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥8,551,140 (71.3%)</td>
              <td className="p-3">¥712,595</td>
              <td className="p-3">¥13,484,580</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥15,000,000</td>
              <td className="p-3">¥1,544,700</td>
              <td className="p-3">¥2,099,227</td>
              <td className="p-3">¥1,112,500</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥10,243,573 (68.3%)</td>
              <td className="p-3">¥853,631</td>
              <td className="p-3">¥16,670,280</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">¥20,000,000</td>
              <td className="p-3">¥1,654,372</td>
              <td className="p-3">¥3,746,815</td>
              <td className="p-3">¥1,601,500</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">¥12,997,313 (65.0%)</td>
              <td className="p-3">¥1,083,109</td>
              <td className="p-3">¥21,812,452</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #2: Reverse Net-to-Gross Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross (Tedori to Gakumen) Salary Calculator Japan 2026
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Negotiating a Tokyo job offer in net monthly yen? Use the built-in <strong>Reverse Net-to-Gross Solver</strong> inside the results suite to convert any target <em>Tedori</em> take-home salary into the required gross (<em>Gakumen</em>) package. For example, to clear exactly <strong>¥500,000/month net (¥6,000,000/year)</strong> in Tokyo (under 40, Year 2+ resident), you need a gross salary of <strong>¥8,071,480/year (¥672,623/month)</strong>—generating ¥448,321 in National Tax, ¥462,300 in Resident Tax, ¥1,160,859 in Employee Shakai Hoken, and a Total Employer Cost of <strong>¥9,312,884</strong>.
      </p>

      {/* H2 #3: FY 2026 Capped Shakai Hoken & Employer Cost */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        FY 2026 Capped Shakai Hoken &amp; Total Employer Payroll Cost
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Unlike simplified flat-percentage tools that overstate social insurance on high salaries by over ¥1.3 million at ¥20M, this calculator applies the exact FY 2026 Tokyo Kyokai Kenpo rates and statutory monthly ceilings verified against{' '}
        <a
          href="https://www.teamed.global/country-hiring-guides/japan/tax-and-payroll"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Teamed.Global Japan Payroll 2026
        </a>{' '}
        and{' '}
        <a
          href="https://slasify.com/en/blog/employer-contribution-in-japan"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Slasify FY 2026 Social Insurance Rates
        </a>
        :
      </p>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Health Insurance (Kenko Hoken — Tokyo):</strong> 4.925% employee / 4.925% employer (9.85% total from March 2026), capped at <strong>¥1,390,000/month</strong> standard remuneration.
        </li>
        <li>
          <strong>Child &amp; Childcare Support Levy (April 2026):</strong> New statutory 0.115% employee / 0.115% employer (0.23% total), collected on the same ¥1,390,000/month health ceiling.
        </li>
        <li>
          <strong>Nursing Care Insurance (Kaigo Hoken, Age 40–64):</strong> Optional toggle adds 0.81% employee / 0.81% employer (1.62% total from March 2026), capped at ¥1,390,000/month.
        </li>
        <li>
          <strong>Employees&apos; Pension (Kosei Nenkin):</strong> Fixed 9.15% employee / 9.15% employer (18.30% total), capped at <strong>¥650,000/month</strong> (¥713,700/year employee maximum).
        </li>
        <li>
          <strong>Employment Insurance (Koyo Hoken, April 2026):</strong> 0.50% employee / 0.85% employer (general business, uncapped), plus employer-only <strong>0.36%</strong> Child-Rearing Contribution (pension ceiling) and ~<strong>0.30%</strong> office Workers&apos; Accident Insurance—bringing total Tokyo office employer social cost to ~15.70% below the pension cap.
        </li>
      </ul>

      {/* H2 #4: iDeCo Tax Deduction */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        iDeCo Tax-Deductible Retirement Savings (Why NISA Is Excluded)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Expand the collapsible <strong>Annual iDeCo / Tax-Deductible Contributions</strong> drawer to model how voluntary iDeCo pension contributions lower your Japanese tax bill. Under Japanese tax law, iDeCo reduces <strong>National Income Tax and Local Resident Tax only</strong>—it never reduces Shakai Hoken. For example, contributing <strong>¥276,000/year</strong> (¥23,000/month) on an ¥8,000,000 Tokyo salary leaves Shakai Hoken unchanged at ¥1,156,900 while cutting your combined annual tax by <strong>¥83,959</strong> (¥56,359 National Tax + ¥27,600 Resident Tax). By contrast, NISA is funded with after-tax yen and does not reduce salary tax, while Furusato Nozei functions as a resident-tax credit rather than a payroll deduction.
      </p>

      {/* H2 #5: Multi-Period Schedules & CSV Export */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Hourly-to-Annual, Daily Rate &amp; 9-Schedule Pay Breakdown With CSV Export
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Whether you receive an annual package, monthly JPY base, daily contractor rate (260 working days), or hourly wage (2,080 hours), select any of the <strong>6 input frequencies</strong> (Annual, Monthly, Biweekly, Weekly, Daily, Hourly) to view a synchronized <strong>9-period payroll schedule</strong>. Click <strong>Export CSV Payslip</strong> in the ledger (or the full schedule export in the insights suite) to download a formula-safe RFC-4180 CSV file locally with zero signup.
      </p>

      {/* H2 #6: Competitor Comparison Table */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Japan Salary Calculator Comparison: KivaroTools vs. Japan Dev, SaiyouTeam &amp; JapanTaxCalculator
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is how KivaroTools compares against leading English-language Japan take-home pay and payroll calculators for 2026:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Capability / FY 2026 Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://japan-dev.com/tools/japan-take-home-pay-calculator" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">Japan Dev</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://www.saiyouteam.com/en/playbook/hr-operations/payroll-calculator/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">SaiyouTeam</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://japantaxcalculator.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">JapanTaxCalculator.com</a>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 NTA Reform (¥740k EID &amp; Tiered Basic)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (2026 Reiwa 8)</td>
              <td className="p-3">Yes (2026)</td>
              <td className="p-3">Yes (FY 2026)</td>
              <td className="p-3">Legacy pre-2025 rates</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">FY 2026 Capped Shakai Hoken + 0.115% Child Levy</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Tokyo + Age 40–64 toggle</td>
              <td className="p-3">Yes (40–64 included)</td>
              <td className="p-3">Yes (47 prefectures)</td>
              <td className="p-3">Flat 14.75% (0.6% EI)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Year-1 Resident Tax (¥0 Juminzei) Toggle</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">iDeCo Tax-Only Deduction Modeling</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Tax-only, SH intact)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross (Tedori → Gakumen)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (60-step bisection)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Total Employer Payroll Cost (CTC)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Itemized Tokyo CTC)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Multi-Period (Hourly/Daily) &amp; CSV Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">6 in / 9 out + Free CSV</td>
              <td className="p-3">Annual / Monthly only</td>
              <td className="p-3">Annual / Monthly (PDF)</td>
              <td className="p-3">Annual only, no CSV</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Boundaries &amp; Sources
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> JP-NTA-2026.2</div>
        <div><strong>Source Authorities:</strong> National Tax Agency (NTA) &amp; Ministry of Health, Labour and Welfare (MHLW) / Kyokai Kenpo</div>
        <div><strong>Active Tax Year:</strong> 2026 (Reiwa 8 — 1 January 2026 – 31 December 2026; FY 2026 Shakai Hoken)</div>
        <div><strong>Last Verified:</strong> 2026-12-01</div>
        <div>
          <strong>Known Scope Boundaries:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>Uses the Tokyo FY 2026 Kyokai Kenpo health insurance rate (4.925% each) rather than all 47 prefectural tables (which span 9.21% to 10.55% total) or private Kumiai Kenpo societies.</li>
            <li>Applies exact monthly ceilings (¥650,000/mo Pension; ¥1,390,000/mo Health) rather than discrete standard monthly remuneration grade steps or separate bonus caps.</li>
            <li>Excludes Spouse Deduction (Haigusha Kojo), Dependent Deductions (Fuyo Kojo), Mortgage Credits, Furusato Nozei resident-tax credits, and non-resident flat 20.42% withholding.</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (Japan 2026 Income Tax &amp; Shakai Hoken)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {JAPAN_SALARY_FAQS.map((faq, index) => (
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

      {/* Related Calculators & Internal Links (APAC Expat Comparison + Verified Siblings) */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
          Compare Japan Offers Against Regional &amp; Global Markets
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Evaluating a Tokyo job offer against Singapore, India, South Korea, or Western markets? Compare post-tax take-home pay across our verified 2026 country calculators:
        </p>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator (IRAS)
          </Link>
          <Link
            href="/finance/salary-calculator/india"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            India Salary Calculator (115BAC)
          </Link>
          <Link
            href="/finance/salary-calculator/south-korea"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            South Korea Salary Calculator (NTS)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Australia Salary Calculator (ATO)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC)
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
            Compound Interest Calculator
          </Link>
        </div>
      </div>

      {/* YMYL Accuracy Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
        <strong>Accuracy &amp; Tax Planning Notice:</strong> This calculator is designed for individual financial planning and gross-to-net estimation under 2026 (Reiwa 8) NTA and Tokyo FY 2026 Kyokai Kenpo rules. Actual payroll withholding and year-end adjustments (<em>Nenmatsu Chosei</em>) vary by prefecture, insurer grade tables, bonus structure, dependents, and filing status. It does not constitute formal tax, accounting, or legal advice—consult a licensed Japanese tax accountant (<em>zeirishi</em>) for official filings. Notice a rate update?{' '}
        <Link href="/contact" className="font-semibold underline">
          Let us know via Contact
        </Link>
        .
      </div>
    </article>
  );
}