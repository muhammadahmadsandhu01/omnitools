import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';

export interface FaqItem {
  question: string;
  answer: string;
}

export const PAKISTAN_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the official FBR salaried income tax slabs for FY 2026–27 (Tax Year 2027)?',
    answer:
      'Under the Finance Act 2026 (Income Tax Ordinance 2001, First Schedule, Part I, Division I, effective 1 July 2026 to 30 June 2027), eight progressive slabs apply to salaried individuals: 0% up to PKR 600,000; 1% on PKR 600,001–1,200,000; PKR 6,000 + 11% on PKR 1,200,001–2,200,000; PKR 116,000 + 20% on PKR 2,200,001–3,200,000; PKR 316,000 + 25% on PKR 3,200,001–4,100,000; PKR 541,000 + 29% on PKR 4,100,001–5,600,000; PKR 976,000 + 32% on PKR 5,600,001–7,000,000; and PKR 1,424,000 + 35% above PKR 7,000,000.',
  },
  {
    question: 'What is the tax-free salary limit in Pakistan for FY 2026–27?',
    answer:
      'Annual taxable salary up to PKR 600,000 (PKR 50,000 per month) is taxed at 0% under Finance Act 2026. If mandatory EOBI applies at the ICT/national circular rate (PKR 407/month), a PKR 50,000 monthly gross salary leaves PKR 49,593 net take-home pay with zero FBR income tax.',
  },
  {
    question: 'Does the 9% or 10% Section 4AB surcharge still apply to salaried individuals in FY 2026–27?',
    answer:
      'No. Finance Act 2026 (explained in FBR Circular No. 2 of 2026-27) completely withdrew the Section 4AB surcharge on salaried individuals earning above PKR 10,000,000 starting Tax Year 2027. Salaried taxpayers now pay a maximum marginal rate of 35% above PKR 7,000,000 with 0% surcharge, whereas the 10% surcharge remains applicable to non-salaried individuals and AOPs above PKR 10 million.',
  },
  {
    question: 'How much income tax is deducted on Rs 100,000, Rs 150,000, and Rs 200,000 monthly salary in FY 2026–27?',
    answer:
      'Under FY 2026–27 FBR slabs (before EOBI and optional reliefs): a 1 lakh (PKR 100,000/month or PKR 1,200,000/year) salary incurs PKR 500/month (PKR 6,000/year); PKR 150,000/month (PKR 1,800,000/year) incurs PKR 6,000/month (PKR 72,000/year); and PKR 200,000/month (PKR 2,400,000/year) incurs PKR 13,000/month (PKR 156,000/year). At 5 lakh (PKR 500,000/month or PKR 6,000,000/year), FBR tax is PKR 92,000/month (PKR 1,104,000/year).',
  },
  {
    question: 'How does the 10% tax-exempt Medical Allowance (Clause 139) reduce FBR salary tax?',
    answer:
      'Under Clause 139, Part I of the Second Schedule to the Income Tax Ordinance 2001, a cash medical allowance provided under employment terms is exempt from income tax up to 10% of basic salary, provided free medical treatment or hospitalization reimbursement is not separately provided by the employer. When gross salary equals basic salary plus a 10% medical allowance (1.1x basic), the exempt share is 1/11th of gross. On a PKR 250,000/month (PKR 3,000,000/year) package, enabling Clause 139 exempts PKR 272,727/year and saves PKR 54,545/year (PKR 4,545/month) in FBR tax.',
  },
  {
    question: 'What is the EOBI contribution rate for employees and employers in FY 2026–27?',
    answer:
      'For establishments with 5 or more employees, EOBI contributions are 1% employee and 5% employer calculated on the notified statutory minimum wage — never on actual gross salary. Effective 1 July 2026 under EOBI Circular No. 01/2026-27, the ICT/federal national base is PKR 40,700/month (PKR 407 employee / PKR 2,035 employer). You can also switch the wage base in the calculator to Sindh (PKR 43,000: PKR 430 / PKR 2,150), Punjab & KP (PKR 40,000: PKR 400 / PKR 2,000), or Balochistan (PKR 37,000: PKR 370 / PKR 1,850).',
  },
  {
    question: 'How do I calculate gross salary from desired net take-home pay in Pakistan?',
    answer:
      'Use the built-in Reverse Net-to-Gross Salary Solver below the results ledger. Enter your target monthly or annual take-home pay in PKR and the solver iterates through the FY 2026–27 FBR slabs, your active EOBI base, and any Clause 139 or Zakat/PF settings to compute the exact gross offer you need. For example, targeting PKR 200,000/month (PKR 2,400,000/year) net take-home with standard ICT EOBI (PKR 407/month) requires a gross salary of PKR 216,759/month (PKR 2,601,105/year).',
  },
  {
    question: 'Does Section 60 Zakat or Recognized Provident Fund reduce taxable salary in Pakistan?',
    answer:
      'Yes. Under Section 60 of the Income Tax Ordinance 2001, Zakat paid during the tax year under the Zakat and Ushr Ordinance 1980 is a deductible allowance that lowers your taxable income (not a direct tax credit). Entering an eligible Section 60 Zakat or deductible fund amount in the Pre-Tax Deduction drawer reduces your FBR slab tax immediately — for example, on a PKR 2,400,000/year salary in the 20% slab, PKR 120,000 in deductible Zakat saves PKR 24,000/year and PKR 200,000 saves PKR 40,000/year.',
  },
  {
    question: 'What qualifies someone as a salaried taxpayer vs. non-salaried in Pakistan?',
    answer:
      'Under the Income Tax Ordinance 2001, an individual qualifies for the salaried tax slabs only if salary income exceeds 75% of their total taxable income for the fiscal year. If business, freelance, or other non-salary income is 25% or more, the higher non-salaried/AOP slabs apply.',
  },
  {
    question: 'Does this calculator cover Section 154A freelancer IT export tax, PESSI/SESSI, or Section 61 donations?',
    answer:
      'No. This tool strictly models Division I salaried payroll (FBR FY 2026–27 slabs, Clause 139 medical allowance, Section 60 Zakat/PF, and EOBI employee/employer contributions). It intentionally excludes the Section 154A PSEB IT export final tax regime (0.25%/1%), business/AOP slabs, provincial PESSI/SESSI social security, provincial professional taxes, and Section 61 charitable tax credits.',
  },
  {
    question: 'How do pay-period conversions and CSV payslip exports work?',
    answer:
      'You can enter gross pay in 6 input frequencies (Annual, Monthly, Biweekly, Weekly, Daily, or Hourly) and review your take-home breakdown across 9 synchronized output rows in the Periodic Schedule (Annual, Semi-Annual, Quarterly, Monthly, Semi-Monthly, Biweekly, Weekly, Daily, and Hourly). Click Export CSV Payslip to download an RFC-4180 CSV breakdown (pakistan-payslip-2026-2027.csv) directly in your browser with no signup.',
  },
];

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Pakistan Salary Calculator — Tax Year Update Request'
)}`;

export default function PakistanSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PAKISTAN_SALARY_FAQS.map((faq) => ({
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
      {/* FAQPage Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* H2 #1: Official FBR Salaried Tax Slabs for FY 2026-27 */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        Official FBR Salaried Tax Slabs for FY 2026–27 (Finance Act 2026)
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        For <strong>Tax Year 2027 (1 July 2026 – 30 June 2027)</strong>, this{' '}
        <strong>Pakistan salary tax calculator 2026–27 (FBR)</strong> applies the exact eight
        progressive slabs enacted under <strong>Finance Act 2026</strong> (Income Tax Ordinance
        2001, First Schedule, Part I, Division I). The tax-free salary limit in Pakistan remains{' '}
        <strong>PKR 600,000 per year (PKR 50,000 per month)</strong>, while the former 9% Section
        4AB high-earner surcharge above PKR 10 million has been completely abolished for salaried
        individuals.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[600px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Slab</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Taxable Salary (PKR)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Fixed Tax</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Marginal Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 1</td>
              <td className="p-3">Up to PKR 600,000</td>
              <td className="p-3">PKR 0</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">0%</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 2</td>
              <td className="p-3">PKR 600,001 – PKR 1,200,000</td>
              <td className="p-3">PKR 0</td>
              <td className="p-3">1% of amount exceeding PKR 600,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 3</td>
              <td className="p-3">PKR 1,200,001 – PKR 2,200,000</td>
              <td className="p-3">PKR 6,000</td>
              <td className="p-3">11% of amount exceeding PKR 1,200,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 4</td>
              <td className="p-3">PKR 2,200,001 – PKR 3,200,000</td>
              <td className="p-3">PKR 116,000</td>
              <td className="p-3">20% of amount exceeding PKR 2,200,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 5</td>
              <td className="p-3">PKR 3,200,001 – PKR 4,100,000</td>
              <td className="p-3">PKR 316,000</td>
              <td className="p-3">25% of amount exceeding PKR 3,200,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 6</td>
              <td className="p-3">PKR 4,100,001 – PKR 5,600,000</td>
              <td className="p-3">PKR 541,000</td>
              <td className="p-3">29% of amount exceeding PKR 4,100,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 7</td>
              <td className="p-3">PKR 5,600,001 – PKR 7,000,000</td>
              <td className="p-3">PKR 976,000</td>
              <td className="p-3">32% of amount exceeding PKR 5,600,000</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Slab 8</td>
              <td className="p-3">Above PKR 7,000,000</td>
              <td className="p-3">PKR 1,424,000</td>
              <td className="p-3">35% of amount exceeding PKR 7,000,000 (0% surcharge)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Verified FY 2026-27 Worked Examples Table */}
      <h3 className="text-lg font-bold tracking-tight mt-6 mb-3 text-slate-900 dark:text-white">
        Worked Pakistan Gross-to-Net Salary Examples (FY 2026–27)
      </h3>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        The benchmarks below match the live FY 2026–27 engine using standard{' '}
        <strong>ICT / national circular EOBI (PKR 407/month = PKR 4,884/year)</strong> with no
        optional Clause 139 medical exemption or Section 60 Zakat applied. From a{' '}
        <strong>1 lakh salary tax in Pakistan (PKR 100,000/month)</strong> to a{' '}
        <strong>5 lakh salary (PKR 500,000/month)</strong> and PKR 1M/month, every figure reflects
        net take-home pay after FBR income tax and EOBI:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[680px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Monthly Gross</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Gross</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Monthly FBR Tax</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual FBR Tax (Eff.)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual EOBI</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Monthly Take-Home</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 50,000</td>
              <td className="p-3">PKR 600,000</td>
              <td className="p-3">PKR 0</td>
              <td className="p-3">PKR 0 (0.0%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 49,593</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 100,000</td>
              <td className="p-3">PKR 1,200,000</td>
              <td className="p-3">PKR 500</td>
              <td className="p-3">PKR 6,000 (0.5%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 99,093</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 150,000</td>
              <td className="p-3">PKR 1,800,000</td>
              <td className="p-3">PKR 6,000</td>
              <td className="p-3">PKR 72,000 (4.0%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 143,593</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 200,000</td>
              <td className="p-3">PKR 2,400,000</td>
              <td className="p-3">PKR 13,000</td>
              <td className="p-3">PKR 156,000 (6.5%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 186,593</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 250,000</td>
              <td className="p-3">PKR 3,000,000</td>
              <td className="p-3">PKR 23,000</td>
              <td className="p-3">PKR 276,000 (9.2%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 226,593</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 500,000</td>
              <td className="p-3">PKR 6,000,000</td>
              <td className="p-3">PKR 92,000</td>
              <td className="p-3">PKR 1,104,000 (18.4%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 407,593</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">PKR 1,000,000</td>
              <td className="p-3">PKR 12,000,000</td>
              <td className="p-3">PKR 264,500</td>
              <td className="p-3">PKR 3,174,000 (26.45%)</td>
              <td className="p-3">PKR 4,884</td>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">PKR 735,093</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #2: Reverse Net-to-Gross Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver in PKR for Job Offers
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a job offer in Lahore, Karachi, or Islamabad usually starts with the monthly
        take-home figure you need in your bank account. Instead of guessing gross numbers by trial
        and error, our built-in <strong>reverse salary calculator for Pakistan</strong> solves{' '}
        <strong>gross salary from net salary</strong> automatically across FY 2026–27 FBR slabs,
        EOBI, Clause 139 medical allowance, and Zakat/PF deductions.
      </p>
      <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-sm text-slate-700 dark:text-slate-300 mb-6 space-y-1.5">
        <div className="font-bold text-slate-900 dark:text-slate-100">
          Worked Reverse Net-to-Gross Example (FY 2026–27)
        </div>
        <p className="m-0 text-xs sm:text-sm leading-relaxed">
          Suppose you want <strong>PKR 200,000/month (PKR 2,400,000/year) net take-home pay</strong>{' '}
          with standard ICT EOBI (PKR 407/month) and no Clause 139 medical exemption. The{' '}
          <strong>net-to-gross salary calculator</strong> solves for a required gross package of{' '}
          <strong>PKR 216,759/month (PKR 2,601,105/year)</strong>: FBR income tax is PKR
          196,221/year (PKR 16,352/month) and employee EOBI is PKR 4,884/year (PKR 407/month),
          leaving exactly PKR 2,400,000/year net. Click <em>Apply Gross</em> in the solver to load
          the full slab audit immediately.
        </p>
      </div>

      {/* H2 #3: Clause 139 Medical Allowance & Section 60 Zakat / PF */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Clause 139 Medical Allowance (10%) &amp; Section 60 Zakat / PF Deductions
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Two legitimate payroll reliefs can significantly reduce your monthly FBR withholding when
        your compensation package is structured properly:
      </p>
      <ul className="list-disc pl-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>10% Tax-Exempt Medical Allowance (Clause 139, Part I, Second Schedule):</strong>{' '}
          When your employment contract pays a cash medical allowance and your employer does not
          separately provide free medical or hospitalization reimbursement, up to{' '}
          <strong>10% of basic salary</strong> is exempt from FBR tax. Because gross pay equals
          basic salary plus the 10% medical allowance (1.1x basic), enabling our{' '}
          <strong>Pakistan salary calculator with medical allowance</strong> toggle exempts 1/11th
          of gross and displays your live annual and monthly tax savings. On a{' '}
          <strong>PKR 250,000/month (PKR 3,000,000/year)</strong> salary in the 20% slab, Clause
          139 exempts PKR 272,727/year and cuts FBR tax from PKR 276,000 to PKR 221,455 — saving{' '}
          <strong>PKR 54,545/year (PKR 4,545/month)</strong>.
        </li>
        <li>
          <strong>Section 60 Zakat &amp; Recognized Provident Fund Deduction:</strong> Under{' '}
          <strong>Section 60 of the Income Tax Ordinance 2001</strong>, Zakat paid under the Zakat
          and Ushr Ordinance 1980 is a deductible allowance that directly reduces taxable income.
          Entering an eligible Zakat or deductible fund amount in the{' '}
          <strong>Zakat / Provident Fund</strong> drawer lowers tax at your marginal slab rate: on a{' '}
          <strong>PKR 2,400,000/year</strong> salary (20% marginal slab), a PKR 120,000 deduction
          saves <strong>PKR 24,000/year</strong> in FBR tax, and a PKR 200,000 deduction saves{' '}
          <strong>PKR 40,000/year</strong>.
        </li>
      </ul>

      {/* H2 #4: FY 2026-27 EOBI Contributions & Employer CTC */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        FY 2026–27 EOBI Contributions (ICT, Sindh, Punjab &amp; KP) &amp; Employer CTC
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Under the Employees&apos; Old-Age Benefits Act, covered employers (generally 5+ employees)
        contribute <strong>5% employer</strong> and deduct <strong>1% employee</strong> on the
        notified statutory minimum wage — not on actual gross salary. Effective{' '}
        <strong>1 July 2026</strong>, EOBI Circular No. 01/2026-27 updated the federal/ICT
        minimum wage floor to <strong>PKR 40,700/month</strong> (replacing the legacy PKR 37,000
        floor), while provincial minimum wages vary by jurisdiction. Use the{' '}
        <strong>EOBI contribution calculator</strong> selector above to match your payroll office:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[600px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Jurisdiction / Basis</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Min Wage Base</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Employee (1%)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Employer (5%)</th>
              <th className="p-3 border-b border-slate-200 dark:border-slate-800">Annual Employer EOBI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr className="bg-emerald-50/40 dark:bg-emerald-950/20">
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">ICT / Federal National Circular (Default)</td>
              <td className="p-3">PKR 40,700 / mo</td>
              <td className="p-3 font-semibold">PKR 407 / mo</td>
              <td className="p-3 font-semibold">PKR 2,035 / mo</td>
              <td className="p-3">PKR 24,420 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Sindh Minimum Wage</td>
              <td className="p-3">PKR 43,000 / mo</td>
              <td className="p-3">PKR 430 / mo</td>
              <td className="p-3">PKR 2,150 / mo</td>
              <td className="p-3">PKR 25,800 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Punjab &amp; KP Minimum Wage</td>
              <td className="p-3">PKR 40,000 / mo</td>
              <td className="p-3">PKR 400 / mo</td>
              <td className="p-3">PKR 2,000 / mo</td>
              <td className="p-3">PKR 24,000 / yr</td>
            </tr>
            <tr>
              <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">Balochistan Minimum Wage</td>
              <td className="p-3">PKR 37,000 / mo</td>
              <td className="p-3">PKR 370 / mo</td>
              <td className="p-3">PKR 1,850 / mo</td>
              <td className="p-3">PKR 22,200 / yr</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        For founders and HR teams estimating <strong>Pakistan employer payroll cost (CTC)</strong>,
        the Statutory Reconciliation Ledger adds the 5% employer EOBI share on top of contractual
        gross salary (for example, PKR 250,000/month gross + PKR 2,035 employer EOBI ={' '}
        <strong>PKR 252,035/month CTC</strong>). Note that provincial social security (PESSI/SESSI)
        and voluntary gratuity or provident fund matching are excluded from baseline CTC.
      </p>

      {/* H2 #5: Multi-Period Pay, CSV Export & Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Multi-Period Pay Normalization, CSV Export &amp; Competitor Comparison
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Most local tax portals only accept monthly or annual inputs. KivaroTools lets you enter
        compensation across <strong>6 input frequencies</strong> (Annual, Monthly, Biweekly,
        Weekly, Daily, or Hourly — ideal for hourly-to-annual net pay conversions) and renders a{' '}
        <strong>9-row Periodic Schedule</strong> plus one-click{' '}
        <strong>CSV payslip export</strong> (<code>pakistan-payslip-2026-2027.csv</code>) with
        zero signup.
      </p>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">Capability</th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools</th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">MyTaxCalculator.pk</th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">TaxCalc.pk</th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">Befiler / PakFiler</th>
              <th scope="col" className="p-3 border-b border-slate-200 dark:border-slate-800">Sonnets LLP / Native Teams</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">FY 2026–27 FBR 8 Slabs &amp; 0% Sec 4AB</th>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">Yes (verified slab audit)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">1 July 2026 EOBI &amp; Employer CTC</th>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">ICT ₨407 + Sindh / Punjab-KP / Balochistan + CTC</td>
              <td className="p-3">No EOBI or CTC</td>
              <td className="p-3">Employee EOBI only (no CTC)</td>
              <td className="p-3">No EOBI or CTC</td>
              <td className="p-3">ICT ₨407 + Employer EOBI</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">1-Click Clause 139 Medical (10%) &amp; Sec 60 Zakat/PF</th>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">Both built-in + live tax-saved readout</td>
              <td className="p-3">None</td>
              <td className="p-3">PF/VPS only (no 1-click Clause 139)</td>
              <td className="p-3">None</td>
              <td className="p-3">None</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Inline Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">Inline solver + 1-click Apply Gross</td>
              <td className="p-3">Separate page (no reliefs/EOBI)</td>
              <td className="p-3">Yes (no Clause 139/CTC)</td>
              <td className="p-3">Forward-only</td>
              <td className="p-3">Native Teams only (no Zakat/Medical)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">6 Inputs / 9-Period Table &amp; CSV Export</th>
              <td className="p-3 font-semibold text-emerald-700 dark:text-emerald-400">6 inputs, 9 rows, instant CSV</td>
              <td className="p-3">Monthly / Annual, email gate</td>
              <td className="p-3">PDF only (no CSV)</td>
              <td className="p-3">Monthly / Annual, no CSV</td>
              <td className="p-3">Sonnets Excel / Native Teams CTA</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #6: Statutory Scope, Exclusions & FAQs */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Scope, Exclusions &amp; Pakistan FBR Salary Tax FAQs (2026–27)
      </h2>

      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> <span className="font-mono">PK-FBR-2026.3</span>
        </div>
        <div>
          <strong>Source Authority:</strong> Federal Board of Revenue (FBR) &amp; Employees&apos;
          Old-Age Benefits Institution (EOBI)
        </div>
        <div>
          <strong>Active Tax Year:</strong> FY 2026–27 / Tax Year 2027 (1 July 2026 – 30 June 2027,
          Finance Act 2026)
        </div>
        <div>
          <strong>Last Verified:</strong> 1 December 2026 — if a new Finance Act takes effect on 1
          July and rates need updating,{' '}
          <a
            href={TAX_YEAR_UPDATE_MAILTO}
            className="text-blue-600 dark:text-blue-400 underline"
          >
            email {CONTACT_EMAIL}
          </a>{' '}
          or message us via{' '}
          <Link href="/contact" className="text-blue-600 dark:text-blue-400 underline">
            /contact
          </Link>
          .
        </div>
        <div>
          <strong>Documented Statutory Exclusions (Not Modeled Here):</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>
              Section 154A freelancer / IT export final tax regime (PSEB 0.25% / 1% on export
              proceeds)
            </li>
            <li>
              Non-salaried individual, sole-proprietor, and AOP business tax slabs (up to 45% + 10%
              surcharge)
            </li>
            <li>
              Provincial social security (PESSI / SESSI / ESSI) and Punjab/Sindh/KP professional
              taxes
            </li>
            <li>
              Section 61 charitable donation tax credits, educational credits, and Section 13
              company vehicle perquisites
            </li>
          </ul>
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-3 mb-6 not-prose">
        {PAKISTAN_SALARY_FAQS.map((faq, index) => (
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

      {/* Related Calculators & Verified Internal Links */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Related Salary &amp; Finance Calculators
        </h3>
        <div className="flex flex-wrap gap-2 text-xs not-prose">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline font-medium"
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
            href="/finance/salary-calculator/saudi-arabia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Saudi Arabia Salary Calculator (GOSI)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (PAYE)
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator (CRA)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS)
          </Link>
          <Link
            href="/finance/crypto-converter"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Crypto &amp; Currency Rates
          </Link>
          <Link
            href="/finance/invoice-generator"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Free Invoice Generator
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>YMYL Accuracy Disclaimer:</strong> This calculator provides FY 2026–27 FBR
        gross-to-net salary estimates for personal planning and offer comparison. Actual employer
        withholding under Section 149 may differ based on company benefit structures, adjustable
        withholding taxes, or individual filing status. It does not constitute formal legal,
        accounting, or tax advice.
      </div>
    </article>
  );
}