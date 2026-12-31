import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SPAIN_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What is the employee Social Security rate in Spain for 2026?',
    answer:
      'Under Orden PJC/297/2026 (BOE-A-2026-7296), salaried employees on permanent (indefinido) contracts under the Régimen General pay 6.50% in 2026: 4.70% Contingencias Comunes, 1.55% Desempleo, 0.10% Formación Profesional, and 0.15% Mecanismo de Equidad Intergeneracional (MEI). Contributions are capped at €5,101.20/month (€61,214.40/year), plus the progressive Cuota de Solidaridad on gross pay above the cap.',
  },
  {
    question: 'What is the 2026 maximum Social Security contribution base (Base Máxima) in Spain?',
    answer:
      'Effective 1 January 2026 (Orden PJC/297/2026, Art. 2.1), Spain’s Base Máxima de Cotización is €5,101.20 per month, or €61,214.40 per year. Standard employee Seguridad Social (6.50%) caps at €3,978.94/year and standard employer Seguridad Social (31.90% benchmark) caps at €19,527.39/year before the 2026 Cuota de Solidaridad.',
  },
  {
    question: 'Does Spain’s Social Security cap apply to both employee and employer contributions?',
    answer:
      'Yes. Both employee (6.50%) and employer (31.90% benchmark including 0.75% MEI and 1.25% AT/EP) standard Seguridad Social rates stop accruing at €61,214.40/year. However, salaries exceeding €61,214.40/year trigger Spain’s 3-band Cuota Adicional de Solidaridad, which is split roughly 1/6 employee and 5/6 employer.',
  },
  {
    question: 'How does the 2026 Cuota de Solidaridad work on high salaries in Spain?',
    answer:
      'Under Art. 17 of Orden PJC/297/2026, gross pay above €61,214.40/year incurs three progressive solidarity bands: 1.15% (0.19% employee / 0.96% employer) from €61,214.40 to €67,335.84 (+10%), 1.25% (0.21% employee / 1.04% employer) from €67,335.84 to €91,821.60 (+10% to +50%), and 1.46% (0.24% employee / 1.22% employer) above €91,821.60.',
  },
  {
    question: 'What are Spain’s general IRPF tax brackets for 2026?',
    answer:
      'Spain’s Personal Income Tax (IRPF) combines two progressive scales applied to your Base Liquidable General: the national Escala Estatal (6 brackets: 9.5% up to €12,450; 12% to €20,200; 15% to €35,200; 18.5% to €60,000; 22.5% to €300,000; 24.5% above €300,000) plus your Autonomous Community’s Escala Autonómica. Combined marginal rates start around 18%–19% and reach 45% in Madrid, 50% in Cataluña, and 53.85% in Comunitat Valenciana.',
  },
  {
    question: 'Why does net salary differ between Madrid and Catalonia (Barcelona) — and by how much?',
    answer:
      'Comunidad de Madrid applies lower regional IRPF brackets (8.5% to 20.5%) and a higher regional Mínimo Personal (€5,956.65), whereas Cataluña applies 8 regional brackets (9.5% to 25.5%) with a €5,550 personal minimum. On a €50,000 gross salary in 2026, take-home pay is €36,190.21/year (€3,015.85/month) in Madrid versus €35,307.50/year (€2,942.29/month) in Cataluña — a difference of €882.71/year.',
  },
  {
    question: 'How much net salary do I take home on €50,000 gross in Madrid in 2026?',
    answer:
      'On a €50,000 annual gross salary in Madrid (single taxpayer, indefinite contract, 12 monthly payments), 2026 employee Seguridad Social is €3,250.00 (6.50%) and dual IRPF is €10,559.79 (21.12% effective rate), leaving €36,190.21/year or €3,015.85/month net take-home pay.',
  },
  {
    question: 'How much does an employer pay in Social Security to hire an employee in Spain in 2026?',
    answer:
      'For a standard indefinite office contract in 2026, employers pay 30.65% in fixed statutory contributions (23.60% common contingencies, 5.50% unemployment, 0.20% FOGASA, 0.60% training, 0.75% MEI) plus an occupational accident tariff (AT/EP, benchmarked at 1.25% for office roles, totaling 31.90%) up to the €61,214.40/year Base Máxima, plus 0.96%–1.22% employer solidarity above the cap.',
  },
  {
    question: 'Does a Plan de Pensiones contribution reduce Social Security in Spain?',
    answer:
      'No. Under LIRPF Art. 51–52 and LGSS Art. 147, individual Plan de Pensiones contributions (capped at €1,500/year for individual plans) reduce your IRPF Base Liquidable only — they do not lower Employee or Employer Seguridad Social. On €50,000 gross in Madrid, a €1,500 contribution keeps employee SS at €3,250.00 while reducing IRPF by €538.50.',
  },
  {
    question: 'Can I calculate gross salary from a desired monthly net salary (such as €3,000/mo net) in Spain?',
    answer:
      'Yes. Switch to the Net → Gross (Reverse) tab at the top of the calculator (or use the Target Take-Home Pay Solver below the results). For example, targeting €3,000/month (€36,000/year) net in 2026 requires €49,682.63/year gross in Madrid or €51,185.03/year gross in Cataluña; targeting €2,500/month net in Madrid requires €39,699.76/year gross.',
  },
  {
    question: 'Does this Spain salary calculator include Beckham Law (24% flat tax), 14 payments, or Autónomo taxes?',
    answer:
      'No. This tool models standard Spanish tax-resident employees under the Régimen General (12 equal monthly payments). It excludes the Ley Beckham expatriate regime (Art. 93 LIRPF), June/December 14-pagas splits, family/dependent adjustments (Situación familiar 1/2/3), Basque Country and Navarra foral IRPF scales, and self-employed (Autónomo / RETA) quotas.',
  },
];

export default function SpainSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SPAIN_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 Spain Net Salary, Reverse Net-to-Gross & Employer Cost',
    description:
      'Step-by-step guide to calculating 2026 Spanish IRPF (Madrid, Cataluña, Andalucía, Valencia), Seguridad Social (6.50% / 31.90% up to €61,214.40 + Cuota de Solidaridad), reverse net-to-gross offers, and CSV payslip export.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Choose Gross → Net or Reverse Net → Gross Mode',
        text: 'Select Gross → Net to compute take-home pay from a gross EUR offer, or switch to Net → Gross (Reverse) to back-calculate the gross salary needed for a target monthly or annual net EUR income.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Enter Salary, Pay Frequency & Comunidad Autónoma',
        text: 'Type your EUR compensation, pick Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency, and choose your Autonomous Community (Madrid, Cataluña, Andalucía, Comunitat Valenciana, or General).',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Optionally Add Plan de Pensiones or Retribución Flexible',
        text: 'Open the pre-tax drawer to enter annual Plan de Pensiones or Retribución Flexible amounts, which reduce IRPF Base Liquidable only while keeping Seguridad Social unchanged.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Inspect Waterfall Ledger, Dual IRPF Audit & Export CSV',
        text: 'Review your net pay, State vs. Regional IRPF bracket tables, employer Coste Empresa, and click Export CSV Payslip to download spain-payslip-2026.csv.',
      },
    ],
  };

  return (
    <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
      {/* Structured Data: FAQPage & HowTo */}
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
        Spain Salary Calculator 2026: Gross-to-Net, Regional IRPF &amp; Reverse Net-to-Gross in EUR
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>Spain salary calculator 2026</strong> converts gross to net salary in EUR using
        official 2026 <strong>Agencia Tributaria (AEAT)</strong> dual IRPF scales and{' '}
        <strong>Orden PJC/297/2026</strong> Seguridad Social rules. Whether you need a fast{' '}
        <strong>Spain take home pay calculator 2026 EUR</strong> (a dedicated{' '}
        <strong>Spain salary calculator Madrid Barcelona 2026</strong> check for relocation offers), a{' '}
        <strong>Spain net to gross salary calculator 2026</strong> for offer negotiations, or a{' '}
        <strong>Spain employer cost calculator 2026</strong> to budget total hiring costs, every
        figure updates instantaneously in your browser with instant{' '}
        <code>spain-payslip-2026.csv</code> export.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        You can enter compensation as an annual, monthly, biweekly, weekly, daily, or hourly rate —
        making it a complete <strong>Spain hourly to annual net salary calculator</strong> as well as
        a <strong>Spain gross to net salary calculator EUR</strong> benchmark for international hires
        and HR teams.
      </p>

      {/* Section 1: Regional IRPF */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Spain IRPF Brackets by Region (Madrid, Cataluña, Andalucía &amp; Valencia)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Unlike flat national systems, this <strong>Spain income tax calculator 2026</strong> applies
        both halves of Spain&apos;s dual IRPF structure to your <em>Base Liquidable General</em>{' '}
        (gross pay minus mandatory employee Seguridad Social, the €2,000 Art. 19.2.f work expense
        deduction, any Art. 20 low-income work reduction below €19,747.50 net work income, and
        eligible pre-tax IRPF deductions):
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-5">
        <li>
          <strong>Escala Estatal (National Half):</strong> 6 brackets from 9.5% (up to €12,450) to
          24.5% (above €300,000), paired with the €5,550 state <em>Mínimo Personal</em> credit.
        </li>
        <li>
          <strong>Madrid vs. Catalonia Salary Calculator 2026 (Madrid vs. Barcelona):</strong>{' '}
          Comunidad de Madrid applies 5 regional brackets from 8.5% to 20.5% (top combined 45.0%)
          plus a €5,956.65 regional personal minimum. Cataluña applies 8 regional brackets from 9.5%
          to 25.5% (top combined 50.0%) with a €5,550 personal minimum. Switching between Madrid and
          Barcelona in this <strong>Madrid Catalonia IRPF salary calculator</strong> shows the exact
          after-tax gap — €882.71/year at €50,000 gross.
        </li>
        <li>
          <strong>Spain IRPF Calculator — Madrid, Catalonia, Valencia &amp; Andalucía:</strong>{' '}
          Andalucía runs 5 regional brackets from 9.5% to 22.5% (€5,790 minimum; top combined
          47.0%), while Comunitat Valenciana applies its updated 2026 <strong>Ley 5/2026</strong>{' '}
          11-bracket schedule from 8.8% to 29.35% (€6,105 minimum; top combined 53.85%).
        </li>
      </ul>

      {/* Regional Comparison Table at €50,000 */}
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                Autonomous Community (€50,000 Gross)
              </th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                Regional Mínimo Personal
              </th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 IRPF</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                Monthly Net (12)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                Comunidad de Madrid
              </td>
              <td className="p-3">€5,956.65</td>
              <td className="p-3">€10,559.79</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €36,190.21
              </td>
              <td className="p-3">€3,015.85 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                Comunitat Valenciana (Ley 5/2026)
              </td>
              <td className="p-3">€6,105.00</td>
              <td className="p-3">€10,984.51</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €35,765.49
              </td>
              <td className="p-3">€2,980.46 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Andalucía</td>
              <td className="p-3">€5,790.00</td>
              <td className="p-3">€11,140.95</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €35,609.05
              </td>
              <td className="p-3">€2,967.42 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                General / Benchmark
              </td>
              <td className="p-3">€5,550.00</td>
              <td className="p-3">€11,204.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €35,545.50
              </td>
              <td className="p-3">€2,962.13 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">
                Cataluña (Barcelona)
              </td>
              <td className="p-3">€5,550.00</td>
              <td className="p-3">€11,442.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €35,307.50
              </td>
              <td className="p-3">€2,942.29 / mo</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 -mt-3 mb-6">
        Employee Seguridad Social is identical across all five regions at €50,000 gross (€3,250.00
        at 6.50%). Use this as a quick <strong>Madrid vs Barcelona salary tax calculator</strong>{' '}
        reference before running your exact salary above.
      </p>

      {/* Section 2: 2026 Seguridad Social, Cap & Solidarity Fee */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Seguridad Social (6.50% Emp / 31.90% Er), €61,214.40 Cap &amp; Cuota de Solidaridad
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Published in the Official State Gazette as{' '}
        <strong>Orden PJC/297/2026 (BOE-A-2026-7296)</strong>, Spain&apos;s 2026 social security
        rules raise the <strong>Base Máxima</strong> to{' '}
        <strong>€5,101.20/month (€61,214.40/year)</strong>, increase the{' '}
        <em>Mecanismo de Equidad Intergeneracional (MEI)</em> to <strong>0.90%</strong> (0.15%
        employee / 0.75% employer), and step up the three-band{' '}
        <strong>Cuota de Solidaridad</strong> on earnings above the ceiling. As a dedicated{' '}
        <strong>Spain social security cap 2026 calculator</strong>, this engine computes:
      </p>
      <ol className="list-decimal pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Employee Standard Seguridad Social (6.50% up to €61,214.40):</strong> 4.70%
          Contingencias Comunes + 1.55% Desempleo (indefinite contract) + 0.10% Formación
          Profesional + 0.15% MEI. Maximum standard employee charge: <strong>€3,978.94/year</strong>.
        </li>
        <li>
          <strong>2026 Cuota de Solidaridad (Above €61,214.40/year):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li>
              <strong>Band 1 (€61,214.40 – €67,335.84):</strong> 1.15% total (0.19% employee / 0.96%
              employer)
            </li>
            <li>
              <strong>Band 2 (€67,335.84 – €91,821.60):</strong> 1.25% total (0.21% employee / 1.04%
              employer)
            </li>
            <li>
              <strong>Band 3 (Above €91,821.60):</strong> 1.46% total (0.24% employee / 1.22%
              employer)
            </li>
          </ul>
        </li>
        <li>
          <strong>Plan de Pensiones &amp; Retribución Flexible Treatment:</strong> Need a{' '}
          <strong>Spain salary calculator Plan de Pensiones deduction</strong> (a{' '}
          <strong>Spain Plan de Pensiones tax deduction calculator</strong>) or{' '}
          <strong>Spain salary calculator Retribución Flexible</strong> estimate? Per LIRPF Art.
          51–52 and LGSS Art. 147, pension contributions entered in the pre-tax drawer reduce your
          IRPF <em>Base Liquidable</em> only — never Employee or Employer Seguridad Social.
        </li>
      </ol>

      {/* Section 3: Reverse Net-to-Gross Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver (Spain Target Take-Home Pay Calculator)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        When negotiating a relocation package in Madrid or Barcelona, recruiters quote annual gross
        EUR while your monthly rent and budget are in net EUR. Our built-in{' '}
        <strong>Spain net to gross salary calculator</strong> (accessible via the{' '}
        <strong>Net → Gross (Reverse)</strong> tab above the fold) runs a 60-iteration binary search
        to solve the exact gross salary required for any target take-home pay.
      </p>
      <div className="p-4 bg-blue-50/60 dark:bg-blue-950/20 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 text-sm text-slate-700 dark:text-slate-300 mb-6 space-y-1.5">
        <p className="font-semibold text-slate-900 dark:text-slate-100 m-0">
          Verified Reverse Salary Calculator Spain 2026 Benchmarks:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs m-0">
          <li>
            <strong>€2,500/month net (€30,000/yr) in Madrid:</strong> requires{' '}
            <strong>€39,699.76/year</strong> (€3,308.31/month) gross · Employer cost €52,363.99/yr.
          </li>
          <li>
            <strong>How much gross salary for €3,000 net in Spain (Madrid)?</strong> Targeting
            €3,000/month (€36,000/yr) net requires <strong>€49,682.63/year</strong> (€4,140.22/month)
            gross in Madrid, or <strong>€51,185.03/year</strong> (€4,265.42/month) gross in
            Cataluña.
          </li>
          <li>
            <strong>€4,000/month net (€48,000/yr) in Madrid:</strong> requires{' '}
            <strong>€69,710.65/year</strong> (€5,809.22/month) gross (includes 2026 Base Máxima cap
            + Solidarity Fee).
          </li>
        </ul>
      </div>

      {/* Section 4: Employer Payroll Cost */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Spain Employer Payroll Cost Calculator (Coste Empresa Nómina &amp; 31.90% Social Security)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        Hiring teams and international founders searching for a{' '}
        <strong>Spain employer payroll cost calculator</strong>,{' '}
        <strong>Spain employer social security calculator 2026</strong>, or{' '}
        <strong>coste empresa nomina calculator Spain English</strong> can review the full employer
        ledger directly below the employee net waterfall — without email gates or sales forms.
      </p>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Employer contributions on a permanent office contract total <strong>31.90%</strong> up to
        the €61,214.40/year Base Máxima (23.60% Contingencias Comunes + 5.50% Desempleo + 0.20%
        FOGASA + 0.60% Formación Profesional + 0.75% MEI + 1.25% standard office AT/EP benchmark;
        maximum standard base charge <strong>€19,527.39/year</strong>), plus 0.96% / 1.04% / 1.22%
        employer Cuota de Solidaridad on gross above €61,214.40. Click{' '}
        <strong>Export CSV Payslip</strong> for an instant{' '}
        <strong>Spain salary calculator CSV payslip export</strong> — a free{' '}
        <strong>Spain salary calculator CSV export</strong> (<code>spain-payslip-2026.csv</code>
        ) containing both employee and employer lines.
      </p>

      {/* Section 5: Worked Examples Table */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Verified 2026 Spain Take-Home Pay Examples (€25,000 – €120,000 Gross · Madrid)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Every row below is verified directly against our 2026 AEAT + Orden PJC/297/2026 engine
        (Comunidad de Madrid, single taxpayer, permanent contract, 12 equal monthly payments). For
        example, a <strong>€45,000 gross to net Spain Madrid 2026</strong> offer nets{' '}
        <strong>€33,193.54/year (€2,766.13/month)</strong> after €2,925.00 Seguridad Social and
        €8,881.46 IRPF.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                Emp. SS (+ Sol.)
              </th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                IRPF (Madrid)
              </th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">
                Employer Cost (CTC)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€25,000</td>
              <td className="p-3">€1,625.00</td>
              <td className="p-3">€3,298.37</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €20,076.63
              </td>
              <td className="p-3">€1,673.05</td>
              <td className="p-3">€32,975.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€30,000</td>
              <td className="p-3">€1,950.00</td>
              <td className="p-3">€4,598.02</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €23,451.98
              </td>
              <td className="p-3">€1,954.33</td>
              <td className="p-3">€39,570.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€45,000</td>
              <td className="p-3">€2,925.00</td>
              <td className="p-3">€8,881.46</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €33,193.54
              </td>
              <td className="p-3">€2,766.13</td>
              <td className="p-3">€59,355.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€50,000</td>
              <td className="p-3">€3,250.00</td>
              <td className="p-3">€10,559.79</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €36,190.21
              </td>
              <td className="p-3">€3,015.85</td>
              <td className="p-3">€65,950.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€65,000</td>
              <td className="p-3">€3,986.13</td>
              <td className="p-3">€15,733.01</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €45,280.86
              </td>
              <td className="p-3">€3,773.40</td>
              <td className="p-3">€84,563.74</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€75,000</td>
              <td className="p-3">€4,006.66</td>
              <td className="p-3">€19,984.74</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €51,008.60
              </td>
              <td className="p-3">€4,250.72</td>
              <td className="p-3">€94,665.87</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€100,000</td>
              <td className="p-3">€4,061.61</td>
              <td className="p-3">€30,711.11</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €65,227.27
              </td>
              <td className="p-3">€5,435.61</td>
              <td className="p-3">€119,940.59</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€120,000</td>
              <td className="p-3">€4,109.61</td>
              <td className="p-3">€39,290.47</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €76,599.91
              </td>
              <td className="p-3">€6,383.33</td>
              <td className="p-3">€140,184.59</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 6: Competitor Comparison Table */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        How KivaroTools Compares Against Leading Spain Salary Calculators (2026)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An honest side-by-side comparison of verified features across top English-language Spain
        salary calculators as of December 2026. Rivals like TeCalculo and Spanified offer broader
        edge-case coverage (19 regions, 14 pagas, Beckham Law), while KivaroTools focuses on fast
        gross-to-net, reverse net-to-gross, employer cost, and instant CSV export in one clean
        workspace:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[760px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Feature / 2026 Capability
              </th>
              <th
                scope="col"
                className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold"
              >
                KivaroTools (2026)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                TeCalculo (EN)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Spanified (EN)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                SalaryAfterTax ES
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Expatica / Santander
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                2026 €61,214.40 Cap + 0.15% MEI + Solidarity Fee
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (Orden PJC/297/2026)
              </td>
              <td className="p-3">Yes (Full 2026)</td>
              <td className="p-3">Yes (Full 2026)</td>
              <td className="p-3">6.35% (omits 2026 MEI)</td>
              <td className="p-3">6.50% (Expatica) / 2026 (Santander)</td>
            </tr>
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (Above-the-fold tab)
              </td>
              <td className="p-3">No (Gross only)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Limited</td>
              <td className="p-3">No (Gross only)</td>
            </tr>
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                Employer Payroll Cost (31.90% + Solidarity)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (Separate Coste Empresa)
              </td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (~32.1%)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                Autonomous Community IRPF
              </th>
              <td className="p-3">5 major hubs (MD, CT, AN, VC, Gen)</td>
              <td className="p-3">All 19 regions</td>
              <td className="p-3">All 19 regions (incl. Foral)</td>
              <td className="p-3">19 regions</td>
              <td className="p-3">None (Expatica) / Regional (Santander)</td>
            </tr>
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                14 Pagas, Family Status &amp; Beckham Law
              </th>
              <td className="p-3">Not included (12 pagas, single)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">14 pagas (Santander)</td>
            </tr>
            <tr>
              <th
                scope="row"
                className="p-3 font-semibold text-slate-900 dark:text-slate-100"
              >
                Free CSV Payslip Export &amp; Dual Bracket Audit
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (Instant CSV + State/Regional tables)
              </td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">No CSV export</td>
              <td className="p-3">CSV (Expatica) / None (Santander)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 7: Statutory Provenance & Honest Scope Exclusions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Ruleset Details &amp; Scope Exclusions
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> ES-AEAT-2026.2
        </div>
        <div>
          <strong>Primary Sources:</strong>{' '}
          <a
            href="https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7296"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Orden PJC/297/2026 (BOE-A-2026-7296)
          </a>{' '}
          &amp;{' '}
          <a
            href="https://sede.agenciatributaria.gob.es/Sede/irpf.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Agencia Tributaria (AEAT — Ley 35/2006 IRPF)
          </a>
        </div>
        <div>
          <strong>Active Tax Year:</strong> 2026 (1 January – 31 December 2026) ·{' '}
          <strong>Last Verified:</strong> 2026-12-01
        </div>
        <div>
          <strong>Honest Scope Exclusions (Not Modeled in This Version):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>
              <strong>Ley Beckham (Art. 93 LIRPF):</strong> 24% flat expatriate tax up to €600,000
              is not modeled.
            </li>
            <li>
              <strong>12 vs. 14 Pagas Split:</strong> Annual net pay is divided evenly by 12 months
              (June and December <em>pagas extraordinarias</em> are not split out).
            </li>
            <li>
              <strong>Family &amp; Dependents:</strong> Assumes a single taxpayer under age 65
              without dependent children, disability, or maternity deductions.
            </li>
            <li>
              <strong>Foral Regimes &amp; Autónomos:</strong> Excludes Basque Country / Navarra
              foral IRPF scales and self-employed RETA quotas.
            </li>
          </ul>
        </div>
      </div>

      {/* Section 8: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (Spain Income Tax &amp; Payroll 2026)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {SPAIN_SALARY_FAQS.map((faq, index) => (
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
            href="/finance/salary-calculator/italy"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Italy Salary Calculator (IRPEF)
          </Link>
          <Link
            href="/finance/salary-calculator/france"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            France Salary Calculator (IR)
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (EStG)
          </Link>
          <Link
            href="/finance/salary-calculator/netherlands"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Netherlands Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/mexico"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mexico Salary Calculator (ISR)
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

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides an annualized 2026 statutory estimate
        for individual financial planning. Actual monthly <em>nómina</em> withholding and annual{' '}
        <em>Declaración de la Renta</em> results may vary based on family situation, regional
        deductions, benefits in kind, contract type, and occupational risk codes (AT/EP). It does
        not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}