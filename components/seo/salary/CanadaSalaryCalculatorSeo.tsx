import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const CANADA_SALARY_FAQS: FaqItem[] = [
  {
    question: 'What are the 2026 CRA federal income tax brackets in Canada?',
    answer:
      'For the 2026 tax year, the lowest federal rate is 14.0% (down from 15.0% prior to mid-2025) on taxable income up to $58,523; 20.5% from $58,523.01 to $117,045; 26.0% from $117,045.01 to $181,440; 29.0% from $181,440.01 to $258,482; and 33.0% on taxable income over $258,482. Provincial or territorial tax applies on top of federal tax.',
  },
  {
    question: 'What is the 2026 CPP1 and CPP2 contribution limit?',
    answer:
      'In 2026, CPP1 applies at 5.95% on pensionable earnings between the $3,500 basic exemption and the $74,600 YMPE ceiling (max $4,230.45 each for employee and employer). CPP2 applies at 4.00% on earnings between $74,600 and the $85,000 YAMPE ceiling (max $416.00 each), for a combined 2026 CPP maximum of $4,646.45.',
  },
  {
    question: 'What is the 2026 Employment Insurance (EI) maximum in Canada vs. Quebec?',
    answer:
      'Outside Quebec, the 2026 employee EI rate is 1.63% up to $68,900 Maximum Insurable Earnings (max $1,123.07 employee; employer pays 1.4x = 2.282%, max $1,572.30). In Quebec, the 2026 employee EI rate is 1.30% (max $895.70; employer 1.82%, max $1,253.98) because maternity and parental benefits are funded separately through QPIP.',
  },
  {
    question: 'How much is a $60,000 ($60k) salary after tax in Ontario in 2026?',
    answer:
      'On a $60,000 gross salary in Ontario for 2026 (single filer, no RRSP deduction), estimated take-home pay is $47,339.75 per year ($3,944.98/month or $1,820.76 biweekly) after $5,338.30 federal tax, $2,982.20 Ontario tax (including $600 Ontario Health Premium), $3,361.75 CPP1, and $978.00 EI.',
  },
  {
    question: 'How does the Reverse Net-to-Gross salary solver work for Canadian job offers?',
    answer:
      'Enter your target monthly or annual take-home pay inside the Reverse Net-to-Gross Solver below the results ledger. The calculator runs 60 iterations of binary search across 2026 CRA federal brackets, your selected province or territory, CPP1/CPP2 (or QPP/QPIP), and EI ceilings to find the exact gross salary required—for example, $5,000/month net in Ontario requires $79,551.91 gross.',
  },
  {
    question: 'How do Ontario Surtax and the Ontario Health Premium affect take-home pay?',
    answer:
      'In 2026, Ontario adds a 20% surtax on basic Ontario provincial tax above $5,818 plus an additional 36% above $7,446, pushing Ontario’s top effective provincial rate from 13.16% to 20.53% (53.53% combined with federal). Separately, the Ontario Health Premium adds $0 to $900 per year in tiers starting above $20,000 of taxable income ($750 between $72,600 and $200,000).',
  },
  {
    question: 'How does Quebec payroll differ from the rest of Canada in 2026?',
    answer:
      'Quebec employees receive a 16.5% Federal Tax Abatement on basic federal tax, pay Revenu Québec provincial brackets (14% to 25.75% with an $18,952 BPA), contribute to QPP1 at 6.30% (cut from 6.40% in 2025; max $4,479.30) plus QPP2 at 4.00% (max $416.00), pay lower Quebec EI (1.30%, max $895.70), and pay QPIP (0.430% employee / 0.602% employer up to $103,000).',
  },
  {
    question: 'Do RRSP, FHSA, or RPP contributions reduce CPP and EI deductions?',
    answer:
      'No. RRSP, FHSA, and RPP deductions lower your federal and provincial taxable income—saving tax at your combined marginal rate—but CPP1/CPP2 (or QPP1/QPP2), EI, and QPIP are still calculated on your gross employment earnings. On $100,000 in Ontario, a $10,000 RRSP contribution saves $2,990.79 in income tax while CPP1, CPP2, and EI remain $5,769.52.',
  },
  {
    question: 'What is the difference between biweekly (26) and semi-monthly (24) paycheques in Canada?',
    answer:
      'Biweekly payroll splits your annual salary into 26 paycheques (every two weeks, creating two "three-paycheque months" each year), while semi-monthly payroll splits it into 24 equal paycheques (typically on the 1st and 15th). Your annual tax and net pay are identical, but each semi-monthly paycheque is 8.33% larger than a biweekly paycheque.',
  },
  {
    question: 'How do I convert an hourly wage to annual salary in Canada?',
    answer:
      'Select "Hourly" in the Pay Frequency bar and enter your hourly rate. The calculator annualizes your pay using the standard 2,080 working hours per year (40 hours/week × 52 weeks) and applies full 2026 CRA federal, provincial, CPP1/CPP2, and EI rules.',
  },
  {
    question: 'What employer payroll costs are included in Total Employer Cost (CTC)?',
    answer:
      'The Employer Statutory Payroll Contributions breakdown shows Employer CPP1 (5.95% matching) or QPP1 (6.30%), Employer CPP2/QPP2 (4.00% matching), Employer EI (1.4x employee rate: 2.282% outside Quebec or 1.82% in Quebec), and Employer QPIP (0.602% in Quebec). Employer-specific levies like Ontario EHT, WSIB, Quebec HSF, and CNESST vary by company payroll size and industry and are excluded.',
  },
  {
    question: 'Can I export my 2026 Canada payslip breakdown to CSV without creating an account?',
    answer:
      'Yes. Click "Export CSV Payslip" inside the Annual Payroll Waterfall Ledger to download an RFC-4180 CSV file with per-period and annualized gross pay, federal and provincial tax, CPP1/CPP2, EI, QPIP, net pay, and employer CTC. Everything runs 100% locally in your browser with zero sign-up or server uploads.',
  },
];

export default function CanadaSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CANADA_SALARY_FAQS.map((faq) => ({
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
      {/* Visible-Matched FAQPage JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Section 1: 2026 CRA Federal & Provincial Income Tax Brackets */}
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
        2026 CRA Federal (14%–33%) &amp; Provincial Income Tax Brackets
      </h2>
      <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>Canada salary calculator for 2026</strong> estimates your gross-to-net take-home
        pay across all 13 provinces and territories using current Canada Revenue Agency (CRA) and
        Revenu Québec payroll schedules. For 2026, Canada&apos;s federal tax cut lowered the bottom
        federal bracket to <strong>14.0%</strong> on the first $58,523 of taxable income, while the
        Federal Basic Personal Amount (BPA) rose to <strong>$16,452</strong> (phasing down to $14,829
        between $181,440 and $258,482) alongside the <strong>$1,501</strong> Canada Employment Amount.
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[540px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Federal Bracket</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Taxable Income Range (CAD)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Federal Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">QC Effective Rate (−16.5% Abatement)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 1 (2026 Tax Cut)</td>
              <td className="p-3">$0 – $58,523</td>
              <td className="p-3 font-semibold">14.00%</td>
              <td className="p-3">11.69%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 2</td>
              <td className="p-3">$58,523.01 – $117,045</td>
              <td className="p-3 font-semibold">20.50%</td>
              <td className="p-3">17.12%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 3</td>
              <td className="p-3">$117,045.01 – $181,440</td>
              <td className="p-3 font-semibold">26.00%</td>
              <td className="p-3">21.71%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 4</td>
              <td className="p-3">$181,440.01 – $258,482</td>
              <td className="p-3 font-semibold">29.00%</td>
              <td className="p-3">24.22%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 5</td>
              <td className="p-3">Over $258,482</td>
              <td className="p-3 font-semibold">33.00%</td>
              <td className="p-3">27.56%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
        Every province and territory adds its own progressive brackets and Basic Personal Amount. In
        2026, <strong>Ontario</strong> uses 5 tiers (5.05%–13.16%, $12,989 BPA) plus its 20%/36%
        surtax and Ontario Health Premium ($0–$900); <strong>British Columbia</strong> starts at
        5.60% ($13,216 BPA); <strong>Alberta</strong> starts at 8.00% on the first $61,200 with
        Canada&apos;s highest provincial BPA ($22,769); and <strong>Quebec</strong> runs 14%–25.75%
        ($18,952 BPA) paired with the 16.5% federal tax abatement.
      </p>

      {/* Verified 2026 Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        2026 Canada Take-Home Pay Examples (Ontario &amp; Cross-Province)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Every figure below is verified directly against our 2026 calculation engine for a single T4
        employee with no RRSP deduction, including CPP1, CPP2, EI, enhanced CPP tax deductions, and
        employer Cost to Company (CTC).
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Ontario Gross (2026)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Fed + ON Tax (incl. Surtax &amp; OHP)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">CPP1 + CPP2 + EI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net Pay</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Biweekly Net (26)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Marginal Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$60,000</td>
              <td className="p-3">C$8,320.50</td>
              <td className="p-3">C$4,339.75</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$47,339.75</td>
              <td className="p-3">C$1,820.76</td>
              <td className="p-3">29.65%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$85,000</td>
              <td className="p-3">C$15,551.06</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$63,679.42</td>
              <td className="p-3">C$2,449.21</td>
              <td className="p-3">29.65%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$100,000</td>
              <td className="p-3">C$20,024.35</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$74,206.13</td>
              <td className="p-3">C$2,854.08</td>
              <td className="p-3">31.48%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$150,000</td>
              <td className="p-3">C$39,910.59</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$104,319.89</td>
              <td className="p-3">C$4,012.30</td>
              <td className="p-3">43.41%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$200,000</td>
              <td className="p-3">C$62,952.21</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$131,278.27</td>
              <td className="p-3">C$5,049.16</td>
              <td className="p-3">47.97%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-6 mb-3">
        C$100,000 Salary After Tax Across Major Canadian Provinces (2026)
      </h3>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-4 not-prose">
        <table className="w-full min-w-[680px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Province</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Federal Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Provincial Tax</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">CPP/QPP + EI (+ QPIP)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Marginal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">British Columbia (BC)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$5,555.52</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$75,373.36</td>
              <td className="p-3">C$6,281.11</td>
              <td className="p-3">28.20%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Alberta (AB)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$6,470.38</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$74,458.50</td>
              <td className="p-3">C$6,204.88</td>
              <td className="p-3">30.50%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Ontario (ON)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$6,722.75</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$74,206.13</td>
              <td className="p-3">C$6,183.84</td>
              <td className="p-3">31.48%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Saskatchewan (SK)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$8,641.02</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$72,287.86</td>
              <td className="p-3">C$6,023.99</td>
              <td className="p-3">33.00%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Manitoba (MB)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$9,473.18</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$71,455.70</td>
              <td className="p-3">C$5,954.64</td>
              <td className="p-3">33.25%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Quebec (QC)</td>
              <td className="p-3">C$11,054.06</td>
              <td className="p-3">C$13,212.34</td>
              <td className="p-3">C$6,221.00</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$69,512.60</td>
              <td className="p-3">C$5,792.72</td>
              <td className="p-3">36.12%</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Nova Scotia (NS)</td>
              <td className="p-3">C$13,301.60</td>
              <td className="p-3">C$12,061.78</td>
              <td className="p-3">C$5,769.52</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">C$68,867.10</td>
              <td className="p-3">C$5,738.93</td>
              <td className="p-3">38.00%</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 2: Reverse Net-to-Gross Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver for Canadian Job Offers
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        Negotiating a Canadian salary or relocating to Toronto, Vancouver, Calgary, or Montreal? Use
        our built-in <strong>net to gross salary calculator for Canada</strong> (inside the Reverse
        Solver panel after entering any starting amount) to back-solve the exact contractual gross
        salary needed to clear a monthly take-home target—plus the employer&apos;s true payroll cost:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-4 not-prose">
        <table className="w-full min-w-[620px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Target Net Pay (2026)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Province</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Required Gross Salary</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Income Tax + CPP/EI</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer Total CTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$4,000 / mo (C$48,000/yr)</td>
              <td className="p-3">Ontario</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">C$61,026.50</td>
              <td className="p-3">C$13,026.51</td>
              <td className="p-3">C$65,841.95</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$5,000 / mo (C$60,000/yr)</td>
              <td className="p-3">Ontario</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">C$79,551.91</td>
              <td className="p-3">C$19,551.91</td>
              <td className="p-3">C$85,552.74</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$6,500 / mo (C$78,000/yr)</td>
              <td className="p-3">Ontario</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">C$105,536.88</td>
              <td className="p-3">C$27,536.88</td>
              <td className="p-3">C$111,755.63</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">C$5,000 / mo (C$60,000/yr)</td>
              <td className="p-3">Quebec</td>
              <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">C$85,020.16</td>
              <td className="p-3">C$25,020.17</td>
              <td className="p-3">C$91,681.26</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 3: 2026 CPP1, CPP2, EI & QPP/QPIP Caps */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        2026 CPP1 (C$74,600), CPP2 (C$85,000), EI (C$68,900) &amp; Quebec QPP/QPIP Caps
      </h2>
      <ul className="list-disc pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
        <li>
          <strong>CPP1 (Outside Quebec):</strong> 5.95% (4.95% base + 1.00% enhanced) on earnings
          between $3,500 and the <strong>$74,600 YMPE</strong> — max <strong>$4,230.45</strong>{' '}
          employee and $4,230.45 employer.
        </li>
        <li>
          <strong>CPP2 / QPP2 Second Ceiling:</strong> 4.00% on earnings between $74,600 and the{' '}
          <strong>$85,000 YAMPE</strong> — max <strong>$416.00</strong> employee and $416.00 employer
          (combined 2026 CPP maximum: <strong>$4,646.45</strong>).
        </li>
        <li>
          <strong>Employment Insurance (EI):</strong> 1.63% up to <strong>$68,900 MIE</strong> outside
          Quebec (max <strong>$1,123.07</strong> employee; 1.4× employer = 2.282%, max{' '}
          <strong>$1,572.30</strong>). In Quebec, EI is reduced to <strong>1.30%</strong> (max
          $895.70 employee; 1.82% employer = $1,253.98).
        </li>
        <li>
          <strong>Quebec Pension Plan (QPP1) &amp; QPIP:</strong> For 2026, QPP1 was reduced to{' '}
          <strong>6.30%</strong> (5.30% base + 1.00% enhanced, max $4,479.30 each) and QPIP applies at{' '}
          <strong>0.430%</strong> employee (max $442.90) and <strong>0.602%</strong> employer (max
          $620.06) up to $103,000.
        </li>
      </ul>

      {/* Section 4: RRSP, FHSA & RPP Pre-Tax Deductions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        How RRSP, FHSA &amp; RPP Deductions Reduce Tax (Not CPP/EI)
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Contributing to an <strong>RRSP</strong> (2026 ceiling: 18% of prior-year earned income up to
        $33,810), a <strong>First Home Savings Account (FHSA)</strong> ($8,000/year), or an employer{' '}
        <strong>RPP</strong> reduces your federal and provincial taxable income—generating immediate
        tax relief at your combined marginal rate. However, CRA rules still calculate CPP1, CPP2, EI,
        and QPIP on your full gross employment income.
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
        <strong>Verified Ontario Example:</strong> On a C$100,000 salary in 2026, contributing{' '}
        <strong>C$10,000 to an RRSP</strong> lowers combined federal and Ontario income tax from{' '}
        <strong>C$20,024.35</strong> to <strong>C$17,033.56</strong>—saving{' '}
        <strong>C$2,990.79</strong> in tax—while CPP1 ($4,230.45), CPP2 ($416.00), and EI ($1,123.07)
        remain unchanged at C$5,769.52.
      </p>

      {/* Section 5: Biweekly vs Semi-Monthly, Employer CTC & Competitor Comparison */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Biweekly (26) vs. Semi-Monthly (24) Paycheques, Employer CTC &amp; Competitor Comparison
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
        Use this <strong>Canada paycheck calculator</strong> to switch seamlessly across <strong>Annual, Monthly (12), Semi-Monthly (24), Biweekly (26),
          Weekly (52), Daily (260), and Hourly (2,080 hrs)</strong> pay schedules, inspect split
        employer payroll costs (Employer CPP1/CPP2 + 1.4× EI + QPIP), and download an RFC-4180 CSV
        payslip. Here is how KivaroTools compares against leading Canadian payroll and tax calculators
        in 2026:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[720px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Capability</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (2026)</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">CRA PDOC</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Wealthsimple Tax</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">SalaryAfterTax CA</th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800">Collage HR / QuickBooks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">2026 14% Federal + All 13 Jurisdictions</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (incl. ON Surtax/OHP &amp; QC Abatement)</td>
              <td className="p-3">Yes (excl. QC provincial)</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes (payroll focus)</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">CPP1 + CPP2 ($85k) &amp; QPP/QPIP</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes (CPP2 + 6.30% QPP + QPIP)</td>
              <td className="p-3">Yes (CPP2)</td>
              <td className="p-3">Annual summary</td>
              <td className="p-3">Yes</td>
              <td className="p-3">Yes</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Reverse Net-to-Gross Solver</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Built-in 60-iteration solver</td>
              <td className="p-3">No</td>
              <td className="p-3">No</td>
              <td className="p-3">Separate page</td>
              <td className="p-3">No</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">Split Employer CTC (CPP1/2 + 1.4× EI + QPIP)</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">Yes, itemized per line</td>
              <td className="p-3">Per-paycheck only</td>
              <td className="p-3">Employee only</td>
              <td className="p-3">Employee only</td>
              <td className="p-3">Basic employer view</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">CSV Payslip Export &amp; Local Privacy</th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">1-click CSV, 100% in-browser</td>
              <td className="p-3">PDF print, server-side</td>
              <td className="p-3">No CSV, account upsell</td>
              <td className="p-3">No CSV</td>
              <td className="p-3">Lead-gen / signup gate</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 6: Scope Guardrails & FAQs */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-3 text-slate-900 dark:text-white">
        Provincial Nuances, Scope Guardrails &amp; 2026 Canada Payroll FAQs
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> CA-CRA-2026.3 (Verified 2026-11-30)
        </div>
        <div>
          <strong>Statutory Authorities:</strong> Canada Revenue Agency (CRA) 2026 Tax Rates &amp;
          T4032 Payroll Deductions Tables; Revenu Québec 2026 Source Deductions Schedule.
        </div>
        <div>
          <strong>Scope Guardrails:</strong> Models salaried and hourly T4 employment income for tax
          year 2026. Employer-specific payroll health taxes (Ontario EHT, WSIB, Quebec HSF/CNESST,
          BC EHT), dividend/capital-gains tax, self-employed dual CPP/QPP, and optional TD1 credits
          beyond BPA and the Canada Employment Amount are outside scope.
        </div>
      </div>

      <div className="space-y-3 mb-6 not-prose">
        {CANADA_SALARY_FAQS.map((faq, index) => (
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

      {/* Related Calculators & Verified Internal Links */}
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
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            US Salary Calculator (IRS/FICA)
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (PAYE/NI)
          </Link>
          <Link
            href="/finance/salary-calculator/australia"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Australia Salary Calculator (ATO)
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
            Compound Interest &amp; RRSP Growth
          </Link>
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Flag a CRA Rate Update
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides annualized 2026 T4 employment estimates
        for personal budgeting and offer comparison. Actual payroll withholding can differ due to
        mid-year salary changes, taxable benefits, TD1 personal credit elections, or provincial health
        levies. It does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}