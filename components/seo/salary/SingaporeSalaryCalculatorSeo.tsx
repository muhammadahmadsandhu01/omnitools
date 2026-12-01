import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SINGAPORE_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What is the Singapore CPF Ordinary Wage (OW) ceiling in 2026?',
    answer:
      'From 1 January 2026, the CPF Ordinary Wage (OW) monthly ceiling is S$8,000/month (S$96,000/year). For Singapore Citizens and Year 3+ Permanent Residents aged 55 and below, compulsory employee CPF is capped at 20% of S$8,000 = S$1,600/month (S$19,200/year), and employer CPF is capped at 17% of S$8,000 = S$1,360/month (S$16,320/year).',
  },
  {
    question: 'How is an Employment Pass (EP) holder taxed in Singapore in 2026?',
    answer:
      'Foreigners working in Singapore on an Employment Pass or S-Pass for 183 days or more in a calendar year are treated as Singapore tax residents by IRAS. They pay 0% CPF and are taxed at progressive resident rates (0% to 24%), with access to personal reliefs such as Earned Income Relief (S$1,000) and SRS relief (up to S$35,700).',
  },
  {
    question: 'When does the 15% flat non-resident tax rate apply in Singapore?',
    answer:
      'If you work in Singapore for fewer than 183 days in a calendar year (and do not qualify under IRAS administrative concessions), you are taxed as a short-term non-resident. IRAS taxes non-resident employment income at the higher of a flat 15% rate or progressive resident rates, without personal reliefs.',
  },
  {
    question: 'Do compulsory employee CPF contributions reduce IRAS income tax?',
    answer:
      'Yes. Compulsory employee CPF contributions (up to S$19,200/year on Ordinary Wages in 2026 for age 55 and below) are automatically deducted from your assessable income as CPF Relief before IRAS progressive tax brackets are applied, subject to the S$80,000 overall personal income tax relief cap.',
  },
  {
    question: 'Does contributing to SRS reduce my employee or employer CPF?',
    answer:
      'No. Supplementary Retirement Scheme (SRS) contributions and CPF cash top-ups reduce your IRAS Chargeable Income only—they never lower your CPF-liable Ordinary Wages. In 2026, the annual SRS cap is S$15,300 for Citizens/PRs and S$35,700 for foreigners, within the S$80,000 overall personal relief cap.',
  },
  {
    question: 'Does this Singapore PR salary calculator 2026 support all PR years?',
    answer:
      'It models Year 3+ Permanent Residents aged 55 and below who contribute at full statutory CPF rates (20% employee / 17% employer, S$8,000/mo OW ceiling). First-year and second-year PR graduated CPF tiers are not modeled here and should be checked directly with the CPF Board.',
  },
  {
    question: 'How does the Reverse Net-to-Gross solver work for Singapore job offers?',
    answer:
      'Enter your target monthly or annual take-home pay in SGD inside the Reverse Net-to-Gross panel below the results. The solver runs iterative convergence against the exact 2026 IRAS brackets, CPF cap, and your chosen residency and relief settings to find the contractual gross salary required to hit your target net pay.',
  },
  {
    question: 'Can I convert hourly or monthly SGD pay to annual and export a CSV payslip?',
    answer:
      'Yes. You can switch between 6 input pay frequencies (Annual, Monthly, Biweekly, Weekly, Daily, and Hourly), view a synchronized 9-period compensation breakdown (including Semi-Annual, Quarterly, and Semi-Monthly), and download a formula-safe singapore-payslip-2026.csv file locally in your browser.',
  },
];

export default function SingaporeSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SINGAPORE_SALARY_FAQS.map((faq) => ({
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
      {/* Visible-Aligned FAQPage Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* H2 #1: 2026 CPF OW Ceiling & 20%/17% Rates */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        2026 CPF Ordinary Wage Ceiling (S$8,000/mo) &amp; 20%/17% Rates
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        When you check a job offer or review a monthly payslip with a Singapore salary calculator 2026, two statutory rules drive almost every dollar of difference between gross pay and cash in hand: the Inland Revenue Authority of Singapore (IRAS) 0%–24% progressive resident tax schedule, and the final Budget 2023 Central Provident Fund (CPF) Ordinary Wage (OW) cap of <strong>S$8,000/month (S$96,000/year)</strong> effective 1 January 2026. Anyone searching for a Singapore take home pay calculator 2026 or a Singapore salary calculator 8000 CPF ceiling 2026 breakdown can see each line reconciled transparently from contractual gross pay down to net spendable cash.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        For Singapore Citizens and Year 3+ Permanent Residents aged 55 and below earning over S$750/month, statutory CPF rates are <strong>20% employee</strong> (capped at <strong>S$1,600/month</strong> or <strong>S$19,200/year</strong>) and <strong>17% employer</strong> (capped at <strong>S$1,360/month</strong> or <strong>S$16,320/year</strong>). Because compulsory employee CPF is automatically tax-deductible under IRAS CPF Relief, our Singapore take home pay calculator CPF engine deducts employee CPF—along with optional automatic Earned Income Relief (<strong>S$1,000</strong> for age below 55)—before applying progressive tax bands. That keeps your Singapore salary calculator 2026 CPF estimate aligned with how IRAS actually computes chargeable income, whether you use it as a quick CPF 8000 ceiling calculator 2026 check or for full-year payroll planning.
      </p>

      {/* H2 #2: Reverse Net-to-Gross Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver in SGD for Job Offers
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Negotiating a relocation package or counter-offer is much easier when you start from the monthly cash you actually want to receive. After running any calculation above, open the built-in net to gross salary calculator Singapore 2026 panel inside the results suite. This reverse salary calculator Singapore solver iterates directly against the 2026 IRAS brackets, the S$8,000/month CPF ceiling, and your selected residency status.
      </p>
      <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-sm text-slate-700 dark:text-slate-300 mb-6 space-y-2 not-prose">
        <div className="font-bold text-slate-900 dark:text-white">
          Verified Reverse Net-to-Gross Example: Target S$6,000/month Net (S$72,000/year, with S$1,000 EIR)
        </div>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm leading-relaxed">
          <li>
            <strong>Singapore Citizen / Year 3+ PR (20% CPF):</strong> Requires{' '}
            <strong>S$93,655.91/year (S$7,804.66/month)</strong> gross salary. Employee CPF is S$18,731.18, IRAS income tax is S$2,924.73, and Total Employer Cost (with 17% employer CPF) is <strong>S$109,577.41/year</strong>.
          </li>
          <li>
            <strong>Employment Pass (EP) Tax Resident ≥183 Days (0% CPF):</strong> Requires{' '}
            <strong>S$74,924.73/year (S$6,243.73/month)</strong> gross salary, with S$2,924.73 in IRAS income tax and S$0 CPF.
          </li>
        </ul>
      </div>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Using a live net to gross salary calculator Singapore workflow helps both local candidates and incoming expatriates benchmark counter-offers without manually guessing across CPF caps or marginal bracket jumps.
      </p>

      {/* H2 #3: Employer CPF Payroll Cost Breakdown & Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Employer CPF Payroll Cost Breakdown (17% Employer Contribution)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        For founders, finance leads, and HR teams budgeting Singapore headcount, base salary is only part of the hiring budget. Our Singapore employer cost calculator CPF ledger adds the mandatory <strong>17% employer CPF contribution</strong> (capped at S$1,360/month or S$16,320/year on Ordinary Wages) directly on top of gross pay. That gives hiring managers a practical CPF employer cost calculator Singapore 2026 view alongside employee take-home pay—acting as a lightweight Singapore total cost of employment calculator 2026 without spreadsheet setup. Every row below was verified directly through our Singapore salary calculator employer CPF contribution engine (with the default S$1,000 IRAS Earned Income Relief enabled for tax residents aged below 55):
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Scenario (Age ≤55)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee CPF (20%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Chargeable Income</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">IRAS Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Take-Home</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer CPF / CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Citizen · S$60,000 (S$5k/mo)</td>
              <td className="p-3">S$12,000</td>
              <td className="p-3">S$47,000</td>
              <td className="p-3">S$1,040.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$46,960 (S$3,913.33/mo)</td>
              <td className="p-3">+S$10,200 / S$70,200</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Citizen · S$96,000 (S$8k/mo Cap)</td>
              <td className="p-3">S$19,200</td>
              <td className="p-3">S$75,800</td>
              <td className="p-3">S$3,056.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$73,744 (S$6,145.33/mo)</td>
              <td className="p-3">+S$16,320 / S$112,320</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Citizen · S$120,000 (S$10k/mo)</td>
              <td className="p-3">S$19,200</td>
              <td className="p-3">S$99,800</td>
              <td className="p-3">S$5,627.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$95,173 (S$7,931.08/mo)</td>
              <td className="p-3">+S$16,320 / S$136,320</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Citizen · S$120k + S$15,300 SRS</td>
              <td className="p-3">S$19,200</td>
              <td className="p-3">S$84,500</td>
              <td className="p-3">S$3,867.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$81,632.50 (S$6,802.71/mo)</td>
              <td className="p-3">+S$16,320 / S$136,320</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Citizen · S$240,000 (S$20k/mo)</td>
              <td className="p-3">S$19,200</td>
              <td className="p-3">S$219,800</td>
              <td className="p-3">S$24,912.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$195,888 (S$16,324.00/mo)</td>
              <td className="p-3">+S$16,320 / S$256,320</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">EP Resident ≥183d · S$96,000</td>
              <td className="p-3">S$0</td>
              <td className="p-3">S$95,000</td>
              <td className="p-3">S$5,075.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$90,925 (S$7,577.08/mo)</td>
              <td className="p-3">S$0 / S$96,000</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">EP Resident ≥183d · S$120,000</td>
              <td className="p-3">S$0</td>
              <td className="p-3">S$119,000</td>
              <td className="p-3">S$7,835.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$112,165 (S$9,347.08/mo)</td>
              <td className="p-3">S$0 / S$120,000</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Non-Resident &lt;183d · S$96,000</td>
              <td className="p-3">S$0</td>
              <td className="p-3">S$96,000</td>
              <td className="p-3">S$14,400.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">S$81,600 (S$6,800.00/mo)</td>
              <td className="p-3">S$0 / S$96,000</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #4: How SRS & CPF Cash Top-Up Relief Lowers IRAS Income Tax */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        How SRS &amp; CPF Cash Top-Up Relief Lowers IRAS Income Tax
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Opening the optional relief drawer turns the tool into a practical Singapore salary calculator SRS tax relief planner. Under IRAS guidelines, voluntary Supplementary Retirement Scheme (SRS) contributions—capped at <strong>S$15,300/year</strong> for Citizens/PRs or <strong>S$35,700/year</strong> for foreigners—and qualifying CPF Special/Retirement Account cash top-ups reduce your IRAS Chargeable Income dollar for dollar, within the overall <strong>S$80,000</strong> personal income tax relief cap per Year of Assessment.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        One common pitfall in generic calculators is treating SRS like a pre-CPF salary sacrifice. In Singapore, SRS contributions <strong>never reduce your CPF-liable wages</strong>. As our Singapore SRS tax relief calculator 2026 example above shows, a Citizen earning S$120,000/year who tops up S$15,300 into SRS still pays the full S$19,200 employee CPF and receives S$16,320 employer CPF—while their IRAS tax bill falls from S$5,627.00 to S$3,867.50, saving <strong>S$1,759.50</strong> at the 11.5% marginal bracket.
      </p>

      {/* H2 #5: Convert SGD Salary Across 6 Pay Periods & Export CSV Payslip + Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Convert SGD Salary Across 6 Pay Periods &amp; Export CSV Payslip
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Whether you are weighing an hourly contracting rate against a salaried role, you can use the frequency buttons above as an hourly to annual salary calculator Singapore tool or a Singapore monthly to annual salary converter SGD reference. Switch between <strong>6 input pay frequencies</strong>—Annual (1), Monthly (12), Biweekly (26), Weekly (52), Daily (260 working days), and Hourly (2,080 hours)—and review the synchronized 9-period compensation matrix (which adds Semi-Annual, Quarterly, and Semi-Monthly views). When you want to keep a copy for budgeting in Excel or Google Sheets, click <strong>Export CSV Payslip</strong> for a one-click Singapore salary calculator CSV payslip export (<code>singapore-payslip-2026.csv</code>); this Singapore salary calculator CSV export sanitizes spreadsheet formulas and runs completely in your browser.
      </p>

      <h3 className="text-lg font-bold tracking-tight mt-6 mb-3 text-slate-900 dark:text-white">
        How KivaroTools Compares to Leading Singapore Salary &amp; Tax Calculators
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is an objective comparison of what KivaroTools covers versus official Singapore government calculators and popular payroll tools as of 2026:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature / Capability</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">IRAS Tax Calculator</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">SalaryAfterTax.com</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">StashAway.sg</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Talenox.com.sg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 S$8,000 CPF OW Ceiling + IRAS Unified</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Unified IRAS + CPF)</td>
              <td className="p-3">Tax only (no CPF)</td>
              <td className="p-3">Yes (basic)</td>
              <td className="p-3">Tax relief focus</td>
              <td className="p-3">CPF focus (separate)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">EP ≥183d Resident vs. &lt;183d Non-Resident</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Both explicitly modeled</td>
              <td className="p-3">Separate XLS files</td>
              <td className="p-3">Limited</td>
              <td className="p-3">Resident only</td>
              <td className="p-3">CPF / PR tiers only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Built-in (live)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer CPF Cost (17% CTC)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (in ledger &amp; CSV)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (CPF only)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">SRS Tax Relief Modeling</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (CPF-isolated, S$80k cap)</td>
              <td className="p-3">Yes (Excel sheet)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">CSV Payslip Export &amp; Signup</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">1-Click CSV · No signup</td>
              <td className="p-3">XLS download · No signup</td>
              <td className="p-3">No CSV · No signup</td>
              <td className="p-3">No CSV · Promo CTA</td>
              <td className="p-3">Paid HR software</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #6: Tax Residency Rules, Scope Exclusions & FAQs */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Tax Residency Rules (≥183 Days), Scope Exclusions &amp; FAQs
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Many generic calculators mistakenly apply a flat 15% tax rate to all foreign workers. To serve as an accurate Singapore Employment Pass salary tax calculator, our residency dropdown separates full-year EP and S-Pass holders (<strong>≥183 days in Singapore</strong>, who are IRAS tax residents paying progressive 0%–24% rates with 0% CPF) from short-term assignees (<strong>&lt;183 days</strong>, who pay the higher of flat 15% or progressive resident rates with no personal reliefs).
      </p>

      {/* Statutory Provenance & Exclusions Box */}
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2 not-prose">
        <div>
          <strong className="text-slate-900 dark:text-slate-100">Ruleset Identifier:</strong> SG-IRAS-2026.2
        </div>
        <div>
          <strong className="text-slate-900 dark:text-slate-100">Official Sources:</strong>{' '}
          <a
            href="https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            IRAS Individual Income Tax Rates
          </a>
          {' · '}
          <a
            href="https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-reliefs-rebates-and-deductions/tax-reliefs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            IRAS Personal Tax Reliefs (S$80k Cap)
          </a>
          {' · '}
          <a
            href="https://www.cpf.gov.sg/service/article/what-is-the-ordinary-wage-ow-ceiling"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            CPF Board OW Ceiling (S$8,000/mo)
          </a>
        </div>
        <div>
          <strong className="text-slate-900 dark:text-slate-100">Tax Year Scope:</strong> 2026 Income Basis Period (1 Jan – 31 Dec 2026, assessed in YA 2027; no personal income tax rebate announced for YA 2026). Last Verified: 2026-12-01.
        </div>
        <div>
          <strong className="text-slate-900 dark:text-slate-100">Explicit Scope Exclusions:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs leading-relaxed">
            <li>Graduated CPF rates for 1st-year and 2nd-year Singapore Permanent Residents (SPR)</li>
            <li>Age-stepped CPF rates for employees aged above 55 (next statutory rate increase takes effect 1 January 2027)</li>
            <li>Additional Wage (AW) CPF ceiling formula for bonuses and 13th-month AWS (S$102,000 minus Ordinary Wages subject to CPF)</li>
            <li>Employer Skills Development Levy (SDL, 0.25%, S$2–S$11.25/mo) and Foreign Worker Levy (FWL)</li>
            <li>Family-specific IRAS reliefs (NSman, Qualifying Child, Working Mother Child Relief, Parent, or Spouse reliefs)</li>
          </ul>
        </div>
      </div>

      {/* Visible FAQs */}
      <div className="space-y-3 mb-6 not-prose">
        {SINGAPORE_SALARY_FAQS.map((faq, index) => (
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
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      {/* Related Calculators & Verified Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Compare Global Salary &amp; Take-Home Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            Global Salary Calculator Hub
          </Link>
          <Link
            href="/finance/salary-calculator/india"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            India Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UAE Salary Calculator (0% Tax)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Australia Salary Calculator (ATO)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS)
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator (CRA)
          </Link>
          <Link
            href="/contact"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Report a Tax Year Update
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
        <strong>Disclaimer:</strong> This calculator provides gross-to-net and employer CPF estimates for individual financial planning using 2026 IRAS resident/non-resident rates and standard age ≤55 CPF schedules. Actual IRAS Notice of Assessment amounts and monthly payroll withholding may differ based on additional reliefs, bonuses, age-tiered CPF rates, or PR Year 1–2 schedules. It does not constitute formal tax, legal, or payroll advice.
      </div>
    </article>
  );
}