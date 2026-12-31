import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const IRELAND_SALARY_FAQS: FaqItem[] = [
  {
    question: "What are Ireland's PAYE income tax bands and credits for 2026?",
    answer:
      'For a single PAYE employee in 2026, the Standard Rate Cut-Off Point is €44,000: the first €44,000 is taxed at 20% and any balance above €44,000 is taxed at 40%. Gross PAYE tax is reduced euro-for-euro by the €2,000 Single Person Tax Credit and €2,000 Employee PAYE Tax Credit (€4,000 total), making the first €20,000 effectively free of PAYE income tax.',
  },
  {
    question: 'What are the standard 2026 USC rates and thresholds in Ireland?',
    answer:
      'If your total annual income is €13,000 or less, you are exempt from USC. Above €13,000, 2026 USC applies to your full income at 0.5% on the first €12,012, 2.0% on the next €16,688 (up to €28,700), 3.0% on the next €41,344 (up to €70,044), and 8.0% on any PAYE balance above €70,044.',
  },
  {
    question: 'Did Irish PRSI increase in October 2026, and what are the 2026 Class A rates?',
    answer:
      'Yes. On 1 October 2026, all PRSI rates increased by 0.15 percentage points. For Class A employees earning over €352/week, employee PRSI rose from 4.20% to 4.35% (with a tapered €12/week PRSI credit between €352.01 and €424/week). Employer Class A PRSI rose to 9.15% on weekly pay up to €552 and 11.40% above €552/week. You can toggle between Oct–Dec 2026 current rates and 2026 full-year blended rates (4.2375% employee / 11.2875% employer) inside the calculator.',
  },
  {
    question: 'Why do people say Ireland has a 52% top marginal tax rate?',
    answer:
      'Once a single PAYE employee earns above €70,044 in 2026, each additional euro is subject to 40% PAYE Income Tax, 8% USC, and 4.35% Class A Employee PRSI (from 1 October 2026) — a combined top marginal rate of 52.35% (52.20% before October 2026).',
  },
  {
    question: 'How much take-home pay is €45,000 or €50,000 in Ireland in 2026?',
    answer:
      'Under Oct–Dec 2026 Class A PRSI rates (4.35%), a single employee on €45,000 gross pays €5,200.00 PAYE, €882.82 USC, and €1,957.50 PRSI, leaving €36,959.68/year (€3,079.97/month). On €50,000 gross, PAYE is €7,200.00, USC is €1,032.82, and PRSI is €2,175.00, leaving €39,592.18/year (€3,299.35/month).',
  },
  {
    question: 'How much does Employer PRSI add to hiring costs in Ireland from October 2026?',
    answer:
      'From 1 October 2026, Irish employers pay Class A Employer PRSI at 9.15% on weekly earnings up to €552 (€28,704/year) and 11.40% on all earnings when weekly pay exceeds €552. For example, a €60,000 gross salary incurs €6,840.00 in Employer PRSI, bringing Total Employer Payroll Cost to €66,840.00/year.',
  },
  {
    question: 'Do PRSA or workplace AVC pension contributions reduce USC or PRSI in Ireland?',
    answer:
      'No. Under Revenue Commissioners rules, qualifying employee PRSA, occupational pension, and AVC contributions reduce PAYE Income Tax only (giving 20% or 40% relief, subject to age-related percentage limits of 15%–40% up to the €115,000 earnings cap). They do not reduce USC, Employee PRSI, or Employer PRSI.',
  },
  {
    question: 'Can I reverse-calculate gross salary from a target monthly net pay in Ireland?',
    answer:
      'Yes. Use the Target Take-Home Pay Reverse Solver below the ledger to enter a desired monthly or annual net EUR amount. Under Oct 2026 Class A rates, taking home €3,500/month (€42,000/year) requires approximately €54,573.26/year gross, while €4,000/month (€48,000/year) requires approximately €65,969.27/year gross.',
  },
  {
    question: 'Does this calculator cover Married joint assessment, Rent Tax Credit, Auto-Enrolment, or Class S PRSI?',
    answer:
      'No. This calculator models single PAYE Class A employees with standard €4,000 credits and optional PAYE-only PRSA/AVC relief. It excludes Married/Civil Partner Joint Assessment (€53,000/€88,000 bands), Single Person Child Carer Credit (SPCCC), Rent Tax Credit (€1,000/€2,000), Home Carer Credit, Benefit-in-Kind (BIK), MyFutureFund Auto-Enrolment, and self-employed Class S PRSI.',
  },
];

export default function IrelandSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: IRELAND_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 Ireland Take-Home Pay, PAYE, USC, PRSI & Employer Cost',
    description:
      'Step-by-step guide to calculating single-filer gross-to-net salary, 4-tier 2026 USC, Oct 2026 Class A PRSI, PAYE-only PRSA relief, reverse net-to-gross targets, and Employer PRSI payroll cost in Ireland.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary in EUR and Choose Pay Frequency',
        text: 'Type your contractual gross pay and select Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency, or click a quick salary preset.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Choose 2026 PRSI Rate Basis & Optional PRSA / AVC Contribution',
        text: 'Keep the default Oct–Dec 2026 Class A PRSI rate (4.35% / 11.40% & 9.15%) or switch to 2026 Full-Year Blended (4.2375% / 11.2875%), and optionally add annual PRSA/AVC pension contributions for PAYE-only relief.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Audit Split PAYE, 4-Tier USC, Employee PRSI & Employer PRSI Cost',
        text: 'Review separate ledger rows for PAYE Income Tax, 4-tier USC, Employee PRSI, Net Spendable Income, and Total Employer Payroll Cost, plus the 9-row Periodic Compensation Schedule.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Run Reverse Net-to-Gross or Export CSV Payslip',
        text: 'Solve for the gross salary needed to hit a target monthly net take-home pay, or click Export CSV Payslip to download a local spreadsheet breakdown.',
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

      {/* Intro */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Ireland Salary Calculator 2026: PAYE, USC, PRSI &amp; Employer Cost Guide
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>Ireland salary calculator 2026</strong> estimates single-filer take-home pay in EUR using official{' '}
        <a
          href="https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Revenue Commissioners 2026 PAYE bands and credits
        </a>
        , updated{' '}
        <a
          href="https://www.revenue.ie/en/jobs-and-pensions/usc/standard-rates-thresholds.aspx"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          2026 USC thresholds (€28,700 2% ceiling)
        </a>
        , and{' '}
        <a
          href="https://www.gov.ie/en/department-of-social-protection/publications/prsi-class-a-rates/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Department of Social Protection Class A PRSI rates
        </a>{' '}
        (including the 1 October 2026 hike to 4.35% employee / 11.40% employer). Whether you need an{' '}
        <strong>Ireland take-home pay calculator for 2026 (single)</strong>, an{' '}
        <strong>Ireland net-to-gross salary calculator</strong> for job-offer negotiations, or an{' '}
        <strong>Ireland employer PRSI calculator</strong> with instant CSV payslip export, every figure runs locally in your browser.
      </p>

      {/* Section 1: PAYE */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        1. 2026 Ireland PAYE Tax Bands (€44,000 Cut-Off) &amp; €4,000 Standard Single Credits
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        As an <strong>Ireland income tax calculator 2026</strong> for single PAYE employees, the engine applies Revenue&apos;s two-tier Pay As You Earn (PAYE) structure:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>20% Standard Rate Band:</strong> Applies to the first <strong>€44,000</strong> of annual taxable pay (unchanged from 2025 under Budget 2026).
        </li>
        <li>
          <strong>40% Higher Rate Band:</strong> Applies to every euro of PAYE taxable income above <strong>€44,000</strong>.
        </li>
        <li>
          <strong>€4,000 Non-Refundable Single Credits:</strong> Every single PAYE employee receives the <strong>€2,000 Single Person Tax Credit</strong> plus the <strong>€2,000 Employee (PAYE) Tax Credit</strong>. Because credits subtract euro-for-euro from gross PAYE tax rather than from gross income, the first <strong>€20,000</strong> of annual earnings carries €0 net PAYE income tax.
        </li>
      </ul>

      {/* Section 2: USC & PRSI */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2. 2026 USC Bands (€28,700 Ceiling) &amp; Class A1 PRSI Rates (4.20%–4.35% Oct 2026)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        A complete <strong>Ireland PAYE, USC &amp; PRSI calculator 2026</strong> must separate Universal Social Charge (USC) and Pay Related Social Insurance (PRSI) into distinct statutory lines because they follow different thresholds and exemptions:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 USC Band</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Income Slice</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800 text-right">Max USC in Band</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Exemption Floor</td>
              <td className="p-3">Total annual income &le; €13,000</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Exempt (0%)</td>
              <td className="p-3 text-right tabular-nums">€0.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 1</td>
              <td className="p-3">First €12,012 (€0 – €12,012)</td>
              <td className="p-3 font-semibold">0.5%</td>
              <td className="p-3 text-right tabular-nums">€60.06</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 2 (Raised in 2026)</td>
              <td className="p-3">Next €16,688 (€12,012.01 – €28,700)</td>
              <td className="p-3 font-semibold">2.0%</td>
              <td className="p-3 text-right tabular-nums">€333.76</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 3</td>
              <td className="p-3">Next €41,344 (€28,700.01 – €70,044)</td>
              <td className="p-3 font-semibold">3.0%</td>
              <td className="p-3 text-right tabular-nums">€1,240.32</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 4</td>
              <td className="p-3">Balance above €70,044</td>
              <td className="p-3 font-semibold">8.0%</td>
              <td className="p-3 text-right tabular-nums">Uncapped</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>Class A Employee PRSI (1 October 2026 Hike):</strong> Per{' '}
        <a
          href="https://www.citizensinformation.ie/en/social-welfare/irish-social-welfare-system/social-insurance-prsi/paying-social-insurance/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Citizens Information
        </a>{' '}
        and Gov.ie, employee Class A PRSI rose by 0.15% on 1 October 2026 from <strong>4.20%</strong> (Jan–Sep 2026) to <strong>4.35%</strong> (Oct–Dec 2026). Employees earning <strong>€352/week or less</strong> (€18,304/year, Subclass A0) pay €0 employee PRSI; those earning <strong>€352.01–€424/week</strong> (Subclass AX) receive a tapered PRSI credit of up to €12/week reduced by 1/6th of earnings above €352; and earnings above €424/week pay the full 4.35% rate. Above €70,044, the combined top marginal rate is <strong>52.35%</strong> (40% PAYE + 8% USC + 4.35% PRSI).
      </p>

      {/* Section 3: Employer PRSI & Total Cost of Hiring */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        3. Ireland Employer PRSI Calculator (11.40% / 9.15%) &amp; Total Cost of Hiring
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Most consumer tax tools stop at employee take-home pay, forcing HR teams and founders to estimate employer payroll taxes separately. Built as both an{' '}
        <strong>Ireland employer PRSI calculator 2026</strong> and an{' '}
        <strong>Ireland payroll cost calculator</strong>, this tool computes your{' '}
        <strong>fully loaded employee cost in Ireland</strong> alongside employee net pay on one screen:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Reduced Employer PRSI Tier (&le; €552/week or €28,704/year):</strong> <strong>9.15%</strong> from 1 October 2026 (9.00% Jan–Sep 2026; 9.0375% 2026 full-year blended) for Subclasses A0, AX, and AL.
        </li>
        <li>
          <strong>Standard Employer PRSI Tier (&gt; €552/week):</strong> <strong>11.40%</strong> uncapped on total gross pay from 1 October 2026 (11.25% Jan–Sep 2026; 11.2875% 2026 full-year blended) for Subclass A1.
        </li>
        <li>
          <strong>One-Click CSV Payslip Export:</strong> Need an <strong>Ireland salary calculator CSV payslip export</strong> for hiring budgets or offer letters? Click <em>Export CSV Payslip</em> to download per-period and annualized PAYE, USC, Employee PRSI, Employer PRSI, and Total Employer Cost without signups or lead-gen gates.
        </li>
      </ul>

      {/* Section 4: Reverse Net-to-Gross & PRSA Relief */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        4. Reverse Net-to-Gross Salary Solver &amp; PAYE-Only PRSA Pension Relief
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Evaluating a Dublin, Cork, or Galway job offer from a target monthly budget? The built-in{' '}
        <strong>reverse salary calculator Ireland 2026</strong> (Target Take-Home Pay Solver) solves directly for the gross annual and monthly EUR salary required to hit your exact net target under Oct 2026 Class A rates:
      </p>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-5">
        <li>
          <strong>€3,000/month net</strong> (€36,000/yr) &rarr; requires <strong>€43,403.74/yr</strong> gross (€3,616.98/mo).
        </li>
        <li>
          <strong>€3,500/month net</strong> (€42,000/yr) &rarr; requires <strong>€54,573.26/yr</strong> gross (€4,547.77/mo).
        </li>
        <li>
          <strong>€4,000/month net</strong> (€48,000/yr) &rarr; answers <em>gross salary needed for €4,000 net in Ireland</em>: <strong>€65,969.27/yr</strong> gross (€5,497.44/mo).
        </li>
        <li>
          <strong>€5,000/month net</strong> (€60,000/yr) &rarr; requires <strong>€90,725.33/yr</strong> gross (€7,560.44/mo).
        </li>
      </ul>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>PRSA &amp; AVC Pension Tax Relief (PAYE Only):</strong> Under{' '}
        <a
          href="https://www.revenue.ie/en/jobs-and-pensions/pension/relief/tax-relief-limits.aspx"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Revenue.ie pension tax relief rules
        </a>
        , employee PRSA and workplace AVC contributions reduce <strong>PAYE Income Tax only</strong> (giving 20% or 40% tax relief, subject to age-related percentage limits of 15%–40% up to the €115,000 earnings cap) — they never reduce USC, Employee PRSI, or Employer PRSI. For example, on a <strong>€60,000</strong> gross salary, contributing <strong>€6,000</strong> to a PRSA/AVC saves exactly <strong>€2,400.00/year</strong> in 40% PAYE tax (cutting PAYE from €11,200.00 to €8,800.00), while USC remains €1,332.82, Employee PRSI remains €2,610.00, and Employer PRSI remains €6,840.00.
      </p>

      {/* Section 5: Worked Examples & Periodic Schedule */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        5. Verified 2026 Ireland Take-Home Pay Examples (€35,000 – €120,000)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every row below is verified directly against our 2026 single PAYE Class A engine using the active Oct–Dec 2026 PRSI rates (4.35% employee / 11.40% employer) and 2026 USC (€28,700 2% ceiling), including the benchmark <strong>€50,000 salary after tax in Ireland 2026</strong>. You can also convert any figure across 6 input frequencies (Annual, Monthly, Biweekly, Weekly, Daily, Hourly) — serving both <strong>hourly-to-annual net salary</strong> and <strong>weekly-to-monthly net pay</strong> workflows via the 9-row Periodic Compensation Schedule.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[760px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net PAYE</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 USC</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">PRSI (4.35%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Er PRSI (11.40%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€35,000</td>
              <td className="p-3">€3,000.00</td>
              <td className="p-3">€582.82</td>
              <td className="p-3">€1,522.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€29,894.68</td>
              <td className="p-3">€2,491.22</td>
              <td className="p-3">€3,990.00</td>
              <td className="p-3">€38,990.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€40,000</td>
              <td className="p-3">€4,000.00</td>
              <td className="p-3">€732.82</td>
              <td className="p-3">€1,740.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€33,527.18</td>
              <td className="p-3">€2,793.93</td>
              <td className="p-3">€4,560.00</td>
              <td className="p-3">€44,560.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€45,000</td>
              <td className="p-3">€5,200.00</td>
              <td className="p-3">€882.82</td>
              <td className="p-3">€1,957.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€36,959.68</td>
              <td className="p-3">€3,079.97</td>
              <td className="p-3">€5,130.00</td>
              <td className="p-3">€50,130.00</td>
            </tr>
            <tr className="bg-blue-50/40 dark:bg-blue-950/20">
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">€50,000</td>
              <td className="p-3">€7,200.00</td>
              <td className="p-3">€1,032.82</td>
              <td className="p-3">€2,175.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€39,592.18</td>
              <td className="p-3">€3,299.35</td>
              <td className="p-3">€5,700.00</td>
              <td className="p-3">€55,700.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€60,000</td>
              <td className="p-3">€11,200.00</td>
              <td className="p-3">€1,332.82</td>
              <td className="p-3">€2,610.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€44,857.18</td>
              <td className="p-3">€3,738.10</td>
              <td className="p-3">€6,840.00</td>
              <td className="p-3">€66,840.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€85,000</td>
              <td className="p-3">€21,200.00</td>
              <td className="p-3">€2,830.62</td>
              <td className="p-3">€3,697.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€57,271.88</td>
              <td className="p-3">€4,772.66</td>
              <td className="p-3">€9,690.00</td>
              <td className="p-3">€94,690.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€100,000</td>
              <td className="p-3">€27,200.00</td>
              <td className="p-3">€4,030.62</td>
              <td className="p-3">€4,350.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€64,419.38</td>
              <td className="p-3">€5,368.28</td>
              <td className="p-3">€11,400.00</td>
              <td className="p-3">€111,400.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€120,000</td>
              <td className="p-3">€35,200.00</td>
              <td className="p-3">€5,630.62</td>
              <td className="p-3">€5,220.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€73,949.38</td>
              <td className="p-3">€6,162.45</td>
              <td className="p-3">€13,680.00</td>
              <td className="p-3">€133,680.00</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Competitor Comparison Table */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Ireland Salary Calculator Comparison: KivaroTools vs. Top Competitors
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An objective look at how KivaroTools compares against leading Irish tax calculators — including where Big-4 tools cover broader personal tax scenarios (such as Married bands or BIK) and where KivaroTools combines Employer PRSI, Reverse Net-to-Gross, and CSV export on one page:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (2026)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://www.pwc.ie/issues/budget/income-tax-calculator.html" target="_blank" rel="noopener noreferrer" className="hover:underline">PwC Ireland</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://www.purpletree.ie/resources/calculators/net-salary-calculator" target="_blank" rel="noopener noreferrer" className="hover:underline">PurpleTree HR</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://nettogross-eire.com/" target="_blank" rel="noopener noreferrer" className="hover:underline">NetToGross-Eire</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://www.irishtaxhub.ie/calculators/salary-after-tax" target="_blank" rel="noopener noreferrer" className="hover:underline">IrishTaxHub</a>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 USC (€28.7k) &amp; Oct 2026 PRSI (4.35%)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Oct 2026 + Blended toggle)</td>
              <td className="p-3">Yes (Blended 4.2375%)</td>
              <td className="p-3">Yes (4.35%)</td>
              <td className="p-3">Yes (Jan–Sep / Oct–Dec)</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer PRSI (11.40% / 9.15%) &amp; Hiring Cost</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Built-in ledger)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Monthly &amp; Annual)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Separate page</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">PRSA / AVC Relief (PAYE-Only)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (PAYE-only drawer)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (+ AVC tool)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Married Bands, Rent Credit, BIK &amp; Auto-Enrolment</th>
              <td className="p-3">No (Single PAYE focus)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Yes</td>
              <td className="p-3">Yes (Joint / Rent / AE)</td>
              <td className="p-3">Custom credits</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Multi-Period Table &amp; CSV Payslip Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">6 inputs · 9-row table · CSV</td>
              <td className="p-3">No CSV</td>
              <td className="p-3">Year / Mo / Wk · No CSV</td>
              <td className="p-3">Bulk page only</td>
              <td className="p-3">No CSV</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 6: Scope Exclusions, Statutory Provenance & FAQs */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        6. Scope Exclusions, Statutory Sources &amp; Ireland 2026 FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> IE-REV-2026.2</div>
        <div><strong>Official Sources:</strong>{' '}
          <a href="https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Revenue.ie Tax Relief Charts (2026)</a>,{' '}
          <a href="https://www.revenue.ie/en/jobs-and-pensions/usc/standard-rates-thresholds.aspx" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Revenue.ie USC Thresholds (2026)</a>,{' '}
          <a href="https://www.gov.ie/en/department-of-social-protection/publications/prsi-class-a-rates/" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Gov.ie PRSI Class A Rates (Oct 2026)</a>
        </div>
        <div><strong>Active Tax Year:</strong> 2026 (1 January – 31 December 2026; Last Verified: 2026-12-01)</div>
        <div>
          <strong>Explicit Scope Exclusions (Not Modeled):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>Married / Civil Partner Joint Assessment bands (€53,000 one-income / up to €88,000 two-income) and Single Person Child Carer Credit (SPCCC €1,900 + €48,000 band)</li>
            <li>Rent Tax Credit (€1,000 single / €2,000 couple), Home Carer Tax Credit (€1,950), Mortgage Interest Tax Credit, and Age 65+ Credit</li>
            <li>Benefit-in-Kind (BIK company car/health insurance) and MyFutureFund Pension Auto-Enrolment (1.5%)</li>
            <li>Self-Employed PRSI Class S (4.35%), 3% non-PAYE USC surcharge (&gt;€100,000), and Reduced USC rates (age 70+ / full medical card &le; €60,000)</li>
          </ul>
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-3 mb-6 not-prose">
        {IRELAND_SALARY_FAQS.map((faq, index) => (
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
          Complementary Salary &amp; Financial Planning Tools
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (PAYE/NI)
          </Link>
          <Link
            href="/finance/salary-calculator/netherlands"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Netherlands Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (EStG)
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

      {/* YMYL Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer (Planning Estimate Only):</strong> This Ireland salary calculator provides an annualized 2026 single-filer PAYE, USC, and Class A PRSI estimate for personal budgeting and hiring-cost planning. Actual Revenue payroll withholding can differ based on your Tax Credit Certificate (TCC), joint assessment status, additional tax credits, Benefits-in-Kind, pension limits, or mid-year changes. It does not constitute formal tax, legal, or accounting advice.
      </div>
    </article>
  );
}