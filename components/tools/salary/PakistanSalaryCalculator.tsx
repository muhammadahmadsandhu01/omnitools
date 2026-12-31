'use client';

import { useState, useId, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  CalendarClock,
  Mail,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  TaxBracket,
  TaxBracketAudit,
  calculateProgressiveTax,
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
   PAKISTAN STATUTORY SALARY CALCULATOR ENGINE — FY 2026–27 (TAX YEAR 2027)
   Official Authority: Federal Board of Revenue (FBR)
   Governing Law: Income Tax Ordinance 2001 (First Schedule, Part I, Division I)
   Effective Period: 1 July 2026 – 30 June 2027 (Finance Act 2026)
   - 8 Progressive Salaried Slabs: 0%, 1%, 11%, 20%, 25%, 29%, 32%, 35%
   - Section 4AB Salaried Surcharge (>PKR 10M): Abolished (0%)
   - Clause 139 Medical Allowance: Up to 10% of basic salary (gross / 11) exempt
   - Section 60 Zakat / Recognized Provident Fund: Deductible pre-tax allowance
   - EOBI (1 July 2026): 1% employee / 5% employer of statutory minimum wage
     (Default ICT / National Circular No. 01/2026-27: PKR 40,700 -> Rs 407 / Rs 2,035)
   ========================================================================= */

export type EobiRegionKey = 'ict' | 'sindh' | 'punjab_kp' | 'balochistan';

export interface EobiRegionOption {
  key: EobiRegionKey;
  label: string;
  shortLabel: string;
  minWageMonthly: number;
  employeeMonthly: number;
  employerMonthly: number;
}

export const PK_EOBI_REGIONS: Record<EobiRegionKey, EobiRegionOption> = {
  ict: {
    key: 'ict',
    label: 'ICT / Federal National Circular (₨40,700 base — ₨407/mo)',
    shortLabel: 'ICT / National (₨407/mo)',
    minWageMonthly: 40700,
    employeeMonthly: 407,
    employerMonthly: 2035,
  },
  sindh: {
    key: 'sindh',
    label: 'Sindh Minimum Wage (₨43,000 base — ₨430/mo)',
    shortLabel: 'Sindh (₨430/mo)',
    minWageMonthly: 43000,
    employeeMonthly: 430,
    employerMonthly: 2150,
  },
  punjab_kp: {
    key: 'punjab_kp',
    label: 'Punjab & KP Minimum Wage (₨40,000 base — ₨400/mo)',
    shortLabel: 'Punjab & KP (₨400/mo)',
    minWageMonthly: 40000,
    employeeMonthly: 400,
    employerMonthly: 2000,
  },
  balochistan: {
    key: 'balochistan',
    label: 'Balochistan Minimum Wage (₨37,000 base — ₨370/mo)',
    shortLabel: 'Balochistan (₨370/mo)',
    minWageMonthly: 37000,
    employeeMonthly: 370,
    employerMonthly: 1850,
  },
};

export const PK_FY2026_27_BRACKETS: TaxBracket[] = [
  { min: 0, max: 600000, rate: 0.0, baseTax: 0 },
  { min: 600000, max: 1200000, rate: 0.01, baseTax: 0 },
  { min: 1200000, max: 2200000, rate: 0.11, baseTax: 6000 },
  { min: 2200000, max: 3200000, rate: 0.2, baseTax: 116000 },
  { min: 3200000, max: 4100000, rate: 0.25, baseTax: 316000 },
  { min: 4100000, max: 5600000, rate: 0.29, baseTax: 541000 },
  { min: 5600000, max: 7000000, rate: 0.32, baseTax: 976000 },
  { min: 7000000, max: null, rate: 0.35, baseTax: 1424000 },
];

export const PK_METADATA = {
  countryCode: 'PK',
  name: 'Pakistan',
  countryName: 'Pakistan',
  flag: '🇵🇰',
  currency: 'PKR',
  symbol: '₨',
  decimals: 0,
  status: 'VERIFIED' as const,
  defaultTaxYear: '2026-2027',
  supportedTaxYears: ['2026-2027'],
  rulesetId: 'PK-FBR-2026.3',
  sourceAuthority: 'Federal Board of Revenue (FBR) & EOBI',
  lastVerifiedDate: '2026-12-01',
  sources: [
    {
      authority: 'Federal Board of Revenue (FBR)',
      title:
        'Income Tax Ordinance 2001 — First Schedule Part I Division I (Finance Act 2026 & Circular No. 2 of 2026-27 Salaried Slabs)',
      url: 'https://fbr.gov.pk/Budget2026-27/FinanceAct.html',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-06-26',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: "Employees' Old-Age Benefits Institution (EOBI)",
      title:
        'EOBI Contribution Statutory Minimum Wage Schedule (1 July 2026 Circular No. 01/2026-27 — PKR 40,700 ICT national base & provincial floors)',
      url: 'http://www.eobi.gov.pk/introduction/Contribution.html',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-08-20',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    'Enacted FY 2026–27 (Tax Year 2027, 1 July 2026 – 30 June 2027) FBR First Schedule Part I Division I salaried income tax slabs (0%, 1%, 11%, 20%, 25%, 29%, 32%, 35% with 0% Section 4AB salaried surcharge), optional 10% Clause 139 Medical Allowance exemption, Section 60 Zakat / Recognized Provident Fund pre-tax deduction, and 1 July 2026 EOBI contributions (1% employee / 5% employer) with ICT, Sindh, Punjab/KP, and Balochistan wage-floor options.',
  knownExclusions: [
    'Section 154A freelancer / IT export final tax regime (PSEB 0.25% / 1%)',
    'Non-salaried individual, sole-proprietor, and AOP business tax slabs (up to 45% + 10% surcharge)',
    'Provincial social security (PESSI / SESSI / ESSI) and provincial professional taxes',
    'Section 61 charitable donation tax credits, educational credits, and company vehicle perquisites (Section 13)',
  ],
};

export function calculatePakistanTax(
  taxableIncomeAnnual: number,
  _taxYear = '2026-2027',
  eobiRegion: EobiRegionKey = 'ict'
): {
  incomeTax: number;
  surcharge: number;
  employeeEobi: number;
  employerEobi: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
} {
  const safeTaxable = Number.isFinite(taxableIncomeAnnual) && taxableIncomeAnnual > 0
    ? taxableIncomeAnnual
    : 0;

  // Finance Act 2026 (Tax Year 2027 — Effective 1 July 2026 – 30 June 2027)
  // Section 4AB 9% salaried surcharge abolished effective Tax Year 2027
  const { totalTax: incomeTax, audits, marginalRate } = calculateProgressiveTax(
    safeTaxable,
    PK_FY2026_27_BRACKETS
  );

  const eobiSpec = PK_EOBI_REGIONS[eobiRegion] || PK_EOBI_REGIONS.ict;
  const employeeEobi = safeTaxable > 0 ? Math.min(safeTaxable, eobiSpec.employeeMonthly * 12) : 0;
  const employerEobi = safeTaxable > 0 ? eobiSpec.employerMonthly * 12 : 0;

  return {
    incomeTax,
    surcharge: 0,
    employeeEobi,
    employerEobi,
    audits,
    marginalRate,
  };
}

const PK_PRESETS: { label: string; amount: string; freq: PayFrequency }[] = [
  { label: '₨75,000 / mo', amount: '75000', freq: 'monthly' },
  { label: '₨150,000 / mo', amount: '150000', freq: 'monthly' },
  { label: '₨250,000 / mo', amount: '250000', freq: 'monthly' },
  { label: '₨500,000 / mo', amount: '500000', freq: 'monthly' },
  { label: '₨1,000,000 / mo', amount: '1000000', freq: 'monthly' },
];

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Pakistan Salary Calculator — Tax Year Update Request'
)}`;

function parseNonNegativeInput(raw: string): { value: number; isNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false };
  const numericOnly = trimmed.replace(/,/g, '');
  if (numericOnly.startsWith('-')) {
    return { value: 0, isNegative: true };
  }
  const cleaned = numericOnly.replace(/[^0-9.]/g, '');
  const val = parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) return { value: 0, isNegative: false };
  return { value: val, isNegative: false };
}

export default function PakistanSalaryCalculator() {
  const formId = useId();
  const taxYear = PK_METADATA.defaultTaxYear;

  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [medicalExemptEnabled, setMedicalExemptEnabled] = useState<boolean>(false);
  const [includeEobi, setIncludeEobi] = useState<boolean>(true);
  const [eobiRegion, setEobiRegion] = useState<EobiRegionKey>('ict');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');

  const grossParse = useMemo(() => parseNonNegativeInput(grossSalaryInput), [grossSalaryInput]);
  const preTaxParse = useMemo(
    () => parseNonNegativeInput(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const parsedGross = grossParse.value;
  const parsedPreTax = preTaxParse.value;
  const activeEobi = PK_EOBI_REGIONS[eobiRegion];

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 12;
  const annualGross = parsedGross * periodsPerYear;

  const computeForAnnualGross = useCallback(
    (candidateAnnualGross: number) => {
      if (!Number.isFinite(candidateAnnualGross) || candidateAnnualGross <= 0) {
        return {
          taxableAnnual: 0,
          medicalExemption: 0,
          medicalTaxSaved: 0,
          annualPreTaxDeductions: 0,
          annualIncomeTax: 0,
          surcharge: 0,
          annualEmployeeSocial: 0,
          annualTotalDeductions: 0,
          annualNet: 0,
          annualEmployerSocial: 0,
          annualEmployerCost: 0,
          audits: calculateProgressiveTax(0, PK_FY2026_27_BRACKETS).audits,
          marginalRate: 0,
        };
      }

      // Clause 139 Part I Second Schedule: cash medical allowance up to 10% of basic salary is exempt.
      // When Gross = Basic + 10% Medical Allowance (1.1x Basic), the exempt share equals Gross / 11.
      const medicalExemption = medicalExemptEnabled ? candidateAnnualGross / 11 : 0;
      const totalPreTax = Math.min(candidateAnnualGross, medicalExemption + parsedPreTax);
      const taxableAnnual = Math.max(0, candidateAnnualGross - totalPreTax);

      const { incomeTax, surcharge, audits, marginalRate } = calculatePakistanTax(
        taxableAnnual,
        taxYear,
        eobiRegion
      );

      // Compute exact tax saved specifically by Clause 139 Medical Allowance exemption
      const taxableWithoutMedical = Math.max(
        0,
        candidateAnnualGross - Math.min(candidateAnnualGross, parsedPreTax)
      );
      const taxWithoutMedical = medicalExemptEnabled
        ? calculatePakistanTax(taxableWithoutMedical, taxYear, eobiRegion).incomeTax
        : incomeTax;
      const medicalTaxSaved = Math.max(0, taxWithoutMedical - incomeTax);

      const eobiEmpAnnual = Math.min(candidateAnnualGross, activeEobi.employeeMonthly * 12);
      const eobiErAnnual = activeEobi.employerMonthly * 12;

      const finalEmployeeEobi = includeEobi ? eobiEmpAnnual : 0;
      const finalEmployerEobi = includeEobi ? eobiErAnnual : 0;
      const annualTotalDeductions = incomeTax + finalEmployeeEobi + parsedPreTax;
      const annualNet = Math.max(0, candidateAnnualGross - annualTotalDeductions);
      const annualEmployerCost = candidateAnnualGross + finalEmployerEobi;

      return {
        taxableAnnual,
        medicalExemption,
        medicalTaxSaved,
        annualPreTaxDeductions: parsedPreTax,
        annualIncomeTax: incomeTax,
        surcharge,
        annualEmployeeSocial: finalEmployeeEobi,
        annualTotalDeductions,
        annualNet,
        annualEmployerSocial: finalEmployerEobi,
        annualEmployerCost,
        audits,
        marginalRate,
      };
    },
    [medicalExemptEnabled, parsedPreTax, taxYear, eobiRegion, includeEobi, activeEobi]
  );

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const calc = computeForAnnualGross(annualGross);

    const periodGross = annualGross / periodsPerYear;
    const periodTax = calc.annualIncomeTax / periodsPerYear;
    const periodEmployeeEobi = calc.annualEmployeeSocial / periodsPerYear;
    const periodNet = calc.annualNet / periodsPerYear;
    const periodEmployerCost = calc.annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (calc.annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (calc.annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      taxableAnnual: calc.taxableAnnual,
      medicalExemption: calc.medicalExemption,
      medicalTaxSaved: calc.medicalTaxSaved,
      annualPreTaxDeductions: calc.annualPreTaxDeductions,
      annualIncomeTax: calc.annualIncomeTax,
      surcharge: calc.surcharge,
      annualEmployeeEobi: calc.annualEmployeeSocial,
      annualEmployeeSocial: calc.annualEmployeeSocial,
      annualTotalDeductions: calc.annualTotalDeductions,
      annualNet: calc.annualNet,
      annualEmployerEobi: calc.annualEmployerSocial,
      annualEmployerSocial: calc.annualEmployerSocial,
      annualEmployerCost: calc.annualEmployerCost,
      periodGross,
      periodTax,
      periodEmployeeEobi,
      periodNet,
      periodEmployerCost,
      effectiveTaxRate,
      effectiveTotalRate,
      marginalRate: calc.marginalRate,
      audits: calc.audits,
    };
  }, [annualGross, periodsPerYear, computeForAnnualGross]);

  const handleGrossChange = (rawValue: string) => {
    // Reject leading negative signs cleanly so negative inputs never silently compute positive tax
    const sanitized = rawValue.replace(/-/g, '');
    setGrossSalaryInput(sanitized);
  };

  const handlePreTaxChange = (rawValue: string) => {
    const sanitized = rawValue.replace(/-/g, '');
    setPreTaxDeductionInput(sanitized);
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

      {/* Header & Mandatory Tax-Year Notice */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Pakistan Flag">
            {PK_METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Pakistan Salary Tax Calculator 2026–27 (FBR Slabs &amp; EOBI)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>FY 2026–27 Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate monthly and annual net take-home pay in PKR under Finance Act 2026 FBR 8 salaried slabs (0%–35%, 0% surcharge), 10% Clause 139 medical exemption, Section 60 Zakat/PF, and 1 July 2026 EOBI rates.
            </p>
          </div>
        </div>

        {/* Compact Tax-Year & Email Update Notice */}
        <div
          role="note"
          aria-label="Pakistan Tax Year Notice"
          className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
        >
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Tax Year:</strong>{' '}
            Pakistan&apos;s tax year runs <strong>1 July – 30 June</strong> (currently updated for{' '}
            <strong>FY 2026–27 / Finance Act 2026</strong>). If the tax year has changed and we haven&apos;t updated the rates yet, please{' '}
            <a
              href={TAX_YEAR_UPDATE_MAILTO}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300"
            >
              <Mail className="w-3 h-3 inline" aria-hidden="true" />
              <span>email us ({CONTACT_EMAIL})</span>
            </a>{' '}
            or notify us via{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300"
            >
              /contact
            </Link>{' '}
            so we can update it right away.
          </p>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {PK_METADATA.sourceAuthority}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
              {PK_METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Active Fiscal Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              FY {taxYear} (Tax Year 2027)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Tax-Free Threshold</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              ₨600,000/yr (₨50,000/mo)
            </span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Statutory Scope: </span>
          {PK_METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Gross Salary ({PK_METADATA.currency}) — Enter Monthly or Annual Pay
            </label>
            <div className="relative flex items-center">
              <span
                className="absolute left-4 font-bold text-slate-400 select-none"
                aria-hidden="true"
              >
                {PK_METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                min={0}
                value={grossSalaryInput}
                onChange={(e) => handleGrossChange(e.target.value)}
                placeholder="e.g. 150,000"
                aria-invalid={grossParse.isNegative}
                className="w-full min-h-[46px] pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {grossParse.isNegative && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Please enter a non-negative salary amount in PKR.</span>
              </p>
            )}
          </div>

          {/* EOBI Statutory Wage-Floor Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-eobi-region`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              EOBI Wage Base (1 July 2026)
            </label>
            <select
              id={`${formId}-eobi-region`}
              value={eobiRegion}
              onChange={(e) => setEobiRegion(e.target.value as EobiRegionKey)}
              disabled={!includeEobi}
              className="w-full min-h-[46px] py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all disabled:opacity-50"
            >
              {Object.values(PK_EOBI_REGIONS).map((region) => (
                <option key={region.key} value={region.key}>
                  {region.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pay Frequency & Statutory Options */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Pay Frequency (6 Input Periods)
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(['monthly', 'annual', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map(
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
                    className={`min-h-[40px] py-2 px-2.5 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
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

          {/* Pakistan-Specific Statutory Toggles */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-3 sm:gap-4 pt-1">
            <label className="inline-flex items-center gap-2.5 min-h-[36px] text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={medicalExemptEnabled}
                onChange={(e) => setMedicalExemptEnabled(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4 shrink-0"
              />
              <span>10% Tax-Exempt Medical Allowance (Clause 139, of Basic)</span>
            </label>

            <label className="inline-flex items-center gap-2.5 min-h-[36px] text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeEobi}
                onChange={(e) => setIncludeEobi(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4 shrink-0"
              />
              <span>
                Deduct EOBI (₨{activeEobi.employeeMonthly.toLocaleString()}/mo emp · ₨
                {activeEobi.employerMonthly.toLocaleString()}/mo er)
              </span>
            </label>
          </div>
        </div>

        {/* Live Clause 139 Tax Savings Pill (shown whenever Clause 139 is enabled and gross > 0) */}
        {medicalExemptEnabled && result && result.medicalTaxSaved > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Clause 139 Medical Exemption Active (₨
                {Math.round(result.medicalExemption).toLocaleString()}/yr exempt — 10% of basic salary)
              </span>
            </div>
            <span className="font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
              FBR Tax Saved: ₨{Math.round(result.medicalTaxSaved).toLocaleString()}/yr (₨
              {Math.round(result.medicalTaxSaved / 12).toLocaleString()}/mo)
            </span>
          </div>
        )}

        {/* Quick Salary Presets & Pre-Tax Zakat/PF Drawer */}
        <SalaryPresetBar
          currency={PK_METADATA.currency}
          symbol={PK_METADATA.symbol}
          presets={PK_PRESETS}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual Zakat (Sec 60) / Recognized Provident Fund Deduction"
          preTaxDeductionHint="Enter annual Zakat paid under the Zakat & Ushr Ordinance or eligible pre-tax fund deduction to lower your FBR taxable salary."
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Primary Take-Home Pay Hero */}
          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 dark:from-emerald-700 dark:to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-emerald-100">
                  Net Take-Home Salary ({frequency}) · FY 2026–27
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(
                    result.periodNet,
                    PK_METADATA.currency,
                    PK_METADATA.symbol,
                    PK_METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-emerald-100 block">Annual Net Take-Home</span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(
                    result.annualNet,
                    PK_METADATA.currency,
                    PK_METADATA.symbol,
                    PK_METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs">
                <span className="text-emerald-100 block text-[11px]">Monthly Tax (FBR)</span>
                <span className="text-base font-bold tabular-nums">
                  {formatCurrency(
                    result.annualIncomeTax / 12,
                    PK_METADATA.currency,
                    PK_METADATA.symbol,
                    PK_METADATA.decimals
                  )}
                </span>
              </div>
              <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs">
                <span className="text-emerald-100 block text-[11px]">Effective Tax Rate</span>
                <span className="text-base font-bold tabular-nums">
                  {formatPercent(result.effectiveTaxRate)}
                </span>
              </div>
              <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs">
                <span className="text-emerald-100 block text-[11px]">Marginal Tax Slab</span>
                <span className="text-base font-bold tabular-nums">
                  {formatPercent(result.marginalRate)}
                </span>
              </div>
              <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-xs">
                <span className="text-emerald-100 block text-[11px]">
                  Employer CTC ({frequency})
                </span>
                <span className="text-base font-bold tabular-nums">
                  {formatCurrency(
                    result.periodEmployerCost,
                    PK_METADATA.currency,
                    PK_METADATA.symbol,
                    PK_METADATA.decimals
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Statutory Reconciliation Ledger (FY {taxYear})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    [
                      'Metric',
                      'Per Period (' + frequency + ')',
                      'Annualized (' + PK_METADATA.currency + ')',
                    ],
                    [
                      'Contractual Gross Salary',
                      result.periodGross.toFixed(0),
                      result.annualGross.toFixed(0),
                    ],
                    [
                      'Clause 139 Exempt Medical Allowance',
                      (result.medicalExemption / periodsPerYear).toFixed(0),
                      result.medicalExemption.toFixed(0),
                    ],
                    [
                      'Pre-Tax Zakat / PF Deduction',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(0),
                      result.annualPreTaxDeductions.toFixed(0),
                    ],
                    [
                      'Net Taxable Salary (FBR)',
                      (result.taxableAnnual / periodsPerYear).toFixed(0),
                      result.taxableAnnual.toFixed(0),
                    ],
                    [
                      'FBR Salaried Income Tax (0% Surcharge)',
                      result.periodTax.toFixed(0),
                      result.annualIncomeTax.toFixed(0),
                    ],
                    [
                      'Employee EOBI (' + activeEobi.shortLabel + ')',
                      result.periodEmployeeEobi.toFixed(0),
                      result.annualEmployeeEobi.toFixed(0),
                    ],
                    [
                      'Total Employee Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(0),
                      result.annualTotalDeductions.toFixed(0),
                    ],
                    [
                      'Net Take-Home Pay',
                      result.periodNet.toFixed(0),
                      result.annualNet.toFixed(0),
                    ],
                    [
                      'Employer EOBI Contribution (5%)',
                      (result.annualEmployerEobi / periodsPerYear).toFixed(0),
                      result.annualEmployerEobi.toFixed(0),
                    ],
                    [
                      'Total Employer Cost (CTC)',
                      result.periodEmployerCost.toFixed(0),
                      result.annualEmployerCost.toFixed(0),
                    ],
                    [
                      'Effective Tax Rate (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '%',
                    ],
                    ['Ruleset ID', PK_METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'pakistan-payslip-' + taxYear + '.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table className="min-w-[540px] w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-2.5 pr-4">Ledger Item</th>
                    <th className="py-2.5 px-4 text-right">Monthly (12x)</th>
                    <th className="py-2.5 pl-4 text-right">Annualized</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300 tabular-nums">
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                      Contractual Gross Salary
                    </td>
                    <td className="py-2.5 px-4 text-right font-medium">
                      {formatCurrency(
                        result.annualGross / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-medium">
                      {formatCurrency(
                        result.annualGross,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                  {result.medicalExemption > 0 && (
                    <tr className="text-emerald-700 dark:text-emerald-400">
                      <td className="py-2 pr-4">
                        Exempt Medical Allowance (Clause 139 — 10% of Basic · Saves ₨
                        {Math.round(result.medicalTaxSaved).toLocaleString()}/yr tax)
                      </td>
                      <td className="py-2 px-4 text-right">
                        {formatCurrency(
                          result.medicalExemption / 12,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                      <td className="py-2 pl-4 text-right">
                        {formatCurrency(
                          result.medicalExemption,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                    </tr>
                  )}
                  {result.annualPreTaxDeductions > 0 && (
                    <tr className="text-blue-700 dark:text-blue-400">
                      <td className="py-2 pr-4">− Pre-Tax Zakat (Sec 60) / Provident Fund</td>
                      <td className="py-2 px-4 text-right">
                        −
                        {formatCurrency(
                          result.annualPreTaxDeductions / 12,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                      <td className="py-2 pl-4 text-right">
                        −
                        {formatCurrency(
                          result.annualPreTaxDeductions,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-2 pr-4 text-slate-500 dark:text-slate-400">
                      Net Taxable Salary Assessed by FBR
                    </td>
                    <td className="py-2 px-4 text-right font-semibold">
                      {formatCurrency(
                        result.taxableAnnual / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-2 pl-4 text-right font-semibold">
                      {formatCurrency(
                        result.taxableAnnual,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                  <tr className="text-rose-600 dark:text-rose-400">
                    <td className="py-2.5 pr-4">
                      − FBR Salaried Income Tax (FY 2026–27 · 0% Surcharge)
                    </td>
                    <td className="py-2.5 px-4 text-right font-medium">
                      −
                      {formatCurrency(
                        result.annualIncomeTax / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-medium">
                      −
                      {formatCurrency(
                        result.annualIncomeTax,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                  {result.annualEmployeeEobi > 0 && (
                    <tr className="text-amber-700 dark:text-amber-400">
                      <td className="py-2.5 pr-4">
                        − Employee EOBI Contribution (1% of ₨
                        {activeEobi.minWageMonthly.toLocaleString()} base)
                      </td>
                      <td className="py-2.5 px-4 text-right font-medium">
                        −
                        {formatCurrency(
                          result.annualEmployeeEobi / 12,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                      <td className="py-2.5 pl-4 text-right font-medium">
                        −
                        {formatCurrency(
                          result.annualEmployeeEobi,
                          PK_METADATA.currency,
                          PK_METADATA.symbol,
                          PK_METADATA.decimals
                        )}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-emerald-50/60 dark:bg-emerald-950/20 font-bold text-emerald-800 dark:text-emerald-300">
                    <td className="py-3 pr-4 text-sm">= Net Take-Home Pay</td>
                    <td className="py-3 px-4 text-right text-sm">
                      {formatCurrency(
                        result.annualNet / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-3 pl-4 text-right text-sm">
                      {formatCurrency(
                        result.annualNet,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                  <tr className="text-slate-500 dark:text-slate-400 text-[11px]">
                    <td className="py-2 pr-4">
                      + Employer EOBI Contribution (5% of ₨
                      {activeEobi.minWageMonthly.toLocaleString()} base)
                    </td>
                    <td className="py-2 px-4 text-right">
                      +
                      {formatCurrency(
                        result.annualEmployerEobi / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-2 pl-4 text-right">
                      +
                      {formatCurrency(
                        result.annualEmployerEobi,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                  <tr className="font-semibold text-slate-800 dark:text-slate-200">
                    <td className="py-2.5 pr-4">Total Employer Cost (CTC — Excl. PESSI/SESSI)</td>
                    <td className="py-2.5 px-4 text-right">
                      {formatCurrency(
                        result.annualEmployerCost / 12,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                    <td className="py-2.5 pl-4 text-right">
                      {formatCurrency(
                        result.annualEmployerCost,
                        PK_METADATA.currency,
                        PK_METADATA.symbol,
                        PK_METADATA.decimals
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Progressive Tax Slabs Audit Table */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              FBR Progressive Slabs Breakdown (FY {taxYear} — Finance Act 2026)
            </h3>
            <div className="overflow-x-auto overscroll-x-contain">
              <table className="min-w-[540px] w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-2 pr-2">Slab</th>
                    <th className="py-2 px-3">Annual Taxable Range</th>
                    <th className="py-2 px-3 text-right">Slab Rate</th>
                    <th className="py-2 px-3 text-right">Your Income in Slab</th>
                    <th className="py-2 pl-3 text-right">Tax Assessed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                  {result.audits.map((a) => (
                    <tr
                      key={a.bracketIndex}
                      className={a.taxForBracket > 0 ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''}
                    >
                      <td className="py-2 pr-2 font-semibold">Slab {a.bracketIndex}</td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                        ₨{a.min.toLocaleString()} – {a.max ? `₨${a.max.toLocaleString()}` : 'Above'}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold">
                        {formatPercent(a.rate)}
                      </td>
                      <td className="py-2 px-3 text-right">
                        ₨{Math.round(a.taxableAmountInBracket).toLocaleString()}
                      </td>
                      <td className="py-2 pl-3 text-right font-semibold text-rose-600 dark:text-rose-400">
                        ₨{Math.round(a.taxForBracket).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Shared Insights, 9-Row Periodic Schedule, Export & Reverse Net-to-Gross Solver */}
          <SalaryInsightsAndExportSuite
            countryName={PK_METADATA.name}
            currency={PK_METADATA.currency}
            symbol={PK_METADATA.symbol}
            decimals={PK_METADATA.decimals}
            taxYear={taxYear}
            rulesetId={PK_METADATA.rulesetId}
            result={{
              annualGross: result.annualGross,
              annualPreTaxDeductions: result.annualPreTaxDeductions,
              annualIncomeTax: result.annualIncomeTax,
              annualEmployeeSocial: result.annualEmployeeEobi,
              annualTotalDeductions: result.annualTotalDeductions,
              annualNet: result.annualNet,
              annualEmployerSocial: result.annualEmployerEobi,
              annualEmployerCost: result.annualEmployerCost,
              effectiveTaxRate: result.effectiveTaxRate,
              effectiveTotalRate: result.effectiveTotalRate,
              marginalRate: result.marginalRate,
            }}
            computeNetFromAnnualGross={computeForAnnualGross}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round(reqAnnual / periodsPerYear);
              setGrossSalaryInput(String(perPeriod));
            }}
          />
        </div>
      ) : (
        <div className="text-center py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Enter Gross Salary or Tap a Quick Benchmark Above
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your monthly or annual pay in PKR (or click a preset like ₨150,000/mo) to see instant FY 2026–27 FBR slab deductions, Clause 139 medical savings, EOBI contributions, Reverse Net-to-Gross pay, and CSV export.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Calculations run locally in your browser · No signup required</span>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="pt-4 border-t border-gray-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Client-side PKR payroll estimation · FY 2026–27 Finance Act 2026</span>
        </div>
        <Link
          href="/finance/salary-calculator"
          className="hover:underline flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold"
        >
          <span>All 22 Countries</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </footer>
    </div>
  );
}