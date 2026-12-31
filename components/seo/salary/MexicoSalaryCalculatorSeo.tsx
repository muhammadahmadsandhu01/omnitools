import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const MEXICO_SALARY_FAQS: FaqItem[] = [
  {
    question: 'Did SAT update Mexico’s ISR income tax brackets for 2026?',
    answer:
      'Yes. In Anexo 8 of the Resolución Miscelánea Fiscal (RMF) 2026 published in the Diario Oficial de la Federación (DOF) on 28 December 2025, SAT applied a 1.1321 inflation adjustment factor across all 11 progressive Article 152 LISR brackets (1.92% up to 35.00% above MX$5,107,703.92). Under the 2026 schedule, annual ISR on MX$360,000 (MX$30,000/month) is MX$54,235.92 (MX$4,519.66/month).',
  },
  {
    question: 'What is the 2026 UMA value and 25 UMA IMSS cap in Mexico?',
    answer:
      'Effective 1 February 2026, INEGI set the Unidad de Medida y Actualización (UMA) at MX$117.31 daily, MX$3,566.22 monthly, and MX$42,794.64 annually. Because mandatory IMSS contributions are capped at 25 times the UMA, the 2026 IMSS earnings ceiling is MX$1,069,866.00 per year (MX$89,155.50 per month). Earnings above that ceiling incur no additional employee or employer IMSS quotas.',
  },
  {
    question: 'Does a PPR (Plan Personal de Retiro) reduce IMSS or only SAT ISR?',
    answer:
      'Under Article 151 of the Ley del Impuesto Sobre la Renta (LISR), voluntary PPR contributions reduce annual SAT ISR taxable income only—never employee or employer IMSS social security contributions. The statutory deductible limit is the lesser of 10% of annual gross income or 5 annual UMAs (MX$213,973.20 in 2026).',
  },
  {
    question: 'How much is deducted for employee IMSS and what is employer payroll cost in Mexico in 2026?',
    answer:
      'Employee IMSS quotas (Cuotas Obreras covering sickness/maternity, disability/life, and retirement/old-age branches) average roughly 2.5% to 2.75% of gross pay up to the 25 UMA ceiling (MX$29,421.32/year maximum at 2.75%). On the employer side, mandatory payroll burden averages ~25.5% below the 25 UMA cap—modeled here as 22.50% for Employer IMSS, 5% Infonavit housing fund, and 2% SAR (capped at 25 UMAs) plus a 3.00% state payroll tax (ISN) benchmark applied to full uncapped gross.',
  },
  {
    question: 'How much is 30,000 pesos a month after tax in Mexico in 2026?',
    answer:
      'On a gross salary of MX$30,000 per month (MX$360,000 per year) with no PPR deduction, 2026 SAT Anexo 8 ISR is MX$54,235.92/year (MX$4,519.66/month) and employee IMSS at 2.75% is MX$9,900.00/year (MX$825.00/month). That leaves MX$295,864.08 per year—MX$24,655.34 per month or MX$12,327.67 per quincena—with a total employer cost of MX$451,800.00/year.',
  },
  {
    question: 'What is the 2026 Subsidio para el Empleo in Mexico?',
    answer:
      'Under the 2026 federal decree, salaried workers earning up to MX$11,492.66 per month qualify for a fixed monthly ISR credit equal to 15.02% of the monthly UMA (MX$535.65/month from 1 February 2026; 15.59% in January 2026), and general minimum-wage earners (MX$315.04/day in 2026; MX$440.87/day in the Northern Border Free Zone) pay MX$0 ISR. Subsidio al Empleo is not automatically modeled in this base-salary estimator.',
  },
  {
    question: 'When do Mexico’s tax brackets and UMA limits change each year?',
    answer:
      'SAT ISR tariffs (when cumulative inflation exceeds 10% under Art. 152 LISR) and CONASAMI minimum wages take effect on 1 January each year, whereas INEGI’s updated UMA value—which governs the 25 UMA IMSS cap, 5 UMA PPR cap, and bonus exemptions—takes effect every 1 February.',
  },
  {
    question: 'Does this calculator include Aguinaldo, Prima Vacacional, PTU, or 32-state ISN rates?',
    answer:
      'No. Statutory annual bonuses—15-day Aguinaldo (exempt up to 30 UMAs = MX$3,519.30 in 2026), 25% Prima Vacacional (exempt up to 15 UMAs = MX$1,759.65), PTU profit sharing, Finiquito/severance, and state-by-state ISN selectors (2.40%–4.25%)—are excluded from this base-salary estimator. State ISN is modeled as a 3.00% uncapped benchmark.',
  },
  {
    question: 'Can I solve reverse net-to-gross salaries and export a CSV payslip?',
    answer:
      'Yes. Use the built-in Reverse Net-to-Gross (Neto a Bruto) Solver below your results to find the exact MXN gross salary required for any target net pay (for example, MX$25,000/month net requires MX$30,454.16/month gross in 2026), and click Export CSV Payslip to download a formula-safe RFC-4180 mexico-payslip-2026.csv breakdown across your chosen pay frequency and annual totals.',
  },
];

export default function MexicoSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: MEXICO_SALARY_FAQS.map((faq) => ({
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
      {/* FAQ Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Mexico Salary Calculator 2026: Gross-to-Net Pay, SAT Anexo 8 ISR, IMSS &amp; Employer Cost
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        This free English-language <strong>Mexico salary calculator for 2026</strong> estimates your{' '}
        <strong>Mexico take-home pay in MXN</strong> using the official{' '}
        <strong>SAT Anexo 8 RMF 2026</strong> 11-bracket ISR schedule (Article 152 LISR, effective 1 January 2026) and{' '}
        <strong>INEGI&apos;s 2026 UMA</strong> (MX$117.31/day, effective 1 February 2026). Built for Mexican salaried professionals, expats, and US/Canada nearshoring hiring managers, it models gross-to-net ISR and IMSS deductions, Art. 151 <strong>PPR tax relief</strong>, <strong>reverse net-to-gross</strong> targets, total <strong>Mexico employer payroll cost</strong> (IMSS, 5% Infonavit, 2% SAR, and uncapped state ISN), 7 pay periods including Quincenal, and 1-click <strong>CSV payslip export</strong>.
      </p>

      {/* Section 1: 2026 SAT Anexo 8 ISR Brackets & Benchmarks */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        1. 2026 SAT Anexo 8 ISR Brackets (Art. 152 LISR) &amp; Take-Home Benchmarks
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Because cumulative Mexican inflation exceeded 10% between November 2022 and November 2025 (factor 1.1321), SAT published inflation-adjusted 2026 ISR tables in <strong>Anexo 8 of the RMF 2026</strong> (DOF 28 December 2025). To calculate your <strong>Mexico ISR tax in 2026</strong>, locate your annual taxable income bracket, subtract the lower limit (<em>Límite Inferior</em>), multiply the excess by the marginal percentage (1.92% to 35.00%), and add the bracket&apos;s fixed quota (<em>Cuota Fija</em>).
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[640px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Tier</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Lower Limit (MXN)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Upper Limit (MXN)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Fixed Quota (Cuota Fija)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Marginal Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">1</td><td className="p-2.5">$0.01</td><td className="p-2.5">$10,135.11</td><td className="p-2.5">$0.00</td><td className="p-2.5 font-semibold">1.92%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">2</td><td className="p-2.5">$10,135.12</td><td className="p-2.5">$86,022.11</td><td className="p-2.5">$194.59</td><td className="p-2.5 font-semibold">6.40%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">3</td><td className="p-2.5">$86,022.12</td><td className="p-2.5">$151,176.19</td><td className="p-2.5">$5,051.37</td><td className="p-2.5 font-semibold">10.88%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">4</td><td className="p-2.5">$151,176.20</td><td className="p-2.5">$175,735.66</td><td className="p-2.5">$12,140.13</td><td className="p-2.5 font-semibold">16.00%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">5</td><td className="p-2.5">$175,735.67</td><td className="p-2.5">$210,403.69</td><td className="p-2.5">$16,069.64</td><td className="p-2.5 font-semibold">17.92%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">6</td><td className="p-2.5">$210,403.70</td><td className="p-2.5">$424,353.97</td><td className="p-2.5">$22,282.14</td><td className="p-2.5 font-semibold">21.36%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">7</td><td className="p-2.5">$424,353.98</td><td className="p-2.5">$668,840.14</td><td className="p-2.5">$67,981.92</td><td className="p-2.5 font-semibold">23.52%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">8</td><td className="p-2.5">$668,840.15</td><td className="p-2.5">$1,276,925.98</td><td className="p-2.5">$125,485.07</td><td className="p-2.5 font-semibold">30.00%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">9</td><td className="p-2.5">$1,276,925.99</td><td className="p-2.5">$1,702,567.97</td><td className="p-2.5">$307,910.81</td><td className="p-2.5 font-semibold">32.00%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">10</td><td className="p-2.5">$1,702,567.98</td><td className="p-2.5">$5,107,703.92</td><td className="p-2.5">$444,116.23</td><td className="p-2.5 font-semibold">34.00%</td></tr>
            <tr><td className="p-2.5 font-semibold text-slate-900 dark:text-slate-100">11</td><td className="p-2.5">$5,107,703.93</td><td className="p-2.5">Above</td><td className="p-2.5">$1,601,862.46</td><td className="p-2.5 font-semibold">35.00%</td></tr>
          </tbody>
        </table>
      </div>

      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-6 mb-3">
        Verified 2026 Mexico Gross-to-Net Salary Examples (No PPR Deduction)
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Every row below is verified directly against the live 2026 SAT Anexo 8 engine. For example, if you earn <strong>30,000 pesos a month after tax in Mexico (2026)</strong> is MX$24,655.34/month (MX$12,327.67 per quincena) after MX$4,519.66/month SAT ISR and MX$825.00/month employee IMSS.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[740px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross (Monthly)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 SAT ISR</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee IMSS (2.75%)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net Pay</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$180,000 ($15k/mo)</td>
              <td className="p-3">$16,833.81</td>
              <td className="p-3">$4,950.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$158,216.19</td>
              <td className="p-3">$13,184.68</td>
              <td className="p-3">$225,900.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$360,000 ($30k/mo)</td>
              <td className="p-3">$54,235.92</td>
              <td className="p-3">$9,900.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$295,864.08</td>
              <td className="p-3">$24,655.34</td>
              <td className="p-3">$451,800.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$600,000 ($50k/mo)</td>
              <td className="p-3">$109,293.88</td>
              <td className="p-3">$16,500.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$474,206.12</td>
              <td className="p-3">$39,517.18</td>
              <td className="p-3">$753,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$1,000,000 ($83.3k/mo)</td>
              <td className="p-3">$224,833.04</td>
              <td className="p-3">$27,500.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$747,666.96</td>
              <td className="p-3">$62,305.58</td>
              <td className="p-3">$1,255,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$1,200,000 ($100k/mo)</td>
              <td className="p-3">$284,833.04</td>
              <td className="p-3">$29,421.32 (25 UMA cap)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$885,745.65</td>
              <td className="p-3">$73,812.14</td>
              <td className="p-3">$1,476,719.85</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">$1,800,000 ($150k/mo)</td>
              <td className="p-3">$477,243.16</td>
              <td className="p-3">$29,421.32 (25 UMA cap)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">$1,293,335.53</td>
              <td className="p-3">$107,777.96</td>
              <td className="p-3">$2,094,719.85</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: PPR (Plan Personal de Retiro) & Art. 151 LISR */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2. PPR (Plan Personal de Retiro) &amp; Art. 151 LISR Tax Deduction
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Most English-language Mexico calculators ignore personal retirement deductions. Our inline <strong>Mexico salary calculator PPR tax deduction</strong> drawer models voluntary <strong>Plan Personal de Retiro (PPR / Art. 151 LISR)</strong> contributions strictly according to SAT rules:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
        <li>
          <strong>Statutory Art. 151 Ceiling:</strong> Deductible contributions are capped at the lesser of <strong>10% of annual gross income</strong> or <strong>5 annual UMAs (MX$213,973.20 in 2026)</strong>.
        </li>
        <li>
          <strong>Strict IMSS Isolation:</strong> A PPR contribution reduces your <strong>SAT ISR taxable base only</strong>. Both employee IMSS (2.75%) and employer IMSS/Infonavit/ISN remain calculated on your full gross salary.
        </li>
        <li>
          <strong>Worked PPR Example ($480,000/yr Gross + $48,000 PPR):</strong> Contributing MX$48,000 (10% of gross) lowers annual SAT ISR from <strong>MX$81,069.88</strong> to <strong>MX$69,780.28</strong>—generating <strong>MX$11,289.60 in annual ISR tax savings</strong> (23.52% marginal bracket) with MX$0 change to IMSS or employer payroll cost.
        </li>
      </ul>

      {/* Section 3: Reverse Net-to-Gross Solver & CSV Payslip Export */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        3. Reverse Net-to-Gross (Neto a Bruto) Salary Solver &amp; Free CSV Payslip Export
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Negotiating a job offer or relocation package in Mexico? Our built-in <strong>net to gross salary calculator for Mexico (2026)</strong> uses a 60-iteration bisection solver to find the exact contractual gross pay needed to deliver your target take-home income after SAT ISR and IMSS:
      </p>
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300 mb-4 space-y-1.5">
        <div className="font-bold text-slate-900 dark:text-white">
          Verified Reverse Salary Example: Target MX$25,000/Month Net (MX$300,000/Year Net)
        </div>
        <p className="m-0 leading-relaxed">
          To take home exactly <strong>MX$25,000.00/month</strong> in 2026 (without PPR), you need a gross salary of{' '}
          <strong>MX$30,454.16/month</strong> (<strong>MX$365,449.89/year</strong> or{' '}
          <strong>MX$15,227.08 per quincena</strong>). Annual SAT ISR is MX$55,400.02, employee IMSS is MX$10,049.87, and total employer cost is MX$458,639.62/year.
        </p>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
        Once calculated, click <strong>Export CSV Payslip</strong> (or use the Copy/Print toolbar) for an instant, formula-safe RFC-4180 <strong>Mexico salary calculator CSV export</strong> (<code>mexico-payslip-2026.csv</code>) showing per-period and annualized gross pay, PPR relief, SAT ISR, employee IMSS, net take-home pay, and employer CTC—with zero signup or lead-gen gates.
      </p>

      {/* Section 4: 2026 IMSS 25 UMA Cap & Employer Payroll Cost */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        4. 2026 IMSS 25 UMA Cap (MX$1,069,866) &amp; Employer Payroll Cost (Infonavit &amp; ISN)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        For founders and HR teams using a <strong>Mexico employer cost calculator (IMSS &amp; Infonavit)</strong> to budget nearshoring hires and <strong>total cost of employment in 2026</strong>, Mexico&apos;s mandatory <strong>employer payroll tax</strong> and social security burden adds roughly <strong>25.5% on top of gross salary</strong> below the 25 UMA ceiling:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>2026 INEGI UMA &amp; 25 UMA IMSS Cap:</strong> Effective 1 February 2026, UMA is <strong>MX$117.31/day</strong> (MX$3,566.22/month, MX$42,794.64/year). Both employee IMSS (2.75% benchmark, max MX$29,421.32/year) and employer IMSS + 5% Infonavit + 2% SAR (22.50% composite, max MX$240,719.85/year) stop accruing above <strong>25 UMAs = MX$1,069,866.00/year</strong>.
        </li>
        <li>
          <strong>Uncapped State Payroll Tax (ISN ~3.00% Benchmark):</strong> Unlike IMSS, state Impuesto Sobre Nómina (ISN) has <strong>no 25 UMA ceiling</strong>—it applies to 100% of gross wages. On a MX$1,800,000/year executive salary, employer IMSS/Infonavit/SAR caps at MX$240,719.85 while the 3.00% ISN benchmark adds MX$54,000.00 (total employer CTC: MX$2,094,719.85).
        </li>
      </ul>

      {/* Section 5: Multi-Period Pay Schedule */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        5. Multi-Period MXN Pay Schedule (Annual, Monthly, Quincenal, Daily &amp; Hourly)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
        Whether you need an <strong>hourly to annual salary calculator for Mexico after tax</strong>, a <strong>daily rate to annual converter</strong> (260 working days), or a <strong>Mexico monthly to annual salary converter in MXN</strong>, all 7 pay frequencies stay synchronized on one screen: Annual (1), Monthly (12), <strong>Quincenal / Semi-Monthly (24 paychecks on the 1st &amp; 15th)</strong>, Biweekly (26), Weekly (52), Daily (260), and Hourly (2,080). Remote engineers and USMCA nearshoring teams comparing <strong>Mexico vs. US and Canada net salary</strong> packages can jump directly to our{' '}
        <Link href="/finance/salary-calculator/united-states" className="text-blue-600 dark:text-blue-400 hover:underline">
          United States
        </Link>{' '}
        and{' '}
        <Link href="/finance/salary-calculator/canada" className="text-blue-600 dark:text-blue-400 hover:underline">
          Canada
        </Link>{' '}
        salary calculators.
      </p>

      {/* Section 6: Competitor Comparison Table */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        6. Mexico Salary Calculator Comparison: KivaroTools vs. Top Competitors
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        How KivaroTools compares against leading 2026 Mexico payroll calculators across English usability, SAT Anexo 8 accuracy, PPR Art. 151 relief, reverse solving, employer cost, and CSV payslip export:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature / Capability</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Strategium.mx</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">HiringBe</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Runa HR / FiscoClic</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 SAT Anexo 8 ISR &amp; 25 UMA ($1,069,866)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes — 11-tier slab audit + 2026 UMA ($117.31)</td>
              <td className="p-3">Yes — includes 32-state ISN &amp; Subsidio</td>
              <td className="p-3">Yes — includes Border min wage &amp; Subsidio</td>
              <td className="p-3">Yes — full Spanish payroll &amp; Aguinaldo</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Inline PPR (Art. 151) ISR-Only Drawer</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (10% / 5-UMA cap, IMSS-isolated)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross (Neto a Bruto)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (60-iteration solver)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (Spanish UI)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer Payroll Cost (IMSS / Infonavit / ISN)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes — side-by-side with employee net</td>
              <td className="p-3">Yes (detailed risk classes)</td>
              <td className="p-3">No (employee view only)</td>
              <td className="p-3">Runa HR yes / FiscoClic separate</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Pay Periods &amp; CSV Payslip Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">7 periods (incl. Quincenal, Daily, Hourly) + 1-click CSV</td>
              <td className="p-3">Monthly only · No CSV</td>
              <td className="p-3">Monthly / Quincenal · No CSV</td>
              <td className="p-3">Spanish Excel (Runa) · No hourly/daily</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Language &amp; Access</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">English UI · No signup or sales forms</td>
              <td className="p-3">EN/ES · WhatsApp HR CTA</td>
              <td className="p-3">Bilingual EN/ES</td>
              <td className="p-3">Spanish-only · HR SaaS lead-gen</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance & Scope Exclusions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Exclusions &amp; 2026 FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> MX-SAT-2026.2</div>
        <div><strong>Primary Statutory Sources:</strong> SAT Anexo 8 RMF 2026 (DOF 28 Dec 2025), INEGI 2026 UMA ($117.31/day, eff. 1 Feb 2026), and IMSS 25 UMA Ceiling ($1,069,866/yr)</div>
        <div><strong>Active Tax Year:</strong> 2026 (Last Verified: 2026-12-01)</div>
        <div>
          <strong>Honest Scope Exclusions (Not Modeled in This Base-Salary Estimator):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs leading-relaxed">
            <li><strong>Subsidio para el Empleo &amp; Minimum Wage Zones:</strong> The 2026 fixed credit (15.02% of monthly UMA = MX$535.65/month for incomes ≤ MX$11,492.66/month) and CONASAMI 2026 minimum wages (MX$315.04/day General; MX$440.87/day Northern Border) are not automatically deducted.</li>
            <li><strong>Aguinaldo, Prima Vacacional, PTU &amp; Finiquito:</strong> 15-day Christmas bonus (30 UMA = MX$3,519.30 exempt), 25% vacation bonus (15 UMA = MX$1,759.65 exempt), profit sharing, and severance are excluded.</li>
            <li><strong>32-State ISN &amp; Branch-by-Branch SBC:</strong> State ISN uses a 3.00% uncapped benchmark (actual state rates range from 2.40% to 4.25%, e.g., 4.00% in CDMX), and IMSS uses a 2.75% employee / 22.50% employer benchmark rather than 1.0493 SBC integration or employer CEAV risk classes.</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="space-y-3 mb-6 not-prose">
        {MEXICO_SALARY_FAQS.map((faq, index) => (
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
          Compare Mexico Against USMCA &amp; Global Destinations (and Related Tools)
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS)
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator (CRA)
          </Link>
          <Link
            href="/finance/salary-calculator/brazil"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Brazil Salary Calculator (CLT)
          </Link>
          <Link
            href="/finance/salary-calculator/spain"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Spain Salary Calculator (IRPF)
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
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Report a 2027 Tax / UMA Update
          </Link>
        </div>
      </div>

      {/* YMYL Accuracy Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
        <strong>Accuracy &amp; Tax Planning Disclaimer:</strong> Calculations reflect 2026 SAT Anexo 8 ISR brackets (DOF 28 December 2025) and INEGI 2026 UMA ($117.31/day, effective 1 February 2026) for informational planning only. Actual Mexican payroll withholding (CFDI de nómina) may differ based on SBC integration factors, Subsidio al Empleo, state ISN rates, Aguinaldo/Prima Vacacional, and itemized annual SAT filings. This tool does not provide formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}