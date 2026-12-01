import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const INDIA_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the New Tax Regime slabs in India for FY 2026–27 and did Union Budget 2026 change them?',
    answer:
      'Union Budget 2026 and the Income-tax Act, 2025 (effective 1 April 2026 for FY 2026–27 / AY 2027–28) retained all seven New Tax Regime slabs under Section 115BAC: 0% up to ₹4,00,000, 5% (₹4L–₹8L), 10% (₹8L–₹12L), 15% (₹12L–₹16L), 20% (₹16L–₹20L), 25% (₹20L–₹24L), and 30% above ₹24,00,000, plus applicable surcharge above ₹50 Lakh and 4% Health & Education Cess.',
  },
  {
    question: 'Is a ₹12.75 lakh salary completely tax-free in India for FY 2026–27?',
    answer:
      'Yes, for salaried resident individuals under the default New Tax Regime. Subtracting the ₹75,000 standard deduction from ₹12,75,000 gross salary leaves ₹12,00,000 in net taxable income, which is 100% offset by the ₹60,000 tax rebate under Section 87A (Section 157 under the Income-tax Act, 2025), resulting in ₹0 income tax and ₹1,06,250/month post-tax take-home pay.',
  },
  {
    question: 'How does Section 87A marginal relief work just above ₹12.75 lakh gross salary?',
    answer:
      'If your taxable income slightly exceeds ₹12,00,000 (for example, ₹12,85,000 gross / ₹12,10,000 taxable), normal slab tax would jump to ₹61,500. Statutory marginal relief caps your base income tax at the amount exceeding ₹12,00,000 (₹10,000), plus 4% Health & Education Cess (₹400), for a total tax of ₹10,400 instead of ₹63,960.',
  },
  {
    question: 'Are Section 80C, HRA, and Section 80D deductions allowed in the New Tax Regime?',
    answer:
      'No. Under Section 115BAC (New Tax Regime), Chapter VI-A deductions such as Section 80C (PPF, ELSS, EPF, LIC up to ₹1.5L), Section 80D (health insurance), and House Rent Allowance (HRA) are disallowed—only the ₹75,000 standard deduction and eligible employer NPS contributions under Section 80CCD(2) apply. In this calculator, any 80C/80D/HRA amount you enter is locked strictly to the Old Tax Regime comparison.',
  },
  {
    question: 'When does the Old Tax Regime beat the New Tax Regime in FY 2026–27?',
    answer:
      'The Old Tax Regime only saves more tax when your combined eligible exemptions (such as 8-metro 50% HRA, Section 80C, Section 80D, and home-loan interest) exceed the breakeven gap. For instance, at ₹15,00,000 gross salary, the New Regime tax is ₹97,500 versus ₹2,57,400 in the Old Regime—and even after a full ₹1,50,000 Section 80C deduction (Old Regime tax ₹2,10,600), the New Regime still saves ₹1,13,100 per year.',
  },
  {
    question: 'How do I reverse-calculate gross salary from a target monthly in-hand amount in India?',
    answer:
      'Open the Reverse Net-to-Gross Target Salary Solver below the results and enter your desired monthly or annual post-tax take-home pay. For example, targeting ₹1,00,000/month (₹12,00,000/year) under the New Regime requires ₹12,00,000/year gross (₹0 tax), while targeting ₹1,25,000/month (₹15,00,000/year) requires ₹16,15,521/year gross taxable salary. Remember to add employer EPF and bonuses separately if you are estimating total CTC.',
  },
  {
    question: 'What are the surcharge rates on high-income salaries above ₹50 lakh in FY 2026–27?',
    answer:
      'For taxable incomes above ₹50 Lakh, surcharges apply on income tax before 4% cess: 10% (₹50L–₹1 Crore), 15% (₹1Cr–₹2 Crore), and 25% (₹2Cr–₹5 Crore) under both regimes. Above ₹5 Crore, the New Tax Regime caps surcharge at 25%, whereas the Old Tax Regime applies 37%. Statutory surcharge marginal relief is automatically computed just above each threshold.',
  },
  {
    question: 'How does the 17 September 2026 EPF ₹25,000 wage ceiling hike affect take-home pay?',
    answer:
      'Effective 17 September 2026, India increased the mandatory EPFO statutory wage ceiling from ₹15,000/month to ₹25,000/month. For employees contributing the capped 12% statutory minimum, monthly employee EPF rises from ₹1,800 to ₹3,000/month (₹36,000/year, or ₹14,400/year less in-hand pay). Note that this calculator computes post-income-tax take-home pay and currently excludes EPF deductions.',
  },
  {
    question: 'Why does this calculator’s net pay differ from a full CTC-to-in-hand payslip?',
    answer:
      'This tool focuses on exact post-income-tax take-home pay (Section 115BAC New vs. Old Regime slabs, standard deduction, Section 87A rebate, surcharges, and 4% cess) and currently excludes employee/employer EPF (12%), employer Gratuity (4.81% of basic), and state Professional Tax (typically ₹200/month in states like Maharashtra and Karnataka).',
  },
  {
    question: 'How do I convert an hourly or daily rate into an annual Indian after-tax salary and export CSV?',
    answer:
      'Select Hourly (2,080 standard hours/year), Daily (260 working days/year), Weekly (52 periods), or Biweekly (26 periods) in Input Pay Frequency to annualize your INR gross pay and view your monthly in-hand salary after tax across all synchronized pay schedules. Click Export CSV Payslip to download india-payslip-2026-27.csv directly in your browser with no signup.',
  },
];

export default function IndiaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: INDIA_SALARY_FAQS.map((faq) => ({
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
    name: 'How to Calculate India FY 2026–27 Net Take-Home Salary & Compare New vs. Old Tax Regime',
    description:
      'Step-by-step guide to calculating Indian gross-to-net salary, Section 115BAC New vs. Old Regime income tax, ₹12.75L zero-tax rebate, reverse net-to-gross pay, and CSV export for FY 2026–27.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enter Gross Taxable Salary & Input Pay Frequency',
        text: 'Type your INR salary or choose a quick LPA preset, then pick Annual, Monthly, Biweekly, Weekly, Daily, or Hourly frequency.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Compare New Tax Regime (Default) vs. Old Tax Regime',
        text: 'Review the live side-by-side tax savings card. If comparing the Old Regime, open the Old Regime Deductions drawer to enter eligible Section 80C, 80D, or exempt HRA amounts.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Inspect Slab Audit, Surcharges & Reverse Net-to-Gross Solver',
        text: 'Check your slab-by-slab tax table, Section 87A rebate or marginal relief, and optional Reverse Net-to-Gross Target Salary Solver.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Export Your FY 2026–27 CSV Payslip',
        text: 'Click Export CSV Payslip to download india-payslip-2026-27.csv locally in your browser with no account or email required.',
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

      {/* H2 #1: FY 2026-27 New Tax Regime Slabs & 12.75L Zero-Tax Rule */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        FY 2026–27 New Tax Regime Slabs (₹4L–₹24L) &amp; the ₹12.75 Lakh Zero-Tax Rule
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        For <strong>FY 2026–27 (AY 2027–28)</strong>—the first financial year governed by the{' '}
        <strong>Income-tax Act, 2025</strong> (effective 1 April 2026) and{' '}
        <strong>Union Budget 2026</strong>—India retained the seven-slab{' '}
        <strong>Section 115BAC New Tax Regime</strong> structure, the{' '}
        <strong>₹75,000 standard deduction</strong> for salaried individuals, and the expanded{' '}
        <strong>Section 87A (Section 157) rebate</strong> of up to ₹60,000. As a result, any
        salaried resident earning up to <strong>₹12,75,000 gross per year</strong> pays{' '}
        <strong>₹0 income tax</strong> under the default New Regime.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Net Taxable Income Slab (FY 2026–27)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                New Regime Rate (Default)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Slab Tax Note
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹0 – ₹4,00,000</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Nil (0%)</td>
              <td className="p-3">Basic exemption limit</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹4,00,001 – ₹8,00,000</td>
              <td className="p-3 font-semibold">5%</td>
              <td className="p-3">₹20,000 max in slab (offset by Sec 87A if taxable ≤ ₹12L)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹8,00,001 – ₹12,00,000</td>
              <td className="p-3 font-semibold">10%</td>
              <td className="p-3">₹40,000 max in slab (₹60,000 total offset by Sec 87A ≤ ₹12L)</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹12,00,001 – ₹16,00,000</td>
              <td className="p-3 font-semibold">15%</td>
              <td className="p-3">Section 87A marginal relief applies up to ₹12,70,588 taxable</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹16,00,001 – ₹20,00,000</td>
              <td className="p-3 font-semibold">20%</td>
              <td className="p-3">Progressive tier before 4% Health &amp; Education Cess</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹20,00,001 – ₹24,00,000</td>
              <td className="p-3 font-semibold">25%</td>
              <td className="p-3">Progressive tier before 4% Health &amp; Education Cess</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Above ₹24,00,000</td>
              <td className="p-3 font-semibold text-rose-600 dark:text-rose-400">30%</td>
              <td className="p-3">Plus tiered surcharge above ₹50L (10%/15%/25% max) &amp; 4% cess</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mb-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        <strong>Section 87A Marginal Relief &amp; High-Income Surcharges:</strong> If your taxable
        income lands just above ₹12,00,000 (for instance, ₹12,85,000 gross / ₹12,10,000 taxable),
        statutory marginal relief caps base tax at the excess over ₹12L (₹10,000 + ₹400 cess =
        ₹10,400) rather than charging ₹61,500 + cess. Above ₹50 Lakh taxable income, this India
        surcharge calculator automatically applies 10% (₹50L–₹1Cr), 15% (₹1Cr–₹2Cr), and 25%
        (&gt;₹2Cr under New Regime; 37% above ₹5Cr under Old Regime) along with surcharge marginal
        relief and 4% Health &amp; Education Cess.
      </p>

      {/* H2 #2: New vs Old Tax Regime Live Comparison (10L-55L Benchmarks) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        New vs. Old Tax Regime Comparison (FY 2026–27 Benchmarks: ₹10L to ₹55L)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        The table below shows verified FY 2026–27 post-income-tax outputs from this calculator
        (including 4% cess and standard deduction: ₹75,000 New vs. ₹50,000 Old, with zero extra Old
        Regime Chapter VI-A deductions). Whether you are checking a{' '}
        <strong>12.75 lakh salary tax calculation</strong>, a{' '}
        <strong>15 LPA in-hand salary</strong>, or an <strong>18 LPA in-hand salary</strong>, the
        New Regime leads until combined Old Regime exemptions (80C, 80D, HRA) cross the breakeven
        gap. For example, at ₹15 LPA, even claiming a full ₹1,50,000 Section 80C deduction only
        lowers Old Regime tax to ₹2,10,600—leaving the New Regime ahead by{' '}
        <strong>₹1,13,100/year</strong>.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[680px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Annual Gross Salary
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                New Regime Tax (incl. Cess)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                New Regime Monthly Net
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Old Regime Tax (Base)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                New Regime Savings
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹10,00,000 (10 LPA)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹0 (Sec 87A Rebate)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹83,333 / mo</td>
              <td className="p-3">₹1,06,600</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹1,06,600 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹12,75,000 (12.75 LPA)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹0 (Zero-Tax Cap)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,06,250 / mo</td>
              <td className="p-3">₹1,87,200</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹1,87,200 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹12,85,000 (Marginal Relief)</td>
              <td className="p-3">₹10,400 (0.81% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,06,217 / mo</td>
              <td className="p-3">₹1,90,320</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹1,79,920 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹15,00,000 (15 LPA)</td>
              <td className="p-3">₹97,500 (6.50% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,16,875 / mo</td>
              <td className="p-3">₹2,57,400</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹1,59,900 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹18,00,000 (18 LPA)</td>
              <td className="p-3">₹1,50,800 (8.38% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,37,433 / mo</td>
              <td className="p-3">₹3,51,000</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹2,00,200 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹20,00,000 (20 LPA)</td>
              <td className="p-3">₹1,92,400 (9.62% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,50,633 / mo</td>
              <td className="p-3">₹4,13,400</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹2,21,000 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹25,00,000 (25 LPA)</td>
              <td className="p-3">₹3,19,800 (12.79% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹1,81,683 / mo</td>
              <td className="p-3">₹5,69,400</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹2,49,600 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹30,00,000 (30 LPA)</td>
              <td className="p-3">₹4,75,800 (15.86% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹2,10,350 / mo</td>
              <td className="p-3">₹7,25,400</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹2,49,600 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹55,00,000 (55 LPA · 10% Surcharge)</td>
              <td className="p-3">₹13,81,380 (25.12% eff.)</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹3,43,218 / mo</td>
              <td className="p-3">₹16,55,940</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹2,74,560 / yr</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #3: Reverse Net-to-Gross Salary Tax Solver (INR) */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Tax Solver (INR)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Negotiating a job offer around a target monthly bank credit? Most Indian tax portals only
        calculate forward gross-to-net. Our inline <strong>reverse salary calculator for India</strong>{' '}
        runs a 60-iteration bisection solver to back-calculate the exact{' '}
        <strong>gross salary from net salary</strong> (taxable gross) (after FY 2026–27 income tax,
        surcharges, and 4% cess, excluding EPF and state Professional Tax):
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Target Monthly Net Pay
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Target Annual Net Pay
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Required Annual Gross (New Regime)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">
                Required Monthly Gross
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹80,000 / mo</td>
              <td className="p-3">₹9,60,000 / yr</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹9,60,000 / yr (₹0 tax)</td>
              <td className="p-3">₹80,000 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹1,00,000 / mo</td>
              <td className="p-3">₹12,00,000 / yr</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">₹12,00,000 / yr (₹0 tax)</td>
              <td className="p-3">₹1,00,000 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹1,25,000 / mo</td>
              <td className="p-3">₹15,00,000 / yr</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹16,15,521 / yr</td>
              <td className="p-3">₹1,34,627 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹1,50,000 / mo</td>
              <td className="p-3">₹18,00,000 / yr</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹19,90,404 / yr</td>
              <td className="p-3">₹1,65,867 / mo</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">₹2,00,000 / mo</td>
              <td className="p-3">₹24,00,000 / yr</td>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">₹28,19,477 / yr</td>
              <td className="p-3">₹2,34,956 / mo</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mb-6 text-xs text-slate-500 dark:text-slate-400">
        <strong>Tip near the ₹12.75L cliff:</strong> Because 4% cess applies on top of Section 87A
        marginal relief just above ₹12,75,000 gross, any target net up to ₹12,75,000/yr
        (₹1,06,250/mo) under the New Regime requires the exact same gross salary with ₹0 income tax.
      </p>

      {/* H2 #4: 6 Pay Frequencies & 1-Click CSV Export */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        6 Input Pay Frequencies (Hourly/Daily to Annual) &amp; 1-Click CSV Export
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Whether you earn a fixed Indian LPA package, bill a daily consulting rate, or compare remote
        hourly offers in INR, you can enter pay across <strong>6 synchronized input cycles</strong>—
        <strong>Annual (1)</strong>, <strong>Monthly (12)</strong>, <strong>Biweekly (26)</strong>,{' '}
        <strong>Weekly (52)</strong>, <strong>Daily (260 working days)</strong>, and{' '}
        <strong>Hourly (2,080 working hours)</strong>—and inspect a full multi-period schedule
        underneath the results. Every calculation exports to a clean, spreadsheet-ready{' '}
        <code>india-payslip-2026-27.csv</code> file with zero signup, zero phone-number prompt, and
        zero email gate. Indian expats in the UAE and Singapore evaluating relocation offers can also benchmark INR
        post-tax take-home directly against our{' '}
        <Link href="/finance/salary-calculator/united-arab-emirates" className="text-blue-600 dark:text-blue-400 hover:underline">
          UAE (Tax-Free AED)
        </Link>{' '}
        and{' '}
        <Link href="/finance/salary-calculator/singapore" className="text-blue-600 dark:text-blue-400 hover:underline">
          Singapore (SGD)
        </Link>{' '}
        salary calculators.
      </p>

      {/* H2 #5: Honest Competitor Comparison Matrix */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        India Salary Calculator Comparison: KivaroTools vs. ClearTax, Groww, ET Money &amp; InHandSalaryCalculator.in
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Different Indian salary tools serve different needs. Full CTC-breakup sites model EPF,
        gratuity, and state Professional Tax, while KivaroTools focuses on fast FY 2026–27 income
        tax accuracy, inline reverse net-to-gross solving, hourly/daily/weekly INR conversion, and
        no-signup CSV export:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Capability / Feature
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (Free)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                InHandSalaryCalculator.in
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                ClearTax
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Groww / ET Money
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Wisemonk
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                FY 2026–27 7 Slabs &amp; ₹12.75L Rebate
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (incl. 87A marginal relief &amp; surcharges)
              </td>
              <td className="p-3">Yes (FY 2026–27)</td>
              <td className="p-3">Yes (multi-step wizard)</td>
              <td className="p-3">Partial / older FY copy</td>
              <td className="p-3">Yes (FY 2026–27)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Live New vs. Old Regime Savings Card
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Instant side-by-side (80C locked to Old Regime)
              </td>
              <td className="p-3">Yes (with breakeven)</td>
              <td className="p-3">Separate step output</td>
              <td className="p-3">Limited / none on Groww</td>
              <td className="p-3">No regime toggle</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Inline Reverse Net-to-Gross Solver
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (60-iteration post-tax gross solver)
              </td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">No (forward-only)</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Hourly / Daily / Weekly INR Conversion
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Yes (6 input cycles + multi-period schedule)
              </td>
              <td className="p-3">Monthly &amp; Annual only</td>
              <td className="p-3">Annual only</td>
              <td className="p-3">Monthly &amp; Annual only</td>
              <td className="p-3">Monthly &amp; Annual only</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                EPF (₹25k Ceiling), Gratuity &amp; State PT
              </th>
              <td className="p-3">Not included yet (post-income-tax focus)</td>
              <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                Yes (EPF, PT, Gratuity, 8-metro HRA)
              </td>
              <td className="p-3">Full ITR / Ch. VI-A wizard</td>
              <td className="p-3">Basic PF (older ₹15k cap)</td>
              <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                Yes (incl. ₹25k EPF cap)
              </td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                1-Click CSV Export &amp; Zero Signup Gate
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Instant CSV download, no login or upsell popups
              </td>
              <td className="p-3">CSV &amp; PDF (referral ads)</td>
              <td className="p-3">No CSV; CA/ITR upsells</td>
              <td className="p-3">No CSV; app/demat prompts</td>
              <td className="p-3">Work-email gate for full breakdown</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #6: Honest Scope Exclusions & Provenance */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        What This Calculator Excludes (EPF ₹25,000 Ceiling, State PT &amp; HRA)
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        To keep your numbers transparent, this calculator computes{' '}
        <strong>post-income-tax take-home pay</strong> from your gross taxable salary and does{' '}
        <strong>not</strong> deduct payroll items that vary by company CTC structure or state:
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>EPF (12% &amp; 17 September 2026 ₹25,000 Wage Ceiling):</strong> India raised the
          mandatory EPFO statutory wage ceiling from ₹15,000/month (₹1,800/mo) to{' '}
          <strong>₹25,000/month (₹3,000/mo = ₹36,000/year each)</strong> effective 17 September
          2026. Subtract your actual employee EPF from our monthly net figure if your employer
          deducts PF.
        </li>
        <li>
          <strong>State Professional Tax (PT):</strong> State-level levies (typically ₹200/month or
          ₹2,500/year in Maharashtra, Karnataka, and West Bengal) are excluded.
        </li>
        <li>
          <strong>Employer Gratuity &amp; Variable Pay:</strong> Statutory Gratuity (4.81% of Basic)
          and performance bonuses are not separated from contractual gross pay.
        </li>
        <li>
          <strong>8-Metro 50% HRA Formula:</strong> If you use the Old Tax Regime, compute your
          exempt HRA under Section 10(13A) and add it to the Old Regime Deductions drawer alongside
          your Section 80C and 80D claims.
        </li>
      </ul>

      {/* Statutory Provenance */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-8 space-y-1.5">
        <div>
          <strong>Ruleset Identifier:</strong> IN-CBDT-2026.3
        </div>
        <div>
          <strong>Source Authority:</strong> Income Tax Department of India (CBDT) &amp; Ministry of
          Finance
        </div>
        <div>
          <strong>Active Tax Year:</strong> FY 2026–27 / AY 2027–28 (1 April 2026 – 31 March 2027 ·
          Income-tax Act, 2025 &amp; Union Budget 2026)
        </div>
        <div>
          <strong>Last Verified:</strong> 2026-12-01 (Notice a budget change?{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
              'India Salary Calculator — Tax Year Update Request'
            )}`}
            className="text-blue-600 dark:text-blue-400 underline"
          >
            Email {CONTACT_EMAIL}
          </a>{' '}
          or use our{' '}
          <Link href="/contact" className="text-blue-600 dark:text-blue-400 underline">
            Contact page
          </Link>
          .)
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        India FY 2026–27 Salary, Tax Regime &amp; EPF Frequently Asked Questions
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {INDIA_SALARY_FAQS.map((faq, index) => (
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

      {/* Related Calculators & Verified Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 not-prose">
        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Indian Financial &amp; Global Salary Calculators
        </h4>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
          >
            22-Country Salary Hub
          </Link>
          <Link
            href="/finance/sip-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            SIP Mutual Fund Calculator
          </Link>
          <Link
            href="/finance/emi-calculator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Home &amp; Car Loan EMI Calculator
          </Link>
          <Link
            href="/finance/compound-interest"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Compound Interest Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-arab-emirates"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UAE Salary Calculator (Tax-Free)
          </Link>
          <Link
            href="/finance/salary-calculator/singapore"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Singapore Salary Calculator (CPF)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (2026/27)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (2026)
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator (2026)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Australia Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/pakistan"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Pakistan Salary Calculator (FBR)
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300 not-prose">
        <strong>Disclaimer:</strong> This calculator provides FY 2026–27 (AY 2027–28) post-income-tax
        estimates for individual planning. Actual payslips vary with employee/employer EPF, state
        Professional Tax, Gratuity, perquisites, and personal ITR filings. It does not constitute
        formal tax, accounting, or legal advice.
      </div>
    </article>
  );
}