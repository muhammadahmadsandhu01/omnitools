'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/config/site';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  CalendarClock,
  AlertCircle,
  HeartPulse,
  UserCheck,
  Briefcase,
  Info,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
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
   SOUTH AFRICA STATUTORY SALARY CALCULATOR ENGINE
   Authority: South African Revenue Service (SARS)
   Tax Year: 2026–2027 (SARS 2027 Year of Assessment: 1 Mar 2026 – 28 Feb 2027)
   Ruleset: ZA-SARS-2027.1
   ========================================================================= */

export type SouthAfricaAgeGroup = 'under65' | '65to74' | '75plus';

export interface SouthAfricaTaxOptions {
  ageGroup?: SouthAfricaAgeGroup;
  medicalBeneficiaries?: number;
  includeEmployerSdl?: boolean;
  uifRemunerationAnnual?: number;
}

export const ZA_SARS_2027_BRACKETS: TaxBracket[] = [
  { min: 0, max: 245100, rate: 0.18, baseTax: 0 },
  { min: 245100, max: 383100, rate: 0.26, baseTax: 44118 },
  { min: 383100, max: 530200, rate: 0.31, baseTax: 79998 },
  { min: 530200, max: 695800, rate: 0.36, baseTax: 125599 },
  { min: 695800, max: 887000, rate: 0.39, baseTax: 185215 },
  { min: 887000, max: 1878600, rate: 0.41, baseTax: 259783 },
  { min: 1878600, max: null, rate: 0.45, baseTax: 666339 },
];

export const ZA_SARS_2027_REBATES = {
  primary: 17820,
  secondary: 9765,
  tertiary: 3249,
  thresholds: {
    under65: 99000,
    '65to74': 153250,
    '75plus': 171300,
  },
} as const;

export const ZA_SARS_2027_MEDICAL_CREDITS = {
  mainMonthly: 376,
  firstDependantMonthly: 376,
  additionalDependantMonthly: 254,
} as const;

export const ZA_SARS_2027_CAPS = {
  uifMonthlyCeiling: 17712,
  uifAnnualCeiling: 212544, // R17,712 * 12
  uifRate: 0.01,
  sdlRate: 0.01,
  sdlPayrollThreshold: 500000,
  section11fRate: 0.275,
  section11fAnnualCap: 430000,
} as const;

export const METADATA = {
  code: 'ZA',
  iso3: 'ZAF',
  name: 'South Africa',
  flag: '🇿🇦',
  currency: 'ZAR',
  symbol: 'R',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026-2027',
  supportedTaxYears: ['2026-2027'],
  hasRegions: false,
  rulesetId: 'ZA-SARS-2027.1',
  ruleVersion:
    'SARS 2027 Year of Assessment (1 Mar 2026 – 28 Feb 2027) — Budget 2026 PAYE, Age Rebates, s6A Medical Credits, s11F RA, UIF & SDL',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'South African Revenue Service (SARS)',
  sources: [
    {
      authority: 'South African Revenue Service (SARS)',
      title: 'Rates of Tax for Individuals (2027 Year of Assessment)',
      url: 'https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-02-25',
      effectiveDate: '2026-03-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'South African Revenue Service (SARS)',
      title: 'Guide for Employers in Respect of Tax Deduction Tables (2027)',
      url: 'https://www.sars.gov.za/guide-for-employers-in-respect-of-tax-deduction-tables/',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-03-11',
      effectiveDate: '2026-03-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'South African Revenue Service (SARS)',
      title: 'Unemployment Insurance Fund (UIF) Contributions',
      url: 'https://www.sars.gov.za/types-of-tax/unemployment-insurance-fund/',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-08-19',
      effectiveDate: '2021-06-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'South African Revenue Service (SARS)',
      title: 'Skills Development Levy (SDL)',
      url: 'https://www.sars.gov.za/types-of-tax/skills-development-levy/',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-08-19',
      effectiveDate: '2000-04-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    'SARS 2026/27 (2027 tax year) 7 progressive PAYE brackets (18%–45%, R245,100–R1,878,600), Primary/Secondary/Tertiary age rebates (R17,820 / R9,765 / R3,249), Section 6A Medical Scheme Fees Tax Credits (R376 / R376 / R254 per month), Section 11F retirement deductions (27.5% capped at R430,000/yr), UIF (1% employee + 1% employer capped at R17,712/mo = R177.12/mo), and optional 1% Employer SDL (for annual payrolls above R500,000).',
  knownExclusions: [
    'Section 6B Additional Medical Expenses Tax Credits (out-of-pocket qualifying medical expenses claimed on ITR12 assessment)',
    'COIDA (Compensation for Occupational Injuries and Diseases Act) employer assessment — varies by industry class',
    'Taxable fringe benefits (company vehicle 3.5%/3.25% monthly value, travel allowance 80%/20% PAYE inclusion, low-interest loans)',
    'Annual bonuses / 13th cheques, lump-sum retirement withdrawals, and foreign employment exemption (Section 10(1)(o)(ii))',
  ],
  disclaimerNote:
    'Estimated annualized take-home pay and employer payroll cost based on SARS 2026/27 (2027 year of assessment) statutory tables. Not formal tax, legal, or accounting advice.',
  popular: true,
};

export function calculateAnnualMedicalCredit(beneficiaries: number): number {
  const count = Math.max(0, Math.floor(beneficiaries));
  if (count === 0) return 0;
  if (count === 1) return ZA_SARS_2027_MEDICAL_CREDITS.mainMonthly * 12;
  const monthly =
    ZA_SARS_2027_MEDICAL_CREDITS.mainMonthly +
    ZA_SARS_2027_MEDICAL_CREDITS.firstDependantMonthly +
    (count - 2) * ZA_SARS_2027_MEDICAL_CREDITS.additionalDependantMonthly;
  return monthly * 12;
}

export function getAgeRebate(ageGroup: SouthAfricaAgeGroup): number {
  if (ageGroup === '75plus') {
    return (
      ZA_SARS_2027_REBATES.primary +
      ZA_SARS_2027_REBATES.secondary +
      ZA_SARS_2027_REBATES.tertiary
    );
  }
  if (ageGroup === '65to74') {
    return ZA_SARS_2027_REBATES.primary + ZA_SARS_2027_REBATES.secondary;
  }
  return ZA_SARS_2027_REBATES.primary;
}

/**
 * South Africa (ZA) — SARS 2026/27 (2027 Year of Assessment: 1 Mar 2026 – 28 Feb 2027)
 * Backwards-compatible signature with optional age, Section 6A medical credits, and SDL toggle.
 */
export function calculateSouthAfricaTax(
  grossTaxableAnnual: number,
  _taxYear = '2026-2027',
  options: SouthAfricaTaxOptions = {}
): {
  incomeTax: number;
  grossTaxBeforeCredits: number;
  ageRebate: number;
  medicalCredits: number;
  employeeSocial: number;
  employerUif: number;
  employerSdl: number;
  employerSocial: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
} {
  void _taxYear;
  const safeTaxable = Number.isFinite(grossTaxableAnnual) ? Math.max(0, grossTaxableAnnual) : 0;
  const ageGroup: SouthAfricaAgeGroup = options.ageGroup ?? 'under65';
  const medicalBeneficiaries = options.medicalBeneficiaries ?? 0;
  const includeEmployerSdl = options.includeEmployerSdl ?? true;

  const {
    totalTax: grossTaxBeforeCredits,
    audits,
    marginalRate,
  } = calculateProgressiveTax(safeTaxable, ZA_SARS_2027_BRACKETS);

  const ageRebate = getAgeRebate(ageGroup);
  const medicalCredits = calculateAnnualMedicalCredit(medicalBeneficiaries);
  const incomeTax = Math.max(0, grossTaxBeforeCredits - ageRebate - medicalCredits);

  // UIF (Unemployment Insurance Fund): 1.0% employee + 1.0% employer,
  // capped at R17,712/month (R212,544/year) = max R177.12/mo (R2,125.44/yr) each.
  const uifBase =
    options.uifRemunerationAnnual !== undefined && Number.isFinite(options.uifRemunerationAnnual)
      ? Math.max(0, options.uifRemunerationAnnual)
      : safeTaxable;
  const uifLiableWage = Math.min(uifBase, ZA_SARS_2027_CAPS.uifAnnualCeiling);
  const employeeSocial = uifLiableWage * ZA_SARS_2027_CAPS.uifRate;
  const employerUif = uifLiableWage * ZA_SARS_2027_CAPS.uifRate;

  // Employer SDL (Skills Development Levy): 1.0% of leviable remuneration (after allowable retirement deductions)
  // Applicable only to employers with total annual payroll > R500,000.
  const employerSdl = includeEmployerSdl ? safeTaxable * ZA_SARS_2027_CAPS.sdlRate : 0;
  const employerSocial = employerUif + employerSdl;

  return {
    incomeTax,
    grossTaxBeforeCredits,
    ageRebate,
    medicalCredits,
    employeeSocial,
    employerUif,
    employerSdl,
    employerSocial,
    audits,
    marginalRate,
  };
}

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export default function SouthAfricaSalaryCalculator() {
  const formId = useId();

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [ageGroup, setAgeGroup] = useState<SouthAfricaAgeGroup>('under65');
  const [medicalBeneficiaries, setMedicalBeneficiaries] = useState<number>(0);
  const [includeEmployerSdl, setIncludeEmployerSdl] = useState<boolean>(true);

  const taxYear = METADATA.defaultTaxYear;

  // Explicit validation rejecting negative numbers cleanly instead of silently computing positive
  const grossValidation = useMemo(() => {
    const trimmed = grossSalaryInput.trim();
    if (!trimmed) return { value: 0, error: null as string | null };
    if (trimmed.startsWith('-') || /^-\s*\d/.test(trimmed)) {
      return {
        value: 0,
        error: 'Gross salary cannot be negative. Enter a positive ZAR amount.',
      };
    }
    const cleaned = trimmed.replace(/,/g, '').replace(/^R\s*/i, '');
    if (!/^\d*\.?\d*$/.test(cleaned)) {
      const numericFallback = parseFloat(cleaned.replace(/[^0-9.]/g, ''));
      if (isNaN(numericFallback)) {
        return { value: 0, error: 'Enter a valid numeric ZAR salary amount.' };
      }
      return { value: numericFallback, error: null as string | null };
    }
    const val = parseFloat(cleaned);
    if (isNaN(val) || val < 0) {
      return { value: 0, error: 'Enter a valid positive ZAR salary amount.' };
    }
    return { value: val, error: null as string | null };
  }, [grossSalaryInput]);

  const preTaxValidation = useMemo(() => {
    const trimmed = preTaxDeductionInput.trim();
    if (!trimmed) return { value: 0, error: null as string | null };
    if (trimmed.startsWith('-') || /^-\s*\d/.test(trimmed)) {
      return {
        value: 0,
        error: 'Retirement contribution cannot be negative. Enter a positive annual ZAR amount.',
      };
    }
    const cleaned = trimmed.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    if (isNaN(val) || val < 0) return { value: 0, error: null as string | null };
    return { value: val, error: null as string | null };
  }, [preTaxDeductionInput]);

  const parsedGross = grossValidation.value;
  const parsedPreTax = preTaxValidation.value;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = grossValidation.error ? 0 : parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0 || grossValidation.error || preTaxValidation.error) return null;

    // Enforce SARS Section 11F statutory cap: lesser of 27.5% of remuneration or R430,000/yr
    const section11fLimit = Math.min(
      annualGross * ZA_SARS_2027_CAPS.section11fRate,
      ZA_SARS_2027_CAPS.section11fAnnualCap
    );
    const actualRaContribution = Math.min(annualGross, parsedPreTax);
    const deductibleRa = Math.min(actualRaContribution, section11fLimit);
    const isRaCapped = actualRaContribution > section11fLimit + 0.01;

    const taxableGrossAfterPreTax = Math.max(0, annualGross - deductibleRa);

    const res = calculateSouthAfricaTax(taxableGrossAfterPreTax, taxYear, {
      ageGroup,
      medicalBeneficiaries,
      includeEmployerSdl,
      uifRemunerationAnnual: annualGross,
    });

    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + actualRaContribution;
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
      annualPreTaxDeductions: actualRaContribution,
      deductibleRa,
      section11fLimit,
      isRaCapped,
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
  }, [
    annualGross,
    grossValidation.error,
    preTaxValidation.error,
    periodsPerYear,
    taxYear,
    parsedPreTax,
    ageGroup,
    medicalBeneficiaries,
    includeEmployerSdl,
  ]);

  const ageGroupLabel =
    ageGroup === 'under65'
      ? 'Under 65 (Primary Rebate)'
      : ageGroup === '65to74'
        ? 'Age 65–74 (Primary + Secondary)'
        : 'Age 75+ (Primary + Secondary + Tertiary)';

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

      {/* Enterprise Header */}
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span
            className="text-4xl sm:text-5xl leading-none select-none pt-0.5"
            role="img"
            aria-label="South Africa Flag"
          >
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                South Africa Salary &amp; SARS PAYE Calculator
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · 2026/27</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Calculate South African Rand (ZAR) take-home pay, SARS 2027 PAYE brackets, age rebates, Section 6A medical credits, UIF, 1% Employer SDL, Cost to Company (CTC), and reverse net-to-gross salary.
            </p>
          </div>
        </div>

        {/* Mandatory Country Tax-Year Change & Update Notice */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="m-0">
            <strong>Tax Year Cycle:</strong> South Africa&apos;s tax year changes every <strong>1 March</strong> (currently using <strong>2026–2027</strong> / SARS 2027 year of assessment: 1 Mar 2026 – 28 Feb 2027). If the tax year has changed and we haven&apos;t updated this calculator yet, please{' '}
            {CONTACT_EMAIL ? (
              <>
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=South%20Africa%20Salary%20Calculator%20Tax%20Year%20Update`}
                  className="font-semibold text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300"
                >
                  email us
                </a>{' '}
                or{' '}
              </>
            ) : null}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300"
            >
              notify us via Contact
            </Link>{' '}
            so we can update it right away.
          </p>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50/90 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.sourceAuthority}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Ruleset ID</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Active Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              2026–2027 (SARS 2027)
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.lastVerifiedDate}
            </span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Statutory Scope: </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Main Input Card */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        {/* Primary Row: Gross Salary + Age Bracket + Active Tax Year */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-6">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between"
            >
              <span>Gross Salary ({METADATA.currency})</span>
              <span className="text-[11px] font-medium text-slate-400 capitalize">
                Per {frequency}
              </span>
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
                className={`w-full pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossValidation.error
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossValidation.error && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 mt-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{grossValidation.error}</span>
              </p>
            )}
          </div>

          {/* Age Group Selector */}
          <div className="space-y-1.5 md:col-span-3">
            <label
              htmlFor={`${formId}-age`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Taxpayer Age</span>
            </label>
            <select
              id={`${formId}-age`}
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as SouthAfricaAgeGroup)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="under65">Under 65 (Rebate R17,820)</option>
              <option value="65to74">65 – 74 (Rebate R27,585)</option>
              <option value="75plus">75+ (Rebate R30,834)</option>
            </select>
          </div>

          {/* Active Tax Year (Current Year Locked) */}
          <div className="space-y-1.5 md:col-span-3">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              SARS Tax Year
            </span>
            <div
              className="w-full py-3 px-3 bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between"
              title="1 March 2026 – 28 February 2027 (SARS 2027 Year of Assessment)"
            >
              <span>2026–2027</span>
              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                Current
              </span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 Standard Input Frequencies) */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency
          </span>
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2"
            role="group"
            aria-label="Pay Frequency"
          >
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map(
              (freq) => (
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

        {/* Statutory Reliefs & Employer Cost Controls (Medical Credits + SDL Toggle) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-gray-100 dark:border-slate-800/80">
          {/* Section 6A Medical Scheme Fees Tax Credit */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-medical`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
            >
              <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
              <span>Medical Aid Members (Section 6A Credit)</span>
            </label>
            <select
              id={`${formId}-medical`}
              value={medicalBeneficiaries}
              onChange={(e) => setMedicalBeneficiaries(Number(e.target.value))}
              className="w-full py-2.5 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value={0}>None — No Medical Aid Credit (R0/mo)</option>
              <option value={1}>Main member only (R376/mo · R4,512/yr)</option>
              <option value={2}>Main + 1 dependant (R752/mo · R9,024/yr)</option>
              <option value={3}>Main + 2 dependants (R1,006/mo · R12,072/yr)</option>
              <option value={4}>Main + 3 dependants (R1,260/mo · R15,120/yr)</option>
              <option value={5}>Main + 4 dependants (R1,514/mo · R18,168/yr)</option>
              <option value={6}>Main + 5 dependants (R1,768/mo · R21,216/yr)</option>
            </select>
          </div>

          {/* Employer SDL (>R500k Payroll) Toggle */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
              <span>Employer Skills Development Levy (SDL 1%)</span>
            </span>
            <label
              htmlFor={`${formId}-sdl`}
              className="flex items-center justify-between gap-3 py-2.5 px-3.5 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl cursor-pointer hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                Annual company payroll &gt; R500,000{' '}
                <span className="text-slate-400 font-normal">
                  ({includeEmployerSdl ? '1% SDL active' : 'SME exempt'})
                </span>
              </span>
              <input
                id={`${formId}-sdl`}
                type="checkbox"
                checked={includeEmployerSdl}
                onChange={(e) => setIncludeEmployerSdl(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Quick Salary Presets & Section 11F RA Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'R 20,000 / mo', amount: '20000', freq: 'monthly' },
            { label: 'R 30,000 / mo', amount: '30000', freq: 'monthly' },
            { label: 'R 50,000 / mo', amount: '50000', freq: 'monthly' },
            { label: 'R 62,500 / mo', amount: '62500', freq: 'monthly' },
            { label: 'R 100,000 / mo', amount: '100000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Retirement Annuity (RA) / Pension / Provident Fund (Section 11F)"
          preTaxDeductionHint="SARS 2026/27 Section 11F limit: deductible up to 27.5% of remuneration, capped at R430,000/yr."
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

        {result?.isRaCapped && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Section 11F Cap Applied:</strong> Your entered retirement contribution exceeds the 2026/27 statutory deduction limit of{' '}
              <strong>
                {formatCurrency(result.section11fLimit, METADATA.currency, METADATA.symbol, 2)}
              </strong>{' '}
              (lesser of 27.5% of remuneration or R430,000/yr). Only the capped amount reduces PAYE; excess contributions carry forward under SARS rules.
            </span>
          </div>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-800 dark:from-blue-700 dark:via-indigo-800 dark:to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/15 pb-5">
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                <span className="text-[11px] text-blue-100 block">SARS PAYE ({frequency})</span>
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
                <span className="text-[11px] text-blue-100 block">Employee UIF ({frequency})</span>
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

          {/* 4-Column Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective PAYE Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Net PAYE as share of gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Employee Deductions
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">PAYE + UIF + RA contribution</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal Tax Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">Rate on your next Rand earned</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Employer Cost / CTC ({frequency})
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(
                  result.periodEmployerCost,
                  METADATA.currency,
                  METADATA.symbol,
                  METADATA.decimals
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Gross + Er UIF {includeEmployerSdl ? '+ 1% SDL' : '(SDL exempt)'}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall &amp; CTC Reconciliation Ledger</span>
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
                      'Section 11F Retirement Deduction (Taxable Relief)',
                      (result.deductibleRa / periodsPerYear).toFixed(2),
                      result.deductibleRa.toFixed(2),
                    ],
                    [
                      'Gross SARS PAYE (Before Rebates & Credits)',
                      (result.rawRes.grossTaxBeforeCredits / periodsPerYear).toFixed(2),
                      result.rawRes.grossTaxBeforeCredits.toFixed(2),
                    ],
                    [
                      `Age Tax Rebate (${ageGroupLabel})`,
                      `-${(result.rawRes.ageRebate / periodsPerYear).toFixed(2)}`,
                      `-${result.rawRes.ageRebate.toFixed(2)}`,
                    ],
                    [
                      `Section 6A Medical Aid Tax Credit (${medicalBeneficiaries} members)`,
                      `-${(result.rawRes.medicalCredits / periodsPerYear).toFixed(2)}`,
                      `-${result.rawRes.medicalCredits.toFixed(2)}`,
                    ],
                    [
                      'Net SARS PAYE Income Tax',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Employee UIF (1.0% capped at R17,712/mo)',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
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
                      'Employer UIF (1.0% capped at R17,712/mo)',
                      (result.rawRes.employerUif / periodsPerYear).toFixed(2),
                      result.rawRes.employerUif.toFixed(2),
                    ],
                    [
                      includeEmployerSdl
                        ? 'Employer SDL (1.0% — Payroll > R500k)'
                        : 'Employer SDL (Exempt — Payroll <= R500k)',
                      (result.rawRes.employerSdl / periodsPerYear).toFixed(2),
                      result.rawRes.employerSdl.toFixed(2),
                    ],
                    [
                      'Total Employer Cost of Employment (CTC, excl. COIDA)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective PAYE Rate / Total Deduction Rate',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.effectiveTotalRate.toFixed(2)}%`,
                    ],
                    ['Statutory Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => sanitizeCsvCell(v)).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `south-africa-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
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
                    Retirement Annuity / Pension (Section 11F)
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
                  Gross PAYE (Before Rebates &amp; Credits)
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatCurrency(
                    result.rawRes.grossTaxBeforeCredits,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Less: SARS Age Rebate ({ageGroupLabel})
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.ageRebate,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.medicalCredits > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Less: Section 6A Medical Tax Credit ({medicalBeneficiaries}{' '}
                    {medicalBeneficiaries === 1 ? 'member' : 'members'})
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.medicalCredits,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Net SARS PAYE Income Tax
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
                  Employee UIF (1.0%, capped at R177.12/mo)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.employeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 rounded-xl border border-blue-100 dark:border-blue-900/50">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Take-Home Pay
                </span>
                <span className="font-extrabold text-blue-700 dark:text-blue-300 text-sm tabular-nums">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Employer CTC Breakdown (Split UIF vs SDL + COIDA Disclosure) */}
              <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 pb-0.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Employer Payroll Contributions (Cost to Company / EMP201)</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Employer UIF (1.0%, capped at R177.12/mo)</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    +
                    {formatCurrency(
                      result.rawRes.employerUif,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>
                    Employer SDL (1.0%{' '}
                    {includeEmployerSdl ? '— Annual payroll > R500k' : '— Exempt ≤ R500k payroll'})
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    +
                    {formatCurrency(
                      result.rawRes.employerSdl,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5 border-t border-gray-100 dark:border-slate-800">
                  <span>Total Employer Cost of Employment (CTC)</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      result.annualEmployerCost,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 pt-0.5">
                  Note: Employer SDL is never deducted from employee pay. Industry-variable COIDA assessments are excluded from CTC.
                </p>
              </div>
            </div>
          </div>

          {/* Statutory Marginal Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  SARS 2026/27 Statutory Marginal Bracket Audit
                </h3>
                <span className="text-[11px] font-medium text-slate-400">
                  Taxable Income:{' '}
                  {formatCurrency(
                    Math.max(0, result.annualGross - result.deductibleRa),
                    METADATA.currency,
                    METADATA.symbol,
                    2
                  )}
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th scope="col" className="py-2 pr-2">
                        Tier
                      </th>
                      <th scope="col" className="py-2 px-2">
                        Income Bracket (ZAR)
                      </th>
                      <th scope="col" className="py-2 px-2">
                        Rate
                      </th>
                      <th scope="col" className="py-2 px-2">
                        Taxable in Tier
                      </th>
                      <th scope="col" className="py-2 pl-2 text-right">
                        Tax in Tier
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className={
                          a.taxableAmountInBracket > 0
                            ? 'hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                            : 'opacity-50'
                        }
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

          {/* Visual Allocation Bar, 9-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const s11fMax = Math.min(
                candGross * ZA_SARS_2027_CAPS.section11fRate,
                ZA_SARS_2027_CAPS.section11fAnnualCap
              );
              const actualRa = Math.min(candGross, parsedPreTax);
              const deductibleRa = Math.min(actualRa, s11fMax);
              const r = calculateSouthAfricaTax(Math.max(0, candGross - deductibleRa), taxYear, {
                ageGroup,
                medicalBeneficiaries,
                includeEmployerSdl,
                uifRemunerationAnnual: candGross,
              });
              const tot = r.incomeTax + r.employeeSocial + actualRa;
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
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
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

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Client-Side Calculation:</strong> Salary figures and tax arithmetic run locally in your browser without submitting your inputs to a backend server.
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
              Enter Gross Salary to Compute 2026/27 South Africa Net Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual ZAR pay above or pick a quick preset to view SARS 2027 PAYE brackets, age rebates, Section 6A medical credits, UIF, 1% Employer SDL, CTC, and Reverse Net-to-Gross calculations.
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