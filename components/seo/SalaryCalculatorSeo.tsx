import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

const STATUTORY_COUNTRY_LINKS: Array<{
  slug: string;
  name: string;
  code: string;
  currency: string;
  tier: 'Verified' | 'Limited';
}> = [
    { slug: 'united-states', name: 'United States', code: 'IRS Federal + FICA + CA SDI + 50 States', currency: 'USD', tier: 'Verified' },
    { slug: 'united-kingdom', name: 'United Kingdom', code: 'HMRC PAYE + Class 1 NI', currency: 'GBP', tier: 'Verified' },
    { slug: 'germany', name: 'Germany', code: 'BMF EStG + Soli + Sozial', currency: 'EUR', tier: 'Verified' },
    { slug: 'india', name: 'India', code: 'CBDT Sec 115BAC + 87A', currency: 'INR', tier: 'Verified' },
    { slug: 'pakistan', name: 'Pakistan', code: 'FBR Salaried Slabs + EOBI', currency: 'PKR', tier: 'Verified' },
    { slug: 'canada', name: 'Canada', code: 'CRA Federal + 13 Provinces + CPP2/QPP/EI', currency: 'CAD', tier: 'Verified' },
    { slug: 'australia', name: 'Australia', code: 'ATO Stage 3 + Medicare + Super', currency: 'AUD', tier: 'Verified' },
    { slug: 'singapore', name: 'Singapore', code: 'IRAS Resident + CPF OW Cap', currency: 'SGD', tier: 'Verified' },
    { slug: 'united-arab-emirates', name: 'United Arab Emirates', code: '0% PIT + GPSSA (1999 & 2023) / Gratuity', currency: 'AED', tier: 'Verified' },
    { slug: 'saudi-arabia', name: 'Saudi Arabia', code: '0% PIT + GOSI & SANED', currency: 'SAR', tier: 'Limited' },
    { slug: 'france', name: 'France', code: 'DGFiP Barème IR + URSSAF', currency: 'EUR', tier: 'Verified' },
    { slug: 'japan', name: 'Japan', code: 'NTA Shotokuzei + Juminzei', currency: 'JPY', tier: 'Verified' },
    { slug: 'switzerland', name: 'Switzerland', code: 'ESTV Federal + Cantons + AHV', currency: 'CHF', tier: 'Verified' },
    { slug: 'netherlands', name: 'Netherlands', code: 'Box 1 + Heffingskorting + 30%', currency: 'EUR', tier: 'Verified' },
    { slug: 'ireland', name: 'Ireland', code: 'Revenue PAYE + USC + PRSI', currency: 'EUR', tier: 'Verified' },
    { slug: 'new-zealand', name: 'New Zealand', code: 'IRD PAYE + ACC + KiwiSaver', currency: 'NZD', tier: 'Verified' },
    { slug: 'spain', name: 'Spain', code: 'AEAT Dual IRPF + Seg. Social', currency: 'EUR', tier: 'Verified' },
    { slug: 'italy', name: 'Italy', code: 'IRPEF 3-Scaglioni + INPS', currency: 'EUR', tier: 'Verified' },
    { slug: 'south-africa', name: 'South Africa', code: 'SARS PAYE + Rebate + UIF', currency: 'ZAR', tier: 'Verified' },
    { slug: 'brazil', name: 'Brazil', code: 'RFB IRPF + INSS CLT + FGTS', currency: 'BRL', tier: 'Verified' },
    { slug: 'mexico', name: 'Mexico', code: 'SAT Art. 152 ISR + IMSS', currency: 'MXN', tier: 'Verified' },
    { slug: 'south-korea', name: 'South Korea', code: 'NTS Income Tax + 4 Insurances', currency: 'KRW', tier: 'Verified' },
  ];

// Dynamic counts — adding a new country to STATUTORY_COUNTRY_LINKS automatically updates all copy, FAQs, and JSON-LD
const TOTAL_JURISDICTIONS = 212;
const STATUTORY_COUNT = STATUTORY_COUNTRY_LINKS.length;
const VERIFIED_COUNT = STATUTORY_COUNTRY_LINKS.filter((c) => c.tier === 'Verified').length;
const LIMITED_COUNT = STATUTORY_COUNTRY_LINKS.filter((c) => c.tier === 'Limited').length;
const CUSTOM_COUNT = Math.max(0, TOTAL_JURISDICTIONS - STATUTORY_COUNT);
const LIMITED_COUNTRY_NAMES = STATUTORY_COUNTRY_LINKS.filter((c) => c.tier === 'Limited')
  .map((c) => c.name)
  .join(', ');

export const SALARY_CALCULATOR_FAQS: FaqItem[] = [
  {
    question: 'What is the difference between gross salary, net take-home pay, and total employer cost?',
    answer:
      'Gross salary is your contractual pay before deductions. Net take-home pay is the spendable cash left after employee income tax, mandatory social security contributions, and voluntary deductions. Total Employer Cost adds mandatory employer-side payroll taxes and social insurance on top of gross salary (typically +10% to +45% depending on the country—for example, US $100,000 gross results in $107,650 employer cost; UK £60,000 results in £68,250; Germany €70,000 results in €84,046.25; South Africa R500,000 results in R507,125.44).',
  },
  {
    question: 'Why is my effective tax rate lower than my top marginal tax bracket?',
    answer:
      'In progressive tax systems, your top marginal tax rate applies only to the slice of income inside that highest bracket—not your entire salary. Personal allowances, standard deductions, tax rebates, and lower initial brackets reduce total tax owed. For example, on a $100,000 US Single salary in Texas (2026), the marginal federal bracket is 22.00% while the effective federal income tax rate is 13.17%.',
  },
  {
    question: 'Why do online take-home pay calculators sometimes differ from my actual payslip?',
    answer:
      'Online calculators model standard annual statutory brackets, allowances, and social security caps. Real-world payslips can differ due to mid-year salary changes, irregular bonuses, taxable benefits-in-kind, employer medical aid or pension rules, local municipal or church taxes, student loan repayments, or individualized tax codes issued by your tax authority.',
  },
  {
    question: 'How do I calculate gross salary from take-home pay (reverse net-to-gross)?',
    answer: `Switch the Hub Quick Calculator to "Reverse: Net → Gross" mode or open any of the ${STATUTORY_COUNT} dedicated statutory country calculators and use the Target Take-Home Pay Solver. The engine runs a 50-iteration numerical bisection solver to invert progressive tax brackets, allowance tapers, and social security wage caps—for example, targeting R30,000/month net in South Africa (2026–27) resolves to R37,125.29/month gross.`,
  },
  {
    question: 'How do I evaluate take-home pay across different countries for an international relocation offer?',
    answer: `Use this international salary calculator to test your offer across any of the ${STATUTORY_COUNT} statutory countries in seconds, or open dedicated country pages (such as United States, United Kingdom, Germany, Singapore, or Netherlands) in separate tabs for global salary comparison of progressive tax brackets, social security ceilings, and total employer cost. A single-screen side-by-side comparison mode is not currently built.`,
  },
  {
    question: 'What do "Verified Statutory", "Limited Statutory", and "Custom Estimate" mean?',
    answer: `Verified Statutory (${VERIFIED_COUNT} countries) models complete national progressive income tax slabs, allowances or rebates, and mandatory employee and employer social insurance caps. Limited Statutory (${LIMITED_COUNT} countries: ${LIMITED_COUNTRY_NAMES}) models core national/federal schedules while simplifying localized municipal surtaxes, certain regional scales, or sector exemptions. Custom Estimate (${CUSTOM_COUNT} territories) lets you explore directory entries using user-defined benchmark rates without claiming statutory compliance.`,
  },
  {
    question: 'Why is biweekly pay not equal to half of monthly pay?',
    answer:
      'A calendar year has 12 months (24 semi-monthly pay periods) but 52 weeks (26 biweekly pay periods). Dividing an annual salary by 26 produces a smaller per-paycheck amount than dividing by 24 because biweekly earners receive three paychecks in two months of every year.',
  },
  {
    question: 'How are 0% income tax countries (UAE & Saudi Arabia) modeled—and does this cover contractors?',
    answer:
      'In the United Arab Emirates and Saudi Arabia, expatriate employees pay 0% personal income tax while employers accrue statutory End-of-Service Gratuity or GOSI occupational hazard contributions; citizens have mandatory pension withholdings (GPSSA in UAE, GOSI/SANED in Saudi Arabia). This hub models salaried employment only—independent contractors and freelancers (1099, S-Corp, IR35) should use our Contractor vs. Full-Time Employee Calculator.',
  },
  {
    question: 'Can I export a payroll breakdown to CSV without signing up—and are results legally binding?',
    answer: `Yes. Both the Hub Quick Calculator and all ${STATUTORY_COUNT} dedicated country calculators include a free, ungated Export CSV download (RFC-4180 compliant with CWE-1236 spreadsheet formula-injection protection) requiring no account or email. All outputs are planning estimates only and are not legally binding tax or payroll advice—verify final withholdings with your local tax authority or a qualified accountant.`,
  },
  {
    question: 'Does KivaroTools store, log, or upload my salary figures?',
    answer:
      'No. All gross-to-net calculations, reverse net-to-gross goal solving, and CSV exports run locally in your browser using client-side TypeScript. Salary inputs are not stored in cookies, browser local storage, or sent to a backend calculation API.',
  },
];

const WORKED_EXAMPLES = [
  {
    country: 'United States',
    slug: 'united-states',
    scenario: '$100,000/yr · Single · TX (2026)',
    tax: '$13,170.00',
    social: '$7,650.00',
    netAnnual: '$79,180.00 (79.18%)',
    employerCost: '$107,650.00',
  },
  {
    country: 'United Kingdom',
    slug: 'united-kingdom',
    scenario: '£60,000/yr · Eng/Wales/NI (2026–27)',
    tax: '£11,432.00',
    social: '£3,210.60',
    netAnnual: '£45,357.40 (75.60%)',
    employerCost: '£68,250.00',
  },
  {
    country: 'Germany',
    slug: 'germany',
    scenario: '€70,000/yr · Class I · NRW (2026)',
    tax: '€13,796.06',
    social: '€15,232.00',
    netAnnual: '€40,971.94 (58.53%)',
    employerCost: '€84,046.25',
  },
  {
    country: 'South Africa',
    slug: 'south-africa',
    scenario: 'R500,000/yr · Primary Rebate (2026–27)',
    tax: 'R100,272.00',
    social: 'R2,125.44',
    netAnnual: 'R397,602.56 (79.52%)',
    employerCost: 'R507,125.44',
  },
];

export default function SalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SALARY_CALCULATOR_FAQS.map((faq) => ({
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
    name: 'How to Calculate Net Take-Home Pay, Reverse Salary & Employer Cost by Country',
    description: `Step-by-step guide to estimating gross-to-net take-home pay, reverse net-to-gross salary targets, progressive income tax, social security contributions, and total employer payroll cost across ${STATUTORY_COUNT} statutory countries.`,
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Select Country & Calculation Mode',
        text: `Choose any of the ${STATUTORY_COUNT} statutory countries in the Hub Quick Calculator and select Gross-to-Net or Reverse Net-to-Gross mode.`,
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Enter Salary & Pay Cycle',
        text: 'Enter your gross salary (or target net take-home pay) and choose Monthly or Annual pay cycle.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Review Net Pay, Tax Deductions & Total Employer Cost',
        text: 'Inspect your estimated monthly and annual net take-home pay, combined income tax and social security deductions, effective vs. marginal rates, and total employer payroll cost.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Export CSV or Open Dedicated Country Calculator',
        text: 'Download a formula-safe CSV payslip breakdown immediately or open the dedicated country page for full progressive tax bracket tables, regional rates, and pre-tax deductions.',
      },
    ],
  };

  return (
    <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      {/* 1. QUICK ANSWER, CORE FORMULAS & HUB OVERVIEW */}
      <section aria-labelledby="salary-calculator-salary-calculator-by-country-c" className="mb-8">
        <h2
          id="salary-calculator-salary-calculator-by-country-c"
          className="text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Global Salary Tax Calculator by Country: Net Pay, Reverse Solver &amp; Employer Cost
        </h2>
        <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
          Whether you are reviewing an international job offer, checking <strong>tax on salary</strong> for a monthly paycheck, or budgeting a remote hire, this <strong>global salary calculator</strong> and <strong>online payroll calculator</strong> lets you <strong>estimate take-home pay</strong> and true hiring cost with zero signup walls. Built as an ungated <strong>international salary tax calculator</strong> and <strong>multi-country net salary calculator</strong> for 2026, the hub connects an instant <strong>salary after tax calculator by country</strong> (including PAYE, federal, and monthly tax calculations) directly to <strong>{STATUTORY_COUNT} dedicated statutory country engines</strong> ({VERIFIED_COUNT} Verified Statutory + {LIMITED_COUNT} Limited Statutory) plus a <strong>{CUSTOM_COUNT}-territory custom-estimate directory</strong> ({TOTAL_JURISDICTIONS} jurisdictions worldwide).
        </p>

        <div className="p-4 my-4 bg-slate-50 dark:bg-[#0a0f1a] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 not-prose text-xs sm:text-sm">
          <p className="font-bold text-slate-900 dark:text-slate-100">Core Payroll Formulas Used by This Tool</p>
          <p className="font-mono text-slate-700 dark:text-slate-300">
            Net Take-Home Pay = Gross Pay &minus; Pre-Tax Deductions &minus; Progressive Income Tax &minus; Employee Social Security &minus; Post-Tax Deductions
          </p>
          <p className="font-mono text-slate-700 dark:text-slate-300">
            Effective Tax Rate = (Total Annual Income Tax &divide; Annual Gross Pay) &times; 100
          </p>
          <p className="font-mono text-slate-700 dark:text-slate-300">
            Total Employer Cost = Contractual Gross Pay + Statutory Employer Social Security + Employer Pension / Benefits
          </p>
        </div>

        <blockquote className="p-4 my-4 bg-blue-50 border-l-4 border-blue-600 rounded-r-lg dark:bg-slate-800 not-italic">
          <p className="text-sm text-slate-700 dark:text-slate-300 m-0">
            <strong>Client-Side Privacy &amp; Zero Gate:</strong> All gross-to-net calculations, reverse net-to-gross goal solving, and CSV exports run locally in your browser without requiring an account, email address, or B2B demo request.
          </p>
        </blockquote>
      </section>

      {/* 2. HOW TO USE THIS CALCULATOR */}
      <section aria-labelledby="salary-calculator-how-to-use" className="mb-8">
        <h2
          id="salary-calculator-how-to-use"
          className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100"
        >
          How to Use This Global Take-Home Pay Calculator
        </h2>
        <ol className="list-decimal pl-6 space-y-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
          <li>
            <strong>Select a Country &amp; Mode:</strong> Pick any of the {STATUTORY_COUNT} statutory countries in the Quick Calculator and choose <em>Gross &rarr; Net</em> or <em>Reverse: Net &rarr; Gross</em>.
          </li>
          <li>
            <strong>Enter Salary &amp; Pay Cycle:</strong> Type your gross salary (or desired net take-home target) and toggle between Monthly and Annual cycles.
          </li>
          <li>
            <strong>Inspect Employee &amp; Employer Figures:</strong> View net monthly pay, net annual pay, combined income tax and social security, effective vs. marginal tax rates, and Total Employer Cost immediately.
          </li>
          <li>
            <strong>Export CSV or Open Full Country Breakdown:</strong> Click <em>Export CSV</em> for a formula-safe spreadsheet breakdown, or open the dedicated country page for full progressive tax brackets, state/regional options, and pre-tax retirement deductions.
          </li>
        </ol>
      </section>

      {/* 3. DIRECT ACCESS: STATUTORY COUNTRY CALCULATORS & DIRECTORY */}
      <section aria-labelledby="salary-calculator-direct-country-links" className="mb-10 not-prose">
        <h2
          id="salary-calculator-direct-country-links"
          className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100"
        >
          {STATUTORY_COUNT} Dedicated Statutory Country Calculators &amp; {TOTAL_JURISDICTIONS}-Territory Directory
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
          Need local tax brackets, state or provincial selectors, filing status, or pre-tax pension modeling? Open any dedicated <strong>salary calculator worldwide</strong> spoke below. Jurisdictions are labeled transparently as <strong>Verified Statutory</strong> ({VERIFIED_COUNT} countries) or <strong>Limited Statutory</strong> ({LIMITED_COUNT} countries), while the remaining {CUSTOM_COUNT} territories in the directory above use user-defined custom estimation without claiming local statutory compliance.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {STATUTORY_COUNTRY_LINKS.map((item) => (
            <Link
              key={item.slug}
              href={`/finance/salary-calculator/${item.slug}`}
              className="flex flex-col justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-blue-400 dark:hover:border-blue-700 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400">
                  {item.name} Salary Calculator
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-100/70 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  {item.currency}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">{item.code}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.tier === 'Verified'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    }`}
                >
                  {item.tier}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. 6-STEP GROSS-TO-NET WATERFALL, WORKED EXAMPLES & PAY-PERIOD NORMALIZATION */}
      <section aria-labelledby="salary-calculator-the-gross-to-net-payroll-deduc" className="mb-8">
        <h2
          id="salary-calculator-the-gross-to-net-payroll-deduc"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          How the 6-Step Gross-to-Net Payroll Deduction Waterfall Works
        </h2>
        <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
          Understanding the <strong>difference between gross and net salary</strong>—and how <strong>deductions on salary</strong> or PAYE (Pay-As-You-Earn) withholding affect your <strong>net income</strong>—starts with the deterministic six-step waterfall behind every <strong>gross-to-net salary calculator worldwide</strong>:
        </p>

        <div className="overflow-x-auto overscroll-x-contain mb-6 not-prose">
          <table className="min-w-[640px] w-full text-sm text-left border-collapse border border-gray-200 dark:border-slate-800">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                <th scope="col" className="p-3 border border-gray-200 dark:border-slate-700 whitespace-nowrap">Step</th>
                <th scope="col" className="p-3 border border-gray-200 dark:border-slate-700 whitespace-nowrap">Calculation Component</th>
                <th scope="col" className="p-3 border border-gray-200 dark:border-slate-700">Description &amp; Tax Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th scope="row" className="p-3 font-semibold border border-gray-200 dark:border-slate-700 whitespace-nowrap">1. Gross Compensation</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">Base + Bonus + Allowances</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Total contractual earnings before statutory or voluntary withholdings.</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-gray-200 dark:border-slate-700 whitespace-nowrap">2. Pre-Tax Deductions</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">Pension / 401(k) / Health FSA</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Lowers taxable income before progressive statutory income tax brackets are evaluated.</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-gray-200 dark:border-slate-700 whitespace-nowrap">3. Statutory Income Tax</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">Progressive Tax Slabs / Brackets</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Assessed incrementally across bands, meaning effective tax is always lower than your top marginal rate.</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-gray-200 dark:border-slate-700 whitespace-nowrap">4. Social Contributions</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">FICA / NI / EOBI / CPP / UIF / GOSI</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Mandatory state insurance or pension schemes subject to statutory earnings ceilings.</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-gray-200 dark:border-slate-700 whitespace-nowrap">5. Post-Tax Deductions</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">Roth / Loan Repayments / Dues</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Voluntary or statutory deductions subtracted after income tax liabilities are calculated.</td>
              </tr>
              <tr className="bg-emerald-50/50 dark:bg-emerald-950/20 font-semibold text-emerald-800 dark:text-emerald-300">
                <th scope="row" className="p-3 border border-gray-200 dark:border-slate-700 whitespace-nowrap">6. Net Take-Home Pay</th>
                <td className="p-3 border border-gray-200 dark:border-slate-700 font-mono text-xs">Gross &minus; All Deductions</td>
                <td className="p-3 border border-gray-200 dark:border-slate-700">Estimated spendable cash deposited to your bank account each pay cycle.</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Verified Worked Examples Table */}
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-6 mb-2">
          Verified Worked Examples (Computed by KivaroTools Statutory Engines)
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
          Below are four live-verified benchmark calculations across our US, UK, Germany, and South Africa engines (standard individual profile, zero optional pre-tax deductions):
        </p>
        <div className="overflow-x-auto overscroll-x-contain mb-6 not-prose">
          <table className="min-w-[680px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Country</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Scenario</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Income Tax</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Employee Social</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Annual Net Pay</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">Employer Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
              {WORKED_EXAMPLES.map((row) => (
                <tr key={row.slug}>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    <Link href={`/finance/salary-calculator/${row.slug}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                      {row.country}
                    </Link>
                  </th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">{row.scenario}</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 tabular-nums">{row.tax}</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 tabular-nums">{row.social}</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">{row.netAnnual}</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 tabular-nums">{row.employerCost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* PAY PERIOD NORMALIZATION */}
      <section aria-labelledby="salary-calculator-pay-period-normalization-exact" className="mb-8">
        <h2
          id="salary-calculator-pay-period-normalization-exact"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Pay Period Normalization: Biweekly vs. Semi-Monthly &amp; Annual Conversion
        </h2>
        <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
          A frequent payroll mistake is assuming biweekly pay equals half of monthly pay. The Hub Quick Calculator supports <strong>Monthly (12)</strong> and <strong>Annual (1)</strong> inputs, while dedicated country calculators support 6 input cycles (Annual, Monthly, Biweekly, Weekly, Daily, Hourly) and output all 7 normalized periods including Semi-Monthly:
        </p>
        <ul className="list-disc pl-6 mb-6 space-y-2 text-slate-600 dark:text-slate-400">
          <li><strong>Annual:</strong> 1 period per calendar year.</li>
          <li><strong>Monthly:</strong> Exactly 12 equal pay periods.</li>
          <li><strong>Semi-Monthly (Output Breakdown):</strong> Exactly 24 periods per year (typically 1st &amp; 15th).</li>
          <li><strong>Biweekly:</strong> Exactly 26 pay periods (every two weeks, creating two 3-paycheck months annually).</li>
          <li><strong>Weekly:</strong> Exactly 52 pay periods per year.</li>
          <li><strong>Daily:</strong> Standardized on 260 working days (52 weeks &times; 5 days).</li>
          <li><strong>Hourly:</strong> Standardized on 2,080 working hours (52 weeks &times; 40 hours/week).</li>
        </ul>
      </section>

      {/* 5. GLOBAL EMPLOYER COST OF EMPLOYMENT & REVERSE NET-TO-GROSS SOLVER + CSV */}
      <section aria-labelledby="salary-calculator-total-cost-of-employment-emplo" className="mb-8">
        <h2
          id="salary-calculator-total-cost-of-employment-emplo"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Global Employer Cost of Employment: True Cost of Hiring by Country
        </h2>
        <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
          For founders, finance leaders, and remote hiring teams searching for a <strong>global employee cost calculator</strong>, an <strong>employer payroll cost calculator</strong>, or a <strong>total cost of employment calculator by country</strong>, gross salary is only part of the hiring budget. Mandatory employer contributions—such as 7.65% US FICA, 15.0% UK Employer Class 1 NI above £5,000, ~20% German employer Sozialversicherung, 12.0% Australian Superannuation Guarantee, South African UIF + SDL, Saudi GOSI employer charges, or Brazilian CLT/FGTS—typically add <strong>10% to 45%</strong> above contractual gross pay. KivaroTools shows both employee net pay and the true cost of hiring an employee by country side by side without B2B lead forms.
        </p>

        <h2
          id="salary-calculator-reverse-solver-csv"
          className="text-xl sm:text-2xl font-bold mt-8 mb-4 text-slate-900 dark:text-slate-100"
        >
          Reverse Net-to-Gross Salary Goal Solver &amp; Free CSV Payslip Export
        </h2>
        <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
          When negotiating a remote offer or relocation package, you often need to <strong>calculate gross salary from take-home pay</strong> rather than the other way around. Our built-in <strong>net to gross salary calculator</strong> (<strong>reverse salary calculator</strong>) runs a 50-iteration numerical bisection solver to invert progressive tax brackets, allowance tapers, and social security ceilings—for example, a target net of <strong>R30,000/month</strong> in South Africa (2026–27) resolves to <strong>R37,125.29/month gross</strong>. Once your gross salary calculation is complete, use the instant <strong>net salary calculator CSV export</strong> button to download an RFC-4180 formula-safe employee payroll deduction breakdown with zero signup wall.
        </p>
      </section>

      {/* 6. COMPETITOR COMPARISON: GLOBAL SALARY & EOR COST CALCULATORS */}
      <section aria-labelledby="salary-competitor-comparison" className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800">
        <h2
          id="salary-competitor-comparison"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4"
        >
          How KivaroTools Compares to Top Global Salary &amp; EOR Cost Calculators
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mb-4 text-sm sm:text-base leading-relaxed">
          Most global payroll tools either lock employer cost behind B2B sales gates or omit employer burden, reverse solving, and CSV exports. Here is how KivaroTools compares to inspected global hubs and EOR calculators:
        </p>
        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain my-6 not-prose">
          <table className="min-w-[700px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Platform</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Access / Gate</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Employee Net Pay</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Employer Cost</th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Reverse Solver &amp; CSV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
              <tr className="bg-blue-50/40 dark:bg-blue-950/20">
                <th scope="row" className="p-3 font-bold border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-300">
                  KivaroTools (Hub + {STATUTORY_COUNT} Spokes)
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">100% Free · No Signup</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  Yes (Hub + {STATUTORY_COUNT} Spokes)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  Yes (Hub + {STATUTORY_COUNT} Spokes)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Both Included (Ungated)</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">CountryTaxCalc.com</th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Free · No Signup</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Yes (incl. side-by-side view)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Not included</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">No reverse solver or CSV</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">SalaryAfterTax / TaxAtlas</th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Free (Directory Hub)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Country pages only</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Not included</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">No reverse solver or CSV</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Numbeo International</th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Free (Directory Hub)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Separate country pages</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Not included</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">No CSV export</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Remote.com / Playroll</th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Email / Login Gate</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Employer-side focus</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Yes (itemized gated)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Gated PDF / quote export</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Native Teams / GlobalPayrollCalc</th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Signup / Lead Form Wall</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Behind lead wall</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Behind lead wall</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Gated / Demo required</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 7. FREQUENTLY ASKED QUESTIONS */}
      <section aria-labelledby="salary-calculator-faqs" className="mb-8">
        <h2
          id="salary-calculator-faqs"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Frequently Asked Questions (Global Salary &amp; Payroll Taxation)
        </h2>
        <div className="space-y-3 not-prose">
          {SALARY_CALCULATOR_FAQS.map((faq, index) => (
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
      </section>

      {/* 8. STATUTORY METHODOLOGY, KNOWN LIMITATIONS, SOURCES & YMYL DISCLAIMER */}
      <section aria-labelledby="salary-calculator-statutory-freshness-provenance" className="mb-4">
        <h2
          id="salary-calculator-statutory-freshness-provenance"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Statutory Methodology, Limitations, Sources &amp; Disclaimer
        </h2>
        <p className="mb-3 leading-relaxed text-slate-600 dark:text-slate-400">
          Every supported statutory engine publishes its ruleset ID, tax year, primary authority (including IRS, HMRC, BMF/BMAS, CBDT, FBR, CRA, ATO, IRAS, SARS, RFB, SAT, and NTS), and documented exclusions. Click <em>View coverage &amp; methodology</em> on any country card above to inspect its exact scope and exclusions before relying on an estimate.
        </p>
        <ul className="list-disc pl-6 mb-4 space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <li><strong>Known Exclusions:</strong> Municipal/city income taxes (such as NYC local tax), individualized tax credits, student loan repayments, mid-year job changes, and custom employer benefit packages are generally excluded unless explicitly configurable on the dedicated country page.</li>
          <li><strong>Employment Scope:</strong> Models standard salaried employment only. Independent contractors and freelancers should use our <Link href="/finance/contractor-vs-employee-calculator" className="text-blue-600 dark:text-blue-400 hover:underline">Contractor vs. Full-Time Employee Calculator</Link>.</li>
          <li><strong>Last Reviewed:</strong> November 29, 2026 (Hub methodology, UI, and benchmark verification).</li>
        </ul>

        <div className="p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
          <strong>Financial &amp; Tax Disclaimer:</strong> This calculator provides educational and financial planning estimates only. It does not constitute legal, accounting, payroll, or tax advice. Statutory tax slabs, allowances, and social security caps are subject to legislative amendments; confirm final payroll withholdings with your local tax authority or a qualified CPA/payroll specialist.
        </div>
      </section>

      {/* 9. RELATED FINANCE & COMPENSATION CALCULATORS */}
      <section aria-labelledby="salary-calculator-related-finance-tools" className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800">
        <h2
          id="salary-calculator-related-finance-tools"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3"
        >
          Related Compensation, Tax &amp; Financial Calculators
        </h2>
        <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
          <li>
            <Link href="/finance/contractor-vs-employee-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Universal Contractor vs. Full-Time Employee Calculator (W-2 / 1099 / S-Corp / IR35)
            </Link>{' '}
            &mdash; Compare full-time employment against independent contracting with a break-even hourly and daily rate solver.
          </li>
          <li>
            <Link href="/finance/saas-burn-rate-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              SaaS Burn Rate, Cash Runway &amp; SAFE Equity Dilution Calculator
            </Link>{' '}
            &mdash; Model startup hiring plans, gross/net burn rate, 60-month runway, and SAFE dilution.
          </li>
          <li>
            <Link href="/finance/crypto-converter" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Live Currency &amp; Crypto Exchange Rate Converter
            </Link>{' '}
            &mdash; Convert international salary offers across global fiat currencies and major cryptocurrencies.
          </li>
          <li>
            <Link href="/finance/mortgage-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Mortgage &amp; Home Loan Amortization Calculator (PITI + PMI)
            </Link>{' '}
            &mdash; Estimate monthly or biweekly mortgage payments with property tax escrow, HOA, and PMI drop-off.
          </li>
          <li>
            <Link href="/finance/emi-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Loan EMI &amp; Prepayment Curtailment Calculator
            </Link>{' '}
            &mdash; Compare tenure reduction vs. payment recast prepayments across multiple currencies.
          </li>
          <li>
            <Link href="/finance/compound-interest" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Compound Interest &amp; Retirement Drawdown Calculator
            </Link>{' '}
            &mdash; Project wealth accumulation with step-up contributions, inflation adjustment, and retirement drawdown scenarios.
          </li>
          <li>
            <Link href="/finance/invoice-generator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Free Professional PDF Invoice Generator
            </Link>{' '}
            &mdash; Create print-ready A4 PDF invoices with custom logos, VAT/GST tax allocation, and multi-currency support.
          </li>
        </ul>
      </section>
    </article>
  );
}