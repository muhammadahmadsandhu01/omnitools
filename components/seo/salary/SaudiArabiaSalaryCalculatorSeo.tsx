import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SAUDI_SALARY_FAQS: FaqItem[] = [
  {
    question: 'Do expats pay personal income tax or GOSI in Saudi Arabia in 2026?',
    answer:
      'No. Under ZATCA regulations, Saudi Arabia levies 0% personal income tax on employment salaries for both expatriates and Saudi nationals. Salaried expats also pay 0% employee GOSI, meaning take-home pay equals 100% of contractual gross salary (before any voluntary savings). Employers pay a mandatory 2% GOSI Occupational Hazards contribution on Basic Salary plus Housing Allowance up to SAR 45,000/month.',
  },
  {
    question: 'How much GOSI is deducted from a Saudi national vs. an expatriate salary in 2026?',
    answer:
      'Expatriates have 0% GOSI deducted from their salary (2% employer Occupational Hazards only). Legacy Saudi nationals first registered with GOSI before 3 July 2024 pay 9.75% employee GOSI (9.0% Annuities + 0.75% SANED) and their employer pays 11.75%. New-system Saudi nationals first registered on or after 3 July 2024 pay 10.75% employee GOSI (10.0% Annuities + 0.75% SANED) and their employer pays 12.75% from 1 July 2026 through 30 June 2027.',
  },
  {
    question: 'What changed on 1 July 2026 for newly hired Saudi nationals under the New Social Insurance Law?',
    answer:
      'Under Royal Decree M/273 (effective 3 July 2024), Saudi nationals entering the labor market for the first time with no prior GOSI contribution history follow a phased annual Annuities increase of +0.5% for both employee and employer every 1 July through 2028. On 1 July 2026, the new-system Annuities rate rose from 9.5% to 10.0% per side, bringing total employee GOSI to 10.75% and employer GOSI to 12.75% (23.5% combined).',
  },
  {
    question: 'Does changing employers move a Saudi worker to the new GOSI system?',
    answer:
      'No. GOSI cohort assignment depends on when a Saudi national first registered any contribution period. Employees who had GOSI contributions prior to 3 July 2024 remain permanently under the Legacy 9.75% employee / 11.75% employer schedule even if they switch companies in 2026 or later.',
  },
  {
    question: 'Is GOSI calculated on Basic + Housing Allowance or total Gross Salary?',
    answer:
      'GOSI is calculated strictly on Basic Salary plus Housing Allowance (cash or in-kind), subject to a statutory floor of SAR 1,500/month and a ceiling of SAR 45,000/month. Transport, food, and communication allowances are exempt from GOSI. Use the optional Exempt Allowances field in the calculator above to exclude non-housing allowances from the GOSI base.',
  },
  {
    question: 'What is the maximum monthly GOSI deduction and cap in 2026?',
    answer:
      'The statutory GOSI insurable wage ceiling in 2026 is SAR 45,000/month (SAR 540,000/year). For Legacy Saudi nationals (9.75%), the maximum employee deduction is SAR 4,387.50/month (SAR 52,650/year) and maximum employer GOSI is SAR 5,287.50/month (SAR 63,450/year). For New-System Saudi nationals (10.75%), the maximum employee deduction is SAR 4,837.50/month (SAR 58,050/year) and maximum employer GOSI is SAR 5,737.50/month (SAR 68,850/year). For expats, maximum employer Occupational Hazards is SAR 900/month (SAR 10,800/year).',
  },
  {
    question: 'How much does an employer pay on top of a SAR 20,000/month salary in Saudi Arabia?',
    answer:
      'On a SAR 20,000/month (SAR 240,000/year) insurable salary: for an expat, the employer pays SAR 400/month (SAR 4,800/year) at 2% for a total Cost to Company of SAR 20,400/month (SAR 244,800/year). For a Legacy Saudi national (11.75%), employer GOSI is SAR 2,350/month (SAR 28,200/year) for a CTC of SAR 22,350/month. For a New-System Saudi national (12.75%), employer GOSI is SAR 2,550/month (SAR 30,600/year) for a CTC of SAR 22,550/month.',
  },
  {
    question: 'How do I calculate the gross SAR salary needed for SAR 18,000 or SAR 20,000/month net?',
    answer:
      'Switch to the Reverse Net-to-Gross tab at the top of the calculator and enter your target monthly net pay. For SAR 18,000/month net: an expat needs SAR 18,000.00/month gross, a Legacy Saudi national (9.75%) needs SAR 19,944.60/month (SAR 239,335.18/year), and a New-System Saudi national (10.75%) needs SAR 20,168.07/month (SAR 242,016.81/year). For SAR 20,000/month net: Legacy Saudi needs SAR 22,160.66/month and New-System Saudi needs SAR 22,408.96/month.',
  },
  {
    question: 'Are End-of-Service Benefits (EOSB) or Dependent Fees deducted from monthly salary?',
    answer:
      'No. End-of-Service Benefits (EOSB gratuity under Saudi Labor Law Articles 84–85) are accrued by the employer and paid upon contract termination rather than deducted from monthly pay. Expatriate dependent/Iqama fees (SAR 400/month per dependent) are paid separately to Jawazat/Absher rather than withheld by GOSI, and business Zakat does not apply to salaried employment income.',
  },
];

export default function SaudiArabiaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SAUDI_SALARY_FAQS.map((faq) => ({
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
      {/* FAQPage JSON-LD strictly matching the visible FAQs below */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Section 1: Saudi National vs Expat Take-Home Pay */}
      <h2
        id="saudi-vs-expat-take-home"
        className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white"
      >
        Saudi National vs. Expat Take-Home Pay (0% Income Tax &amp; 2026 GOSI)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>Saudi Arabia salary calculator 2026</strong> models exact gross-to-net take-home pay in Saudi Riyals (SAR) under current 2026{' '}
        <strong>General Organization for Social Insurance (GOSI)</strong> and{' '}
        <strong>Zakat, Tax and Customs Authority (ZATCA)</strong> rules. Whether you are comparing a{' '}
        <strong>Saudi expatriate vs. Saudi national salary</strong> or verifying a job offer in Riyadh or Jeddah, Saudi Arabia levies{' '}
        <strong>0% personal income tax</strong> on employment wages—making GOSI social insurance the only mandatory statutory payroll deduction.
      </p>
      <p className="mb-5 leading-relaxed text-slate-600 dark:text-slate-400">
        As a dedicated <strong>Saudi Arabia expat salary calculator 2026</strong> and{' '}
        <strong>Saudi GOSI deduction calculator 2026</strong>, the tool separates all three active 2026 worker cohorts:
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Worker Cohort</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Income Tax (ZATCA)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee GOSI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer GOSI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Combined GOSI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Expatriate (Non-Saudi)
              </td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">0%</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">0% (100% Net)</td>
              <td className="p-3">2.00% (Occupational Hazards)</td>
              <td className="p-3 font-medium">2.00%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Saudi National — Legacy (First Registered &lt; 3 Jul 2024)
              </td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">0%</td>
              <td className="p-3 font-semibold">9.75% (9.0% Annuities + 0.75% SANED)</td>
              <td className="p-3">11.75% (9.0% + 0.75% + 2.0% OH)</td>
              <td className="p-3 font-medium">21.50%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Saudi National — New System (≥ 3 Jul 2024 · Jul 2026 Rate)
              </td>
              <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">0%</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">
                10.75% (10.0% Annuities + 0.75% SANED)
              </td>
              <td className="p-3">12.75% (10.0% + 0.75% + 2.0% OH)</td>
              <td className="p-3 font-medium">23.50%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mb-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Under <strong>Royal Decree M/273</strong> (the new Social Insurance Law effective 3 July 2024), our{' '}
        <strong>GOSI calculator for Saudi Arabia&apos;s new system</strong> tracks the phased annual +0.5% Annuities increase every 1 July for first-time Saudi entrants: 9.75%/11.75% (Jul 2024), 10.25%/12.25% (Jul 2025),{' '}
        <strong>10.75%/12.75% (active Jul 2026 – Jun 2027)</strong>, 11.25%/13.25% (Jul 2027), and 11.75%/13.75% from July 2028 onward. Legacy Saudi contributors remain permanently at the <strong>GOSI 9.75% salary deduction</strong> rate even when changing employers, and <strong>SANED unemployment insurance</strong> remains fixed at 0.75% employee + 0.75% employer across both systems.
      </p>

      {/* Section 2: Net-to-Gross Reverse Salary Calculator */}
      <h2
        id="reverse-net-to-gross"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Net-to-Gross Reverse Salary Calculator (Saudi Arabia · SAR)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Negotiating a target take-home package? Switch to the <strong>Reverse Net-to-Gross</strong> tab inside our{' '}
        <strong>Saudi Arabia net-to-gross salary calculator</strong> (also used as a{' '}
        <strong>KSA net to gross calculator</strong> or <strong>Saudi Arabia reverse salary calculator in SAR</strong>) to find the exact contractual gross salary required to clear a specific monthly or annual net figure.
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Target SAR 18,000/month net:</strong> An expatriate requires <strong>SAR 18,000.00/month</strong> gross (0% employee GOSI). A Legacy Saudi national (9.75%) needs <strong>SAR 19,944.60/month</strong> (SAR 239,335.18/year), while a New-System Saudi national (10.75%) needs <strong>SAR 20,168.07/month</strong> (SAR 242,016.81/year).
        </li>
        <li>
          <strong>Gross salary needed for 20,000 SAR net in Saudi Arabia:</strong> Legacy Saudi nationals need <strong>SAR 22,160.66/month</strong> (SAR 265,927.98/year) and New-System Saudi nationals need <strong>SAR 22,408.96/month</strong> (SAR 268,907.56/year).
        </li>
        <li>
          <strong>Above the SAR 45,000/month cap:</strong> Once target net exceeds SAR 40,612.50/month (Legacy) or SAR 40,162.50/month (New System), GOSI hits its fixed ceiling (SAR 4,387.50/mo or SAR 4,837.50/mo) and every additional riyal of target net adds exactly SAR 1.00 to required gross—for example, SAR 50,000/month net requires <strong>SAR 54,387.50/month</strong> (Legacy) or <strong>SAR 54,837.50/month</strong> (New System).
        </li>
      </ul>

      {/* Section 3: SAR 45,000/Month GOSI & SANED Wage Cap + Basic & Housing Base */}
      <h2
        id="gosi-45000-cap"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        How the SAR 45,000/Month GOSI &amp; SANED Wage Cap Works in 2026
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Every <strong>Saudi GOSI 45,000 SAR cap calculator</strong> (or <strong>KSA GOSI 45,000 cap calculator</strong>) must apply two statutory boundaries to the insurable wage base:
      </p>
      <ol className="list-decimal pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Basic Salary + Housing Allowance Base:</strong> GOSI applies only to <strong>Basic Salary plus Housing Allowance</strong> (whether paid in cash or provided in-kind). Transport, food, and phone allowances are exempt. Using the expandable <strong>Exempt Allowances</strong> panel lets you model a{' '}
          <strong>Saudi salary calculator with basic, housing, and transport</strong> separation so non-housing allowances are never over-deducted.
        </li>
        <li>
          <strong>SAR 1,500/Month Minimum Floor &amp; SAR 45,000/Month Ceiling:</strong> Insurable wages are floored at <strong>SAR 1,500/month</strong> (SAR 18,000/year) and capped at <strong>SAR 45,000/month</strong> (SAR 540,000/year). Any Basic + Housing compensation above SAR 45,000/month incurs 0% additional GOSI or SANED deduction.
        </li>
        <li>
          <strong>Maximum 2026 Monthly &amp; Annual GOSI Caps:</strong> At or above SAR 45,000/month, Legacy Saudi employee GOSI caps at <strong>SAR 4,387.50/month</strong> (SAR 52,650/year) and New-System Saudi employee GOSI (10.75%) caps at <strong>SAR 4,837.50/month</strong> (SAR 58,050/year).
        </li>
      </ol>

      {/* Section 4: Employer GOSI Cost, Multi-Period Normalization & CSV Export */}
      <h2
        id="employer-gosi-cost"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Employer GOSI Cost in Saudi Arabia (11.75% / 12.75% Saudi vs. 2% Expat)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        HR managers, founders, and finance teams use this tool as a{' '}
        <strong>Saudi Arabia employer cost calculator</strong>,{' '}
        <strong>Saudi Arabia employer payroll cost calculator</strong>, and{' '}
        <strong>Cost to Company (CTC) calculator for Saudi Arabia</strong> without email gates or signup walls. Employer GOSI never reduces employee net pay—it sits strictly in the separate Employer Cost block:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>2% Expat GOSI Employer Cost:</strong> Employers pay 2.0% Occupational Hazards on expat Basic + Housing up to SAR 45,000/month—adding SAR 3,600/year on a SAR 180,000 salary and capping at <strong>SAR 10,800/year</strong> (SAR 900/month).
        </li>
        <li>
          <strong>11.75% Legacy &amp; 12.75% New-System Saudi Employer GOSI:</strong> For Legacy Saudi hires, the <strong>11.75% employer GOSI cost</strong> adds SAR 28,200/year on a SAR 240,000 salary (capped at SAR 63,450/year). For post-3 July 2024 New-System hires, the <strong>12.75% employer GOSI rate</strong> adds SAR 30,600/year on SAR 240,000 (capped at SAR 68,850/year).
        </li>
        <li>
          <strong>6 Input Frequencies, 9 Schedule Views &amp; CSV Payslip Export:</strong> Convert seamlessly as a{' '}
          <strong>Saudi Arabia monthly to annual salary converter (SAR)</strong> or{' '}
          <strong>Saudi Arabia hourly rate to monthly salary calculator</strong> across Annual, Monthly, Biweekly, Weekly, Daily (260d), and Hourly (2,080h) inputs, inspect all 9 synchronized pay periods (including Semi-Annual, Quarterly, and Semi-Monthly), and download an Excel-ready{' '}
          <strong>CSV payslip export</strong> (<code>saudi-arabia-payslip-2026.csv</code>).
        </li>
      </ul>

      {/* Section 5: Worked Examples Table */}
      <h2
        id="saudi-salary-examples-2026"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Representative 2026 Saudi Arabia Salary Examples (SAR 10k–50k/mo)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        The table below assumes 100% of gross salary is GOSI-insurable (Basic + Housing) with zero voluntary savings. Whether checking a{' '}
        <strong>15,000 SAR salary take-home pay in Saudi Arabia</strong> or an executive package above the SAR 45,000/month ceiling, every figure matches the live calculator engine to the exact halala:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Gross (Annual)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Expat Net / Mo (2% Er CTC)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Saudi Legacy Net / Mo (9.75%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Saudi New-System Net / Mo (10.75%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer GOSI / Mo (Legacy / New)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                SAR 10,000 <span className="text-xs text-slate-400">(120k/yr)</span>
              </td>
              <td className="p-3">SAR 10,000.00 <span className="text-xs text-slate-400">(CTC 10,200)</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">SAR 9,025.00</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">SAR 8,925.00</td>
              <td className="p-3">SAR 1,175 / SAR 1,275</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                SAR 15,000 <span className="text-xs text-slate-400">(180k/yr)</span>
              </td>
              <td className="p-3">SAR 15,000.00 <span className="text-xs text-slate-400">(CTC 15,300)</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">SAR 13,537.50</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">SAR 13,387.50</td>
              <td className="p-3">SAR 1,762.50 / SAR 1,912.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                SAR 20,000 <span className="text-xs text-slate-400">(240k/yr)</span>
              </td>
              <td className="p-3">SAR 20,000.00 <span className="text-xs text-slate-400">(CTC 20,400)</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">SAR 18,050.00</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">SAR 17,850.00</td>
              <td className="p-3">SAR 2,350 / SAR 2,550</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                SAR 35,000 <span className="text-xs text-slate-400">(420k/yr)</span>
              </td>
              <td className="p-3">SAR 35,000.00 <span className="text-xs text-slate-400">(CTC 35,700)</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">SAR 31,587.50</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">SAR 31,237.50</td>
              <td className="p-3">SAR 4,112.50 / SAR 4,462.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                SAR 50,000 <span className="text-xs text-slate-400">(600k/yr · Capped)</span>
              </td>
              <td className="p-3">SAR 50,000.00 <span className="text-xs text-slate-400">(CTC 50,900)</span></td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">SAR 45,612.50</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">SAR 45,162.50</td>
              <td className="p-3">SAR 5,287.50 / SAR 5,737.50</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Competitor Comparison Table */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Saudi Arabia Salary Calculator Comparison: KivaroTools vs. Top Competitors
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is how KivaroTools compares against leading Saudi GOSI and salary calculators across 2026 statutory accuracy, reverse net-to-gross solving, employer cost visibility, and export options:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature / 2026 Capability</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Saura Agency / Snad Tools</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Ratiby SA</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">QeemahCloud / ZenHR</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Talent.com SA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Expat (0%/2%), Legacy (9.75%/11.75%) &amp; Jul 2026 New System (10.75%/12.75%)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">All 3 cohorts + SAR 1.5k–45k cap</td>
              <td className="p-3">All 3 cohorts</td>
              <td className="p-3">All 3 cohorts</td>
              <td className="p-3">Legacy &amp; Expat (ZenHR adds new system)</td>
              <td className="p-3">Uses outdated 10%/12% rates</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Basic + Housing vs. Exempt Allowances Split
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (optional drawer)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Reverse Net-to-Gross Solver (Including Above SAR 45k Cap)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (above the fold)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Employer Cost (CTC) Breakdown
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (2% / 11.75% / 12.75%)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                9 Pay-Period Schedule &amp; Instant CSV Payslip Export
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Zero signup)</td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">Monthly focus, no CSV</td>
              <td className="p-3">HR SaaS lead funnel, no CSV</td>
              <td className="p-3">Basic periods, no CSV</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 6: Scope Exclusions & Frequently Asked Questions */}
      <h2
        id="scope-exclusions-and-faqs"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Scope Exclusions (EOSB, Dependent Fee, Zakat) &amp; FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> <span className="font-mono">SA-GOSI-2026.1</span> ·{' '}
          <strong>Active Year:</strong> 2026 (Jul 2026 GOSI Schedule) ·{' '}
          <strong>Authorities:</strong> GOSI &amp; ZATCA
        </div>
        <div>
          <strong>Explicitly Excluded From Monthly Take-Home Math:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>End-of-Service Benefits (EOSB) gratuity accruals under Saudi Labor Law Articles 84–85</li>
            <li>Expatriate family/dependent Iqama levies (SAR 400/month per dependent)</li>
            <li>Business Zakat filings, SANED unemployment benefit payouts, and private medical premiums</li>
          </ul>
        </div>
      </div>

      <div className="space-y-3 mb-6 not-prose">
        {SAUDI_SALARY_FAQS.map((faq, index) => (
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
        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Complementary Financial Planning Tools
        </h4>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UAE Salary Calculator (0% Tax)
          </Link>
          <Link
            href="/finance/salary-calculator/pakistan"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Pakistan Salary Calculator (FBR)
          </Link>
          <Link
            href="/finance/salary-calculator/india"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            India Salary Calculator (115BAC)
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

      {/* YMYL Planning Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides gross-to-net and net-to-gross payroll estimates for individual financial planning based on 2026 GOSI and ZATCA statutory schedules. Actual payroll withholding may differ based on your registered GOSI contributory wage, contract allowances, or HR payroll rounding. It does not constitute legal, accounting, or tax advice.
      </div>
    </article>
  );
}