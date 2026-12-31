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
  Mail,
  AlertCircle,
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
   IRELAND STATUTORY SALARY CALCULATOR ENGINE — TAX YEAR 2026
   Official Authorities:
   - Revenue Commissioners (PAYE Income Tax & Universal Social Charge)
   - Department of Social Protection (Class A PRSI Rates, SW14)
   Ruleset: IE-REV-2026.2
   ========================================================================= */

export type IrelandPrsiMode = 'oct2026' | 'blended2026';

export const METADATA = {
  code: 'IE',
  iso3: 'IRL',
  name: 'Ireland',
  flag: '🇮🇪',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'IE-REV-2026.2',
  ruleVersion:
    'Revenue Commissioners 2026 PAYE & USC (€28,700 2% ceiling) + DSP Class A PRSI (Oct 2026: 4.35% / 11.40% & 9.15%)',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Revenue Commissioners & Department of Social Protection',
  sources: [
    {
      authority: 'Revenue Commissioners',
      title: 'Tax Rates, Bands and Reliefs (2026)',
      url: 'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/tax-relief-charts/index.aspx',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Revenue Commissioners',
      title: 'Standard Rates and Thresholds of USC for 2026',
      url: 'https://www.revenue.ie/en/jobs-and-pensions/usc/standard-rates-thresholds.aspx',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Department of Social Protection',
      title: 'PRSI Class A Rates (Effective 1 October 2026)',
      url: 'https://www.gov.ie/en/department-of-social-protection/publications/prsi-class-a-rates/',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-06-10',
      effectiveDate: '2026-10-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    'Single PAYE employee (Class A): 20% income tax up to €44,000 standard rate cut-off and 40% above, offset by €2,000 Personal + €2,000 Employee PAYE Credits (€4,000 total). 2026 USC: exempt if total income ≤ €13,000; otherwise 0.5% to €12,012, 2% to €28,700, 3% to €70,044, 8% balance. PRSI Class A (from 1 Oct 2026): 4.35% employee (>€352/wk, tapered €12/wk credit on €352.01–€424/wk), 9.15% employer (≤€552/wk) or 11.40% employer (>€552/wk); optional 2026 full-year blended PRSI mode (4.2375% / 9.0375% / 11.2875%). PRSA/AVC contributions reduce PAYE Income Tax only (never USC or PRSI).',
  knownExclusions: [
    'Married / Civil Partner Joint Assessment rate bands (€53,000 one-income / up to €88,000 two-income) and Single Person Child Carer Credit (SPCCC €1,900 + €48,000 band)',
    'Rent Tax Credit (€1,000 single / €2,000 couple), Home Carer Tax Credit (€1,950), Mortgage Interest Tax Credit, and Age 65+ Tax Credit (€245/€490)',
    'Benefit-in-Kind (BIK company car/health insurance) and MyFutureFund Pension Auto-Enrolment (1.5% employee/employer)',
    'Self-Employed PRSI Class S (4.35%), 3% non-PAYE USC surcharge (>€100,000), and Reduced USC rates (age 70+ / full medical card ≤ €60,000)',
  ],
  disclaimerNote:
    'Annualized 2026 single-filer PAYE, USC, and Class A PRSI estimate based on Revenue Commissioners and DSP rules. For planning only — not formal tax or payroll advice.',
  popular: true,
};

export interface IrelandTaxResult {
  incomeTax: number;
  usc: number;
  prsi: number;
  employeeSocial: number;
  employerPrsi: number;
  employerPrsiRatePct: number;
  employeePrsiRatePct: number;
  prsiSubclass: 'A0' | 'AX' | 'AL' | 'A1';
  prsiCreditAnnual: number;
  pensionPayeReliefSaved: number;
  audits: TaxBracketAudit[];
  uscAudits: TaxBracketAudit[];
  marginalRate: number;
  combinedMarginalRate: number;
}

// Ireland (IE) — 2026 Revenue Commissioners PAYE, 2026 USC (€28,700 ceiling) & DSP Class A PRSI
// NOTE: Per Revenue.ie, PRSA / Occupational Pension / AVC contributions reduce PAYE Income Tax ONLY.
// USC, Employee PRSI, and Employer PRSI are ALWAYS calculated on full gross reckonable pay.
export function calculateIrelandTax(
  grossAnnual: number,
  _taxYear = '2026',
  preTaxPensionAnnual = 0,
  prsiMode: IrelandPrsiMode = 'oct2026'
): IrelandTaxResult {
  void _taxYear;
  const safeGross = Math.max(0, Number.isFinite(grossAnnual) ? grossAnnual : 0);
  const safePreTax = Math.min(
    safeGross,
    Math.max(0, Number.isFinite(preTaxPensionAnnual) ? preTaxPensionAnnual : 0)
  );
  const payeTaxableAnnual = Math.max(0, safeGross - safePreTax);

  // 1. PAYE Income Tax: €44,000 Standard Rate Cut-Off Point (Single), 20% / 40%
  const iePayeBrackets: TaxBracket[] = [
    { min: 0, max: 44000, rate: 0.2, baseTax: 0 },
    { min: 44000, max: null, rate: 0.4, baseTax: 8800 },
  ];
  const {
    totalTax: grossPayeTax,
    audits,
    marginalRate,
  } = calculateProgressiveTax(payeTaxableAnnual, iePayeBrackets);
  const { totalTax: grossPayeWithoutPension } = calculateProgressiveTax(safeGross, iePayeBrackets);

  // Statutory Non-Refundable Tax Credits: Single Person (€2,000) + Employee PAYE (€2,000) = €4,000
  const totalTaxCredits = 4000;
  const incomeTax = Math.max(0, grossPayeTax - totalTaxCredits);
  const incomeTaxWithoutPension = Math.max(0, grossPayeWithoutPension - totalTaxCredits);
  const pensionPayeReliefSaved = Math.max(0, incomeTaxWithoutPension - incomeTax);

  // 2. Universal Social Charge (USC 2026): Calculated on FULL grossAnnual (not reduced by PRSA/AVC)
  // Exempt if total income <= €13,000; otherwise 0.5% to €12,012, 2% to €28,700, 3% to €70,044, 8% balance
  let usc = 0;
  let uscAudits: TaxBracketAudit[] = [];
  let uscMarginalRate = 0;
  if (safeGross > 13000) {
    const uscBrackets: TaxBracket[] = [
      { min: 0, max: 12012, rate: 0.005, baseTax: 0 },
      { min: 12012, max: 28700, rate: 0.02, baseTax: 60.06 },
      { min: 28700, max: 70044, rate: 0.03, baseTax: 393.82 },
      { min: 70044, max: null, rate: 0.08, baseTax: 1634.14 },
    ];
    const uscRes = calculateProgressiveTax(safeGross, uscBrackets);
    usc = uscRes.totalTax;
    uscAudits = uscRes.audits;
    uscMarginalRate = uscRes.marginalRate;
  }

  // 3. PRSI Class A (2026): Calculated on FULL grossAnnual (not reduced by PRSA/AVC)
  // Oct–Dec 2026 active statutory rates: 4.35% Emp, 9.15% Er (<=€552/wk) / 11.40% Er (>€552/wk)
  // 2026 Full-Year Blended (9m @ Jan–Sep + 3m @ Oct–Dec): 4.2375% Emp, 9.0375% / 11.2875% Er
  const empPrsiRate = prsiMode === 'blended2026' ? 0.042375 : 0.0435;
  const erReducedRate = prsiMode === 'blended2026' ? 0.090375 : 0.0915;
  const erStandardRate = prsiMode === 'blended2026' ? 0.112875 : 0.114;

  const weeklyWage = safeGross / 52;
  let prsi = 0;
  let prsiCreditAnnual = 0;
  let prsiSubclass: 'A0' | 'AX' | 'AL' | 'A1' = 'A0';

  if (weeklyWage > 352) {
    const rawPrsi = safeGross * empPrsiRate;
    if (weeklyWage <= 424) {
      prsiSubclass = 'AX';
      // Tapered PRSI credit: max €12/wk reduced by 1/6th of weekly earnings over €352
      const weeklyCredit = Math.max(0, 12 - (weeklyWage - 352) / 6);
      prsiCreditAnnual = weeklyCredit * 52;
      prsi = Math.max(0, rawPrsi - prsiCreditAnnual);
    } else {
      prsiSubclass = weeklyWage <= 552 ? 'AL' : 'A1';
      prsi = rawPrsi;
    }
  }

  // Employer PRSI Class A: 9.15% if <= €552/wk (€28,704/yr), else 11.40% uncapped (Oct 2026)
  const employerPrsiRateApplied = weeklyWage <= 552 ? erReducedRate : erStandardRate;
  const employerPrsi = safeGross > 0 ? safeGross * employerPrsiRateApplied : 0;

  const combinedMarginalRate =
    (payeTaxableAnnual > 20000 ? marginalRate : 0) +
    uscMarginalRate +
    (weeklyWage > 352 ? empPrsiRate * 100 : 0);

  return {
    incomeTax,
    usc,
    prsi,
    employeeSocial: usc + prsi,
    employerPrsi,
    employerPrsiRatePct: employerPrsiRateApplied * 100,
    employeePrsiRatePct: weeklyWage > 352 ? empPrsiRate * 100 : 0,
    prsiSubclass,
    prsiCreditAnnual,
    pensionPayeReliefSaved,
    audits,
    uscAudits,
    marginalRate,
    combinedMarginalRate,
  };
}

const IE_PRESETS: { label: string; amount: string; freq: PayFrequency }[] = [
  { label: '€40,000 / yr', amount: '40000', freq: 'annual' },
  { label: '€50,000 / yr', amount: '50000', freq: 'annual' },
  { label: '€60,000 / yr', amount: '60000', freq: 'annual' },
  { label: '€85,000 / yr', amount: '85000', freq: 'annual' },
  { label: '€4,500 / mo', amount: '4500', freq: 'monthly' },
];

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Ireland Salary Calculator — Tax Year / PRSI Update Request'
)}`;

function parseNonNegativeInput(raw: string): { value: number; isNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, isNegative: false };
  const normalized = trimmed.replace(/,/g, '');
  if (normalized.startsWith('-')) {
    return { value: 0, isNegative: true };
  }
  const cleaned = normalized.replace(/[^0-9.]/g, '');
  const val = parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) return { value: 0, isNegative: false };
  return { value: val, isNegative: false };
}

export default function IrelandSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [prsiMode, setPrsiMode] = useState<IrelandPrsiMode>('oct2026');

  const grossParsed = useMemo(() => parseNonNegativeInput(grossSalaryInput), [grossSalaryInput]);
  const preTaxParsed = useMemo(
    () => parseNonNegativeInput(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const parsedGross = grossParsed.value;
  const parsedPreTax = preTaxParsed.value;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0 || grossParsed.isNegative) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);

    const res = calculateIrelandTax(annualGross, taxYear, effectivePreTax, prsiMode);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerPrsi;
    const annualEmployerCost = annualGross + annualEmployerSocial;

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodUsc = res.usc / periodsPerYear;
    const periodPrsi = res.prsi / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerSocial = annualEmployerSocial / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions: effectivePreTax,
      annualIncomeTax,
      annualUsc: res.usc,
      annualPrsi: res.prsi,
      annualEmployeeSocial,
      annualTotalDeductions,
      annualNet,
      annualEmployerSocial,
      annualEmployerCost,
      periodGross,
      periodTax,
      periodUsc,
      periodPrsi,
      periodEmployeeSocial,
      periodNet,
      periodEmployerSocial,
      periodEmployerCost,
      effectiveTaxRate,
      effectiveTotalRate,
      marginalRate: res.marginalRate,
      combinedMarginalRate: res.combinedMarginalRate,
      audits: res.audits,
      uscAudits: res.uscAudits,
      rawRes: res,
    };
  }, [annualGross, grossParsed.isNegative, periodsPerYear, taxYear, parsedPreTax, prsiMode]);

  return (
    <div className="w-full space-y-8">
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
          <span className="text-4xl select-none" role="img" aria-label="Ireland Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Ireland Salary &amp; Take-Home Pay Calculator ({taxYear})
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Tax Year {taxYear}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                <span>Single PAYE · Class A</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate 2026 Ireland net salary in EUR with Revenue PAYE (€44,000 cut-off &amp; €4,000 credits), 2026 USC (€28,700 2% ceiling), Oct 2026 Class A PRSI (4.35% / 11.40% &amp; 9.15%), PAYE-only PRSA relief, reverse net-to-gross solver, and employer payroll cost.
            </p>
          </div>
        </div>

        {/* Compact Tax-Year & Email Update Notice */}
        <div
          role="note"
          aria-label="Ireland Tax Year Notice"
          className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
        >
          <CalendarClock
            className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Tax Year:</strong>{' '}
            Ireland&apos;s tax year runs <strong>1 January – 31 December</strong> (with scheduled PRSI rate updates taking effect <strong>1 October</strong>; currently updated for{' '}
            <strong>Tax Year 2026</strong> including the 1 Oct 2026 Class A PRSI increase). If the tax year or Budget rates have changed and we haven&apos;t updated the calculator yet, please{' '}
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
              {METADATA.sourceAuthority}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.rulesetId}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear} (Current)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
              Last Verified
            </span>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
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
                min="0"
                aria-invalid={grossParsed.isNegative}
                aria-describedby={grossParsed.isNegative ? `${formId}-salary-error` : undefined}
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 50,000"
                className={`w-full pl-10 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossParsed.isNegative
                    ? 'border-rose-400 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossParsed.isNegative && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Gross salary must be €0 or greater. Please enter a positive amount.</span>
              </p>
            )}
          </div>

          {/* 2026 PRSI Rate Period Selector */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-prsi-mode`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between"
            >
              <span>2026 Class A PRSI Rate Basis</span>
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                Oct 1, 2026 (+0.15%)
              </span>
            </label>
            <select
              id={`${formId}-prsi-mode`}
              value={prsiMode}
              onChange={(e) => setPrsiMode(e.target.value as IrelandPrsiMode)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="oct2026">
                Oct–Dec 2026 Current (4.35% Emp · 11.40% / 9.15% Er)
              </option>
              <option value="blended2026">
                2026 Full-Year Blended (4.2375% Emp · 11.2875% / 9.0375% Er)
              </option>
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency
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

        {/* Quick Salary Presets & Pre-Tax Pension (PAYE-Only) Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={IE_PRESETS}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual PRSA / Occupational Pension / AVC Contribution (PAYE Relief Only)"
          preTaxDeductionHint="Under Revenue.ie rules, qualifying pension contributions reduce PAYE Income Tax only (20% or 40%, subject to age-related limits 15%–40% up to the €115,000 earnings cap) — they do not reduce USC or PRSI."
        />
        {preTaxParsed.isNegative && (
          <p
            role="alert"
            className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>PRSA / pension contribution cannot be negative.</span>
          </p>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({frequency})
                </span>
                <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums mt-1 break-words">
                  {formatCurrency(
                    result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right min-w-0">
                <span className="text-xs text-blue-100 block">Annual Net Salary</span>
                <span className="text-lg sm:text-2xl font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 pt-1">
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Gross ({frequency})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">PAYE Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">USC</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodUsc,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">
                  PRSI ({result.rawRes.prsiSubclass})
                </span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodPrsi,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0 col-span-2 sm:col-span-1">
                <span className="text-[11px] text-blue-100 block">Take-Home %</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatPercent((result.annualNet / result.annualGross) * 100)}
                </span>
              </div>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Effective PAYE Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Net PAYE after €4,000 credits as share of gross
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Statutory Retention
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                PAYE + USC + PRSI{result.annualPreTaxDeductions > 0 ? ' + PRSA/AVC' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Combined Marginal Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.combinedMarginalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                PAYE ({formatPercent(result.marginalRate)}) + USC + PRSI on next €1
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger (Split PAYE, USC, Employee PRSI & Separate Employer PRSI) */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (2026)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', 'Per Period (' + frequency + ')', 'Annualized (' + METADATA.currency + ')'],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ...(result.annualPreTaxDeductions > 0
                      ? [
                        [
                          'PRSA / Occupational Pension / AVC (PAYE Relief Only)',
                          (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                          result.annualPreTaxDeductions.toFixed(2),
                        ],
                      ]
                      : []),
                    ['PAYE Income Tax (Net of €4,000 Credits)', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    ['Universal Social Charge (USC 2026)', result.periodUsc.toFixed(2), result.annualUsc.toFixed(2)],
                    [
                      'Employee PRSI Class ' + result.rawRes.prsiSubclass + ' (' + result.rawRes.employeePrsiRatePct.toFixed(2) + '%)',
                      result.periodPrsi.toFixed(2),
                      result.annualPrsi.toFixed(2),
                    ],
                    ['Total Employee Deductions', (result.annualTotalDeductions / periodsPerYear).toFixed(2), result.annualTotalDeductions.toFixed(2)],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    [
                      'Employer PRSI Class A (' + result.rawRes.employerPrsiRatePct.toFixed(2) + '%)',
                      result.periodEmployerSocial.toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    ['Total Employer Payroll Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Effective PAYE Rate (%)', result.effectiveTaxRate.toFixed(2) + '%', result.effectiveTotalRate.toFixed(2) + '% Total Retention'],
                    ['Ruleset ID', METADATA.rulesetId, taxYear + ' (' + prsiMode + ')'],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download =
                    String(METADATA.name || 'salary').toLowerCase().replace(/\s+/g, '-') +
                    '-payslip-' +
                    taxYear +
                    '.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  {formatCurrency(
                    result.annualGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    PRSA / Pension / AVC Contribution{' '}
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      (Saves{' '}
                      {formatCurrency(
                        result.rawRes.pensionPayeReliefSaved,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}{' '}
                      PAYE; €0 USC/PRSI impact)
                    </span>
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums shrink-0">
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

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  PAYE Income Tax (Net of €4,000 Single Credits)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.annualIncomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Universal Social Charge (USC 2026 —{' '}
                  {result.annualGross <= 13000 ? 'Exempt ≤ €13,000' : '4-Tier Progressive'})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.annualUsc,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Employee PRSI Class {result.rawRes.prsiSubclass} (
                  {result.rawRes.employeePrsiRatePct === 0
                    ? 'Exempt ≤ €352/wk'
                    : `${result.rawRes.employeePrsiRatePct.toFixed(prsiMode === 'blended2026' ? 4 : 2)}%`}
                  {result.rawRes.prsiCreditAnnual > 0
                    ? ` · −${formatCurrency(result.rawRes.prsiCreditAnnual, METADATA.currency, METADATA.symbol, 2)} tapered credit`
                    : ''}
                  )
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.annualPrsi,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/30 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums shrink-0">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Separate Employer PRSI & Total Cost of Hiring Block */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Employer PRSI Class A (
                        {result.rawRes.employerPrsiRatePct.toFixed(
                          prsiMode === 'blended2026' ? 4 : 2
                        )}
                        %{' '}
                        {result.annualGross / 52 <= 552
                          ? 'reduced tier ≤ €552/wk'
                          : 'standard tier > €552/wk'}
                        )
                      </span>
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                      +
                      {formatCurrency(
                        result.annualEmployerSocial,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Total Employer Payroll Cost (Cost of Hiring)</span>
                    <span className="tabular-nums shrink-0">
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

          {/* Statutory PAYE Marginal Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 PAYE Income Tax Band Audit (Before €4,000 Credits)
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Single Standard Rate Cut-Off: €44,000
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Band</th>
                      <th className="py-2 px-2">PAYE Taxable Range</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Band</th>
                      <th className="py-2 pl-2 text-right">Gross PAYE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                        <td className="py-2 pr-2 font-semibold">
                          {a.bracketIndex === 1 ? 'Standard (20%)' : 'Higher (40%)'}
                        </td>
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
                    <tr className="bg-emerald-50/50 dark:bg-emerald-950/20 font-semibold">
                      <td className="py-2 pr-2 text-emerald-800 dark:text-emerald-300" colSpan={4}>
                        Less: Single Personal (€2,000) + Employee PAYE (€2,000) Credits
                      </td>
                      <td className="py-2 pl-2 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                        −€4,000.00
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4-Tier 2026 USC Band Audit */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2026 Universal Social Charge (USC) 4-Tier Band Audit
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                2% Ceiling: €28,700 · Exempt ≤ €13,000
              </span>
            </div>
            {result.uscAudits.length > 0 ? (
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="py-2 pr-2">USC Tier</th>
                      <th className="py-2 px-2">2026 Gross Income Band</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Income in Band</th>
                      <th className="py-2 pl-2 text-right">USC in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.uscAudits.map((u: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
                        <td className="py-2 pr-2 font-semibold">Tier {u.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(u.min, METADATA.currency, METADATA.symbol, 0)}
                          {' – '}
                          {u.max !== null
                            ? formatCurrency(u.max, METADATA.currency, METADATA.symbol, 0)
                            : 'Above'}
                        </td>
                        <td className="py-2 px-2 tabular-nums font-semibold">
                          {formatPercent(u.rate)}
                        </td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(
                            u.taxableAmountInBracket,
                            METADATA.currency,
                            METADATA.symbol,
                            METADATA.decimals
                          )}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                          {formatCurrency(
                            u.taxForBracket,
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
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium m-0">
                Total annual gross income is €13,000 or less — exempt from Universal Social Charge (USC = €0.00).
              </p>
            )}
          </div>

          {/* Visual Allocation Bar, 9-Period Schedule, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateIrelandTax(candGross, taxYear, effPre, prsiMode);
              const tot = r.incomeTax + r.employeeSocial + effPre;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: r.incomeTax,
                annualEmployeeSocial: r.employeeSocial,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerPrsi,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round((reqAnnual / periodsPerYear) * 100) / 100;
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Statutory Scope Limitations &amp; Exclusions:</span>
            </span>
            <ul className="list-disc pl-5 space-y-1 text-[11px]">
              {METADATA.knownExclusions.map((ex: string, i: number) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Calculation:</strong> All Ireland PAYE, USC, PRSI, and CSV calculations run directly in your browser without storing your salary figures on KivaroTools servers.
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
              Enter Gross Salary to Calculate 2026 Ireland Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your gross EUR pay above or pick a quick preset to view 2026 PAYE income tax, 4-tier USC, Class A PRSI, reverse net-to-gross targets, and Employer PRSI payroll cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · No login required</span>
          </div>
        </div>
      )}
    </div>
  );
}