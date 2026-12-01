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
} from 'lucide-react';
import { CONTACT_EMAIL } from '@/config/site';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  IndiaTaxRegime,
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
   INDIA STATUTORY SALARY CALCULATOR ENGINE
   Authority: Income Tax Department of India (CBDT)
   Active Tax Year: FY 2026–27 (AY 2027–28) — Income-tax Act, 2025 & Union Budget 2026
   Ruleset: IN-CBDT-2026.3
   ========================================================================= */

export const METADATA = {
  code: 'IN',
  iso3: 'IND',
  name: 'India',
  flag: '🇮🇳',
  currency: 'INR',
  symbol: '₹',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: 'FY 2026-27 (AY 2027-28)',
  supportedTaxYears: ['FY 2026-27 (AY 2027-28)'],
  hasRegions: false,
  rulesetId: 'IN-CBDT-2026.3',
  ruleVersion:
    'Income-tax Act, 2025 & Union Budget 2026 (Finance Act, 2026) — FY 2026–27 / AY 2027–28',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Income Tax Department of India (CBDT)',
  sources: [
    {
      authority: 'Income Tax Department / CBDT',
      title:
        'Individual Income Tax Slabs & Section 115BAC / Income-tax Act, 2025 (FY 2026–27 / AY 2027–28)',
      url: 'https://www.incometax.gov.in/iec/fportal/',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-02-01',
      effectiveDate: '2026-04-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Ministry of Finance, Government of India',
      title: 'Union Budget 2026 & Finance Act, 2026 — Direct Tax Proposals',
      url: 'https://incometaxindia.gov.in',
      sourceType: 'LEGISLATION',
      publicationDate: '2026-02-01',
      effectiveDate: '2026-04-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    'FY 2026–27 (AY 2027–28) salaried income tax under the Income-tax Act, 2025 & Union Budget 2026: 7-slab New Tax Regime (0%–30%, ₹75,000 standard deduction, Section 87A / Section 157 full rebate up to ₹12,00,000 taxable income / ₹12,75,000 gross with statutory marginal relief), 4-slab Old Tax Regime (₹50,000 standard deduction, ₹5,00,000 rebate, Chapter VI-A deductions), tiered surcharges above ₹50 Lakh with marginal relief (25% cap New / 37% Old), and 4% Health & Education Cess.',
  knownExclusions: [
    'Employee & Employer Provident Fund (EPF 12%, including the 17 September 2026 ₹25,000/month statutory wage ceiling = ₹3,000/month)',
    'State-level Professional Tax (e.g., ₹200/month / ₹2,500/year in Maharashtra, Karnataka, West Bengal)',
    'Employer Gratuity accrual (4.81% of Basic), ESI, and variable/performance bonus splits',
    'Formula-based 8-metro 50% / non-metro 40% House Rent Allowance (HRA) calculator (enter your pre-computed Old Regime exempt HRA in the Old Regime deductions field)',
  ],
  disclaimerNote:
    'Models FY 2026–27 (AY 2027–28) Indian salaried income tax, surcharge, and 4% Health & Education Cess under both the New Tax Regime (default) and Old Tax Regime. Post-tax take-home pay excludes EPF, state Professional Tax, and employer Gratuity. Calculations are for planning and estimation and do not constitute formal tax or filing advice.',
  popular: true,
};

const NEW_REGIME_BRACKETS_2026_27: TaxBracket[] = [
  { min: 0, max: 400000, rate: 0.0, baseTax: 0 },
  { min: 400000, max: 800000, rate: 0.05, baseTax: 0 },
  { min: 800000, max: 1200000, rate: 0.1, baseTax: 20000 },
  { min: 1200000, max: 1600000, rate: 0.15, baseTax: 60000 },
  { min: 1600000, max: 2000000, rate: 0.2, baseTax: 120000 },
  { min: 2000000, max: 2400000, rate: 0.25, baseTax: 200000 },
  { min: 2400000, max: null, rate: 0.3, baseTax: 300000 },
];

const OLD_REGIME_BRACKETS_2026_27: TaxBracket[] = [
  { min: 0, max: 250000, rate: 0.0, baseTax: 0 },
  { min: 250000, max: 500000, rate: 0.05, baseTax: 0 },
  { min: 500000, max: 1000000, rate: 0.2, baseTax: 12500 },
  { min: 1000000, max: null, rate: 0.3, baseTax: 112500 },
];

function getSurchargeRate(taxableIncome: number, regime: IndiaTaxRegime): number {
  if (taxableIncome <= 5000000) return 0;
  if (taxableIncome <= 10000000) return 0.1;
  if (taxableIncome <= 20000000) return 0.15;
  if (taxableIncome <= 50000000) return 0.25;
  return regime === 'new' ? 0.25 : 0.37;
}

function calculateSurchargeWithMarginalRelief(
  taxableIncome: number,
  taxAfterRebate: number,
  regime: IndiaTaxRegime,
  brackets: TaxBracket[]
): { surcharge: number; surchargeRate: number; surchargeMarginalRelief: number } {
  const surchargeRate = getSurchargeRate(taxableIncome, regime);
  if (surchargeRate === 0 || taxAfterRebate <= 0) {
    return { surcharge: 0, surchargeRate: 0, surchargeMarginalRelief: 0 };
  }

  const rawSurcharge = taxAfterRebate * surchargeRate;
  const rawTotalBeforeCess = taxAfterRebate + rawSurcharge;

  // Determine the immediate statutory surcharge threshold crossed
  let threshold = 5000000;
  let prevSurchargeRate = 0;
  if (taxableIncome > 50000000 && regime === 'old') {
    threshold = 50000000;
    prevSurchargeRate = 0.25;
  } else if (taxableIncome > 20000000) {
    threshold = 20000000;
    prevSurchargeRate = 0.15;
  } else if (taxableIncome > 10000000) {
    threshold = 10000000;
    prevSurchargeRate = 0.1;
  } else {
    threshold = 5000000;
    prevSurchargeRate = 0;
  }

  const taxAtThreshold = calculateProgressiveTax(threshold, brackets).totalTax;
  const totalAtThreshold = taxAtThreshold * (1 + prevSurchargeRate);
  const maxAllowedBeforeCess = totalAtThreshold + (taxableIncome - threshold);

  if (rawTotalBeforeCess > maxAllowedBeforeCess) {
    const adjustedSurcharge = Math.max(0, maxAllowedBeforeCess - taxAfterRebate);
    return {
      surcharge: adjustedSurcharge,
      surchargeRate,
      surchargeMarginalRelief: rawTotalBeforeCess - maxAllowedBeforeCess,
    };
  }

  return { surcharge: rawSurcharge, surchargeRate, surchargeMarginalRelief: 0 };
}

export interface IndiaTaxBreakdown {
  incomeTax: number;
  rebate87A: number;
  marginalRelief87A: number;
  surcharge: number;
  surchargeRate: number;
  surchargeMarginalRelief: number;
  cess: number;
  totalTax: number;
  standardDeduction: number;
  taxableIncome: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * India Income Tax Engine — FY 2026–27 (AY 2027–28)
 * Authority: CBDT / Income-tax Act, 2025 & Union Budget 2026
 * Supports New Tax Regime (default, Section 115BAC) & Old Tax Regime.
 */
export function calculateIndiaTax(
  grossTaxableAnnual: number,
  regime: IndiaTaxRegime = 'new',
  _taxYear = METADATA.defaultTaxYear
): IndiaTaxBreakdown {
  const safeGross = Number.isFinite(grossTaxableAnnual) && grossTaxableAnnual > 0 ? grossTaxableAnnual : 0;
  const standardDeduction = safeGross > 0 ? Math.min(safeGross, regime === 'new' ? 75000 : 50000) : 0;
  const taxableIncome = Math.max(0, safeGross - standardDeduction);

  const indiaBrackets = regime === 'new' ? NEW_REGIME_BRACKETS_2026_27 : OLD_REGIME_BRACKETS_2026_27;
  const taxCalc = calculateProgressiveTax(taxableIncome, indiaBrackets);
  const slabTax = taxCalc.totalTax;
  const { audits, marginalRate: slabMarginalRate } = taxCalc;

  let taxAfterRebate = slabTax;
  let rebate87A = 0;
  let marginalRelief87A = 0;

  // Section 87A / Section 157 Rebate & Marginal Relief (FY 2026–27)
  if (regime === 'new') {
    const rebateThreshold = 1200000;
    if (taxableIncome <= rebateThreshold) {
      rebate87A = slabTax;
      taxAfterRebate = 0;
    } else {
      const excessIncome = taxableIncome - rebateThreshold;
      if (slabTax > excessIncome) {
        marginalRelief87A = slabTax - excessIncome;
        taxAfterRebate = excessIncome;
      }
    }
  } else if (regime === 'old' && taxableIncome <= 500000) {
    rebate87A = slabTax;
    taxAfterRebate = 0;
  }

  // Tiered Surcharge & Surcharge Marginal Relief (> ₹50 Lakh)
  const { surcharge, surchargeRate, surchargeMarginalRelief } =
    calculateSurchargeWithMarginalRelief(taxableIncome, taxAfterRebate, regime, indiaBrackets);

  const taxPlusSurcharge = taxAfterRebate + surcharge;
  const cess = taxPlusSurcharge * 0.04;
  const totalTax = taxPlusSurcharge + cess;

  // Effective marginal rate on the next rupee earned (including surcharge & 4% cess)
  let effectiveMarginalRate = 0;
  if (taxAfterRebate > 0) {
    if (marginalRelief87A > 0) {
      // In the 87A marginal-relief zone, each extra ₹1 adds ₹1 base tax + 4% cess = 104%
      effectiveMarginalRate = 104;
    } else {
      effectiveMarginalRate = slabMarginalRate * (1 + surchargeRate) * 1.04;
    }
  }

  return {
    incomeTax: taxAfterRebate,
    rebate87A,
    marginalRelief87A,
    surcharge,
    surchargeRate,
    surchargeMarginalRelief,
    cess,
    totalTax,
    standardDeduction,
    taxableIncome,
    audits,
    marginalRate: effectiveMarginalRate,
  };
}

function sanitizePositiveNumericInput(raw: string): string {
  // Reject negative signs explicitly and allow only digits, commas, and one decimal point
  const trimmed = raw.trim();
  if (trimmed.startsWith('-')) return '';
  const cleaned = trimmed.replace(/[^0-9.,]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 2) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export default function IndiaSalaryCalculator() {
  const formId = useId();

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [oldRegimeDeductionInput, setOldRegimeDeductionInput] = useState<string>('');
  const [regime, setRegime] = useState<IndiaTaxRegime>('new');
  const [inputWarning, setInputWarning] = useState<string>('');

  const taxYear = METADATA.defaultTaxYear;

  const parsedGross = useMemo(() => {
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedOldRegimeDeductions = useMemo(() => {
    const cleaned = oldRegimeDeductionInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [oldRegimeDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    // Statutory Rule (Section 115BAC): Chapter VI-A (80C/80D/80CCD(1B)) & HRA are ONLY allowed under Old Regime.
    // Never subtract Old Regime 80C/HRA deductions from New Regime taxable income.
    const oldRegimeExemptions = Math.min(annualGross, parsedOldRegimeDeductions);
    const oldRegimeTaxableGross = Math.max(0, annualGross - oldRegimeExemptions);

    const newRegimeRes = calculateIndiaTax(annualGross, 'new', taxYear);
    const oldRegimeRes = calculateIndiaTax(oldRegimeTaxableGross, 'old', taxYear);

    const activeRes = regime === 'new' ? newRegimeRes : oldRegimeRes;
    const appliedChapterViaExemptions = regime === 'old' ? oldRegimeExemptions : 0;

    const annualIncomeTax = activeRes.totalTax;
    const annualEmployeeSocial = 0; // EPF & state PT excluded from this post-tax calculator
    const annualTotalDeductions = annualIncomeTax;
    const annualNet = Math.max(0, annualGross - annualIncomeTax);
    const annualEmployerSocial = 0;
    const annualEmployerCost = annualGross;

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = 0;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions: appliedChapterViaExemptions,
      oldRegimeExemptionsEntered: oldRegimeExemptions,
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
      marginalRate: activeRes.marginalRate,
      audits: activeRes.audits,
      rawRes: activeRes,
      newRegimeTax: newRegimeRes.totalTax,
      oldRegimeTax: oldRegimeRes.totalTax,
    };
  }, [annualGross, periodsPerYear, taxYear, regime, parsedOldRegimeDeductions]);

  const handleGrossChange = (raw: string) => {
    if (raw.trim().startsWith('-')) {
      setInputWarning('Salary cannot be negative. Enter a positive INR amount.');
      setGrossSalaryInput('');
      return;
    }
    setInputWarning('');
    setGrossSalaryInput(sanitizePositiveNumericInput(raw));
  };

  const handleOldRegimeDeductionChange = (raw: string) => {
    if (raw.trim().startsWith('-')) {
      setOldRegimeDeductionInput('');
      return;
    }
    setOldRegimeDeductionInput(sanitizePositiveNumericInput(raw));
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
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span
            className="text-4xl sm:text-5xl leading-none select-none pt-0.5"
            role="img"
            aria-label="India Flag"
          >
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                India Salary Calculator FY 2026–27 (New vs. Old Regime)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · FY 2026–27</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Calculate FY 2026–27 (AY 2027–28) post-tax net salary in INR under Section 115BAC New
              vs. Old Tax Regime, ₹75,000 standard deduction, ₹12.75L zero-tax rebate, surcharges,
              4% cess, reverse net-to-gross pay, and CSV export.
            </p>
          </div>
        </div>

        {/* Active Tax Year & Update Notification Banner */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">
              Active Tax Year: FY 2026–27 / AY 2027–28 (1 April 2026 – 31 March 2027).
            </strong>{' '}
            India&apos;s financial year resets every <strong>1 April</strong> following the Union
            Budget (currently aligned with the Income-tax Act, 2025 and Union Budget 2026). If the
            tax year has changed and we haven&apos;t updated the slabs or rebates yet, please{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                'India Salary Calculator — Tax Year Update Request'
              )}`}
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              email us ({CONTACT_EMAIL})
            </a>{' '}
            or notify us via{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              Contact
            </Link>{' '}
            so we can update it right away.
          </p>
        </div>
      </header>

      {/* 4-Point Statutory Metadata & Verification Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.sourceAuthority}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Ruleset ID</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Active Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear}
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
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            FY 2026–27 Statutory Scope:{' '}
          </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Gross Taxable Salary ({METADATA.currency})
            </label>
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
                onChange={(e) => handleGrossChange(e.target.value)}
                placeholder="e.g. 15,00,000"
                aria-describedby={inputWarning ? `${formId}-salary-warn` : undefined}
                className="w-full pl-11 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {inputWarning && (
              <p
                id={`${formId}-salary-warn`}
                role="alert"
                className="text-[11px] font-medium text-rose-600 dark:text-rose-400"
              >
                {inputWarning}
              </p>
            )}
          </div>

          {/* Tax Regime */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-regime`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Tax Regime (FY 2026–27)
            </label>
            <select
              id={`${formId}-regime`}
              value={regime}
              onChange={(e) => setRegime(e.target.value as IndiaTaxRegime)}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="new">New Regime (Sec 115BAC — Default)</option>
              <option value="old">Old Regime (4 Slabs + Ch. VI-A)</option>
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Input Pay Frequency (6 Synchronized Cycles)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(
              ['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]
            ).map((freq) => (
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
                    setFrequency(freq);
                  }
                }}
                className={`py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {freq.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Old-Regime-Only Chapter VI-A Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '₹8,00,000 / yr', amount: '800000', freq: 'annual' },
            { label: '₹12,00,000 / yr', amount: '1200000', freq: 'annual' },
            { label: '₹12,75,000 / yr', amount: '1275000', freq: 'annual' },
            { label: '₹18,00,000 / yr', amount: '1800000', freq: 'annual' },
            { label: '₹25,00,000 / yr', amount: '2500000', freq: 'annual' },
            { label: '₹1,00,000 / mo', amount: '100000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setInputWarning('');
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={oldRegimeDeductionInput}
          onPreTaxDeductionChange={handleOldRegimeDeductionChange}
          preTaxDeductionLabel="Old Regime Annual Deductions (Section 80C / 80D / 80CCD(1B) / Exempt HRA)"
          preTaxDeductionHint="Applied strictly to the Old Tax Regime (disallowed under Section 115BAC New Regime). Enter total eligible Chapter VI-A & HRA exemptions to compare your Old vs. New breakeven."
        />

        {/* Statutory Guardrail Note when user enters Old Regime deductions while New Regime is selected */}
        {regime === 'new' && parsedOldRegimeDeductions > 0 && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>New Regime Rule (Sec 115BAC):</strong> Section 80C, 80D, and HRA deductions
              are disallowed under the New Tax Regime (only the ₹75,000 standard deduction applies).
              Your entered{' '}
              <strong>
                ₹{Math.round(parsedOldRegimeDeductions).toLocaleString('en-IN')}
              </strong>{' '}
              is applied only to the <strong>Old Regime</strong> side of the comparison card below
              so you can check your breakeven accurately.
            </span>
          </div>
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
                  Post-Tax Take-Home Pay ({frequency} ·{' '}
                  {regime === 'new' ? 'New Regime' : 'Old Regime'})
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
                <span className="text-xs text-blue-100 block">Annual Net (Post-Tax)</span>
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
                <span className="text-[11px] text-blue-100 block">Income Tax + Cess</span>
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
                <span className="text-[11px] text-blue-100 block">EPF / State PT</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  Not deducted (₹0)
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Post-Tax Retention</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatPercent((result.annualNet / result.annualGross) * 100)}
                </span>
              </div>
            </div>
          </div>

          {/* New Regime vs Old Regime Instant Comparison Banner */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-emerald-200 dark:border-emerald-900/50 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Section 115BAC New Regime vs. Old Regime Comparison ({taxYear})
              </h3>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {result.newRegimeTax === result.oldRegimeTax
                  ? 'Both regimes result in identical tax'
                  : result.newRegimeTax < result.oldRegimeTax
                    ? `New Regime saves ₹${Math.round(result.oldRegimeTax - result.newRegimeTax).toLocaleString('en-IN')}/yr`
                    : `Old Regime saves ₹${Math.round(result.newRegimeTax - result.oldRegimeTax).toLocaleString('en-IN')}/yr`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setRegime('new')}
                className={`text-left p-3.5 rounded-2xl border transition-all ${regime === 'new'
                    ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 ring-1 ring-blue-600'
                    : 'border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
              >
                <div className="font-bold text-slate-900 dark:text-white flex justify-between gap-2">
                  <span>New Tax Regime (Section 115BAC)</span>
                  {regime === 'new' && (
                    <span className="text-[10px] uppercase text-blue-600 dark:text-blue-400">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(result.newRegimeTax, METADATA.currency, METADATA.symbol, 0)} / yr
                  tax
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Net Monthly:{' '}
                  {formatCurrency(
                    (result.annualGross - result.newRegimeTax) / 12,
                    METADATA.currency,
                    METADATA.symbol,
                    0
                  )}
                  /mo · Std Ded: ₹75,000
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRegime('old')}
                className={`text-left p-3.5 rounded-2xl border transition-all ${regime === 'old'
                    ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 ring-1 ring-blue-600'
                    : 'border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
              >
                <div className="font-bold text-slate-900 dark:text-white flex justify-between gap-2">
                  <span>Old Tax Regime (4 Slabs)</span>
                  {regime === 'old' && (
                    <span className="text-[10px] uppercase text-blue-600 dark:text-blue-400">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(result.oldRegimeTax, METADATA.currency, METADATA.symbol, 0)} / yr
                  tax
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Net Monthly:{' '}
                  {formatCurrency(
                    (result.annualGross - result.oldRegimeTax) / 12,
                    METADATA.currency,
                    METADATA.symbol,
                    0
                  )}
                  /mo · Std Ded: ₹50,000
                  {result.oldRegimeExemptionsEntered > 0
                    ? ` + ₹${Math.round(result.oldRegimeExemptionsEntered).toLocaleString('en-IN')} Ch. VI-A`
                    : ''}
                </div>
              </button>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Total tax (incl. surcharge &amp; 4% cess) / gross
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Net Taxable Income</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(
                  result.rawRes.taxableIncome,
                  METADATA.currency,
                  METADATA.symbol,
                  0
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                After ₹{result.rawRes.standardDeduction.toLocaleString('en-IN')} std deduction
                {result.annualPreTaxDeductions > 0 ? ' & Ch. VI-A' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal Tax Rate (incl. Cess)
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {result.rawRes.marginalRelief87A > 0
                  ? 'Section 87A marginal relief zone (>₹12L taxable)'
                  : `Applied to your next ${METADATA.currency} earned`}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Tax &amp; Take-Home Waterfall Ledger ({taxYear})</span>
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
                      'Gross Taxable Salary',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'Standard Deduction',
                      (result.rawRes.standardDeduction / periodsPerYear).toFixed(2),
                      result.rawRes.standardDeduction.toFixed(2),
                    ],
                    [
                      'Old Regime Ch. VI-A / HRA Exemptions',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                      result.annualPreTaxDeductions.toFixed(2),
                    ],
                    [
                      'Net Taxable Income',
                      (result.rawRes.taxableIncome / periodsPerYear).toFixed(2),
                      result.rawRes.taxableIncome.toFixed(2),
                    ],
                    [
                      'Income Tax After Sec 87A Rebate',
                      (result.rawRes.incomeTax / periodsPerYear).toFixed(2),
                      result.rawRes.incomeTax.toFixed(2),
                    ],
                    [
                      'Surcharge (if Taxable > 50L)',
                      (result.rawRes.surcharge / periodsPerYear).toFixed(2),
                      result.rawRes.surcharge.toFixed(2),
                    ],
                    [
                      'Health & Education Cess (4%)',
                      (result.rawRes.cess / periodsPerYear).toFixed(2),
                      result.rawRes.cess.toFixed(2),
                    ],
                    [
                      'Total Income Tax Payable',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Post-Tax Net Take-Home (excl. EPF/PT)',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Effective Tax Rate (%)',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                    ],
                    ['Tax Regime', regime === 'new' ? 'New Regime (115BAC)' : 'Old Regime', taxYear],
                    ['Ruleset ID', METADATA.rulesetId, METADATA.lastVerifiedDate],
                  ];
                  const csvContent = csvRows
                    .map((r) =>
                      r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
                    )
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'india-payslip-2026-27.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Taxable Salary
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

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Standard Deduction ({regime === 'new' ? 'New Regime' : 'Old Regime'})
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(
                    result.rawRes.standardDeduction,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Old Regime Chapter VI-A / HRA Exemptions
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    {formatCurrency(
                      result.annualPreTaxDeductions,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Income Tax (after Sec 87A Rebate
                  {result.rawRes.marginalRelief87A > 0 ? ' & Marginal Relief' : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.incomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.rebate87A > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Section 87A / Sec 157 Tax Rebate Applied
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.rebate87A,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              {result.rawRes.marginalRelief87A > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Section 87A Marginal Relief Applied (Above ₹12L Taxable)
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.marginalRelief87A,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              {result.rawRes.surcharge > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Surcharge ({Math.round(result.rawRes.surchargeRate * 100)}% tier
                    {result.rawRes.surchargeMarginalRelief > 0 ? ', incl. marginal relief' : ''})
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.surcharge,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Health &amp; Education Cess (4%)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.cess,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-2 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Annual Post-Tax Take-Home (excl. EPF &amp; PT)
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
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Statutory Slab-by-Slab Tax Audit ({regime === 'new' ? 'New Regime' : 'Old Regime'} ·{' '}
                {taxYear})
              </h3>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[560px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Slab</th>
                      <th className="py-2 px-2">Taxable Income Band</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Slab</th>
                      <th className="py-2 pl-2 text-right">Slab Tax (pre-Rebate)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                        <td className="py-2 pr-2 font-semibold">Slab {a.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.min, METADATA.currency, METADATA.symbol, 0)}
                          {' – '}
                          {a.max !== null
                            ? formatCurrency(a.max, METADATA.currency, METADATA.symbol, 0)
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
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Visual Allocation Bar, Multi-Period Schedule, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              // Strictly respect Section 115BAC in reverse solver too:
              // Old Regime exemptions apply ONLY when Old Regime is selected.
              const oldExempt =
                regime === 'old' ? Math.min(candGross, parsedOldRegimeDeductions) : 0;
              const r = calculateIndiaTax(Math.max(0, candGross - oldExempt), regime, taxYear);
              const tax = r.totalTax;
              return {
                annualNet: Math.max(0, candGross - tax),
                annualIncomeTax: tax,
                annualEmployeeSocial: 0,
                annualTotalDeductions: tax,
                annualEmployerCost: candGross,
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
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                What This Calculator Excludes (Statutory Scope Notice):
              </span>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Client-Side Calculation:</strong> Your salary inputs and tax calculations run
              locally in your browser without requiring signup or submitting your figures to a
              server.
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
              Enter Gross Salary to Calculate FY 2026–27 Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your INR salary above or pick a preset to compare New vs. Old Tax Regime, check
              your ₹12.75L zero-tax rebate, solve reverse net-to-gross pay, and export CSV.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · No signup required</span>
          </div>
        </div>
      )}
    </div>
  );
}