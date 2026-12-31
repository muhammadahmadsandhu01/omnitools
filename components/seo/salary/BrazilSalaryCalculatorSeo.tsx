import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const BRAZIL_SALARY_FAQS: FaqItem[] = [
  {
    question: 'Who is exempt from Brazil income tax (IRPF) in 2026 under Lei nº 15.270/2025?',
    answer:
      'Effective 1 January 2026 under Lei nº 15.270/2025, employees with monthly taxable gross income up to R$ 5,000.00 receive a monthly IRPF reduction of up to R$ 312.89, bringing their monthly IRRF withholding to R$ 0.00. Salaries between R$ 5,000.01 and R$ 7,350.00/month receive a linear taper reduction equal to R$ 978.62 − (0.133145 × monthly gross). Above R$ 7,350.00/month, the standard 2026 progressive table applies with no additional reduction.',
  },
  {
    question: 'How is progressive INSS calculated in Brazil for 2026?',
    answer:
      'Under Portaria Interministerial MPS/MF nº 13/2026, employee INSS is calculated progressively across four slices: 7.5% up to R$ 1,621.00, 9% from R$ 1,621.01 to R$ 2,902.84, 12% from R$ 2,902.85 to R$ 4,354.27, and 14% from R$ 4,354.28 up to the 2026 statutory ceiling (Teto) of R$ 8,475.55/month. The maximum employee INSS withholding in 2026 is R$ 988.09/month (R$ 11,857.08/year).',
  },
  {
    question: 'How does the 2026 Desconto Simplificado (R$ 607.20/month) work?',
    answer:
      'Receita Federal allows salaried CLT workers to deduct either their actual legal deductions (such as progressive INSS and eligible PGBL contributions) or the flat 2026 Desconto Simplificado of R$ 607.20/month (25% of the R$ 2,428.80 exempt threshold, or R$ 7,286.40/year)—whichever produces a lower IRPF base. This calculator automatically selects the larger deduction.',
  },
  {
    question: 'How does the Reverse Net-to-Gross Salary Solver work for Brazil?',
    answer:
      'After running any gross calculation, open the Reverse Net-to-Gross Target Solver in the analysis toolbar and enter your desired monthly or annual net take-home pay in BRL. The solver runs an iterative search against the exact 2026 INSS, Lei 15.270/2025 IRPF, and PGBL rules to find the required gross CLT salary—for example, R$ 8,000.00/month net requires R$ 10,769.15/month gross.',
  },
  {
    question: 'Is the 8% FGTS deducted from the employee salary, and what is the 35.8% employer CLT cost?',
    answer:
      'No. Under Brazilian CLT labor law, the 8% FGTS severance deposit is paid entirely by the employer into a linked Caixa Econômica Federal account and is never subtracted from your paycheck. Standard CLT employer statutory charges total 35.8% on top of gross salary: 20% Employer INSS (INSS Patronal) + 8% FGTS + 5.8% Terceiros (Sistema S) + 2% RAT.',
  },
  {
    question: 'How does the 12% PGBL private pension deduction affect IRPF, INSS, and employer cost?',
    answer:
      'Contributions to a PGBL (Plano Gerador de Benefício Livre) plan are deductible from your IRPF taxable base up to 12% of your annual gross taxable income (when filing the complete declaration). PGBL lowers IRPF income tax only—it never reduces Employee INSS or Employer CLT statutory contributions. At R$ 120,000/year gross, contributing R$ 12,000 to PGBL cuts annual IRPF by R$ 3,300.00 (27.5% marginal rate) while leaving INSS and employer cost unchanged.',
  },
  {
    question: 'Which pay frequencies and export formats does this Brazil salary calculator support?',
    answer:
      'You can enter your salary across 6 input frequencies—Annual, Monthly, Biweekly (26/yr), Weekly (52/yr), Daily (260 working days), and Hourly (2,080 hours)—and inspect a multi-period breakdown matrix (Semi-Annual, Quarterly, Monthly, Semi-Monthly, Bi-Weekly, Weekly, and Hourly). You can also download a local CSV payslip breakdown (brazil-payslip-2026.csv) with per-period and annualized figures.',
  },
  {
    question: 'What is excluded from this standard 2026 Brazil CLT salary model?',
    answer:
      'This calculator models standard annualized CLT monthly payroll withholding (IRPF, progressive INSS, optional PGBL up to 12%, and 35.8% employer CLT cost). It does not model 13th salary (13º Salário), 1/3 vacation bonus (Férias), per-dependent monthly IRPF deductions (R$ 189.59/mo), Vale-Transporte or Vale-Refeição co-pays, or PJ (Pessoa Jurídica) contractor tax regimes.',
  },
];

export default function BrazilSalaryCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: BRAZIL_SALARY_FAQS.map((faq) => ({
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
      {/* FAQ Schema (Synced 1:1 with Visible FAQ Accordion Below) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Intro */}
      <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
        This <strong>Brazil CLT salary calculator for 2026</strong> works as a complete <strong>Brazil gross-to-net salary calculator</strong> and <strong>Brazil take-home pay calculator</strong> in Brazilian Reais (BRL) using the enacted{' '}
        <a
          href="https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Receita Federal Lei nº 15.270/2025
        </a>{' '}
        monthly IRPF exemption and taper, the 2026 progressive IRPF table (Lei nº 15.191/2025), and the{' '}
        <a
          href="https://www.in.gov.br/en/web/dou/-/portaria-interministerial-mps/mf-n-13-de-9-de-janeiro-de-2026"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          Portaria Interministerial MPS/MF nº 13/2026
        </a>{' '}
        progressive INSS schedule. Built for international hires, remote employees, HR teams, and employers budgeting in English, it includes a reverse net-to-gross salary solver, 12% PGBL pension deduction modeling, 35.8% employer payroll cost calculation, and one-click CSV payslip export.
      </p>

      {/* H2 #1: 2026 IRPF & Lei 15.270/2025 */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        How 2026 Brazil IRPF Exemption (Lei nº 15.270/2025) &amp; Progressive Brackets Work
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        As an updated <strong>Brazil income tax calculator for 2026</strong>, this tool follows the exact two-step IRPF / IRRF withholding process published by Receita Federal:
      </p>
      <ol className="list-decimal pl-6 space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-5">
        <li>
          <strong>Determine the Monthly IRPF Base:</strong> Subtract whichever is larger—your actual legal deductions (Employee INSS + eligible monthly PGBL share) or the 2026 <em>Desconto Simplificado</em> of <strong>R$ 607.20/month</strong> (25% of R$ 2,428.80)—from your gross monthly salary.
        </li>
        <li>
          <strong>Apply the 5-Tier Ordinary IRPF Table &amp; Lei nº 15.270/2025 Reduction:</strong> Compute ordinary IRRF using the 2026 progressive brackets below, then apply the Lei nº 15.270/2025 monthly reduction based on your <em>gross monthly taxable income</em> (before deductions):
          <ul className="list-disc pl-5 mt-1.5 space-y-1">
            <li>
              <strong>Up to R$ 5,000.00/month gross:</strong> Reduction of up to <strong>R$ 312.89/month</strong>, reducing final IRRF to <strong>R$ 0.00</strong> (100% IRPF exempt).
            </li>
            <li>
              <strong>R$ 5,000.01 to R$ 7,350.00/month gross:</strong> Linear taper reduction equal to{' '}
              <code>R$ 978.62 − (0.133145 × monthly gross)</code>, capped at the ordinary tax due.
            </li>
            <li>
              <strong>Above R$ 7,350.00/month gross:</strong> No Lei 15.270 reduction applies; the standard 2026 progressive table determines full IRRF.
            </li>
          </ul>
        </li>
      </ol>

      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[580px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">IRPF Tier</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly IRPF Base (BRL)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Parcel to Deduct (BRL)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 1</td>
              <td className="p-3">Up to R$ 2,428.80</td>
              <td className="p-3 font-semibold">0.0%</td>
              <td className="p-3">R$ 0.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 2</td>
              <td className="p-3">R$ 2,428.81 – R$ 2,826.65</td>
              <td className="p-3 font-semibold">7.5%</td>
              <td className="p-3">R$ 182.16</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 3</td>
              <td className="p-3">R$ 2,826.66 – R$ 3,751.05</td>
              <td className="p-3 font-semibold">15.0%</td>
              <td className="p-3">R$ 394.16</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 4</td>
              <td className="p-3">R$ 3,751.06 – R$ 4,664.68</td>
              <td className="p-3 font-semibold">22.5%</td>
              <td className="p-3">R$ 675.49</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Tier 5</td>
              <td className="p-3">Above R$ 4,664.68</td>
              <td className="p-3 font-semibold">27.5%</td>
              <td className="p-3">R$ 908.73</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #2: 2026 Progressive INSS */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        2026 Progressive INSS Tiers &amp; R$ 8,475.55 Statutory Ceiling
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Employee social security (INSS) in Brazil is progressive: each slice of your monthly gross salary is taxed only at its own tier rate up to the 2026 statutory contribution ceiling (<em>Teto do INSS</em>) of <strong>R$ 8,475.55/month</strong> set by Portaria Interministerial MPS/MF nº 13/2026. Earnings above R$ 8,475.55/month incur zero additional employee INSS, capping your monthly deduction at <strong>R$ 988.09/month</strong> (<strong>R$ 11,857.08/year</strong>).
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-5 not-prose">
        <table className="w-full min-w-[580px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">INSS Slice</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">2026 Monthly Gross Range (BRL)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Tier Rate</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Max Contribution in Slice</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Slice 1</td>
              <td className="p-3">Up to R$ 1,621.00 (2026 minimum wage)</td>
              <td className="p-3 font-semibold">7.5%</td>
              <td className="p-3">R$ 121.58</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Slice 2</td>
              <td className="p-3">R$ 1,621.01 – R$ 2,902.84</td>
              <td className="p-3 font-semibold">9.0%</td>
              <td className="p-3">R$ 115.37</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Slice 3</td>
              <td className="p-3">R$ 2,902.85 – R$ 4,354.27</td>
              <td className="p-3 font-semibold">12.0%</td>
              <td className="p-3">R$ 174.17</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">Slice 4 (Cap)</td>
              <td className="p-3">R$ 4,354.28 – R$ 8,475.55</td>
              <td className="p-3 font-semibold">14.0%</td>
              <td className="p-3">R$ 576.98</td>
            </tr>
            <tr className="bg-slate-50/70 dark:bg-slate-900/50 font-semibold text-slate-900 dark:text-slate-100">
              <td colSpan={3} className="p-3">Maximum Monthly Employee INSS at R$ 8,475.55+</td>
              <td className="p-3">R$ 988.09 / mo (R$ 11,857.08 / yr)</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #3: Reverse Net-to-Gross Salary Solver */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Reverse Net-to-Gross Salary Solver (Target Take-Home BRL)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Negotiating a job offer around a specific monthly net paycheck is tricky in Brazil because INSS caps at R$ 8,475.55/month while Lei nº 15.270/2025 tapers between R$ 5,000 and R$ 7,350/month. Our built-in <strong>Brazil net-to-gross salary calculator</strong> solves backwards from your target take-home pay in BRL to find the exact contractual gross salary required—and lets you apply that gross salary back into the main ledger with one click.
      </p>
      <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 text-sm text-slate-700 dark:text-slate-300 mb-6 not-prose">
        <strong>Verified 2026 Reverse Example:</strong> To take home exactly <strong>R$ 8,000.00/month</strong> net (R$ 96,000.00/year) with no PGBL deduction, you need a contractual CLT gross salary of <strong>R$ 10,769.15/month</strong> (<strong>R$ 129,229.80/year</strong>)—with R$ 988.09/month capped INSS and R$ 1,781.06/month IRRF.
      </div>

      {/* H2 #4: Employer CLT Payroll Cost & PGBL */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Brazil Employer CLT Payroll Cost (35.8%: INSS, FGTS, Terceiros &amp; RAT) &amp; PGBL (12%)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        For founders, HR teams, and international companies using this <strong>Brazil employer cost calculator</strong> to budget total payroll cost of employment (CTC) in Brazil, standard CLT employer payroll contributions add <strong>35.8%</strong> on top of contractual gross salary (paid by the employer, never deducted from the employee&apos;s net pay):
      </p>
      <ul className="list-disc pl-6 space-y-1.5 text-sm text-slate-600 dark:text-slate-400 mb-4">
        <li>
          <strong>Employer INSS (INSS Patronal — 20.0%):</strong> Uncapped employer social security contribution on gross CLT payroll.
        </li>
        <li>
          <strong>FGTS Severance Fund (8.0%):</strong> Monthly employer deposit into the employee&apos;s linked Caixa Econômica Federal account.
        </li>
        <li>
          <strong>Terceiros / Sistema S (5.8%):</strong> Statutory third-party social training and industry fund levies.
        </li>
        <li>
          <strong>RAT / Occupational Risk Insurance (2.0%):</strong> Standard middle-tier workplace accident insurance rate (actual company rates vary between 1% and 3% by CNAE risk class).
        </li>
      </ul>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6">
        <strong>Brazil PGBL Tax Deduction Calculator (Previdência Privada — up to 12%):</strong> Entering an optional annual PGBL contribution reduces your IRPF taxable base up to 12% of annual gross taxable income, while leaving both Employee INSS and the 35.8% Employer CLT cost unchanged. For example, on a <strong>R$ 120,000/year</strong> (R$ 10,000/mo) salary, contributing <strong>R$ 12,000/year</strong> to PGBL cuts annual IRPF from R$ 18,834.60 to <strong>R$ 15,534.60</strong>—saving <strong>R$ 3,300.00/year</strong> (27.5% marginal rate)—while Employee INSS stays R$ 11,857.08/year and Employer CLT Cost stays R$ 42,960.00/year.
      </p>

      {/* H2 #5: Verified 2026 Worked Examples */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Verified 2026 Brazil CLT Take-Home Pay Examples (R$ 4,000 – R$ 20,000/mo)
      </h2>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
        Every row below is computed directly with the 2026 ruleset (<code>BR-RFB-2026.2</code>) assuming standard CLT employment with zero PGBL contributions:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[740px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Gross Salary (Monthly / Annual)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual INSS</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual IRPF (2026)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Annual Net (CLT)</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Monthly Net</th>
              <th className="p-3 border border-slate-200 dark:border-slate-800">Employer CTC (35.8%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 4,000 / mo (R$ 48,000 / yr)</td>
              <td className="p-3">R$ 4,423.20</td>
              <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">R$ 0.00 (Exempt)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 43,576.80</td>
              <td className="p-3 font-semibold">R$ 3,631.40</td>
              <td className="p-3">R$ 65,184.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 5,000 / mo (R$ 60,000 / yr)</td>
              <td className="p-3">R$ 6,018.12</td>
              <td className="p-3 text-emerald-700 dark:text-emerald-400 font-semibold">R$ 0.00 (Exempt)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 53,981.88</td>
              <td className="p-3 font-semibold">R$ 4,498.49</td>
              <td className="p-3">R$ 81,480.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 6,000 / mo (R$ 72,000 / yr)</td>
              <td className="p-3">R$ 7,698.12</td>
              <td className="p-3">R$ 4,621.20 (Tapered)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 59,680.68</td>
              <td className="p-3 font-semibold">R$ 4,973.39</td>
              <td className="p-3">R$ 97,776.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 7,000 / mo (R$ 84,000 / yr)</td>
              <td className="p-3">R$ 9,378.12</td>
              <td className="p-3">R$ 9,056.88 (Tapered)</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 65,565.00</td>
              <td className="p-3 font-semibold">R$ 5,463.75</td>
              <td className="p-3">R$ 114,072.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 8,475.55 / mo (INSS Cap)</td>
              <td className="p-3">R$ 11,857.08 (Cap)</td>
              <td className="p-3">R$ 13,803.84</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 76,045.68</td>
              <td className="p-3 font-semibold">R$ 6,337.14</td>
              <td className="p-3">R$ 138,117.56</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 10,000 / mo (R$ 120,000 / yr)</td>
              <td className="p-3">R$ 11,857.08 (Cap)</td>
              <td className="p-3">R$ 18,834.60</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 89,308.32</td>
              <td className="p-3 font-semibold">R$ 7,442.36</td>
              <td className="p-3">R$ 162,960.00</td>
            </tr>
            <tr>
              <td className="p-3 font-medium text-slate-900 dark:text-slate-100">R$ 20,000 / mo (R$ 240,000 / yr)</td>
              <td className="p-3">R$ 11,857.08 (Cap)</td>
              <td className="p-3">R$ 51,834.60</td>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">R$ 176,308.32</td>
              <td className="p-3 font-semibold">R$ 14,692.36</td>
              <td className="p-3">R$ 325,920.00</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* H2 #6: Competitor Comparison Table */}
      <h2
        id="competitor-comparison"
        className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white"
      >
        Brazil Salary Calculator Comparison: KivaroTools vs. Top Competitors
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
        How KivaroTools compares against widely used English and Brazilian payroll calculators across 2026 statutory coverage, reverse net-to-gross solving, employer CLT cost transparency, and export tools:
      </p>
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm my-6 not-prose">
        <table className="w-full min-w-[700px] text-left text-sm border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold">
            <tr>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                Feature / 2026 Statutory Rule
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">
                KivaroTools (Free)
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                CalculoSalarial
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                NNRoad / Native Teams
              </th>
              <th scope="col" className="p-3 border border-slate-200 dark:border-slate-800 whitespace-nowrap">
                iCalculator BR
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                2026 Lei 15.270 (R$ 5k Exempt &amp; R$ 7,350 Taper)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Built-in + R$ 607.20 Desconto Simplificado
              </td>
              <td className="p-3">Portuguese UI</td>
              <td className="p-3">Varies / often EOR estimate</td>
              <td className="p-3">Standard table focus</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                5-Tier IRPF Bracket Audit &amp; 2026 INSS Cap
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Full 5-tier IRPF audit + R$ 8,475.55 INSS cap
              </td>
              <td className="p-3">Summary totals</td>
              <td className="p-3">Summary totals</td>
              <td className="p-3">Annual summary</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Employer CLT Cost (35.8% Breakdown)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                20% INSS + 8% FGTS + 5.8% Terceiros + 2% RAT
              </td>
              <td className="p-3">Employee focus</td>
              <td className="p-3">Employer EOR quotes</td>
              <td className="p-3">Basic employer view</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Reverse Net-to-Gross Solver &amp; PGBL (12%)
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                Built-in reverse solver + 12% PGBL drawer
              </td>
              <td className="p-3">Gross-to-net only</td>
              <td className="p-3">Limited / lead-gated</td>
              <td className="p-3">Gross-to-net primary</td>
            </tr>
            <tr>
              <th scope="row" className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                Pay Periods, CSV Export &amp; Access
              </th>
              <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                6 input periods + 7-row matrix + CSV export (no signup)
              </td>
              <td className="p-3">Monthly focus</td>
              <td className="p-3">Often email-gated</td>
              <td className="p-3">Web table view</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Statutory Provenance */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Statutory Provenance &amp; Ruleset Details
      </h2>
      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 mb-6 space-y-2">
        <div>
          <strong>Ruleset Identifier:</strong> BR-RFB-2026.2
        </div>
        <div>
          <strong>Source Authority:</strong> Receita Federal do Brasil (RFB) &amp; Ministério da Previdência Social
        </div>
        <div>
          <strong>Active Tax Year:</strong> 2026 (1 January – 31 December 2026)
        </div>
        <div>
          <strong>Statutory Laws Applied:</strong> Lei nº 15.270/2025, Lei nº 15.191/2025, Portaria Interministerial MPS/MF nº 13/2026
        </div>
        <div>
          <strong>Last Verified:</strong> 2026-12-01
        </div>
        <div>
          <strong>Documented Scope Exclusions:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-xs">
            <li>13th salary (13º Salário) and 1/3 vacation bonus (Férias) separate payroll events</li>
            <li>Per-dependent monthly IRPF deduction (R$ 189.59/month per dependent)</li>
            <li>Vale-Transporte (up to 6% cap), Vale-Refeição co-pays, and medical/education deductions</li>
            <li>PJ (Pessoa Jurídica / Simples Nacional / Lucro Presumido) contractor taxation</li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-8 mb-4 text-slate-900 dark:text-white">
        Frequently Asked Questions (2026 Receita Federal &amp; CLT Rules)
      </h2>
      <div className="space-y-3 mb-6 not-prose">
        {BRAZIL_SALARY_FAQS.map((faq, index) => (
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
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Complementary Financial &amp; Global Salary Calculators
        </h4>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/finance/salary-calculator"
            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:underline"
          >
            Global Salary Calculator Hub
          </Link>
          <Link
            href="/finance/salary-calculator/mexico"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Mexico Salary Calculator (ISR)
          </Link>
          <Link
            href="/finance/salary-calculator/spain"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Spain Salary Calculator (IRPF)
          </Link>
          <Link
            href="/finance/salary-calculator/united-states"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            United States Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/united-kingdom"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            UK Salary Calculator (HMRC)
          </Link>
          <Link
            href="/finance/salary-calculator/germany"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Germany Salary Calculator
          </Link>
          <Link
            href="/finance/salary-calculator/canada"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Canada Salary Calculator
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
          <Link
            href="/contact"
            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:underline"
          >
            Report a Tax Year Update
          </Link>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
        <strong>Disclaimer:</strong> This calculator provides educational gross-to-net and employer payroll estimates under 2026 Receita Federal and INSS rules. Actual CLT payslips can differ based on dependents, union agreements, benefits in kind (Vale-Transporte, Vale-Refeição), RAT risk class, or annual IRPF adjustment filings. It does not constitute formal legal, accounting, or tax advice.
      </div>
    </article>
  );
}