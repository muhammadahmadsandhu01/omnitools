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
   MEXICO STATUTORY SALARY CALCULATOR ENGINE (2026 TAX YEAR)
   Authority: Servicio de Administración Tributaria (SAT) & IMSS / INEGI
   Ruleset: MX-SAT-2026.2 (Anexo 8 RMF 2026, DOF 28 Dec 2025; INEGI UMA Feb 2026)
   ========================================================================= */

export const MX_2026_CONSTANTS = {
  taxYear: '2026',
  umaDaily: 117.31, // INEGI 2026 UMA effective 1 Feb 2026
  umaMonthly: 3566.22, // 117.31 * 30.4
  umaAnnual: 42794.64, // 3,566.22 * 12
  imss25UmaAnnualCap: 1069866.0, // 25 * 3,566.22 * 12 = MX$1,069,866.00/yr
  imss25UmaMonthlyCap: 89155.5, // 25 * 3,566.22 = MX$89,155.50/mo
  ppr5UmaAnnualCap: 213973.2, // 5 * 42,794.64 = MX$213,973.20/yr (Art. 151 LISR)
  pprGrossPercentCap: 0.1, // Lesser of 10% of annual gross income or 5 annual UMAs
  imssEmployeeBenchmarkRate: 0.0275, // ~2.75% employee IMSS cuotas obreras capped at 25 UMAs
  employerImssInfonavitSarRate: 0.225, // ~22.50% Employer IMSS + 5% Infonavit + 2% SAR capped at 25 UMAs
  employerIsnBenchmarkRate: 0.03, // ~3.00% benchmark state Impuesto Sobre Nómina (ISN) — uncapped on full gross
} as const;

export const MX_2026_ISR_BRACKETS: TaxBracket[] = [
  // Official 2026 SAT Anexo 8 RMF 2026 Annual Tariff (Art. 152 LISR, DOF 28 Dec 2025)
  { min: 0, max: 10135.11, rate: 0.0192, baseTax: 0 },
  { min: 10135.11, max: 86022.11, rate: 0.064, baseTax: 194.59 },
  { min: 86022.11, max: 151176.19, rate: 0.1088, baseTax: 5051.37 },
  { min: 151176.19, max: 175735.66, rate: 0.16, baseTax: 12140.13 },
  { min: 175735.66, max: 210403.69, rate: 0.1792, baseTax: 16069.64 },
  { min: 210403.69, max: 424353.97, rate: 0.2136, baseTax: 22282.14 },
  { min: 424353.97, max: 668840.14, rate: 0.2352, baseTax: 67981.92 },
  { min: 668840.14, max: 1276925.98, rate: 0.3, baseTax: 125485.07 },
  { min: 1276925.98, max: 1702567.97, rate: 0.32, baseTax: 307910.81 },
  { min: 1702567.97, max: 5107703.92, rate: 0.34, baseTax: 444116.23 },
  { min: 5107703.92, max: null, rate: 0.35, baseTax: 1601862.46 },
];

export const METADATA = {
  code: 'MX',
  iso3: 'MEX',
  name: 'Mexico',
  flag: '🇲🇽',
  currency: 'MXN',
  symbol: '$',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: '2026 SAT Anexo 8 ISR + 25 UMA IMSS Benchmark',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'MX-SAT-2026.2',
  ruleVersion:
    'SAT Anexo 8 RMF 2026 (Art. 152 LISR, DOF 28 Dec 2025) + INEGI 2026 UMA ($117.31/day) + IMSS/Infonavit/ISN',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Servicio de Administración Tributaria (SAT), IMSS & INEGI',
  sources: [
    {
      authority: 'Servicio de Administración Tributaria (SAT)',
      title: 'Anexo 8 de la Resolución Miscelánea Fiscal para 2026 — Tarifa Anual ISR (Art. 152 LISR, DOF 28 Dec 2025)',
      url: 'https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-28',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Instituto Nacional de Estadística y Geografía (INEGI)',
      title: 'Valor de la UMA 2026 ($117.31 diario / $3,566.22 mensual / $42,794.64 anual)',
      url: 'https://www.inegi.org.mx/temas/uma/',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-01-09',
      effectiveDate: '2026-02-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Instituto Mexicano del Seguro Social (IMSS)',
      title: 'Cuotas Obrero-Patronales IMSS & 25 UMA SBC Cap',
      url: 'https://www.imss.gob.mx/patrones/cuotas',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-02-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    'Official 2026 SAT Anexo 8 annual progressive ISR tariff (11 brackets from 1.92% to 35.00% under Art. 152 LISR). Voluntary PPR (Art. 151 LISR) reduces ISR taxable income only—capped at the lesser of 10% of gross income or 5 annual UMAs (MX$213,973.20)—and never reduces IMSS. Employee IMSS benchmark: 2.75% capped at 25 UMAs (MX$1,069,866/yr). Employer cost: 22.50% IMSS/Infonavit (5%)/SAR (2%) capped at 25 UMAs plus 3.00% state ISN benchmark on full uncapped gross (25.50% combined below the 25 UMA cap).',
  knownExclusions: [
    'Employee IMSS is modeled as a composite 2.75% benchmark capped at 25 UMAs (MX$1,069,866/yr) rather than branch-by-branch SBC integration (1.0493 factor, 3-UMA excess, or employer CEAV risk classes).',
    'State Payroll Tax (ISN) is modeled at a 3.00% national benchmark on full uncapped gross rather than a 32-state selector (state rates vary between 2.40% and 4.25%, e.g., 4.00% in CDMX).',
    'Subsidio para el Empleo (2026 fixed credit of 15.02% of monthly UMA = MX$535.65/mo for incomes up to MX$11,492.66/mo) and CONASAMI minimum wage exemptions (MX$315.04/day General, MX$440.87/day Northern Border) are not automatically applied.',
    'Statutory annual bonuses—15-day Aguinaldo (exempt up to 30 UMAs = MX$3,519.30), 25% Prima Vacacional (exempt up to 15 UMAs = MX$1,759.65), Finiquito/severance, and PTU profit sharing—are excluded from base-salary estimates.',
  ],
  disclaimerNote:
    '2026 SAT Anexo 8 ISR brackets (effective 1 Jan 2026) and INEGI 2026 UMA ($117.31/day, effective 1 Feb 2026) planning estimate for salaried employees in Mexico. Does not constitute formal accounting, legal, or tax advice.',
  popular: true,
};

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Mexico Salary Calculator — Tax Year / UMA Update Request'
)}&body=${encodeURIComponent(
  'Hi KivaroTools team,\n\nMexico has a new SAT Anexo 8 ISR or INEGI UMA update for the Mexico Salary Calculator (/finance/salary-calculator/mexico). Please review and update the rates.\n\nDetails:\n'
)}`;

const FREQUENCY_OPTIONS: { value: PayFrequency; label: string }[] = [
  { value: 'annual', label: 'Annual' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'semimonthly', label: 'Quincenal (24)' },
  { value: 'biweekly', label: 'Biweekly (26)' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'daily', label: 'Daily' },
  { value: 'hourly', label: 'Hourly' },
];

function sanitizeCsvCell(val: string | number): string {
  const s = String(val);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface MexicoTaxResult {
  incomeTax: number;
  incomeTaxWithoutPpr: number;
  isrTaxSavingsFromPpr: number;
  isrTaxableIncome: number;
  pprRequested: number;
  pprDeductibleForIsr: number;
  pprStatutoryCap: number;
  pprWasCapped: boolean;
  employeeSocial: number;
  imssLiableWage: number;
  isImssCapped: boolean;
  employerImssInfonavitSar: number;
  employerIsn: number;
  employerSocial: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

// Mexico (MX) — 2026 SAT Anexo 8 ISR (Art. 152 LISR) + 2026 INEGI 25 UMA IMSS + Uncapped ISN
export function calculateMexicoTax(
  grossAnnual: number,
  pprAnnualInput = 0,
  _taxYear = '2026'
): MexicoTaxResult {
  void _taxYear;
  const safeGross = Number.isFinite(grossAnnual) && grossAnnual > 0 ? grossAnnual : 0;
  const safePprInput = Number.isFinite(pprAnnualInput) && pprAnnualInput > 0 ? pprAnnualInput : 0;

  // Art. 151 LISR: PPR reduces ISR taxable income ONLY — capped at min(10% gross, 5 annual UMAs = MX$213,973.20)
  const pprRequested = Math.min(safeGross, safePprInput);
  const pprStatutoryCap = Math.min(
    safeGross * MX_2026_CONSTANTS.pprGrossPercentCap,
    MX_2026_CONSTANTS.ppr5UmaAnnualCap
  );
  const pprDeductibleForIsr = Math.min(pprRequested, pprStatutoryCap);
  const pprWasCapped = pprRequested > pprStatutoryCap + 0.005;
  const isrTaxableIncome = Math.max(0, safeGross - pprDeductibleForIsr);

  const { totalTax: incomeTax, audits, marginalRate } = calculateProgressiveTax(
    isrTaxableIncome,
    MX_2026_ISR_BRACKETS
  );

  const incomeTaxWithoutPpr =
    pprDeductibleForIsr > 0
      ? calculateProgressiveTax(safeGross, MX_2026_ISR_BRACKETS).totalTax
      : incomeTax;
  const isrTaxSavingsFromPpr = Math.max(0, incomeTaxWithoutPpr - incomeTax);

  // IMSS Cuotas Obreras (2.75%) & Employer IMSS/Infonavit/SAR (22.50%) — computed strictly on FULL GROSS (never reduced by PPR), capped at 25 UMAs (MX$1,069,866/yr)
  const imssLiableWage = Math.min(safeGross, MX_2026_CONSTANTS.imss25UmaAnnualCap);
  const isImssCapped = safeGross > MX_2026_CONSTANTS.imss25UmaAnnualCap;
  const employeeSocial = imssLiableWage * MX_2026_CONSTANTS.imssEmployeeBenchmarkRate;
  const employerImssInfonavitSar =
    imssLiableWage * MX_2026_CONSTANTS.employerImssInfonavitSarRate;

  // State Payroll Tax (ISN ~3.00% benchmark) — applies to FULL UNCAPPED gross salary
  const employerIsn = safeGross * MX_2026_CONSTANTS.employerIsnBenchmarkRate;
  const employerSocial = employerImssInfonavitSar + employerIsn;

  return {
    incomeTax,
    incomeTaxWithoutPpr,
    isrTaxSavingsFromPpr,
    isrTaxableIncome,
    pprRequested,
    pprDeductibleForIsr,
    pprStatutoryCap,
    pprWasCapped,
    employeeSocial,
    imssLiableWage,
    isImssCapped,
    employerImssInfonavitSar,
    employerIsn,
    employerSocial,
    audits,
    marginalRate,
  };
}

function parseNonNegativeAmount(raw: string): { value: number; wasNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, wasNegative: false };
  if (trimmed.startsWith('-')) {
    return { value: 0, wasNegative: true };
  }
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  const val = parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return { value: 0, wasNegative: false };
  return { value: val, wasNegative: false };
}

export default function MexicoSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [negativeWarning, setNegativeWarning] = useState<boolean>(false);

  const { value: parsedGross } = useMemo(
    () => parseNonNegativeAmount(grossSalaryInput),
    [grossSalaryInput]
  );

  const { value: parsedPreTax } = useMemo(
    () => parseNonNegativeAmount(preTaxDeductionInput),
    [preTaxDeductionInput]
  );

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;
  const activeFreqLabel =
    FREQUENCY_OPTIONS.find((f) => f.value === frequency)?.label || frequency;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const res = calculateMexicoTax(annualGross, parsedPreTax, taxYear);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + res.pprRequested;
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
      annualPreTaxDeductions: res.pprRequested,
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
  }, [annualGross, periodsPerYear, taxYear, parsedPreTax]);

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
          <span className="text-4xl select-none" role="img" aria-label="Mexico Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Mexico Salary Calculator {taxYear} (MXN ISR &amp; IMSS)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Tax Year {taxYear}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                <span>Anexo 8 ISR · $117.31 UMA</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate 2026 Mexican net take-home pay (Bruto a Neto), SAT Art. 152 ISR, 25-UMA IMSS, Art. 151 PPR tax savings, reverse net-to-gross, and employer payroll cost in MXN.
            </p>
          </div>
        </div>

        {/* Compact Active Tax Year & Update Notification Banner */}
        <div className="flex items-start gap-2.5 p-3 sm:p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">2026 Statutory Schedule Active:</strong>{' '}
            Mexico&apos;s SAT ISR brackets update on <strong>1 January</strong> and INEGI&apos;s UMA ceiling updates every <strong>1 February</strong> (currently updated for 2026 Anexo 8 ISR &amp; MX$117.31/day UMA). If the tax year or UMA changes and we haven&apos;t updated it yet, please{' '}
            <a
              href={TAX_YEAR_UPDATE_MAILTO}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 underline hover:no-underline"
            >
              <Mail className="w-3 h-3 inline" />
              email us
            </a>{' '}
            or notify us via{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:no-underline"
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
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 break-words">
              SAT, IMSS &amp; INEGI
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {METADATA.rulesetId}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">2026 UMA / 25 UMA Cap</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              $117.31 / $1,069,866
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Gross Salary ({METADATA.currency}) — {activeFreqLabel}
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
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.trim().startsWith('-')) {
                    setNegativeWarning(true);
                    setGrossSalaryInput('');
                    return;
                  }
                  setNegativeWarning(false);
                  setGrossSalaryInput(val.replace(/[^0-9.,]/g, ''));
                }}
                placeholder="e.g. 30,000"
                className="w-full pl-10 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {negativeWarning && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Salary must be zero or positive. Negative values are clamped to 0.</span>
              </p>
            )}
          </div>

          {/* Active Tax Year (2026) */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Active Tax Year
            </span>
            <div className="w-full py-3 px-3.5 min-h-[46px] flex items-center justify-between bg-slate-50 dark:bg-slate-900/70 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>{taxYear} (Current)</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Anexo 8
              </span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (7 Frequencies including Quincenal / Semi-Monthly) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (7 Periods · Includes Quincenal)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {FREQUENCY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  if (opt.value !== frequency) {
                    if (parsedGross > 0) {
                      const currentAnnual =
                        parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                      const nextPeriods = FREQUENCY_FACTORS[opt.value]?.periodsPerYear || 1;
                      const converted = currentAnnual / nextPeriods;
                      setGrossSalaryInput(String(Math.round(converted * 100) / 100));
                    }
                    setFrequency(opt.value);
                  }
                }}
                className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-semibold transition-all border ${frequency === opt.value
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & PPR (Art. 151 LISR) Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '$15,000 / mo', amount: '15000', freq: 'monthly' },
            { label: '$30,000 / mo', amount: '30000', freq: 'monthly' },
            { label: '$50,000 / mo', amount: '50000', freq: 'monthly' },
            { label: '$100,000 / mo', amount: '100000', freq: 'monthly' },
            { label: '$1,800,000 / yr', amount: '1800000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setNegativeWarning(false);
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={(val) => {
            if (val.trim().startsWith('-')) {
              setPreTaxDeductionInput('');
              return;
            }
            setPreTaxDeductionInput(val.replace(/[^0-9.,]/g, ''));
          }}
          preTaxDeductionLabel="Annual PPR (Plan Personal de Retiro — Art. 151 LISR)"
          preTaxDeductionHint="Reduces SAT ISR taxable income ONLY (never IMSS). Statutory cap: lesser of 10% of annual gross or 5 annual UMAs (MX$213,973.20 in 2026)."
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({activeFreqLabel})
                </span>
                <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums break-words mt-1">
                  {formatCurrency(
                    result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right min-w-0">
                <span className="text-xs text-blue-100 block">Annual Net Salary (MXN)</span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums break-words">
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
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Gross ({activeFreqLabel})</span>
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
                <span className="text-[11px] text-blue-100 block">SAT ISR ({activeFreqLabel})</span>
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
                <span className="text-[11px] text-blue-100 block">Employee IMSS</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    result.periodEmployeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Take-Home %</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatPercent((result.annualNet / result.annualGross) * 100)}
                </span>
              </div>
            </div>
          </div>

          {/* Active PPR Art. 151 Notice (ISR-Only Isolation & Statutory Cap Feedback) */}
          {result.rawRes.pprRequested > 0 && (
            <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 text-xs text-purple-900 dark:text-purple-200 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <Info className="w-4 h-4 shrink-0 text-purple-600 dark:text-purple-400" />
                <span>
                  Art. 151 LISR PPR Deduction Applied to ISR Only — Estimated Annual ISR Savings:{' '}
                  <span className="tabular-nums">
                    {formatCurrency(
                      result.rawRes.isrTaxSavingsFromPpr,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-purple-800/90 dark:text-purple-300/90 m-0 leading-relaxed">
                Deductible PPR applied to SAT ISR:{' '}
                <strong className="tabular-nums">
                  {formatCurrency(
                    result.rawRes.pprDeductibleForIsr,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </strong>{' '}
                (statutory cap: lesser of 10% of gross or 5 annual UMAs ={' '}
                <span className="tabular-nums">
                  {formatCurrency(
                    result.rawRes.pprStatutoryCap,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
                ). Per Mexican law, PPR never lowers Employee or Employer IMSS.
                {result.rawRes.pprWasCapped
                  ? ' Your entered PPR exceeds the Art. 151 cap, so only the capped amount reduces ISR.'
                  : ''}
              </p>
            </div>
          )}

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective ISR Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">SAT ISR as share of gross pay</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Employee Retention
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                ISR + IMSS{result.annualPreTaxDeductions > 0 ? ' + PPR contribution' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal ISR Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Applied to your next {METADATA.currency} earned
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (2026 MXN)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    [
                      'Metric',
                      `Per Period (${activeFreqLabel})`,
                      `Annualized (${METADATA.currency})`,
                    ],
                    [
                      'Contractual Gross Salary',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'Voluntary PPR Contribution (Art. 151)',
                      (result.rawRes.pprRequested / periodsPerYear).toFixed(2),
                      result.rawRes.pprRequested.toFixed(2),
                    ],
                    [
                      'ISR Deductible PPR (Capped at min 10% / 5 UMAs)',
                      (result.rawRes.pprDeductibleForIsr / periodsPerYear).toFixed(2),
                      result.rawRes.pprDeductibleForIsr.toFixed(2),
                    ],
                    [
                      'SAT ISR Income Tax (Anexo 8 RMF 2026)',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Employee IMSS (2.75%, 25 UMA Cap)',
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
                      'Employer IMSS + Infonavit (5%) + SAR (2%) (22.5%, 25 UMA Cap)',
                      (result.rawRes.employerImssInfonavitSar / periodsPerYear).toFixed(2),
                      result.rawRes.employerImssInfonavitSar.toFixed(2),
                    ],
                    [
                      'Employer State Payroll Tax ISN (3.0% Uncapped)',
                      (result.rawRes.employerIsn / periodsPerYear).toFixed(2),
                      result.rawRes.employerIsn.toFixed(2),
                    ],
                    [
                      'Total Employer Cost (CTC)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective ISR Rate (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '% Total Retention',
                    ],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => sanitizeCsvCell(v)).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `mexico-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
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

              {result.rawRes.pprRequested > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Voluntary PPR Contribution (Art. 151 LISR · ISR-Only Relief)
                  </span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums shrink-0">
                    −
                    {formatCurrency(
                      result.rawRes.pprRequested,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  SAT ISR Income Tax (Anexo 8 RMF 2026, Art. 152 LISR)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.rawRes.incomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  IMSS Cuotas Obreras (2.75%{' '}
                  {result.rawRes.isImssCapped
                    ? '· Capped at 25 UMAs = $1,069,866'
                    : '· 25 UMA Cap $1,069,866'}
                  )
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.rawRes.employeeSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs py-2 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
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

              {/* Employer Payroll Cost Breakdown */}
              <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Employer IMSS + Infonavit (5%) + SAR (2%) (22.5%
                      {result.rawRes.isImssCapped ? ', capped at 25 UMAs' : ''})
                    </span>
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                    +
                    {formatCurrency(
                      result.rawRes.employerImssInfonavitSar,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span className="pl-5">
                    State Payroll Tax — ISN (~3.0% benchmark on full uncapped gross)
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                    +
                    {formatCurrency(
                      result.rawRes.employerIsn,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                  <span>Total Employer Payroll Cost (CTC)</span>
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
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 SAT Anexo 8 Marginal Bracket Audit (Art. 152 LISR)
                </h3>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  ISR Taxable Base:{' '}
                  {formatCurrency(
                    result.rawRes.isrTaxableIncome,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Annual Income Bracket (MXN)</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">ISR in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/40 ${a.taxableAmountInBracket === 0 ? 'opacity-50' : ''
                          }`}
                      >
                        <td className="py-2 pr-2 font-semibold">Tier {a.bracketIndex}</td>
                        <td className="py-2 px-2 tabular-nums">
                          {formatCurrency(a.min, METADATA.currency, METADATA.symbol, 2)}
                          {' – '}
                          {a.max !== null
                            ? formatCurrency(a.max, METADATA.currency, METADATA.symbol, 2)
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

          {/* Visual Allocation Bar, 7-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateMexicoTax(candGross, parsedPreTax, taxYear);
              const tot = r.incomeTax + r.employeeSocial + r.pprRequested;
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
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px] leading-relaxed">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Client-Side Privacy Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Browser-Local Calculation:</strong> Your salary inputs are calculated directly in your browser using client-side JavaScript and are not submitted to a KivaroTools payroll database.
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
              Enter Gross Salary to Compute 2026 Mexico Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your MXN salary above—or pick a quick preset—to calculate 2026 SAT Anexo 8 ISR, 25-UMA IMSS, Art. 151 PPR tax relief, reverse net-to-gross targets, and total employer payroll cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>2026 SAT Anexo 8 ISR &amp; MX$117.31 UMA · Instant Browser Calculation</span>
          </div>
        </div>
      )}
    </div>
  );
}