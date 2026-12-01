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
  AlertTriangle,
  ArrowLeftRight,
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
   NETHERLANDS STATUTORY SALARY CALCULATOR ENGINE — TAX YEAR 2026
   Official Authority: Belastingdienst (Tax and Customs Administration)
   Governing Law: Belastingplan 2026 (1 January 2026 – 31 December 2026)
   Ruleset: NL-BELASTING-2026.2
   - Box 1 (Under AOW age, incl. 27.65% Volksverzekeringen):
     35.75% up to €38,883 | 37.56% (€38,883–€78,426) | 49.50% above €78,426
   - Algemene Heffingskorting (AHK): max €3,115; 6.398% phase-out above €29,736; €0 at €78,427+
   - Arbeidskorting: 8.324% to €11,965; €996 + 31.009% to €25,845;
     €5,300 + 1.950% to €45,592; €5,685 − 6.510% to €132,920; €0 at €132,921+
   - 30% Ruling (30%-regeling): €262,000 WNT cap (max €78,600 tax-free);
     2026 taxable salary floor €48,013 (standard) / €36,497 (under-30 Master's)
   - Employer Social Insurance (Table 9 & Table 12, permanent contract / standard
     employer benchmark excl. variable Whk): Zvw 6.10% + AWf low 2.74% + Aof high
     7.63% + Wko 0.50% = 16.97% capped at €79,409 Maximum Premieloon
   ========================================================================= */

export type Ruling30Tier = 'standard' | 'under30_masters';
export type Ruling30Status = 'disabled' | 'below_floor' | 'partial_floor' | 'full' | 'capped_wnt';
export type CalculatorMode = 'gross_to_net' | 'net_to_gross';

export const NL_2026_CONSTANTS = {
  taxYear: '2026',
  box1Bracket1Max: 38883,
  box1Bracket1Rate: 0.3575,
  box1Bracket2Max: 78426,
  box1Bracket2Rate: 0.3756,
  box1Bracket3Rate: 0.495,
  ahkMax: 3115,
  ahkPhaseOutStart: 29736,
  ahkPhaseOutRate: 0.06398,
  ahkZeroThreshold: 78426,
  akTier1Max: 11965,
  akTier1Rate: 0.08324,
  akTier2Max: 25845,
  akTier2Base: 996,
  akTier2Rate: 0.31009,
  akTier3Max: 45592,
  akTier3Base: 5300,
  akTier3Rate: 0.0195,
  akTier4Max: 132920,
  akMax: 5685,
  akPhaseOutRate: 0.0651,
  ruling30Rate: 0.3,
  ruling30WntCap: 262000,
  ruling30MaxAllowance: 78600,
  ruling30FloorStandard: 48013,
  ruling30FloorUnder30Masters: 36497,
  maxPremieloon: 79409,
  employerZvwRate: 0.061,
  employerAwfLowRate: 0.0274,
  employerAofHighRate: 0.0763,
  employerWkoRate: 0.005,
  employerTotalRate: 0.1697,
} as const;

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Tax Year Update Request — Netherlands Salary Calculator'
)}&body=${encodeURIComponent(
  'Hi KivaroTools team,\n\nThe Netherlands tax year has changed and the Netherlands Salary Calculator still shows 2026 Belastingdienst rates. Please update it to the latest tax year.\n'
)}`;

export const METADATA = {
  code: 'NL',
  iso3: 'NLD',
  name: 'Netherlands',
  flag: '🇳🇱',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'NL-BELASTING-2026.2',
  ruleVersion: 'Belastingdienst Box 1 (Belastingplan 2026), AHK, Arbeidskorting & €79,409 Premieloon',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Belastingdienst (Tax and Customs Administration)',
  sources: [
    {
      authority: 'Belastingdienst',
      title: 'Box 1 tarieven, Tabel Algemene Heffingskorting 2026 & Tabel Arbeidskorting 2026',
      url: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/boxen_en_tarieven/box_1/box_1',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-16',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Belastingdienst',
      title: 'Table 9 & Table 12: Employed Persons Insurance Contributions & Zvw 2026',
      url: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontenten/belastingdienst/business/payroll_taxes/you_are_not_established_in_the_netherlands_are_you_required_to_withhold_payroll_taxes/when_you_are_going_to_withhold_payroll_taxes/calculating_payroll_taxes/rates/rates-2026/table-9-employed-persons-insurance-scheme-contributrions-2026',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2025-12-16',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 Belastingdienst Box 1 (under AOW age): 35.75% up to €38,883 (incl. 27.65% Volksverzekeringen), 37.56% to €78,426, and 49.50% above €78,426. Algemene Heffingskorting (AHK max €3,115) and Arbeidskorting (max €5,685). Optional 30% ruling with €48,013 / €36,497 floors and €262,000 WNT cap. Pre-tax occupational Pensioenpremie. Employer Werknemersverzekeringen + Zvw benchmark (16.97% excl. variable Whk) capped at €79,409 Maximum Premieloon.',
  knownExclusions: [
    '8% Statutory Holiday Allowance (Vakantiegeld) separate May payout split (assumed included in total annual gross)',
    'AOW pension-age reduced Box 1 bracket 1 rate (17.85%) and adjusted AOW tax credits',
    'Box 2 (substantial interest), Box 3 (savings & investments), and ZZP / self-employed deductions',
    'Private Lijfrente annuities, mortgage interest deduction (Hypotheekrenteaftrek), Zorgtoeslag, and Huurtoeslag',
    'Employer-specific differentiated Whk (Return-to-Work Fund) rate and flexible-contract high AWf rate (7.74%)',
  ],
  disclaimerNote:
    '2026 Belastingdienst Box 1 progressive rates, AHK, Arbeidskorting, 30% ruling guardrails, and €79,409 Premieloon cap. Annualized take-home estimate for salaried employees under AOW age.',
  popular: true,
};

export interface NetherlandsTaxBreakdown {
  taxableWage: number;
  grossBox1Tax: number;
  ahk: number;
  arbeidskorting: number;
  totalCredits: number;
  ruling30TaxFree: number;
  ruling30Floor: number;
  ruling30Status: Ruling30Status;
  incomeTax: number;
  employeeSocial: number;
  employerSocial: number;
  employerZvw: number;
  employerAwf: number;
  employerAof: number;
  employerWko: number;
  employerPremieloonBase: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

export function calculateNetherlandsTax(
  grossAfterPreTaxAnnual: number,
  ruling30 = false,
  _taxYear = '2026',
  ruling30Tier: Ruling30Tier = 'standard'
): NetherlandsTaxBreakdown {
  void _taxYear;
  const safeGross = Math.max(0, grossAfterPreTaxAnnual);

  const ruling30Floor =
    ruling30Tier === 'under30_masters'
      ? NL_2026_CONSTANTS.ruling30FloorUnder30Masters
      : NL_2026_CONSTANTS.ruling30FloorStandard;

  let ruling30TaxFree = 0;
  let ruling30Status: Ruling30Status = 'disabled';

  if (ruling30 && safeGross > 0) {
    if (safeGross <= ruling30Floor) {
      ruling30TaxFree = 0;
      ruling30Status = 'below_floor';
    } else {
      const cappedBase = Math.min(safeGross, NL_2026_CONSTANTS.ruling30WntCap);
      const maxStatutoryAllowance = cappedBase * NL_2026_CONSTANTS.ruling30Rate;
      const maxAllowanceAboveFloor = safeGross - ruling30Floor;

      if (maxAllowanceAboveFloor < maxStatutoryAllowance) {
        ruling30TaxFree = maxAllowanceAboveFloor;
        ruling30Status = 'partial_floor';
      } else {
        ruling30TaxFree = maxStatutoryAllowance;
        ruling30Status = safeGross > NL_2026_CONSTANTS.ruling30WntCap ? 'capped_wnt' : 'full';
      }
    }
  }

  const taxableWage = Math.max(0, safeGross - ruling30TaxFree);

  // Belastingdienst 2026 Box 1 Brackets (Under AOW age)
  const nlBox1Brackets: TaxBracket[] = [
    {
      min: 0,
      max: NL_2026_CONSTANTS.box1Bracket1Max,
      rate: NL_2026_CONSTANTS.box1Bracket1Rate,
      baseTax: 0,
    },
    {
      min: NL_2026_CONSTANTS.box1Bracket1Max,
      max: NL_2026_CONSTANTS.box1Bracket2Max,
      rate: NL_2026_CONSTANTS.box1Bracket2Rate,
      baseTax: NL_2026_CONSTANTS.box1Bracket1Max * NL_2026_CONSTANTS.box1Bracket1Rate,
    },
    {
      min: NL_2026_CONSTANTS.box1Bracket2Max,
      max: null,
      rate: NL_2026_CONSTANTS.box1Bracket3Rate,
      baseTax:
        NL_2026_CONSTANTS.box1Bracket1Max * NL_2026_CONSTANTS.box1Bracket1Rate +
        (NL_2026_CONSTANTS.box1Bracket2Max - NL_2026_CONSTANTS.box1Bracket1Max) *
        NL_2026_CONSTANTS.box1Bracket2Rate,
    },
  ];

  const { totalTax: grossBox1Tax, audits, marginalRate } = calculateProgressiveTax(
    taxableWage,
    nlBox1Brackets
  );

  // Algemene Heffingskorting (AHK) 2026 — Below AOW age
  let ahk = 0;
  if (taxableWage <= 0) {
    ahk = 0;
  } else if (taxableWage <= NL_2026_CONSTANTS.ahkPhaseOutStart) {
    ahk = NL_2026_CONSTANTS.ahkMax;
  } else if (taxableWage <= NL_2026_CONSTANTS.ahkZeroThreshold) {
    ahk = Math.max(
      0,
      NL_2026_CONSTANTS.ahkMax -
      (taxableWage - NL_2026_CONSTANTS.ahkPhaseOutStart) * NL_2026_CONSTANTS.ahkPhaseOutRate
    );
  } else {
    ahk = 0;
  }

  // Arbeidskorting (Labour Tax Credit) 2026 — Below AOW age
  let arbeidskorting = 0;
  if (taxableWage <= 0) {
    arbeidskorting = 0;
  } else if (taxableWage <= NL_2026_CONSTANTS.akTier1Max) {
    arbeidskorting = taxableWage * NL_2026_CONSTANTS.akTier1Rate;
  } else if (taxableWage <= NL_2026_CONSTANTS.akTier2Max) {
    arbeidskorting =
      NL_2026_CONSTANTS.akTier2Base +
      (taxableWage - NL_2026_CONSTANTS.akTier1Max) * NL_2026_CONSTANTS.akTier2Rate;
  } else if (taxableWage <= NL_2026_CONSTANTS.akTier3Max) {
    arbeidskorting =
      NL_2026_CONSTANTS.akTier3Base +
      (taxableWage - NL_2026_CONSTANTS.akTier2Max) * NL_2026_CONSTANTS.akTier3Rate;
  } else if (taxableWage <= NL_2026_CONSTANTS.akTier4Max) {
    arbeidskorting = Math.max(
      0,
      NL_2026_CONSTANTS.akMax -
      (taxableWage - NL_2026_CONSTANTS.akTier3Max) * NL_2026_CONSTANTS.akPhaseOutRate
    );
  } else {
    arbeidskorting = 0;
  }

  const totalCredits = Math.min(grossBox1Tax, ahk + arbeidskorting);
  const incomeTax = Math.max(0, grossBox1Tax - totalCredits);

  // Employee national insurance (Volksverzekeringen: AOW/Anw/Wlz) is integrated into Box 1 Bracket 1.
  const employeeSocial = 0;

  // Employer Social Insurance (Table 9 & Table 12, 2026) capped at €79,409 Maximum Premieloon
  // Occupational Pensioenpremie reduces SV-loon; 30% tax-free allowance is excluded from SV-loon.
  const employerPremieloonBase = Math.min(taxableWage, NL_2026_CONSTANTS.maxPremieloon);
  const employerZvw = employerPremieloonBase * NL_2026_CONSTANTS.employerZvwRate;
  const employerAwf = employerPremieloonBase * NL_2026_CONSTANTS.employerAwfLowRate;
  const employerAof = employerPremieloonBase * NL_2026_CONSTANTS.employerAofHighRate;
  const employerWko = employerPremieloonBase * NL_2026_CONSTANTS.employerWkoRate;
  const employerSocial = employerZvw + employerAwf + employerAof + employerWko;

  return {
    taxableWage,
    grossBox1Tax,
    ahk,
    arbeidskorting,
    totalCredits,
    ruling30TaxFree,
    ruling30Floor,
    ruling30Status,
    incomeTax,
    employeeSocial,
    employerSocial,
    employerZvw,
    employerAwf,
    employerAof,
    employerWko,
    employerPremieloonBase,
    audits,
    marginalRate,
  };
}

/**
 * 60-iteration binary search solving required Annual Gross EUR for a target Annual Net EUR.
 */
export function solveGrossFromTargetNet(
  targetAnnualNet: number,
  annualPreTaxPension: number,
  ruling30: boolean,
  ruling30Tier: Ruling30Tier
): number {
  if (targetAnnualNet <= 0) return 0;
  let low = targetAnnualNet;
  let high = Math.max(targetAnnualNet * 2.4 + annualPreTaxPension * 2, 10000);

  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    const effPre = Math.min(mid, annualPreTaxPension);
    const r = calculateNetherlandsTax(Math.max(0, mid - effPre), ruling30, '2026', ruling30Tier);
    const net = Math.max(0, mid - r.incomeTax - r.employeeSocial - effPre);
    if (net < targetAnnualNet) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}

function sanitizePositiveDecimalInput(raw: string): { value: string; rejectedNegative: boolean } {
  const rejectedNegative = raw.includes('-');
  const stripped = raw.replace(/[^0-9.]/g, '');
  const parts = stripped.split('.');
  const clean = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : stripped;
  return { value: clean, rejectedNegative };
}

export default function NetherlandsSalaryCalculator() {
  const formId = useId();

  // Mode: Gross-to-Net (default) or Reverse Net-to-Gross
  const [mode, setMode] = useState<CalculatorMode>('gross_to_net');

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [targetNetInput, setTargetNetInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [ruling30, setRuling30] = useState<boolean>(false);
  const [ruling30Tier, setRuling30Tier] = useState<Ruling30Tier>('standard');
  const [inputWarning, setInputWarning] = useState<string>('');

  const taxYear = METADATA.defaultTaxYear;

  const parsedGross = useMemo(() => {
    const val = parseFloat(grossSalaryInput);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedTargetNet = useMemo(() => {
    const val = parseFloat(targetNetInput);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [targetNetInput]);

  const parsedPreTax = useMemo(() => {
    const val = parseFloat(preTaxDeductionInput);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;

  const annualGross = useMemo(() => {
    if (mode === 'net_to_gross') {
      const targetAnnualNet = parsedTargetNet * periodsPerYear;
      if (targetAnnualNet <= 0) return 0;
      return solveGrossFromTargetNet(targetAnnualNet, parsedPreTax, ruling30, ruling30Tier);
    }
    return parsedGross * periodsPerYear;
  }, [mode, parsedGross, parsedTargetNet, periodsPerYear, parsedPreTax, ruling30, ruling30Tier]);

  const result = useMemo(() => {
    if (annualGross <= 0) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateNetherlandsTax(taxableGrossAfterPreTax, ruling30, taxYear, ruling30Tier);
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
  }, [annualGross, periodsPerYear, taxYear, ruling30, ruling30Tier, parsedPreTax]);

  const handleGrossChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setGrossSalaryInput(value);
    setInputWarning(rejectedNegative ? 'Negative salary values are not allowed. Enter 0 or a positive EUR amount.' : '');
  };

  const handleTargetNetChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setTargetNetInput(value);
    setInputWarning(rejectedNegative ? 'Negative target net values are not allowed. Enter 0 or a positive EUR amount.' : '');
  };

  const handlePreTaxChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setPreTaxDeductionInput(value);
    if (rejectedNegative) {
      setInputWarning('Pension deduction must be 0 or a positive annual EUR amount.');
    }
  };

  const handleFrequencyChange = (nextFreq: PayFrequency) => {
    if (nextFreq === frequency) return;
    const currentPeriods = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
    const nextPeriods = FREQUENCY_FACTORS[nextFreq]?.periodsPerYear || 1;
    if (mode === 'gross_to_net' && parsedGross > 0) {
      const converted = (parsedGross * currentPeriods) / nextPeriods;
      setGrossSalaryInput(String(Math.round(converted * 100) / 100));
    } else if (mode === 'net_to_gross' && parsedTargetNet > 0) {
      const converted = (parsedTargetNet * currentPeriods) / nextPeriods;
      setTargetNetInput(String(Math.round(converted * 100) / 100));
    }
    setFrequency(nextFreq);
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

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Netherlands Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                Netherlands Salary Calculator 2026
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>2026 Belastingdienst Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate Dutch gross-to-net take-home pay, reverse net-to-gross salary, 30% ruling, pre-tax Pensioenpremie, and employer payroll cost in EUR ({taxYear}).
            </p>
          </div>
        </div>

        {/* Active Tax Year & Update Notification Banner */}
        <div
          role="note"
          aria-label="Netherlands Tax Year Notice"
          className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
        >
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Tax Year: 2026</strong>{' '}
            — The Dutch tax year runs <strong>1 January – 31 December</strong> (currently updated for{' '}
            <strong>Belastingplan 2026</strong>). If the tax year has changed and we haven&apos;t updated the rates yet, please{' '}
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
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 break-words">{METADATA.sourceAuthority}</span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{taxYear} (Current)</span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Last Verified</span>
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
        {/* Calculation Mode Toggle: Gross-to-Net vs Reverse Net-to-Gross */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Calculation Mode"
            className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1 border border-slate-200 dark:border-slate-700"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gross_to_net'}
              onClick={() => setMode('gross_to_net')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === 'gross_to_net'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              Gross → Net
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'net_to_gross'}
              onClick={() => setMode('net_to_gross')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === 'net_to_gross'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Net → Gross (Reverse)</span>
            </button>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Tax Year {taxYear} · EUR (€) · Under AOW Age
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Primary Amount Input */}
          <div className="space-y-1.5 lg:col-span-2">
            <label htmlFor={`${formId}-salary`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {mode === 'gross_to_net'
                ? `Gross Salary (${METADATA.currency})`
                : `Target Net Take-Home Pay (${METADATA.currency})`}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={mode === 'gross_to_net' ? grossSalaryInput : targetNetInput}
                onChange={(e) =>
                  mode === 'gross_to_net'
                    ? handleGrossChange(e.target.value)
                    : handleTargetNetChange(e.target.value)
                }
                placeholder={mode === 'gross_to_net' ? 'e.g. 60000' : 'e.g. 4000 (monthly) or 45000 (annual)'}
                className="w-full pl-10 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {inputWarning && (
              <p role="alert" className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-1">
                {inputWarning}
              </p>
            )}
          </div>

          {/* 30% Ruling Toggle & Eligibility Tier */}
          <div className="space-y-2 lg:col-span-2 flex flex-col justify-end">
            <label className="flex items-center gap-2.5 cursor-pointer py-2.5 px-3.5 rounded-xl bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={ruling30}
                onChange={(e) => setRuling30(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 shrink-0"
              />
              <span>30% Expat Ruling (30%-regeling · €262k WNT cap)</span>
            </label>

            {ruling30 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRuling30Tier('standard')}
                  className={`px-3 py-2 rounded-xl text-[11px] font-semibold border text-left transition-all ${ruling30Tier === 'standard'
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-200'
                      : 'bg-gray-50 dark:bg-slate-900/50 border-gray-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                >
                  Standard Floor (€48,013 taxable)
                </button>
                <button
                  type="button"
                  onClick={() => setRuling30Tier('under30_masters')}
                  className={`px-3 py-2 rounded-xl text-[11px] font-semibold border text-left transition-all ${ruling30Tier === 'under30_masters'
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-200'
                      : 'bg-gray-50 dark:bg-slate-900/50 border-gray-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                >
                  Under-30 Master&apos;s (€36,497 taxable)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => handleFrequencyChange(freq)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {freq.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Pre-Tax Pensioenpremie Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={
            mode === 'gross_to_net'
              ? [
                { label: '€45,000 / yr', amount: '45000', freq: 'annual' },
                { label: '€60,000 / yr', amount: '60000', freq: 'annual' },
                { label: '€75,000 / yr', amount: '75000', freq: 'annual' },
                { label: '€100,000 / yr', amount: '100000', freq: 'annual' },
                { label: '€4,500 / mo', amount: '4500', freq: 'monthly' },
              ]
              : [
                { label: '€3,000 / mo net', amount: '3000', freq: 'monthly' },
                { label: '€3,500 / mo net', amount: '3500', freq: 'monthly' },
                { label: '€4,000 / mo net', amount: '4000', freq: 'monthly' },
                { label: '€5,000 / mo net', amount: '5000', freq: 'monthly' },
              ]
          }
          onSelectPreset={(amt, freq) => {
            if (mode === 'gross_to_net') {
              setGrossSalaryInput(amt);
            } else {
              setTargetNetInput(amt);
            }
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual Employee Occupational Pension (Pensioenpremie)"
          preTaxDeductionHint="Pre-tax employer-scheme pension contribution deducted from gross before Box 1 wage tax and SV-loon. Private Lijfrente annuities are claimed separately on your annual tax return and do not reduce employer payroll cost."
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* 30% Ruling Guardrail Notice (when enabled) */}
          {ruling30 && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-2xl p-4 border text-xs leading-relaxed ${result.rawRes.ruling30Status === 'below_floor'
                  ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-200'
                  : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50 text-slate-700 dark:text-slate-300'
                }`}
            >
              {result.rawRes.ruling30Status === 'below_floor' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                {result.rawRes.ruling30Status === 'below_floor' && (
                  <p className="m-0">
                    <strong>30% Ruling Floor Not Met:</strong> Your gross salary after pension (
                    {formatCurrency(result.annualGross - result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, 0)}
                    ) is at or below the 2026 taxable salary minimum of{' '}
                    <strong>{formatCurrency(result.rawRes.ruling30Floor, METADATA.currency, METADATA.symbol, 0)}</strong>. No 30% tax-free allowance was applied.
                  </p>
                )}
                {result.rawRes.ruling30Status === 'partial_floor' && (
                  <p className="m-0">
                    <strong>Partial 30% Ruling Applied:</strong> To keep your taxable salary at the 2026 statutory floor of{' '}
                    <strong>{formatCurrency(result.rawRes.ruling30Floor, METADATA.currency, METADATA.symbol, 0)}</strong>, your tax-free allowance is capped at{' '}
                    <strong>{formatCurrency(result.rawRes.ruling30TaxFree, METADATA.currency, METADATA.symbol, 2)}</strong>.
                  </p>
                )}
                {result.rawRes.ruling30Status === 'capped_wnt' && (
                  <p className="m-0">
                    <strong>2026 WNT Balkenende Cap Applied:</strong> The 30% tax-free allowance is capped at 30% of €262,000 (
                    <strong>€78,600/yr</strong> maximum tax-free). Income above €262,000 is taxed at standard Box 1 rates.
                  </p>
                )}
                {result.rawRes.ruling30Status === 'full' && (
                  <p className="m-0">
                    <strong>Full 30% Ruling Applied:</strong>{' '}
                    <strong>{formatCurrency(result.rawRes.ruling30TaxFree, METADATA.currency, METADATA.symbol, 2)}</strong> is treated as tax-free extraterritorial allowance, leaving{' '}
                    <strong>{formatCurrency(result.rawRes.taxableWage, METADATA.currency, METADATA.symbol, 2)}</strong> subject to 2026 Box 1 tax.
                  </p>
                )}
                <p className="m-0 text-[11px] opacity-85">
                  2027 Legislation Note: Under Dutch tax law (Bill 37 022), the expat ruling steps down from 30% to 27% starting 1 January 2027 for post-2024 grants.
                </p>
              </div>
            </div>
          )}

          {/* Hero Result Card: Net Take-Home Pay (or Required Gross in Reverse Mode) */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100 block">
                  {mode === 'net_to_gross'
                    ? `Required Gross Salary (${frequency})`
                    : `Estimated Take-Home Pay (${frequency})`}
                </span>
                <div className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums mt-1 break-words">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.periodGross : result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right min-w-0">
                <span className="text-xs text-blue-100 block">
                  {mode === 'net_to_gross' ? 'Required Annual Gross' : 'Annual Net Salary'}
                </span>
                <span className="text-lg sm:text-2xl font-bold tabular-nums break-words">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.annualGross : result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-1">
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">
                  {mode === 'net_to_gross' ? `Target Net (${frequency})` : `Gross (${frequency})`}
                </span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.periodNet : result.periodGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Box 1 Tax ({frequency})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-blue-100 block">Tax Credits (Annual)</span>
                <span className="text-sm sm:text-base font-bold tabular-nums break-words">
                  +{formatCurrency(result.rawRes.totalCredits, METADATA.currency, METADATA.symbol, METADATA.decimals)}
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
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Box 1 Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Net Box 1 tax (after AHK &amp; Arbeidskorting) / gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Statutory Retention</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">Box 1 tax + employee Pensioenpremie</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1 min-w-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">Marginal Box 1 Bracket</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">Statutory slab on your next taxable EUR</p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Annual Payroll Waterfall Ledger (2026)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const csvRows = [
                    ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['Employee Pensioenpremie (Pre-Tax)', (result.annualPreTaxDeductions / periodsPerYear).toFixed(2), result.annualPreTaxDeductions.toFixed(2)],
                    ['30% Ruling Tax-Free Allowance', (result.rawRes.ruling30TaxFree / periodsPerYear).toFixed(2), result.rawRes.ruling30TaxFree.toFixed(2)],
                    ['Taxable Box 1 Wage', (result.rawRes.taxableWage / periodsPerYear).toFixed(2), result.rawRes.taxableWage.toFixed(2)],
                    ['Gross Box 1 Tax (Before Credits)', (result.rawRes.grossBox1Tax / periodsPerYear).toFixed(2), result.rawRes.grossBox1Tax.toFixed(2)],
                    ['Algemene Heffingskorting (AHK Credit)', (result.rawRes.ahk / periodsPerYear).toFixed(2), result.rawRes.ahk.toFixed(2)],
                    ['Arbeidskorting (Labour Tax Credit)', (result.rawRes.arbeidskorting / periodsPerYear).toFixed(2), result.rawRes.arbeidskorting.toFixed(2)],
                    ['Net Box 1 Tax (Incl. Volksverzekeringen)', result.periodTax.toFixed(2), result.annualIncomeTax.toFixed(2)],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    ['Employer Social Insurance (16.97% up to €79,409)', (result.annualEmployerSocial / periodsPerYear).toFixed(2), result.annualEmployerSocial.toFixed(2)],
                    ['Total Employer Payroll Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Effective Tax Rate (%)', `${result.effectiveTaxRate.toFixed(2)}%`, `${result.effectiveTotalRate.toFixed(2)}%`],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `netherlands-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Gross Contractual Salary</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">Employee Occupational Pension (Pensioenpremie)</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums shrink-0">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              {result.rawRes.ruling30TaxFree > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">30% Ruling Tax-Free Allowance (Exempt from Box 1)</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                    {formatCurrency(result.rawRes.ruling30TaxFree, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Gross Box 1 Tax (Before Tax Credits, incl. Volksverzekeringen)
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                  −{formatCurrency(result.rawRes.grossBox1Tax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Itemized Positive Tax Credits */}
              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Algemene Heffingskorting (AHK — General Tax Credit)
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                  +{formatCurrency(result.rawRes.ahk, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Arbeidskorting (Labour Tax Credit)
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                  +{formatCurrency(result.rawRes.arbeidskorting, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Net Box 1 Inkomstenbelasting (After Credits)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                  −{formatCurrency(result.rawRes.incomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-500 dark:text-slate-400">
                  Volksverzekeringen (AOW/Anw/Wlz — integrated in Box 1 Bracket 1)
                </span>
                <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {formatCurrency(0, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Net Annual Spendable Income */}
              <div className="flex items-center justify-between gap-3 text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">= Net Annual Spendable Income</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums shrink-0">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Employer Social Contributions — Placed Below Employee Net */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>
                        Employer Werkgeverslasten (16.97% on SV-loon capped at{' '}
                        {formatCurrency(NL_2026_CONSTANTS.maxPremieloon, METADATA.currency, METADATA.symbol, 0)})
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0">
                      +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-5 text-[11px] text-slate-500 dark:text-slate-400">
                    <div>Zvw (6.10%): {formatCurrency(result.rawRes.employerZvw, METADATA.currency, METADATA.symbol, 2)}</div>
                    <div>AWf Low (2.74%): {formatCurrency(result.rawRes.employerAwf, METADATA.currency, METADATA.symbol, 2)}</div>
                    <div>Aof High (7.63%): {formatCurrency(result.rawRes.employerAof, METADATA.currency, METADATA.symbol, 2)}</div>
                    <div>Wko (0.50%): {formatCurrency(result.rawRes.employerWko, METADATA.currency, METADATA.symbol, 2)}</div>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Total Employer Payroll Cost (CTC, excl. variable Whk)</span>
                    <span className="tabular-nums shrink-0">
                      {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2026 Box 1 Marginal Bracket Audit
              </h3>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Taxable Income Bracket</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Gross Tax in Tier</th>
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

          {/* Visual Allocation Bar, Pay-Period Matrix, CSV/Print Export & Reverse Solver Suite */}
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
              const r = calculateNetherlandsTax(Math.max(0, candGross - effPre), ruling30, taxYear, ruling30Tier);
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
              setMode('gross_to_net');
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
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

          {/* Local Calculation Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Browser-Side Calculation:</strong> Salary inputs and payslip CSV exports are computed locally in your browser.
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
              {mode === 'gross_to_net'
                ? 'Enter Gross Salary to Compute 2026 Dutch Net Pay'
                : 'Enter Target Net Pay to Solve Required 2026 Dutch Gross Salary'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {mode === 'gross_to_net'
                ? 'Enter your EUR salary above or pick a quick preset to inspect 2026 Box 1 brackets, AHK & Arbeidskorting credits, 30% ruling impact, and employer Werkgeverslasten.'
                : 'Enter your desired monthly or annual take-home pay in EUR to back-calculate the required gross salary under 2026 Belastingdienst rules.'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Computed locally in your browser · Belastingplan 2026</span>
          </div>
        </div>
      )}
    </div>
  );
}