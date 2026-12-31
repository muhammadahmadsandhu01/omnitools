import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const SWITZERLAND_SALARY_FAQS: FaqItem[] = [
  {
    question: 'Why do different Swiss net salary calculators give different numbers?',
    answer:
      'Differences come from municipal tax multipliers (Steuerfuss / centimes additionnels), employer-specific 2nd Pillar BVG pension rates by age (7%–18% total), non-occupational accident insurance (NBU) rates, and whether monthly Quellensteuer (B/L-permit withholding tax) or annual ordinary assessment (C-permit / Swiss citizens) is modeled.',
  },
  {
    question: 'Is Swiss health insurance (KVG / LAMal) deducted from my paycheck?',
    answer:
      'No. Mandatory basic health insurance (LAMal / KVG) is billed privately by your chosen insurer out of your net take-home pay—typically CHF 350 to CHF 586 per month per adult depending on canton and franchise—and is never deducted by your employer.',
  },
  {
    question: 'What deductions appear on a Swiss payslip, and what are the 2026 AHV/IV/EO and ALV rates?',
    answer:
      'Standard 2026 employee social security deductions are 5.30% for AHV/IV/EO (1st Pillar pension, disability, and income loss insurance, uncapped), 1.10% for ALV unemployment insurance on annual salary up to CHF 148,200, 2nd Pillar BVG occupational pension on coordinated salary, and non-occupational accident insurance (NBU, modeled at a 1.00% benchmark up to CHF 148,200).',
  },
  {
    question: 'How is the 2026 BVG coordinated salary calculated, and what changes on 1 January 2027?',
    answer:
      'In 2026, employees earning at least the CHF 22,680 entry threshold have their coordinated salary calculated as gross annual salary minus the CHF 26,460 coordination deduction, capped at CHF 90,720 gross (giving a coordinated insured salary between CHF 3,780 and CHF 64,260). On 1 January 2027, these statutory thresholds rise to CHF 23,040 entry, CHF 26,880 coordination deduction, and CHF 92,160 upper limit.',
  },
  {
    question: 'What net salary do I take home in Zurich on CHF 120,000 in 2026?',
    answer:
      'Exact net pay depends on your municipality, marital status, and employer pension plan. Using 2026 ESTV Direct Federal Tax (Art. 36 para. 1 DBG), BSV social security rates, and the Zurich 13.5% cantonal/municipal benchmark for a single filer, CHF 120,000 gross yields CHF 91,868.33/year (CHF 7,655.69/month, or 76.6% take-home) before private LAMal health insurance.',
  },
  {
    question: 'How much tax do you save in Zug vs. Zurich and Geneva on the same gross salary?',
    answer:
      'Social security and Direct Federal Tax are identical across Switzerland, but cantonal and municipal taxes vary sharply. On CHF 120,000 gross in 2026 (single filer benchmark), net pay is CHF 98,755.56/year in Zug (82.3%) versus CHF 91,868.33 in Zurich (76.6%) and CHF 86,456.94 in Geneva (72.1%)—a CHF 6,887.23/year advantage in Zug over Zurich and CHF 12,298.62/year over Geneva.',
  },
  {
    question: 'What is the approximate total employer payroll cost (CTC) in Switzerland?',
    answer:
      'Swiss employers pay 5.30% AHV/IV/EO (uncapped), 1.10% ALV (up to CHF 148,200), at least 50% of 2nd Pillar BVG, occupational accident insurance (BU), and cantonal family allowances (FAK, ranging roughly 0.8%–3.8% by canton), plus optional KTG sick-leave insurance and AHV admin fees. On CHF 120,000 gross, KivaroTools estimates +CHF 14,011.05 in employer contributions (CHF 134,011.05 total CTC).',
  },
  {
    question: 'Are income taxes deducted monthly from my Swiss paycheck?',
    answer:
      'Foreign residents on B, L, or G permits have withholding tax (Quellensteuer / Impôt à la source) deducted monthly from their paycheck. Swiss citizens and C-permit holders receive their salary net of social security and pay federal, cantonal, and municipal income taxes via annual tax assessments.',
  },
  {
    question: 'How much can I deduct for Pillar 3a (Säule 3a) in 2026, and does it reduce AHV/ALV?',
    answer:
      'In 2026, employed individuals with a 2nd Pillar BVG pension fund can deduct up to CHF 7,258 per year (self-employed without BVG: 20% of net income up to CHF 36,288). Pillar 3a reduces taxable income for federal, cantonal, and municipal income tax only—it never reduces mandatory AHV/IV/EO, ALV, BVG, or UVG social security contributions.',
  },
  {
    question: 'How do I calculate the gross CHF salary needed for a target monthly net pay?',
    answer:
      'Open the Reverse Net-to-Gross Target Salary Solver below the results ledger. It runs 60-iteration bisection across 2026 federal brackets, cantonal benchmarks, and the CHF 148,200 ALV/UVG ceiling. In Zurich (single filer, 2026), CHF 7,000/month net requires CHF 9,113.78/month gross (CHF 109,365.31/year), and CHF 7,500/month net requires CHF 9,789.57/month gross (CHF 117,474.80/year).',
  },
  {
    question: 'Does this calculator model B-permit Quellensteuer or 13th-month salary, and can I export CSV?',
    answer:
      'No—it models ordinary single-filer assessment (Direct Federal Tax + 7 cantonal benchmarks) across 6 standard pay frequencies without B-permit Quellensteuer tariff codes or a 12-vs-13 installment split; verify exact municipal Steuerfuss or withholding tariffs on the official ESTV Tax Calculator. Yes—click Export CSV Payslip to download an itemized per-period and annualized breakdown.',
  },
];

export default function SwitzerlandSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: SWITZERLAND_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate 2026 Switzerland Net Salary, Reverse Net-to-Gross & Employer Cost',
    description:
      'Step-by-step guide to calculating 2026 gross-to-net take-home pay, ESTV Direct Federal Tax brackets, AHV/ALV/BVG social security, Pillar 3a tax relief, and employer payroll cost in Switzerland.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Contractual Salary & Pay Frequency',
        text: 'Type your CHF salary and choose Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency (or select a quick preset).',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select Your Canton & Optional Pillar 3a Deduction',
        text: 'Pick from 7 Swiss canton benchmarks (Zurich, Zug, Geneva, Vaud, Basel-Stadt, Bern, or Lucerne) and optionally enter a 2026 Pillar 3a contribution up to CHF 7,258.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Review Itemized Deductions, Bracket Audit & Employer CTC',
        text: 'Inspect itemized AHV/IV/EO, ALV, BVG, and UVG/NBU deductions, your 2026 Direct Federal Tax bracket breakdown, and total employer payroll cost.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Solve Reverse Net-to-Gross Targets or Export CSV Payslip',
        text: 'Use the Reverse Net-to-Gross solver to find the CHF gross offer required for a target net paycheck, or click Export CSV Payslip to save your breakdown locally.',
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

      {/* Intro */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Switzerland Salary Calculator 2026: Gross-to-Net, Reverse Solver &amp; Employer Cost (CHF)
      </h2>
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        Looking for an accurate <strong>gross to net salary calculator Switzerland</strong> employees and expats can rely on? This free <strong>Switzerland take home pay calculator</strong> (also built as a <strong>Switzerland salary after tax calculator</strong> and <strong>net salary calculator Switzerland</strong> wide) estimates your 2026 <strong>gross to net salary Switzerland</strong> breakdown in CHF across 7 major cantonal benchmarks—<strong>Zurich, Zug, Geneva, Vaud, Basel-Stadt, Bern, and Lucerne</strong>. Whether you need a quick <strong>Swiss salary calculator</strong> for a new job offer or a full <strong>Switzerland net to gross salary calculator</strong>, it models the official 2026{' '}
        <a
          href="https://www.estv.admin.ch/dam/de/sd-web/vFK3ntWLQ4s4/2-215-D-2025-d.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ESTV Direct Federal Tax (Art. 36 para. 1 DBG)
        </a>
        ,{' '}
        <a
          href="https://www.bsv.admin.ch/en/contributions-overview"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          BSV 1st &amp; 2nd Pillar social security
        </a>{' '}
        (AHV/IV/EO, ALV, BVG, UVG/NBU), optional Pillar 3a tax relief, a 60-iteration <strong>reverse net-to-gross salary solver</strong>, and <strong>total employer payroll cost (CTC)</strong> with instant CSV payslip export.
      </p>

      {/* H2 #1: Statutory Rules & 2026 Rates */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Swiss Gross-to-Net Deductions &amp; Statutory Rates (AHV/IV/EO, ALV, BVG &amp; Art. 36 DBG)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Switzerland uses a calendar tax year (<strong>1 January – 31 December</strong>, per{' '}
        <a
          href="https://taxsummaries.pwc.com/switzerland/individual/tax-administration"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          PwC Switzerland Tax Administration
        </a>
        ) with three tax layers—federal, cantonal, and municipal—plus mandatory 1st and 2nd Pillar social insurance:
      </p>
      <ol className="list-decimal pl-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>1st Pillar AHV / IV / EO (5.30% Employee / 5.30% Employer, Uncapped):</strong> Old-Age, Survivors&apos;, Disability, and Income Loss insurance totals 10.60% split 50/50 with no upper salary ceiling (per{' '}
          <a
            href="https://www.bsv.admin.ch/en/contributions-overview"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            BSV / FSIO
          </a>
          ).
        </li>
        <li>
          <strong>ALV / AC Unemployment Insurance (1.10% Employee / 1.10% Employer):</strong> Levied at 2.20% total (1.10% each) on annual gross wages up to the <strong>CHF 148,200</strong> statutory ceiling (maximum CHF 1,630.20/year per party, per{' '}
          <a
            href="https://www.findea.ch/en/faq-fiduciary/social-security-contributions-switzerland-employers"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Findea.ch 2026 Employer Overview
          </a>
          ).
        </li>
        <li>
          <strong>2nd Pillar BVG / LPP Occupational Pension (2026 Thresholds):</strong> Mandatory for employees earning at least <strong>CHF 22,680/year</strong>. In 2026, coordinated insured salary equals gross salary minus the <strong>CHF 26,460</strong> coordination deduction, capped at <strong>CHF 90,720</strong> gross (insured range CHF 3,780–CHF 64,260, per{' '}
          <a
            href="https://karpeo.ch/en/social-security-contributions-rates-switzerland/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Fiduciaire Karpeo
          </a>
          ). This calculator models a 4.25% employee / 4.25% employer benchmark; actual pension fund rates step up by age (7%, 10%, 15%, 18% total). <em>Upcoming 1 January 2027 change:</em> BVG limits increase to CHF 23,040 entry, CHF 26,880 coordination deduction, and CHF 92,160 upper limit (per{' '}
          <a
            href="https://www.payrollnow.ch/en/blog/bvg-pension-2027-switzerland"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            PayrollNow 2027 BVG Guide
          </a>
          ).
        </li>
        <li>
          <strong>UVG Accident Insurance:</strong> Non-occupational accident insurance (NBU, modeled at 1.00% employee benchmark) and occupational accident insurance (BU, 1.60% employer benchmark) apply up to <strong>CHF 148,200/year</strong>.
        </li>
        <li>
          <strong>2026 Direct Federal Tax (Art. 36 para. 1 DBG, Single Filer):</strong> Calculated on taxable income after mandatory social security and Pillar 3a deductions. Per{' '}
          <a
            href="https://taxsummaries.pwc.com/switzerland/individual/taxes-on-personal-income"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            PwC 2026 Swiss Personal Income Tax
          </a>{' '}
          and ESTV Circular No. 215, the 2026 single tariff starts at <strong>0% up to CHF 15,200</strong>, rises progressively through 10 bands (including the <strong>13.20%</strong> penultimate bracket from CHF 185,100 to CHF 793,900), and hits the constitutional <strong>11.50% flat overall cap above CHF 793,900</strong>.
        </li>
      </ol>

      {/* H2 #2: Worked Examples & Canton Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Zurich vs. Zug vs. Geneva: 2026 Worked Salary Examples &amp; 7-Canton Benchmarks
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        If you are comparing cantons with a <strong>Zurich vs Zug salary tax calculator</strong> or checking a <strong>Zurich net salary calculator</strong> benchmark against Geneva, every figure below is generated directly by our 2026 statutory engine (single filer, 4.25% BVG benchmark, 0 Pillar 3a, before private LAMal health insurance). Selecting Zurich as the default works as a fast <strong>Zurich salary calculator</strong>—and switching cantons models a <strong>Zug salary calculator</strong> or <strong>Geneva salary calculator</strong> benchmark—though exact municipal bills depend on your commune&apos;s multiplier (<em>Steuerfuss</em>).
      </p>

      {/* Table 1: Zurich 80k–250k */}
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[700px] text-left text-xs sm:text-sm border-collapse tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Gross (CHF)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Social Security (AHV/ALV/BVG/NBU)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Fed + Zurich Tax</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Net (ZH)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Employer CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 80,000</td>
              <td className="p-3">CHF 8,195.45</td>
              <td className="p-3">CHF 9,365.65</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 62,438.90</td>
              <td className="p-3">CHF 5,203.24</td>
              <td className="p-3">CHF 89,795.45</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 100,000</td>
              <td className="p-3">CHF 10,131.05</td>
              <td className="p-3">CHF 12,798.10</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 77,070.85</td>
              <td className="p-3">CHF 6,422.57</td>
              <td className="p-3">CHF 112,131.05</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 120,000</td>
              <td className="p-3">CHF 11,611.05</td>
              <td className="p-3">CHF 16,520.62</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 91,868.33</td>
              <td className="p-3">CHF 7,655.69</td>
              <td className="p-3">CHF 134,011.05</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 150,000</td>
              <td className="p-3">CHF 13,793.25</td>
              <td className="p-3">CHF 22,712.75</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 113,494.00</td>
              <td className="p-3">CHF 9,457.83</td>
              <td className="p-3">CHF 166,782.45</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 160,000</td>
              <td className="p-3">CHF 14,323.25</td>
              <td className="p-3">CHF 24,916.44</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 120,760.31</td>
              <td className="p-3">CHF 10,063.36</td>
              <td className="p-3">CHF 177,452.45</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">CHF 250,000</td>
              <td className="p-3">CHF 19,093.25</td>
              <td className="p-3">CHF 46,805.54</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 184,101.21</td>
              <td className="p-3">CHF 15,341.77</td>
              <td className="p-3">CHF 273,482.45</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Table 2: 7-Canton Comparison at CHF 120,000 */}
      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-6 mb-3">
        7-Canton Net Salary Comparison on CHF 120,000 Gross (2026)
      </h3>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-4 not-prose">
        <table className="w-full min-w-[640px] text-left text-xs sm:text-sm border-collapse tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Canton (Benchmark)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Federal Tax</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Cantonal/Municipal</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Net (CHF)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Take-Home %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Zug (ZG · ~6.5%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 6,395.28</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 98,755.56</td>
              <td className="p-3">CHF 8,229.63</td>
              <td className="p-3">82.3%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Lucerne (LU · ~11.5%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 11,314.73</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 93,836.11</td>
              <td className="p-3">CHF 7,819.68</td>
              <td className="p-3">78.2%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Zurich (ZH · ~13.5%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 13,282.51</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 91,868.33</td>
              <td className="p-3">CHF 7,655.69</td>
              <td className="p-3">76.6%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Basel-Stadt (BS · ~17.0%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 16,726.12</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 88,424.72</td>
              <td className="p-3">CHF 7,368.73</td>
              <td className="p-3">73.7%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Vaud (VD · ~18.0%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 17,710.01</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 87,440.83</td>
              <td className="p-3">CHF 7,286.74</td>
              <td className="p-3">72.9%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Bern (BE · ~18.5%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 18,201.96</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 86,948.88</td>
              <td className="p-3">CHF 7,245.74</td>
              <td className="p-3">72.5%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Geneva (GE · ~19.0%)</td>
              <td className="p-3">CHF 3,238.11</td>
              <td className="p-3">CHF 18,693.90</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">CHF 86,456.94</td>
              <td className="p-3">CHF 7,204.74</td>
              <td className="p-3">72.1%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        <strong>Private Health Insurance Reminder:</strong> All net figures above are before mandatory private LAMal / KVG basic health insurance (~CHF 350–586/month per adult), which is paid separately from net take-home pay.
      </p>

      {/* H2 #3: Reverse Net-to-Gross Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Target Salary Solver (Find Your Required CHF Gross Offer)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a relocation package or Swiss job offer around a monthly take-home budget? Because Direct Federal Tax brackets are progressive and ALV/UVG cap at CHF 148,200, reversing net pay manually is error-prone. Our built-in <strong>net to gross salary calculator Switzerland</strong> module (also a fast <strong>Swiss net to gross calculator</strong>) runs a 60-iteration bisection solver across all 2026 statutory tiers:
      </p>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>Target CHF 7,000 / month net (Zurich, 2026):</strong> Requires <strong>CHF 9,113.78 / month gross</strong> (CHF 109,365.31 / year).
        </li>
        <li>
          <strong>Target CHF 7,500 / month net (Zurich, 2026):</strong> Requires <strong>CHF 9,789.57 / month gross</strong> (CHF 117,474.80 / year).
        </li>
        <li>
          <strong>Target CHF 10,000 / month net (Zurich, 2026):</strong> Requires <strong>CHF 13,244.72 / month gross</strong> (CHF 158,936.61 / year).
        </li>
      </ul>

      {/* H2 #4: Employer Payroll Cost (CTC) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Total Employer Payroll Cost (CTC) in Switzerland (AHV, ALV, BVG, BU &amp; FAK)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        For founders, HR teams, and international companies budgeting Swiss hires, gross salary is only part of total employment cost. Alongside employee take-home pay, this <strong>Switzerland employer cost calculator</strong> (an <strong>employer cost calculator Switzerland</strong> HR teams use alongside our <strong>Switzerland payroll cost calculator</strong>)—adds mandatory employer-side statutory contributions on top of gross pay:
      </p>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li><strong>AHV / IV / EO Employer Match:</strong> 5.30% uncapped on full gross salary.</li>
        <li><strong>ALV Unemployment Employer Match:</strong> 1.10% up to CHF 148,200/year (max CHF 1,630.20).</li>
        <li><strong>2nd Pillar BVG Employer Contribution:</strong> At least 50% of total BVG retirement &amp; risk premiums (modeled at 4.25% benchmark on 2026 coordinated salary).</li>
        <li><strong>BU Occupational Accident Insurance &amp; Cantonal FAK:</strong> Modeled at 1.60% BU (up to CHF 148,200) and 1.40% FAK benchmark. Actual employer FAK ranges roughly 0.8%–3.8% by canton (per BSV), and employers may also incur industry-specific UVG/BU tariffs, optional KTG daily sickness insurance, and AHV compensation-office admin fees (up to 5% of AHV/IV/EO).</li>
      </ul>

      {/* H2 #5: Pillar 3a, LAMal & Scope */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Pillar 3a (CHF 7,258) Tax Savings, LAMal Health Insurance &amp; Transparent Scope
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        In 2026, employees affiliated with a 2nd Pillar BVG pension fund can contribute up to <strong>CHF 7,258/year</strong> to private Pillar 3a retirement savings (self-employed without BVG: 20% of net income up to CHF 36,288, per{' '}
        <a
          href="https://www.ch.ch/en/retirement/old-age-pension/the-3rd-pillar/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ch.ch Pillar 3a Guide
        </a>{' '}
        and{' '}
        <a
          href="https://viac.ch/en/article/maximum-contribution-pillar3a-2026/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          VIAC 2026 Pillar 3a Cap
        </a>
        ). On a CHF 120,000 Zurich salary, contributing the full CHF 7,258 reduces combined federal and cantonal income tax by <strong>CHF 1,458.86</strong> (from CHF 16,520.62 to CHF 15,061.76) while leaving mandatory AHV/ALV/BVG/UVG social security completely unchanged at CHF 11,611.05.
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>When to Cross-Check Official Portals:</strong> While this page works as a fast <strong>Switzerland gross to net calculator</strong> and <strong>take home pay calculator Switzerland</strong> / <strong>take home salary calculator Switzerland</strong> tool, it is not a full <strong>Switzerland tax calculator 2026</strong> for wealth tax or married tariffs—it models ordinary single-filer assessment across 7 cantonal benchmarks (excluding municipal <em>Steuerfuss</em>, church tax, and B-permit <em>Quellensteuer</em> codes). Always verify final filing or municipal liability with the{' '}
        <a
          href="https://www.estv.admin.ch/en/tax-calculator-calculate-taxes"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Official ESTV Swiss Tax Calculator
        </a>
        .
      </p>

      {/* H2 #6: Competitor Comparison Matrix */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Switzerland Salary Calculator Comparison: KivaroTools vs. Top Alternatives
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        An objective comparison of how KivaroTools stacks up against established Swiss salary and tax tools across reverse net-to-gross solving, employer cost modeling, cantonal coverage, and user experience:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-xs sm:text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Feature / Capability
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (2026)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://www.lohncomputer.ch/en/calculator/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline text-slate-900 dark:text-slate-100"
                >
                  lohncomputer.ch
                </a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://ethz.ch/en/the-eth-zurich/working-teaching-and-research/welcome-center/services-and-downloads/salary-calculator.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline text-slate-900 dark:text-slate-100"
                >
                  ETH Zurich
                </a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://www.estv.admin.ch/en/tax-calculator-calculate-taxes"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline text-slate-900 dark:text-slate-100"
                >
                  ESTV Official
                </a>
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                <a
                  href="https://ch.talent.com/en/tax-calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline text-slate-900 dark:text-slate-100"
                >
                  Talent.com CH
                </a>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Cantonal &amp; Tax Scope
              </th>
              <td className="p-3 font-medium text-emerald-700 dark:text-emerald-400">
                2026 Art. 36 DBG Federal + 7 cantonal benchmarks
              </td>
              <td className="p-3">26 cantons + Quellensteuer, marital, church tax</td>
              <td className="p-3">26 cantons; toggleable withholding tax Yes/No + 12/13 parts</td>
              <td className="p-3">All municipalities (exact Steuerfuss + wealth tax)</td>
              <td className="p-3">26 cantons (high-level summary)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-medium text-emerald-700 dark:text-emerald-400">
                Yes (60-iteration bisection solver)
              </td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Employer Payroll Cost (CTC)
              </th>
              <td className="p-3 font-medium text-emerald-700 dark:text-emerald-400">
                Yes (Unified AHV/ALV/BVG/BU/FAK ledger)
              </td>
              <td className="p-3">Employee view only</td>
              <td className="p-3">Employee view only</td>
              <td className="p-3">Tax-only (no payroll CTC)</td>
              <td className="p-3">Employee view only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Pillar 3a &amp; CSV Payslip Export
              </th>
              <td className="p-3 font-medium text-emerald-700 dark:text-emerald-400">
                Interactive Pillar 3a (CHF 7,258) + 6 pay cycles + CSV export
              </td>
              <td className="p-3">No Pillar 3a / No CSV</td>
              <td className="p-3">No Pillar 3a / Email copy only</td>
              <td className="p-3">Deductions input / No payslip CSV</td>
              <td className="p-3">No Pillar 3a / No CSV</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Lead-Gen &amp; Friction
              </th>
              <td className="p-3 font-medium text-emerald-700 dark:text-emerald-400">
                Zero signup, no insurance lead forms
              </td>
              <td className="p-3">Immigration &amp; insurance lead forms</td>
              <td className="p-3">Academic institutional tool (zero ads)</td>
              <td className="p-3">Official government portal</td>
              <td className="p-3">Job board portal</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        <em>Note:</em> Specialized B2B payroll tools such as Applic8 also provide reverse net-to-gross and employer cost views across 26 cantons, typically alongside B2B demo prompts and tracking consent banners.
      </p>

      {/* Statutory Provenance */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance &amp; Ruleset Details
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-1.5">
        <div><strong>Ruleset Identifier:</strong> CH-ESTV-2026.2</div>
        <div><strong>Source Authority:</strong> Federal Tax Administration (ESTV / FTA) &amp; Federal Social Insurance Office (BSV / FSIO)</div>
        <div><strong>Tax Year / Cycle:</strong> 2026 (Calendar Year: 1 January – 31 December; 2027 BVG step-up begins 1 Jan 2027)</div>
        <div><strong>Model Status:</strong> Limited Statutory Model (2026 Federal Statutory + 7 Cantonal Benchmarks)</div>
        <div><strong>Last Verified:</strong> 2026-11-30</div>
      </div>

      {/* Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Switzerland Salary, Tax &amp; Employer Cost Frequently Asked Questions
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {SWITZERLAND_SALARY_FAQS.map((faq, index) => (
          <details
            key={index}
            className="group p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 transition-colors"
          >
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 m-0">
                {faq.question}
              </h3>
              <span className="text-slate-400 group-open:rotate-180 transition-transform shrink-0">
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
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Complementary Financial Planning Tools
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
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Germany Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/france"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            France Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/netherlands"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Netherlands Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/south-africa"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            South Africa Salary Calculator
          </Link>
          <Link
            href="/finance/mortgage-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Mortgage Payment Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Compound Interest &amp; Retirement
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline font-medium"
          >
            Report a Tax Rule Update
          </Link>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides 2026 gross-to-net and employer cost estimates for personal budgeting and offer comparison. Actual Swiss tax bills and payslips vary by exact municipal multiplier (Steuerfuss), marital status, dependents, church tax, B/L-permit Quellensteuer tariff codes, age-specific BVG pension plans, and private LAMal health insurance premiums. This is not formal tax, legal, or accounting advice.
      </div>
    </article>
  );
}