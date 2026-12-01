import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const FRANCE_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the official 2026 French income tax brackets (Barème IR)?',
    answer:
      'Under Loi de Finances 2026 (Loi n° 2026-103, +0.9% indexation) for 1 part fiscale, the 2026 progressive brackets are: 0% up to €11,600; 11% from €11,601 to €29,579; 30% from €29,580 to €84,577; 41% from €84,578 to €181,917; and 45% above €181,917. Lower-tax households also benefit from the 2026 Décote (€897 single / €1,483 joint minus 45.25% of gross IR).',
  },
  {
    question: 'What is €50,000 gross to net in France in 2026?',
    answer:
      'For a single Non-Cadre employee (1 part fiscale) earning €50,000 gross in 2026, itemized employee social contributions (URSSAF, Agirc-Arrco T1/T2, CSG/CRDS) total €10,467.04 (20.93%), leaving €39,532.96 Salaire Net Avant Impôt. After non-deductible CSG/CRDS add-back and the 10% professional expenses abattement, 2026 Barème IR is €4,162.54—giving €35,370.42/year (€2,947.54/month) Net Après Impôt.',
  },
  {
    question: 'What is the difference between Salaire Brut, Net Avant Impôt, and Net Après Impôt?',
    answer:
      'Salaire Brut is your contractual gross salary. Salaire Net Avant Impôt subtracts mandatory employee social security contributions (CNAV old-age pension, Agirc-Arrco, CSG/CRDS, and APEC for Cadres—roughly 20.3% to 21.0% of gross). Salaire Net Après Impôt further deducts your Prélèvement à la Source (PAS) income tax withholding, showing your actual bank-account take-home pay.',
  },
  {
    question: 'Why is French Revenu Net Imposable higher than Net Avant Impôt, and how does the 10% abattement work?',
    answer:
      'Under French tax law, 2.40% CSG and 0.50% CRDS (calculated on 98.25% of gross up to 4 × PASS) are non-deductible for income tax purposes, so they are added back to your Net Avant Impôt to form Revenu Net Imposable. The DGFiP then automatically applies a 10% Abattement pour Frais Professionnels (minimum €509, capped at €14,555 in 2026) before evaluating the progressive IR brackets.',
  },
  {
    question: 'Does a PER (Plan Épargne Retraite) contribution reduce URSSAF social security or only income tax?',
    answer:
      'Voluntary PER contributions reduce Impôt sur le Revenu (IR) taxable income only—up to 10% of net professional income, capped at €38,448 in 2026 (10% of 8 × PASS). PER never reduces URSSAF, Agirc-Arrco, or CSG/CRDS social contributions. For example, a €5,000 PER contribution on a €50,000 gross salary (30% marginal bracket) saves €1,500.00 in 2026 income tax while keeping employee social charges unchanged.',
  },
  {
    question: 'How does the Reverse Net-to-Gross salary calculator for France work in 2026?',
    answer:
      'Open the Reverse Net-to-Gross Solver inside the results suite and enter your target monthly or annual Net Après Impôt in EUR. The solver runs 60 iterations over the 2026 PASS (€48,060) social caps, non-deductible CSG/CRDS add-back, 10% abattement, Quotient Familial, and Barème IR—for example, a €3,000/month (€36,000/year) net target for a single Non-Cadre employee requires €51,089.54/year (€4,257.46/month) gross.',
  },
  {
    question: 'What is the 2026 French Social Security Ceiling (PASS / PMSS)?',
    answer:
      'Effective 1 January 2026, the Plafond Annuel de la Sécurité Sociale (PASS) is €48,060/year and the monthly ceiling (PMSS) is €4,005/month. PASS governs CNAV capped pension (6.90% employee / 8.55% employer up to 1 PASS), Agirc-Arrco Tranche 1 vs. Tranche 2 (1–8 PASS, €384,480), CET (>1 PASS), and the 4 × PASS (€192,240) ceiling for APEC, unemployment insurance, and the 98.25% CSG abatement.',
  },
  {
    question: 'How much does an employee cost a French employer (Superbrut) in 2026?',
    answer:
      'At standard private-sector URSSAF rates (excluding 2026 RGDU low-wage reductions below 3 × SMIC), employer social contributions add roughly 40.6% to 42.0% on top of contractual gross salary—covering health (13.00% + 0.30% CSA), family allowances (5.25%), CNAV pension (8.55% T1 + 2.11% uncapped), unemployment & AGS (4.25% ≤ 4 PASS), Agirc-Arrco, and mandatory 1.50% T1 Prévoyance Cadre for executives. On €50,000 Non-Cadre gross, baseline Superbrut is €70,390.19/year.',
  },
  {
    question: 'Does this France calculator support Cadre vs. Non-Cadre, Quotient Familial, and CEHR?',
    answer:
      'Yes. You can switch between Private Sector Non-Cadre and Cadre (adding 0.024% employee / 0.036% employer APEC ≤ 4 PASS plus mandatory 1.50% T1 employer Prévoyance Cadre), select Quotient Familial household parts (1 to 4 parts with the official 2026 €1,807 per half-share and €4,262 single-parent caps), and automatically include the 3%–4% CEHR surcharge above €250,000 single / €500,000 joint.',
  },
  {
    question: 'Can I export my 2026 France payslip breakdown across hourly, daily, monthly, and annual periods to CSV?',
    answer:
      'Yes. You can enter salary in 6 synchronized pay frequencies (Annual, Monthly, Biweekly, Weekly, Daily at 260 days, or Hourly at 2,080 hours) and click Export CSV Payslip inside the Annual Payroll Waterfall Ledger to download france-payslip-2026.csv locally in your browser with zero signup or paywall.',
  },
];

export default function FranceSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FRANCE_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 France Net Salary (Brut en Net), PER Relief, Reverse Net-to-Gross & Superbrut',
    description:
      'Step-by-step guide to calculating French take-home pay, 2026 DGFiP Barème IR, Quotient Familial, itemized URSSAF/Agirc-Arrco/CSG-CRDS deductions, PER income tax savings, and employer Superbrut in EUR.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary (Salaire Brut) & Pay Frequency',
        text: 'Enter your contractual gross pay in EUR and choose Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select Cadre/Non-Cadre Status, Quotient Familial & Optional PER',
        text: 'Choose Private Sector Non-Cadre or Cadre, pick your Quotient Familial household parts (1 to 4 parts), and optionally enter an annual PER retirement contribution.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Review Net Avant Impôt, 2026 Barème IR & Employer Superbrut',
        text: 'Inspect your Salaire Net Avant Impôt, itemized URSSAF/Agirc-Arrco/CSG-CRDS charges, 2026 IR brackets, Décote/CEHR adjustments, and total employer cost.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Run Reverse Net-to-Gross or Export Free CSV Payslip',
        text: 'Use the Reverse Net-to-Gross Solver to find the gross salary required for a target monthly net, or download france-payslip-2026.csv locally.',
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

      {/* Section 1: Overview */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        France Salary Calculator 2026: Salaire Brut en Net, DGFiP Barème IR &amp; URSSAF
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This free English-language <strong>France Brut to Net salary calculator</strong> converts
        contractual gross pay (<em>Salaire Brut</em>) into <strong>Salaire Net Avant Impôt</strong>{' '}
        and <strong>Salaire Net Après Impôt</strong> in Euros (€) using the active{' '}
        <strong>2026 Loi de Finances</strong> income tax scale (Loi n° 2026-103) and itemized 2026{' '}
        <strong>URSSAF</strong>, <strong>Agirc-Arrco</strong>, and <strong>CSG/CRDS</strong>{' '}
        social security rules anchored to the 2026 PASS ceiling of <strong>€48,060/year</strong>{' '}
        (€4,005/month PMSS).
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Designed for expats, software engineers, relocating professionals, and international HR
        teams, it combines four capabilities rarely found together on English France payroll tools:
        an inline <strong>PER (Plan Épargne Retraite)</strong> tax-savings drawer, a{' '}
        <strong>Reverse Net-to-Gross salary solver</strong>, itemized{' '}
        <strong>Employer Cost (Superbrut)</strong> modeling, and 6 synchronized pay frequencies
        (Annual to Hourly) with free 1-click CSV payslip export.
      </p>

      {/* Section 2: 2026 French Income Tax Brackets & Statutory Rules */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 French Income Tax Brackets (Loi n° 2026-103), Quotient Familial &amp; 10% Abattement
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Under the 2026 Finance Act (+0.9% inflation indexation published by{' '}
        <a
          href="https://www.service-public.gouv.fr/particuliers/vosdroits/F1419"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Service-Public.gouv.fr (F1419)
        </a>
        ), French personal income tax (<em>Impôt sur le Revenu</em>) is calculated on{' '}
        <strong>Revenu Net Imposable</strong>—your gross salary minus deductible employee social
        charges, plus non-deductible CSG (2.40%) and CRDS (0.50%), minus the automatic{' '}
        <strong>10% Abattement pour Frais Professionnels</strong> (minimum <strong>€509</strong>,
        capped at <strong>€14,555</strong> in 2026) and any voluntary PER deduction.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 IR Tranche (Per 1 Part Fiscale)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Marginal Tax Rate (TMI)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Key 2026 Statutory Adjustments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Up to €11,600</td>
              <td className="p-3 font-semibold">0%</td>
              <td className="p-3">Tax-free allowance per fiscal part</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€11,601 – €29,579</td>
              <td className="p-3 font-semibold">11%</td>
              <td className="p-3">2026 Décote applies below €1,982 gross IR (single) / €3,277 (joint)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€29,580 – €84,577</td>
              <td className="p-3 font-semibold">30%</td>
              <td className="p-3">QF child cap: €1,807 per extra half-share (€4,262 single-parent 1st child)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€84,578 – €181,917</td>
              <td className="p-3 font-semibold">41%</td>
              <td className="p-3">10% Frais Professionnels capped at €14,555</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Above €181,917</td>
              <td className="p-3 font-semibold">45%</td>
              <td className="p-3">CEHR adds 3% (&gt;€250k single / €500k joint) &amp; 4% (&gt;€500k / €1M)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 3: Tool-Verified 2026 Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 France Salary After Tax Examples (Single Non-Cadre, Cadre &amp; Quotient Familial)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every figure below is computed directly by this calculator&apos;s verified 2026 engine
        (Ruleset <code>FR-DGFIP-2026.2</code>) for a private-sector Non-Cadre employee (single
        adult, 1 part fiscale, 0 PER) including itemized URSSAF/Agirc-Arrco/CSG-CRDS deductions,
        2.90% non-deductible CSG/CRDS add-back, 10% abattement, and 2026 Décote:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross (Brut)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employee Social (2026)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Avant Impôt</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Income Tax (IR)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net Après Impôt</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€35,000</td>
              <td className="p-3">€7,294.09 (20.84%)</td>
              <td className="p-3">€27,705.91</td>
              <td className="p-3">€1,377.05 (incl. Décote)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€26,328.86</td>
              <td className="p-3 font-semibold">€2,194.07 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€50,000</td>
              <td className="p-3">€10,467.04 (20.93%)</td>
              <td className="p-3">€39,532.96</td>
              <td className="p-3">€4,162.54</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€35,370.42</td>
              <td className="p-3 font-semibold">€2,947.54 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€75,000</td>
              <td className="p-3">€15,414.60 (20.55%)</td>
              <td className="p-3">€59,585.40</td>
              <td className="p-3">€9,769.02</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€49,816.38</td>
              <td className="p-3 font-semibold">€4,151.36 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€120,000</td>
              <td className="p-3">€24,320.21 (20.27%)</td>
              <td className="p-3">€95,679.79</td>
              <td className="p-3">€20,368.01</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€75,311.78</td>
              <td className="p-3 font-semibold">€6,275.98 / mo</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Cadre vs. Non-Cadre at €60,000 gross (1 part):</strong> Switching to{' '}
          <em>Cadre</em> adds employee APEC (0.024% = €14.40/yr), changing Net Après Impôt slightly
          from <strong>€41,148.80</strong> to <strong>€41,138.29</strong>, while employer Superbrut
          rises from <strong>€84,469.19</strong> (+40.78%) to <strong>€85,211.69</strong> (+42.02%)
          due to mandatory 1.50% T1 Prévoyance Cadre and 0.036% employer APEC.
        </li>
        <li>
          <strong>Quotient Familial impact at €75,000 gross (Non-Cadre):</strong> Income tax drops
          from <strong>€9,769.02</strong> (Single, 1 part) to <strong>€3,558.51</strong> (Married /
          PACS, 2 parts) and <strong>€1,832.35</strong> (Married with 2 children, 3 parts).
        </li>
      </ul>

      {/* Section 4: Reverse Net-to-Gross, PER Deduction & Multi-Period CSV */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Solver, PER Pension Tax Relief &amp; 6-Period CSV Export
      </h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Net-to-Gross Salary Calculator France (2026):</strong> Negotiating a target
          take-home offer? Enter <strong>€3,000/month</strong> (€36,000/year) Net Après Impôt in the
          inline Reverse Solver (single Non-Cadre) and the engine solves directly to{' '}
          <strong>€51,089.54/year (€4,257.46/month) gross</strong>—accounting for the €48,060 PASS
          cap and CET trigger automatically.
        </li>
        <li>
          <strong>PER (Plan Épargne Retraite) IR-Only Deduction:</strong> Voluntary PER savings
          reduce DGFiP income tax only (up to 10% of net professional income, max{' '}
          <strong>€38,448</strong> in 2026) and never reduce URSSAF social security. Contributing{' '}
          <strong>€5,000</strong> to a PER on a €50,000 gross salary saves{' '}
          <strong>€1,500.00</strong> in 2026 income tax (at your 30% marginal bracket).
        </li>
        <li>
          <strong>Hourly, Daily, Weekly, Monthly &amp; Annual Schedules + Free CSV:</strong> Use it as a monthly-to-annual EUR salary converter
          across 6 synchronized input frequencies (260 working days / 2,080 standard hours) and
          download <code>france-payslip-2026.csv</code> locally with zero email gate or PDF paywall.
        </li>
      </ul>

      {/* Section 5: Employer Cost (Superbrut) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        France Employer Cost Calculator 2026 (Cotisations Patronales &amp; Superbrut)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        International founders and HR teams budgeting a French hire need{' '}
        <strong>Superbrut</strong> (<em>Coût Total Employeur</em>). At full 2026 private-sector
        URSSAF &amp; Agirc-Arrco rates, employer charges cover Assurance Maladie (13.00% + 0.30%
        CSA), Allocations Familiales (5.25%), CNAV old-age pension (8.55% ≤ 1 PASS + 2.11% uncapped
        in 2026), Unemployment &amp; AGS (4.00% + 0.25% ≤ 4 PASS), Agirc-Arrco (6.01% T1 / 14.57%
        T2 + 0.21% CET &gt; 1 PASS), FNAL (0.10% &lt;50 staff), office AT/MP baseline (1.00%), plus
        1.50% T1 Prévoyance Cadre and 0.036% APEC for executives. On a <strong>€50,000</strong>{' '}
        Non-Cadre salary, baseline employer cost is <strong>€70,390.19</strong> (+40.78%); on{' '}
        <strong>€75,000</strong>, it is <strong>€105,587.69</strong> (+40.78%). For salaries near
        SMIC (below 3 × SMIC), actual employer cost is lower due to the 2026{' '}
        <em>Réduction Générale Dégressive Unique (RGDU)</em>, which is outside this baseline model.
      </p>

      {/* Section 6: Competitor Comparison Matrix */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        France Salary Calculator Comparison: KivaroTools vs. URSSAF Mon-Entreprise, Expatica France &amp; SalaryAfterTax FR
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Here is how KivaroTools compares against leading official and English-language France salary
        calculators in 2026:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Feature / 2026 Capability
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (Free)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  URSSAF Mon-Entreprise
                </a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://www.expatica.com/fr/salary-tax-calculator/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  Expatica France
                </a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://salaryaftertax.com/fr/salary-calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  SalaryAfterTax FR
                </a>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                2026 Barème IR, QF &amp; Décote
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                2026 €11,600–€181,917 + QF (1–4 parts) + Décote + CEHR
              </td>
              <td className="p-3">Official gov rules (incl. RGDU &amp; mutuelle)</td>
              <td className="p-3">Simplified IR estimate</td>
              <td className="p-3">Single adult (1 part)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Itemized 2026 URSSAF &amp; Cadre Split
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                PASS €48,060 T1/T2, CSG/CRDS, Cadre APEC + Superbrut
              </td>
              <td className="p-3">Full official employer &amp; employee detail</td>
              <td className="p-3">No Superbrut employer cost</td>
              <td className="p-3">No Superbrut employer cost</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                PER Retirement Tax Savings Drawer
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Built-in PER IR-only deduction (up to €38,448 cap)
              </td>
              <td className="p-3">Not included</td>
              <td className="p-3">Not included</td>
              <td className="p-3">Not included</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Reverse Net-to-Gross &amp; 6 Pay Periods
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Inline Reverse Solver + Annual to Hourly (6 periods)
              </td>
              <td className="p-3">Reverse supported; Monthly/Annual only</td>
              <td className="p-3">No Reverse Solver; Monthly/Annual</td>
              <td className="p-3">Reverse supported; limited periods</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Free CSV Export &amp; Language UX
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                English UI + 1-click CSV download (no signup/paywall)
              </td>
              <td className="p-3">French-first multi-step wizard; no CSV</td>
              <td className="p-3">CSV export; affiliate banners</td>
              <td className="p-3">No CSV export; display ads</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 7: Statutory Provenance & 1 January Tax Year Updates */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Limitations &amp; 1 January Tax Year Updates
      </h2>
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2.5">
        <div>
          <strong>Ruleset Identifier:</strong> FR-DGFIP-2026.2 (Verified 2026-12-01)
        </div>
        <div>
          <strong>Official Sources:</strong>{' '}
          <a
            href="https://www.service-public.gouv.fr/particuliers/vosdroits/F1419"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Service-Public F1419 (2026 Barème IR &amp; QF)
          </a>
          ,{' '}
          <a
            href="https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mon-impot-sur-le-revenu/pouvez-vous-beneficier-de-la-decote-de-limpot-sur-le-revenu"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Economie.gouv.fr (2026 Décote)
          </a>
          ,{' '}
          <a
            href="https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            URSSAF 2026 Rates &amp; PASS (€48,060)
          </a>
          , and{' '}
          <a
            href="https://reglementation.agirc-arrco.fr/home/baremes/listes-area/baremes-1/cotisations-au-regime-agirc-arrco-en-2026.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Agirc-Arrco 2026 Tranches &amp; APEC
          </a>
          .
        </div>
        <div>
          <strong>Annual Reset Notice:</strong> France&apos;s tax brackets and PASS ceiling update
          every <strong>1 January</strong>. If a new year begins before we update the 2027 rates,
          please{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
              'France Salary Calculator — Tax Year Update Request'
            )}`}
            className="text-blue-600 dark:text-blue-400 underline font-medium"
          >
            email {CONTACT_EMAIL}
          </a>{' '}
          or use our{' '}
          <Link href="/contact" className="text-blue-600 dark:text-blue-400 underline font-medium">
            Contact page
          </Link>
          .
        </div>
        <div>
          <strong>Documented Exclusions:</strong> 2026 RGDU employer relief (&lt;3 × SMIC),
          company-specific Mutuelle health insurance, Alsace-Moselle +1.30% local health surcharge,
          Impatriate regime (Art. 155 B CGI), itemized Frais Réels, and CDHR 20% floor.
        </div>
      </div>

      {/* Section 8: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (2026 France Income Tax, PER &amp; Payroll)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {FRANCE_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h3>
              <span className="text-slate-400 group-open:rotate-180 transition-transform">
                &#9662;
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      {/* Related Financial Tools */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Financial Tools &amp; European Salary Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (2026)
          </Link>
          <Link
            href="/finance/salary-calculator/switzerland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Switzerland Salary Calculator (2026)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (2026/27)
          </Link>
          <Link
            href="/finance/salary-calculator/netherlands"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Netherlands Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UAE Salary Calculator (2026)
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

      {/* YMYL Accuracy & Not-Advice Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Accuracy &amp; Educational Disclaimer:</strong> Calculations reflect active 2026
        French statutory rules (DGFiP Barème IR, URSSAF PASS €48,060, Agirc-Arrco) for individual
        budgeting and offer estimation. Actual French payslips (<em>bulletin de paie</em>) and
        annual tax assessments vary with company Mutuelle plans, collective bargaining agreements
        (<em>Convention Collective</em>), benefits in kind, RGDU reductions, and personalized PAS
        rates. This tool does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}