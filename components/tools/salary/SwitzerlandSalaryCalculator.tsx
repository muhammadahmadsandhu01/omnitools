'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  Info,
  CheckCircle2,
  ArrowRight,
  CalendarClock,
  AlertCircle,
  RotateCcw,
  HeartPulse,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  CH_CANTONS,
  formatCurrency,
  formatPercent,
  FREQUENCY_FACTORS,
  PayFrequency,
} from '@/components/tools/SalaryCalculator';
import {
  SalaryPresetBar,
  SalaryInsightsAndExportSuite,
} from '@/components/tools/salary/shared/SalaryAnalysisToolbar';

/* =========================================================================
   SWITZERLAND STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: Federal Tax Administration (ESTV / FTA) & Federal Social Insurance Office (BSV / FSIO)
   Ruleset: CH-ESTV-2026.2
   Tax Year Cycle: Calendar Year (1 January – 31 December)
   ========================================================================= */

export const CH_2026_CONSTANTS = {
  taxYear: '2026',
  ahvRate: 0.053, // 5.30% employee & 5.30% employer (uncapped) — AHV 4.35% + IV 0.70% + EO 0.25%
  alvRate: 0.011, // 1.10% employee & 1.10% employer
  alvCap: 148200, // CHF 148,200/yr statutory ceiling
  bvgEntryThreshold: 22680, // 2026 BSV (rises to CHF 23,040 on 1 Jan 2027)
  bvgCoordinationDeduction: 26460, // 2026 BSV (rises to CHF 26,880 on 1 Jan 2027)
  bvgUpperSalaryLimit: 90720, // 2026 BSV (rises to CHF 92,160 on 1 Jan 2027)
  bvgMinCoordinatedSalary: 3780, // 2026 BSV
  bvgMaxCoordinatedSalary: 64260, // 2026 BSV (90,720 - 26,460)
  bvgBenchmarkEmployeeRate: 0.0425, // 4.25% benchmark (statutory total age-stepped 7%/10%/15%/18%, employer >= 50%)
  bvgBenchmarkEmployerRate: 0.0425,
  uvgCap: 148200, // CHF 148,200/yr statutory ceiling
  uvgNbuEmployeeRate: 0.01, // 1.00% non-occupational accident benchmark
  uvgBuEmployerRate: 0.016, // 1.60% occupational accident benchmark
  fakEmployerBenchmarkRate: 0.014, // ~1.40% benchmark (cantonal FAK range ~0.8%–3.8% per BSV)
  pillar3aMaxWithBvg: 7258, // 2026 BSV statutory cap for employees with 2nd Pillar BVG
  federalMaxEffectiveRate: 0.115, // 11.50% constitutional ceiling above CHF 793,900 taxable income
  federalTopCapThreshold: 793900, // Art. 36 para. 1 DBG (2026)
  cantonalStandardDeduction: 10000, // Representative personal/professional deduction benchmark
} as const;

export const METADATA = {
  code: 'CH',
  iso3: 'CHE',
  name: 'Switzerland',
  flag: '🇨🇭',
  currency: 'CHF',
  symbol: 'CHF',
  decimals: 2,
  status: 'LIMITED' as const,
  statusLabel: 'Federal Statutory + Cantonal Benchmark',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'] as const,
  taxYearStartLabel: '1 January',
  hasRegions: true,
  defaultRegion: 'ZH',
  rulesetId: 'CH-ESTV-2026.2',
  ruleVersion:
    'ESTV Direct Federal Tax (Art. 36 para. 1 DBG 2026) + 7-Canton Benchmark + BSV 2026 1st/2nd Pillar (AHV/ALV/BVG)',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority:
    'Federal Tax Administration (ESTV / FTA) & Federal Social Insurance Office (BSV / FSIO)',
  sources: [
    {
      authority: 'Federal Tax Administration (ESTV / FTA)',
      title: 'Direct Federal Tax 2026 — Circular No. 215 (Art. 36 DBG Cold Progression Adjustment)',
      url: 'https://www.estv.admin.ch/dam/de/sd-web/vFK3ntWLQ4s4/2-215-D-2025-d.pdf',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-09-11',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Federal Social Insurance Office (BSV / FSIO)',
      title: 'Social Insurance Contributions Overview (AHV/IV/EO, ALV & BVG 2026)',
      url: 'https://www.bsv.admin.ch/en/contributions-overview',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2025-10-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '2026 Direct Federal Tax (Art. 36 para. 1 DBG, single filer): 11 progressive tiers from 0% (up to CHF 15,200) through 13.20% (CHF 185,100–793,900) to the 11.50% flat constitutional cap above CHF 793,900. Cantonal & municipal benchmark tax across 7 cantons (Zurich, Bern, Lucerne, Zug, Basel-Stadt, Geneva, Vaud). 1st Pillar AHV/IV/EO: 5.30% each (uncapped); ALV: 1.10% each up to CHF 148,200; 2nd Pillar BVG: 4.25% benchmark on 2026 coordinated salary (CHF 22,680 entry; CHF 26,460 coordination deduction; CHF 90,720 upper limit; CHF 3,780–64,260 insured range); UVG/NBU (1.00% employee / 1.60% employer BU up to CHF 148,200) & FAK (~1.40% employer benchmark). Optional Pillar 3a (max CHF 7,258) reduces taxable income for income tax only.',
  knownExclusions: [
    'Cantonal & Municipal Tax Benchmark: Models 7 representative cantonal averages rather than all 26 cantons or exact municipal multipliers (Steuerfuss / centimes additionnels).',
    'Marital status, child deductions (CHF 6,800 federal), church tax (Kirchensteuer), and wealth tax.',
    'B/L/G-permit withholding tax (Quellensteuer) tariff codes (A0, B1, C2) and cross-border commuter treaties.',
    'Age-stepped 2nd Pillar BVG retirement credit rates (7%, 10%, 15%, 18% total by age bracket) and 13th-month salary installment splits.',
    'Mandatory private basic health insurance (LAMal / KVG, typically CHF 350–586/month per adult), which is billed privately out of net pay rather than deducted by employers.',
  ],
  disclaimerNote:
    '2026 ESTV Direct Federal Tax + 7-canton benchmark and BSV 1st/2nd pillar social security. Annualized take-home estimate; verify exact municipal tax on ESTV.',
  popular: true,
};

// Official 2026 Art. 36 para. 1 DBG Direct Federal Tax brackets (Single taxpayers)
// Verified against ESTV Circular No. 215 & PwC Worldwide Tax Summaries 2026
export const CH_FEDERAL_BRACKETS_2026: TaxBracket[] = [
  { min: 0, max: 15200, rate: 0.0, baseTax: 0 },
  { min: 15200, max: 33200, rate: 0.0077, baseTax: 0 },
  { min: 33200, max: 43500, rate: 0.0088, baseTax: 138.6 },
  { min: 43500, max: 58000, rate: 0.0264, baseTax: 229.2 },
  { min: 58000, max: 76200, rate: 0.0297, baseTax: 612.0 },
  { min: 76200, max: 82100, rate: 0.0594, baseTax: 1152.5 },
  { min: 82100, max: 108900, rate: 0.066, baseTax: 1502.95 },
  { min: 108900, max: 141500, rate: 0.088, baseTax: 3271.75 },
  { min: 141500, max: 185100, rate: 0.11, baseTax: 6140.55 },
  { min: 185100, max: 793900, rate: 0.132, baseTax: 10936.55 },
  { min: 793900, max: null, rate: 0.115, baseTax: 91298.15 },
];

export const CH_CANTONAL_BENCHMARK_RATES: Record<string, number> = {
  ZH: 0.135,
  BE: 0.185,
  LU: 0.115,
  ZG: 0.065,
  BS: 0.17,
  GE: 0.19,
  VD: 0.18,
};

export interface SwitzerlandTaxResult {
  federalTax: number;
  cantonalTax: number;
  ahvEmployee: number;
  alvEmployee: number;
  bvgEmployee: number;
  uvgEmployee: number;
  employeeSocial: number;
  ahvEmployer: number;
  alvEmployer: number;
  bvgEmployer: number;
  uvgEmployer: number;
  fakEmployer: number;
  employerSocial: number;
  effectivePillar3a: number;
  federalTaxableIncome: number;
  cantonalTaxableIncome: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Switzerland (CH) 2026 Statutory Salary & Tax Engine
 * - Mandatory social security (AHV/IV/EO, ALV, BVG, UVG/NBU) is ALWAYS calculated on
 *   full gross contractual salary and is NEVER reduced by Pillar 3a contributions.
 * - Mandatory employee social security and Pillar 3a (up to CHF 7,258) reduce taxable
 *   income for Direct Federal Tax and Cantonal/Municipal benchmark tax (Art. 33 DBG).
 */
export function calculateSwitzerlandTax(
  grossContractualAnnual: number,
  canton = 'ZH',
  _taxYear = '2026',
  pillar3aAnnual = 0
): SwitzerlandTaxResult {
  void _taxYear;
  if (!Number.isFinite(grossContractualAnnual) || grossContractualAnnual <= 0) {
    return {
      federalTax: 0,
      cantonalTax: 0,
      ahvEmployee: 0,
      alvEmployee: 0,
      bvgEmployee: 0,
      uvgEmployee: 0,
      employeeSocial: 0,
      ahvEmployer: 0,
      alvEmployer: 0,
      bvgEmployer: 0,
      uvgEmployer: 0,
      fakEmployer: 0,
      employerSocial: 0,
      effectivePillar3a: 0,
      federalTaxableIncome: 0,
      cantonalTaxableIncome: 0,
      audits: [],
      marginalRate: 0,
    };
  }

  // 1. 1st Pillar (AHV/IV/EO): 5.30% employee, 5.30% employer (uncapped)
  const ahvEmployee = grossContractualAnnual * CH_2026_CONSTANTS.ahvRate;
  const ahvEmployer = grossContractualAnnual * CH_2026_CONSTANTS.ahvRate;

  // 2. ALV (Unemployment Insurance): 1.10% each capped at CHF 148,200
  const alvLiableWage = Math.min(grossContractualAnnual, CH_2026_CONSTANTS.alvCap);
  const alvEmployee = alvLiableWage * CH_2026_CONSTANTS.alvRate;
  const alvEmployer = alvLiableWage * CH_2026_CONSTANTS.alvRate;

  // 3. 2nd Pillar (BVG / LPP 2026): Entry CHF 22,680; Coord CHF 26,460; Upper CHF 90,720 (Max coord CHF 64,260)
  let bvgEmployee = 0;
  let bvgEmployer = 0;
  if (grossContractualAnnual >= CH_2026_CONSTANTS.bvgEntryThreshold) {
    const coordinatedWage = Math.min(
      Math.max(
        CH_2026_CONSTANTS.bvgMinCoordinatedSalary,
        grossContractualAnnual - CH_2026_CONSTANTS.bvgCoordinationDeduction
      ),
      CH_2026_CONSTANTS.bvgMaxCoordinatedSalary
    );
    bvgEmployee = coordinatedWage * CH_2026_CONSTANTS.bvgBenchmarkEmployeeRate;
    bvgEmployer = coordinatedWage * CH_2026_CONSTANTS.bvgBenchmarkEmployerRate;
  }

  // 4. Accident Insurance (UVG): NBU 1.00% employee + BU 1.60% employer, capped at CHF 148,200
  const uvgLiableWage = Math.min(grossContractualAnnual, CH_2026_CONSTANTS.uvgCap);
  const uvgEmployee = uvgLiableWage * CH_2026_CONSTANTS.uvgNbuEmployeeRate;
  const uvgEmployer = uvgLiableWage * CH_2026_CONSTANTS.uvgBuEmployerRate;

  // 5. Family Allowances (FAK): ~1.40% employer benchmark (cantonal range ~0.8%–3.8%)
  const fakEmployer = grossContractualAnnual * CH_2026_CONSTANTS.fakEmployerBenchmarkRate;

  const employeeSocial = ahvEmployee + alvEmployee + bvgEmployee + uvgEmployee;
  const employerSocial = ahvEmployer + alvEmployer + bvgEmployer + uvgEmployer + fakEmployer;

  // 6. Pillar 3a (Säule 3a): capped at CHF 7,258 for employees with BVG; reduces taxable income ONLY
  const safePillar3a = Number.isFinite(pillar3aAnnual) && pillar3aAnnual > 0 ? pillar3aAnnual : 0;
  const effectivePillar3a = Math.min(
    grossContractualAnnual,
    safePillar3a,
    CH_2026_CONSTANTS.pillar3aMaxWithBvg
  );

  // 7. Direct Federal Tax (Art. 36 para. 1 DBG 2026) on taxable income after social security & Pillar 3a
  const federalTaxableIncome = Math.max(
    0,
    grossContractualAnnual - employeeSocial - effectivePillar3a
  );
  const {
    totalTax: rawFedTax,
    audits,
    marginalRate: fedMarginal,
  } = calculateProgressiveTax(federalTaxableIncome, CH_FEDERAL_BRACKETS_2026);

  const federalTax =
    federalTaxableIncome > CH_2026_CONSTANTS.federalTopCapThreshold
      ? federalTaxableIncome * CH_2026_CONSTANTS.federalMaxEffectiveRate
      : Math.min(rawFedTax, federalTaxableIncome * CH_2026_CONSTANTS.federalMaxEffectiveRate);

  // 8. Cantonal & Municipal Benchmark Tax (after social security, Pillar 3a, & CHF 10,000 standard deduction)
  const cantonalRate = CH_CANTONAL_BENCHMARK_RATES[canton] ?? 0.135;
  const cantonalTaxableIncome = Math.max(
    0,
    grossContractualAnnual -
      employeeSocial -
      effectivePillar3a -
      CH_2026_CONSTANTS.cantonalStandardDeduction
  );
  const cantonalTax = cantonalTaxableIncome * cantonalRate;

  const effectiveFedMarginal =
    federalTaxableIncome > CH_2026_CONSTANTS.federalTopCapThreshold ? 11.5 : fedMarginal;
  const marginalRate =
    effectiveFedMarginal + (cantonalTaxableIncome > 0 ? cantonalRate * 100 : 0);

  return {
    federalTax,
    cantonalTax,
    ahvEmployee,
    alvEmployee,
    bvgEmployee,
    uvgEmployee,
    employeeSocial,
    ahvEmployer,
    alvEmployer,
    bvgEmployer,
    uvgEmployer,
    fakEmployer,
    employerSocial,
    effectivePillar3a,
    federalTaxableIncome,
    cantonalTaxableIncome,
    audits,
    marginalRate,
  };
}

function parseStrictNumericInput(raw: string): { value: number; isNegative: boolean; isInvalid: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false, isInvalid: false };
  // Detect explicit leading minus sign so negative values never silently flip to positive
  if (trimmed.startsWith('-')) {
    return { value: 0, isNegative: true, isInvalid: true };
  }
  const normalized = trimmed.replace(/[,\s']/g, '');
  if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.') {
    return { value: 0, isNegative: false, isInvalid: true };
  }
  const val = parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) {
    return { value: 0, isNegative: val < 0, isInvalid: true };
  }
  return { value: val, isNegative: false, isInvalid: false };
}

export default function SwitzerlandSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [canton, setCanton] = useState<string>('ZH');

  const grossValidation = useMemo(
    () => parseStrictNumericInput(grossSalaryInput),
    [grossSalaryInput]
  );
  const pillar3aValidation = useMemo(
    () => parseStrictNumericInput(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const parsedGross = grossValidation.value;
  const parsedPreTax = pillar3aValidation.value;
  const pillar3aExceedsCap = parsedPreTax > CH_2026_CONSTANTS.pillar3aMaxWithBvg;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0 || grossValidation.isInvalid) return null;

    const res = calculateSwitzerlandTax(annualGross, canton, taxYear, parsedPreTax);
    const annualIncomeTax = res.federalTax + res.cantonalTax;
    const annualEmployeeSocial = res.employeeSocial;
    const effectivePreTax = res.effectivePillar3a;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerSocial;
    const annualEmployerCost = annualGross + annualEmployerSocial;

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions: effectivePreTax,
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
  }, [annualGross, grossValidation.isInvalid, periodsPerYear, taxYear, canton, parsedPreTax]);

  const handleReset = () => {
    setGrossSalaryInput('');
    setPreTaxDeductionInput('');
    setFrequency('annual');
    setCanton('ZH');
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Back Link */}
      <nav aria-label="Back to Directory" className="flex items-center justify-between gap-2">
        <Link
          href="/finance/salary-calculator"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition-colors py-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Country Directory</span>
        </Link>
        {(grossSalaryInput || preTaxDeductionInput || canton !== 'ZH' || frequency !== 'annual') && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </nav>

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-start gap-3">
          <span className="text-4xl select-none leading-none mt-0.5" role="img" aria-label="Switzerland Flag">
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Switzerland Salary &amp; Net Pay Calculator ({taxYear})
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
                <Info className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                <span>Federal + 7-Canton Benchmark</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Estimate CHF take-home pay, 2026 ESTV Direct Federal Tax, cantonal benchmarks, itemized AHV/ALV/BVG deductions, reverse net-to-gross targets, and total employer payroll cost.
            </p>
          </div>
        </div>

        {/* Mandatory Compact Tax-Year Cycle & Update Notice */}
        <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <p className="m-0">
            <strong>Tax Year Cycle:</strong> Switzerland&apos;s tax and social security year changes every{' '}
            <strong>1 January</strong> (currently using <strong>{taxYear}</strong> ESTV/BSV rules; 2027 BVG limits apply 1 Jan 2027). If the tax year has changed and we haven&apos;t updated this calculator yet, please{' '}
            {CONTACT_EMAIL ? (
              <>
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=Switzerland%20Salary%20Calculator%20Tax%20Year%20Update`}
                  className="font-bold underline decoration-amber-500/70 underline-offset-2 hover:text-amber-700 dark:hover:text-amber-100"
                >
                  email us
                </a>{' '}
                or{' '}
              </>
            ) : null}
            <Link
              href="/contact"
              className="font-bold underline decoration-amber-500/70 underline-offset-2 hover:text-amber-700 dark:hover:text-amber-100"
            >
              notify us via Contact
            </Link>{' '}
            so we can update it right away.
          </p>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              ESTV / FTA &amp; BSV / FSIO
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Active Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear} (Jan 1 – Dec 31)
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.lastVerifiedDate}
            </span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Statutory Scope: </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Workspace */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-6">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Gross Contractual Salary ({METADATA.currency})
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none text-sm">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 120,000"
                aria-invalid={grossValidation.isInvalid}
                aria-describedby={grossValidation.isInvalid ? `${formId}-salary-error` : undefined}
                className={`w-full min-h-[46px] pl-14 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${
                  grossValidation.isInvalid
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                }`}
              />
            </div>
            {grossValidation.isInvalid && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {grossValidation.isNegative
                    ? 'Salary must be a positive number (negative values are not allowed).'
                    : 'Enter a valid numeric amount (e.g. 120000 or 8500).'}
                </span>
              </p>
            )}
          </div>

          {/* Canton */}
          <div className="space-y-1.5 md:col-span-4">
            <label
              htmlFor={`${formId}-canton`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Kanton / Canton (7 Benchmarks)
            </label>
            <select
              id={`${formId}-canton`}
              value={canton}
              onChange={(e) => setCanton(e.target.value)}
              className="w-full min-h-[46px] py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {CH_CANTONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Active Tax Year Badge (2026 Current Only) */}
          <div className="space-y-1.5 md:col-span-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Tax Year
            </span>
            <div className="w-full min-h-[46px] py-3 px-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{taxYear}</span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 Standard Frequencies) */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Periods)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map(
              (freq) => (
                <button
                  key={freq}
                  type="button"
                  aria-pressed={frequency === freq}
                  onClick={() => {
                    if (freq !== frequency) {
                      if (parsedGross > 0 && !grossValidation.isInvalid) {
                        const currentAnnual =
                          parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                        const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                        const converted = currentAnnual / nextPeriods;
                        setGrossSalaryInput(String(Math.round(converted * 100) / 100));
                      }
                      setFrequency(freq);
                    }
                  }}
                  className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${
                    frequency === freq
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

        {/* Quick Salary Presets & Pillar 3a Pre-Tax Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'CHF 80,000 / yr', amount: '80000', freq: 'annual' },
            { label: 'CHF 100,000 / yr', amount: '100000', freq: 'annual' },
            { label: 'CHF 120,000 / yr', amount: '120000', freq: 'annual' },
            { label: 'CHF 160,000 / yr', amount: '160000', freq: 'annual' },
            { label: 'CHF 8,500 / mo', amount: '8500', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Pillar 3a (Säule 3a — Max CHF 7,258)"
          preTaxDeductionHint="2026 statutory cap for employees with a 2nd Pillar BVG pension fund is CHF 7,258/year. Reduces taxable income for federal and cantonal income tax only (never AHV/ALV/BVG social contributions)."
        />

        {/* Pillar 3a Inline Validation / Cap Warning */}
        {pillar3aValidation.isInvalid && (
          <p
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {pillar3aValidation.isNegative
                ? 'Pillar 3a contribution cannot be negative.'
                : 'Enter a valid numeric Pillar 3a amount (0 to 7,258 CHF).'}
            </span>
          </p>
        )}
        {!pillar3aValidation.isInvalid && pillar3aExceedsCap && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-3 py-2 rounded-xl">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>
              Capped at the 2026 statutory employee Pillar 3a limit of{' '}
              <strong>CHF 7,258/year</strong> for BVG-insured employees (self-employed without BVG: up to 20% of net income, max CHF 36,288).
            </span>
          </p>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({frequency} · {canton})
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(result.periodNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-blue-100 block">Annual Net Salary</span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[11px] text-blue-100 block">Gross ({frequency})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Income Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Social Security</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(
                    result.periodEmployeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Take-Home %</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatPercent((result.annualNet / result.annualGross) * 100)}
                </span>
              </div>
            </div>
          </div>

          {/* LAMal / KVG Mandatory Private Health Insurance Reminder */}
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-900/50 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
            <HeartPulse className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
            <p className="m-0">
              <strong>LAMal / KVG Health Insurance Note:</strong> Mandatory Swiss basic health insurance (typically{' '}
              <strong>CHF 350–586/month</strong> per adult depending on canton and deductible) is billed privately out of your net take-home pay and is never deducted by your employer.
            </p>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Income Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Federal + {canton} benchmark tax / gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Payroll Retention</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Tax + social security{result.annualPreTaxDeductions > 0 ? ' + Pillar 3a' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Combined Marginal Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">Next CHF taxable (Federal + {canton})</p>
            </div>
          </div>

          {/* Itemized Annual Payroll Waterfall Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger ({taxYear})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['AHV/IV/EO Employee (5.30%)', (result.rawRes.ahvEmployee / periodsPerYear).toFixed(2), result.rawRes.ahvEmployee.toFixed(2)],
                    ['ALV Unemployment Employee (1.10% up to CHF 148,200)', (result.rawRes.alvEmployee / periodsPerYear).toFixed(2), result.rawRes.alvEmployee.toFixed(2)],
                    ['BVG 2nd Pillar Pension (4.25% Benchmark)', (result.rawRes.bvgEmployee / periodsPerYear).toFixed(2), result.rawRes.bvgEmployee.toFixed(2)],
                    ['UVG/NBU Accident Insurance (1.00% Benchmark)', (result.rawRes.uvgEmployee / periodsPerYear).toFixed(2), result.rawRes.uvgEmployee.toFixed(2)],
                    ['Pillar 3a Voluntary Contribution (Tax-Deductible)', (result.annualPreTaxDeductions / periodsPerYear).toFixed(2), result.annualPreTaxDeductions.toFixed(2)],
                    ['Direct Federal Tax (Art. 36 DBG 2026)', (result.rawRes.federalTax / periodsPerYear).toFixed(2), result.rawRes.federalTax.toFixed(2)],
                    [`Cantonal & Municipal Tax Benchmark (${canton})`, (result.rawRes.cantonalTax / periodsPerYear).toFixed(2), result.rawRes.cantonalTax.toFixed(2)],
                    ['Total Deductions', (result.annualTotalDeductions / periodsPerYear).toFixed(2), result.annualTotalDeductions.toFixed(2)],
                    ['Net Take-Home Pay (Before Private LAMal)', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    ['Employer Social Contributions (AHV/ALV/BVG/BU/FAK)', (result.annualEmployerSocial / periodsPerYear).toFixed(2), result.annualEmployerSocial.toFixed(2)],
                    ['Total Employer Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Effective Tax Rate / Total Retention (%)', `${result.effectiveTaxRate.toFixed(2)}%`, `${result.effectiveTotalRate.toFixed(2)}%`],
                    ['Ruleset ID / Tax Year', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `switzerland-payslip-${canton.toLowerCase()}-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-1.5">
              {/* Gross */}
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Itemized Employee Social Security */}
              <div className="pt-1 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Employee Social Security (On Full Gross)
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  AHV / IV / EO — 1st Pillar (5.30% uncapped)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.ahvEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  ALV / AC — Unemployment (1.10% up to CHF 148,200)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.alvEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  BVG / LPP — 2nd Pillar Pension (4.25% benchmark on 2026 coord. wage)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.bvgEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  UVG / NBU — Non-Occupational Accident (1.00% up to CHF 148,200)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.uvgEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Pillar 3a (Optional) */}
              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Pillar 3a (Säule 3a — Tax-Deductible Contribution)
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              {/* Income Taxes */}
              <div className="pt-1 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Income Taxes (On Taxable Income After Social Security{result.annualPreTaxDeductions > 0 ? ' & Pillar 3a' : ''})
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Direkte Bundessteuer (2026 Direct Federal Tax, Art. 36 DBG)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.federalTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Staats- &amp; Gemeindesteuer ({canton} Benchmark)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.cantonalTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Net Take-Home */}
              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/30 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40 mt-2">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income (Before Private LAMal)
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Itemized Employer Cost (CTC) */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 pb-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Employer Statutory Payroll Contributions</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 py-0.5">
                    <span>AHV/IV/EO (5.30%) + ALV (1.10% capped)</span>
                    <span className="tabular-nums">
                      +{formatCurrency(
                        result.rawRes.ahvEmployer + result.rawRes.alvEmployer,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 py-0.5">
                    <span>BVG 2nd Pillar Match (4.25% benchmark)</span>
                    <span className="tabular-nums">
                      +{formatCurrency(result.rawRes.bvgEmployer, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 py-0.5">
                    <span>BU Accident (1.60% capped) + Cantonal FAK (~1.40% benchmark)</span>
                    <span className="tabular-nums">
                      +{formatCurrency(
                        result.rawRes.uvgEmployer + result.rawRes.fakEmployer,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5 border-t border-gray-100 dark:border-slate-800/80">
                    <span>Total Employer Payroll Cost (CTC)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 pt-0.5">
                    Note: Actual employer FAK (~0.8%–3.8% by canton), UVG/BU industry tariffs, KTG sick-leave insurance, and AHV compensation-office admin fees (up to 5% of AHV/IV/EO) vary by employer.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Statutory Direct Federal Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 Direct Federal Tax Bracket Audit (Art. 36 para. 1 DBG)
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Federal Taxable Income:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {formatCurrency(
                      result.rawRes.federalTaxableIncome,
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
                      <th className="py-2 px-2">Taxable Income Band (CHF)</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Tax in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                        <td className="py-2 pr-2 font-semibold">Tier {a.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.min, METADATA.currency, METADATA.symbol, 0)}
                          {' – '}
                          {a.max !== null
                            ? formatCurrency(a.max, METADATA.currency, METADATA.symbol, 0)
                            : 'Above (11.5% Cap)'}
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
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Visual Allocation Bar, 7-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateSwitzerlandTax(candGross, canton, taxYear, parsedPreTax);
              const tax = r.federalTax + r.cantonalTax;
              const tot = tax + r.employeeSocial + r.effectivePillar3a;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: r.employeeSocial,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSocial,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round((reqAnnual / periodsPerYear) * 100) / 100;
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Calculation Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Browser Calculation:</strong> Your entered salary figures are calculated locally in your browser without submitting them to a calculation server.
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
              Enter Your Gross Salary in CHF to Calculate 2026 Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Type an annual or monthly figure above—or pick a quick preset—to inspect 2026 ESTV federal tax brackets, cantonal benchmarks, itemized AHV/ALV/BVG deductions, reverse net-to-gross targets, and employer CTC.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Calculations run locally in your browser · No signup required</span>
          </div>
        </div>
      )}
    </div>
  );
}