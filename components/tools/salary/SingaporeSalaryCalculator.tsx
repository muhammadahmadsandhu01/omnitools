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
  Mail,
  RotateCcw,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  SingaporeResidency,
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
   SINGAPORE STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: Inland Revenue Authority of Singapore (IRAS) & CPF Board
   Ruleset: SG-IRAS-2026.2
   ========================================================================= */

export type SingaporeTaxStatus = 'citizen' | 'pr' | 'ep-resident' | 'non-resident';

export const SG_2026_CONSTANTS = {
  TAX_YEAR: '2026',
  CPF_MONTHLY_OW_CEILING: 8000,
  CPF_ANNUAL_OW_CEILING: 96000,
  CPF_EMPLOYEE_RATE: 0.2,
  CPF_EMPLOYER_RATE: 0.17,
  EARNED_INCOME_RELIEF_UNDER_55: 1000,
  PERSONAL_RELIEF_CAP: 80000,
  SRS_CAP_CITIZEN_PR: 15300,
  SRS_CAP_FOREIGNER: 35700,
  NON_RESIDENT_FLAT_RATE: 0.15,
} as const;

export const METADATA = {
  code: 'SG',
  iso3: 'SGP',
  name: 'Singapore',
  flag: '🇸🇬',
  currency: 'SGD',
  symbol: '$',
  decimals: 2,
  status: 'LIMITED',
  statusLabel: 'Statutory IRAS + CPF (Age <= 55)',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'SG-IRAS-2026.2',
  ruleVersion: 'IRAS Progressive Resident Rates (0%–24%) & CPF Board 2026 S$8,000/mo OW Ceiling',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Inland Revenue Authority of Singapore (IRAS) & CPF Board',
  sources: [
    {
      authority: 'Inland Revenue Authority of Singapore (IRAS)',
      title: 'Individual Income Tax Rates for Resident & Non-Resident Individuals',
      url: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-04-27',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Central Provident Fund (CPF) Board',
      title: 'CPF Ordinary Wage (OW) Ceiling & 2026 Contribution Rates',
      url: 'https://www.cpf.gov.sg/service/article/what-is-the-ordinary-wage-ow-ceiling',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-08-15',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Inland Revenue Authority of Singapore (IRAS)',
      title: 'Personal Income Tax Reliefs, CPF Relief, Earned Income Relief & SRS',
      url: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-reliefs-rebates-and-deductions/tax-reliefs',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-08-14',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 Singapore payroll (1 Jan – 31 Dec 2026): IRAS progressive resident tax (0%–24%) for Citizens, PRs (Year 3+), and full-year Employment Pass holders (≥183 days); short-term non-resident (<183 days) 15% flat floor vs. progressive resident rate without reliefs; mandatory CPF at 20% employee / 17% employer up to the S$8,000/month (S$96,000/year) Ordinary Wage ceiling for age ≤55; mandatory Employee CPF Relief, optional S$1,000 Earned Income Relief, and SRS / CPF cash top-up tax relief (isolated from CPF wages and subject to the S$80,000 IRAS overall personal relief cap).',
  knownExclusions: [
    'Graduated reduced CPF contribution rates for 1st-year and 2nd-year Singapore Permanent Residents (SPR)',
    'Age-stepped CPF contribution rates for employees aged above 55 (55–60, 60–65, 65–70, 70+ — next scheduled update 1 Jan 2027)',
    'Bonus / 13th-month AWS Additional Wage (AW) CPF ceiling formula (S$102,000 minus Ordinary Wages subject to CPF)',
    'Employer Skills Development Levy (SDL, 0.25%, S$2–S$11.25/mo) and Foreign Worker Levy (FWL)',
    'Family-specific personal reliefs (NSman, Qualifying Child, Working Mother Child Relief, Parent, or Spouse reliefs)',
  ],
  disclaimerNote:
    'Models 2026 IRAS resident progressive rates (0%–24%), short-term non-resident 15% floor, standard statutory CPF (20% employee, 17% employer, S$8,000/mo OW ceiling for age ≤55), and IRAS S$80,000 overall personal relief cap. 0% CPF for Foreigners / EP.',
  popular: true,
};

export const SG_RESIDENT_BRACKETS: TaxBracket[] = [
  { min: 0, max: 20000, rate: 0.0, baseTax: 0 },
  { min: 20000, max: 30000, rate: 0.02, baseTax: 0 },
  { min: 30000, max: 40000, rate: 0.035, baseTax: 200 },
  { min: 40000, max: 80000, rate: 0.07, baseTax: 550 },
  { min: 80000, max: 120000, rate: 0.115, baseTax: 3350 },
  { min: 120000, max: 160000, rate: 0.15, baseTax: 7950 },
  { min: 160000, max: 200000, rate: 0.18, baseTax: 13950 },
  { min: 200000, max: 240000, rate: 0.19, baseTax: 21150 },
  { min: 240000, max: 280000, rate: 0.195, baseTax: 28750 },
  { min: 280000, max: 320000, rate: 0.2, baseTax: 36550 },
  { min: 320000, max: 500000, rate: 0.22, baseTax: 44550 },
  { min: 500000, max: 1000000, rate: 0.23, baseTax: 84150 },
  { min: 1000000, max: null, rate: 0.24, baseTax: 199150 },
];

export interface SingaporeTaxOptions {
  /** Voluntary SRS or CPF Cash Top-Up relief (reduces IRAS chargeable income ONLY, never CPF wages). */
  srsAndTopUpRelief?: number;
  /** Whether to include automatic IRAS Earned Income Relief (S$1,000 for age <55, residents only). */
  includeEarnedIncomeRelief?: boolean;
}

export interface SingaporeTaxBreakdown {
  incomeTax: number;
  employeeCpf: number;
  employerCpf: number;
  earnedIncomeRelief: number;
  srsAndTopUpReliefApplied: number;
  totalTaxReliefApplied: number;
  chargeableIncome: number;
  nonResidentFlatApplied: boolean;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Computes 2026 Singapore IRAS Income Tax and CPF contributions.
 * Backward-compatible with legacy SingaporeResidency ('citizen' | 'pr' | 'foreigner')
 * while supporting explicit 'ep-resident' (≥183 days) and 'non-resident' (<183 days).
 */
export function calculateSingaporeTax(
  grossAnnual: number,
  residency: SingaporeResidency | SingaporeTaxStatus = 'citizen',
  _taxYear = '2026',
  options: SingaporeTaxOptions = {}
): SingaporeTaxBreakdown {
  const safeGross = Number.isFinite(grossAnnual) && grossAnnual > 0 ? grossAnnual : 0;
  const normalizedStatus: SingaporeTaxStatus =
    residency === 'foreigner' ? 'ep-resident' : residency;

  const isCpfLiable = normalizedStatus === 'citizen' || normalizedStatus === 'pr';
  const isTaxResident = normalizedStatus !== 'non-resident';

  // 1. Statutory CPF calculated strictly on Gross Ordinary Wages (capped at S$96,000/yr in 2026).
  //    SRS / CPF Cash Top-Up NEVER reduces CPF-liable wages.
  let employeeCpf = 0;
  let employerCpf = 0;
  if (isCpfLiable && safeGross > 0) {
    const cappedWages = Math.min(safeGross, SG_2026_CONSTANTS.CPF_ANNUAL_OW_CEILING);
    employeeCpf = Math.round(cappedWages * SG_2026_CONSTANTS.CPF_EMPLOYEE_RATE * 100) / 100;
    employerCpf = Math.round(cappedWages * SG_2026_CONSTANTS.CPF_EMPLOYER_RATE * 100) / 100;
  }

  // 2. IRAS Personal Tax Reliefs (Residents only; capped at S$80,000 overall per YA).
  let earnedIncomeRelief = 0;
  let srsAndTopUpReliefApplied = 0;
  let totalTaxReliefApplied = 0;

  if (isTaxResident && safeGross > 0) {
    const requestedSrs =
      Number.isFinite(options.srsAndTopUpRelief) && (options.srsAndTopUpRelief || 0) > 0
        ? Math.min(safeGross, options.srsAndTopUpRelief as number)
        : 0;

    const eirCandidate = options.includeEarnedIncomeRelief
      ? SG_2026_CONSTANTS.EARNED_INCOME_RELIEF_UNDER_55
      : 0;

    // Statutory order: mandatory Employee CPF relief first, then EIR, then voluntary SRS/Top-Up, all within S$80k cap
    const cpfRelief = Math.min(employeeCpf, SG_2026_CONSTANTS.PERSONAL_RELIEF_CAP);
    const remAfterCpf = Math.max(0, SG_2026_CONSTANTS.PERSONAL_RELIEF_CAP - cpfRelief);
    earnedIncomeRelief = Math.min(eirCandidate, remAfterCpf);
    const remAfterEir = Math.max(0, remAfterCpf - earnedIncomeRelief);
    srsAndTopUpReliefApplied = Math.min(requestedSrs, remAfterEir);

    totalTaxReliefApplied = Math.min(
      safeGross,
      cpfRelief + earnedIncomeRelief + srsAndTopUpReliefApplied
    );
  }

  const chargeableIncome = Math.max(0, safeGross - totalTaxReliefApplied);

  // 3. IRAS Progressive Resident Tax vs Short-Term Non-Resident (<183 days) 15% Flat Floor
  const {
    totalTax: residentTax,
    audits,
    marginalRate: residentMarginalRate,
  } = calculateProgressiveTax(chargeableIncome, SG_RESIDENT_BRACKETS);

  let incomeTax = Math.round(residentTax * 100) / 100;
  let marginalRate = residentMarginalRate;
  let nonResidentFlatApplied = false;

  if (!isTaxResident && safeGross > 0) {
    const flat15 = Math.round(safeGross * SG_2026_CONSTANTS.NON_RESIDENT_FLAT_RATE * 100) / 100;
    if (flat15 >= residentTax) {
      incomeTax = flat15;
      marginalRate = 15;
      nonResidentFlatApplied = true;
    }
  }

  return {
    incomeTax,
    employeeCpf,
    employerCpf,
    earnedIncomeRelief,
    srsAndTopUpReliefApplied,
    totalTaxReliefApplied,
    chargeableIncome,
    nonResidentFlatApplied,
    audits,
    marginalRate,
  };
}

function sanitizePositiveDecimalInput(raw: string): string {
  // Reject negative sign and strip non-numeric characters except one decimal point
  const noNeg = raw.replace(/-/g, '');
  const cleaned = noNeg.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
}

function parseNonNegativeNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('-')) return 0;
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export default function SingaporeSalaryCalculator() {
  const formId = useId();
  const taxYear = SG_2026_CONSTANTS.TAX_YEAR;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [residency, setResidency] = useState<SingaporeTaxStatus>('citizen');
  const [includeEir, setIncludeEir] = useState<boolean>(true);
  const [negativeBlockedHint, setNegativeBlockedHint] = useState<boolean>(false);

  const isTaxResident = residency !== 'non-resident';

  const parsedGross = useMemo(() => parseNonNegativeNumber(grossSalaryInput), [grossSalaryInput]);
  const parsedPreTax = useMemo(
    () => parseNonNegativeNumber(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const srsCapForStatus =
    residency === 'citizen' || residency === 'pr'
      ? SG_2026_CONSTANTS.SRS_CAP_CITIZEN_PR
      : SG_2026_CONSTANTS.SRS_CAP_FOREIGNER;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const effectiveSrsContribution = isTaxResident ? Math.min(annualGross, parsedPreTax) : 0;

    const res = calculateSingaporeTax(annualGross, residency, taxYear, {
      srsAndTopUpRelief: effectiveSrsContribution,
      includeEarnedIncomeRelief: isTaxResident && includeEir,
    });

    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeCpf;
    const annualTotalDeductions =
      annualIncomeTax + annualEmployeeSocial + effectiveSrsContribution;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerCpf;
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
      annualPreTaxDeductions: effectiveSrsContribution,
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
  }, [annualGross, periodsPerYear, taxYear, residency, parsedPreTax, includeEir, isTaxResident]);

  const handleGrossChange = (raw: string) => {
    if (raw.includes('-')) {
      setNegativeBlockedHint(true);
    } else if (negativeBlockedHint) {
      setNegativeBlockedHint(false);
    }
    setGrossSalaryInput(sanitizePositiveDecimalInput(raw));
  };

  const handlePreTaxChange = (raw: string) => {
    setPreTaxDeductionInput(sanitizePositiveDecimalInput(raw));
  };

  const handleReset = () => {
    setGrossSalaryInput('');
    setPreTaxDeductionInput('');
    setFrequency('monthly');
    setResidency('citizen');
    setIncludeEir(true);
    setNegativeBlockedHint(false);
  };

  const updateEmailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'Singapore Salary Calculator Tax Year Update Request'
  )}&body=${encodeURIComponent(
    'Hi KivaroTools Team,\n\nPlease update the Singapore Salary Calculator (/finance/salary-calculator/singapore) for the new tax year / CPF rate schedule.\n'
  )}`;

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Back Link */}
      <nav aria-label="Back to Directory">
        <Link
          href="/finance/salary-calculator"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition-colors min-h-[36px]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Country Directory</span>
        </Link>
      </nav>

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Singapore Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Singapore Salary, CPF &amp; Take-Home Calculator ({taxYear})
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
                <CheckCircle2 className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                <span>2026 IRAS + CPF</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate {taxYear} Singapore net take-home pay in SGD, IRAS progressive income tax, S$8,000/mo CPF ceiling, SRS relief, and employer CPF cost.
            </p>
          </div>
        </div>

        {/* Mandatory Current Tax-Year & Update Notice */}
        <div className="p-3.5 sm:p-4 bg-blue-50/80 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/80 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p>
              <strong>2026 Tax &amp; CPF Schedule (1 January – 31 December):</strong> Updated for{' '}
              <strong>2026</strong> Singapore income (assessed in YA 2027) using IRAS 0%–24% progressive resident brackets and the{' '}
              <strong>S$8,000/month (S$96,000/year)</strong> CPF Ordinary Wage ceiling. Senior CPF contribution rates (age &gt;55) update on 1 January 2027.
            </p>
            <p className="text-[11px] text-blue-800/90 dark:text-blue-300/90">
              If the tax year has changed and we haven&apos;t updated the rates yet, please{' '}
              <a
                href={updateEmailHref}
                className="inline-flex items-center gap-1 font-semibold underline decoration-blue-400 hover:text-blue-700 dark:hover:text-blue-100"
              >
                <Mail className="w-3 h-3" />
                <span>email {CONTACT_EMAIL}</span>
              </a>{' '}
              or notify us via{' '}
              <Link
                href="/contact"
                className="font-semibold underline decoration-blue-400 hover:text-blue-700 dark:hover:text-blue-100"
              >
                /contact
              </Link>{' '}
              so we can update it right away.
            </p>
          </div>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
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
            <span className="text-slate-400 block text-[11px]">Income Year / Basis</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              2026 (YA 2027)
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

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${formId}-salary`}
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Gross Salary ({METADATA.currency})
              </label>
              {(grossSalaryInput || preTaxDeductionInput) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                S{METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                min="0"
                value={grossSalaryInput}
                onChange={(e) => handleGrossChange(e.target.value)}
                placeholder="e.g. 8000"
                aria-describedby={negativeBlockedHint ? `${formId}-neg-hint` : undefined}
                className="w-full pl-12 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {negativeBlockedHint && (
              <p
                id={`${formId}-neg-hint`}
                className="text-[11px] text-amber-700 dark:text-amber-400 font-medium"
              >
                Salary must be zero or a positive amount in SGD.
              </p>
            )}
          </div>

          {/* Residency & Tax Status */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-residency`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Residency, Tax &amp; CPF Status
            </label>
            <select
              id={`${formId}-residency`}
              value={residency}
              onChange={(e) => setResidency(e.target.value as SingaporeTaxStatus)}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="citizen">Singapore Citizen (20% / 17% CPF · Resident Tax)</option>
              <option value="pr">Permanent Resident Year 3+ (20% / 17% CPF · Resident Tax)</option>
              <option value="ep-resident">
                Foreigner / Employment Pass ≥183 Days (0% CPF · Resident Tax)
              </option>
              <option value="non-resident">
                Short-Term Non-Resident &lt;183 Days (0% CPF · 15% Flat Floor)
              </option>
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 synchronized input periods) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Input Periods)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map(
              (freq) => (
                <button
                  key={freq}
                  type="button"
                  aria-pressed={frequency === freq}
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
              )
            )}
          </div>
        </div>

        {/* Earned Income Relief Toggle (Age < 55) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
          <label
            htmlFor={`${formId}-eir`}
            className={`inline-flex items-start sm:items-center gap-2.5 text-xs ${isTaxResident
                ? 'cursor-pointer text-slate-700 dark:text-slate-300'
                : 'cursor-not-allowed text-slate-400 dark:text-slate-500'
              }`}
          >
            <input
              id={`${formId}-eir`}
              type="checkbox"
              checked={isTaxResident && includeEir}
              disabled={!isTaxResident}
              onChange={(e) => setIncludeEir(e.target.checked)}
              className="mt-0.5 sm:mt-0 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Include IRAS Earned Income Relief (S$1,000)
              </strong>{' '}
              — automatically granted to working Singapore tax residents aged below 55.
            </span>
          </label>
          {!isTaxResident && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 shrink-0">
              Not available for non-residents (&lt;183 days)
            </span>
          )}
        </div>

        {/* Quick Salary Presets & Pre-Tax SRS / CPF Cash Top-Up Relief Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'S$4,500 / mo', amount: '4500', freq: 'monthly' },
            { label: 'S$6,800 / mo', amount: '6800', freq: 'monthly' },
            { label: 'S$8,000 / mo (CPF Cap)', amount: '8000', freq: 'monthly' },
            { label: 'S$10,000 / mo', amount: '10000', freq: 'monthly' },
            { label: 'S$120,000 / yr', amount: '120000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setNegativeBlockedHint(false);
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual SRS / CPF Cash Top-Up Tax Relief"
          preTaxDeductionHint={
            isTaxResident
              ? `Lowers IRAS Chargeable Income only — never reduces CPF contributions. Standard SRS annual cap: S$${srsCapForStatus.toLocaleString('en-US')} (${residency === 'ep-resident' ? 'Foreigner / EP' : 'Citizen / PR'}). Total IRAS personal reliefs are capped at S$80,000/yr.`
              : 'Personal tax reliefs (including SRS) do not apply to short-term non-residents (<183 days in Singapore).'
          }
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({frequency})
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
                <span className="text-[11px] text-blue-100 block">IRAS Income Tax</span>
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
                <span className="text-[11px] text-blue-100 block">Employee CPF (20%)</span>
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
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Effective IRAS Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {result.rawRes.nonResidentFlatApplied
                  ? '15% short-term non-resident flat rate applied'
                  : 'IRAS income tax as share of gross pay'}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Retention Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                IRAS tax + employee CPF{result.annualPreTaxDeductions > 0 ? ' + SRS' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal Tax Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                On Chargeable Income of{' '}
                {formatCurrency(result.rawRes.chargeableIncome, METADATA.currency, METADATA.symbol, 0)}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll &amp; IRAS Relief Waterfall Ledger ({taxYear})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', 'Per Period (' + frequency + ')', 'Annualized (' + METADATA.currency + ')'],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['Employee CPF (20%, S$8,000/mo OW cap)', result.periodEmployeeSocial.toFixed(2), result.annualEmployeeSocial.toFixed(2)],
                    ['SRS / CPF Cash Top-Up Relief', (result.annualPreTaxDeductions / periodsPerYear).toFixed(2), result.annualPreTaxDeductions.toFixed(2)],
                    ['IRAS Earned Income Relief', (result.rawRes.earnedIncomeRelief / periodsPerYear).toFixed(2), result.rawRes.earnedIncomeRelief.toFixed(2)],
                    ['IRAS Chargeable Income', (result.rawRes.chargeableIncome / periodsPerYear).toFixed(2), result.rawRes.chargeableIncome.toFixed(2)],
                    ['IRAS Personal Income Tax', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    ['Total Employee Deductions', (result.annualTotalDeductions / periodsPerYear).toFixed(2), result.annualTotalDeductions.toFixed(2)],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    ['Employer CPF (17%, S$8,000/mo OW cap)', (result.annualEmployerSocial / periodsPerYear).toFixed(2), result.annualEmployerSocial.toFixed(2)],
                    ['Total Employer Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Effective Tax Rate (%)', result.effectiveTaxRate.toFixed(2) + '%', result.effectiveTotalRate.toFixed(2) + '%'],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) =>
                      r
                        .map((v) => {
                          const s = String(v);
                          const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
                          return `"${safe.replace(/"/g, '""')}"`;
                        })
                        .join(',')
                    )
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `singapore-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors"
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

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Employee CPF Contribution (20% capped at S$96,000/yr · Tax-Deductible)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.employeeCpf, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    SRS / CPF Cash Top-Up Contribution (Tax Relief Only · Does Not Reduce CPF)
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              {result.rawRes.earnedIncomeRelief > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-500 dark:text-slate-400">
                    IRAS Earned Income Relief (Age &lt;55 · Tax Relief Only)
                  </span>
                  <span className="font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    −{formatCurrency(result.rawRes.earnedIncomeRelief, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  IRAS Chargeable Income (After Reliefs, Max S$80k Cap)
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(
                    result.rawRes.chargeableIncome,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  IRAS Personal Income Tax
                  {result.rawRes.nonResidentFlatApplied ? ' (15% Non-Resident Flat Rate)' : ''}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.incomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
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
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Employer CPF Contribution (17% capped at S$96,000/yr)</span>
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Total Employer Payroll Cost (Gross + Employer CPF)</span>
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

          {/* Statutory Tax Bracket Audit */}
          {!result.rawRes.nonResidentFlatApplied && result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  IRAS Progressive Marginal Bracket Audit (On Chargeable Income)
                </h3>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  Chargeable: {formatCurrency(result.rawRes.chargeableIncome, METADATA.currency, METADATA.symbol, 2)}
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Chargeable Income Bracket</th>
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

          {/* Visual Allocation Bar, 9-Period Matrix, CSV/Print/Copy Export & Reverse Net-to-Gross Solver */}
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
              const effSrs = isTaxResident ? Math.min(candGross, parsedPreTax) : 0;
              const r = calculateSingaporeTax(candGross, residency, taxYear, {
                srsAndTopUpRelief: effSrs,
                includeEarnedIncomeRelief: isTaxResident && includeEir,
              });
              const tax = r.incomeTax;
              const soc = r.employeeCpf;
              const tot = tax + soc + effSrs;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerCpf,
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
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Calculation Note */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Browser-Local Calculation:</strong> Your salary inputs and payslip calculations run locally in your browser without sending figures to our servers.
            </span>
          </div>
        </div>
      ) : (
        /* Fresh State Prompt */
        <div className="text-center py-10 sm:py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Enter Gross Salary in SGD to Compute {taxYear} Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Enter your contractual pay above or tap a quick preset to view 2026 IRAS progressive tax, S$8,000/mo CPF ceiling deductions, employer CPF cost, reverse net-to-gross solver, and CSV export.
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