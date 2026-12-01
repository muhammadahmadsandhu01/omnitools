import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const NETHERLANDS_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the Dutch Box 1 income tax brackets for 2026?',
    answer:
      'For salaried employees below AOW state pension age under Belastingplan 2026, Box 1 combines income tax and mandatory national insurance (Volksverzekeringen: AOW, Anw, and Wlz) into three brackets: 35.75% on taxable income up to €38,883; 37.56% on income from €38,883 to €78,426; and 49.50% on taxable income above €78,426.',
  },
  {
    question: 'What are the 2026 General (AHK) and Labour (Arbeidskorting) Tax Credits in the Netherlands?',
    answer:
      'In 2026, the Algemene Heffingskorting (AHK) provides up to €3,115 for taxable incomes up to €29,736, phasing out at 6.398% until reaching €0 at €78,427. The Arbeidskorting (Labour Tax Credit) peaks at €5,685 at €45,592 and phases out at 6.510% until reaching €0 at €132,921. Both credits are itemized as positive reductions in our Waterfall Ledger.',
  },
  {
    question: 'How does the 30% ruling increase net salary — and what are the 2026 minimum salary and cap?',
    answer:
      'The 30% ruling (30%-regeling) allows employers to pay up to 30% of a qualifying expat’s gross salary tax-free for extraterritorial expenses. For 2026, your remaining taxable salary must meet the statutory minimum of €48,013 (or €36,497 if under age 30 with a qualifying Master’s degree), and the tax-free allowance is capped at 30% of the €262,000 WNT Balkenende norm (€78,600 maximum tax-free per year).',
  },
  {
    question: 'Does the Dutch 30% ruling change in 2027?',
    answer:
      'Yes. Under Dutch tax legislation (Bill 37 022), the expat tax-free percentage is scheduled to step down from 30% to 27% starting 1 January 2027 for post-2024 grants (with transitional rules for earlier grants). This calculator models the active 2026 tax year (30%) and will be updated when the 2027 Belastingdienst rates take effect.',
  },
  {
    question: 'What are Dutch employer payroll costs (Werkgeverslasten) and the 2026 Maximum Premieloon?',
    answer:
      'In addition to gross salary, Dutch employers pay statutory Werknemersverzekeringen and healthcare contributions capped at the 2026 Maximum Premieloon (SV-loon ceiling) of €79,409. Our 2026 benchmark models 16.97% (Zvw 6.10% + AWf low permanent contract 2.74% + Aof high 7.63% + Wko 0.50%, max €13,475.71/year), excluding the employer-specific differentiated Whk rate.',
  },
  {
    question: 'Why does Social Contributions show €0.00 for Dutch employees?',
    answer:
      'Unlike countries that deduct employee social security separately, Dutch employee national insurance contributions (Volksverzekeringen: AOW 17.90%, Anw 0.10%, and Wlz 9.65% = 27.65%) are legally integrated inside the first Box 1 tax bracket (35.75% up to €38,883). Employee insurance schemes (WW, WIA/Aof, Zvw) are paid by the employer.',
  },
  {
    question: 'How much tax does an employee pension (Pensioenpremie) deduction save in the Netherlands?',
    answer:
      'Occupational employee pension contributions (Pensioenpremie) are deducted pre-tax before Box 1 wage tax and SV-loon. For example, a €5,000 annual Pensioenpremie on a €75,000 salary reduces 2026 Box 1 tax by €2,523.40 (a 50.47% effective marginal saving because it avoids 37.56% Box 1 tax plus 6.398% AHK and 6.510% Arbeidskorting phase-outs). Private Lijfrente annuities are claimed separately on your annual Belastingdienst return and do not reduce employer SV-loon.',
  },
  {
    question: 'Can I reverse-calculate gross salary from a target monthly net pay (e.g., €3,500 or €4,000 net) in the Netherlands?',
    answer:
      'Yes. Switch to Net → Gross (Reverse) mode at the top of the calculator and enter your target monthly or annual take-home pay. Under 2026 Belastingdienst rules (standard, no 30% ruling), €3,500/month net requires €55,773.38/year (€4,647.78/month) gross, and €4,000/month net requires €67,886.76/year (€5,657.23/month) gross — or €57,856.87/year (€4,821.41/month) gross with the 30% ruling.',
  },
  {
    question: 'Does this calculator separate the 8% Vakantiegeld (holiday allowance) May payout?',
    answer:
      'No. This calculator assumes your entered annual gross salary already includes your statutory 8% holiday allowance (Vakantiegeld) and spreads net pay evenly across your chosen pay period. It does not separate a standalone May lump-sum payout or apply special-rate (bijzonder tarief) withholding.',
  },
  {
    question: 'Are Box 2, Box 3, mortgage deductions (Hypotheekrenteaftrek), Zorgtoeslag/Huurtoeslag, AOW age, or ZZP taxes included?',
    answer:
      'No. This tool models salaried employment (loondienst) under AOW pension age in Box 1 only. It excludes Box 2 (substantial interest), Box 3 (savings and investments), AOW 66+ reduced rates, mortgage interest relief (Hypotheekrenteaftrek), Dutch benefits (Zorgtoeslag/Huurtoeslag), and ZZP / self-employed deductions.',
  },
];

export default function NetherlandsSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: NETHERLANDS_SALARY_FAQS.map((faq) => ({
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
      {/* FAQPage Structured Data (Matches Visible FAQs Verbatim) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Netherlands Salary Calculator 2026 (Box 1, 30% Ruling &amp; Employer Cost)
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Use this free <strong>Netherlands salary calculator 2026 gross-to-net</strong> tool to convert your salary in Euros (€) — built as a complete <strong>Dutch gross-to-net salary calculator</strong> or run a reverse net-to-gross calculation under official{' '}
        <a
          href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/boxen_en_tarieven/box_1/box_1"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Belastingdienst 2026 Box 1
        </a>{' '}
        brackets. Built as an all-in-one <strong>Netherlands take home pay calculator</strong> for local employees, expats evaluating Dutch job offers, and HR teams budgeting total payroll cost, it combines 2026 Box 1 slabs, itemized AHK and Arbeidskorting tax credits, the 30% ruling with statutory floor and cap guardrails, pre-tax occupational pension (<em>Pensioenpremie</em>), employer <em>Werkgeverslasten</em>, 6 pay frequencies (hourly to annual), and instant CSV payslip export.
      </p>

      {/* H2 1: Box 1 Brackets & Tax Credits */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Dutch Box 1 Tax Brackets (35.75%, 37.56%, 49.50%) &amp; Tax Credits (AHK €3,115 / Arbeidskorting €5,685)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        As a <strong>Dutch tax calculator 2026</strong> for salaried employees below AOW state pension age, our engine applies the official three-tier{' '}
        <a
          href="https://www.rijksoverheid.nl/themas/werk/inkomstenbelasting/soorten-inkomstenbelasting"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Rijksoverheid Box 1
        </a>{' '}
        schedule where employee national insurance (<em>Volksverzekeringen</em>: AOW, Anw, and Wlz totaling 27.65%) is integrated directly into Bracket 1:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-4">
        <li>
          <strong>Bracket 1 (€0 – €38,883):</strong> 35.75% combined wage tax and national insurance.
        </li>
        <li>
          <strong>Bracket 2 (€38,883 – €78,426):</strong> 37.56% income tax on earnings inside this band.
        </li>
        <li>
          <strong>Bracket 3 (Above €78,426):</strong> 49.50% top marginal Box 1 rate.
        </li>
      </ul>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
        After calculating gross Box 1 tax, this <strong>Dutch Box 1 tax calculator 2026 Arbeidskorting</strong> engine subtracts both statutory tax credits directly from your tax bill and itemizes them in the Waterfall Ledger:{' '}
        <a
          href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/algemene_heffingskorting/tabel-algemene-heffingskorting-2026"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Algemene Heffingskorting (AHK)
        </a>{' '}
        of up to <strong>€3,115</strong> (phasing out at 6.398% above €29,736 to €0 at €78,427) and{' '}
        <a
          href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/arbeidskorting/tabel-arbeidskorting-2026"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Arbeidskorting
        </a>{' '}
        peaking at <strong>€5,685</strong> at €45,592 (phasing out at 6.510% until €0 at €132,921).
      </p>

      {/* H2 2: 30% Ruling */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Dutch 30% Ruling (30%-regeling) Calculator, €48,013 Floor &amp; €262,000 WNT Cap
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        If you are relocating from abroad and need a <strong>Netherlands salary calculator 30 ruling</strong> or <strong>Netherlands 30 percent ruling calculator 2026</strong>, toggle the <em>30% Expat Ruling</em> checkbox above. Our <strong>Netherlands 30 percent ruling salary calculator 2026</strong> enforces both statutory guardrails automatically under official{' '}
        <a
          href="https://www.belastingdienst.nl/wps/wcm/connect/en/individuals/content/coming-to-work-in-the-netherlands-30-percent-facility"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Belastingdienst 30% facility
        </a>{' '}
        and{' '}
        <a
          href="https://business.gov.nl/staff/employing-staff/the-expat-scheme-30-percent-ruling-in-the-netherlands/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Business.gov.nl
        </a>{' '}
        rules for 2026:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>2026 Taxable Salary Floors:</strong> After the tax-free allowance, your taxable salary must remain at least <strong>€48,013</strong> (standard tier, requiring €68,590+ gross for the full 30%) or <strong>€36,497</strong> (under-30 with a qualifying Master&apos;s degree, requiring €52,139+ gross for the full 30%). Between the floor and the full threshold, our calculator applies the exact legal partial allowance.
        </li>
        <li>
          <strong>€262,000 WNT Balkenende Cap:</strong> The 30% tax-free reimbursement is capped at €262,000 gross salary in 2026 (maximum <strong>€78,600/year</strong> tax-free). Earnings above €262,000 are taxed at normal 49.50% Box 1 rates.
        </li>
        <li>
          <strong>1 January 2027 Transition Note:</strong> Under Dutch legislation (Bill 37 022), the expat allowance steps down from 30% to <strong>27%</strong> starting 1 January 2027 for post-2024 grants. This <strong>Netherlands take home pay calculator 2026 expats</strong> tool models active 2026 rules.
        </li>
      </ul>

      {/* H2 3: Reverse Net-to-Gross Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Solver: Back-Calculate Dutch Gross Salary from Target Net
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Negotiating a Dutch employment contract from a desired monthly budget? Switch to <strong>Net → Gross (Reverse)</strong> mode to use our built-in <strong>Netherlands net to gross salary calculator</strong> — a dedicated <strong>net to gross salary calculator Netherlands 2026</strong> engine that also supports <strong>reverse salary calculator Netherlands 30 ruling</strong> scenarios and pre-tax pension deductions. For example, if you want to check the exact <strong>gross salary needed for 4000 net Netherlands</strong> (or €3,500/month), the table below shows the 2026 figures: Our 60-iteration <strong>target take home pay calculator Netherlands</strong> solver converges to within €0.01 under 2026 Belastingdienst rules:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Monthly Net (EUR)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Tax Regime</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Monthly Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Annual Gross (2026)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€3,500 / mo (€42,000/yr)</td>
              <td className="p-3">Standard (No 30% Ruling)</td>
              <td className="p-3">€4,647.78 / mo</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">€55,773.38 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€4,000 / mo (€48,000/yr)</td>
              <td className="p-3">Standard (No 30% Ruling)</td>
              <td className="p-3">€5,657.23 / mo</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">€67,886.76 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€4,000 / mo (€48,000/yr)</td>
              <td className="p-3">30% Ruling (Standard Floor)</td>
              <td className="p-3">€4,821.41 / mo</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€57,856.87 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€5,000 / mo (€60,000/yr)</td>
              <td className="p-3">Standard (No 30% Ruling)</td>
              <td className="p-3">€7,819.79 / mo</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">€93,837.50 / yr</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 4: Pre-Tax Employee Pension (Pensioenpremie) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Pre-Tax Employee Pension (Pensioenpremie) &amp; Credit Phaseout Impact
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
        Many Dutch payslips differ from simple online estimates because they omit occupational pension contributions. Our <strong>Netherlands salary calculator with pension deduction</strong> (a dedicated <strong>Dutch salary calculator Pensioenpremie 2026</strong> and <strong>Dutch salary calculator pension deduction</strong> input) deducts your employer-scheme employee pension directly from gross salary before Box 1 tax and SV-loon. Because lowering taxable Box 1 income between €45,592 and €78,426 simultaneously avoids 37.56% Box 1 tax, 6.398% AHK clawback, and 6.510% Arbeidskorting clawback, a <strong>€5,000 annual Pensioenpremie</strong> on a €75,000 gross salary cuts 2026 Box 1 tax by <strong>€2,523.40</strong> (a 50.47% effective marginal tax reduction). Note: private <em>Lijfrente</em> annuity contributions are claimed separately on your annual Belastingdienst return and do not reduce employer SV-loon.
      </p>

      {/* H2 5: Employer Payroll Cost */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Dutch Employer Payroll Cost (Werkgeverslasten &amp; €79,409 Maximum Premieloon)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
        For founders, finance leads, and HR teams needing a <strong>Netherlands employer cost calculator 2026</strong> or <strong>Dutch employer social security cost calculator 2026</strong>, every calculation automatically computes mandatory employer-side <em>Werkgeverslasten</em> below your employee take-home pay. Based on official{' '}
        <a
          href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontenten/belastingdienst/business/payroll_taxes/you_are_not_established_in_the_netherlands_are_you_required_to_withhold_payroll_taxes/when_you_are_going_to_withhold_payroll_taxes/calculating_payroll_taxes/rates/rates-2026/table-9-employed-persons-insurance-scheme-contributrions-2026"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          Belastingdienst Table 9 (2026)
        </a>{' '}
        and Table 12 rates for permanent contracts (standard/large employer benchmark, excluding employer-specific Whk), our <strong>Netherlands employer payroll cost calculator</strong> applies <strong>16.97%</strong> (Werkgeversheffing Zvw 6.10% + AWf low 2.74% + Aof high 7.63% + Wko 0.50%) capped at the 2026 <strong>€79,409 Maximum Premieloon</strong> (maximum €13,475.71/year). You can also switch between 6 input frequencies — making it a fast <strong>Netherlands hourly to annual net salary calculator</strong> — and download a formula-safe <code>netherlands-payslip-2026.csv</code> via the built-in <strong>Netherlands salary calculator CSV export</strong> and <strong>Netherlands salary calculator CSV payslip export</strong> buttons.
      </p>

      {/* H2 6: Representative 2026 Examples & Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Representative 2026 Netherlands Salary Examples &amp; Competitor Comparison
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every row below is computed directly by our synced 2026 Belastingdienst engine (under AOW age, €0 pension deduction), including the popular <strong>60000 gross to net Netherlands 2026</strong> Kennismigrant benchmark:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Gross (EUR)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Box 1 Tax (Net)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Pay (Standard)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Pay (30% Ruling · Std Floor)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer Social (16.97%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€45,000</td>
              <td className="p-3">€8,386.29</td>
              <td className="p-3">€36,613.71 (€3,051/mo)</td>
              <td className="p-3 text-slate-500">Below €48,013 floor (U30 Master&apos;s: €40,142)</td>
              <td className="p-3">+€7,636.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€60,000</td>
              <td className="p-3">€15,906.47</td>
              <td className="p-3">€44,093.53 (€3,674/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€50,143.13 (€4,179/mo · Partial)</td>
              <td className="p-3">+€10,182.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€65,000</td>
              <td className="p-3">€18,429.87</td>
              <td className="p-3">€46,570.13 (€3,881/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€55,143.13 (€4,595/mo · Partial)</td>
              <td className="p-3">+€11,030.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€75,000</td>
              <td className="p-3">€23,476.67</td>
              <td className="p-3">€51,523.33 (€4,294/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€62,878.63 (€5,240/mo · Full 30%)</td>
              <td className="p-3">+€12,727.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€90,000</td>
              <td className="p-3">€31,688.11</td>
              <td className="p-3">€58,311.89 (€4,859/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€72,579.49 (€6,048/mo · Full 30%)</td>
              <td className="p-3">+€13,475.71 (Capped)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€100,000</td>
              <td className="p-3">€37,289.11</td>
              <td className="p-3">€62,710.89 (€5,226/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€79,046.73 (€6,587/mo · Full 30%)</td>
              <td className="p-3">+€13,475.71 (Capped)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€130,000</td>
              <td className="p-3">€54,092.11</td>
              <td className="p-3">€75,907.89 (€6,326/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€97,751.79 (€8,146/mo · Full 30%)</td>
              <td className="p-3">+€13,475.71 (Capped)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€300,000</td>
              <td className="p-3">€138,432.15</td>
              <td className="p-3">€161,567.85 (€13,464/mo)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">€200,474.85 (€16,706/mo · €262k WNT Cap)</td>
              <td className="p-3">+€13,475.71 (Capped)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Competitor Comparison Matrix (Verified Facts Only) */}
      <h3 id="competitor-comparison" className="text-lg sm:text-xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        How KivaroTools Compares Against Leading Netherlands Salary Calculators (2026)
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An objective capability comparison across English-language Dutch gross-to-net and expat tax tools (audited December 2026):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Feature (2026)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://thetax.nl" target="_blank" rel="noopener noreferrer" className="underline">TheTax.nl</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://dutchtaxcalculator.nl" target="_blank" rel="noopener noreferrer" className="underline">DutchTaxCalculator.nl</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://www.expatica.com/nl/salary-tax-calculator" target="_blank" rel="noopener noreferrer" className="underline">Expatica NL</a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                <a href="https://brutonaarnettoberekenen.nl/en" target="_blank" rel="noopener noreferrer" className="underline">BrutoNaarNetto EN</a>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 Box 1, AHK (€3,115) &amp; Arbeidskorting (€5,685)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Itemized ledger)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">30% Ruling (€48,013 / €36,497 Floor &amp; €262k Cap)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (2 tiers + cap)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No form toggle</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Pre-Tax Employee Pension (Pensioenpremie)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Built-in drawer)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Inline mode)</td>
              <td className="p-3">No</td>
              <td className="p-3">Yes</td>
              <td className="p-3">No</td>
              <td className="p-3">Separate page</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Employer Cost (Werkgeverslasten &amp; €79,409 Cap)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (16.97% itemized)</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">Zvw only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">CSV Payslip Export</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (Free CSV)</td>
              <td className="p-3">No</td>
              <td className="p-3">PDF only</td>
              <td className="p-3">Yes (CSV &amp; Copy)</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">8% Vakantiegeld Split / AOW 66+ Toggle</th>
              <td className="p-3">Not included</td>
              <td className="p-3">Yes (Both)</td>
              <td className="p-3">8% holiday split</td>
              <td className="p-3">No</td>
              <td className="p-3">8% holiday split</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 my-6 space-y-2">
        <div><strong>Ruleset Identifier:</strong> NL-BELASTING-2026.2</div>
        <div><strong>Source Authority:</strong> Belastingdienst (Tax and Customs Administration) &amp; Rijksoverheid</div>
        <div><strong>Tax Year / Fiscal Basis:</strong> 2026 (1 January – 31 December 2026)</div>
        <div><strong>Last Verified:</strong> 2026-12-01</div>
        <div>
          <strong>Documented Statutory Scope &amp; Exclusions:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>Salaried employment (loondienst) under AOW pension age in Box 1 only; excludes Box 2, Box 3, AOW 66+ rates, and ZZP / self-employed tax deductions.</li>
            <li>Assumes statutory 8% holiday allowance (Vakantiegeld) is included inside entered annual gross salary rather than split into a separate May payout.</li>
            <li>Includes pre-tax occupational employee pension (Pensioenpremie); excludes private Lijfrente annuities, Hypotheekrenteaftrek (mortgage deduction), Zorgtoeslag, Huurtoeslag, and employer-specific Whk rates.</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <h3 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (Netherlands Income Tax &amp; Payroll 2026)
      </h3>
      <div className="space-y-3 mb-6 not-prose">
        {NETHERLANDS_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h4>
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
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator (EStG)
          </Link>
          <Link
            href="/finance/salary-calculator/ireland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Ireland Salary Calculator (PAYE)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC)
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculation is for individual financial planning and gross-to-net estimation.
        Actual Dutch payroll withholding may vary based on holiday allowance payout timing, employer-specific Whk rates,
        flexible contract AWf rates, benefits in kind, and personal Belastingdienst filing circumstances. It does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}