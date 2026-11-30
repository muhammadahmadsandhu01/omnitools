'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  CalendarClock,
  AlertCircle,
  PiggyBank,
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
import { CONTACT_EMAIL } from '@/config/site';

/* =========================================================================
   AUSTRALIA STATUTORY SALARY CALCULATOR ENGINE
   Authority: Australian Taxation Office (ATO)
   Tax Year: FY 2026–2027 (1 July 2026 – 30 June 2027)
   Ruleset: AU-ATO-2026.2
   ========================================================================= */

export type AustraliaSuperMode = 'plus_super' | 'incl_super';

export const AU_2026_27_CONSTANTS = {
  taxYear: '2026-2027',
  // Resident income tax brackets (Treasury Laws Amendment (More Cost of Living Relief) Act 2025)
  // Second bracket cut from 16% -> 15% effective 1 July 2026 (-$268/yr at >=$45,000; 14% legislated for 1 July 2027)
  taxFreeThreshold: 18200,
  bracket2Max: 45000,
  bracket2Rate: 0.15,
  bracket3Max: 135000,
  bracket3Rate: 0.30,
  bracket3Base: 4020, // 0.15 * (45,000 - 18,200)
  bracket4Max: 190000,
  bracket4Rate: 0.37,
  bracket4Base: 31020, // 4,020 + 0.30 * (135,000 - 45,000)
  bracket5Rate: 0.45,
  bracket5Base: 51370, // 31,020 + 0.37 * (190,000 - 135,000)
  // Low Income Tax Offset (LITO) — non-refundable
  litoMax: 700,
  litoPhase1Start: 37500,
  litoPhase1Rate: 0.05,
  litoAt45k: 325,
  litoPhase2Start: 45000,
  litoPhase2Rate: 0.015,
  litoCutoff: 66667,
  // Medicare Levy (2.0% + single low-income reduction / shade-in per ATO FY 2026-27)
  medicareRate: 0.02,
  medicareLowIncomeExempt: 28011,
  medicareLowIncomeShadeInUpper: 35013,
  medicareShadeInRate: 0.10,
  // Superannuation Guarantee (SG) & Payday Super (effective 1 July 2026)
  sgRate: 0.12,
  concessionalCapAnnual: 32500, // Increased from $30,000 -> $32,500 on 1 July 2026
  mcbAnnual: 270830, // Annual Maximum Contribution Base: floor_to_10($32,500 * 100 / 12)
  maxMandatorySgAnnual: 32499.6, // $270,830 * 12%
  superContributionsTaxRate: 0.15, // Standard concessional super tax inside fund (excl. Div 293)
} as const;

const FREQUENCY_DISPLAY_LABELS: Record<PayFrequency, string> = {
  annual: 'Annual',
  monthly: 'Monthly',
  semimonthly: 'Semi-Monthly',
  biweekly: 'Fortnightly',
  weekly: 'Weekly',
  daily: 'Daily',
  hourly: 'Hourly',
};

export const METADATA = {
  code: 'AU',
  iso3: 'AUS',
  name: 'Australia',
  flag: '🇦🇺',
  currency: 'AUD',
  symbol: '$',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026-2027',
  supportedTaxYears: ['2026-2027'] as const,
  hasRegions: false,
  rulesetId: 'AU-ATO-2026.2',
  ruleVersion:
    'ATO Individual Tax Rates FY 2026–27 (15% second bracket) + LITO + Medicare Levy (2% w/ shade-in) + Payday Super 12% SG ($270,830 MCB)',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Australian Taxation Office (ATO)',
  sources: [
    {
      authority: 'Australian Taxation Office (ATO)',
      title: 'Tax rates – Australian resident (FY 2026–27: 15% second bracket effective 1 July 2026)',
      url: 'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-08-13',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Australian Taxation Office (ATO)',
      title: 'Low income tax offset (LITO) — max $700 up to $37,500, phasing out to $66,667',
      url: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/low-income-tax-offset',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-06-08',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Australian Taxation Office (ATO)',
      title: 'Payday Super Maximum Contribution Base ($270,830) & Concessional Cap ($32,500)',
      url: 'https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/what-payments-are-qualifying-earnings/maximum-contributions-base',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-07-01',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    'FY 2026–27 (1 Jul 2026 – 30 Jun 2027): 0% ($0–$18,200), 15% ($18,201–$45,000), 30% ($45,001–$135,000), 37% ($135,001–$190,000), 45% (>$190,000). Non-refundable LITO up to $700 ($37,500–$66,667 phase-out). 2.0% Medicare Levy with single low-income exemption/shade-in ($28,011–$35,013). 12.0% Employer Superannuation Guarantee anchored to pre-sacrifice Qualifying Earnings (OTE) and capped at the FY 2026–27 Payday Super annual MCB of $270,830 (max $32,499.60 SG; $32,500 concessional cap).',
  knownExclusions: [
    'HECS / HELP / VET student loan compulsory repayments (marginal rates apply above $69,528 in FY 2026–27)',
    'Medicare Levy Surcharge (MLS 1.0%–1.5% for singles >$105,000 or families >$210,000 without private hospital cover)',
    'Division 293 additional 15% tax on concessional super contributions for combined income + super above $250,000',
    'Working Holiday Maker (417/462), foreign resident tax rates, second-job no-threshold withholding, and LISTO',
    'State payroll tax (4.0%–6.85% above state thresholds), workers’ compensation insurance, and leave loading',
  ],
  disclaimerNote:
    'Models FY 2026–27 ATO resident income tax (15% second bracket), LITO, 2.0% Medicare Levy (with single low-income shade-in), and 12.0% Employer Superannuation Guarantee under 1 July 2026 Payday Super OTE & $270,830 MCB rules.',
  popular: true,
};

export interface AustraliaTaxOptions {
  /** Pre-sacrifice Qualifying Earnings (OTE) used for 12% Employer SG. Defaults to grossTaxableAnnual. */
  qualifyingEarningsAnnual?: number;
  /** Pre-tax concessional salary sacrifice amount (used to compute concessional cap headroom & net savings). */
  salarySacrificeAnnual?: number;
}

export interface AustraliaTaxResult {
  incomeTax: number;
  incomeTaxBeforeLito: number;
  lito: number;
  litoApplied: number;
  medicareLevy: number;
  employerSuperannuation: number;
  superCappedByMcb: boolean;
  totalConcessionalSuper: number;
  concessionalCapRemaining: number;
  exceedsConcessionalCap: boolean;
  estimatedSuperTaxOnSacrifice: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Convert a Total Package (Including 12% Super) into contractual Base Salary (OTE) and Employer SG,
 * respecting the FY 2026–27 Payday Super annual MCB ($270,830 -> $32,499.60 max mandatory SG).
 */
export function splitAustraliaPackage(
  enteredAnnual: number,
  superMode: AustraliaSuperMode
): { baseGrossAnnual: number; packageTotalAnnual: number } {
  if (enteredAnnual <= 0) {
    return { baseGrossAnnual: 0, packageTotalAnnual: 0 };
  }
  if (superMode === 'plus_super') {
    const sg = Math.min(enteredAnnual, AU_2026_27_CONSTANTS.mcbAnnual) * AU_2026_27_CONSTANTS.sgRate;
    return {
      baseGrossAnnual: enteredAnnual,
      packageTotalAnnual: enteredAnnual + sg,
    };
  }
  // Including 12% super (Total Package)
  const mcbPackageThreshold =
    AU_2026_27_CONSTANTS.mcbAnnual + AU_2026_27_CONSTANTS.maxMandatorySgAnnual; // $303,329.60
  if (enteredAnnual <= mcbPackageThreshold) {
    const baseGrossAnnual = enteredAnnual / (1 + AU_2026_27_CONSTANTS.sgRate);
    return {
      baseGrossAnnual,
      packageTotalAnnual: enteredAnnual,
    };
  }
  const baseGrossAnnual = enteredAnnual - AU_2026_27_CONSTANTS.maxMandatorySgAnnual;
  return {
    baseGrossAnnual,
    packageTotalAnnual: enteredAnnual,
  };
}

/**
 * Australia Individual Income Tax + LITO + Medicare Levy + Payday Super SG (FY 2026–2027)
 * Sources:
 *  - ATO Individual Income Tax Rates FY 2026–27 (15% second bracket effective 1 July 2026)
 *  - ATO Low Income Tax Offset (LITO)
 *  - ATO Medicare Levy (2.0% with single low-income exemption/shade-in $28,011–$35,013)
 *  - ATO Payday Super (12.0% SG on pre-sacrifice OTE, capped at $270,830 annual MCB)
 */
export function calculateAustraliaTax(
  grossTaxableAnnual: number,
  _taxYear = '2026-2027',
  options?: AustraliaTaxOptions
): AustraliaTaxResult {
  const taxable = Math.max(0, grossTaxableAnnual);
  const c = AU_2026_27_CONSTANTS;

  const auBrackets: TaxBracket[] = [
    { min: 0, max: c.taxFreeThreshold, rate: 0.0, baseTax: 0 },
    { min: c.taxFreeThreshold, max: c.bracket2Max, rate: c.bracket2Rate, baseTax: 0 },
    { min: c.bracket2Max, max: c.bracket3Max, rate: c.bracket3Rate, baseTax: c.bracket3Base },
    { min: c.bracket3Max, max: c.bracket4Max, rate: c.bracket4Rate, baseTax: c.bracket4Base },
    { min: c.bracket4Max, max: null, rate: c.bracket5Rate, baseTax: c.bracket5Base },
  ];

  const {
    totalTax: incomeTaxBeforeLito,
    audits,
    marginalRate: incomeMarginalRate,
  } = calculateProgressiveTax(taxable, auBrackets);

  // Low Income Tax Offset (LITO) — non-refundable
  let lito = 0;
  if (taxable > 0 && taxable <= c.litoPhase1Start) {
    lito = c.litoMax;
  } else if (taxable <= c.litoPhase2Start) {
    lito = Math.max(0, c.litoMax - c.litoPhase1Rate * (taxable - c.litoPhase1Start));
  } else if (taxable < c.litoCutoff) {
    lito = Math.max(0, c.litoAt45k - c.litoPhase2Rate * (taxable - c.litoPhase2Start));
  }
  const litoApplied = Math.min(incomeTaxBeforeLito, lito);
  const incomeTax = Math.max(0, incomeTaxBeforeLito - litoApplied);

  // Medicare Levy: 2.0% standard with single low-income exemption (<= $28,011) and 10% shade-in ($28,012–$35,013)
  let medicareLevy = 0;
  let medicareMarginalAdd = 0;
  if (taxable > c.medicareLowIncomeShadeInUpper) {
    medicareLevy = taxable * c.medicareRate;
    medicareMarginalAdd = 2.0;
  } else if (taxable > c.medicareLowIncomeExempt) {
    const shadeInLevy = c.medicareShadeInRate * (taxable - c.medicareLowIncomeExempt);
    const standardLevy = taxable * c.medicareRate;
    medicareLevy = Math.min(standardLevy, shadeInLevy);
    medicareMarginalAdd = shadeInLevy < standardLevy ? 10.0 : 2.0;
  }

  // Employer Superannuation Guarantee (Payday Super, 1 July 2026):
  // 12.0% of pre-sacrifice Qualifying Earnings (OTE), capped at FY 2026–27 annual MCB of $270,830 ($32,499.60 max SG)
  const qualifyingEarnings = Math.max(0, options?.qualifyingEarningsAnnual ?? taxable);
  const superCappedByMcb = qualifyingEarnings > c.mcbAnnual;
  const cappedQualifyingEarnings = Math.min(qualifyingEarnings, c.mcbAnnual);
  const employerSuperannuation = Math.round(cappedQualifyingEarnings * c.sgRate * 100) / 100;

  const salarySacrifice = Math.max(0, options?.salarySacrificeAnnual ?? 0);
  const totalConcessionalSuper = employerSuperannuation + salarySacrifice;
  const concessionalCapRemaining = c.concessionalCapAnnual - totalConcessionalSuper;
  const exceedsConcessionalCap = totalConcessionalSuper > c.concessionalCapAnnual;
  const estimatedSuperTaxOnSacrifice = salarySacrifice * c.superContributionsTaxRate;

  return {
    incomeTax,
    incomeTaxBeforeLito,
    lito,
    litoApplied,
    medicareLevy,
    employerSuperannuation,
    superCappedByMcb,
    totalConcessionalSuper,
    concessionalCapRemaining,
    exceedsConcessionalCap,
    estimatedSuperTaxOnSacrifice,
    audits,
    marginalRate: incomeMarginalRate + medicareMarginalAdd,
  };
}

function parseNumericInput(raw: string): { value: number; isNegative: boolean; isInvalid: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false, isInvalid: false };
  if (trimmed.startsWith('-')) {
    return { value: 0, isNegative: true, isInvalid: true };
  }
  const cleaned = trimmed.replace(/[$,\s]/g, '');
  if (!/^\d*\.?\d*$/.test(cleaned)) {
    return { value: 0, isNegative: false, isInvalid: true };
  }
  const val = parseFloat(cleaned);
  if (isNaN(val)) {
    return { value: 0, isNegative: false, isInvalid: true };
  }
  return { value: val, isNegative: false, isInvalid: false };
}

export default function AustraliaSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [superMode, setSuperMode] = useState<AustraliaSuperMode>('plus_super');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');

  const grossParse = useMemo(() => parseNumericInput(grossSalaryInput), [grossSalaryInput]);
  const preTaxParse = useMemo(() => parseNumericInput(preTaxDeductionInput), [preTaxDeductionInput]);

  const grossError = grossParse.isNegative
    ? 'Please enter a positive salary amount (negative values are not valid).'
    : grossParse.isInvalid
      ? 'Enter numbers only (for example, 100000 or 100,000).'
      : null;

  const preTaxError = preTaxParse.isNegative
    ? 'Salary sacrifice / pre-tax deductions cannot be negative.'
    : preTaxParse.isInvalid
      ? 'Enter a valid numeric pre-tax deduction amount.'
      : null;

  const parsedGross = grossError ? 0 : grossParse.value;
  const parsedPreTax = preTaxError ? 0 : preTaxParse.value;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const enteredAnnual = parsedGross * periodsPerYear;
  const freqLabel = FREQUENCY_DISPLAY_LABELS[frequency] || frequency;

  const result = useMemo(() => {
    if (enteredAnnual <= 0) return null;

    const { baseGrossAnnual } = splitAustraliaPackage(enteredAnnual, superMode);
    const annualGross = baseGrossAnnual;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateAustraliaTax(taxableGrossAfterPreTax, taxYear, {
      qualifyingEarningsAnnual: annualGross,
      salarySacrificeAnnual: effectivePreTax,
    });

    // Baseline comparison without salary sacrifice (to show exact net tax savings)
    const baselineRes =
      effectivePreTax > 0
        ? calculateAustraliaTax(annualGross, taxYear, {
          qualifyingEarningsAnnual: annualGross,
          salarySacrificeAnnual: 0,
        })
        : null;

    const paygAndMedicareSaved = baselineRes
      ? baselineRes.incomeTax + baselineRes.medicareLevy - (res.incomeTax + res.medicareLevy)
      : 0;
    const netSacrificeTaxSaving = paygAndMedicareSaved - res.estimatedSuperTaxOnSacrifice;

    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.medicareLevy;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerSuperannuation;
    const annualEmployerCost = annualGross + annualEmployerSocial;

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      enteredAnnual,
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
      paygAndMedicareSaved,
      netSacrificeTaxSaving,
      rawRes: res,
    };
  }, [enteredAnnual, superMode, periodsPerYear, taxYear, parsedPreTax]);

  const mailtoSubject = encodeURIComponent(
    'Australia Salary Calculator — ATO Tax Year / Rate Update Request'
  );
  const mailtoBody = encodeURIComponent(
    'Hi KivaroTools team,\n\nI noticed an Australian financial year or ATO rate update for the Australia Salary Calculator (/finance/salary-calculator/australia):\n\n'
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
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Australia Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Australia Salary &amp; Reverse Tax Calculator (FY 2026–27)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>ATO FY 2026–27</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate Australian take-home pay, ATO 15% second-bracket tax, LITO, 2% Medicare Levy, 12% Payday Super, salary sacrifice, and reverse net-to-gross pay.
            </p>
          </div>
        </div>

        {/* Mandatory Tax-Year Notice & Email Update Path */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="m-0">
            <strong>Active Financial Year: FY 2026–27 (1 July 2026 – 30 June 2027).</strong> Includes the 1 July 2026 cut from 16% to <strong>15%</strong> (saving A$268/yr at A$45,000+) and 12% Payday Super (A$270,830 annual MCB). The next legislated cut to 14% begins <strong>1 July 2027</strong>. If the financial year has changed and we haven&apos;t updated yet,{' '}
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
            so we can update the rates right away.
          </p>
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
            <span className="text-slate-400 block text-[11px]">Financial Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              FY {taxYear}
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
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-7">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              {superMode === 'plus_super'
                ? `Base Gross Salary — Plus 12% Super (${METADATA.currency})`
                : `Total Remuneration Package — Including 12% Super (${METADATA.currency})`}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                A{METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 100,000"
                aria-invalid={Boolean(grossError)}
                aria-describedby={grossError ? `${formId}-salary-error` : undefined}
                className={`w-full min-h-[46px] pl-12 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossError
                    ? 'border-rose-500 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossError && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 mt-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{grossError}</span>
              </p>
            )}
          </div>

          {/* Superannuation Package Basis Toggle */}
          <div className="space-y-1.5 md:col-span-5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Superannuation Basis (12% SG)
            </span>
            <div
              role="group"
              aria-label="Superannuation Package Basis"
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={superMode === 'plus_super'}
                onClick={() => setSuperMode('plus_super')}
                className={`min-h-[46px] px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${superMode === 'plus_super'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                Plus 12% Super
              </button>
              <button
                type="button"
                aria-pressed={superMode === 'incl_super'}
                onClick={() => setSuperMode('incl_super')}
                className={`min-h-[46px] px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${superMode === 'incl_super'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                Incl. 12% Super
              </button>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (6 Input Frequencies — Localized to Fortnightly) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Input Cycles · 9-Period Output Matrix Below)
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
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-semibold transition-all border ${frequency === freq
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                >
                  {FREQUENCY_DISPLAY_LABELS[freq]}
                </button>
              )
            )}
          </div>
          {frequency === 'hourly' && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
              Hourly mode annualizes at 2,080 hours/year (40h/week). Australian National Employment Standards full-time is 38h/week (1,976h/year) — multiply your hourly rate by 1,976 and enter under Annual for exact 38h/week figures.
            </p>
          )}
        </div>

        {/* Quick Salary Presets & Pre-Tax Salary Sacrifice Drawer */}
        <div className="space-y-1.5">
          <SalaryPresetBar
            currency={METADATA.currency}
            symbol={METADATA.symbol}
            presets={[
              { label: 'A$60,000 / yr', amount: '60000', freq: 'annual' },
              { label: 'A$80,000 / yr', amount: '80000', freq: 'annual' },
              { label: 'A$100,000 / yr', amount: '100000', freq: 'annual' },
              { label: 'A$150,000 / yr', amount: '150000', freq: 'annual' },
              { label: 'A$220,000 / yr', amount: '220000', freq: 'annual' },
            ]}
            onSelectPreset={(amt, freq) => {
              setGrossSalaryInput(amt);
              if (freq) setFrequency(freq);
            }}
            preTaxDeductionInput={preTaxDeductionInput}
            onPreTaxDeductionChange={setPreTaxDeductionInput}
            preTaxDeductionLabel="Annual Salary Sacrifice Superannuation / Pre-Tax Deductions (AUD)"
            preTaxDeductionHint="Reduces ATO taxable income and 2% Medicare Levy while keeping mandatory 12% Employer SG protected on pre-sacrifice OTE (FY 2026–27 concessional cap: A$32,500)."
          />
          {preTaxError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{preTaxError}</span>
            </p>
          )}
        </div>
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({freqLabel})
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(result.periodNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </div>
                {superMode === 'incl_super' && (
                  <p className="text-xs text-blue-100 mt-1">
                    Derived Base Salary:{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </strong>{' '}
                    + 12% Super ({formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)})
                  </p>
                )}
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
                <span className="text-[11px] text-blue-100 block">Base Gross ({freqLabel})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">ATO Income Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Medicare Levy (2%)</span>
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
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Income Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">ATO income tax (post-LITO) as share of base gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Retention Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">PAYG tax + Medicare Levy + pre-tax sacrifice</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Marginal Rate (Incl. Medicare)</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">Applied to your next {METADATA.currency} earned</p>
            </div>
          </div>

          {/* Salary Sacrifice & FY 2026-27 Concessional Cap ($32,500) Analysis Card */}
          {result.annualPreTaxDeductions > 0 && (
            <div className="bg-purple-50/60 dark:bg-purple-950/20 rounded-2xl p-4 sm:p-5 border border-purple-200/80 dark:border-purple-900/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-purple-900 dark:text-purple-200 flex items-center gap-2">
                  <PiggyBank className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>FY 2026–27 Salary Sacrifice &amp; Concessional Super Cap (A$32,500)</span>
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${result.rawRes.exceedsConcessionalCap
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                    }`}
                >
                  {result.rawRes.exceedsConcessionalCap
                    ? `Exceeds Cap by ${formatCurrency(Math.abs(result.rawRes.concessionalCapRemaining), METADATA.currency, METADATA.symbol, 2)}`
                    : `${formatCurrency(result.rawRes.concessionalCapRemaining, METADATA.currency, METADATA.symbol, 2)} Cap Remaining`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Total Concessional Super
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(result.rawRes.totalConcessionalSuper, METADATA.currency, METADATA.symbol, 2)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    PAYG + Medicare Saved
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    +{formatCurrency(result.paygAndMedicareSaved, METADATA.currency, METADATA.symbol, 2)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Est. 15% Super Fund Tax
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    −{formatCurrency(result.rawRes.estimatedSuperTaxOnSacrifice, METADATA.currency, METADATA.symbol, 2)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Est. Net Annual Tax Saving
                  </span>
                  <span className="font-extrabold text-purple-700 dark:text-purple-300 tabular-nums">
                    {result.netSacrificeTaxSaving >= 0 ? '+' : '−'}
                    {formatCurrency(Math.abs(result.netSacrificeTaxSaving), METADATA.currency, METADATA.symbol, 2)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 m-0 leading-relaxed">
                Under ATO Payday Super rules, salary sacrifice does <strong>not</strong> reduce Ordinary Time Earnings (OTE), so mandatory 12% Employer SG stays protected at{' '}
                <strong className="tabular-nums">
                  {formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, 2)}
                </strong>
                . Net tax saving assumes concessional contributions are taxed at 15% inside super (excludes Division 293 above A$250,000 and unused carry-forward cap balances).
              </p>
            </div>
          )}

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 m-0">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (FY {taxYear})</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', `Per Period (${freqLabel})`, `Annualized (${METADATA.currency})`],
                    ['Contractual Base Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['Pre-Tax Salary Sacrifice / Deductions', (result.annualPreTaxDeductions / periodsPerYear).toFixed(2), result.annualPreTaxDeductions.toFixed(2)],
                    ['ATO Income Tax (post-LITO)', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    ['Low Income Tax Offset (LITO Applied)', (result.rawRes.litoApplied / periodsPerYear).toFixed(2), result.rawRes.litoApplied.toFixed(2)],
                    ['Medicare Levy (2.0% w/ shade-in)', result.periodEmployeeSocial.toFixed(2), result.annualEmployeeSocial.toFixed(2)],
                    ['Total Employee Deductions', (result.annualTotalDeductions / periodsPerYear).toFixed(2), result.annualTotalDeductions.toFixed(2)],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    ['Employer Superannuation Guarantee (12% SG)', (result.annualEmployerSocial / periodsPerYear).toFixed(2), result.annualEmployerSocial.toFixed(2)],
                    ['Base Employer Cost (Salary + 12% SG)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Effective Tax Rate (%) / Total Retention (%)', `${result.effectiveTaxRate.toFixed(2)}%`, `${result.effectiveTotalRate.toFixed(2)}%`],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `australia-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Base Salary (Qualifying Earnings / OTE)
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Pre-Tax Salary Sacrifice / Work Deductions
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  ATO Income Tax{result.rawRes.litoApplied > 0 ? ` (after ${formatCurrency(result.rawRes.litoApplied, METADATA.currency, METADATA.symbol, 2)} LITO)` : ''}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.incomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Medicare Levy (2.0%{result.annualGross - result.annualPreTaxDeductions <= AU_2026_27_CONSTANTS.medicareLowIncomeShadeInUpper ? ' — low-income threshold applied' : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.medicareLevy, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-2 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Employer Superannuation Guarantee (12.0% SG on OTE)</span>
                      {result.rawRes.superCappedByMcb && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
                          Capped at A$270,830 MCB
                        </span>
                      )}
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Base Employer Payroll Cost (Salary + 12% SG)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 m-0">
                    Base employer cost includes gross salary plus mandatory 12% Payday Super only (excludes state payroll tax 4.0%–6.85%, workers&apos; compensation, and leave loading).
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
                FY 2026–27 ATO Marginal Bracket Audit
              </h2>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[560px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Taxable Income Bracket</th>
                      <th className="py-2 px-2">ATO Rate</th>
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

          {/* Visual Allocation Bar, 9-Period Schedule Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateAustraliaTax(Math.max(0, candGross - effPre), taxYear, {
                qualifyingEarningsAnnual: candGross,
                salarySacrificeAnnual: effPre,
              });
              const tax = r.incomeTax;
              const soc = r.medicareLevy;
              const tot = tax + soc + effPre;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSuperannuation,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const targetAnnual =
                superMode === 'incl_super'
                  ? reqAnnual +
                  Math.min(reqAnnual, AU_2026_27_CONSTANTS.mcbAnnual) *
                  AU_2026_27_CONSTANTS.sgRate
                  : reqAnnual;
              const perPeriod = Math.round((targetAnnual / periodsPerYear) * 100) / 100;
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-slate-500" />
              <span>Documented ATO Scope Limitations &amp; Exclusions:</span>
            </span>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              {METADATA.knownExclusions.map((ex: string, i: number) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>

          {/* Client-Side Calculation Notice */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Browser Calculation:</strong> All ATO tax arithmetic and CSV exports run directly in your browser without requiring an account or login.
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
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Enter Your Gross Salary to Compute FY 2026–27 Take-Home Pay
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your Australian salary above (Plus 12% Super or Including 12% Super) or select a quick preset to view ATO income tax, LITO, 2% Medicare Levy, 12% Payday Super, reverse net-to-gross solving, and CSV export.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>No signup required · Instant FY 2026–27 ATO calculation in your browser</span>
          </div>
        </div>
      )}
    </div>
  );
}