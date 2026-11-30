'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Calendar,
  Mail,
  RotateCcw,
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
import { CONTACT_EMAIL } from '@/config/site';

/* =========================================================================
   NEW ZEALAND STATUTORY SALARY CALCULATOR ENGINE
   Authority: Inland Revenue Department (Te Tari Taake) & ACC
   Tax Year: 2026-2027 (1 April 2026 – 31 March 2027)
   Ruleset: NZ-IRD-2026.2
   ========================================================================= */

export const CURRENT_TAX_YEAR = '2026-2027';

export const NZ_STATUTORY_CONSTANTS_2026_27 = {
  taxYearLabel: '2026–2027',
  taxYearPeriod: '1 April 2026 – 31 March 2027',
  accRate: 0.0175,
  accCap: 156641,
  accMaxLevy: 2741.22,
  defaultKiwisaverEmployeeRate: 0.035,
  defaultKiwisaverEmployerRate: 0.035,
  tempReductionKiwisaverRate: 0.03,
} as const;

const FREQUENCY_LABELS: Record<PayFrequency, string> = {
  annual: 'Annual',
  monthly: 'Monthly',
  semimonthly: 'Semi-Monthly',
  biweekly: 'Fortnightly',
  weekly: 'Weekly',
  daily: 'Daily',
  hourly: 'Hourly',
};

const PAY_FREQUENCIES: readonly PayFrequency[] = [
  'annual',
  'monthly',
  'biweekly',
  'weekly',
  'daily',
  'hourly',
];

const KIWISAVER_OPTIONS = [
  { value: 0, label: '0% (Opted Out / Savings Suspension)' },
  { value: 0.03, label: '3% (IRD Temporary Rate Reduction)' },
  { value: 0.035, label: '3.5% (2026–27 Statutory Default)' },
  { value: 0.04, label: '4%' },
  { value: 0.06, label: '6%' },
  { value: 0.08, label: '8%' },
  { value: 0.1, label: '10%' },
] as const;

export const METADATA = {
  code: 'NZ',
  iso3: 'NZL',
  name: 'New Zealand',
  flag: '🇳🇿',
  currency: 'NZD',
  symbol: '$',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT' as const,
  defaultTaxYear: CURRENT_TAX_YEAR,
  supportedTaxYears: [CURRENT_TAX_YEAR],
  hasRegions: false,
  rulesetId: 'NZ-IRD-2026.2',
  ruleVersion:
    "Inland Revenue (IRD) 2026–27 PAYE + 1.75% ACC Earners' Levy + 3.5% KiwiSaver (1 Apr 2026)",
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Inland Revenue (Te Tari Taake) & ACC',
  sources: [
    {
      authority: 'Inland Revenue Department (IRD)',
      title: 'Tax rates for individuals (Tax Code M)',
      url: 'https://www.ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-rates-for-individuals',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-04-01',
      effectiveDate: '2026-04-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Inland Revenue Department (IRD) & ACC',
      title: "ACC Earners' Levy Rates (2026–27: 1.75% up to $156,641)",
      url: 'https://www.ird.govt.nz/income-tax/income-tax-for-individuals/acc-clients-and-carers/acc-earners-levy-rates',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-04-01',
      effectiveDate: '2026-04-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Inland Revenue Department (IRD)',
      title: 'Changes to KiwiSaver (3.5% Default Effective 1 April 2026)',
      url: 'https://www.ird.govt.nz/kiwisaver-changes',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-04-01',
      effectiveDate: '2026-04-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    "2026–27 (1 Apr 2026 – 31 Mar 2027) IRD PAYE personal income tax (Tax Code M): 10.5% up to $15,600, 17.5% to $53,500, 30.0% to $78,100, 33.0% to $180,000, and 39.0% over $180,000. ACC Earners' Levy: 1.75% (GST inclusive) capped at $156,641 maximum liable earnings ($2,741.22 max). KiwiSaver: 3.5% employee default & 3.5% compulsory employer match effective 1 April 2026 (plus 0%, 3% IRD temporary rate reduction, 4%, 6%, 8%, and 10%).",
  knownExclusions: [
    'Student loan repayment deductions (12% on income over $24,128 for 2026–27)',
    'Independent Earner Tax Credit (IETC — up to $520/yr for NZ$24,000–$70,000 earners)',
    'Secondary tax codes (SB, S, SH, ST, SA)',
    'Employer Superannuation Contribution Tax (ESCT — deducted from employer KiwiSaver before entering your fund)',
    'Industry-rated Employer ACC Work Levies',
    'Working for Families Tax Credits',
  ],
  disclaimerNote:
    "Estimates 2026–27 Inland Revenue Tax Code M PAYE, 1.75% ACC Earners' Levy, and KiwiSaver (3.5% default). For personal planning only; verify final payroll figures with IRD or a registered NZ tax adviser.",
  popular: true,
};

// New Zealand (NZ) — 2026–27 Inland Revenue PAYE + 1.75% ACC Earners' Levy + 3.5% KiwiSaver
export function calculateNewZealandTax(
  grossTaxableAnnual: number,
  kiwisaverRate: number = NZ_STATUTORY_CONSTANTS_2026_27.defaultKiwisaverEmployeeRate,
  _taxYear: string = CURRENT_TAX_YEAR
): {
  incomeTax: number;
  accLevy: number;
  kiwisaverEmployee: number;
  kiwisaverEmployer: number;
  kiwisaverEmployerRate: number;
  employeeSocial: number;
  employerSocial: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
} {
  const safeGross = Math.max(0, grossTaxableAnnual);

  // Enacted IRD PAYE progressive brackets (Tax Code M, active for 2026–27)
  const nzPayeBrackets: TaxBracket[] = [
    { min: 0, max: 15600, rate: 0.105, baseTax: 0 },
    { min: 15600, max: 53500, rate: 0.175, baseTax: 1638 },
    { min: 53500, max: 78100, rate: 0.3, baseTax: 8270.5 },
    { min: 78100, max: 180000, rate: 0.33, baseTax: 15650.5 },
    { min: 180000, max: null, rate: 0.39, baseTax: 49277.5 },
  ];

  const { totalTax: incomeTax, audits, marginalRate } = calculateProgressiveTax(
    safeGross,
    nzPayeBrackets
  );

  // ACC Earners' Levy for 2026–27 (1 April 2026 – 31 March 2027):
  // 1.75% (GST inclusive) capped at NZ$156,641 maximum liable earnings ($2,741.22 max)
  const accLiableWage = Math.min(safeGross, NZ_STATUTORY_CONSTANTS_2026_27.accCap);
  const accLevy = accLiableWage * NZ_STATUTORY_CONSTANTS_2026_27.accRate;

  // KiwiSaver Contribution (Effective 1 April 2026):
  // Default employee & compulsory employer match rose from 3.0% to 3.5%.
  // Under an IRD temporary rate reduction (3%), employers may match the reduced 3.0% rate.
  const safeEmployeeRate = Math.max(0, kiwisaverRate);
  const kiwisaverEmployee = safeGross * safeEmployeeRate;
  const kiwisaverEmployerRate =
    safeEmployeeRate === 0
      ? 0
      : Math.abs(safeEmployeeRate - NZ_STATUTORY_CONSTANTS_2026_27.tempReductionKiwisaverRate) < 1e-6
        ? NZ_STATUTORY_CONSTANTS_2026_27.tempReductionKiwisaverRate
        : NZ_STATUTORY_CONSTANTS_2026_27.defaultKiwisaverEmployerRate;
  const kiwisaverEmployer = safeGross * kiwisaverEmployerRate;

  const employeeSocial = accLevy + kiwisaverEmployee;
  const employerSocial = kiwisaverEmployer;

  return {
    incomeTax,
    accLevy,
    kiwisaverEmployee,
    kiwisaverEmployer,
    kiwisaverEmployerRate,
    employeeSocial,
    employerSocial,
    audits,
    marginalRate,
  };
}

function parseNonNegativeInput(raw: string): { value: number; isNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false };
  if (/^-/.test(trimmed)) return { value: 0, isNegative: true };
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  const val = parseFloat(cleaned);
  if (isNaN(val) || val < 0) return { value: 0, isNegative: false };
  return { value: val, isNegative: false };
}

export default function NewZealandSalaryCalculator() {
  const formId = useId();
  const taxYear = CURRENT_TAX_YEAR;

  // Fresh initial state (Zero-Prefill) with 1 April 2026 statutory 3.5% KiwiSaver default
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [kiwisaverRate, setKiwisaverRate] = useState<number>(
    NZ_STATUTORY_CONSTANTS_2026_27.defaultKiwisaverEmployeeRate
  );

  const grossParsed = useMemo(() => parseNonNegativeInput(grossSalaryInput), [grossSalaryInput]);
  const preTaxParsed = useMemo(
    () => parseNonNegativeInput(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const parsedGross = grossParsed.value;
  const parsedPreTax = preTaxParsed.value;
  const isNegativeGross = grossParsed.isNegative;
  const isNegativePreTax = preTaxParsed.isNegative;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const frequencyLabel = FREQUENCY_LABELS[frequency] || frequency;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0 || isNegativeGross) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateNewZealandTax(taxableGrossAfterPreTax, kiwisaverRate, taxYear);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerSocial;
    const annualEmployerCost = annualGross + annualEmployerSocial;
    const audits = res.audits;
    const marginalRate = res.marginalRate;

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
      marginalRate,
      audits,
      rawRes: res,
    };
  }, [annualGross, isNegativeGross, periodsPerYear, taxYear, kiwisaverRate, parsedPreTax]);

  const handleReset = () => {
    setGrossSalaryInput('');
    setPreTaxDeductionInput('');
    setFrequency('annual');
    setKiwisaverRate(NZ_STATUTORY_CONSTANTS_2026_27.defaultKiwisaverEmployeeRate);
  };

  const updateMailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'New Zealand Salary Calculator — Tax Year Update Request'
  )}&body=${encodeURIComponent(
    'Hi KivaroTools team,\n\nThe New Zealand tax year has updated. Please review and update the IRD PAYE, ACC Earners’ Levy, and KiwiSaver rates on the New Zealand Salary Calculator.\n'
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
        <div className="flex flex-wrap items-start gap-3">
          <span className="text-4xl select-none leading-none mt-0.5" role="img" aria-label="New Zealand Flag">
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                New Zealand PAYE &amp; Take-Home Salary Calculator
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>2026–27 IRD Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Calculate New Zealand net take-home pay, IRD PAYE brackets, 1.75% ACC Earners&apos; Levy, 3.5% KiwiSaver, reverse net-to-gross salary, and base employer cost in NZD for the 2026–27 tax year.
            </p>
          </div>
        </div>

        {/* Active Tax Year & Rollover Notice */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <Calendar className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <div>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              Active Tax Year: {NZ_STATUTORY_CONSTANTS_2026_27.taxYearLabel} ({NZ_STATUTORY_CONSTANTS_2026_27.taxYearPeriod}).
            </span>{' '}
            New Zealand&apos;s tax year resets every <strong>1 April</strong> (with ACC Earners&apos; Levy scheduled to rise to 1.83% on 1 April 2027 and KiwiSaver to 4% on 1 April 2028). If a new tax year has started and we haven&apos;t updated these rates yet, please{' '}
            <a
              href={updateMailto}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              <Mail className="w-3 h-3 inline" />
              email us at {CONTACT_EMAIL}
            </a>{' '}
            or notify us via our{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              Contact page
            </Link>{' '}
            so we can update it right away.
          </div>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.sourceAuthority}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {NZ_STATUTORY_CONSTANTS_2026_27.taxYearLabel} (Current)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.lastVerifiedDate}</span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Statutory Scope: </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${formId}-salary`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Gross Salary ({METADATA.currency} — {frequencyLabel})
              </label>
              {(grossSalaryInput || preTaxDeductionInput) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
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
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 90,000"
                aria-invalid={isNegativeGross}
                aria-describedby={isNegativeGross ? `${formId}-salary-error` : undefined}
                className={`w-full min-h-[46px] pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${isNegativeGross
                    ? 'border-rose-500 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {isNegativeGross && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Please enter a positive salary amount (0 or higher).</span>
              </p>
            )}
          </div>

          {/* Active Tax Year (Read-Only Current Year Indicator) */}
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-year`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tax Year
            </label>
            <div
              id={`${formId}-year`}
              className="w-full min-h-[46px] py-3 px-3 bg-slate-100/80 dark:bg-slate-900/70 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between"
            >
              <span>2026–2027 (Current)</span>
              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                IRD
              </span>
            </div>
          </div>

          {/* KiwiSaver Rate */}
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-kiwisaver`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
              KiwiSaver Contribution
            </label>
            <select
              id={`${formId}-kiwisaver`}
              value={kiwisaverRate}
              onChange={(e) => setKiwisaverRate(parseFloat(e.target.value))}
              className="w-full min-h-[46px] py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {KIWISAVER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 NZ Pay Frequencies with Fortnightly Localization) */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Periods)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2" role="group" aria-label="Pay Frequency">
            {PAY_FREQUENCIES.map((freq) => (
              <button
                key={freq}
                type="button"
                aria-pressed={frequency === freq}
                onClick={() => {
                  if (freq !== frequency) {
                    if (parsedGross > 0) {
                      const currentAnnual = parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                      const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                      const converted = currentAnnual / nextPeriods;
                      setGrossSalaryInput(String(Math.round(converted * 100) / 100));
                    }
                    setFrequency(freq);
                  }
                }}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-semibold transition-all border ${frequency === freq
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {FREQUENCY_LABELS[freq]}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Pre-Tax Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'NZ$60,000 / yr', amount: '60000', freq: 'annual' },
            { label: 'NZ$90,000 / yr', amount: '90000', freq: 'annual' },
            { label: 'NZ$130,000 / yr', amount: '130000', freq: 'annual' },
            { label: 'NZ$156,641 (ACC Cap)', amount: '156641', freq: 'annual' },
            { label: 'NZ$200,000 / yr', amount: '200000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Income Protection / Deductible Expense Claim"
          preTaxDeductionHint="Optional deductible expenses reducing IRD assessable income (enter a positive annual amount)."
        />
        {isNegativePreTax && (
          <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Pre-tax deduction cannot be negative; treated as $0.00.</span>
          </p>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({frequencyLabel})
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
                <span className="text-[11px] text-blue-100/90 block mt-0.5 tabular-nums">
                  Fortnightly: {formatCurrency(result.annualNet / 26, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[11px] text-blue-100 block">Gross ({frequencyLabel})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">PAYE Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">ACC &amp; KiwiSaver</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodEmployeeSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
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
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective PAYE Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">PAYE income tax as share of gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Deduction Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">PAYE + 1.75% ACC + KiwiSaver</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Marginal PAYE Bracket</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Applied to your next {METADATA.currency} earned</p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (2026–27)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', `Per Period (${frequencyLabel})`, `Annualized (${METADATA.currency})`],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ...(result.annualPreTaxDeductions > 0
                      ? [
                        [
                          'Pre-Tax Deductions',
                          (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                          result.annualPreTaxDeductions.toFixed(2),
                        ],
                      ]
                      : []),
                    ['IRD PAYE Income Tax', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    [
                      "ACC Earners' Levy (1.75%, max $156,641)",
                      (result.rawRes.accLevy / periodsPerYear).toFixed(2),
                      result.rawRes.accLevy.toFixed(2),
                    ],
                    [
                      `KiwiSaver Employee (${(kiwisaverRate * 100).toFixed(1)}%)`,
                      (result.rawRes.kiwisaverEmployee / periodsPerYear).toFixed(2),
                      result.rawRes.kiwisaverEmployee.toFixed(2),
                    ],
                    [
                      'Total Employee Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    [
                      `KiwiSaver Employer Match (${(result.rawRes.kiwisaverEmployerRate * 100).toFixed(1)}%, excl. ESCT)`,
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Base Employer Payroll Cost (excl. ESCT & ACC Work Levy)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective PAYE / Total Deduction Rate (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '%',
                    ],
                    ['Ruleset ID / Tax Year', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `new-zealand-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Gross Contractual Salary</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">Pre-Tax Deductions / Income Protection</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">IRD PAYE Income Tax (Tax Code M)</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.incomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  ACC Earners&apos; Levy (1.75%{result.annualGross - result.annualPreTaxDeductions > NZ_STATUTORY_CONSTANTS_2026_27.accCap ? ' — Capped at $156,641' : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.accLevy, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              {result.rawRes.kiwisaverEmployee > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    KiwiSaver Employee Contribution ({formatPercent(kiwisaverRate * 100)})
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −{formatCurrency(result.rawRes.kiwisaverEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">= Net Annual Take-Home Pay</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Employer Cost Breakdown with ESCT & ACC Work Levy Disclosure */}
              <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>
                      Employer KiwiSaver Match ({formatPercent(result.rawRes.kiwisaverEmployerRate * 100)}
                      {result.rawRes.kiwisaverEmployerRate === 0.03 ? ' temp. reduction' : ''})
                    </span>
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                  <span>Base Employer Payroll Cost (Gross + Employer KiwiSaver)</span>
                  <span className="tabular-nums">
                    {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
                  Note: Base employer cost excludes Employer Superannuation Contribution Tax (ESCT, deducted from the employer&apos;s KiwiSaver contribution before it enters your fund) and industry-rated ACC Work Levies.
                </p>
              </div>
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2026–27 IRD PAYE Marginal Bracket Audit
              </h3>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Income Bracket (NZD)</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">PAYE in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                        <td className="py-2 pr-2 font-semibold">Tier {a.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.min, METADATA.currency, METADATA.symbol, 0)}
                          {' – '}
                          {a.max !== null ? formatCurrency(a.max, METADATA.currency, METADATA.symbol, 0) : 'Above'}
                        </td>
                        <td className="py-2 px-2 tabular-nums font-semibold">{formatPercent(a.rate)}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.taxableAmountInBracket, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                          {formatCurrency(a.taxForBracket, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Visual Allocation Bar, Pay-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateNewZealandTax(Math.max(0, candGross - effPre), kiwisaverRate, taxYear);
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
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                Statutory Scope Limitations &amp; Exclusions (Tax Code M Baseline):
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Calculation Notice */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Browser Calculation:</strong> Your salary inputs are calculated locally in your browser without submitting your pay figures to a calculation server.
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
              Enter Gross Salary to Compute 2026–27 Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Type a positive salary above or pick a preset to view 2026–27 IRD PAYE tax, 1.75% ACC Earners&apos; Levy, 3.5% KiwiSaver, fortnightly net pay, reverse net-to-gross solving, and employer cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Calculations run locally in your browser</span>
          </div>
        </div>
      )}
    </div>
  );
}