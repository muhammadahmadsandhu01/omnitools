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
  CalendarClock,
  Mail,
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
   UNITED ARAB EMIRATES STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: Ministry of Human Resources & Emiratisation (MOHRE) & GPSSA
   Ruleset: AE-MOHRE-2026.1
   ========================================================================= */

export type UaeResidency = 'expatriate' | 'national';
export type GpssaRegime = 'law_1999' | 'law_2023';

export const METADATA = {
  code: 'AE',
  iso3: 'ARE',
  name: 'United Arab Emirates',
  flag: '🇦🇪',
  currency: 'AED',
  symbol: 'AED',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: '2026 Verified (0% PIT · GPSSA · MOHRE)',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'AE-MOHRE-2026.1',
  ruleVersion: 'Federal Decree-Law No. 33/2021 (MOHRE), Law No. 7/1999 & Decree-Law No. 57/2023 (GPSSA)',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Ministry of Human Resources & Emiratisation (MOHRE) & GPSSA',
  sources: [
    {
      authority: 'UAE Government Portal (u.ae) & Federal Tax Authority (FTA)',
      title: 'UAE Federal Taxation — 0% Personal Income Tax on Employment Wages',
      url: 'https://u.ae/en/information-and-services/finance-and-investment/taxation',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2022-12-09',
      effectiveDate: '2023-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'General Pension and Social Security Authority (GPSSA)',
      title: 'Federal Law No. 7 of 1999 (Pre-31 Oct 2023) & Federal Decree-Law No. 57 of 2023 (Post-31 Oct 2023)',
      url: 'https://uaelegislation.gov.ae/en/legislations/2254/download',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2023-10-02',
      effectiveDate: '2023-10-31',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Ministry of Human Resources & Emiratisation (MOHRE)',
      title: 'Federal Decree-Law No. 33 of 2021 — Article 51 End-of-Service Gratuity (21/365 Basic Salary)',
      url: 'https://mohre.gov.ae/assets/download/8cd7cf08/Federal%20Decree-Law%20No.%2033%20of%202021%20Regarding%20the%20Regulation%20of%20Employment%20Relationship%20and%20its%20amendments.pdf.aspx',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2021-09-20',
      effectiveDate: '2022-02-02',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '0% personal income tax on employment income. Models Expatriate MOHRE Article 51 End-of-Service Gratuity accrual (21/365 of Basic Salary, default 60% of package, employer-funded) and UAE National federal GPSSA pension under both Pre-31 Oct 2023 Law No. 7/1999 (5% employee / 12.5% employer, AED 50,000/mo cap) and Post-31 Oct 2023 Decree-Law No. 57/2023 (11% employee / 15% employer with 2.5% government subsidy below AED 20,000/mo, AED 70,000/mo cap).',
  knownExclusions: [
    'ILOE mandatory unemployment insurance (AED 5/month for basic salary <= AED 16,000 or AED 10/month above AED 16,000, plus 5% VAT; AED 400 non-enrollment fine) — paid directly by employees.',
    'Abu Dhabi Pension Fund (ADPF, AED 100,000/mo new-entrant cap) and Sharjah Social Security Fund (SSF), which operate separately from federal GPSSA.',
    'Non-UAE GCC nationals working in the UAE, who contribute at home-country pension rates under the GCC Insurance Protection Extension Program.',
    'Dubai 5% municipal housing fee (billed via DEWA utility statements, not payroll withholding), 5% VAT, and 9% Corporate Tax on business profits above AED 375,000.',
    'Employer onboarding overheads (employment visa, Emirates ID, medical insurance, flights) and multi-year gratuity payout totalizers (years 6+ at 30 days/year).',
  ],
  disclaimerNote:
    '0% Personal Income Tax. Models Expat MOHRE Basic-Salary Gratuity accrual (employer side) and UAE National GPSSA pension (Law 7/1999 & Decree-Law 57/2023).',
  popular: true,
};

export interface UaeTaxCalculationResult {
  incomeTax: number;
  employeeSocial: number;
  employerSocial: number;
  employeeSocialRate: number;
  employerSocialRate: number;
  pensionableBase: number;
  annualCap: number | null;
  isCapped: boolean;
  govtSubsidyApplied: boolean;
  basicSalaryAnnual: number;
  allowancesAnnual: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Pure 2026 UAE Statutory Payroll Engine (AE-MOHRE-2026.1)
 * IMPORTANT: Statutory GPSSA and MOHRE gratuity are calculated strictly on
 * contractual gross / basic salary — NEVER reduced by voluntary DEWS savings.
 */
export function calculateUaeTax(
  annualGross: number,
  residency: UaeResidency = 'expatriate',
  _taxYear = '2026',
  gpssaRegime: GpssaRegime = 'law_1999',
  basicSalaryPct = 60
): UaeTaxCalculationResult {
  void _taxYear;
  const safeGross = Math.max(0, annualGross);
  const clampedBasicPct = Math.min(100, Math.max(40, basicSalaryPct));
  const basicSalaryAnnual = safeGross * (clampedBasicPct / 100);
  const allowancesAnnual = Math.max(0, safeGross - basicSalaryAnnual);

  let employeeSocial = 0;
  let employerSocial = 0;
  let employeeSocialRate = 0;
  let employerSocialRate = 0;
  let pensionableBase = 0;
  let annualCap: number | null = null;
  let isCapped = false;
  let govtSubsidyApplied = false;

  if (residency === 'national') {
    if (gpssaRegime === 'law_2023') {
      // Federal Decree-Law No. 57 of 2023 (Post-31 Oct 2023 new entrants, private sector)
      // Cap: AED 70,000/month = AED 840,000/year
      // Employee: 11%; Employer: 15% (12.5% net if monthly salary < AED 20,000 due to 2.5% govt subsidy)
      annualCap = 840000;
      pensionableBase = Math.min(safeGross, annualCap);
      isCapped = safeGross > annualCap;
      employeeSocialRate = 11;
      govtSubsidyApplied = safeGross > 0 && safeGross < 240000;
      employerSocialRate = govtSubsidyApplied ? 12.5 : 15;
      employeeSocial = pensionableBase * (employeeSocialRate / 100);
      employerSocial = pensionableBase * (employerSocialRate / 100);
    } else {
      // Federal Law No. 7 of 1999 (Pre-31 Oct 2023 registrants, private sector)
      // Cap: AED 50,000/month = AED 600,000/year
      // Employee: 5%; Employer: 12.5% (+2.5% government)
      annualCap = 600000;
      pensionableBase = Math.min(safeGross, annualCap);
      isCapped = safeGross > annualCap;
      employeeSocialRate = 5;
      employerSocialRate = 12.5;
      govtSubsidyApplied = safeGross > 0;
      employeeSocial = pensionableBase * 0.05;
      employerSocial = pensionableBase * 0.125;
    }
  } else {
    // Expatriate (Non-GCC): 0% PIT, 0% employee social security
    // Employer MOHRE Art. 51 (Decree-Law 33/2021) Year 1-5 Gratuity Accrual: 21/365 of Basic Salary
    employeeSocial = 0;
    employerSocial = basicSalaryAnnual * (21 / 365);
    employeeSocialRate = 0;
    employerSocialRate = safeGross > 0 ? (employerSocial / safeGross) * 100 : 0;
    pensionableBase = basicSalaryAnnual;
  }

  return {
    incomeTax: 0,
    employeeSocial,
    employerSocial,
    employeeSocialRate,
    employerSocialRate,
    pensionableBase,
    annualCap,
    isCapped,
    govtSubsidyApplied,
    basicSalaryAnnual,
    allowancesAnnual,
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

function parseNonNegativeAmount(raw: string): { value: number; isNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false };
  if (trimmed.includes('-')) {
    return { value: 0, isNegative: true };
  }
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  const val = parseFloat(normalized);
  if (isNaN(val) || val < 0) return { value: 0, isNegative: val < 0 };
  return { value: val, isNegative: false };
}

export default function UnitedArabEmiratesSalaryCalculator() {
  const formId = useId();

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [taxYear] = useState<string>(METADATA.defaultTaxYear);
  const [residency, setResidency] = useState<UaeResidency>('expatriate');
  const [gpssaRegime, setGpssaRegime] = useState<GpssaRegime>('law_1999');
  const [basicSalaryPct, setBasicSalaryPct] = useState<number>(60);

  const grossParse = useMemo(() => parseNonNegativeAmount(grossSalaryInput), [grossSalaryInput]);
  const preTaxParse = useMemo(() => parseNonNegativeAmount(preTaxDeductionInput), [preTaxDeductionInput]);

  const parsedGross = grossParse.value;
  const parsedPreTax = preTaxParse.value;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0 || grossParse.isNegative) return null;

    // Voluntary savings / DEWS is deducted from net payout ONLY — never reduces statutory GPSSA!
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const res = calculateUaeTax(annualGross, residency, taxYear, gpssaRegime, basicSalaryPct);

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
  }, [annualGross, grossParse.isNegative, periodsPerYear, taxYear, residency, gpssaRegime, basicSalaryPct, parsedPreTax]);

  const updateMailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'UAE Salary Calculator — Payroll / GPSSA Year Update Request'
  )}`;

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
          <span className="text-4xl select-none" role="img" aria-label="United Arab Emirates Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                UAE &amp; Dubai Salary Calculator 2026 (AED)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>2026 Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate Dubai &amp; UAE net take-home pay, GPSSA pension (Law 7/1999 &amp; Decree-Law 57/2023), MOHRE basic-salary gratuity accrual, and total employer cost in AED.
            </p>
          </div>
        </div>

        {/* Mandatory 2026 Calendar-Year & Update-Flag Notice */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Payroll Year: {taxYear} (1 January – 31 December).</strong>{' '}
            UAE payroll follows the 1 January – 31 December calendar year (0% personal income tax; MOHRE, GPSSA, and ILOE rules update by federal decree). If the year changes or a new UAE payroll or GPSSA rule takes effect before we update,{' '}
            <a
              href={updateMailtoHref}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <Mail className="w-3 h-3" />
              email us
            </a>{' '}
            or{' '}
            <Link href="/contact" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              contact us
            </Link>{' '}
            to flag an update right away.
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
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.defaultTaxYear} (Active)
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
            2026 Statutory Scope:{' '}
          </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <label htmlFor={`${formId}-salary`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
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
                placeholder="e.g. 20,000"
                aria-invalid={grossParse.isNegative}
                aria-describedby={grossParse.isNegative ? `${formId}-salary-error` : undefined}
                className={`w-full pl-14 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossParse.isNegative
                  ? 'border-rose-500 focus:ring-rose-500'
                  : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossParse.isNegative && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Gross salary cannot be negative. Enter a positive AED amount.</span>
              </p>
            )}
          </div>

          {/* Residency / Nationality */}
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-residency`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Employee Status
            </label>
            <select
              id={`${formId}-residency`}
              value={residency}
              onChange={(e) => setResidency(e.target.value as UaeResidency)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="expatriate">Expatriate (0% Tax · 0% GPSSA)</option>
              <option value="national">UAE National (GPSSA Pension)</option>
            </select>
          </div>

          {/* Conditional Control: GPSSA Law Regime OR Basic Salary % */}
          {residency === 'national' ? (
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-gpssa-regime`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
                GPSSA Pension Tier
              </label>
              <select
                id={`${formId}-gpssa-regime`}
                value={gpssaRegime}
                onChange={(e) => setGpssaRegime(e.target.value as GpssaRegime)}
                className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              >
                <option value="law_1999">Pre-31 Oct 2023 (5% / AED 50k cap)</option>
                <option value="law_2023">Post-31 Oct 2023 (11% / AED 70k cap)</option>
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor={`${formId}-basic-pct`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Basic Salary Split
                </label>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {basicSalaryPct}% Basic / {100 - basicSalaryPct}% Allow.
                </span>
              </div>
              <div className="py-2.5 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl flex items-center gap-2">
                <input
                  id={`${formId}-basic-pct`}
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={basicSalaryPct}
                  onChange={(e) => setBasicSalaryPct(Number(e.target.value))}
                  aria-label="Basic Salary percentage of total gross package"
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Contextual Statutory Note */}
        {residency === 'national' ? (
          <div className="p-3 bg-amber-50/80 dark:bg-amber-950/30 rounded-xl border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {gpssaRegime === 'law_2023' ? (
                <p className="m-0">
                  <strong>Federal Decree-Law No. 57 of 2023 (New Entrants from 31 Oct 2023):</strong> 11% employee / 15% private employer (government covers 2.5% of the employer share below AED 20,000/month, reducing employer cost to 12.5%), capped at AED 70,000/month (AED 840,000/year). Non-UAE GCC nationals follow home-country rates under the GCC Extension Program; Abu Dhabi (ADPF) and Sharjah (SSF) operate separate funds.
                </p>
              ) : (
                <p className="m-0">
                  <strong>Federal Law No. 7 of 1999 (Insured Pre-31 Oct 2023):</strong> 5% employee / 12.5% private employer (+2.5% government), capped at AED 50,000/month (AED 600,000/year). Switch to <em>Post-31 Oct 2023</em> above for Decree-Law No. 57/2023 (11% / 15%, AED 70k cap). Non-UAE GCC nationals follow home-country rates under the GCC Extension Program.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <p className="m-0">
              <strong className="text-slate-800 dark:text-slate-200">Expatriate 0% Tax &amp; MOHRE Gratuity:</strong> Expat salaries carry 0% income tax and 0% GPSSA. Employer End-of-Service Gratuity under Article 51 (Decree-Law No. 33/2021) accrues at 21/365 (~5.75%) of <strong>Basic Salary only</strong> ({basicSalaryPct}% of gross) for years 1–5 and never reduces your take-home pay. Mandatory ILOE insurance (AED 5–10/mo + 5% VAT) is paid separately.
            </p>
          </div>
        )}

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Input Pay Frequency (6 Cycles)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map((freq) => (
              <button
                key={freq}
                type="button"
                aria-pressed={frequency === freq}
                onClick={() => {
                  if (freq !== frequency) {
                    if (parsedGross > 0 && !grossParse.isNegative) {
                      const currentAnnual = parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                      const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                      const converted = currentAnnual / nextPeriods;
                      setGrossSalaryInput(String(Math.round(converted * 100) / 100));
                    }
                    setFrequency(freq);
                  }
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {freq.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Voluntary Savings / DEWS Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: 'AED 10,000 / mo', amount: '10000', freq: 'monthly' },
            { label: 'AED 20,000 / mo', amount: '20000', freq: 'monthly' },
            { label: 'AED 35,000 / mo', amount: '35000', freq: 'monthly' },
            { label: 'AED 60,000 / mo', amount: '60000', freq: 'monthly' },
            { label: 'AED 300,000 / yr', amount: '300000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Voluntary Savings / DIFC DEWS Employee Contribution"
          preTaxDeductionHint="Optional employee savings or DIFC DEWS contribution deducted from net payout. Does not reduce statutory GPSSA."
        />
        {preTaxParse.isNegative && (
          <p role="alert" className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Voluntary savings / DEWS contribution cannot be negative.</span>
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
                  Estimated Take-Home Pay ({frequency})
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
                <span className="text-[11px] text-blue-100 block">Personal Income Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">
                  {residency === 'national' ? `GPSSA (${result.rawRes.employeeSocialRate}%)` : 'Social Deductions'}
                </span>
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

          {/* Metric Cards (Zero Phantom Tax-Slab Copy) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">UAE Personal Income Tax</span>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">0% federal PIT on employment wages</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Employee Deductions</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {residency === 'national'
                  ? `GPSSA (${result.rawRes.employeeSocialRate}%)${result.annualPreTaxDeductions > 0 ? ' + Voluntary DEWS' : ''}`
                  : result.annualPreTaxDeductions > 0
                    ? 'Voluntary DEWS / savings only'
                    : 'Zero mandatory payroll deductions'}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {residency === 'national' ? 'Employer GPSSA Add-On' : 'Employer Gratuity Provision'}
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
              </div>
              <p className="text-[11px] text-slate-400">
                {residency === 'national'
                  ? `${result.rawRes.employerSocialRate}% employer GPSSA${result.rawRes.isCapped ? ' (capped)' : ''}`
                  : `21/365 of ${basicSalaryPct}% Basic Salary (employer-funded)`}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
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
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['Personal Income Tax (0%)', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    [
                      residency === 'national'
                        ? `Employee GPSSA (${result.rawRes.employeeSocialRate}%)`
                        : 'Employee Social Contributions',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
                    ],
                    [
                      'Voluntary Savings / DEWS',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                      result.annualPreTaxDeductions.toFixed(2),
                    ],
                    [
                      'Total Employee Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    [
                      residency === 'national'
                        ? `Employer GPSSA (${result.rawRes.employerSocialRate}%)`
                        : `Employer MOHRE Gratuity (${basicSalaryPct}% Basic)`,
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    ['Total Employer Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `united-arab-emirates-payslip-${taxYear}.csv`;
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
                <span className="font-semibold text-slate-800 dark:text-slate-200">Gross Contractual Salary</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {residency === 'expatriate' && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 text-slate-500 dark:text-slate-400">
                  <span>
                    Package Split ({basicSalaryPct}% Basic / {100 - basicSalaryPct}% Allowances)
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(result.rawRes.basicSalaryAnnual, METADATA.currency, METADATA.symbol, 0)} Basic ·{' '}
                    {formatCurrency(result.rawRes.allowancesAnnual, METADATA.currency, METADATA.symbol, 0)} Allow.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">Personal Income Tax</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  AED 0.00 (0% Rate)
                </span>
              </div>

              {result.rawRes.employeeSocial > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    GPSSA Employee Pension ({result.rawRes.employeeSocialRate}%
                    {result.rawRes.isCapped && result.rawRes.annualCap
                      ? `, capped at AED ${(result.rawRes.annualCap / 12).toLocaleString()}/mo`
                      : ''}
                    )
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −{formatCurrency(result.rawRes.employeeSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">Voluntary Savings / DIFC DEWS (Net Deduction)</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">= Net Annual Take-Home Pay</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {residency === 'national'
                        ? `Employer GPSSA Contribution (${result.rawRes.employerSocialRate}%${gpssaRegime === 'law_2023' && result.rawRes.govtSubsidyApplied
                          ? ' — after 2.5% govt subsidy < AED 20k/mo'
                          : ''
                        })`
                        : `Employer MOHRE Gratuity Provision (21/365 of ${basicSalaryPct}% Basic)`}
                    </span>
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                  <span>Total Employer Payroll Cost (CTC)</span>
                  <span className="tabular-nums">
                    {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2026 UAE Statutory Rule Summary (Replaces Phantom Progressive Tax-Bracket Table) */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              2026 UAE Statutory Rule Audit ({METADATA.rulesetId})
            </h3>
            <div className="overflow-x-auto overscroll-x-contain">
              <table className="min-w-[540px] w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                    <th className="py-2 pr-2">Statutory Component</th>
                    <th className="py-2 px-2">Active 2026 Rule</th>
                    <th className="py-2 px-2">Applied Base</th>
                    <th className="py-2 pl-2 text-right">Annual Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                  <tr>
                    <td className="py-2 pr-2 font-semibold">Personal Income Tax (PIT)</td>
                    <td className="py-2 px-2">0% Federal Rate</td>
                    <td className="py-2 px-2 tabular-nums">
                      {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, 2)}
                    </td>
                    <td className="py-2 pl-2 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      AED 0.00
                    </td>
                  </tr>
                  {residency === 'national' ? (
                    <>
                      <tr>
                        <td className="py-2 pr-2 font-semibold">
                          GPSSA Employee ({gpssaRegime === 'law_2023' ? 'Decree-Law 57/2023' : 'Law 7/1999'})
                        </td>
                        <td className="py-2 px-2">
                          {result.rawRes.employeeSocialRate}% (Cap AED{' '}
                          {((result.rawRes.annualCap || 600000) / 12).toLocaleString()}/mo)
                        </td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(result.rawRes.pensionableBase, METADATA.currency, METADATA.symbol, 2)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                          −{formatCurrency(result.annualEmployeeSocial, METADATA.currency, METADATA.symbol, 2)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 font-semibold">GPSSA Private Employer</td>
                        <td className="py-2 px-2">
                          {result.rawRes.employerSocialRate}%
                          {result.rawRes.govtSubsidyApplied ? ' (+2.5% govt support)' : ''}
                        </td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(result.rawRes.pensionableBase, METADATA.currency, METADATA.symbol, 2)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-semibold">
                          +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, 2)}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td className="py-2 pr-2 font-semibold">MOHRE Art. 51 Gratuity (Yrs 1–5)</td>
                      <td className="py-2 px-2">21/365 (~5.7534%) of Basic Salary</td>
                      <td className="py-2 px-2 tabular-nums">
                        {formatCurrency(result.rawRes.basicSalaryAnnual, METADATA.currency, METADATA.symbol, 2)} ({basicSalaryPct}%)
                      </td>
                      <td className="py-2 pl-2 text-right tabular-nums font-semibold">
                        +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, 2)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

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
              const effPre = Math.min(candGross, parsedPreTax);
              // Voluntary DEWS never reduces statutory GPSSA
              const r = calculateUaeTax(candGross, residency, taxYear, gpssaRegime, basicSalaryPct);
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

          {/* Statutory Metadata & Exclusions Box */}
          <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 font-medium">
              <div>
                <span className="text-slate-400 block text-[11px]">Authority</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.sourceAuthority}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Ruleset</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Payroll Year</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{taxYear} (Jan 1 – Dec 31)</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Last Verified</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.lastVerifiedDate}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70 space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Statutory Scope Limitations &amp; Non-Payroll Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Client-Side Execution Note */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>In-Browser Calculation:</strong> All UAE payroll arithmetic and CSV exports run locally in your browser with no account or signup required.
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
              Enter Your UAE Gross Salary in AED
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Type a monthly or annual salary above (or pick a quick preset) to view 2026 take-home pay, GPSSA pension deductions, MOHRE basic-salary gratuity accrual, 9 pay periods, and CSV export.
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