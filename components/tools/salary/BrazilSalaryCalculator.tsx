'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  Info,
  CheckCircle2,
  ArrowRight,
  CalendarClock,
  RotateCcw,
} from 'lucide-react';
import {
  TaxBracketAudit,
  formatCurrency,
  formatPercent,
  FREQUENCY_FACTORS,
  PayFrequency,
} from '@/components/tools/SalaryCalculator';
import {
  SalaryPresetBar,
  SalaryInsightsAndExportSuite,
} from '@/components/tools/salary/shared/SalaryAnalysisToolbar';
import { CONTACT_EMAIL } from '@/config/site';

/* =========================================================================
   BRAZIL STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: Receita Federal do Brasil (RFB) & Previdência Social
   Governing Law:
   - Lei nº 15.270/2025 (2026 Monthly IRPF Exemption <= R$ 5,000 & Taper to R$ 7,350)
   - Lei nº 15.191/2025 (2026 Progressive IRPF Table & R$ 607.20 Desconto Simplificado)
   - Portaria Interministerial MPS/MF nº 13/2026 (2026 Progressive INSS Ceiling R$ 8,475.55)
   Ruleset: BR-RFB-2026.2
   ========================================================================= */

export const BR_2026_CONSTANTS = {
  taxYear: '2026',
  // Portaria Interministerial MPS/MF nº 13/2026 (effective 1 Jan 2026)
  inssTiers: {
    t1: 1621.0,
    t2: 2902.84,
    t3: 4354.27,
    t4: 8475.55,
  },
  // Lei nº 15.191/2025 ordinary monthly IRPF brackets
  irpfMonthlyBrackets: [
    { min: 0, max: 2428.8, rate: 0, deduction: 0 },
    { min: 2428.8, max: 2826.65, rate: 0.075, deduction: 182.16 },
    { min: 2826.65, max: 3751.05, rate: 0.15, deduction: 394.16 },
    { min: 3751.05, max: 4664.68, rate: 0.225, deduction: 675.49 },
    { min: 4664.68, max: null as number | null, rate: 0.275, deduction: 908.73 },
  ],
  // 25% of R$ 2,428.80 exempt limit
  simplifiedMonthlyDiscount: 607.2,
  // Lei nº 15.270/2025 monthly tax reduction (effective 1 Jan 2026)
  lei15270: {
    exemptGrossLimit: 5000.0,
    maxExemptReduction: 312.89,
    taperUpperGrossLimit: 7350.0,
    taperIntercept: 978.62,
    taperSlope: 0.133145,
  },
  // PGBL statutory annual deductibility cap (12% of annual gross taxable income)
  pgblMaxPercent: 0.12,
  // Employer statutory CLT burden: 20% INSS Patronal + 8% FGTS + 5.8% Terceiros + 2% RAT
  employerRates: {
    inssPatronal: 0.2,
    fgts: 0.08,
    terceiros: 0.058,
    rat: 0.02,
    total: 0.358,
  },
} as const;

export const METADATA = {
  code: 'BR',
  iso3: 'BRA',
  name: 'Brazil',
  flag: '🇧🇷',
  currency: 'BRL',
  symbol: 'R$',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'BR-RFB-2026.2',
  ruleVersion:
    '2026 IRPF (Lei nº 15.270/2025 & Lei nº 15.191/2025) + Progressive INSS (Portaria MPS/MF nº 13/2026) & CLT Employer Cost',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Receita Federal do Brasil (RFB) & Previdência Social',
  sources: [
    {
      authority: 'Receita Federal do Brasil (RFB)',
      title: 'Exemplos de Aplicação da Lei nº 15.270/2025 — Isenção até R$ 5.000 e Redução Gradual até R$ 7.350',
      url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-22',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Receita Federal do Brasil (RFB)',
      title: 'Tabela Progressiva Mensal do IRPF 2026 (Lei nº 15.191/2025 — Base R$ 2.428,80 & Desconto Simplificado R$ 607,20)',
      url: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-05-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Ministério da Previdência Social / Ministério da Fazenda',
      title: 'Portaria Interministerial MPS/MF nº 13/2026 — Tabela de Contribuição do INSS 2026 (Teto R$ 8.475,55)',
      url: 'https://www.in.gov.br/en/web/dou/-/portaria-interministerial-mps/mf-n-13-de-9-de-janeiro-de-2026',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-01-09',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 Receita Federal monthly progressive IRPF table (0%, 7.5%, 15%, 22.5%, 27.5% from R$ 2,428.80/mo with R$ 607.20/mo Desconto Simplificado) plus Lei nº 15.270/2025 monthly reduction (0% IRPF up to R$ 5,000/mo; linear taper R$ 978.62 − 0.133145 × gross from R$ 5,000.01 to R$ 7,350/mo). Progressive 2026 INSS (7.5%, 9%, 12%, 14%) capped at R$ 8,475.55/mo (max R$ 988.09/mo; R$ 11,857.08/yr). Optional annual PGBL deduction (up to 12% of gross) lowers IRPF only without reducing INSS or employer cost. Employer CLT cost: 20% Employer INSS + 8% FGTS + 5.8% Terceiros + 2% RAT = 35.8%.',
  knownExclusions: [
    '13th salary (13º Salário) and 1/3 vacation bonus (Férias) separate payroll events',
    'Per-dependent monthly IRPF deduction (R$ 189.59/month per dependent)',
    'Vale-Transporte (up to 6% cap), Vale-Refeição, medical, or private education deductions',
    'PJ (Pessoa Jurídica / Simples Nacional / Lucro Presumido) contractor taxation',
  ],
  disclaimerNote:
    '2026 Receita Federal IRPF (Lei nº 15.270/2025 & Lei nº 15.191/2025) and INSS progressive table (Portaria Interministerial MPS/MF nº 13/2026). Standard annualized CLT payroll model.',
  popular: true,
};

function round2(value: number): number {
  return Math.round((value + (value >= 0 ? 1e-10 : -1e-10)) * 100) / 100;
}

export interface BrazilEmployerBreakdown {
  inssPatronal: number;
  fgts: number;
  terceiros: number;
  rat: number;
  total: number;
}

export interface BrazilTaxCalculationResult {
  incomeTax: number;
  ordinaryIncomeTax: number;
  lei15270Reduction: number;
  employeeSocial: number;
  employerSocial: number;
  employerBreakdown: BrazilEmployerBreakdown;
  deductiblePgbl: number;
  usedSimplifiedDiscount: boolean;
  monthlyIrpfBase: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Brazil (BR) — 2026 Receita Federal IRPF (Lei 15.270/2025 + Lei 15.191/2025)
 * + Progressive INSS (Portaria Interministerial MPS/MF nº 13/2026)
 * + CLT Employer Statutory Cost (35.8%)
 *
 * IMPORTANT:
 * - `grossAnnual` must ALWAYS be the full contractual annual gross salary.
 * - `annualPgblDeduction` is capped at 12% of `grossAnnual` for IRPF deductibility
 *   and NEVER reduces Employee INSS or Employer CLT statutory contributions.
 */
export function calculateBrazilTax(
  grossAnnual: number,
  _taxYear = '2026',
  annualPgblDeduction = 0
): BrazilTaxCalculationResult {
  const safeGrossAnnual = Number.isFinite(grossAnnual) && grossAnnual > 0 ? grossAnnual : 0;
  const monthlyGross = safeGrossAnnual / 12;

  // 1. Progressive 2026 Employee INSS (Portaria Interministerial MPS/MF nº 13/2026) on FULL monthlyGross
  const { t1, t2, t3, t4 } = BR_2026_CONSTANTS.inssTiers;
  let monthlyInss = 0;
  if (monthlyGross > 0) {
    const tier1 = Math.min(monthlyGross, t1) * 0.075;
    const tier2 = Math.max(0, Math.min(monthlyGross, t2) - t1) * 0.09;
    const tier3 = Math.max(0, Math.min(monthlyGross, t3) - t2) * 0.12;
    const tier4 = Math.max(0, Math.min(monthlyGross, t4) - t3) * 0.14;
    monthlyInss = round2(tier1 + tier2 + tier3 + tier4);
  }
  const employeeSocial = round2(monthlyInss * 12);

  // 2. Annual PGBL deduction capped at 12% of annual gross taxable income (IRPF-only deduction)
  const rawPgbl =
    Number.isFinite(annualPgblDeduction) && annualPgblDeduction > 0 ? annualPgblDeduction : 0;
  const deductiblePgbl = round2(Math.min(rawPgbl, safeGrossAnnual * BR_2026_CONSTANTS.pgblMaxPercent));
  const monthlyPgbl = deductiblePgbl / 12;

  // 3. Monthly IRPF Base: higher of Legal Deductions (INSS + PGBL) or Desconto Simplificado (R$ 607.20/mo)
  const monthlyLegalDeductions = monthlyInss + monthlyPgbl;
  const usedSimplifiedDiscount =
    monthlyGross > 0 && monthlyLegalDeductions < BR_2026_CONSTANTS.simplifiedMonthlyDiscount;
  const appliedMonthlyDeduction = usedSimplifiedDiscount
    ? BR_2026_CONSTANTS.simplifiedMonthlyDiscount
    : monthlyLegalDeductions;
  const monthlyIrpfBase = Math.max(0, monthlyGross - appliedMonthlyDeduction);

  // 4. Ordinary 2026 Monthly IRPF Table (Lei nº 15.191/2025)
  let ordinaryMonthlyIrpf = 0;
  let marginalRate = 0;
  if (monthlyIrpfBase > 4664.68) {
    ordinaryMonthlyIrpf = monthlyIrpfBase * 0.275 - 908.73;
    marginalRate = 27.5;
  } else if (monthlyIrpfBase > 3751.05) {
    ordinaryMonthlyIrpf = monthlyIrpfBase * 0.225 - 675.49;
    marginalRate = 22.5;
  } else if (monthlyIrpfBase > 2826.65) {
    ordinaryMonthlyIrpf = monthlyIrpfBase * 0.15 - 394.16;
    marginalRate = 15.0;
  } else if (monthlyIrpfBase > 2428.8) {
    ordinaryMonthlyIrpf = monthlyIrpfBase * 0.075 - 182.16;
    marginalRate = 7.5;
  } else {
    ordinaryMonthlyIrpf = 0;
    marginalRate = 0;
  }
  ordinaryMonthlyIrpf = Math.max(0, round2(ordinaryMonthlyIrpf));

  // 5. Lei nº 15.270/2025 Monthly Tax Reduction (evaluated on monthlyGross per RFB Art. 3º-A)
  let monthlyReduction = 0;
  if (monthlyGross > 0 && monthlyGross <= BR_2026_CONSTANTS.lei15270.exemptGrossLimit) {
    monthlyReduction = Math.min(ordinaryMonthlyIrpf, BR_2026_CONSTANTS.lei15270.maxExemptReduction);
  } else if (
    monthlyGross > BR_2026_CONSTANTS.lei15270.exemptGrossLimit &&
    monthlyGross <= BR_2026_CONSTANTS.lei15270.taperUpperGrossLimit
  ) {
    const rawTaper = round2(
      BR_2026_CONSTANTS.lei15270.taperIntercept -
      BR_2026_CONSTANTS.lei15270.taperSlope * monthlyGross
    );
    monthlyReduction = Math.min(ordinaryMonthlyIrpf, Math.max(0, rawTaper));
  }
  monthlyReduction = round2(monthlyReduction);

  const finalMonthlyIrpf = Math.max(0, round2(ordinaryMonthlyIrpf - monthlyReduction));
  const ordinaryIncomeTax = round2(ordinaryMonthlyIrpf * 12);
  const lei15270Reduction = round2(monthlyReduction * 12);
  const incomeTax = round2(finalMonthlyIrpf * 12);

  // If fully exempt under Lei 15.270/2025 (<= R$ 5,000/mo), effective marginal IRPF rate is 0%
  if (monthlyGross <= BR_2026_CONSTANTS.lei15270.exemptGrossLimit) {
    marginalRate = 0;
  }

  // 6. Employer Statutory CLT Burden: 35.8% of FULL grossAnnual (never reduced by PGBL)
  const inssPatronal = round2(safeGrossAnnual * BR_2026_CONSTANTS.employerRates.inssPatronal);
  const fgts = round2(safeGrossAnnual * BR_2026_CONSTANTS.employerRates.fgts);
  const terceiros = round2(safeGrossAnnual * BR_2026_CONSTANTS.employerRates.terceiros);
  const rat = round2(safeGrossAnnual * BR_2026_CONSTANTS.employerRates.rat);
  const employerSocial = round2(inssPatronal + fgts + terceiros + rat);

  // 7. Full 5-Tier Annualized IRPF Marginal Bracket Audit
  const annualIrpfBase = monthlyIrpfBase * 12;
  let runningCumulative = 0;
  const audits: TaxBracketAudit[] = BR_2026_CONSTANTS.irpfMonthlyBrackets.map((b, idx) => {
    const annualMin = round2(b.min * 12);
    const annualMax = b.max !== null ? round2(b.max * 12) : null;
    const taxableInTier =
      annualIrpfBase > annualMin
        ? annualMax !== null
          ? Math.max(0, Math.min(annualIrpfBase, annualMax) - annualMin)
          : Math.max(0, annualIrpfBase - annualMin)
        : 0;
    const taxInTier = round2(taxableInTier * b.rate);
    runningCumulative = round2(runningCumulative + taxInTier);
    return {
      bracketIndex: idx + 1,
      min: annualMin,
      max: annualMax,
      taxableAmountInBracket: round2(taxableInTier),
      rate: b.rate * 100,
      taxForBracket: taxInTier,
      cumulativeTax: runningCumulative,
    };
  });

  return {
    incomeTax,
    ordinaryIncomeTax,
    lei15270Reduction,
    employeeSocial,
    employerSocial,
    employerBreakdown: {
      inssPatronal,
      fgts,
      terceiros,
      rat,
      total: employerSocial,
    },
    deductiblePgbl,
    usedSimplifiedDiscount,
    monthlyIrpfBase: round2(monthlyIrpfBase),
    audits,
    marginalRate,
  };
}

function sanitizePositiveDecimalInput(raw: string): string {
  // Reject negative values (do not silently flip -50000 into +50000)
  if (raw.trim().startsWith('-')) return '';
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

export default function BrazilSalaryCalculator() {
  const formId = useId();

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const taxYear = METADATA.defaultTaxYear;

  const parsedGross = useMemo(() => {
    const val = parseFloat(grossSalaryInput);
    return !Number.isFinite(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedPreTax = useMemo(() => {
    const val = parseFloat(preTaxDeductionInput);
    return !Number.isFinite(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;
  const maxDeductiblePgbl = round2(annualGross * BR_2026_CONSTANTS.pgblMaxPercent);

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const res = calculateBrazilTax(annualGross, taxYear, parsedPreTax);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualPreTaxDeductions = res.deductiblePgbl;
    const annualTotalDeductions = round2(
      annualIncomeTax + annualEmployeeSocial + annualPreTaxDeductions
    );
    const annualNet = Math.max(0, round2(annualGross - annualTotalDeductions));
    const annualEmployerSocial = res.employerSocial;
    const annualEmployerCost = round2(annualGross + annualEmployerSocial);

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions,
      annualIncomeTax,
      annualEmployeeSocial,
      annualTotalDeductions,
      annualNet,
      annualEmployerSocial,
      annualEmployerCost,
      periodGross,
      periodTax,
      periodEmployeeSocial,
      periodNet,
      periodEmployerCost,
      effectiveTaxRate,
      effectiveTotalRate,
      marginalRate: res.marginalRate,
      audits: res.audits,
      rawRes: res,
    };
  }, [annualGross, periodsPerYear, taxYear, parsedPreTax]);

  const mailtoSubject = encodeURIComponent(
    'Brazil Salary Calculator — Tax Year Update Request'
  );
  const mailtoBody = encodeURIComponent(
    'Hi KivaroTools team,\n\nI noticed a Receita Federal IRPF or INSS table update for Brazil (/finance/salary-calculator/brazil). Please update the calculator for the new tax year.\n\nDetails:\n'
  );

  const handleReset = () => {
    setGrossSalaryInput('');
    setPreTaxDeductionInput('');
    setFrequency('monthly');
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Back Link */}
      <nav aria-label="Back to Directory">
        <Link
          href="/finance/salary-calculator"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Country Directory</span>
        </Link>
      </nav>

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Brazil Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Brazil Salary Calculator 2026 (CLT Net Pay, IRPF &amp; INSS)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>RFB &amp; INSS 2026</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate 2026 Brazil CLT take-home pay in BRL with Lei nº 15.270/2025 IRPF exemption, progressive INSS, reverse net-to-gross solver, 35.8% employer cost, and PGBL tax deduction.
            </p>
          </div>
        </div>

        {/* Mandatory Tax-Year Notice & Email Update Path */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="m-0">
            <strong>Active Tax Year: 2026 (1 January – 31 December 2026).</strong> Updated for{' '}
            <strong>Lei nº 15.270/2025</strong> (R$ 5,000/mo IRPF exemption &amp; taper to R$ 7,350/mo) and{' '}
            <strong>Portaria Interministerial MPS/MF nº 13/2026</strong> (INSS ceiling R$ 8,475.55/mo). Brazil&apos;s IRPF &amp; INSS year resets{' '}
            <strong>1 January</strong>. If the tax year has changed and we haven&apos;t updated it yet,{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`}
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:no-underline"
            >
              email us at {CONTACT_EMAIL}
            </a>{' '}
            or notify us via{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:no-underline"
            >
              our contact page
            </Link>{' '}
            so we can update the brackets right away.
          </p>
        </div>
      </header>

      {/* Input Section (Primary Action First) */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-end">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${formId}-salary`}
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Gross CLT Salary ({METADATA.currency})
              </label>
              {(grossSalaryInput || preTaxDeductionInput) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                min="0"
                value={grossSalaryInput}
                onChange={(e) =>
                  setGrossSalaryInput(sanitizePositiveDecimalInput(e.target.value))
                }
                placeholder="e.g. 10000"
                className="w-full pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
          </div>

          {/* Active Tax Year Badge */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Statutory Tax Year
            </span>
            <div className="w-full py-3 px-3.5 bg-slate-50 dark:bg-slate-900/70 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2">
              <span>2026 (Current)</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {METADATA.rulesetId}
              </span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 Standard Periods) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map(
              (freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => {
                    if (freq !== frequency) {
                      if (parsedGross > 0) {
                        const currentAnnual =
                          parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                        const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                        const converted = currentAnnual / nextPeriods;
                        setGrossSalaryInput(String(round2(converted)));
                      }
                      setFrequency(freq);
                    }
                  }}
                  aria-pressed={frequency === freq}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                >
                  {freq.replace('-', ' ')}
                </button>
              )
            )}
          </div>
        </div>

        {/* Quick Salary Presets & Annual PGBL Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'R$ 5,000 / mo', amount: '5000', freq: 'monthly' },
            { label: 'R$ 7,000 / mo', amount: '7000', freq: 'monthly' },
            { label: 'R$ 8,500 / mo', amount: '8500', freq: 'monthly' },
            { label: 'R$ 10,000 / mo', amount: '10000', freq: 'monthly' },
            { label: 'R$ 20,000 / mo', amount: '20000', freq: 'monthly' },
            { label: 'R$ 120,000 / yr', amount: '120000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(sanitizePositiveDecimalInput(amt));
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={(val) =>
            setPreTaxDeductionInput(sanitizePositiveDecimalInput(val))
          }
          preTaxDeductionLabel="Annual Previdência Privada (PGBL — up to 12% of annual gross)"
          preTaxDeductionHint={
            annualGross > 0
              ? `Deductible PGBL is capped at 12% of annual gross (${formatCurrency(
                maxDeductiblePgbl,
                METADATA.currency,
                METADATA.symbol,
                METADATA.decimals
              )}/yr). Reduces IRPF only — never reduces Employee INSS or Employer CLT cost.`
              : 'Optional annual PGBL private pension contribution (up to 12% of annual gross taxable income). Lowers IRPF only.'
          }
        />

        {annualGross > 0 && parsedPreTax > maxDeductiblePgbl && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Your entered PGBL amount exceeds Brazil&apos;s 12% statutory annual deduction cap. Only{' '}
              <strong>
                {formatCurrency(
                  maxDeductiblePgbl,
                  METADATA.currency,
                  METADATA.symbol,
                  METADATA.decimals
                )}
              </strong>{' '}
              (12% of annual gross) is applied toward IRPF reduction.
            </span>
          </div>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100 block">
                  Estimated CLT Take-Home Pay ({frequency})
                </span>
                <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums mt-1 break-words">
                  {formatCurrency(
                    result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right min-w-0 shrink-0">
                <span className="text-xs text-blue-100 block">Annual Net Salary</span>
                <span className="text-lg sm:text-2xl font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Gross ({frequency})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">IRPF Income Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Employee INSS</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodEmployeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Take-Home %</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatPercent((result.annualNet / result.annualGross) * 100)}
                </span>
              </div>
            </div>

            {/* Active 2026 Lei 15.270 / Simplified Discount Status Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {result.rawRes.lei15270Reduction > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-semibold text-white">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>
                    Lei 15.270/2025 Relief Applied: −
                    {formatCurrency(
                      result.rawRes.lei15270Reduction,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                    /yr
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-medium text-blue-50">
                <span>
                  IRPF Deduction Basis:{' '}
                  {result.rawRes.usedSimplifiedDiscount
                    ? 'Desconto Simplificado (R$ 607.20/mo)'
                    : 'Legal Deductions (INSS' +
                    (result.annualPreTaxDeductions > 0 ? ' + PGBL' : '') +
                    ')'}
                </span>
              </span>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Effective IRPF Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Income tax as share of gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Employee Withholding
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                IRPF + INSS{result.annualPreTaxDeductions > 0 ? ' + PGBL' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal IRPF Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {result.marginalRate === 0
                  ? 'Exempt under 2026 Lei 15.270/2025'
                  : `Applied to your next ${METADATA.currency} of IRPF base`}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual CLT Payroll Waterfall Ledger</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    [
                      'Metric',
                      `Per Period (${frequency})`,
                      `Annualized (${METADATA.currency})`,
                    ],
                    [
                      'Contractual Gross Salary',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'Employee INSS (2026 Progressive)',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
                    ],
                    [
                      'PGBL Pre-Tax Deduction (IRPF Only)',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                      result.annualPreTaxDeductions.toFixed(2),
                    ],
                    [
                      'IRPF Income Tax (After Lei 15.270 Relief)',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Lei 15.270/2025 IRPF Reduction Applied',
                      (result.rawRes.lei15270Reduction / periodsPerYear).toFixed(2),
                      result.rawRes.lei15270Reduction.toFixed(2),
                    ],
                    [
                      'Total Employee Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    [
                      'Net Take-Home Pay (Salário Líquido)',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Employer CLT Contributions (35.8%)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Employer Cost (CTC)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective IRPF Rate (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '% total withholding',
                    ],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) =>
                      r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')
                    )
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `brazil-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary (Salário Bruto)
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  {formatCurrency(
                    result.annualGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  INSS Empregado (2026 Progressive · Capped at R$ 8,475.55/mo)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.annualEmployeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Previdência Privada (PGBL — IRPF Deduction, ≤12% Cap)
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums shrink-0">
                    −
                    {formatCurrency(
                      result.annualPreTaxDeductions,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Imposto de Renda Retido na Fonte (IRRF)
                  {result.rawRes.lei15270Reduction > 0 && (
                    <span className="ml-1.5 inline-block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      (after −
                      {formatCurrency(
                        result.rawRes.lei15270Reduction,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}{' '}
                      Lei 15.270 relief)
                    </span>
                  )}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.annualIncomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income (Salário Líquido)
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums shrink-0">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Employer CLT Contributions Section (Clearly Separated Below Net Pay) */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Employer CLT Payroll Contributions (35.8% of Gross — Paid by Employer)</span>
                    </span>
                    <span className="tabular-nums shrink-0">
                      +
                      {formatCurrency(
                        result.annualEmployerSocial,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-500 dark:text-slate-400 pl-5">
                    <div>
                      INSS Patronal (20%):{' '}
                      <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrency(
                          result.rawRes.employerBreakdown.inssPatronal,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </strong>
                    </div>
                    <div>
                      FGTS (8%):{' '}
                      <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrency(
                          result.rawRes.employerBreakdown.fgts,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </strong>
                    </div>
                    <div>
                      Terceiros (5.8%):{' '}
                      <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrency(
                          result.rawRes.employerBreakdown.terceiros,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </strong>
                    </div>
                    <div>
                      RAT (2%):{' '}
                      <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatCurrency(
                          result.rawRes.employerBreakdown.rat,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5">
                    <span>Total Employer Payroll Cost (CTC)</span>
                    <span className="tabular-nums shrink-0">
                      {formatCurrency(
                        result.annualEmployerCost,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statutory 5-Tier IRPF Marginal Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 Statutory 5-Tier IRPF Bracket Audit (Annualized)
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Monthly IRPF Base:{' '}
                  <strong>
                    {formatCurrency(
                      result.rawRes.monthlyIrpfBase,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </strong>
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Annualized IRPF Base Bracket</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Ordinary Tax in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit) => (
                      <tr
                        key={a.bracketIndex}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                      >
                        <td className="py-2 pr-2 font-semibold">Tier {a.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.min, METADATA.currency, METADATA.symbol, 2)}
                          {' – '}
                          {a.max !== null
                            ? formatCurrency(a.max, METADATA.currency, METADATA.symbol, 2)
                            : 'Above'}
                        </td>
                        <td className="py-2 px-2 tabular-nums font-semibold">
                          {formatPercent(a.rate)}
                        </td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(
                            a.taxableAmountInBracket,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                          {formatCurrency(
                            a.taxForBracket,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </td>
                      </tr>
                    ))}
                    {result.rawRes.lei15270Reduction > 0 && (
                      <tr className="bg-emerald-50/60 dark:bg-emerald-950/20 font-semibold text-emerald-800 dark:text-emerald-300">
                        <td colSpan={4} className="py-2.5 px-2">
                          Less: Lei nº 15.270/2025 Monthly Tax Reduction (Annualized)
                        </td>
                        <td className="py-2.5 pl-2 text-right tabular-nums">
                          −
                          {formatCurrency(
                            result.rawRes.lei15270Reduction,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-slate-50 dark:bg-slate-900/70 font-bold text-slate-900 dark:text-slate-100">
                      <td colSpan={4} className="py-2.5 px-2">
                        Final Annual IRPF Withheld (IRRF)
                      </td>
                      <td className="py-2.5 pl-2 text-right tabular-nums text-rose-600 dark:text-rose-400">
                        {formatCurrency(
                          result.annualIncomeTax,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Visual Allocation Bar, Multi-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
          <SalaryInsightsAndExportSuite
            countryName={METADATA.name}
            currency={METADATA.currency}
            symbol={METADATA.symbol}
            decimals={METADATA.decimals}
            taxYear={taxYear}
            rulesetId={METADATA.rulesetId}
            result={{
              annualGross: result.annualGross,
              annualPreTaxDeductions: result.annualPreTaxDeductions,
              annualIncomeTax: result.annualIncomeTax,
              annualEmployeeSocial: result.annualEmployeeSocial,
              annualTotalDeductions: result.annualTotalDeductions,
              annualNet: result.annualNet,
              annualEmployerSocial: result.annualEmployerSocial,
              annualEmployerCost: result.annualEmployerCost,
              effectiveTaxRate: result.effectiveTaxRate,
              effectiveTotalRate: result.effectiveTotalRate,
              marginalRate: result.marginalRate,
            }}
            computeNetFromAnnualGross={(candGross) => {
              const r = calculateBrazilTax(candGross, taxYear, parsedPreTax);
              const tot = round2(r.incomeTax + r.employeeSocial + r.deductiblePgbl);
              return {
                annualNet: Math.max(0, round2(candGross - tot)),
                annualIncomeTax: r.incomeTax,
                annualEmployeeSocial: r.employeeSocial,
                annualTotalDeductions: tot,
                annualEmployerCost: round2(candGross + r.employerSocial),
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = round2(reqAnnual / periodsPerYear);
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Privacy Standard Banner (Code-Verified) */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Client-Side Calculation:</strong> Your salary inputs, reverse net-to-gross calculations, and CSV exports run locally in your browser without sending payroll figures to a server.
            </span>
          </div>
        </div>
      ) : (
        /* Fresh State Prompt */
        <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Enter Gross CLT Salary to Compute 2026 Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual pay above or pick a quick preset to calculate 2026 IRPF (with Lei 15.270 exemption), progressive INSS, net take-home pay, and 35.8% employer CLT cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Client-side calculation · Salary figures stay in your browser</span>
          </div>
        </div>
      )}

      {/* Compact Statutory Metadata Context Box (Secondary Reference Below Tool) */}
      <details className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
        <summary className="cursor-pointer font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2">
          <span>2026 Statutory Reference &amp; Ruleset Details ({METADATA.rulesetId})</span>
          <span className="text-[11px] font-normal text-slate-500">Last verified {METADATA.lastVerifiedDate}</span>
        </summary>
        <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 font-medium">
            <div>
              <span className="text-slate-400 block text-[11px]">Authority</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {METADATA.sourceAuthority}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Ruleset</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {METADATA.rulesetId}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Tax Year</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{taxYear}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Last Verified</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {METADATA.lastVerifiedDate}
              </span>
            </div>
          </div>
          <div className="text-[11px] leading-relaxed">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Statutory Scope:{' '}
            </span>
            {METADATA.calculationScope}
          </div>
        </div>
      </details>
    </div>
  );
}