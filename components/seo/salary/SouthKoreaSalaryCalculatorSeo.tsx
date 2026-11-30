import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SOUTH_KOREA_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the 2026 South Korea 4 Major Insurances (4대보험) rates and National Pension cap?',
    answer:
      'For the 2026 tax year (post-July 2026 ceiling), salaried employees contribute four mandatory social insurances totaling roughly 9.72% of taxable pay below the pension cap: (1) National Pension (국민연금): 4.75% employee / 4.75% employer (9.5% total), capped at a standard monthly income ceiling of ₩6,590,000 (₩79,080,000/yr; max ₩313,025/mo or ₩3,756,300/yr); (2) National Health Insurance (건강보험): 3.595% each; (3) Long-Term Care Insurance (장기요양보험): 13.14% of the NHI premium (~0.4724% each); and (4) Employment Insurance (고용보험): 0.90% employee and 1.15%–1.75% employer.',
  },
  {
    question: 'When does South Korea National Pension rise from 9.5% to 10.0%?',
    answer:
      'Under South Korea’s phased National Pension reform, the combined contribution rate rose from 9.0% (2025) to 9.5% (4.75% each) on 1 January 2026, and is scheduled to increase by another 0.5 percentage points to 10.0% (5.00% employee / 5.00% employer) on 1 January 2027. The standard monthly income ceiling also resets annually every 1 July.',
  },
  {
    question: 'What are the 2026 South Korea NTS income tax brackets and Local Income Tax rate?',
    answer:
      'After deducting the Earned Income Deduction, ₩1,500,000 Basic Personal Deduction, and all four employee social insurances, South Korea’s 8 progressive National Tax Service (NTS) brackets are: 6% up to ₩14M; 15% from ₩14M to ₩50M; 24% from ₩50M to ₩88M; 35% from ₩88M to ₩150M; 38% from ₩150M to ₩300M; 40% from ₩300M to ₩500M; 42% from ₩500M to ₩1B; and 45% above ₩1B. A mandatory 10% Local Income Tax (지방소득세) surtax is added to net National Income Tax, bringing the top combined marginal rate to 49.5%.',
  },
  {
    question: 'How do the Earned Income Deduction (근로소득공제) and Article 59 Earned Income Tax Credit work?',
    answer:
      'Salaried workers receive two layers of statutory relief. First, the 5-tier Earned Income Deduction (Art. 47) subtracts up to ₩20,000,000 from taxable gross salary before brackets apply. Second, the Earned Income Tax Credit (Art. 59) directly reduces calculated National Income Tax by 55% on the first ₩1,300,000 of tax plus 30% on the remainder, subject to salary-tiered caps ranging from ₩740,000 (≤₩33M gross) down to ₩660,000 (≤₩70M), ₩500,000 (≤₩120M), and ₩200,000 (above ₩120M).',
  },
  {
    question: 'How does the non-taxable meal allowance (비과세 식대) affect Korean take-home pay?',
    answer:
      'If your employer does not provide free meals, up to ₩200,000 per month (₩2,400,000 per year) of your contractual salary can be designated as non-taxable meal allowance. That portion is exempt from both NTS income tax and all 4 Major Insurances while staying in your take-home cash—on a ₩60,000,000 salary, claiming the full ₩2,400,000 allowance increases annual net pay by roughly ₩570,936.',
  },
  {
    question: 'How do I calculate reverse net-to-gross salary in South Korea?',
    answer:
      'Enter any starting salary above to open the Reverse Net-to-Gross Solver inside the insights panel, type your target monthly or annual take-home pay in KRW, and the solver runs a 60-iteration bisection search over the 2026 NTS and 4대보험 engine. For example, taking home ₩4,000,000/month (₩48,000,000/year) as a single resident requires an annual gross salary of ₩57,776,120 (₩4,814,677/month) with zero meal allowance.',
  },
  {
    question: 'What is included in Total Employer Cost (CTC) in South Korea, and what is excluded?',
    answer:
      'Our base Employer Cost (CTC) adds mandatory employer-side 4 Major Insurances on top of contractual gross pay: 4.75% National Pension (capped at ₩6,590,000/mo), 3.595% Health Insurance, 0.4724% Long-Term Care, and 1.15% baseline Employment Insurance (~9.97% below the NPS cap). Employers must budget separately for industry-specific Industrial Accident Compensation Insurance (산재보험 / IACI, 0.6%–18.6%), higher EI tiers for companies with 150+ employees (1.35%–1.75%), and statutory Severance Pay accrual (퇴직금, ~8.33% or one month per year after 1 year of service).',
  },
  {
    question: 'Should foreign workers in South Korea choose progressive tax or the 19% flat tax?',
    answer:
      'Eligible foreign employees starting work in Korea by 31 December 2026 can elect a 19% flat income tax rate (20.9% including 10% local income tax) for up to 20 years, but electing it forfeits all income deductions, non-taxable meal allowances, and tax credits. Because progressive deductions are generous at lower and mid incomes, the 19% flat tax generally only beats progressive brackets above roughly ₩130M–₩150M/year. This calculator models the standard progressive regime only.',
  },
  {
    question: 'How does this Korea salary calculator handle 6 pay frequencies?',
    answer:
      'All 2026 NTS brackets, Earned Income Deductions, and the ₩79,080,000 annual NPS ceiling are evaluated on an annualized basis and converted across 6 standard pay periods: Annual (1), Monthly (12), Biweekly (26), Weekly (52), Daily (260 working days), and Hourly (2,080 working hours).',
  },
  {
    question: 'Why use KivaroTools as a Saramin salary calculator English alternative?',
    answer:
      'Korean portals such as Saramin (사람인) and JobKorea (잡코리아) are built strictly in Korean, show only employee-side estimates, and omit reverse net-to-gross solving and employer CTC. KivaroTools gives English-speaking expats, international hires, and HR teams a complete 2026 KRW breakdown—itemized 4대보험, split National and Local tax, reverse net-to-gross, employer cost, and CSV payslip export—with no login or email gate.',
  },
  {
    question: 'Can I export my South Korea payslip to CSV, and is my salary data kept private?',
    answer:
      'Yes. Click Export CSV Payslip in the Annual Payroll Waterfall Ledger to download an RFC-4180 formula-safe CSV file containing itemized per-period and annualized National Tax, Local Tax, all 4 Major Insurances, Net Take-Home Pay, Employer Cost, and the KR-NTS-2026.2 Ruleset ID. All calculations execute locally in your browser without sending your salary figures to a server.',
  },
];

export default function SouthKoreaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SOUTH_KOREA_SALARY_FAQS.map((faq) => ({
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
      {/* FAQPage Structured Data (matches visible FAQs 1:1) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Section 1: Overview & 2026 Statutory Breakdown */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        South Korea Salary Calculator (2026): KRW Take-Home Pay, NTS Tax &amp; 4 Major Insurances
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Whether you are negotiating a Seoul tech offer, relocating as an expat, or budgeting local headcount, this <strong>South Korea salary calculator English 2026</strong> edition converts any annual or monthly KRW package into exact net take-home pay (<em>실수령액</em>). Built as a transparent, English-first <strong>Korea salary calculator</strong>, <strong>Korea 4 major insurances calculator English</strong> guide, and <strong>Saramin salary calculator English alternative</strong>, it models the active <strong>2026</strong> National Tax Service (NTS) progressive brackets, the mandatory 10% Local Income Tax (<em>지방소득세</em>), and all four 2026 statutory social insurances (<em>4대보험</em>).
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Unlike outdated calculators still running 2025 withholding rates, our <strong>South Korea national pension 9.5% calculator 2026</strong> reflects the 1 January 2026 pension reform (<strong>4.75% employee / 4.75% employer</strong>) and the 1 July 2026 standard monthly income ceiling of <strong>₩6,590,000/month</strong> (₩79,080,000/year), alongside updated 2026 National Health Insurance (<strong>3.595%</strong>), Long-Term Care Insurance (<strong>13.14% of NHI ≈ 0.4724%</strong>), and Employment Insurance (<strong>0.90% employee / 1.15% baseline employer</strong>). Together, our <strong>Korea 4 major insurances calculator 2026</strong> captures roughly <strong>9.72%</strong> in employee social deductions below the pension cap before progressive income tax applies.
      </p>

      {/* Section 2: How Gross-to-Net, Reverse Net-to-Gross & Employer Cost Work */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        How Gross-to-Net, Reverse Net-to-Gross &amp; Employer Cost Are Calculated in Korea
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every calculation in this <strong>gross to net salary calculator South Korea</strong> follows four statutory steps under the Korean Income Tax Act (<em>소득세법</em>), and also powers our built-in <strong>net to gross salary calculator South Korea</strong> solver and <strong>employer cost calculator South Korea</strong> ledger:
      </p>
      <ol className="list-decimal pl-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Exclude Non-Taxable Meal Allowance (비과세 식대):</strong> Up to ₩200,000/month (₩2,400,000/year) is subtracted from taxable pay if your employer does not provide free meals. That allowance avoids both NTS tax and 4 Major Insurances while remaining in your take-home cash.
        </li>
        <li>
          <strong>Deduct 2026 4 Major Insurances (4대보험):</strong> Employee contributions for National Pension (4.75%, capped at ₩6,590,000/mo), National Health Insurance (3.595%), Long-Term Care (13.14% of NHI), and Employment Insurance (0.90%) are calculated—and under Articles 51-3 and 52 of the Income Tax Act, all four employee insurance premiums are 100% deductible when computing taxable income.
        </li>
        <li>
          <strong>Apply Earned Income Deduction &amp; 8 NTS Brackets:</strong> Your taxable base equals Taxable Gross minus the 5-tier Earned Income Deduction (<em>근로소득공제</em>, up to ₩20,000,000), the ₩1,500,000 Basic Personal Deduction (<em>기본공제</em>), and employee 4대보험. NTS progressive brackets (6% to 45%) apply to that base, minus the Article 59 Earned Income Tax Credit (caps from ₩740,000 down to ₩200,000 above ₩120M).
        </li>
        <li>
          <strong>Add 10% Local Income Tax &amp; Compute Employer Cost (CTC):</strong> A mandatory 10% municipal surtax (<em>지방소득세</em>) is added to net National Income Tax. On the employer side, our <strong>South Korea employer cost calculator</strong> adds matched NPS (4.75%), NHI (3.595%), LTCI (0.4724%), and baseline EI (1.15%) to gross pay, while disclosing separate employer obligations for Industrial Accident Insurance (<em>산재보험</em>, 0.6%–18.6%) and statutory Severance Pay (<em>퇴직금</em>, ~8.33% after 1 year).
        </li>
      </ol>

      {/* Section 3: Worked 2026 Examples (Synced 1:1 to Patched Engine) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 South Korea Monthly Net Salary &amp; Take-Home Pay Examples (KRW)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        The table below shows verified 2026 outputs from our <strong>South Korea take home pay calculator KRW</strong> engine for a single resident employee with ₩0 non-taxable meal allowance across four benchmark Korean salaries, including <strong>Korea monthly net salary calculator KRW</strong> figures and base employer cost:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross (KRW)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">2026 4대보험 (Emp)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">NTS + 10% Local Tax</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Net (실수령액)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net Pay</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Base Employer CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₩40,000,000</td>
              <td className="p-3">₩3,886,953</td>
              <td className="p-3">₩1,716,503</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₩34,396,544</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₩2,866,379 / mo</td>
              <td className="p-3">₩43,986,953</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₩60,000,000</td>
              <td className="p-3">₩5,830,430</td>
              <td className="p-3">₩4,474,729</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₩49,694,841</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₩4,141,237 / mo</td>
              <td className="p-3">₩65,980,430</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₩80,000,000</td>
              <td className="p-3">₩7,730,206 <span className="text-[11px] text-slate-400">(NPS capped)</span></td>
              <td className="p-3">₩8,167,226</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₩64,102,568</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₩5,341,881 / mo</td>
              <td className="p-3">₩87,930,206</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₩120,000,000</td>
              <td className="p-3">₩9,717,160 <span className="text-[11px] text-slate-400">(NPS capped)</span></td>
              <td className="p-3">₩18,514,644</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₩91,768,197</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₩7,647,350 / mo</td>
              <td className="p-3">₩130,017,160</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Reverse Net-to-Gross & Meal Allowance Worked Callouts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6 not-prose">
        <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
            Reverse Net-to-Gross Example (₩4,000,000/mo Net)
          </h3>
          <p className="leading-relaxed m-0">
            Using our <strong>South Korea net to gross salary calculator</strong>, targeting <strong>₩4,000,000/month</strong> (₩48,000,000/year) in net take-home pay requires a 2026 contractual gross salary of <strong>₩57,776,120/year</strong> (<strong>₩4,814,677/month</strong>) for a single filer with no meal allowance.
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/50 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
            Non-Taxable Meal Allowance Impact (₩60M Salary)
          </h3>
          <p className="leading-relaxed m-0">
            Adding the statutory <strong>₩2,400,000/year</strong> (₩200,000/mo) <em>비과세 식대</em> exemption on a ₩60,000,000 salary lowers 4대보험 to ₩5,597,213 and income tax to ₩4,137,010, raising annual net pay from ₩49,694,841 to <strong>₩50,265,777</strong> (<strong>+₩570,936/year</strong> saved).
          </p>
        </div>
      </div>

      {/* Section 4: Competitor Comparison Matrix */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        South Korea Salary Calculator Comparison: KivaroTools vs. Leading Korean Payroll Tools
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is how KivaroTools compares against the top English and Korean payroll calculators as a <strong>Korean salary after tax calculator</strong>, <strong>Korea 4 major insurance calculator</strong>, and <strong>Korea tax calculator 2026</strong>:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[780px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Capability / 2026 Feature</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Dev-Korea</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">KOISRA UP</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Seoulstart</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Dalbit Korea</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">NTS English</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 4대보험 (9.5% NPS &amp; ₩6.59M Cap)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (All 4 itemized)</td>
              <td className="p-3">Stale 2025 rates</td>
              <td className="p-3">Yes (2026)</td>
              <td className="p-3">Pre-Jul ₩6.37M cap</td>
              <td className="p-3">4대보험 only</td>
              <td className="p-3">No (Tax only)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">8 NTS Brackets + 10% Local Tax</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Split + Slab Audit)</td>
              <td className="p-3">Summary total</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (+ 19% flat)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (60-iter solver)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer Cost (CTC) Breakdown</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (All 4 itemized)</td>
              <td className="p-3">No</td>
              <td className="p-3">Partial</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (4대보험)</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Non-Taxable Meal Allowance (₩200k/mo)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Capped ₩2.4M/yr)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">6 Pay Periods, CSV Export &amp; Access</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">6 Periods · CSV · No Gate</td>
              <td className="p-3">Monthly/Annual · No CSV</td>
              <td className="p-3">Email-gated · No CSV</td>
              <td className="p-3">Annual · No CSV</td>
              <td className="p-3">Monthly · No CSV</td>
              <td className="p-3">Annual · No CSV</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 5: Statutory Provenance & Ruleset Details */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance &amp; 2026 Ruleset Details
      </h2>
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2.5 not-prose">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div><strong className="text-slate-800 dark:text-slate-200">Ruleset Identifier:</strong> KR-NTS-2026.2</div>
          <div><strong className="text-slate-800 dark:text-slate-200">Active Tax Year:</strong> 2026 (1 January – 31 December 2026)</div>
          <div><strong className="text-slate-800 dark:text-slate-200">Primary Authorities:</strong> National Tax Service (NTS / 국세청), NPS &amp; NHIS</div>
          <div><strong className="text-slate-800 dark:text-slate-200">Last Verified:</strong> 2026-11-30</div>
        </div>
        <div className="text-xs pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
          <strong className="text-slate-800 dark:text-slate-200 block">Primary Statutory Sources:</strong>
          <ul className="list-disc pl-5 space-y-0.5">
            <li>
              <a href="https://www.nts.go.kr/english/cm/cntnts/cntntsView.do?mi=10793&cntntsId=8644" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                National Tax Service (NTS) — Individual Income Tax Rates &amp; Calculation
              </a>
            </li>
            <li>
              <a href="https://www.nps.or.kr/eng/ntnlpnsplan/cntb/getOHAI0013M0.do" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                National Pension Service (NPS) — 2026 9.5% Contribution Rate &amp; Monthly Ceiling
              </a>
            </li>
            <li>
              <a href="https://www.nhis.or.kr/english/index.do" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                National Health Insurance Service (NHIS) — 2026 Health &amp; Long-Term Care Rates
              </a>
            </li>
          </ul>
        </div>
        <div className="text-xs pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <strong className="text-slate-800 dark:text-slate-200 block mb-1">Documented Statutory Exclusions (Not Modeled in Current Engine):</strong>
          <ul className="list-disc pl-5 space-y-0.5">
            <li>19% Foreign Worker Flat Tax election (<em>외국인 단일세율</em>, 20.9% incl. local tax)</li>
            <li>Spouse &amp; dependent family deductions (<em>부양가족공제</em>) beyond single resident filer</li>
            <li>Year-end settlement (<em>연말정산</em>) credits: IRP/pension savings (12%–15% up to ₩9M), credit card, medical, education, and housing credits</li>
            <li>Employer-only Industrial Accident Insurance (<em>산재보험</em>, 0.6%–18.6%) and statutory Severance Pay accrual (<em>퇴직금</em>, ~8.33%)</li>
          </ul>
        </div>
        <div className="text-xs pt-2 border-t border-slate-200/70 dark:border-slate-800">
          Notice a tax-year rollover or mid-year NPS ceiling change before we update?{' '}
          <Link href="/contact" className="font-semibold text-blue-600 dark:text-blue-400 underline">
            Report a statutory update via our Contact page
          </Link>
          .
        </div>
      </div>

      {/* Section 6: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions: South Korea Tax, 4대보험 &amp; Take-Home Pay
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {SOUTH_KOREA_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h3>
              <span className="text-slate-400 group-open:rotate-180 transition-transform shrink-0">&#9662;</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      {/* Related Calculators & Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Compare Other Country Salary &amp; Financial Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/japan"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Japan Salary Calculator (NTA)
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator (IRAS)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS)
          </Link>
          <Link
            href="/finance/salary-calculator/new-zealand"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            New Zealand Salary Calculator (IRD)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC)
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (BMF)
          </Link>
          <Link
            href="/finance/salary-calculator/switzerland"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Switzerland Salary Calculator
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mortgage Payment Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Compound Interest &amp; Retirement
          </Link>
        </div>
      </div>

      {/* Legal / Financial Planning Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 not-prose leading-relaxed">
        <strong>Disclaimer:</strong> This South Korea take-home pay calculator is provided for personal financial planning and gross-to-net estimation. Monthly payroll withholding uses the NTS Simplified Withholding Tax Table (<em>근로소득 간이세액표</em>) and reconciles during annual year-end settlement (<em>연말정산</em>). Consult a licensed Korean tax accountant (<em>세무사</em>) for formal tax filings or expat flat-tax elections.
      </div>
    </article>
  );
}