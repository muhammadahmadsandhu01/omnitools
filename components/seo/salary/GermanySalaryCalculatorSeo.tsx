import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const GERMANY_SALARY_FAQS: FaqItem[] = [
  {
    question:
      'Is there an English Netto-to-Brutto (reverse net-to-gross) salary calculator for Germany?',
    answer:
      'Yes. Inside the results suite, open the Reverse Net-to-Gross (Wunschnetto) solver, choose your Steuerklasse (I–VI), federal state, and church tax status, and enter your target monthly or annual net salary. The solver iterates the 2026 § 32a EStG polynomial, Soli Milderungszone, and dual BBG ceilings automatically—for example, a €3,500/month net target in Tax Class I (childless, 2.90% GKV Zusatzbeitrag, no church tax) requires €68,848.57/year (€5,737.38/month) gross.',
  },
  {
    question:
      'What are the 2026 Grundfreibetrag and German social security ceilings (Beitragsbemessungsgrenzen)?',
    answer:
      'For tax year 2026, the basic tax-free allowance (Grundfreibetrag) under § 32a EStG is €12,348 for single filers (€24,696 married jointly). Under the BMAS Sozialversicherungs-Rechengrößenverordnung 2026, the nationwide Pension & Unemployment (RV/AV) ceiling is €101,400/year (€8,450/month), and the Health & Long-Term Care (KV/PV) ceiling is €69,750/year (€5,812.50/month).',
  },
  {
    question:
      'What is changing in Germany’s 2027 social security ceilings (BBG) and tax rules?',
    answer:
      'Effective 1 January 2027 (approved by the Bundesrat on 20 November 2026), the RV/AV contribution ceiling rises from €101,400 to €106,200/year (€8,850/month), the KV/PV ceiling rises from €69,750 to €76,500/year (€6,375/month), and the PKV opt-out threshold (JAEG) rises from €77,400 to €84,150/year. This calculator currently runs on active 2026 law and will update on 1 January 2027.',
  },
  {
    question:
      'Who pays the Solidarity Surcharge (Solidaritätszuschlag) in Germany in 2026?',
    answer:
      'In 2026, only taxpayers whose annual Lohnsteuer exceeds the Freigrenze of €20,350 (single / Tax Classes I, II, IV, V, VI) or €40,700 (married jointly / Tax Class III) pay Solidaritätszuschlag. Above that threshold, an 11.9% phase-in zone (Milderungszone) caps the surcharge smoothly before it reaches the full 5.5% rate.',
  },
  {
    question:
      'How much does an employee cost an employer (Arbeitgeberbrutto) in Germany in 2026?',
    answer:
      'Mandatory employer statutory social contributions add 21.15% on gross salary up to the 2026 KV/PV ceiling (€69,750) outside Saxony: 9.30% RV, 1.30% AV, 8.75% GKV (7.30% base + 1.45% half of the 2.90% average Zusatzbeitrag), and 1.80% PV (1.30% in Saxony). On €60,000 gross, base employer cost is €72,690/year before variable U1/U2/Insolvency levies (~2.4%) and Berufsgenossenschaft accident insurance.',
  },
  {
    question:
      'How much more net pay does Tax Class III give vs. Tax Class I on €60,000 in 2026?',
    answer:
      'At €60,000 gross (NRW, childless age 23+, 2.90% GKV Zusatzbeitrag, no church tax), Tax Class I produces €37,561.00/year (€3,130.08/month) net, while Tax Class III applies the married Splittingtarif for monthly withholding and yields €42,128.00/year (€3,510.67/month)—a monthly cash-flow increase of €380.58 (+€4,567.00/year), which is reconciled on the couple’s joint annual tax return.',
  },
  {
    question:
      'Does income tax differ between Berlin, Munich, and Hamburg across Germany’s 16 states?',
    answer:
      'Federal Lohnsteuer and Solidaritätszuschlag are identical across all 16 Bundesländer. Two state-level rules change your net pay: Church Tax (Kirchensteuer) is 8% of Lohnsteuer in Bavaria (Bayern) and Baden-Württemberg versus 9% in the other 14 states (0% if you are not a registered church member), and Saxony (Sachsen) applies a special Pflegeversicherung split of 2.30% employee base / 1.30% employer instead of 1.80% / 1.80%.',
  },
  {
    question:
      'Why might my actual German payslip or annual tax return differ slightly from a Brutto-Netto calculator?',
    answer:
      'Individual public health insurers (Krankenkassen) charge different Zusatzbeitrag rates (for example, TK charges 2.69% in 2026 vs. the 2.90% BMG average—you can customize this under Health & Care Insurance Options). Annual tax returns (Steuererklärung) also reconcile actual work expenses such as the 2026 Pendlerpauschale (€0.38/km), home-office lump sum, and Kinderfreibetrag vs. Kindergeld.',
  },
  {
    question:
      'What is the 2026 income limit (JAEG) to switch to private health insurance (PKV) in Germany?',
    answer:
      'The 2026 compulsory public health insurance threshold (Jahresarbeitsentgeltgrenze / JAEG) is €77,400/year (€6,450/month), rising to €84,150/year on 1 January 2027. Salaried employees earning above this threshold may opt into Private Health Insurance (PKV); this calculator models statutory public health insurance (GKV) capped at €69,750/year.',
  },
  {
    question:
      'How are Pflegeversicherung (long-term care) rates calculated for childless employees and parents in 2026?',
    answer:
      'The 2026 statutory PV base rate is 3.60% (1.80% employee / 1.80% employer outside Saxony; 2.30% employee / 1.30% employer in Saxony). Childless employees aged 23+ pay a +0.60% employee surcharge (2.40% employee, or 2.90% in Saxony). Parents with 2 to 5+ children under age 25 receive a −0.25% employee discount per additional child (up to −1.00%).',
  },
  {
    question:
      'Can I export my 2026 Germany Brutto-Netto breakdown and employer cost to CSV?',
    answer:
      'Yes. Click Export CSV Payslip inside the Annual Payroll Waterfall Ledger to download germany-payslip-2026.csv locally in your browser with per-period and annual gross pay, Lohnsteuer, Soli, Kirchensteuer, itemized RV/AV/KV/PV contributions, net take-home pay, base employer cost, and Ruleset ID DE-BMF-2026.2.',
  },
];

export default function GermanySalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: GERMANY_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 Germany Net Salary (Brutto-Netto), Reverse Net-to-Gross & Employer Cost',
    description:
      'Step-by-step guide to calculating German take-home pay, BMF § 32a EStG Lohnsteuer, Soli, 16-state Kirchensteuer, itemized RV/AV/KV/PV contributions, and employer cost in EUR.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Salary (Brutto) & Select Pay Frequency',
        text: 'Enter your gross EUR salary and choose Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Choose Steuerklasse (I–VI), Bundesland & Kirchensteuer',
        text: 'Select your German tax class, federal state (all 16 Bundesländer, including Saxony PV split), church tax preference, and optional GKV Zusatzbeitrag or PV child status.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Inspect Itemized Waterfall, § 32a Zone Audit & Employer Cost',
        text: 'Review your Netto take-home pay, itemized RV, AV, KV, and PV social security deductions, § 32a EStG marginal rate, and base Arbeitgeberbrutto employer cost.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Run Reverse Net-to-Gross or Export CSV Payslip',
        text: 'Use the Reverse Net-to-Gross solver for Wunschnetto offer negotiations or export germany-payslip-2026.csv locally.',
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
        Germany Salary Calculator 2026: Brutto-Netto Rechner in English, Net-to-Gross &amp; Employer Cost
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Calculate your exact 2026 German salary after tax (<strong>Netto</strong>) from gross contractual pay (<strong>Brutto</strong>)—or work backward with our inline <strong>net to gross salary calculator Germany</strong> (Wunschnetto solver). Built for English-speaking employees, expats, and international HR teams, this Brutto-Netto calculator applies the official 2026{' '}
        <a
          href="https://www.gesetze-im-internet.de/estg/__32a.html"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          § 32a EStG progressive tax formula
        </a>
        , all six German tax classes (<strong>Steuerklasse I–VI</strong>), 16-state Kirchensteuer, the 2026 Solidaritätszuschlag Milderungszone, and itemized{' '}
        <a
          href="https://www.bundesregierung.de/breg-de/aktuelles/beitragsgemessungsgrenzen-2386514"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          2026 BMAS social security ceilings
        </a>
        .
      </p>

      {/* Section 1: 2026 Statutory Rules + Approved 2027 Preview */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 German Lohnsteuer, Soli (€20,350) &amp; Social Security Ceilings (Plus 1 Jan 2027 BBG)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        German payroll withholding follows the federal{' '}
        <a
          href="https://www.bundesfinanzministerium.de/Content/DE/Downloads/Steuern/Steuerarten/Lohnsteuer/Programmablaufplan/2025-11-12-PAP-2026-anlage-2.pdf?__blob=publicationFile&v=2"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          BMF Programmablaufplan (PAP) 2026
        </a>{' '}
        together with statutory{' '}
        <a
          href="https://www.bundesgesundheitsministerium.de/beitraege"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          BMG health and care contribution rates
        </a>
        :
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Grundfreibetrag &amp; § 32a EStG Zones (2026):</strong> Taxable income (<em>zu versteuerndes Einkommen</em>, after the €1,230 Arbeitnehmer-Pauschbetrag, €36 Sonderausgaben-Pauschbetrag, and 2026 Vorsorgepauschale) is 0% up to <strong>€12,348</strong>, rises smoothly from 14% to 23.97% up to €17,799, climbs smoothly to 42% at <strong>€69,879</strong>, and hits the 45% top rate (Reichensteuer) at <strong>€277,826</strong>.
        </li>
        <li>
          <strong>Solidaritätszuschlag (Soli) 2026:</strong> Exempt up to <strong>€20,350</strong> annual Lohnsteuer (single / Classes I, II, IV, V, VI) or <strong>€40,700</strong> (married jointly / Class III), followed by an <strong>11.9% Milderungszone</strong> phase-in before the full 5.5% rate applies (
          <a
            href="https://www.tk.de/firmenkunden/versicherung/beitraege-faq-und-mehr/beitragssaetze/solidaritaetszuschlag-2075802"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            TK Soli 2026 Guide
          </a>
          ).
        </li>
        <li>
          <strong>2026 Social Security Ceilings (BBG) &amp; Rates:</strong> Pension (RV <strong>9.30%</strong> each) and Unemployment (AV <strong>1.30%</strong> each) cap at <strong>€101,400/year</strong> (€8,450/month). Public Health (GKV <strong>7.30%</strong> + half of the 2026 average <strong>2.90%</strong> Zusatzbeitrag = <strong>8.75%</strong> each) and Long-Term Care (PV <strong>3.60%</strong> base: 1.80% each, or 2.30% employee / 1.30% employer in Saxony, plus +0.60% childless surcharge for age 23+ and −0.25% per child for children 2–5) cap at <strong>€69,750/year</strong> (€5,812.50/month).
        </li>
        <li>
          <strong>Upcoming 1 January 2027 BBG Update (Planning Note):</strong> On 20 November 2026, the Bundesrat approved higher 2027 ceilings (
          <a
            href="https://www.bundesregierung.de/breg-de/aktuelles/beitragsbemessungsgrenzen-2027-2454638"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Bundesregierung 2027 BBG
          </a>
          ): RV/AV rises to <strong>€106,200/yr</strong>, KV/PV rises to <strong>€76,500/yr</strong>, and the PKV opt-out limit (JAEG) rises from €77,400 to <strong>€84,150/yr</strong>. This calculator stays locked to active 2026 law until 1 January 2027.
        </li>
      </ul>

      {/* Section 2: Engine-Verified 2026 Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Germany Salary After Tax Examples (Steuerklasse I, Childless 23+, Non-Saxony)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every figure below is computed directly by our 2026 BMF PAP engine assuming Steuerklasse I, no church tax, childless employee aged 23+ (2.40% PV), and the 2026 official 2.90% average GKV Zusatzbeitrag (8.75% employee share):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Gross (Brutto) / Yr</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Lohnsteuer + Soli</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Social Security (SV)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Net Take-Home (Netto)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Base Employer Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€35,000</td>
              <td className="p-3">€3,300.00 (9.43%)</td>
              <td className="p-3">€7,612.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €24,087.50 (€2,007.29/mo)
              </td>
              <td className="p-3">€42,402.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€45,000</td>
              <td className="p-3">€5,570.00 (12.38%)</td>
              <td className="p-3">€9,787.50</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €29,642.50 (€2,470.21/mo)
              </td>
              <td className="p-3">€54,517.50</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€60,000</td>
              <td className="p-3">€9,389.00 (15.65%)</td>
              <td className="p-3">€13,050.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €37,561.00 (€3,130.08/mo)
              </td>
              <td className="p-3">€72,690.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€80,000</td>
              <td className="p-3">€15,694.00 (19.62%)</td>
              <td className="p-3">€16,257.12 (KV/PV capped)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €48,048.88 (€4,004.07/mo)
              </td>
              <td className="p-3">€95,838.62</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€100,000</td>
              <td className="p-3">€23,592.86 (incl. €344.86 Soli)</td>
              <td className="p-3">€18,377.12</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €58,030.02 (€4,835.84/mo)
              </td>
              <td className="p-3">€117,958.62</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€120,000</td>
              <td className="p-3">€32,930.92 (incl. €1,337.92 Soli)</td>
              <td className="p-3">€18,525.52 (All caps reached)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                €68,543.56 (€5,711.96/mo)
              </td>
              <td className="p-3">€138,107.02</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 3: Reverse Net-to-Gross & Tax Class I vs III */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross (Wunschnetto) Benchmarks &amp; German Tax Class 1 vs. 3 Impact
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a German job offer with a target monthly net salary? Use our inline <strong>Germany net to gross salary calculator</strong> to solve required Brutto instantly. Below are verified 2026 Class I reverse targets (NRW, childless 23+, 2.90% Zusatzbeitrag, no church tax):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Annual Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Annual Gross (Brutto)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Monthly Gross</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Base Employer Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€2,500 / mo</td>
              <td className="p-3">€30,000</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">€45,657.51</td>
              <td className="p-3">€3,804.79</td>
              <td className="p-3">€55,314.08</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€3,000 / mo</td>
              <td className="p-3">€36,000</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">€56,966.13</td>
              <td className="p-3">€4,747.18</td>
              <td className="p-3">€69,014.47</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€3,500 / mo</td>
              <td className="p-3">€42,000</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">€68,848.57</td>
              <td className="p-3">€5,737.38</td>
              <td className="p-3">€83,410.04</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€4,000 / mo</td>
              <td className="p-3">€48,000</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">€79,907.29</td>
              <td className="p-3">€6,658.94</td>
              <td className="p-3">€95,736.08</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">€5,000 / mo</td>
              <td className="p-3">€60,000</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">€103,879.68</td>
              <td className="p-3">€8,656.64</td>
              <td className="p-3">€121,986.71</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>German Tax Class 1 vs. Tax Class 3 Comparison (€60,000 Gross, 2026):</strong> Switching from <strong>Steuerklasse I</strong> (€9,389 Lohnsteuer → <strong>€3,130.08/mo</strong> net) to <strong>Steuerklasse III</strong> (€4,822 Lohnsteuer → <strong>€3,510.67/mo</strong> net) increases monthly take-home pay by <strong>+€380.58/month (+€4,567.00/year)</strong>. Conversely, a spouse in <strong>Steuerklasse V</strong> on €60,000 sees higher monthly withholding (€15,364 Lohnsteuer → €2,632.17/mo net), and both spouses reconcile total household tax on their joint annual return. Adding <strong>Kirchensteuer</strong> on €60,000 (Class I) costs €751.12/yr (8% in Bavaria/Baden-Württemberg) or €845.01/yr (9% in NRW, Berlin, Hamburg, and the other 12 states).
      </p>

      {/* Section 4: Employer Cost & bAV / PKV Scope */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Germany Employer Cost Calculator 2026 (Arbeitgeberbrutto &amp; Lohnnebenkosten)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Hiring in Germany requires budgeting mandatory employer social contributions (<em>Arbeitgeberanteile</em>) on top of gross salary: <strong>9.30%</strong> Rentenversicherung and <strong>1.30%</strong> Arbeitslosenversicherung up to €101,400/yr, plus <strong>8.75%</strong> GKV (at the 2.90% average Zusatzbeitrag) and <strong>1.80%</strong> PV (<strong>1.30%</strong> in Saxony) up to €69,750/yr. Together, statutory employer contributions add <strong>21.15%</strong> up to €69,750 (dropping as a share of gross above the ceilings—for example, +€17,958.62 or 17.96% on €100,000).
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>Important HR Budgeting Disclosure:</strong> Our employer cost ledger reports base statutory social insurance (RV, AV, KV, PV). German employers also pay variable statutory Umlagen—<strong>U1</strong> (sick pay, for companies with ≤30 staff), <strong>U2</strong> (maternity), and <strong>Insolvenzgeldumlage</strong> (collectively ~2.4% depending on Krankenkasse)—plus industry-rated <strong>Berufsgenossenschaft</strong> accident insurance. For employees earning above the 2026 <strong>€77,400 JAEG</strong> limit (
        <a
          href="https://www.tk.de/firmenkunden/versicherung/beitraege-faq-und-mehr/zahlen-und-grenzwerte/hoehe-der-jahresarbeitsentgeltgrenze-2033028"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 underline"
        >
          TK 2026 JAEG
        </a>
        ) who opt for private health insurance (PKV), the employer pays a tax-free subsidy up to 50% of the statutory GKV/PV maximum.
      </p>

      {/* Section 5: Competitor Comparison Matrix */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Germany Salary Calculator Comparison: KivaroTools vs. Brutto-Netto-Rechner.info, Arbeitnow &amp; All About Berlin
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An objective comparison of how KivaroTools stacks up against leading German Brutto-Netto tools on reverse solving, employer cost, English UX, and advanced scope:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Feature / Capability
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (Free)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Brutto-Netto-Rechner.info
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Arbeitnow Germany
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                All About Berlin
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                2026 § 32a EStG, Soli &amp; Tax Classes I–VI
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Full 2026 BMF PAP + 11.9% Soli zone + 16 states
              </td>
              <td className="p-3">Yes (includes 2027 mode)</td>
              <td className="p-3">Yes (includes 2027 mode)</td>
              <td className="p-3">Yes (2026)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Inline Reverse Net-to-Gross (Wunschnetto)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (inline 60-iteration solver)
              </td>
              <td className="p-3">Separate German page</td>
              <td className="p-3">No (gross-to-net only)</td>
              <td className="p-3">No (gross-to-net only)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Employer Cost (Arbeitgeberbrutto) &amp; bAV
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Unified Employer Cost + pre-tax bAV drawer
              </td>
              <td className="p-3">Separate employer page; no bAV</td>
              <td className="p-3">No employer cost or bAV</td>
              <td className="p-3">Employer share only; no bAV</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Itemized RV / AV / KV / PV + Custom Zusatzbeitrag
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (incl. Saxony PV split &amp; child tiers)
              </td>
              <td className="p-3">Yes (also includes PKV &amp; company car)</td>
              <td className="p-3">Yes (includes PKV &amp; freelancer)</td>
              <td className="p-3">Yes (includes PKV)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                6 Pay Frequencies &amp; 1-Click CSV Export
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                6 periods + CSV payslip download
              </td>
              <td className="p-3">Annual/Monthly; no CSV</td>
              <td className="p-3">Annual/Monthly; no CSV</td>
              <td className="p-3">Annual/Monthly; no CSV</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                English Expat UX &amp; Account Gate
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Clean English UI, zero account gate
              </td>
              <td className="p-3">German-first, heavy ad banners</td>
              <td className="p-3">English UI with job-board feed</td>
              <td className="p-3">Clean English expat guide</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 6: Statutory Provenance, Scope Limitations & Tax Year Update Notice */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance, Scope Limitations &amp; 1 January Tax Year Updates
      </h2>
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> DE-BMF-2026.2
        </div>
        <div>
          <strong>Source Authorities:</strong>{' '}
          <a
            href="https://www.gesetze-im-internet.de/estg/__32a.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            § 32a EStG (BMF)
          </a>
          ,{' '}
          <a
            href="https://www.bundesregierung.de/breg-de/aktuelles/beitragsgemessungsgrenzen-2386514"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Bundesregierung / BMAS 2026 BBG
          </a>
          , and{' '}
          <a
            href="https://www.bundesgesundheitsministerium.de/beitraege"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 underline"
          >
            BMG 2026 GKV/PV Rates
          </a>
        </div>
        <div>
          <strong>Active Tax Year:</strong> 2026 (1 January 2026 – 31 December 2026) ·{' '}
          <strong>Last Verified:</strong> 2026-11-30
        </div>
        <div>
          <strong>Documented Scope Limitations (Not Modeled):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>Private Health Insurance (PKV) individual tariff schedules (opt-out available above €77,400 JAEG in 2026)</li>
            <li>Kinderfreibetrag annual tax-return reconciliation vs. monthly Kindergeld</li>
            <li>Employer U1/U2/Insolvency Umlagen (~2.4% variable) and Berufsgenossenschaft accident insurance</li>
            <li>Minijob (€603/mo) / Midijob transition band, Freelancer (Freiberufler / Gewerbesteuer), and company car (1% Dienstwagen)</li>
          </ul>
        </div>
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <strong>Tax Year Update Notice:</strong> Germany&apos;s tax brackets and BBG ceilings update every <strong>1 January</strong>. If a new year has started and you spot outdated parameters, please{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
              'Germany Salary Calculator — Tax Year Update Request'
            )}`}
            className="font-semibold text-blue-600 dark:text-blue-400 underline"
          >
            email us ({CONTACT_EMAIL})
          </a>{' '}
          or reach out via{' '}
          <Link href="/contact" className="font-semibold text-blue-600 dark:text-blue-400 underline">
            Contact
          </Link>
          .
        </div>
      </div>

      {/* Section 7: Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Germany Brutto-Netto, Lohnsteuer &amp; Employer Cost Frequently Asked Questions
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {GERMANY_SALARY_FAQS.map((faq, index) => (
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

      {/* Section 8: Related Calculators & Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Financial Tools &amp; European Salary Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-semibold"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/salary-calculator/switzerland"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Switzerland Salary Calculator (CHF)
          </Link>
          <Link
            href="/finance/salary-calculator/netherlands"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Netherlands Salary Calculator (Box 1)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            United Kingdom Salary Calculator (GBP)
          </Link>
          <Link
            href="/finance/salary-calculator/south-africa"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            South Africa Salary Calculator (ZAR)
          </Link>
          <Link
            href="/finance/invoice-generator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            EU Contractor Invoice Generator
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mortgage &amp; Loan Calculator
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Report a Tax Rate Update
          </Link>
        </div>
      </div>

      {/* YMYL Legal / Tax Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-900 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides educational 2026 Brutto-Netto and employer payroll estimates based on published BMF, BMAS, and BMG rules. Actual German payroll withholding and annual income tax assessments depend on your exact Krankenkasse Zusatzbeitrag, personal deductions, benefits in kind, and ELStAM tax card attributes. It does not constitute formal tax, legal, or accounting advice—consult a certified <em>Steuerberater</em> or payroll specialist for binding calculations.
      </div>
    </article>
  );
}