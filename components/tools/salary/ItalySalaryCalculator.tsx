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
  Mail,
  AlertCircle,
  Info,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  IT_REGIONS,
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
   ITALY STATUTORY SALARY CALCULATOR ENGINE (2026 TAX YEAR)
   Authority: Agenzia delle Entrate & INPS (Legge di Bilancio 2026, Law No. 199/2025)
   Ruleset: IT-ADE-2026.2
   ========================================================================= */

export const IT_2026_CONSTANTS = {
  taxYear: '2026',
  inpsEmployeeRate: 0.0919,
  inpsSolidarityRate: 0.01, // +1% above €56,224 (total 10.19%)
  inpsSolidarityThreshold: 56224,
  inpsMassimaleCap: 122295, // 2026 INPS annual earnings ceiling (post-1996 workers)
  inpsEmployerBenchmarkRate: 0.3, // ~30.0% direct employer INPS (excl. TFR ~6.91% & INAIL)
  fondoPensioneDeductibleCap: 5300, // Raised from €5,164.57 to €5,300 effective 1 Jan 2026 (Law No. 199/2025)
  municipalSurtaxBenchmark: 0.008, // 0.80% Addizionale Comunale benchmark
  irpefNeutralizationThreshold: 200000, // €440 cut to 19% itemized deductions above €200,000
} as const;

export const METADATA = {
  code: 'IT',
  iso3: 'ITA',
  name: 'Italy',
  flag: '🇮🇹',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: '2026 Law No. 199/2025 IRPEF + INPS + Regional Tiers',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: true,
  defaultRegion: 'LOM',
  rulesetId: 'IT-ADE-2026.2',
  ruleVersion:
    'Legge di Bilancio 2026 (Law No. 199/2025): 33% IRPEF Middle Bracket, Cuneo Fiscale, €5,300 Fondo Pensione Cap & 2026 INPS Thresholds',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Agenzia delle Entrate & INPS',
  sources: [
    {
      authority: "Ministero dell'Economia e delle Finanze (MEF)",
      title: 'Main Measures of the 2026 Budget Law (Law No. 199/2025 — 33% IRPEF Bracket)',
      url: 'https://www.mef.gov.it/en/focus/Main-measures-of-the-2026-Budget-Law-00001/',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-30',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Agenzia delle Entrate — Riscossione',
      title: 'Legge 30 dicembre 2025, n. 199 (Legge di Bilancio 2026 — €5,300 Fondo Pensione Cap)',
      url: 'https://www.agenziaentrateriscossione.gov.it/export/.files/it/gruppo/LEGGE_199_2025.pdf',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-30',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Istituto Nazionale della Previdenza Sociale (INPS)',
      title: '2026 Employee Contribution Rates, €56,224 Solidarity Threshold & €122,295 Massimale',
      url: 'https://www.inps.it/',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-01-30',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Regione Piemonte / Regione Lazio',
      title: '2026 Addizionale Regionale IRPEF Progressive Brackets',
      url: 'https://www.regione.piemonte.it/web/temi/tributi/addizionali-regionali/addizionale-regionale-allirpef',
      sourceType: 'REGIONAL_AUTHORITY',
      publicationDate: '2026-01-15',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 IRPEF 3 progressive brackets: 23% up to €28,000, 33% from €28,001 to €50,000 (cut from 35% by Law No. 199/2025), and 43% above €50,000. Art. 13 TUIR employment tax credit (up to €1,955 + €65 bonus for €25k–€35k) and 2026 Taglio del Cuneo Fiscale (4.8%–7.1% tax-free cash bonus ≤€20,000; €1,000 IRPEF credit €20,001–€32,000 tapering to €0 at €40,000). Employee INPS: 9.19% (+1% solidarity above €56,224) capped at €122,295 massimale. Voluntary Fondo Pensione (Art. 10 TUIR) reduces Imponibile IRPEF only (up to €5,300/yr in 2026) and never reduces INPS. Progressive Addizionale Regionale (Lombardia, Lazio, Piemonte, Veneto, National Avg) + separate 0.80% Addizionale Comunale benchmark. Direct Employer INPS modeled at ~30.0% capped at €122,295.',
  knownExclusions: [
    '13th-month (Tredicesima) and 14th-month (Quattordicesima) CCNL contract installment splits — annual net pay is identical; divide Annual Net by 13 or 14 for per-installment estimates.',
    'Municipal Surtax Benchmark: Addizionale Comunale is modeled at a standard 0.80% benchmark rather than all ~7,900 individual Italian municipalities (Comuni).',
    'Employer TFR (~6.91% severance accrual) and sector-specific INAIL workplace insurance are excluded from the ~30.0% Direct Employer INPS benchmark.',
    'Regime Impatriati (50% inbound worker tax relief), Art. 12 family/dependent credits (detrazioni per figli/coniuge a carico), and 19% itemized deductions (including the €440 deduction neutralization above €200,000).',
    'Partita IVA / Regime Forfettario self-employed taxation and Trattamento Integrativo (ex Bonus Renzi) edge cases.',
  ],
  disclaimerNote:
    '2026 Agenzia delle Entrate IRPEF (Law No. 199/2025), Cuneo Fiscale, progressive Addizionali, and INPS statutory estimate for salaried employees (lavoro dipendente). For planning purposes only — not formal tax, accounting, or legal advice.',
  popular: true,
};

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Italy Salary Calculator — Tax Year Update Request'
)}&body=${encodeURIComponent(
  'Hi KivaroTools team,\n\nItaly has a new Legge di Bilancio / Agenzia delle Entrate tax year update for the Italy Salary Calculator (/finance/salary-calculator/italy). Please review and update the brackets/thresholds.\n\nDetails:\n'
)}`;

const REGIONAL_BRACKETS: Record<string, TaxBracket[]> = {
  // Lombardia (2026 official progressive tiers)
  LOM: [
    { min: 0, max: 15000, rate: 0.0123, baseTax: 0 },
    { min: 15000, max: 28000, rate: 0.0158, baseTax: 184.5 },
    { min: 28000, max: 50000, rate: 0.0172, baseTax: 389.9 },
    { min: 50000, max: null, rate: 0.0173, baseTax: 768.3 },
  ],
  // Lazio (2026 official PDF: 1.73% up to €28,000, 3.33% above €28,000)
  LAZ: [
    { min: 0, max: 28000, rate: 0.0173, baseTax: 0 },
    { min: 28000, max: null, rate: 0.0333, baseTax: 484.4 },
  ],
  // Piemonte (2026–2027 official Regione Piemonte Law: 1.62% / 2.68% / 3.31% / 3.33%)
  PIE: [
    { min: 0, max: 15000, rate: 0.0162, baseTax: 0 },
    { min: 15000, max: 28000, rate: 0.0268, baseTax: 243.0 },
    { min: 28000, max: 50000, rate: 0.0331, baseTax: 591.4 },
    { min: 50000, max: null, rate: 0.0333, baseTax: 1319.6 },
  ],
  // Veneto (2026 flat 1.23%)
  VEN: [{ min: 0, max: null, rate: 0.0123, baseTax: 0 }],
  // National Average Benchmark (1.73% flat)
  GEN: [{ min: 0, max: null, rate: 0.0173, baseTax: 0 }],
};

export interface ItalyTaxBreakdown {
  imponibileIrpef: number;
  grossIrpef: number;
  detrazioneArt13: number;
  cuneoIrpefCredit: number;
  cuneoCashBonus: number;
  incomeTax: number; // Net National IRPEF (after Art. 13 & Cuneo IRPEF credit)
  regionalTax: number; // Addizionale Regionale ONLY
  municipalTax: number; // Addizionale Comunale (0.80% benchmark) ONLY
  employeeSocial: number; // INPS Employee (on full contractual RAL, never reduced by Fondo Pensione)
  employerSocial: number; // INPS Employer (~30% on full contractual RAL, capped at €122,295)
  deductibleFondoPensione: number; // Art. 10 TUIR capped at €5,300
  nonDeductibleFondoPensione: number; // Amount entered above €5,300 cap
  audits: TaxBracketAudit[];
  marginalRate: number;
  above200kNeutralization: boolean;
}

/**
 * Pure 2026 Italy Statutory Payroll & Tax Engine (Law No. 199/2025)
 * @param annualGross Contractual gross annual salary (RAL) in EUR
 * @param region Region code ('LOM' | 'LAZ' | 'PIE' | 'VEN' | 'GEN')
 * @param _taxYear Active tax year ('2026')
 * @param fondoPensioneAnnual Voluntary Previdenza Complementare contribution (EUR/yr)
 */
export function calculateItalyTax(
  annualGross: number,
  region = 'LOM',
  _taxYear = '2026',
  fondoPensioneAnnual = 0
): ItalyTaxBreakdown {
  void _taxYear;

  const safeGross = Math.max(0, annualGross);
  const safePension = Math.max(0, Math.min(safeGross, fondoPensioneAnnual));

  // 1. INPS Employee & Employer Contributions — ALWAYS calculated on contractual RAL (never reduced by Fondo Pensione)
  const inpsLiableGross = Math.min(safeGross, IT_2026_CONSTANTS.inpsMassimaleCap);
  let employeeSocial = 0;
  if (inpsLiableGross <= IT_2026_CONSTANTS.inpsSolidarityThreshold) {
    employeeSocial = inpsLiableGross * IT_2026_CONSTANTS.inpsEmployeeRate;
  } else {
    employeeSocial =
      IT_2026_CONSTANTS.inpsSolidarityThreshold * IT_2026_CONSTANTS.inpsEmployeeRate +
      (inpsLiableGross - IT_2026_CONSTANTS.inpsSolidarityThreshold) *
      (IT_2026_CONSTANTS.inpsEmployeeRate + IT_2026_CONSTANTS.inpsSolidarityRate);
  }

  const employerSocial = inpsLiableGross * IT_2026_CONSTANTS.inpsEmployerBenchmarkRate;

  // 2. Art. 10 TUIR Fondo Pensione (2026 cap €5,300/yr) — reduces Imponibile IRPEF ONLY
  const incomeAfterInps = Math.max(0, safeGross - employeeSocial);
  const deductibleFondoPensione = Math.min(
    safePension,
    IT_2026_CONSTANTS.fondoPensioneDeductibleCap,
    incomeAfterInps
  );
  const nonDeductibleFondoPensione = Math.max(0, safePension - deductibleFondoPensione);

  const imponibileIrpef = Math.max(0, incomeAfterInps - deductibleFondoPensione);

  // 3. 2026 IRPEF 3 Scaglioni (Law No. 199/2025: 23% / 33% / 43%)
  const itIrpefBrackets: TaxBracket[] = [
    { min: 0, max: 28000, rate: 0.23, baseTax: 0 },
    { min: 28000, max: 50000, rate: 0.33, baseTax: 6440 },
    { min: 50000, max: null, rate: 0.43, baseTax: 13700 },
  ];

  const {
    totalTax: grossIrpef,
    audits,
    marginalRate: irpefMarginalRate,
  } = calculateProgressiveTax(imponibileIrpef, itIrpefBrackets);

  // 4. Art. 13 TUIR Detrazione da Lavoro Dipendente (2026, including +€65 bonus for €25k–€35k)
  let detrazioneArt13 = 0;
  if (imponibileIrpef > 0) {
    if (imponibileIrpef <= 15000) {
      detrazioneArt13 = 1955;
    } else if (imponibileIrpef <= 28000) {
      detrazioneArt13 = 1910 + 1190 * ((28000 - imponibileIrpef) / 13000);
    } else if (imponibileIrpef <= 50000) {
      detrazioneArt13 = 1910 * ((50000 - imponibileIrpef) / 22000);
    }
    if (imponibileIrpef > 25000 && imponibileIrpef <= 35000) {
      detrazioneArt13 += 65;
    }
  }

  // 5. 2026 Taglio del Cuneo Fiscale (Cash bonus ≤ €20,000; IRPEF tax credit €20,001–€40,000)
  let cuneoCashBonus = 0;
  let cuneoIrpefCredit = 0;
  if (imponibileIrpef > 0) {
    if (imponibileIrpef <= 8500) {
      cuneoCashBonus = imponibileIrpef * 0.071;
    } else if (imponibileIrpef <= 15000) {
      cuneoCashBonus = imponibileIrpef * 0.053;
    } else if (imponibileIrpef <= 20000) {
      cuneoCashBonus = imponibileIrpef * 0.048;
    } else if (imponibileIrpef <= 32000) {
      cuneoIrpefCredit = 1000;
    } else if (imponibileIrpef <= 40000) {
      cuneoIrpefCredit = 1000 * ((40000 - imponibileIrpef) / 8000);
    }
  }

  // Net National IRPEF cannot go below €0
  const incomeTax = Math.max(0, grossIrpef - detrazioneArt13 - cuneoIrpefCredit);

  // 6. Progressive Addizionale Regionale & Separate 0.80% Addizionale Comunale
  // Statutory rule: Addizionali are due only when net national IRPEF > €0
  const regBrackets = REGIONAL_BRACKETS[region] ?? REGIONAL_BRACKETS.LOM;
  const regCalc = calculateProgressiveTax(imponibileIrpef, regBrackets);
  const regionalTax = incomeTax > 0 ? regCalc.totalTax : 0;
  const municipalTax =
    incomeTax > 0 ? imponibileIrpef * IT_2026_CONSTANTS.municipalSurtaxBenchmark : 0;

  const combinedMarginalRate =
    imponibileIrpef > 0
      ? irpefMarginalRate +
      (incomeTax > 0 ? regCalc.marginalRate + IT_2026_CONSTANTS.municipalSurtaxBenchmark * 100 : 0)
      : 0;

  return {
    imponibileIrpef,
    grossIrpef,
    detrazioneArt13,
    cuneoIrpefCredit,
    cuneoCashBonus,
    incomeTax,
    regionalTax,
    municipalTax,
    employeeSocial,
    employerSocial,
    deductibleFondoPensione,
    nonDeductibleFondoPensione,
    audits,
    marginalRate: combinedMarginalRate,
    above200kNeutralization: imponibileIrpef > IT_2026_CONSTANTS.irpefNeutralizationThreshold,
  };
}

function parseNonNegativeInput(raw: string): { value: number; wasNegative: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, wasNegative: false };
  const hasLeadingMinus = trimmed.startsWith('-');
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  if (!cleaned) return { value: 0, wasNegative: hasLeadingMinus };
  const val = parseFloat(cleaned);
  if (!isFinite(val) || isNaN(val) || val < 0) return { value: 0, wasNegative: true };
  if (hasLeadingMinus) return { value: 0, wasNegative: true };
  return { value: val, wasNegative: false };
}

export default function ItalySalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [region, setRegion] = useState<string>(METADATA.defaultRegion);
  const [negativeWarning, setNegativeWarning] = useState<boolean>(false);

  const parsedGross = useMemo(() => {
    return parseNonNegativeInput(grossSalaryInput).value;
  }, [grossSalaryInput]);

  const parsedPreTax = useMemo(() => {
    return parseNonNegativeInput(preTaxDeductionInput).value;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const handleGrossChange = (raw: string) => {
    if (raw.includes('-')) {
      setNegativeWarning(true);
      setGrossSalaryInput('');
      return;
    }
    setNegativeWarning(false);
    setGrossSalaryInput(raw);
  };

  const handlePreTaxChange = (raw: string) => {
    if (raw.includes('-')) {
      setPreTaxDeductionInput('');
      return;
    }
    setPreTaxDeductionInput(raw);
  };

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const actualPensionContribution = Math.min(annualGross, parsedPreTax);
    const res = calculateItalyTax(annualGross, region, taxYear, actualPensionContribution);

    const annualIncomeTax = res.incomeTax + res.regionalTax + res.municipalTax;
    const annualEmployeeSocial = res.employeeSocial;
    // Net cash spendable = Gross - Total Income Tax - Employee INPS - Pension Contribution + Cuneo Tax-Free Cash Bonus
    const annualTotalDeductions = Math.max(
      0,
      annualIncomeTax + annualEmployeeSocial + actualPensionContribution - res.cuneoCashBonus
    );
    const annualNet = Math.max(
      0,
      annualGross - annualIncomeTax - annualEmployeeSocial - actualPensionContribution + res.cuneoCashBonus
    );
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
      annualPreTaxDeductions: actualPensionContribution,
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
  }, [annualGross, periodsPerYear, taxYear, region, parsedPreTax]);

  const selectedRegionLabel = useMemo(() => {
    const found = IT_REGIONS.find((r) => r.code === region);
    return found ? found.name.split('(')[0].trim() : region;
  }, [region]);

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
          <span className="text-4xl select-none" role="img" aria-label="Italy Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Italy Salary Calculator {taxYear} (RAL to Net EUR)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Tax Year {taxYear}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                <span>Law No. 199/2025 · 33% IRPEF</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate 2026 Italian net take-home pay (RAL to netto) in EUR with 23/33/43% IRPEF, 2026 Cuneo Fiscale, 9.19% INPS (€122,295 ceiling), progressive regional surtaxes, IRPEF-only Fondo Pensione (€5,300 cap), reverse net-to-gross solver, and ~30% employer INPS cost.
            </p>
          </div>
        </div>

        {/* Compact Tax-Year & Email Update Notice */}
        <div
          role="note"
          aria-label="Italy Tax Year Update Notice"
          className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
        >
          <CalendarClock
            className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Tax Year ({taxYear}):</strong>{' '}
            Italy&apos;s IRPEF &amp; INPS rules reset <strong>1 January</strong> with each annual Legge di Bilancio (currently updated for <strong>2026 Law No. 199/2025</strong> — 33% middle IRPEF bracket, €56,224/€122,295 INPS caps &amp; €5,300 Fondo Pensione limit). If the tax year has changed and we haven&apos;t updated it yet, please{' '}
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
              {taxYear} (Active)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Last Verified</span>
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
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Gross Salary / RAL ({METADATA.currency})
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
                placeholder="e.g. 50,000"
                aria-describedby={negativeWarning ? `${formId}-neg-warn` : undefined}
                className={`w-full ${METADATA.symbol.length > 2 ? 'pl-14' : 'pl-11'
                  } pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums`}
              />
            </div>
            {negativeWarning && (
              <p
                id={`${formId}-neg-warn`}
                role="alert"
                className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Negative salary values are not allowed. Enter a positive EUR amount.</span>
              </p>
            )}
          </div>

          {/* Active Tax Year (Current Year Only — 2026) */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-year`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Tax Year
            </label>
            <select
              id={`${formId}-year`}
              value={taxYear}
              onChange={() => { }}
              aria-label="Active Tax Year 2026"
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="2026">2026 (Current — Law 199/2025)</option>
            </select>
          </div>

          {/* Region */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-region`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Regione (Addizionale Regionale)
            </label>
            <select
              id={`${formId}-region`}
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {IT_REGIONS.map((r) => (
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
            Pay Frequency
          </span>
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
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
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

        {/* Quick Salary Presets & Collapsible Fondo Pensione Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '€28,000 / yr', amount: '28000', freq: 'annual' },
            { label: '€38,000 / yr', amount: '38000', freq: 'annual' },
            { label: '€50,000 / yr', amount: '50000', freq: 'annual' },
            { label: '€75,000 / yr', amount: '75000', freq: 'annual' },
            { label: '€2,800 / mo', amount: '2800', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setNegativeWarning(false);
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual Fondo Pensione (Previdenza Complementare — Max €5,300 in 2026)"
          preTaxDeductionHint="Under 2026 Law No. 199/2025 (Art. 10 TUIR), voluntary Fondo Pensione contributions are deductible from Imponibile IRPEF up to €5,300/year (raised from €5,164.57 pre-2026). INPS contributions are never reduced by Fondo Pensione."
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100 block">
                  Estimated Take-Home Pay ({frequency})
                </span>
                <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums mt-1 break-words">
                  {formatCurrency(
                    result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right min-w-0 shrink-0">
                <span className="text-xs text-blue-100 block">Annual Net Salary</span>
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
                <span className="text-[11px] text-blue-100 block">IRPEF + Addizionali</span>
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
                <span className="text-[11px] text-blue-100 block">INPS Employee</span>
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

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Net IRPEF + Regional + Municipal share of RAL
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
                Taxes + INPS + pension (net of Cuneo bonus)
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Combined Marginal Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                IRPEF + {selectedRegionLabel} + 0.80% Municipal
              </p>
            </div>
          </div>

          {/* Cap / High-Income Advisories */}
          {result.rawRes.nonDeductibleFondoPensione > 0 && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="m-0">
                <strong>Fondo Pensione 2026 Cap Applied:</strong> Only{' '}
                <strong>
                  {formatCurrency(
                    result.rawRes.deductibleFondoPensione,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </strong>{' '}
                reduces your Imponibile IRPEF (2026 Law No. 199/2025 ceiling: €5,300/yr). The excess{' '}
                <strong>
                  {formatCurrency(
                    result.rawRes.nonDeductibleFondoPensione,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </strong>{' '}
                is treated as a non-deductible contribution.
              </p>
            </div>
          )}

          {result.rawRes.above200kNeutralization && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
              <p className="m-0">
                <strong>Over €200,000 IRPEF Neutralization Note:</strong> Under 2026 Law No. 199/2025,
                taxpayers with total income above €200,000 have their 19% itemized tax deductions
                (excluding healthcare expenses) reduced by €440, neutralizing the 35%→33% middle-bracket
                saving on annual tax filing.
              </p>
            </div>
          )}

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger ({taxYear})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    [
                      'Metric',
                      'Per Period (' + frequency + ')',
                      'Annualized (' + METADATA.currency + ')',
                    ],
                    [
                      'Contractual Gross Salary (RAL)',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'Employee INPS Contributions',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
                    ],
                    [
                      'Deductible Fondo Pensione (IRPEF-only)',
                      (result.rawRes.deductibleFondoPensione / periodsPerYear).toFixed(2),
                      result.rawRes.deductibleFondoPensione.toFixed(2),
                    ],
                    [
                      'Imponibile IRPEF (Taxable Base)',
                      (result.rawRes.imponibileIrpef / periodsPerYear).toFixed(2),
                      result.rawRes.imponibileIrpef.toFixed(2),
                    ],
                    [
                      'Net National IRPEF (after Art. 13 & Cuneo)',
                      (result.rawRes.incomeTax / periodsPerYear).toFixed(2),
                      result.rawRes.incomeTax.toFixed(2),
                    ],
                    [
                      'Addizionale Regionale (' + region + ')',
                      (result.rawRes.regionalTax / periodsPerYear).toFixed(2),
                      result.rawRes.regionalTax.toFixed(2),
                    ],
                    [
                      'Addizionale Comunale (0.80% Benchmark)',
                      (result.rawRes.municipalTax / periodsPerYear).toFixed(2),
                      result.rawRes.municipalTax.toFixed(2),
                    ],
                    [
                      'Cuneo Fiscale Tax-Free Cash Bonus',
                      (result.rawRes.cuneoCashBonus / periodsPerYear).toFixed(2),
                      result.rawRes.cuneoCashBonus.toFixed(2),
                    ],
                    [
                      'Net Take-Home Pay',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Direct Employer INPS (~30% excl. TFR/INAIL)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Employer Payroll Cost (ex-TFR/INAIL)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective Tax Rate (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '%',
                    ],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download =
                    String(METADATA.name || 'italy').toLowerCase().replace(/\s+/g, '-') +
                    '-payslip-' +
                    taxYear +
                    '.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary (RAL)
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

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Contributi INPS Lavoratore (9.19%
                  {result.annualGross > IT_2026_CONSTANTS.inpsSolidarityThreshold
                    ? ' + 1% > €56,224'
                    : ''}
                  {result.annualGross > IT_2026_CONSTANTS.inpsMassimaleCap
                    ? ', capped at €122,295'
                    : ''}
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

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Fondo Pensione Contribution (IRPEF-only relief up to €5,300)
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

              <div className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300">
                <span className="font-semibold">Imponibile IRPEF (Taxable Income Base)</span>
                <span className="font-bold tabular-nums shrink-0">
                  {formatCurrency(
                    result.rawRes.imponibileIrpef,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  IRPEF Nazionale Netta (23/33/43% − Art. 13 Detrazione
                  {result.rawRes.cuneoIrpefCredit > 0
                    ? ` − €${result.rawRes.cuneoIrpefCredit.toFixed(2)} Cuneo Credit`
                    : ''}
                  )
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

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Addizionale Regionale ({selectedRegionLabel})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.rawRes.regionalTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Addizionale Comunale (0.80% Standard Benchmark)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −
                  {formatCurrency(
                    result.rawRes.municipalTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.cuneoCashBonus > 0 && (
                <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    + Taglio del Cuneo Fiscale (Tax-Free Cash Bonus ≤ €20,000)
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                    +
                    {formatCurrency(
                      result.rawRes.cuneoCashBonus,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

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

              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Direct Employer INPS (~30.0% capped at €122,295 — excl. TFR &amp; INAIL)</span>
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
                    <span>Total Employer Payroll Cost (ex-TFR &amp; INAIL)</span>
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

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 IRPEF Marginal Bracket Audit (Pre-Credits)
                </h3>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Art. 13 Credit:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    −
                    {formatCurrency(
                      result.rawRes.detrazioneArt13,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </strong>
                  {result.rawRes.cuneoIrpefCredit > 0 && (
                    <>
                      {' · '}Cuneo Credit:{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        −
                        {formatCurrency(
                          result.rawRes.cuneoIrpefCredit,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </strong>
                    </>
                  )}
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Imponibile IRPEF Bracket</th>
                      <th className="py-2 px-2">2026 Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Gross IRPEF</th>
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

          {/* Visual Allocation Bar, Multi-Period Matrix, Copy/Print/CSV & Reverse Net-to-Gross Solver */}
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
              const actualPension = Math.min(candGross, parsedPreTax);
              const r = calculateItalyTax(candGross, region, taxYear, actualPension);
              const tax = r.incomeTax + r.regionalTax + r.municipalTax;
              const tot = Math.max(0, tax + r.employeeSocial + actualPension - r.cuneoCashBonus);
              const net = Math.max(
                0,
                candGross - tax - r.employeeSocial - actualPension + r.cuneoCashBonus
              );
              return {
                annualNet: net,
                annualIncomeTax: tax,
                annualEmployeeSocial: r.employeeSocial,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSocial,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round((reqAnnual / periodsPerYear) * 100) / 100;
              setNegativeWarning(false);
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Local Processing Notice (Code-Verified) */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Calculation:</strong> All Italy salary, IRPEF, INPS, and CSV payslip
              calculations run directly in your browser without sending your salary figures to our
              servers.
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
              Enter Gross Salary (RAL) to Compute 2026 Net Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual pay or tap a quick preset above to see 2026 IRPEF (23/33/43%),
              Cuneo Fiscale, INPS, regional/municipal surtaxes, reverse net-to-gross RAL solver, and
              employer INPS cost.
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