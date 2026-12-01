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
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Target,
  Mail,
  RotateCcw,
} from 'lucide-react';
import { CONTACT_EMAIL } from '@/config/site';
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

/* =========================================================================
   SAUDI ARABIA STATUTORY SALARY & GOSI CALCULATOR ENGINE (2026)
   Authorities:
   - General Organization for Social Insurance (GOSI) — Royal Decree M/33 & M/273
   - Zakat, Tax and Customs Authority (ZATCA) — 0% Personal Income Tax
   Ruleset: SA-GOSI-2026.1 (Active 1 July 2026 – 30 June 2027 GOSI Schedule)
   ========================================================================= */

export type SaudiWorkerCohort = 'expatriate' | 'national_legacy' | 'national_new';

export const SAUDI_GOSI_2026 = {
  taxYear: '2026',
  rulesetId: 'SA-GOSI-2026.1',
  minMonthlyInsurableWage: 1500,
  minAnnualInsurableWage: 18000,
  maxMonthlyInsurableWage: 45000,
  maxAnnualInsurableWage: 540000,
  rates: {
    expatriate: {
      label: 'Expatriate (Non-Saudi) — 0% Emp / 2% Er',
      shortLabel: 'Expatriate',
      employeeAnnuities: 0,
      employeeSaned: 0,
      employeeTotal: 0,
      employerAnnuities: 0,
      employerSaned: 0,
      employerHazard: 0.02,
      employerTotal: 0.02,
    },
    national_legacy: {
      label: 'Saudi National — Legacy (< 3 Jul 2024: 9.75% / 11.75%)',
      shortLabel: 'Saudi National (Legacy)',
      employeeAnnuities: 0.09,
      employeeSaned: 0.0075,
      employeeTotal: 0.0975,
      employerAnnuities: 0.09,
      employerSaned: 0.0075,
      employerHazard: 0.02,
      employerTotal: 0.1175,
    },
    national_new: {
      label: 'Saudi National — New System (≥ 3 Jul 2024: 10.75% / 12.75%)',
      shortLabel: 'Saudi National (New System)',
      employeeAnnuities: 0.10,
      employeeSaned: 0.0075,
      employeeTotal: 0.1075,
      employerAnnuities: 0.10,
      employerSaned: 0.0075,
      employerHazard: 0.02,
      employerTotal: 0.1275,
    },
  },
} as const;

export const METADATA = {
  code: 'SA',
  iso3: 'SAU',
  name: 'Saudi Arabia',
  flag: '🇸🇦',
  currency: 'SAR',
  symbol: 'SAR',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: '0% PIT + Dual 2026 GOSI Scope',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'SA-GOSI-2026.1',
  ruleVersion:
    'GOSI Social Insurance Law (Royal Decree M/33 & Royal Decree M/273 — Jul 2026 Schedule) & ZATCA 0% PIT',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'General Organization for Social Insurance (GOSI) & ZATCA',
  sources: [
    {
      authority: 'General Organization for Social Insurance (GOSI)',
      title: 'GOSI Contribution Rates (Legacy & Post-3 Jul 2024 New Social Insurance Law)',
      url: 'https://www.gosi.gov.sa/en/ContributionRates',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2024-07-03',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Zakat, Tax and Customs Authority (ZATCA)',
      title: 'ZATCA Income Tax Regulations (0% Personal Income Tax on Salaries)',
      url: 'https://zatca.gov.sa/en/Pages/IncomeTax.aspx',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2024-07-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '0% personal income tax on employment salaries for Saudi nationals and expatriates. Models all three 2026 GOSI cohorts on Basic Salary + Housing Allowance (SAR 1,500/mo floor, SAR 45,000/mo or SAR 540,000/yr cap): Expatriates (0% employee / 2% employer Occupational Hazards), Legacy Saudi Nationals first registered before 3 July 2024 (9.75% employee / 11.75% employer), and New-System Saudi Nationals first registered on/after 3 July 2024 (10.75% employee / 12.75% employer active 1 July 2026 – 30 June 2027).',
  knownExclusions: [
    'End-of-Service Benefits (EOSB) gratuity accruals under Saudi Labor Law Articles 84–85',
    'Expatriate family/dependent Iqama renewal levies (SAR 400/month per dependent)',
    'Corporate/business Zakat obligations and self-employed zakat filings',
    'SANED unemployment benefit payout calculations (models the 0.75% contribution only)',
    'Private medical insurance premiums and non-cash benefits in kind',
  ],
  disclaimerNote:
    '0% Personal Income Tax. Models 2026 GOSI rates for Expatriates (0% emp / 2% er), Legacy Saudi Nationals (9.75% / 11.75%), and Post-3 July 2024 New-System Saudi Nationals (10.75% / 12.75% effective 1 July 2026), subject to SAR 1,500/mo min and SAR 45,000/mo cap on Basic + Housing.',
  popular: true,
};

export interface SaudiTaxResult {
  incomeTax: number;
  employeeSocial: number;
  employeeAnnuities: number;
  employeeSaned: number;
  employerSocial: number;
  employerAnnuities: number;
  employerSaned: number;
  employerHazard: number;
  gosiContributoryBase: number;
  isFloorApplied: boolean;
  isCapApplied: boolean;
  cohort: SaudiWorkerCohort;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

function normalizeCohort(
  residency: SaudiWorkerCohort | 'national' = 'expatriate'
): SaudiWorkerCohort {
  if (residency === 'national') return 'national_legacy';
  if (
    residency === 'expatriate' ||
    residency === 'national_legacy' ||
    residency === 'national_new'
  ) {
    return residency;
  }
  return 'expatriate';
}

export function calculateSaudiTax(
  annualGross: number,
  residency: SaudiWorkerCohort | 'national' = 'expatriate',
  _taxYear = '2026',
  annualExemptAllowances = 0
): SaudiTaxResult {
  void _taxYear;
  const cohort = normalizeCohort(residency);
  const safeGross = Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  const safeExempt =
    Number.isFinite(annualExemptAllowances) && annualExemptAllowances > 0
      ? Math.min(annualExemptAllowances, safeGross)
      : 0;

  const rawInsurableBase = Math.max(0, safeGross - safeExempt);
  const isFloorApplied =
    rawInsurableBase > 0 && rawInsurableBase < SAUDI_GOSI_2026.minAnnualInsurableWage;
  const isCapApplied = rawInsurableBase > SAUDI_GOSI_2026.maxAnnualInsurableWage;

  const gosiContributoryBase =
    rawInsurableBase <= 0
      ? 0
      : Math.min(
        Math.max(rawInsurableBase, SAUDI_GOSI_2026.minAnnualInsurableWage),
        SAUDI_GOSI_2026.maxAnnualInsurableWage
      );

  const schedule = SAUDI_GOSI_2026.rates[cohort];

  const employeeAnnuities = gosiContributoryBase * schedule.employeeAnnuities;
  const employeeSaned = gosiContributoryBase * schedule.employeeSaned;
  const employeeSocial = employeeAnnuities + employeeSaned;

  const employerAnnuities = gosiContributoryBase * schedule.employerAnnuities;
  const employerSaned = gosiContributoryBase * schedule.employerSaned;
  const employerHazard = gosiContributoryBase * schedule.employerHazard;
  const employerSocial = employerAnnuities + employerSaned + employerHazard;

  return {
    incomeTax: 0,
    employeeSocial,
    employeeAnnuities,
    employeeSaned,
    employerSocial,
    employerAnnuities,
    employerSaned,
    employerHazard,
    gosiContributoryBase,
    isFloorApplied,
    isCapApplied,
    cohort,
    audits: [
      {
        bracketIndex: 1,
        min: 0,
        max: null,
        taxableAmountInBracket: safeGross,
        rate: 0,
        taxForBracket: 0,
        cumulativeTax: 0,
      },
    ],
    marginalRate: 0,
  };
}

/**
 * High-precision Reverse Net-to-Gross Solver for Saudi Arabia (2026).
 * Handles Expat (100% pass-through), Legacy Saudi (9.75%), and New-System Saudi (10.75%),
 * including exact behavior below the SAR 1,500/mo floor, within the linear GOSI band,
 * and above the SAR 45,000/mo (SAR 540,000/yr) GOSI ceiling.
 */
export function solveSaudiGrossFromTargetNet(
  annualTargetNet: number,
  cohort: SaudiWorkerCohort,
  annualPreTaxSavings = 0,
  annualExemptAllowances = 0
): {
  requiredAnnualGross: number;
  requiredMonthlyGross: number;
  taxResult: SaudiTaxResult;
  effectivePreTaxSavings: number;
  annualNet: number;
  annualEmployerCost: number;
} {
  const safeTarget = Number.isFinite(annualTargetNet) && annualTargetNet > 0 ? annualTargetNet : 0;
  const safePreTax =
    Number.isFinite(annualPreTaxSavings) && annualPreTaxSavings > 0 ? annualPreTaxSavings : 0;
  const safeExempt =
    Number.isFinite(annualExemptAllowances) && annualExemptAllowances > 0
      ? annualExemptAllowances
      : 0;

  if (safeTarget <= 0) {
    const emptyRes = calculateSaudiTax(0, cohort, '2026', 0);
    return {
      requiredAnnualGross: 0,
      requiredMonthlyGross: 0,
      taxResult: emptyRes,
      effectivePreTaxSavings: 0,
      annualNet: 0,
      annualEmployerCost: 0,
    };
  }

  let low = safeTarget;
  let high = Math.max((safeTarget + safePreTax) * 1.5, safeTarget + safePreTax + 100000);

  const evalNet = (candGross: number) => {
    const effPre = Math.min(candGross, safePreTax);
    const r = calculateSaudiTax(candGross, cohort, '2026', safeExempt);
    return Math.max(0, candGross - r.incomeTax - r.employeeSocial - effPre);
  };

  while (evalNet(high) < safeTarget && high < 1e9) {
    high *= 2;
  }

  let bestGross = high;
  let bestDiff = Infinity;

  for (let i = 0; i < 64; i++) {
    const mid = (low + high) / 2;
    const net = evalNet(mid);
    const diff = net - safeTarget;
    if (Math.abs(diff) < bestDiff) {
      bestDiff = Math.abs(diff);
      bestGross = mid;
    }
    if (Math.abs(diff) < 0.0001) break;
    if (diff < 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const finalEffPre = Math.min(bestGross, safePreTax);
  const finalTax = calculateSaudiTax(bestGross, cohort, '2026', safeExempt);
  const finalNet = Math.max(0, bestGross - finalTax.incomeTax - finalTax.employeeSocial - finalEffPre);

  return {
    requiredAnnualGross: bestGross,
    requiredMonthlyGross: bestGross / 12,
    taxResult: finalTax,
    effectivePreTaxSavings: finalEffPre,
    annualNet: finalNet,
    annualEmployerCost: bestGross + finalTax.employerSocial,
  };
}

function csvSafeCell(value: string | number): string {
  const str = String(value);
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${guarded.replace(/"/g, '""')}"`;
}

function sanitizePositiveDecimalInput(raw: string): { sanitized: string; hadNegative: boolean } {
  const hadNegative = raw.includes('-');
  const cleaned = raw.replace(/-/g, '').replace(/[^0-9.,]/g, '');
  return { sanitized: cleaned, hadNegative };
}

export default function SaudiArabiaSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Mode toggle: Gross-to-Net vs Reverse Net-to-Gross (surfaced above the fold)
  const [calculatorMode, setCalculatorMode] = useState<'gross_to_net' | 'net_to_gross'>('gross_to_net');

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [targetNetInput, setTargetNetInput] = useState<string>('');
  const [targetNetFreq, setTargetNetFreq] = useState<'monthly' | 'annual'>('monthly');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [cohort, setCohort] = useState<SaudiWorkerCohort>('expatriate');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');

  // Optional Basic + Housing vs Exempt Allowances split (progressive disclosure)
  const [showAllowanceSplit, setShowAllowanceSplit] = useState<boolean>(false);
  const [exemptAllowanceInput, setExemptAllowanceInput] = useState<string>('');

  // Inline validation notice for blocked negative numbers
  const [negativeInputNotice, setNegativeInputNotice] = useState<string | null>(null);

  const parsedGross = useMemo(() => {
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedTargetNet = useMemo(() => {
    const cleaned = targetNetInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [targetNetInput]);

  const parsedPreTax = useMemo(() => {
    const cleaned = preTaxDeductionInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput]);

  const parsedExemptPeriod = useMemo(() => {
    if (!showAllowanceSplit) return 0;
    const cleaned = exemptAllowanceInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [exemptAllowanceInput, showAllowanceSplit]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 12;
  const annualGross = parsedGross * periodsPerYear;
  const annualExemptAllowances = parsedExemptPeriod * periodsPerYear;

  const activeSchedule = SAUDI_GOSI_2026.rates[cohort];

  // Above-the-fold Reverse Net-to-Gross solution
  const reverseSolution = useMemo(() => {
    if (calculatorMode !== 'net_to_gross' || parsedTargetNet <= 0) return null;
    const annualTarget = targetNetFreq === 'monthly' ? parsedTargetNet * 12 : parsedTargetNet;
    const exemptForReverse = showAllowanceSplit
      ? parsedExemptPeriod * (targetNetFreq === 'monthly' ? 12 : 1)
      : 0;
    return solveSaudiGrossFromTargetNet(annualTarget, cohort, parsedPreTax, exemptForReverse);
  }, [
    calculatorMode,
    parsedTargetNet,
    targetNetFreq,
    cohort,
    parsedPreTax,
    showAllowanceSplit,
    parsedExemptPeriod,
  ]);

  // Main Gross-to-Net calculation
  const result = useMemo(() => {
    if (annualGross <= 0) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const effectiveExempt = Math.min(annualGross, annualExemptAllowances);

    // GOSI is strictly calculated on insurable wage (Basic + Housing), NOT reduced by voluntary savings
    const res = calculateSaudiTax(annualGross, cohort, taxYear, effectiveExempt);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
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
      annualExemptAllowances: effectiveExempt,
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
  }, [annualGross, periodsPerYear, taxYear, cohort, parsedPreTax, annualExemptAllowances]);

  const handleGrossChange = (raw: string) => {
    const { sanitized, hadNegative } = sanitizePositiveDecimalInput(raw);
    if (hadNegative) {
      setNegativeInputNotice('Salary amounts must be 0 or greater. Negative signs are not allowed.');
    } else if (negativeInputNotice) {
      setNegativeInputNotice(null);
    }
    setGrossSalaryInput(sanitized);
  };

  const handleTargetNetChange = (raw: string) => {
    const { sanitized, hadNegative } = sanitizePositiveDecimalInput(raw);
    if (hadNegative) {
      setNegativeInputNotice('Target net salary must be 0 or greater. Negative signs are not allowed.');
    } else if (negativeInputNotice) {
      setNegativeInputNotice(null);
    }
    setTargetNetInput(sanitized);
  };

  const handleExemptAllowanceChange = (raw: string) => {
    const { sanitized, hadNegative } = sanitizePositiveDecimalInput(raw);
    if (hadNegative) {
      setNegativeInputNotice('Exempt allowance amounts must be 0 or greater.');
    } else if (negativeInputNotice) {
      setNegativeInputNotice(null);
    }
    setExemptAllowanceInput(sanitized);
  };

  const handlePreTaxChange = (raw: string) => {
    const { sanitized, hadNegative } = sanitizePositiveDecimalInput(raw);
    if (hadNegative) {
      setNegativeInputNotice('Voluntary savings deductions must be 0 or greater.');
    } else if (negativeInputNotice) {
      setNegativeInputNotice(null);
    }
    setPreTaxDeductionInput(sanitized);
  };

  const handleReset = () => {
    setGrossSalaryInput('');
    setTargetNetInput('');
    setPreTaxDeductionInput('');
    setExemptAllowanceInput('');
    setNegativeInputNotice(null);
  };

  const updateAlertSubject = encodeURIComponent(
    'Saudi Arabia Salary & GOSI Calculator — Statutory Rate Update Request'
  );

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-4xl select-none" role="img" aria-label="Saudi Arabia Flag">
              {METADATA.flag}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                  Saudi Arabia Salary &amp; GOSI Calculator (2026)
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>2026 Verified</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Calculate 2026 Saudi net take-home pay, GOSI &amp; SANED deductions, reverse net-to-gross pay, and employer payroll cost in SAR.
              </p>
            </div>
          </div>

          {(grossSalaryInput || targetNetInput || preTaxDeductionInput || exemptAllowanceInput) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Compact Active Tax Year & Annual Update Instruction Notice */}
        <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/90 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Active Statutory Schedule: 2026</strong> (0% personal income tax; GOSI New-System rates updated{' '}
            <strong>1 July 2026</strong> to 10.75% employee / 12.75% employer under Royal Decree M/273). New-System Saudi GOSI rates step up every{' '}
            <strong>1 July</strong> through 2028 (next scheduled change: 1 July 2027). If the year or GOSI schedule has changed and we haven&apos;t updated it yet, please{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${updateAlertSubject}`}
              className="font-semibold underline hover:text-amber-700 dark:hover:text-amber-100"
            >
              email us at {CONTACT_EMAIL}
            </a>{' '}
            or notify us via our{' '}
            <Link
              href="/contact"
              className="font-semibold underline hover:text-amber-700 dark:hover:text-amber-100"
            >
              contact page
            </Link>{' '}
            so we can update it right away.
          </p>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-400 block text-[11px]">Authorities</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              GOSI &amp; ZATCA
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Active Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear} (Jul 2026 GOSI)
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

      {/* Main Input Workspace */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        {/* Mode Switcher: Gross-to-Net vs Reverse Net-to-Gross */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
          <div
            className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70 w-full sm:w-auto"
            role="tablist"
            aria-label="Calculation Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={calculatorMode === 'gross_to_net'}
              onClick={() => setCalculatorMode('gross_to_net')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${calculatorMode === 'gross_to_net'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              Gross-to-Net Salary
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={calculatorMode === 'net_to_gross'}
              onClick={() => setCalculatorMode('net_to_gross')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${calculatorMode === 'net_to_gross'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Reverse Net-to-Gross</span>
            </button>
          </div>

          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Currency: <strong className="text-slate-700 dark:text-slate-300">SAR</strong> (Saudi Riyal) · 0% Income Tax
          </span>
        </div>

        {/* Inline Validation Alert (Negative Input Blocked) */}
        {negativeInputNotice && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{negativeInputNotice}</span>
          </div>
        )}

        {/* Primary Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {calculatorMode === 'gross_to_net' ? (
            <div className="space-y-1.5">
              <label
                htmlFor={`${formId}-salary`}
                className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
              >
                Gross Salary ({METADATA.currency})
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 font-bold text-slate-400 select-none text-sm">
                  {METADATA.symbol}
                </span>
                <input
                  id={`${formId}-salary`}
                  type="text"
                  inputMode="decimal"
                  min={0}
                  value={grossSalaryInput}
                  onChange={(e) => handleGrossChange(e.target.value)}
                  placeholder="e.g. 20,000"
                  className="w-full pl-14 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Enter your contractual gross pay for the selected frequency below.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${formId}-target-net`}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Target Take-Home Net Pay ({METADATA.currency})
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setTargetNetFreq('monthly')}
                    className={`px-2.5 py-0.5 ${targetNetFreq === 'monthly'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetNetFreq('annual')}
                    className={`px-2.5 py-0.5 ${targetNetFreq === 'annual'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    Annual
                  </button>
                </div>
              </div>
              <div className="relative flex items-center">
                <span className="absolute left-4 font-bold text-slate-400 select-none text-sm">
                  {METADATA.symbol}
                </span>
                <input
                  id={`${formId}-target-net`}
                  type="text"
                  inputMode="decimal"
                  min={0}
                  value={targetNetInput}
                  onChange={(e) => handleTargetNetChange(e.target.value)}
                  placeholder={targetNetFreq === 'monthly' ? 'e.g. 18,000' : 'e.g. 216,000'}
                  className="w-full pl-14 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Solves the exact gross SAR salary needed to take home your target net pay (including above the SAR 45,000/mo GOSI cap).
              </p>
            </div>
          )}

          {/* Nationality / GOSI Cohort Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-cohort`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Nationality / 2026 GOSI Cohort
            </label>
            <select
              id={`${formId}-cohort`}
              value={cohort}
              onChange={(e) => setCohort(e.target.value as SaudiWorkerCohort)}
              className="w-full py-3 px-3.5 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="expatriate">{SAUDI_GOSI_2026.rates.expatriate.label}</option>
              <option value="national_legacy">{SAUDI_GOSI_2026.rates.national_legacy.label}</option>
              <option value="national_new">{SAUDI_GOSI_2026.rates.national_new.label}</option>
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {cohort === 'expatriate'
                ? '0% personal income tax & 0% employee GOSI. Employer pays 2% Occupational Hazards.'
                : cohort === 'national_legacy'
                  ? 'Pre-3 July 2024 GOSI contributors stay fixed at 9.75% employee / 11.75% employer even if changing jobs.'
                  : 'First-time Saudi entrants registered on/after 3 July 2024 pay 10.75% employee / 12.75% employer from 1 July 2026.'}
            </p>
          </div>
        </div>

        {/* Pay Frequency Selector (Gross-to-Net mode) */}
        {calculatorMode === 'gross_to_net' && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Input Pay Frequency (6 Input Modes · 9 Schedule Views Below)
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
                          setGrossSalaryInput(String(Math.round(converted * 100) / 100));
                        }
                        if (parsedExemptPeriod > 0) {
                          const currentExemptAnnual =
                            parsedExemptPeriod * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                          const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                          const convertedExempt = currentExemptAnnual / nextPeriods;
                          setExemptAllowanceInput(String(Math.round(convertedExempt * 100) / 100));
                        }
                        setFrequency(freq);
                      }
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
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
        )}

        {/* Progressive Disclosure: Optional Basic + Housing vs. Exempt Allowances Split */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAllowanceSplit((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            aria-expanded={showAllowanceSplit}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>
              {showAllowanceSplit
                ? 'Hide Exempt Allowances (Transport / Food / Phone)'
                : 'Separate Exempt Allowances (Transport, Food, Phone) from GOSI Base'}
            </span>
            {showAllowanceSplit ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showAllowanceSplit && (
            <div className="mt-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label
                  htmlFor={`${formId}-exempt`}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  GOSI-Exempt Allowances per{' '}
                  {calculatorMode === 'gross_to_net' ? frequency : targetNetFreq} ({METADATA.currency})
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  GOSI applies to <strong>Basic + Housing</strong> only
                </span>
              </div>
              <div className="relative flex items-center max-w-md">
                <span className="absolute left-3.5 font-bold text-slate-400 select-none text-xs">
                  {METADATA.symbol}
                </span>
                <input
                  id={`${formId}-exempt`}
                  type="text"
                  inputMode="decimal"
                  min={0}
                  value={exemptAllowanceInput}
                  onChange={(e) => handleExemptAllowanceChange(e.target.value)}
                  placeholder="e.g. 1,500 (transport / phone)"
                  className="w-full pl-12 pr-4 py-2.5 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Under GOSI rules, contributions are calculated on <strong>Basic Salary + Housing Allowance</strong> (min SAR 1,500/mo, max SAR 45,000/mo). Any transport, food, or communication allowance entered here stays in your gross and net pay without triggering GOSI deductions.
              </p>
            </div>
          )}
        </div>

        {/* Quick Salary Presets & Optional Voluntary Savings Drawer */}
        {calculatorMode === 'gross_to_net' ? (
          <SalaryPresetBar
            currency={METADATA.currency}
            symbol={METADATA.symbol}
            presets={[
              { label: 'SAR 10,000 / mo', amount: '10000', freq: 'monthly' },
              { label: 'SAR 15,000 / mo', amount: '15000', freq: 'monthly' },
              { label: 'SAR 20,000 / mo', amount: '20000', freq: 'monthly' },
              { label: 'SAR 35,000 / mo', amount: '35000', freq: 'monthly' },
              { label: 'SAR 45,000 / mo', amount: '45000', freq: 'monthly' },
              { label: 'SAR 600,000 / yr', amount: '600000', freq: 'annual' },
            ]}
            onSelectPreset={(amt, freq) => {
              setNegativeInputNotice(null);
              setGrossSalaryInput(amt);
              if (freq) setFrequency(freq);
            }}
            preTaxDeductionInput={preTaxDeductionInput}
            onPreTaxDeductionChange={handlePreTaxChange}
            preTaxDeductionLabel="Annual Voluntary Savings / Supplemental Pension Contribution"
            preTaxDeductionHint="Optional employee savings deduction (reduces take-home net pay without altering statutory GOSI)."
          />
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Quick Target Net:
            </span>
            {[
              { label: 'SAR 15,000 / mo', amt: '15000', freq: 'monthly' as const },
              { label: 'SAR 18,000 / mo', amt: '18000', freq: 'monthly' as const },
              { label: 'SAR 20,000 / mo', amt: '20000', freq: 'monthly' as const },
              { label: 'SAR 35,000 / mo', amt: '35000', freq: 'monthly' as const },
              { label: 'SAR 50,000 / mo', amt: '50000', freq: 'monthly' as const },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setNegativeInputNotice(null);
                  setTargetNetFreq(p.freq);
                  setTargetNetInput(p.amt);
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-300 border border-slate-200/80 dark:border-slate-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          MODE B: REVERSE NET-TO-GROSS RESULTS CARD (ABOVE THE FOLD)
         ===================================================================== */}
      {calculatorMode === 'net_to_gross' &&
        (reverseSolution ? (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-indigo-600 to-blue-700 dark:from-indigo-700 dark:to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                    Required Gross Salary ({targetNetFreq}) · {activeSchedule.shortLabel}
                  </span>
                  <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                    {formatCurrency(
                      targetNetFreq === 'monthly'
                        ? reverseSolution.requiredMonthlyGross
                        : reverseSolution.requiredAnnualGross,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </div>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs text-blue-100 block">
                    {targetNetFreq === 'monthly' ? 'Required Annual Gross' : 'Required Monthly Gross'}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold tabular-nums">
                    {formatCurrency(
                      targetNetFreq === 'monthly'
                        ? reverseSolution.requiredAnnualGross
                        : reverseSolution.requiredMonthlyGross,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="text-[11px] text-blue-100 block">Target Net (Monthly)</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      reverseSolution.annualNet / 12,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-blue-100 block">Employee GOSI (Monthly)</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      reverseSolution.taxResult.employeeSocial / 12,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-blue-100 block">Employer GOSI (Monthly)</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      reverseSolution.taxResult.employerSocial / 12,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-blue-100 block">Total Employer Cost (Monthly)</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      reverseSolution.annualEmployerCost / 12,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
                <span className="text-xs text-blue-100">
                  {reverseSolution.taxResult.isCapApplied
                    ? 'SAR 45,000/month GOSI ceiling reached — income above SAR 45,000/mo has 0% additional GOSI.'
                    : cohort === 'expatriate'
                      ? 'Expatriates pay 0% PIT and 0% employee GOSI — required gross equals target net (plus any voluntary savings).'
                      : `Solved using ${(activeSchedule.employeeTotal * 100).toFixed(2)}% employee GOSI rate.`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal =
                      targetNetFreq === 'monthly'
                        ? Math.round(reverseSolution.requiredMonthlyGross * 100) / 100
                        : Math.round(reverseSolution.requiredAnnualGross * 100) / 100;
                    setFrequency(targetNetFreq);
                    setGrossSalaryInput(String(nextVal));
                    setCalculatorMode('gross_to_net');
                  }}
                  className="px-4 py-2 rounded-xl bg-white text-blue-700 font-bold text-xs hover:bg-blue-50 transition-colors shadow-xs"
                >
                  Open Full Payslip &amp; CSV Breakdown →
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              <Target className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                Enter Your Target Take-Home Pay in SAR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Enter your desired monthly or annual net salary above to calculate the exact contractual gross SAR offer required under 2026 GOSI rules.
              </p>
            </div>
          </div>
        ))}

      {/* =====================================================================
          MODE A: GROSS-TO-NET RESULTS SECTION
         ===================================================================== */}
      {calculatorMode === 'gross_to_net' &&
        (result ? (
          <div className="space-y-6">
            {/* Hero Result Card: Net Take-Home Pay */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                    Estimated Take-Home Pay ({frequency}) · {activeSchedule.shortLabel}
                  </span>
                  <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                    {formatCurrency(
                      result.periodNet,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </div>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs text-blue-100 block">Annual Net Salary</span>
                  <span className="text-xl sm:text-2xl font-bold tabular-nums">
                    {formatCurrency(
                      result.annualNet,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                <div>
                  <span className="text-[11px] text-blue-100 block">Gross ({frequency})</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      result.periodGross,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-blue-100 block">Income Tax (0%)</span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatCurrency(
                      result.periodTax,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-blue-100 block">Employee GOSI</span>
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

            {/* Cap / Floor Status Notice */}
            {(result.rawRes.isCapApplied || result.rawRes.isFloorApplied) && (
              <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  {result.rawRes.isCapApplied ? (
                    <span>
                      <strong>SAR 45,000/month GOSI Ceiling Applied:</strong> Your insurable wage exceeds the statutory maximum of{' '}
                      <strong>SAR 45,000/month (SAR 540,000/year)</strong>. GOSI is capped at this ceiling, and all earnings above SAR 45,000/month are 100% exempt from additional GOSI deductions.
                    </span>
                  ) : (
                    <span>
                      <strong>SAR 1,500/month GOSI Minimum Floor Applied:</strong> Your insurable wage is below the statutory minimum contributory wage of{' '}
                      <strong>SAR 1,500/month (SAR 18,000/year)</strong>, so GOSI is calculated on the SAR 1,500/month statutory floor.
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">Effective Income Tax</span>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatPercent(result.effectiveTaxRate)}
                </div>
                <p className="text-[11px] text-slate-400">0% ZATCA personal income tax on wages</p>
              </div>

              <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Total Payroll Deductions
                </span>
                <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatPercent(result.effectiveTotalRate)}
                </div>
                <p className="text-[11px] text-slate-400">
                  Employee GOSI + any voluntary savings as % of gross
                </p>
              </div>

              <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Total Employer Cost (Monthly)
                </span>
                <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(
                    result.annualEmployerCost / 12,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Gross + {(activeSchedule.employerTotal * 100).toFixed(2)}% employer GOSI (capped at 45k/mo)
                </p>
              </div>
            </div>

            {/* Waterfall Reconciliation Ledger (Clean: Employer GOSI strictly separated below Net Pay) */}
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Annual Payroll Waterfall Ledger</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const csvRows = [
                      ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
                      [
                        'Contractual Gross Salary',
                        result.periodGross.toFixed(2),
                        result.annualGross.toFixed(2),
                      ],
                      [
                        'GOSI Insurable Base (Basic + Housing, Capped)',
                        (result.rawRes.gosiContributoryBase / periodsPerYear).toFixed(2),
                        result.rawRes.gosiContributoryBase.toFixed(2),
                      ],
                      [
                        'Personal Income Tax (0%)',
                        result.periodTax.toFixed(2),
                        result.annualIncomeTax.toFixed(2),
                      ],
                      [
                        `Employee GOSI (${(activeSchedule.employeeTotal * 100).toFixed(2)}%)`,
                        result.periodEmployeeSocial.toFixed(2),
                        result.annualEmployeeSocial.toFixed(2),
                      ],
                      [
                        'Voluntary Savings / Pre-Tax Deduction',
                        (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                        result.annualPreTaxDeductions.toFixed(2),
                      ],
                      [
                        'Total Employee Deductions',
                        (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                        result.annualTotalDeductions.toFixed(2),
                      ],
                      [
                        'Net Take-Home Pay',
                        result.periodNet.toFixed(2),
                        result.annualNet.toFixed(2),
                      ],
                      [
                        `Employer GOSI (${(activeSchedule.employerTotal * 100).toFixed(2)}%)`,
                        (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                        result.annualEmployerSocial.toFixed(2),
                      ],
                      [
                        'Total Employer Cost (CTC)',
                        result.periodEmployerCost.toFixed(2),
                        result.annualEmployerCost.toFixed(2),
                      ],
                      ['Worker Cohort', activeSchedule.shortLabel, cohort],
                      ['Ruleset ID', METADATA.rulesetId, taxYear],
                    ];
                    const csvContent = csvRows
                      .map((r) => r.map((v) => csvSafeCell(v)).join(','))
                      .join('\r\n');
                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `saudi-arabia-payslip-${taxYear}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors"
                >
                  Export CSV Payslip
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Gross Contractual Salary
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(
                      result.annualGross,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>

                {result.annualExemptAllowances > 0 && (
                  <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400">
                      GOSI-Exempt Allowances Included Above (Not Deducted)
                    </span>
                    <span className="font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatCurrency(
                        result.annualExemptAllowances,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Personal Income Tax (ZATCA)
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    SAR 0.00 (0% Rate)
                  </span>
                </div>

                {result.rawRes.employeeAnnuities > 0 && (
                  <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                    <span className="text-slate-600 dark:text-slate-400">
                      GOSI Employee Annuities ({(activeSchedule.employeeAnnuities * 100).toFixed(1)}%)
                    </span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                      −
                      {formatCurrency(
                        result.rawRes.employeeAnnuities,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                )}

                {result.rawRes.employeeSaned > 0 && (
                  <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                    <span className="text-slate-600 dark:text-slate-400">
                      SANED Unemployment Insurance (0.75%)
                    </span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                      −
                      {formatCurrency(
                        result.rawRes.employeeSaned,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                )}

                {result.annualPreTaxDeductions > 0 && (
                  <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                    <span className="text-slate-600 dark:text-slate-400">
                      Voluntary Savings / Supplemental Pension
                    </span>
                    <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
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

                <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/30 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                  <span className="font-bold text-blue-900 dark:text-blue-200">
                    = Net Annual Spendable Income
                  </span>
                  <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                    {formatCurrency(
                      result.annualNet,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>

                {/* Employer Cost Block (Strictly separate — does not reduce employee net pay) */}
                {result.annualEmployerSocial > 0 && (
                  <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Employer-Side Statutory GOSI (Cost to Company)</span>
                    </div>
                    {result.rawRes.employerAnnuities > 0 && (
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span>
                          Employer Annuities ({(activeSchedule.employerAnnuities * 100).toFixed(1)}%)
                        </span>
                        <span className="font-medium tabular-nums">
                          +
                          {formatCurrency(
                            result.rawRes.employerAnnuities,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </span>
                      </div>
                    )}
                    {result.rawRes.employerSaned > 0 && (
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span>Employer SANED (0.75%)</span>
                        <span className="font-medium tabular-nums">
                          +
                          {formatCurrency(
                            result.rawRes.employerSaned,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Employer Occupational Hazards (2.0%)</span>
                      <span className="font-medium tabular-nums">
                        +
                        {formatCurrency(
                          result.rawRes.employerHazard,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5 border-t border-gray-100 dark:border-slate-800/80">
                      <span>
                        Total Employer Payroll Cost (Gross +{' '}
                        {(activeSchedule.employerTotal * 100).toFixed(2)}% GOSI)
                      </span>
                      <span className="tabular-nums">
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

            {/* Visual Allocation Bar, 9-Period Schedule Matrix, CSV/Print Export & Reverse Solver */}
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
                const effPre = Math.min(candGross, parsedPreTax);
                const r = calculateSaudiTax(candGross, cohort, taxYear, annualExemptAllowances);
                const tot = r.incomeTax + r.employeeSocial + effPre;
                return {
                  annualNet: Math.max(0, candGross - tot),
                  annualIncomeTax: r.incomeTax,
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
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>

            {/* Browser Processing Note */}
            <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong>Local Browser Calculation:</strong> Salary arithmetic and CSV exports execute directly in your browser without sending your pay figures to a server.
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
                Enter Gross Salary to Compute 2026 Net Take-Home Pay
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Enter your SAR compensation or choose a preset above to view 2026 GOSI &amp; SANED deductions, net pay across 9 pay periods, employer cost, and CSV payslip export.
              </p>
            </div>
          </div>
        ))}
    </div>
  );
}