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
  AlertCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CONTACT_EMAIL } from '@/config/site';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  UK_REGIONS,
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
   UNITED KINGDOM STATUTORY SALARY CALCULATOR ENGINE
   Authority: HM Revenue & Customs (HMRC) & Scottish Government
   Tax Year: 2026–2027 (6 April 2026 – 5 April 2027)
   Ruleset: UK-HMRC-2026.2
   ========================================================================= */

export const UK_2026_27_CONSTANTS = {
  personalAllowance: 12570,
  taperThreshold: 100000,
  taperUpperLimit: 125140,
  ewniBasicBandWidth: 37700, // £12,570 to £50,270
  scotlandStarterWidth: 3967, // £12,571 to £16,537 (19%)
  scotlandBasicUpper: 16956, // £16,538 to £29,526 (20%)
  scotlandIntermediateUpper: 31092, // £29,527 to £43,662 (21%)
  scotlandHigherUpper: 62430, // £43,663 to £75,000 (42%)
  niPrimaryThreshold: 12570,
  niUpperEarningsLimit: 50270,
  niEmployeeMainRate: 0.08,
  niEmployeeUpperRate: 0.02,
  niEmployerSecondaryThreshold: 5000,
  niEmployerRate: 0.15,
  employmentAllowance: 10500,
  autoEnrolmentLowerQE: 6240,
  autoEnrolmentUpperQE: 50270,
  autoEnrolmentEmployerRate: 0.03,
} as const;

export const UK_2026_27_STUDENT_LOAN_THRESHOLDS = {
  none: Infinity,
  plan1: 26900,
  plan2: 29385,
  plan4: 33795,
  plan5: 25000,
  postgrad: 21000,
} as const;

export const METADATA = {
  code: 'GB',
  iso3: 'GBR',
  name: 'United Kingdom',
  flag: '🇬🇧',
  currency: 'GBP',
  symbol: '£',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026-2027',
  supportedTaxYears: ['2026-2027'],
  hasRegions: true,
  defaultRegion: 'EWNI',
  rulesetId: 'UK-HMRC-2026.2',
  ruleVersion:
    'HMRC 2026/27 PAYE Bands, Scottish 6-Band Income Tax, Class 1 Employee & 15% Employer NI, and Student Loan Plans 1–5 & Postgrad',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'HM Revenue & Customs (HMRC)',
  sources: [
    {
      authority: 'HM Revenue & Customs (HMRC)',
      title: 'Rates and thresholds for employers 2026 to 2027',
      url: 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-01-30',
      effectiveDate: '2026-04-06',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Scottish Government (mygov.scot)',
      title: 'Scottish Income Tax: rates and bands 2026 to 2027',
      url: 'https://www.mygov.scot/scottish-income-tax/current-income-tax-rates',
      sourceType: 'LEGISLATION',
      publicationDate: '2026-02-26',
      effectiveDate: '2026-04-06',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '2026/27 Personal Allowance (£12,570 with £1-for-£2 taper above £100,000), England/Wales/NI PAYE (20%/40%/45%), Scottish 6-band Income Tax (19%–48%), Class 1 Employee NI (8% £12,570–£50,270; 2% above), Employer NI (15% above £5,000), Salary Sacrifice pre-tax pension relief, and Student Loans (Plans 1, 2, 4, 5 at 9% & Postgrad at 6%).',
  knownExclusions: [
    'Marriage Allowance transfers, Blind Person’s Allowance, and non-standard or emergency HMRC tax codes (assumes standard 1257L)',
    'Company car Benefit-in-Kind (BIK), private medical insurance, and irregular bonus/overtime pay-period adjustments',
    'Employer 3% statutory auto-enrolment pension (on £6,240–£50,270 qualifying earnings) and the £10,500 Employment Allowance (not automatically applied to Employer Cost)',
  ],
  disclaimerNote:
    'Models active 2026/27 HMRC PAYE (England, Wales, NI & Scotland), Class 1 Employee & Employer NI, Salary Sacrifice, and Student Loan repayments under standard tax code 1257L.',
  popular: true,
};

export interface UkTaxCalculationResult {
  incomeTax: number;
  nationalInsurance: number;
  employerNi: number;
  personalAllowance: number;
  audits: TaxBracketAudit[];
  /** Statutory top bracket rate (e.g., 20, 40, 45) */
  statutoryMarginalRate: number;
  /** Effective marginal income tax rate including £100k–£125,140 PA taper (60% EWNI / 67.5% Scotland) */
  marginalRate: number;
  /** Effective marginal combined rate including Employee NI (62% EWNI / 69.5% Scotland in taper zone) */
  effectiveMarginalCombinedRate: number;
  isInTaperZone: boolean;
  taperLossAmount: number;
}

// United Kingdom PAYE & Class 1 National Insurance Engine (2026–2027)
export function calculateUkTax(
  grossTaxableAnnual: number,
  region = 'EWNI',
  _taxYear = '2026-2027'
): UkTaxCalculationResult {
  const safeGross = Number.isFinite(grossTaxableAnnual) && grossTaxableAnnual > 0 ? grossTaxableAnnual : 0;

  let personalAllowance: number = UK_2026_27_CONSTANTS.personalAllowance;
  if (safeGross > UK_2026_27_CONSTANTS.taperThreshold) {
    const excess = safeGross - UK_2026_27_CONSTANTS.taperThreshold;
    personalAllowance = Math.max(0, UK_2026_27_CONSTANTS.personalAllowance - excess / 2);
  }
  const taperLossAmount = UK_2026_27_CONSTANTS.personalAllowance - personalAllowance;
  const isInTaperZone =
    safeGross > UK_2026_27_CONSTANTS.taperThreshold &&
    safeGross <= UK_2026_27_CONSTANTS.taperUpperLimit;

  const taxableIncome = Math.max(0, safeGross - personalAllowance);

  let ukBrackets: TaxBracket[];
  if (region === 'SCT') {
    // Scottish Devolved Income Tax Bands — Official 2026/27 (6 April 2026 – 5 April 2027)
    // Taxable earnings above Personal Allowance:
    // Starter 19%: £0 – £3,967 (£753.73)
    // Basic 20%: £3,967 – £16,956 (+£2,597.80 = £3,351.53)
    // Intermediate 21%: £16,956 – £31,092 (+£2,968.56 = £6,320.09)
    // Higher 42%: £31,092 – £62,430 (+£13,161.96 = £19,482.05)
    // Advanced 45%: £62,430 – (£125,140 - PA)
    // Top 48%: above (£125,140 - PA)
    const advancedCeiling = Math.max(
      UK_2026_27_CONSTANTS.scotlandHigherUpper,
      UK_2026_27_CONSTANTS.taperUpperLimit - personalAllowance
    );
    ukBrackets = [
      { min: 0, max: UK_2026_27_CONSTANTS.scotlandStarterWidth, rate: 0.19, baseTax: 0 },
      {
        min: UK_2026_27_CONSTANTS.scotlandStarterWidth,
        max: UK_2026_27_CONSTANTS.scotlandBasicUpper,
        rate: 0.2,
        baseTax: 753.73,
      },
      {
        min: UK_2026_27_CONSTANTS.scotlandBasicUpper,
        max: UK_2026_27_CONSTANTS.scotlandIntermediateUpper,
        rate: 0.21,
        baseTax: 3351.53,
      },
      {
        min: UK_2026_27_CONSTANTS.scotlandIntermediateUpper,
        max: UK_2026_27_CONSTANTS.scotlandHigherUpper,
        rate: 0.42,
        baseTax: 6320.09,
      },
      {
        min: UK_2026_27_CONSTANTS.scotlandHigherUpper,
        max: advancedCeiling,
        rate: 0.45,
        baseTax: 19482.05,
      },
      {
        min: advancedCeiling,
        max: null,
        rate: 0.48,
        baseTax: 47701.55,
      },
    ];
  } else {
    // England, Wales & Northern Ireland standard PAYE bands — 2026/27
    const higherCeiling = Math.max(
      UK_2026_27_CONSTANTS.ewniBasicBandWidth,
      UK_2026_27_CONSTANTS.taperUpperLimit - personalAllowance
    );
    ukBrackets = [
      { min: 0, max: UK_2026_27_CONSTANTS.ewniBasicBandWidth, rate: 0.2, baseTax: 0 },
      {
        min: UK_2026_27_CONSTANTS.ewniBasicBandWidth,
        max: higherCeiling,
        rate: 0.4,
        baseTax: 7540,
      },
      {
        min: higherCeiling,
        max: null,
        rate: 0.45,
        baseTax: 42516,
      },
    ];
  }

  const { totalTax: incomeTax, audits, marginalRate: statutoryMarginalRate } = calculateProgressiveTax(
    taxableIncome,
    ukBrackets
  );

  // Employee Class 1 NI (Category A): 8% £12,570–£50,270 (PT→UEL), 2% above £50,270
  let nationalInsurance = 0;
  let marginalNiRate = 0;
  if (safeGross > UK_2026_27_CONSTANTS.niPrimaryThreshold) {
    const mainBand =
      Math.min(safeGross, UK_2026_27_CONSTANTS.niUpperEarningsLimit) -
      UK_2026_27_CONSTANTS.niPrimaryThreshold;
    nationalInsurance += mainBand * UK_2026_27_CONSTANTS.niEmployeeMainRate;
    marginalNiRate = 8;
    if (safeGross > UK_2026_27_CONSTANTS.niUpperEarningsLimit) {
      nationalInsurance +=
        (safeGross - UK_2026_27_CONSTANTS.niUpperEarningsLimit) *
        UK_2026_27_CONSTANTS.niEmployeeUpperRate;
      marginalNiRate = 2;
    }
  }

  // Employer Class 1 NI (Category A): 15.0% above £5,000 Secondary Threshold (2026/27)
  const employerNi =
    safeGross > UK_2026_27_CONSTANTS.niEmployerSecondaryThreshold
      ? (safeGross - UK_2026_27_CONSTANTS.niEmployerSecondaryThreshold) *
      UK_2026_27_CONSTANTS.niEmployerRate
      : 0;

  // Effective marginal income tax rate: in £100k–£125,140 corridor, losing £1 PA per £2 earned multiplies statutory rate by 1.5x
  const effectiveMarginalTaxRate = isInTaperZone
    ? Math.round(statutoryMarginalRate * 1.5 * 100) / 100
    : statutoryMarginalRate;

  const effectiveMarginalCombinedRate =
    Math.round((effectiveMarginalTaxRate + marginalNiRate) * 100) / 100;

  return {
    incomeTax,
    nationalInsurance,
    employerNi,
    personalAllowance,
    audits,
    statutoryMarginalRate,
    marginalRate: effectiveMarginalTaxRate,
    effectiveMarginalCombinedRate,
    isInTaperZone,
    taperLossAmount,
  };
}

export type UkStudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5';

export function computeUkStudentLoan(
  annualGross: number,
  plan: UkStudentLoanPlan,
  postgradLoan: boolean
): number {
  const safeGross = Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  let total = 0;

  // 2026/27 GOV.UK Student Loan Repayment Thresholds (9% above threshold)
  const thresholds: Record<UkStudentLoanPlan, number> = {
    none: Infinity,
    plan1: UK_2026_27_STUDENT_LOAN_THRESHOLDS.plan1,
    plan2: UK_2026_27_STUDENT_LOAN_THRESHOLDS.plan2,
    plan4: UK_2026_27_STUDENT_LOAN_THRESHOLDS.plan4,
    plan5: UK_2026_27_STUDENT_LOAN_THRESHOLDS.plan5,
  };

  if (plan !== 'none' && safeGross > thresholds[plan]) {
    total += (safeGross - thresholds[plan]) * 0.09;
  }

  // Postgraduate Loan: 6% above £21,000
  if (postgradLoan && safeGross > UK_2026_27_STUDENT_LOAN_THRESHOLDS.postgrad) {
    total += (safeGross - UK_2026_27_STUDENT_LOAN_THRESHOLDS.postgrad) * 0.06;
  }

  return total;
}

const PAY_FREQUENCIES: PayFrequency[] = [
  'annual',
  'monthly',
  'biweekly',
  'weekly',
  'daily',
  'hourly',
];

const UK_SALARY_PRESETS: { label: string; amount: string; freq: PayFrequency }[] = [
  { label: '£30,000 / yr', amount: '30000', freq: 'annual' },
  { label: '£50,000 / yr', amount: '50000', freq: 'annual' },
  { label: '£65,000 / yr', amount: '65000', freq: 'annual' },
  { label: '£100,000 / yr', amount: '100000', freq: 'annual' },
  { label: '£115,000 / yr', amount: '115000', freq: 'annual' },
  { label: '£150,000 / yr', amount: '150000', freq: 'annual' },
];

export default function UnitedKingdomSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [region, setRegion] = useState<string>('EWNI');
  const [studentLoanPlan, setStudentLoanPlan] = useState<UkStudentLoanPlan>('none');
  const [postgradLoan, setPostgradLoan] = useState<boolean>(false);

  // Explicit validation rejecting negative numbers cleanly instead of silently flipping to positive
  const grossValidation = useMemo(() => {
    const trimmed = grossSalaryInput.trim();
    if (!trimmed) return { value: 0, error: null as string | null };
    if (trimmed.startsWith('-') || /^-\s*\d/.test(trimmed)) {
      return {
        value: 0,
        error: 'Gross salary cannot be negative. Enter a positive GBP (£) amount.',
      };
    }
    const cleaned = trimmed.replace(/,/g, '').replace(/^£\s*/i, '');
    if (!/^\d*\.?\d*$/.test(cleaned)) {
      const numericFallback = parseFloat(cleaned.replace(/[^0-9.]/g, ''));
      if (isNaN(numericFallback)) {
        return { value: 0, error: 'Enter a valid numeric GBP (£) salary amount.' };
      }
      return { value: numericFallback, error: null as string | null };
    }
    const val = parseFloat(cleaned);
    if (isNaN(val) || val < 0) {
      return { value: 0, error: 'Enter a valid positive GBP (£) salary amount.' };
    }
    return { value: val, error: null as string | null };
  }, [grossSalaryInput]);

  const preTaxValidation = useMemo(() => {
    const trimmed = preTaxDeductionInput.trim();
    if (!trimmed) return { value: 0, error: null as string | null };
    if (trimmed.startsWith('-') || /^-\s*\d/.test(trimmed)) {
      return {
        value: 0,
        error: 'Salary sacrifice amount cannot be negative. Enter a positive annual GBP (£) amount.',
      };
    }
    const cleaned = trimmed.replace(/,/g, '').replace(/^£\s*/i, '');
    const val = parseFloat(cleaned.replace(/[^0-9.]/g, ''));
    if (isNaN(val) || val < 0) return { value: 0, error: null as string | null };
    return { value: val, error: null as string | null };
  }, [preTaxDeductionInput]);

  const parsedGross = grossValidation.value;
  const parsedPreTax = preTaxValidation.value;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = grossValidation.error ? 0 : parsedGross * periodsPerYear;

  const hasActiveInputs =
    grossSalaryInput.trim() !== '' ||
    preTaxDeductionInput.trim() !== '' ||
    region !== 'EWNI' ||
    studentLoanPlan !== 'none' ||
    postgradLoan;

  const handleReset = () => {
    setGrossSalaryInput('');
    setFrequency('annual');
    setPreTaxDeductionInput('');
    setRegion('EWNI');
    setStudentLoanPlan('none');
    setPostgradLoan(false);
  };

  const result = useMemo(() => {
    if (annualGross <= 0 || grossValidation.error || preTaxValidation.error) return null;

    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateUkTax(taxableGrossAfterPreTax, region, taxYear);
    const annualIncomeTax = res.incomeTax;
    const studentLoanAnnual = computeUkStudentLoan(
      taxableGrossAfterPreTax,
      studentLoanPlan,
      postgradLoan
    );
    const annualEmployeeSocial = res.nationalInsurance + studentLoanAnnual;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerNi;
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
      taxableGrossAfterPreTax,
      annualIncomeTax,
      annualEmployeeSocial,
      studentLoanAnnual,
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
      statutoryMarginalRate: res.statutoryMarginalRate,
      effectiveMarginalCombinedRate: res.effectiveMarginalCombinedRate,
      isInTaperZone: res.isInTaperZone,
      taperLossAmount: res.taperLossAmount,
      audits: res.audits,
      rawRes: res,
    };
  }, [
    annualGross,
    grossValidation.error,
    preTaxValidation.error,
    periodsPerYear,
    taxYear,
    region,
    parsedPreTax,
    studentLoanPlan,
    postgradLoan,
  ]);

  const regionLabel =
    UK_REGIONS.find((r) => r.code === region)?.name || 'England, Wales & Northern Ireland';

  return (
    <div className="w-full space-y-7">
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
            aria-label="United Kingdom Flag"
          >
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                UK Salary &amp; Take-Home Pay Calculator (2026/27)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · 2026/27</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Calculate UK net take-home pay, HMRC PAYE &amp; Scottish Income Tax, Class 1 Employee &amp; 15% Employer NI, Student Loans (Plans 1–5 &amp; Postgrad), and reverse net-to-gross salary.
            </p>
          </div>
        </div>

        {/* Active Tax Year & Update Notification Banner */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">
              Active Tax Year: 2026/27 (6 April 2026 – 5 April 2027).
            </strong>{' '}
            The UK tax year resets every <strong>6 April</strong> following HMRC and Scottish Budget updates. If a new tax year has started and we haven&apos;t updated the bands yet, please{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                'UK Salary Calculator — Tax Year Update Request'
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

      {/* Statutory Metadata Context Box */}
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
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Active Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear} (Current)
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
            Statutory Scope (6 Pay Periods):{' '}
          </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Compensation &amp; UK Tax Settings
          </h3>
          {hasActiveInputs && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Gross Salary ({METADATA.currency})
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 50,000"
                aria-invalid={Boolean(grossValidation.error)}
                aria-describedby={grossValidation.error ? `${formId}-salary-error` : undefined}
                className={`w-full pl-11 pr-4 py-3 min-h-[48px] bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossValidation.error
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossValidation.error && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{grossValidation.error}</span>
              </p>
            )}
          </div>

          {/* Region */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-region`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              UK Tax Jurisdiction (2026/27)
            </label>
            <select
              id={`${formId}-region`}
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full py-3 px-3 min-h-[48px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {UK_REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 Standard Periods) */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Synchronized Periods)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2" role="group" aria-label="Pay Frequency">
            {PAY_FREQUENCIES.map((freq) => (
              <button
                key={freq}
                type="button"
                aria-pressed={frequency === freq}
                onClick={() => {
                  if (freq !== frequency) {
                    if (parsedGross > 0 && !grossValidation.error) {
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

        {/* UK Student Loan & Postgraduate Loan Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-slate-800/80">
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-student-loan`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              UK Student Loan Plan (Optional — 9% above threshold)
            </label>
            <select
              id={`${formId}-student-loan`}
              value={studentLoanPlan}
              onChange={(e) => setStudentLoanPlan(e.target.value as UkStudentLoanPlan)}
              className="w-full py-2.5 px-3 min-h-[44px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="none">No Undergraduate Student Loan</option>
              <option value="plan1">Plan 1 — Threshold £26,900/yr (9%)</option>
              <option value="plan2">Plan 2 — Threshold £29,385/yr (9%)</option>
              <option value="plan4">Plan 4 (Scotland) — Threshold £33,795/yr (9%)</option>
              <option value="plan5">Plan 5 (Post-Aug 2023) — Threshold £25,000/yr (9%)</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2.5 min-h-[44px] text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={postgradLoan}
                onChange={(e) => setPostgradLoan(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4 shrink-0"
              />
              <span>Include Postgraduate Loan (6% above £21,000/yr)</span>
            </label>
          </div>
        </div>

        {/* Quick Salary Presets & Pre-Tax Salary Sacrifice Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={UK_SALARY_PRESETS}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Salary Sacrifice / Workplace Pension Contribution (Pre-Tax)"
          preTaxDeductionHint="Reduces UK PAYE taxable pay, Employee NI, Student Loan assessable pay, and Employer NI — and restores your £12,570 Personal Allowance when earning above £100,000."
        />
        {preTaxValidation.error && (
          <p
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{preTaxValidation.error}</span>
          </p>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* £100k–£125,140 Personal Allowance Taper Alert */}
          {result.isInTaperZone && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-amber-950 dark:text-amber-100 m-0">
                  £100k Personal Allowance Taper Active — {formatPercent(result.marginalRate)} Effective Marginal Income Tax ({formatPercent(result.effectiveMarginalCombinedRate)} incl. 2% NI)
                </p>
                <p className="m-0">
                  Your adjusted net income of{' '}
                  <strong>{formatCurrency(result.taxableGrossAfterPreTax, METADATA.currency, METADATA.symbol, 0)}</strong>{' '}
                  reduces your £12,570 Personal Allowance by{' '}
                  <strong>{formatCurrency(result.taperLossAmount, METADATA.currency, METADATA.symbol, 0)}</strong>{' '}
                  (to {formatCurrency(result.rawRes.personalAllowance, METADATA.currency, METADATA.symbol, 0)}). Contributing{' '}
                  <strong>
                    {formatCurrency(
                      Math.max(0, result.taxableGrossAfterPreTax - UK_2026_27_CONSTANTS.taperThreshold),
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>{' '}
                  via Salary Sacrifice pension restores your full £12,570 tax-free allowance.
                </p>
              </div>
            </div>
          )}

          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({frequency}) · {regionLabel}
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
                <span className="text-[11px] text-blue-100 block">PAYE Income Tax</span>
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
                <span className="text-[11px] text-blue-100 block">
                  {result.studentLoanAnnual > 0 ? 'NI + Student Loan' : 'National Insurance'}
                </span>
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

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">PAYE income tax as share of gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Statutory Retention
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                PAYE + NI{result.studentLoanAnnual > 0 ? ' + Student Loan' : ''}
                {result.annualPreTaxDeductions > 0 ? ' + Salary Sacrifice' : ''}
              </p>
            </div>

            <div
              className={`p-4 rounded-2xl border space-y-1 ${result.isInTaperZone
                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800/70'
                  : 'bg-white dark:bg-[#0f172a] border-gray-200 dark:border-slate-800'
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Marginal Income Tax Rate
                </span>
                {result.isInTaperZone && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200">
                    Effective Taper
                  </span>
                )}
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {result.isInTaperZone
                  ? `${formatPercent(result.effectiveMarginalCombinedRate)} combined incl. 2% Employee NI (PA taper)`
                  : `${formatPercent(result.effectiveMarginalCombinedRate)} combined incl. Employee NI on next £1`}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (2026/27)</span>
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
                    ...(result.annualPreTaxDeductions > 0
                      ? [
                        [
                          'Pre-Tax Salary Sacrifice / Pension',
                          (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                          result.annualPreTaxDeductions.toFixed(2),
                        ],
                      ]
                      : []),
                    [
                      'Personal Allowance (1257L)',
                      (result.rawRes.personalAllowance / periodsPerYear).toFixed(2),
                      result.rawRes.personalAllowance.toFixed(2),
                    ],
                    [
                      `PAYE Income Tax (${regionLabel})`,
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Class 1 Employee National Insurance',
                      (result.rawRes.nationalInsurance / periodsPerYear).toFixed(2),
                      result.rawRes.nationalInsurance.toFixed(2),
                    ],
                    ...(result.studentLoanAnnual > 0
                      ? [
                        [
                          'Student / Postgraduate Loan Repayment',
                          (result.studentLoanAnnual / periodsPerYear).toFixed(2),
                          result.studentLoanAnnual.toFixed(2),
                        ],
                      ]
                      : []),
                    [
                      'Total Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    [
                      'Net Take-Home Pay',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Employer Class 1 NI (15% > £5,000)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Employer Payroll Cost (CTC)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective Tax Rate / Marginal Income Tax Rate',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.marginalRate.toFixed(2)}%${result.isInTaperZone ? ' (PA Taper)' : ''}`,
                    ],
                    ['Ruleset ID & Tax Year', METADATA.rulesetId, taxYear],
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
                  a.download = `united-kingdom-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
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

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Pre-Tax Salary Sacrifice / Pension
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

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  PAYE Income Tax ({region === 'SCT' ? 'Scotland' : 'England / Wales / NI'})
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

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Class 1 National Insurance (Employee: 8% / 2%)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.nationalInsurance,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.studentLoanAnnual > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Student / Postgraduate Loan Repayment
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.studentLoanAnnual,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Tax-Free Personal Allowance (Code 1257L)
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(
                    result.rawRes.personalAllowance,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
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

              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Employer Class 1 NI (15% above £5,000)</span>
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      +
                      {formatCurrency(
                        result.annualEmployerSocial,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-0.5">
                    <span>Total Employer Payroll Cost (CTC)</span>
                    <span className="tabular-nums">
                      {formatCurrency(
                        result.annualEmployerCost,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 leading-relaxed m-0">
                    <Info className="w-3 h-3 inline mr-1 -mt-0.5" />
                    Employer CTC includes mandatory 15% Class 1 Employer NI above £5,000. It does not automatically add the 3% statutory auto-enrolment employer pension (on £6,240–£50,270 qualifying earnings) or deduct the £10,500 Employment Allowance for eligible small employers.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Statutory Marginal Bracket Audit ({region === 'SCT' ? 'Scotland' : 'England, Wales & NI'})
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Taxable pay above £{result.rawRes.personalAllowance.toLocaleString('en-GB')} Personal Allowance
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[560px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Taxable Income Band</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Tax in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                      >
                        <td className="py-2 pr-2 font-semibold">Tier {a.bracketIndex}</td>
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

          {/* Visual Allocation Bar, Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const adjGross = Math.max(0, candGross - effPre);
              const r = calculateUkTax(adjGross, region, taxYear);
              const tax = r.incomeTax;
              const soc =
                r.nationalInsurance +
                computeUkStudentLoan(adjGross, studentLoanPlan, postgradLoan);
              const tot = tax + soc + effPre;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerNi,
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
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Calculation Privacy Notice */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Calculation Privacy:</strong> All UK PAYE, National Insurance, Student Loan, and CSV payslip calculations run locally in your browser. Your salary inputs are not stored or sent to KivaroTools servers.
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
              Enter Gross Salary to Compute 2026/27 UK Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual pay or tap a preset above to calculate HMRC PAYE, Scottish bands, Class 1 Employee &amp; 15% Employer NI, Student Loans, and reverse net-to-gross salary.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · Salary inputs are not uploaded</span>
          </div>
        </div>
      )}
    </div>
  );
}