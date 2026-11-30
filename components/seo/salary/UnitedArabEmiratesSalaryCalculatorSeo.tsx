import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const UAE_SALARY_FAQS: FaqItem[] = [
  {
    question: 'Do expats pay personal income tax or social security in Dubai or the UAE in 2026?',
    answer:
      'No. Employment salaries, bonuses, and allowances carry 0% personal income tax and 0% GPSSA social security for non-GCC expatriates. Full-time private-sector expats instead accrue employer-funded End-of-Service Gratuity (or DIFC DEWS / MOHRE Savings Scheme) and subscribe to mandatory ILOE unemployment insurance.',
  },
  {
    question: 'How do GPSSA pension rates differ for UAE Nationals hired before vs. after 31 October 2023?',
    answer:
      'Under Federal Law No. 7 of 1999 (pre-31 Oct 2023 registrants), Emiratis contribute 5% and private-sector employers pay 12.5% (+2.5% government), capped at AED 50,000/month (AED 600,000/year). Under Federal Decree-Law No. 57 of 2023 (new entrants from 31 Oct 2023), Emiratis pay 11% and private employers pay 15% (with 2.5% government relief below AED 20,000/month, reducing employer cost to 12.5%), capped at AED 70,000/month (AED 840,000/year).',
  },
  {
    question: 'How is UAE End-of-Service Gratuity calculated — and why does it use basic salary only?',
    answer:
      'Under Article 51 of Federal Decree-Law No. 33 of 2021, eligible expatriate employees with at least 1 year of continuous service accrue 21 calendar days of basic salary per year (~5.7534%/year) for the first 5 years and 30 calendar days per year (~8.2192%/year) thereafter, capped at 2 years of total wage. Housing, transport, and other allowances are excluded. Gratuity is employer-funded and never deducted from monthly take-home pay.',
  },
  {
    question: 'What is ILOE unemployment insurance and how much does it cost?',
    answer:
      'Involuntary Loss of Employment (ILOE) is mandatory job-loss insurance for UAE federal and private-sector employees. Category A (basic salary up to AED 16,000/month) costs AED 5/month + 5% VAT, and Category B (basic salary above AED 16,000/month) costs AED 10/month + 5% VAT. Failure to subscribe carries an AED 400 fine.',
  },
  {
    question: 'What are the main components of a UAE salary package?',
    answer:
      'A standard Dubai or UAE employment package is split into Basic Salary (typically 50%–60% of total pay, used to calculate MOHRE gratuity and statutory overtime) plus Housing, Transport, and Other Allowances (40%–50%). Use the Basic Salary Split slider in the calculator to match your offer letter.',
  },
  {
    question: 'How do employers calculate daily and hourly pay in Dubai — 30 days or 260 working days?',
    answer:
      'Under Article 67 of UAE Labour Law, statutory pro-rata pay and unpaid leave deductions divide monthly salary by 30 calendar days (and overtime hourly rates use Basic Monthly Salary ÷ 30 ÷ 8). By contrast, annual-to-workday estimators normalize annual salary across 260 weekdays and 2,080 standard annual hours.',
  },
  {
    question: 'Does the 9% UAE Corporate Tax or 5% VAT reduce my personal paycheck?',
    answer:
      'No. The 9% federal Corporate Tax applies only to business taxable profits exceeding AED 375,000, and 5% Value Added Tax (VAT) is a point-of-sale consumption tax on goods and services. Neither tax is withheld from individual employment salaries.',
  },
  {
    question: 'If Dubai has 0% income tax, what costs still reduce my real spending power?',
    answer:
      'While payroll income tax is 0%, residents still budget for 5% VAT on purchases, Dubai’s 5% municipal housing fee (billed monthly through DEWA utility statements based on annual rent), mandatory ILOE insurance (AED 5–10/month + VAT), and any home-country tax filing obligations (such as US citizens reporting worldwide income).',
  },
  {
    question: 'What is the net take-home pay on AED 20,000/month for an expat vs. an Emirati national?',
    answer:
      'On an AED 20,000/month (AED 240,000/year) package with no voluntary DEWS deduction, an expatriate takes home AED 20,000/month (100%). A UAE National takes home AED 19,000/month under pre-Oct 2023 5% GPSSA (Law 7/1999), or AED 17,800/month under post-Oct 2023 11% GPSSA (Decree-Law 57/2023).',
  },
  {
    question: 'What gross salary does a UAE National need to take home AED 20,000 per month?',
    answer:
      'Using the built-in Reverse Net-to-Gross Solver, taking home AED 20,000/month net requires AED 21,052.63/month (AED 252,631.58/year) gross under pre-Oct 2023 5% GPSSA, or AED 22,471.91/month (AED 269,662.92/year) gross under post-Oct 2023 11% GPSSA.',
  },
  {
    question: 'Are Abu Dhabi and Sharjah Emirati employees covered by GPSSA?',
    answer:
      'No. Emirati employees in Abu Dhabi are covered by the Abu Dhabi Pension Fund (ADPF, with an AED 100,000/month cap for new entrants), and Sharjah Emiratis are covered by the Sharjah Social Security Fund (SSF). Both operate separate rules from the federal GPSSA scheme modeled here.',
  },
  {
    question: 'How does the AED 3.6725 USD peg affect comparing offers, and can I export to CSV?',
    answer:
      'The UAE Dirham (AED) is officially pegged at 3.6725 AED per 1 USD, keeping international USD-to-AED offer comparisons stable. Both the 9-period compensation schedule and the annual payroll waterfall export directly to CSV in one click with no signup.',
  },
];

export default function UnitedArabEmiratesSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: UAE_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 UAE & Dubai Net Take-Home Pay, GPSSA Pension & Employer Cost',
    description:
      'Step-by-step guide to calculating gross-to-net salary in AED, Expat MOHRE basic-salary gratuity accrual, UAE National GPSSA deductions (Law 7/1999 & Decree-Law 57/2023), and reverse net-to-gross targets.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary in AED and Input Frequency',
        text: 'Type your contractual gross pay in AED and choose one of 6 input frequencies (Annual, Monthly, Biweekly, Weekly, Daily, or Hourly), or select a quick AED preset.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select Expatriate or UAE National GPSSA Tier',
        text: 'Choose Expatriate (0% PIT, 0% GPSSA) and adjust your Basic Salary Split slider (default 60%) for MOHRE gratuity, or choose UAE National and pick Pre-31 Oct 2023 (5%) or Post-31 Oct 2023 (11% Decree-Law 57/2023).',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Add Optional Voluntary Savings / DIFC DEWS & Inspect 9 Pay Periods',
        text: 'Optionally enter annual voluntary savings or DEWS contributions (deducted from net pay without reducing statutory GPSSA) and review the 9-period compensation schedule and employer cost ledger.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Reverse-Solve Target Net Pay or Export CSV Payslip',
        text: 'Use the Reverse Net-to-Gross Solver to find the required gross salary for a target AED net paycheck, or click Export CSV Payslip to download your 2026 breakdown.',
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

      {/* H2 #1: 0% PIT, Expat vs UAE/GCC Nationals */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        UAE 0% Personal Income Tax: Expatriates vs. UAE &amp; GCC Nationals (2026)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Whether you are evaluating a new job offer with a <strong>Dubai take-home pay calculator</strong> or checking your monthly budget with a <strong>UAE take-home pay calculator</strong>, the starting rule for 2026 is straightforward: the United Arab Emirates levies <strong>0% personal income tax (PIT)</strong> on individual employment wages, bonuses, and allowances across Dubai, Abu Dhabi, Sharjah, and the Northern Emirates.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        When people search for a <strong>UAE salary after tax calculator</strong> or <strong>Dubai salary calculator 2026 AED</strong>, confusion usually comes from two non-payroll taxes. First, the UAE’s <strong>9% Corporate Tax</strong> applies strictly to business taxable profits exceeding AED 375,000—never to salaried employment wages. Second, <strong>5% VAT</strong> is a point-of-sale consumption tax rather than a paycheck deduction. For a <strong>UAE gross-to-net salary calculator</strong>, the only mandatory federal payroll deduction applies to eligible <strong>UAE Nationals</strong> enrolled in the General Pension and Social Security Authority (GPSSA). Non-UAE GCC nationals working in the UAE contribute at their home-country pension rates under the GCC Insurance Protection Extension Program rather than flat UAE rates.
      </p>

      {/* H2 #2: GPSSA Law 7/1999 vs Decree-Law 57/2023 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        GPSSA Pension Rules: Law 7/1999 (5%/12.5%) vs. Decree-Law 57/2023 (11%/15%)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Using a <strong>UAE national GPSSA pension salary calculator</strong> requires checking one critical date: whether the Emirati employee was first insured with GPSSA before or on/after <strong>31 October 2023</strong>. Our <strong>UAE national salary calculator</strong> and <strong>GPSSA pension deduction calculator</strong> model both active federal GPSSA contribution tiers and enforces the exact <strong>GPSSA maximum salary cap (AED 50,000 vs. AED 70,000/month)</strong> for private-sector employers:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[600px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">GPSSA Private-Sector Tier</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly / Annual Cap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Federal Law No. 7 of 1999 (Pre-31 Oct 2023)
              </td>
              <td className="p-3 tabular-nums">5.0%</td>
              <td className="p-3 tabular-nums">12.5% (+2.5% govt)</td>
              <td className="p-3 tabular-nums">AED 50,000/mo (AED 600,000/yr)</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Federal Decree-Law No. 57 of 2023 (Post-31 Oct 2023)
              </td>
              <td className="p-3 tabular-nums">11.0%</td>
              <td className="p-3 tabular-nums">15.0% (12.5% if &lt; AED 20k/mo*)</td>
              <td className="p-3 tabular-nums">AED 70,000/mo (AED 840,000/yr)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        *Under Federal Decree-Law No. 57 of 2023, the UAE federal government covers 2.5% of the private employer’s 15% contribution for eligible Emirati employees earning strictly below AED 20,000/month, reducing the net private-sector employer cost to 12.5%. Above the monthly cap (AED 50,000 or AED 70,000), no additional GPSSA deduction applies.
      </p>

      {/* H2 #3: Employer Cost & Verified 2026 Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        UAE Employer Cost: Expat Basic-Salary Gratuity (21/365) vs. Emirati GPSSA
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        For HR teams using a <strong>UAE employer cost calculator</strong> to compare <strong>UAE employer cost (expat vs. Emirati)</strong>—or job seekers running an <strong>expat vs. Emirati UAE salary calculator</strong> check on a <strong>10,000 AED salary in Dubai take-home</strong> benchmark, expatriate gratuity and Emirati pension must never be mixed. Under Article 51 of Federal Decree-Law No. 33 of 2021 (MOHRE), an expatriate’s employer-funded End-of-Service Gratuity accrues at <strong>21 calendar days of Basic Salary per year</strong> (21/365 ≈ 5.7534%) during years 1–5—excluding housing and transport allowances.
      </p>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        The table below is verified directly against our 2026 calculator engine assuming a standard <strong>60% Basic / 40% Allowances</strong> package split for expatriates and zero voluntary DEWS deductions:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Gross Salary (Monthly / Annual)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Expat Net (100%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Expat Employer Cost (60% Basic EOSB)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Emirati Law 7/1999 (Net / Employer Cost)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Emirati Law 57/2023 (Net / Employer Cost)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">AED 10,000/mo<br /><span className="text-xs font-normal text-slate-500">AED 120,000/yr</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">AED 120,000</td>
              <td className="p-3">AED 124,142<br /><span className="text-xs text-slate-500">(+AED 4,142 gratuity)</span></td>
              <td className="p-3">AED 114,000 net<br /><span className="text-xs text-slate-500">AED 135,000 cost</span></td>
              <td className="p-3">AED 106,800 net<br /><span className="text-xs text-slate-500">AED 135,000* cost</span></td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">AED 20,000/mo<br /><span className="text-xs font-normal text-slate-500">AED 240,000/yr</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">AED 240,000</td>
              <td className="p-3">AED 248,285<br /><span className="text-xs text-slate-500">(+AED 8,285 gratuity)</span></td>
              <td className="p-3">AED 228,000 net<br /><span className="text-xs text-slate-500">AED 270,000 cost</span></td>
              <td className="p-3">AED 213,600 net<br /><span className="text-xs text-slate-500">AED 276,000 cost</span></td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">AED 35,000/mo<br /><span className="text-xs font-normal text-slate-500">AED 420,000/yr</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">AED 420,000</td>
              <td className="p-3">AED 434,499<br /><span className="text-xs text-slate-500">(+AED 14,499 gratuity)</span></td>
              <td className="p-3">AED 399,000 net<br /><span className="text-xs text-slate-500">AED 472,500 cost</span></td>
              <td className="p-3">AED 373,800 net<br /><span className="text-xs text-slate-500">AED 483,000 cost</span></td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">AED 60,000/mo<br /><span className="text-xs font-normal text-slate-500">AED 720,000/yr</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">AED 720,000</td>
              <td className="p-3">AED 744,855<br /><span className="text-xs text-slate-500">(+AED 24,855 gratuity)</span></td>
              <td className="p-3">AED 690,000 net<br /><span className="text-xs text-slate-500">AED 795,000 (50k cap)</span></td>
              <td className="p-3">AED 640,800 net<br /><span className="text-xs text-slate-500">AED 828,000 cost</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        *At AED 10,000/month (&lt; AED 20,000/month), Federal Decree-Law No. 57/2023 applies the 2.5% government employer-share subsidy, lowering the private employer contribution from 15% to 12.5% (AED 135,000/year total cost). At AED 60,000/month, Law 7/1999 caps GPSSA at AED 50,000/month (-AED 30,000 employee / +AED 75,000 employer), while Law 57/2023 caps at AED 70,000/month.
      </p>

      {/* H2 #4: Pay Periods (30-Day vs 260-Day) & CSV Export */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Convert Dubai Monthly AED Salary Across Pay Periods (30-Day vs. 260-Day) &amp; CSV
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Most UAE offer letters quote monthly packages in AED, while international candidates often compare them using a <strong>Dubai salary converter (monthly to annual)</strong>, a <strong>UAE salary calculator monthly to annual</strong>, or a <strong>Dubai monthly to hourly daily wage calculator</strong>. Our calculator accepts <strong>6 input frequencies</strong> (Annual, Monthly, Biweekly, Weekly, Daily, and Hourly) and automatically generates a synchronized <strong>9-period compensation schedule</strong> (Annual, Semi-Annual, Quarterly, Monthly, Semi-Monthly, Biweekly, Weekly, Daily, and Hourly) plus a 1-click <strong>UAE payslip calculator CSV</strong> download.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        <strong>30-Day Legal Month vs. 260-Workday Normalization:</strong> For annual-to-workday comparisons in our <strong>UAE hourly to salary calculator AED</strong> schedule, annual pay is divided by <strong>260 weekdays</strong> (52 weeks × 5 days) and <strong>2,080 standard annual hours</strong>. Keep in mind that under Article 67 of UAE Labour Law, HR departments calculate statutory pro-rata pay and unpaid leave deductions using a <strong>30-day calendar month</strong> (Monthly Salary ÷ 30), and statutory overtime hourly rates using <strong>Basic Monthly Salary ÷ 30 ÷ 8</strong>.
      </p>

      {/* H2 #5: Reverse Net-to-Gross Solver & Voluntary Savings (DEWS) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Solver &amp; Voluntary Savings (DEWS) for UAE Packages
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Because expatriates pay 0% income tax and 0% GPSSA, an expat’s gross salary equals their net take-home pay unless they make voluntary workplace savings contributions. However, a <strong>UAE net-to-gross salary calculator AED</strong> and <strong>UAE reverse salary calculator GPSSA</strong> becomes essential for two groups:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>UAE Nationals Negotiating Net Targets:</strong> To take home exactly <strong>AED 20,000/month net</strong>, our built-in Reverse Net-to-Gross Solver calculates a required gross salary of <strong>AED 21,052.63/month (AED 252,631.58/year)</strong> under pre-Oct 2023 5% GPSSA, or <strong>AED 22,471.91/month (AED 269,662.92/year)</strong> under post-Oct 2023 11% GPSSA.
        </li>
        <li>
          <strong>Voluntary Savings &amp; DIFC DEWS Contributors:</strong> If you contribute to the DIFC Employee Workplace Savings (DEWS) plan or a voluntary payroll savings scheme, open the optional savings drawer to deduct your annual contribution from net take-home pay. Statutory GPSSA contributions are always calculated on contractual gross pensionable salary and are never reduced by voluntary DEWS top-ups.
        </li>
      </ul>

      {/* H2 #6: 2026 Competitor Comparison Table */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 UAE Salary Calculator Comparison: KivaroTools vs. Payslip.ae, Bayzat, Expatica &amp; Salary.ae
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is how KivaroTools compares against leading UAE and Dubai salary calculators audited in 2026 across GPSSA statutory tiers, Basic Salary gratuity modeling, reverse solving, and export workflows:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Capability / Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Payslip.ae (BGA)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Bayzat HR Tools</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Expatica UAE</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Salary.ae</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">GPSSA Law 7/1999 &amp; Decree-Law 57/2023</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Both 5% (50k cap) &amp; 11% (70k cap + 2.5% relief)</td>
              <td className="p-3">Both 5% &amp; 11%</td>
              <td className="p-3">5% only (omits caps &amp; Law 57/2023)</td>
              <td className="p-3">Expat-only (no GPSSA)</td>
              <td className="p-3">Cites repealed 1980 law</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Expat Basic-Salary Gratuity &amp; Employer CTC</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Basic Salary % slider (21/365) + Full CTC ledger</td>
              <td className="p-3">Basic + Allowances (no CTC ledger)</td>
              <td className="p-3">Basic + Allowances</td>
              <td className="p-3">None</td>
              <td className="p-3">Pro-rata &amp; leave focus</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Pay Periods &amp; Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">6 Inputs · 9 Output Periods + Reverse Solver</td>
              <td className="p-3">Monthly only · No reverse</td>
              <td className="p-3">Monthly only · No reverse</td>
              <td className="p-3">3 periods · No reverse</td>
              <td className="p-3">Date range · No reverse</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">CSV Payslip Export &amp; Access</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">1-Click CSV (Payslip + Schedule) · No signup</td>
              <td className="p-3">No CSV (DOCX/PDF focus)</td>
              <td className="p-3">No CSV · B2B lead form</td>
              <td className="p-3">CSV · Affiliate popups</td>
              <td className="p-3">No CSV · Accounting CTAs</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #7: Non-Payroll Costs, Statutory Exclusions & 12 Verified FAQs */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Non-Payroll Costs, Statutory Exclusions (ILOE, ADPF, Visa/Medical) &amp; FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> AE-MOHRE-2026.1</div>
        <div><strong>Source Authorities:</strong> Ministry of Human Resources &amp; Emiratisation (MOHRE), GPSSA &amp; UAE Government Portal (u.ae)</div>
        <div><strong>Active Payroll Year:</strong> 2026 (1 January – 31 December) · <strong>Last Verified:</strong> 2026-11-30</div>
        <div>
          <strong>Key Non-Payroll Costs &amp; Scope Boundaries:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li><strong>ILOE Unemployment Insurance:</strong> Mandatory AED 5/month (basic ≤ AED 16,000) or AED 10/month (&gt; AED 16,000) plus 5% VAT (AED 400 non-enrollment fine); paid directly by employees outside payroll withholding.</li>
            <li><strong>Regional Emirati Pension Funds:</strong> Abu Dhabi Emiratis fall under ADPF (AED 100,000/month cap for new entrants) and Sharjah Emiratis under SSF, rather than federal GPSSA.</li>
            <li><strong>Living &amp; Employer Onboarding Costs:</strong> Dubai’s 5% municipal housing fee (billed via DEWA), 5% VAT, and employer hiring overheads (visa, Emirates ID, medical insurance, flights) are excluded from payroll withholding.</li>
          </ul>
        </div>
      </div>

      <div className="space-y-3 mb-6 not-prose">
        {UAE_SALARY_FAQS.map((faq, index) => (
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

      {/* Verified Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Salary &amp; Financial Planning Tools
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/saudi-arabia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Saudi Arabia Salary Calculator (GOSI)
          </Link>
          <Link
            href="/finance/salary-calculator/india"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            India Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/pakistan"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Pakistan Salary Calculator (FBR)
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator (IRAS)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            United Kingdom Salary Calculator (HMRC)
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
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Flag a 2026/2027 Law Update
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides gross-to-net payroll and employer cost estimates based on 2026 UAE federal rules (0% personal income tax, GPSSA Law 7/1999 &amp; Decree-Law 57/2023, and MOHRE Decree-Law 33/2021). Actual payroll may vary for Abu Dhabi (ADPF), Sharjah (SSF), free-zone schemes, or individual contract terms. It does not constitute formal legal, HR, or tax advice.
      </div>
    </article>
  );
}