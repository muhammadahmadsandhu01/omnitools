import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const ITALY_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are Italy’s official 2026 IRPEF income tax brackets?',
    answer:
      'Effective 1 January 2026 under Legge di Bilancio 2026 (Law No. 199/2025), Italy reduced the middle IRPEF bracket from 35% to 33%. The three 2026 national brackets are: 23% on Imponibile IRPEF up to €28,000; 33% from €28,001 to €50,000; and 43% above €50,000. This cuts tax by up to €440/year for incomes between €50,000 and €200,000; above €200,000, the €440 saving is neutralized through a €440 reduction in 19% itemized deductions.',
  },
  {
    question: 'What is RAL and how is net salary calculated from RAL in Italy in 2026?',
    answer:
      'RAL (Retribuzione Annua Lorda) is your contractual annual gross salary. To calculate 2026 net take-home pay, first deduct employee INPS social contributions (9.19%, plus 1% above €56,224) and any deductible Fondo Pensione contribution (up to €5,300/year) to obtain Imponibile IRPEF. Then apply 23%/33%/43% IRPEF, subtract Art. 13 Detrazione da lavoro dipendente and any 2026 Cuneo Fiscale credit (or add the tax-free cash bonus if taxable income is ≤ €20,000), and deduct regional and municipal Addizionali.',
  },
  {
    question: 'What are the 2026 INPS employee rates, solidarity threshold, and massimale cap?',
    answer:
      'Standard private-sector salaried employees pay 9.19% INPS on gross pay up to €56,224, plus an additional 1.00% solidarity contribution (10.19% total) on gross earnings between €56,224 and the 2026 annual earnings ceiling (massimale) of €122,295 for post-1996 workers. Earnings above €122,295 incur no additional employee or employer INPS.',
  },
  {
    question: 'How does the 2026 Taglio del Cuneo Fiscale increase take-home pay?',
    answer:
      'For 2026, employees with Imponibile IRPEF up to €20,000 receive a tax-free cash bonus (7.1% up to €8,500; 5.3% from €8,501 to €15,000; 4.8% from €15,001 to €20,000). Employees earning €20,001 to €32,000 receive an extra €1,000 IRPEF tax credit, which tapers linearly from €1,000 to €0 between €32,001 and €40,000.',
  },
  {
    question: 'Does a Fondo Pensione contribution reduce both IRPEF and INPS?',
    answer:
      'No. Under Art. 10 TUIR (updated by 2026 Law No. 199/2025, which raised the annual deductibility cap from €5,164.57 to €5,300/year), voluntary Previdenza Complementare contributions reduce your Imponibile IRPEF only—never employee INPS (9.19%) or employer INPS (~30%). On a €50,000 RAL in Lombardia, contributing €5,000 saves €2,210.09 in combined income taxes while INPS stays unchanged at €4,595.00.',
  },
  {
    question: 'How do regional and municipal surtaxes affect Milan (Lombardia) vs. Rome (Lazio) net pay?',
    answer:
      'Addizionale Regionale varies significantly by region. In 2026, Lombardia uses progressive tiers from 1.23% to 1.73%, whereas Lazio charges 1.73% up to €28,000 and 3.33% above €28,000 (and Piemonte scales from 1.62% to 3.33%). On a €50,000 RAL, living in Rome (Lazio) costs €374.72/year more in regional tax than Milan (Lombardia), alongside the separate 0.80% Addizionale Comunale benchmark.',
  },
  {
    question: 'Does choosing 13 or 14 monthly payments (mensilità) change annual net pay?',
    answer:
      'No. Your total annual net salary is identical whether your CCNL contract pays 12, 13 (with December Tredicesima), or 14 installments (with summer Quattordicesima). This calculator displays standard 12-month pay alongside annual totals—divide the Annual Net figure by 13 or 14 to estimate each CCNL installment.',
  },
  {
    question: 'How much does an Italian employee cost an employer in 2026?',
    answer:
      'Beyond contractual gross RAL, Italian employers pay roughly 28.9%–30.0% in Direct Employer INPS (modeled here at 30.0% up to the €122,295 massimale), meaning a €50,000 RAL costs €65,000/year in gross salary plus direct employer INPS. Note that statutory TFR severance accrual (~6.91% of gross) and sector-dependent INAIL workplace insurance are excluded from this direct INPS estimate.',
  },
  {
    question: 'Can I calculate gross RAL from a target net salary, and what does this tool exclude?',
    answer:
      'Yes. Open the Reverse Target Take-Home Pay Solver below the ledger and enter your desired monthly or annual net income—for example, targeting €2,500/month net (€30,000/year) in Lombardia requires €44,932.39/year RAL (€3,744.37/month gross) under 2026 rules. Scope exclusions: 13th/14th CCNL installment splits, all ~7,900 individual Comuni rates, TFR (~6.91%), INAIL, Regime Impatriati (50%), Art. 12 family dependent credits, and Partita IVA / Forfettario.',
  },
];

export default function ItalySalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ITALY_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 Italy Net Salary (RAL to Netto), IRPEF, INPS & Employer Cost',
    description:
      'Step-by-step guide to calculating 2026 Italian take-home pay from gross RAL with the new 33% IRPEF bracket, Cuneo Fiscale, INPS caps, regional surtaxes, Fondo Pensione relief, and CSV payslip export.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary (RAL) and Choose Pay Frequency',
        text: 'Enter your contractual gross pay in EUR and choose Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency (or select a quick preset).',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select Region & Optional Fondo Pensione Contribution',
        text: 'Pick your Italian region (Lombardia, Lazio, Piemonte, Veneto, or National Average) and optionally enter an annual Fondo Pensione contribution (IRPEF-deductible up to €5,300 in 2026).',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Inspect 2026 IRPEF, Cuneo Fiscale, INPS & Employer Cost',
        text: 'Review the Annual Payroll Waterfall Ledger, 23%/33%/43% IRPEF Marginal Bracket Audit, separate Regional and 0.80% Municipal surtaxes, and ~30% Direct Employer INPS.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Run Reverse Net-to-Gross RAL Solver or Export CSV Payslip',
        text: 'Use the Reverse Solver to find the required RAL for a target net salary, or click Export CSV Payslip to download italy-payslip-2026.csv.',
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

      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Italy Salary Calculator 2026: RAL to Net Pay, 33% IRPEF, Cuneo Fiscale &amp; INPS Guide
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Whether you are evaluating a Milan or Rome job offer, budgeting a hire in Italy, or comparing European net packages, this <strong>Italy salary calculator 2026</strong> converts contractual gross salary (<strong>RAL — Retribuzione Annua Lorda</strong>) into net take-home pay in EUR under <strong>Legge di Bilancio 2026 (Law No. 199/2025)</strong>. It combines six workflows in one ad-free workspace: the new <strong>33% middle IRPEF bracket</strong>, 2026 <strong>Taglio del Cuneo Fiscale</strong>, updated <strong>INPS</strong> caps, progressive regional surtaxes, IRPEF-only <strong>Fondo Pensione</strong> relief, an inline <strong>reverse net-to-gross salary calculator</strong>, direct <strong>employer payroll cost</strong>, and free <strong>CSV payslip export</strong>.
      </p>

      {/* Section 1 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        1. 2026 Italy IRPEF Brackets (23%, New 33%, 43%) &amp; Cuneo Fiscale Credit
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Effective <strong>1 January 2026</strong>, Italy&apos;s Budget Law (Law No. 199/2025) cut the second national <strong>IRPEF</strong> rate from 35% to <strong>33%</strong> on taxable income (<em>Imponibile IRPEF</em>) between €28,001 and €50,000—making this an up-to-date <strong>Italy IRPEF 33 percent calculator for 2026</strong> and <strong>Italy income tax calculator 2026</strong>.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">2026 IRPEF Tier</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Imponibile IRPEF (EUR)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">2026 Rate</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Max Tax in Tier</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 1</td>
              <td className="p-3 tabular-nums">€0 – €28,000</td>
              <td className="p-3 font-semibold tabular-nums">23%</td>
              <td className="p-3 tabular-nums">€6,440.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 2 (2026 Cut)</td>
              <td className="p-3 tabular-nums">€28,001 – €50,000</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">33%</td>
              <td className="p-3 tabular-nums">€7,260.00 (up to €440 saved)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 3</td>
              <td className="p-3 tabular-nums">Above €50,000</td>
              <td className="p-3 font-semibold tabular-nums">43%</td>
              <td className="p-3">43% on excess over €50,000</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Art. 13 TUIR Detrazione da Lavoro Dipendente:</strong> Automatic employment tax credit of <strong>€1,955</strong> up to €15,000 taxable income, <code>€1,910 + €1,190 × (28,000 − R) / 13,000</code> from €15,001 to €28,000, and <code>€1,910 × (50,000 − R) / 22,000</code> from €28,001 to €50,000—plus the statutory <strong>+€65 corrective bonus</strong> for incomes between €25,001 and €35,000.
        </li>
        <li>
          <strong>2026 Taglio del Cuneo Fiscale:</strong> Employees with taxable income up to €20,000 receive a tax-free cash bonus (<strong>7.1%</strong> ≤ €8,500; <strong>5.3%</strong> €8,501–€15,000; <strong>4.8%</strong> €15,001–€20,000). Employees earning <strong>€20,001–€32,000</strong> receive an extra <strong>€1,000 IRPEF tax credit</strong>, tapering linearly to €0 at €40,000.
        </li>
        <li>
          <strong>High-Income Neutralization (&gt; €200,000):</strong> Above €200,000 total income, Law No. 199/2025 reduces 19% itemized tax deductions (excluding healthcare expenses) by €440, offsetting the 33% middle-bracket reduction on annual filing.
        </li>
      </ul>

      {/* Section 2 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2. 2026 Employee INPS (9.19%) &amp; Ceilings (€56,224 Solidarity / €122,295 Massimale)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Before IRPEF is calculated, mandatory <strong>INPS</strong> employee social security contributions are withheld directly from your contractual gross RAL and are fully deductible when computing <em>Imponibile IRPEF</em>:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Standard Private-Sector Rate (9.19%):</strong> Applies on gross RAL up to the 2026 first threshold of <strong>€56,224/year</strong>.
        </li>
        <li>
          <strong>Additional Solidarity Rate (+1.00% = 10.19%):</strong> Applies on gross RAL between <strong>€56,224</strong> and the 2026 annual earnings cap (<em>massimale contributivo</em>) of <strong>€122,295</strong> for post-1996 workers.
        </li>
        <li>
          <strong>Annual Cap:</strong> Employee INPS caps at <strong>€11,899.62/year</strong> on salaries of €122,295 and above; employer INPS (~30.0%) caps at <strong>€36,688.50/year</strong>.
        </li>
      </ul>

      {/* Section 3 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        3. Regional &amp; Municipal Addizionali (Lombardia, Lazio, Piemonte, Veneto)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        In addition to national IRPEF, Italian residents pay an <strong>Addizionale Regionale</strong> based on their region of fiscal domicile plus an <strong>Addizionale Comunale</strong> (shown on its own separate line at the standard <strong>0.80%</strong> benchmark). Use this <strong>Italy salary calculator for Lombardia vs. Lazio</strong> (Milan vs. Rome), Piemonte (Turin), Veneto (Venice), or the National Average benchmark:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[620px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Region Preset</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">2026 Progressive Regional Rates</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Regional Tax (€50k RAL)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Net (€50k RAL)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Veneto (Venice)</td>
              <td className="p-3">1.23% flat</td>
              <td className="p-3 tabular-nums">€558.48</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">€32,698.56</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Lombardia (Milan)</td>
              <td className="p-3">1.23% / 1.58% / 1.72% / 1.73%</td>
              <td className="p-3 tabular-nums">€689.27</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">€32,567.77</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">National Average</td>
              <td className="p-3">1.73% flat benchmark</td>
              <td className="p-3 tabular-nums">€785.51</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">€32,471.53</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Lazio (Rome)</td>
              <td className="p-3">1.73% (≤ €28k) / 3.33% (&gt; €28k)</td>
              <td className="p-3 tabular-nums">€1,063.99</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">€32,193.05</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Piemonte (Turin)</td>
              <td className="p-3">1.62% / 2.68% / 3.31% / 3.33%</td>
              <td className="p-3 tabular-nums">€1,167.51</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">€32,089.53</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        At €50,000 RAL, Addizionale Comunale (0.80% benchmark) adds €363.24 across all regions. Switching from Lombardia (Milan) to Lazio (Rome) reduces annual net pay by <strong>€374.72/year</strong> under 2026 progressive tiers (and widens further at higher incomes).
      </p>

      {/* Section 4 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        4. Reverse Net-to-Gross RAL Solver &amp; Fondo Pensione (€5,300 Cap) Tax Deduction
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a target monthly net paycheck? Our inline <strong>Italy net to gross salary calculator</strong> (<strong>reverse salary calculator Italy net to RAL 2026</strong>) solves for the exact contractual RAL needed to hit your target take-home pay. For example, targeting <strong>€2,500.00/month net</strong> (€30,000/year) in Lombardia requires a 2026 gross RAL of <strong>€44,932.39/year</strong> (<strong>€3,744.37/month</strong> gross).
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        You can also model supplementary pension contributions using our <strong>Italy Fondo Pensione tax deduction calculator</strong> drawer. Under <strong>Art. 10 TUIR</strong> as amended by 2026 Law No. 199/2025, the annual deductibility ceiling increased from the historical <strong>€5,164.57</strong> limit to <strong>€5,300.00/year</strong> starting 1 January 2026 (if you previously searched for an <em>Italy salary calculator Fondo Pensione 5164 deduction</em>, note that €5,300 is now the active 2026 cap). Crucially, Fondo Pensione reduces <strong>Imponibile IRPEF only</strong>—never Employee INPS or Employer INPS. On a €50,000 RAL in Lombardia, contributing <strong>€5,000</strong> keeps INPS at €4,595.00 while cutting total income taxes by <strong>€2,210.09/year</strong> (or <strong>€2,342.70/year</strong> at the full €5,300 cap).
      </p>

      {/* Section 5 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        5. Verified 2026 Italy RAL to Net Salary Examples, Employer Cost &amp; Multi-Period CSV Export
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every row below is computed directly from our verified 2026 <strong>Italy RAL to net salary calculator</strong> (<code>IT-ADE-2026.2</code>, Lombardia progressive surtax + 0.80% municipal benchmark, €0 Fondo Pensione). Alongside employee take-home pay, the rightmost column acts as an <strong>Italy employer payroll cost calculator</strong> (<strong>Italy employer cost calculator 2026</strong>) adding ~30.0% Direct Employer INPS (capped at €122,295; excluding TFR ~6.91% and INAIL).
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[760px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual RAL (€)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">INPS Emp.</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Net IRPEF</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Reg. + Mun.</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Annual Net</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Monthly (12)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Employer Cost*</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€18,000</td>
              <td className="p-3">€1,654.20</td>
              <td className="p-3">€782.73</td>
              <td className="p-3">€336.53</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€16,011.14†</td>
              <td className="p-3">€1,334.26</td>
              <td className="p-3">€23,400.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€30,000</td>
              <td className="p-3">€2,757.00</td>
              <td className="p-3">€3,221.60</td>
              <td className="p-3">€595.88</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€23,425.52</td>
              <td className="p-3">€1,952.13</td>
              <td className="p-3">€39,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€35,000</td>
              <td className="p-3">€3,216.50</td>
              <td className="p-3">€5,042.03</td>
              <td className="p-3">€709.25</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€26,032.22</td>
              <td className="p-3">€2,169.35</td>
              <td className="p-3">€45,500.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€45,000</td>
              <td className="p-3">€4,135.50</td>
              <td className="p-3">€9,892.16</td>
              <td className="p-3">€938.09</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€30,034.26</td>
              <td className="p-3">€2,502.85</td>
              <td className="p-3">€58,500.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€50,000</td>
              <td className="p-3">€4,595.00</td>
              <td className="p-3">€11,784.72</td>
              <td className="p-3">€1,052.51</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€32,567.77</td>
              <td className="p-3">€2,713.98</td>
              <td className="p-3">€65,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€65,000</td>
              <td className="p-3">€6,061.26</td>
              <td className="p-3">€17,543.66</td>
              <td className="p-3">€1,394.45</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€40,000.63</td>
              <td className="p-3">€3,333.39</td>
              <td className="p-3">€84,500.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€100,000</td>
              <td className="p-3">€9,627.76</td>
              <td className="p-3">€31,060.06</td>
              <td className="p-3">€2,189.72</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€57,122.46</td>
              <td className="p-3">€4,760.20</td>
              <td className="p-3">€130,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€150,000</td>
              <td className="p-3">€11,899.62</td>
              <td className="p-3">€51,583.16</td>
              <td className="p-3">€3,397.24</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€83,119.98</td>
              <td className="p-3">€6,926.66</td>
              <td className="p-3">€186,688.50</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
        †€18,000 RAL includes +€784.60 tax-free 2026 Cuneo Fiscale cash bonus (4.8% on €16,345.80 Imponibile). *Employer Cost reflects Gross RAL + ~30.0% Direct Employer INPS (capped at €122,295), excluding TFR (~6.91%) and INAIL.
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        Need hourly, daily, or weekly equivalents? This <strong>Italy hourly, daily, and weekly net salary calculator</strong> accepts <strong>6 input pay frequencies</strong> (Annual, Monthly, Biweekly, Weekly, Daily, Hourly) and renders a full <strong>9-row pay schedule</strong> (adding Semi-Annual, Quarterly, and Semi-Monthly views). Click <strong>Export CSV Payslip</strong> for an instant <strong>Italy RAL to net salary calculator CSV export</strong> (<code>italy-payslip-2026.csv</code>) or use Copy Summary and Print for HR budgeting and job-offer reviews.
      </p>

      {/* Section 6: Competitor Comparison */}
      <h2 id="competitor-comparison" className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Italy Salary Calculator Comparison: KivaroTools vs. Top Competitors
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is an objective side-by-side comparison of how KivaroTools compares against leading English-language Italian <strong>gross to net salary calculators</strong> and <strong>take-home pay calculators</strong> inspected for the 2026 tax year:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Capability (2026)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Prezumi</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Graber &amp; Partner</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Finorum</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Expatica / SalaryAfterTax</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 33% IRPEF &amp; Cuneo Fiscale</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Law 199/2025 + €56,224 / €122,295 INPS)</td>
              <td className="p-3">Yes (includes 12/13/14 &amp; 7,900 comuni)</td>
              <td className="p-3">Yes (includes 13/14 &amp; Impatriate)</td>
              <td className="p-3">Yes (flat 1.73% regional)</td>
              <td className="p-3">Stale 35% (SalaryAfterTax) / omits Art. 13 (Expatica)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Fondo Pensione (IRPEF-Only)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (up to €5,300/yr; INPS untouched)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross RAL Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Inline 60-iteration solver</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">SalaryAfterTax only (Expatica: No)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer Payroll Cost</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Direct ~30% INPS (ex-TFR/INAIL)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes (full firm model)</td>
              <td className="p-3">Yes (30% + TFR)</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Pay Frequencies &amp; CSV Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">6 input / 9 output periods + CSV &amp; Print</td>
              <td className="p-3">Monthly / Annual only; no CSV</td>
              <td className="p-3">Monthly / Annual; no CSV</td>
              <td className="p-3">Monthly / Annual; no CSV</td>
              <td className="p-3">Expatica has CSV; ad-heavy UI</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance & Exclusions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Exclusions &amp; 2026 FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-1.5">
        <div><strong>Ruleset Identifier:</strong> IT-ADE-2026.2</div>
        <div><strong>Primary Legislation:</strong> Legge di Bilancio 2026 (Law No. 199/2025), Art. 10 &amp; Art. 13 TUIR, Agenzia delle Entrate &amp; INPS</div>
        <div><strong>Active Tax Year:</strong> 2026 (Last Verified: 2026-12-01)</div>
        <div className="pt-1">
          <strong>Documented Exclusions:</strong> 13th/14th CCNL installment splits, all ~7,900 individual Italian municipalities (modeled at 0.80% benchmark), TFR (~6.91%), INAIL, Regime Impatriati (50%), Art. 12 family/dependent credits, 19% itemized deductions (including the &gt;€200k €440 cut), and Partita IVA / Forfettario.
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-3 mb-6 not-prose">
        {ITALY_SALARY_FAQS.map((faq, index) => (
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

      {/* Cross-Border Comparison & Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
          Compare Italy Against European &amp; Expat Destinations (and Related Tools)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Evaluating an Italy vs. Netherlands, UAE, Germany, or France relocation package? Run a quick net salary comparison side by side across our verified European and global calculators:
        </p>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 font-semibold hover:underline"
          >
            Global Salary Calculator Hub
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/france"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            France Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/spain"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Spain Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/switzerland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Switzerland Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UAE Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mortgage Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Compound Interest Calculator
          </Link>
          <Link
            href="/finance/contractor-vs-employee-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Contractor vs. Employee
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Report a Tax Year Update (/contact)
          </Link>
        </div>
      </div>

      {/* YMYL Accuracy Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Accuracy Disclaimer:</strong> Figures are statutory estimates for standard salaried employment (<em>lavoro dipendente</em>) under 2026 Italian law (Law No. 199/2025, verified 2026-12-01). Actual payslips may differ based on your exact municipality, CCNL contract, TFR, family credits, or itemized deductions. This tool is for informational planning only and does not constitute tax, legal, or accounting advice.
      </div>
    </article>
  );
}