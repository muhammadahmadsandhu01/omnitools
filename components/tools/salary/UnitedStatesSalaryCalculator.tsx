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
  ArrowLeftRight,
  CalendarClock,
  Mail,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  US_STATES,
  UsFilingStatus,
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
   UNITED STATES STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authorities: Internal Revenue Service (IRS), Social Security Admin (SSA),
                California EDD (2026 SDI)
   Ruleset: US-FED-2026.3
   ========================================================================= */

export const METADATA = {
  code: 'US',
  iso3: 'USA',
  name: 'United States',
  flag: '🇺🇸',
  currency: 'USD',
  symbol: '$',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Federal + 50 States',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: true,
  defaultRegion: 'TX',
  rulesetId: 'US-FED-2026.3',
  ruleVersion:
    'IRS Rev. Proc. 2025-32 (2026 Federal Brackets & Standard Deductions), IRS Notice 2025-67 (2026 401(k) $24,500), SSA 2026 Wage Base ($184,500), CA EDD 2026 SDI (1.3% uncapped)',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Internal Revenue Service (IRS), SSA & State Revenue Agencies',
  sources: [
    {
      authority: 'Internal Revenue Service (IRS)',
      title: 'Revenue Procedure 2025-32 (2026 Federal Tax Brackets & Standard Deductions)',
      url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-10-09',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Social Security Administration (SSA)',
      title: '2026 Contribution and Benefit Base ($184,500 OASDI Wage Cap)',
      url: 'https://www.ssa.gov/faqs/en/questions/KA-02387.html',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-10-10',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Internal Revenue Service (IRS)',
      title: 'Notice 2025-67 (2026 Retirement Plan & 401(k) $24,500 Deferral Limit)',
      url: 'https://www.irs.gov/pub/irs-drop/n-25-67.pdf',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-11-13',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'California Employment Development Department (EDD)',
      title: '2026 Payroll Tax Rates & Withholding (1.3% Uncapped CA SDI)',
      url: 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-11-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    'Models 2026 Federal Income Tax across all 4 filing statuses (IRS Rev. Proc. 2025-32: $16,100 Single/MFS, $32,200 MFJ, $24,150 HOH); Social Security 6.2% up to $184,500 ($11,439 max); Medicare 1.45% uncapped + 0.9% Additional Medicare over $200k Single/HOH, $250k MFJ, or $125k MFS; California 1.3% uncapped SDI; and all 50 states + DC (10-bracket CA, 8-bracket NY, 9 zero-tax states, and statutory flat/median rates for other states).',
  knownExclusions: [
    'Local and municipal income taxes (e.g., New York City resident tax, Yonkers, Philadelphia, Ohio RITA/localities)',
    'Form W-4 Steps 2–4 adjustments (multiple jobs, dependent credits, extra withholding)',
    'Employer FUTA ($42 net / CA credit reduction), SUTA, workers’ compensation, and non-CA state disability/PFML levies (e.g., NY PFL, NJ/WA/MA PFML)',
    'Itemized deductions (Schedule A), Alternative Minimum Tax (AMT), and Child Tax Credit / EITC phaseouts',
    'Non-CA/NY progressive states (such as OR, NJ, MN, VA, DC) use single statutory flat or median rates rather than multi-bracket schedules',
  ],
  disclaimerNote:
    '2026 federal brackets from IRS Rev. Proc. 2025-32, SSA $184,500 wage base, and CA EDD 1.3% uncapped SDI. Local/city taxes, W-4 adjustments, and itemized schedules are excluded. For planning and estimation only — not formal tax or payroll advice.',
  popular: true,
};

const PAY_FREQUENCIES: { key: PayFrequency; label: string; shortLabel: string }[] = [
  { key: 'annual', label: 'Annual', shortLabel: 'Annual' },
  { key: 'monthly', label: 'Monthly (12)', shortLabel: 'Monthly' },
  { key: 'semimonthly', label: 'Semi-Monthly (24)', shortLabel: 'Semi-Mo' },
  { key: 'biweekly', label: 'Bi-Weekly (26)', shortLabel: 'Bi-Weekly' },
  { key: 'weekly', label: 'Weekly (52)', shortLabel: 'Weekly' },
  { key: 'daily', label: 'Daily (260)', shortLabel: 'Daily' },
  { key: 'hourly', label: 'Hourly (2,080)', shortLabel: 'Hourly' },
];

const IRS_2026_401K_LIMIT = 24500;
const SSA_2026_OASDI_CAP = 184500;
const CA_2026_SDI_RATE = 0.013;

export interface UsTaxCalculationResult {
  federalIncomeTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  additionalMedicareTax: number;
  californiaSdi: number;
  stateIncomeTax: number;
  employerFica: number;
  standardDeduction: number;
  audits: TaxBracketAudit[];
  marginalRate: number; // Federal marginal rate (%)
  stateMarginalRate: number; // State marginal rate (%)
  ficaMarginalRate: number; // Employee FICA + CA SDI marginal rate (%)
  combinedMarginalRate: number; // Combined marginal rate on next $1 (%)
}

/**
 * United States 2026 Federal + FICA + State + CA SDI Calculator
 * Ruleset: US-FED-2026.3 (IRS Rev. Proc. 2025-32, SSA 2026, CA EDD 2026)
 */
export function calculateUsTax(
  taxableIncomeAnnual: number,
  grossCompensationAnnual: number,
  filingStatus: UsFilingStatus,
  stateCode = 'TX',
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  taxYear = '2026'
): UsTaxCalculationResult {
  const safeTaxableGross = Math.max(0, Number.isFinite(taxableIncomeAnnual) ? taxableIncomeAnnual : 0);
  const safeGross = Math.max(0, Number.isFinite(grossCompensationAnnual) ? grossCompensationAnnual : 0);

  // 2026 Standard Deductions — IRS Rev. Proc. 2025-32
  const standardDeductions: Record<UsFilingStatus, number> = {
    single: 16100,
    mfj: 32200,
    mfs: 16100,
    hoh: 24150,
  };
  const standardDeduction = standardDeductions[filingStatus] ?? 16100;

  let brackets: TaxBracket[];
  if (filingStatus === 'mfj') {
    // 2026 Married Filing Jointly — IRS Rev. Proc. 2025-32
    brackets = [
      { min: 0, max: 24800, rate: 0.1, baseTax: 0 },
      { min: 24800, max: 100800, rate: 0.12, baseTax: 2480 },
      { min: 100800, max: 211400, rate: 0.22, baseTax: 11600 },
      { min: 211400, max: 403550, rate: 0.24, baseTax: 35932 },
      { min: 403550, max: 512450, rate: 0.32, baseTax: 82048 },
      { min: 512450, max: 768700, rate: 0.35, baseTax: 116896 },
      { min: 768700, max: null, rate: 0.37, baseTax: 206583.5 },
    ];
  } else if (filingStatus === 'hoh') {
    // 2026 Head of Household — IRS Rev. Proc. 2025-32
    brackets = [
      { min: 0, max: 17700, rate: 0.1, baseTax: 0 },
      { min: 17700, max: 67450, rate: 0.12, baseTax: 1770 },
      { min: 67450, max: 105700, rate: 0.22, baseTax: 7740 },
      { min: 105700, max: 201750, rate: 0.24, baseTax: 16155 },
      { min: 201750, max: 256200, rate: 0.32, baseTax: 39207 },
      { min: 256200, max: 640600, rate: 0.35, baseTax: 56631 },
      { min: 640600, max: null, rate: 0.37, baseTax: 191171 },
    ];
  } else if (filingStatus === 'mfs') {
    // 2026 Married Filing Separately — IRS Rev. Proc. 2025-32 (37% starts at $384,350 = 50% of MFJ)
    brackets = [
      { min: 0, max: 12400, rate: 0.1, baseTax: 0 },
      { min: 12400, max: 50400, rate: 0.12, baseTax: 1240 },
      { min: 50400, max: 105700, rate: 0.22, baseTax: 5800 },
      { min: 105700, max: 201775, rate: 0.24, baseTax: 17966 },
      { min: 201775, max: 256225, rate: 0.32, baseTax: 41024 },
      { min: 256225, max: 384350, rate: 0.35, baseTax: 58448 },
      { min: 384350, max: null, rate: 0.37, baseTax: 103291.75 },
    ];
  } else {
    // 2026 Single — IRS Rev. Proc. 2025-32
    brackets = [
      { min: 0, max: 12400, rate: 0.1, baseTax: 0 },
      { min: 12400, max: 50400, rate: 0.12, baseTax: 1240 },
      { min: 50400, max: 105700, rate: 0.22, baseTax: 5800 },
      { min: 105700, max: 201775, rate: 0.24, baseTax: 17966 },
      { min: 201775, max: 256225, rate: 0.32, baseTax: 41024 },
      { min: 256225, max: 640600, rate: 0.35, baseTax: 58448 },
      { min: 640600, max: null, rate: 0.37, baseTax: 192979.25 },
    ];
  }

  const incomeAfterStdDeduction = Math.max(0, safeTaxableGross - standardDeduction);
  const { totalTax: federalIncomeTax, audits, marginalRate } = calculateProgressiveTax(
    incomeAfterStdDeduction,
    brackets
  );

  // FICA Social Security (OASDI): 6.2% up to $184,500 (2026 SSA statutory wage base)
  const ssTaxableWages = Math.min(safeGross, SSA_2026_OASDI_CAP);
  const socialSecurityTax = ssTaxableWages * 0.062;

  // FICA Medicare: 1.45% uncapped + 0.9% Additional Medicare over $200k (Single/HOH), $250k (MFJ), $125k (MFS)
  const additionalMedicareThreshold =
    filingStatus === 'mfj' ? 250000 : filingStatus === 'mfs' ? 125000 : 200000;
  const baseMedicareTax = safeGross * 0.0145;
  const additionalMedicareTax =
    safeGross > additionalMedicareThreshold ? (safeGross - additionalMedicareThreshold) * 0.009 : 0;
  const medicareTax = baseMedicareTax + additionalMedicareTax;

  // California 2026 SDI: 1.3% employee withholding, uncapped (CA EDD 2026)
  const californiaSdi = stateCode === 'CA' ? safeGross * CA_2026_SDI_RATE : 0;

  // State Income Tax: Progressive CA (10 brackets) & NY (8 brackets), plus flat/median/0% states
  let stateIncomeTax = 0;
  let stateMarginalRate = 0;

  if (stateCode === 'CA') {
    const caStdDed = filingStatus === 'mfj' ? 11080 : 5540;
    const caTaxable = Math.max(0, safeTaxableGross - caStdDed);
    const caBrackets: TaxBracket[] =
      filingStatus === 'mfj'
        ? [
          { min: 0, max: 21512, rate: 0.01, baseTax: 0 },
          { min: 21512, max: 50998, rate: 0.02, baseTax: 215.12 },
          { min: 50998, max: 80490, rate: 0.04, baseTax: 804.84 },
          { min: 80490, max: 111732, rate: 0.06, baseTax: 1984.52 },
          { min: 111732, max: 141212, rate: 0.08, baseTax: 3859.04 },
          { min: 141212, max: 721318, rate: 0.093, baseTax: 6217.44 },
          { min: 721318, max: 865574, rate: 0.103, baseTax: 60167.3 },
          { min: 865574, max: 1442628, rate: 0.113, baseTax: 75025.66 },
          { min: 1442628, max: 2000000, rate: 0.123, baseTax: 140232.76 },
          { min: 2000000, max: null, rate: 0.133, baseTax: 208789.52 },
        ]
        : [
          { min: 0, max: 10756, rate: 0.01, baseTax: 0 },
          { min: 10756, max: 25499, rate: 0.02, baseTax: 107.56 },
          { min: 25499, max: 40245, rate: 0.04, baseTax: 402.42 },
          { min: 40245, max: 55866, rate: 0.06, baseTax: 992.26 },
          { min: 55866, max: 70606, rate: 0.08, baseTax: 1929.52 },
          { min: 70606, max: 360659, rate: 0.093, baseTax: 3108.72 },
          { min: 360659, max: 432787, rate: 0.103, baseTax: 30083.65 },
          { min: 432787, max: 721314, rate: 0.113, baseTax: 37512.83 },
          { min: 721314, max: 1000000, rate: 0.123, baseTax: 70116.38 },
          { min: 1000000, max: null, rate: 0.133, baseTax: 104394.86 },
        ];
    const caRes = calculateProgressiveTax(caTaxable, caBrackets);
    stateIncomeTax = caRes.totalTax;
    stateMarginalRate = caRes.marginalRate;
  } else if (stateCode === 'NY') {
    const nyStdDed = filingStatus === 'mfj' ? 16050 : 8000;
    const nyTaxable = Math.max(0, safeTaxableGross - nyStdDed);
    const nyBrackets: TaxBracket[] =
      filingStatus === 'mfj'
        ? [
          { min: 0, max: 17150, rate: 0.04, baseTax: 0 },
          { min: 17150, max: 23600, rate: 0.045, baseTax: 686 },
          { min: 23600, max: 27900, rate: 0.0525, baseTax: 976.25 },
          { min: 27900, max: 161550, rate: 0.055, baseTax: 1202 },
          { min: 161550, max: 323200, rate: 0.06, baseTax: 8552.75 },
          { min: 323200, max: 2155350, rate: 0.0685, baseTax: 18251.75 },
          { min: 2155350, max: 5000000, rate: 0.0965, baseTax: 143754.02 },
          { min: 5000000, max: null, rate: 0.109, baseTax: 418262.89 },
        ]
        : [
          { min: 0, max: 8500, rate: 0.04, baseTax: 0 },
          { min: 8500, max: 11700, rate: 0.045, baseTax: 340 },
          { min: 11700, max: 13900, rate: 0.0525, baseTax: 484 },
          { min: 13900, max: 80650, rate: 0.055, baseTax: 599.5 },
          { min: 80650, max: 215400, rate: 0.06, baseTax: 4270.75 },
          { min: 215400, max: 1077550, rate: 0.0685, baseTax: 12355.75 },
          { min: 1077550, max: 5000000, rate: 0.0965, baseTax: 71418.03 },
          { min: 5000000, max: null, rate: 0.109, baseTax: 449934.45 },
        ];
    const nyRes = calculateProgressiveTax(nyTaxable, nyBrackets);
    stateIncomeTax = nyRes.totalTax;
    stateMarginalRate = nyRes.marginalRate;
  } else {
    const stateMeta = US_STATES.find((s) => s.code === stateCode);
    if (stateMeta && stateMeta.taxRatePercent) {
      stateIncomeTax = incomeAfterStdDeduction * (stateMeta.taxRatePercent / 100);
      stateMarginalRate = incomeAfterStdDeduction > 0 ? stateMeta.taxRatePercent : 0;
    }
  }

  // Employer FICA: 6.2% OASDI up to $184,500 + 1.45% Medicare uncapped (no 0.9% Additional Medicare match, no CA SDI)
  const employerFica = ssTaxableWages * 0.062 + safeGross * 0.0145;

  // Marginal FICA + CA SDI rate on the next $1 of gross wages
  const ssMarginal = safeGross < SSA_2026_OASDI_CAP ? 6.2 : 0;
  const medMarginal = safeGross >= additionalMedicareThreshold ? 2.35 : 1.45;
  const sdiMarginal = stateCode === 'CA' ? 1.3 : 0;
  const ficaMarginalRate = safeGross > 0 ? ssMarginal + medMarginal + sdiMarginal : 0;

  const combinedMarginalRate = marginalRate + stateMarginalRate + ficaMarginalRate;

  return {
    federalIncomeTax,
    socialSecurityTax,
    medicareTax,
    additionalMedicareTax,
    californiaSdi,
    stateIncomeTax,
    employerFica,
    standardDeduction,
    audits,
    marginalRate,
    stateMarginalRate,
    ficaMarginalRate,
    combinedMarginalRate,
  };
}

/**
 * 60-iteration binary search solver: Target Annual Net Pay -> Required Annual Gross Salary
 */
export function solveGrossFromTargetNet(
  targetAnnualNet: number,
  annualPreTax: number,
  filingStatus: UsFilingStatus,
  stateCode: string
): number {
  if (!Number.isFinite(targetAnnualNet) || targetAnnualNet <= 0) return 0;
  let low = targetAnnualNet;
  let high = Math.max(targetAnnualNet * 2.5 + annualPreTax * 2, 100000);

  // Expand upper bound if needed
  const evalNet = (gross: number) => {
    const effPre = Math.min(gross, Math.max(0, annualPreTax));
    const r = calculateUsTax(Math.max(0, gross - effPre), gross, filingStatus, stateCode, '2026');
    const totalDed =
      r.federalIncomeTax + r.stateIncomeTax + r.socialSecurityTax + r.medicareTax + r.californiaSdi + effPre;
    return Math.max(0, gross - totalDed);
  };

  while (evalNet(high) < targetAnnualNet && high < 1e9) {
    high *= 2;
  }

  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (evalNet(mid) < targetAnnualNet) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.round(((low + high) / 2) * 100) / 100;
}

/**
 * Safe currency string parser with explicit negative/invalid detection
 */
function parseMoneyInput(raw: string): { value: number; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, error: null };
  if (trimmed.startsWith('-') || /-\s*\d/.test(trimmed)) {
    return { value: 0, error: 'Please enter a positive dollar amount ($0 or greater).' };
  }
  const cleaned = trimmed.replace(/[$,\s]/g, '');
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') {
    return { value: 0, error: 'Please enter numbers only (for example, 100000).' };
  }
  const val = parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) {
    return { value: 0, error: 'Please enter a valid non-negative amount.' };
  }
  if (val > 100000000) {
    return { value: 0, error: 'Please enter an amount up to $100,000,000.' };
  }
  return { value: val, error: null };
}

export default function UnitedStatesSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Mode toggle: Forward (Gross -> Net) or Reverse (Net -> Gross)
  const [calcMode, setCalcMode] = useState<'forward' | 'reverse'>('forward');

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [targetNetInput, setTargetNetInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [filingStatus, setFilingStatus] = useState<UsFilingStatus>('single');
  const [stateCode, setStateCode] = useState<string>('TX');

  const grossParsed = useMemo(() => parseMoneyInput(grossSalaryInput), [grossSalaryInput]);
  const targetNetParsed = useMemo(() => parseMoneyInput(targetNetInput), [targetNetInput]);
  const preTaxParsed = useMemo(() => parseMoneyInput(preTaxDeductionInput), [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const activeFreqLabel = PAY_FREQUENCIES.find((f) => f.key === frequency)?.shortLabel || frequency;

  // Compute effective annual gross (directly from forward input, or solved via binary search in reverse mode)
  const annualGross = useMemo(() => {
    if (calcMode === 'forward') {
      if (grossParsed.error || grossParsed.value <= 0) return 0;
      return grossParsed.value * periodsPerYear;
    }
    if (targetNetParsed.error || targetNetParsed.value <= 0) return 0;
    const targetAnnualNet = targetNetParsed.value * periodsPerYear;
    return solveGrossFromTargetNet(targetAnnualNet, preTaxParsed.value, filingStatus, stateCode);
  }, [
    calcMode,
    grossParsed,
    targetNetParsed,
    preTaxParsed.value,
    periodsPerYear,
    filingStatus,
    stateCode,
  ]);

  const result = useMemo(() => {
    if (annualGross <= 0 || preTaxParsed.error) return null;
    const effectivePreTax = Math.min(annualGross, preTaxParsed.value);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateUsTax(taxableGrossAfterPreTax, annualGross, filingStatus, stateCode, taxYear);

    // Baseline comparison without pre-tax 401(k)/HSA to show exact federal + state tax savings (FICA unchanged)
    const baselineNoPreTax =
      effectivePreTax > 0
        ? calculateUsTax(annualGross, annualGross, filingStatus, stateCode, taxYear)
        : null;
    const preTaxFederalSavings = baselineNoPreTax
      ? Math.max(0, baselineNoPreTax.federalIncomeTax - res.federalIncomeTax)
      : 0;
    const preTaxStateSavings = baselineNoPreTax
      ? Math.max(0, baselineNoPreTax.stateIncomeTax - res.stateIncomeTax)
      : 0;

    const annualIncomeTax = res.federalIncomeTax + res.stateIncomeTax;
    const annualEmployeeSocial = res.socialSecurityTax + res.medicareTax + res.californiaSdi;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + effectivePreTax;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerFica;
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
      stateMarginalRate: res.stateMarginalRate,
      ficaMarginalRate: res.ficaMarginalRate,
      combinedMarginalRate: res.combinedMarginalRate,
      preTaxFederalSavings,
      preTaxStateSavings,
      audits: res.audits,
      rawRes: res,
    };
  }, [annualGross, periodsPerYear, taxYear, filingStatus, stateCode, preTaxParsed]);

  const selectedState = useMemo(
    () => US_STATES.find((s) => s.code === stateCode),
    [stateCode]
  );

  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'US Salary Calculator Tax Year Update Request'
  )}&body=${encodeURIComponent(
    'Hi KivaroTools team,\n\nI noticed the US federal or state tax year rates may need an update on /finance/salary-calculator/united-states.\n\nDetails:\n'
  )}`;

  return (
    <div className="w-full space-y-6">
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

      {/* Header + Compact 2026 Tax Year & Update Notice */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="United States Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                US Salary &amp; Reverse Paycheck Calculator ({taxYear})
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Tax Year {taxYear}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800">
                <Info className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                <span>50 States + DC</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate {taxYear} net take-home pay, reverse gross-up salary, FICA ($184,500 cap), 401(k) tax savings, and employer FICA cost.
            </p>
          </div>
        </div>

        {/* Mandatory Compact Tax-Year & Update-Request Notice */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/90 dark:border-amber-900/50 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <strong>Active Tax Year: {taxYear}</strong> (US federal tax years run <strong>January 1 – December 31</strong>; reflects IRS Rev. Proc. 2025-32, $184,500 SSA wage base, $24,500 401(k) limit, and 1.3% uncapped CA SDI). If the tax year changes and we haven&apos;t updated the rates yet, please{' '}
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1 font-bold underline decoration-amber-500/70 hover:text-amber-700 dark:hover:text-amber-100"
            >
              <Mail className="w-3 h-3 inline" />
              email {CONTACT_EMAIL}
            </a>{' '}
            or notify us via our{' '}
            <Link href="/contact" className="font-bold underline decoration-amber-500/70 hover:text-amber-700 dark:hover:text-amber-100">
              Contact page
            </Link>{' '}
            so we can update it right away.
          </div>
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

      {/* Primary Input Card */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        {/* Calculation Mode Switch: Gross-to-Net vs Reverse Net-to-Gross */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
          <div
            className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full sm:w-auto"
            role="tablist"
            aria-label="Calculation Direction"
          >
            <button
              type="button"
              role="tab"
              aria-selected={calcMode === 'forward'}
              onClick={() => setCalcMode('forward')}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${calcMode === 'forward'
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              Gross → Net Paycheck
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={calcMode === 'reverse'}
              onClick={() => setCalcMode('reverse')}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${calcMode === 'reverse'
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Reverse Net → Gross</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 font-semibold text-slate-700 dark:text-slate-300">
              2026 401(k) Cap: $24,500
            </span>
            <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 font-semibold text-slate-700 dark:text-slate-300">
              OASDI Cap: $184,500
            </span>
          </div>
        </div>

        {/* Core Inputs Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Salary / Target Net Input */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              {calcMode === 'forward'
                ? `Gross Salary (${METADATA.currency} — ${activeFreqLabel})`
                : `Target Take-Home Pay (${METADATA.currency} — ${activeFreqLabel})`}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="decimal"
                value={calcMode === 'forward' ? grossSalaryInput : targetNetInput}
                onChange={(e) =>
                  calcMode === 'forward'
                    ? setGrossSalaryInput(e.target.value)
                    : setTargetNetInput(e.target.value)
                }
                placeholder={
                  calcMode === 'forward'
                    ? frequency === 'annual'
                      ? 'e.g. 100,000'
                      : 'e.g. 5,000'
                    : frequency === 'monthly'
                      ? 'e.g. 5,000'
                      : 'e.g. 75,000'
                }
                aria-invalid={Boolean(
                  calcMode === 'forward' ? grossParsed.error : targetNetParsed.error
                )}
                className={`w-full pl-10 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${(calcMode === 'forward' ? grossParsed.error : targetNetParsed.error)
                  ? 'border-rose-400 focus:ring-rose-500'
                  : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {(calcMode === 'forward' ? grossParsed.error : targetNetParsed.error) && (
              <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{calcMode === 'forward' ? grossParsed.error : targetNetParsed.error}</span>
              </p>
            )}
          </div>

          {/* Filing Status */}
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-filing`} className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Filing Status
            </label>
            <select
              id={`${formId}-filing`}
              value={filingStatus}
              onChange={(e) => setFilingStatus(e.target.value as UsFilingStatus)}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="single">Single ($16,100 std. ded.)</option>
              <option value="mfj">Married Filing Jointly ($32,200)</option>
              <option value="mfs">Married Filing Separately ($16,100)</option>
              <option value="hoh">Head of Household ($24,150)</option>
            </select>
          </div>

          {/* State Jurisdiction */}
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-state`} className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              State Jurisdiction
            </label>
            <select
              id={`${formId}-state`}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 7 Pay Frequencies */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (7 Standard US Schedules)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {PAY_FREQUENCIES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={frequency === key}
                onClick={() => {
                  if (key !== frequency) {
                    const activeParsed = calcMode === 'forward' ? grossParsed : targetNetParsed;
                    if (!activeParsed.error && activeParsed.value > 0) {
                      const currentAnnual =
                        activeParsed.value * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                      const nextPeriods = FREQUENCY_FACTORS[key]?.periodsPerYear || 1;
                      const converted = Math.round((currentAnnual / nextPeriods) * 100) / 100;
                      if (calcMode === 'forward') {
                        setGrossSalaryInput(String(converted));
                      } else {
                        setTargetNetInput(String(converted));
                      }
                    }
                    setFrequency(key);
                  }
                }}
                className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-semibold transition-all border ${frequency === key
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Pre-Tax 401(k)/HSA Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={
            calcMode === 'forward'
              ? [
                { label: '$50,000 / yr', amount: '50000', freq: 'annual' },
                { label: '$85,000 / yr', amount: '85000', freq: 'annual' },
                { label: '$100,000 / yr', amount: '100000', freq: 'annual' },
                { label: '$175,000 / yr', amount: '175000', freq: 'annual' },
                { label: '$250,000 / yr', amount: '250000', freq: 'annual' },
              ]
              : [
                { label: '$4,000 / mo net', amount: '4000', freq: 'monthly' },
                { label: '$5,000 / mo net', amount: '5000', freq: 'monthly' },
                { label: '$7,500 / mo net', amount: '7500', freq: 'monthly' },
                { label: '$10,000 / mo net', amount: '10000', freq: 'monthly' },
              ]
          }
          onSelectPreset={(amt, freq) => {
            if (calcMode === 'forward') {
              setGrossSalaryInput(amt);
            } else {
              setTargetNetInput(amt);
            }
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Pre-Tax 401(k) / 403(b) / HSA / Traditional IRA"
          preTaxDeductionHint="2026 IRS elective deferral limit: $24,500 for 401(k) ($8,000 catch-up age 50+; $11,250 ages 60–63) + $4,400 self-only ($8,750 family) HSA. Note: Pre-tax 401(k) reduces federal & state income tax, NOT FICA (Social Security & Medicare)."
        />

        {preTaxParsed.error && (
          <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Pre-tax deduction: {preTaxParsed.error}</span>
          </p>
        )}

        {!preTaxParsed.error && preTaxParsed.value > IRS_2026_401K_LIMIT && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl px-3 py-2">
            Note: Your entered pre-tax amount ({formatCurrency(preTaxParsed.value, 'USD', '$', 0)}) exceeds the standard 2026 401(k) elective limit ($24,500). This is valid if you include age 50+ catch-up ($8,000), ages 60–63 super catch-up ($11,250), or HSA contributions.
          </p>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card */}
          <div
            className={`rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4 ${calcMode === 'reverse'
              ? 'bg-gradient-to-br from-indigo-600 to-blue-700 dark:from-indigo-700 dark:to-blue-900'
              : 'bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900'
              }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  {calcMode === 'reverse'
                    ? `Required Gross Salary (${activeFreqLabel})`
                    : `Estimated Take-Home Pay (${activeFreqLabel})`}
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(
                    calcMode === 'reverse' ? result.periodGross : result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-blue-100 block">
                  {calcMode === 'reverse' ? 'Required Annual Gross' : 'Annual Net Salary'}
                </span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(
                    calcMode === 'reverse' ? result.annualGross : result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[11px] text-blue-100 block">
                  {calcMode === 'reverse' ? `Target Net (${activeFreqLabel})` : `Gross (${activeFreqLabel})`}
                </span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(
                    calcMode === 'reverse' ? result.periodNet : result.periodGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Fed + State Tax</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">
                  {stateCode === 'CA' ? 'FICA + CA SDI' : 'FICA (SS + Med)'}
                </span>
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

          {/* Pre-Tax 401(k)/HSA Savings Delta Callout */}
          {result.annualPreTaxDeductions > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 text-xs">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-emerald-950 dark:text-emerald-200">
                  <strong>
                    Pre-Tax Savings Impact ({formatCurrency(result.annualPreTaxDeductions, 'USD', '$', 0)}/yr):
                  </strong>{' '}
                  Saves{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(result.preTaxFederalSavings, 'USD', '$', 2)}
                  </strong>{' '}
                  in federal tax
                  {result.preTaxStateSavings > 0 ? (
                    <>
                      {' '}and{' '}
                      <strong className="tabular-nums">
                        {formatCurrency(result.preTaxStateSavings, 'USD', '$', 2)}
                      </strong>{' '}
                      in {stateCode} state tax
                    </>
                  ) : null}
                  . Employee FICA remains{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(
                      result.rawRes.socialSecurityTax + result.rawRes.medicareTax,
                      'USD',
                      '$',
                      2
                    )}
                  </strong>{' '}
                  (401(k) deferrals do not reduce FICA).
                </div>
              </div>
            </div>
          )}

          {/* Metric Cards (including Combined Marginal Rate) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Income Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Federal + {stateCode} income tax / gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Payroll Deductions</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Income tax + FICA{stateCode === 'CA' ? ' + CA SDI' : ''}
                {result.annualPreTaxDeductions > 0 ? ' + pre-tax' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Combined Marginal Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.combinedMarginalRate)}
              </div>
              <p className="text-[11px] text-slate-400 tabular-nums">
                {result.marginalRate.toFixed(1)}% Fed
                {result.stateMarginalRate > 0 ? ` + ${result.stateMarginalRate.toFixed(1)}% ${stateCode}` : ''}
                {result.ficaMarginalRate > 0
                  ? ` + ${result.ficaMarginalRate.toFixed(2)}% ${stateCode === 'CA' ? 'FICA/SDI' : 'FICA'}`
                  : ''}
              </p>
            </div>
          </div>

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
                  const csvRows: string[][] = [
                    ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ...(result.annualPreTaxDeductions > 0
                      ? [
                        [
                          'Pre-Tax 401(k)/HSA Deductions',
                          (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                          result.annualPreTaxDeductions.toFixed(2),
                        ],
                      ]
                      : []),
                    [
                      'Federal Income Tax',
                      (result.rawRes.federalIncomeTax / periodsPerYear).toFixed(2),
                      result.rawRes.federalIncomeTax.toFixed(2),
                    ],
                    [
                      `State Income Tax (${stateCode})`,
                      (result.rawRes.stateIncomeTax / periodsPerYear).toFixed(2),
                      result.rawRes.stateIncomeTax.toFixed(2),
                    ],
                    [
                      'Social Security (OASDI 6.2%, cap $184,500)',
                      (result.rawRes.socialSecurityTax / periodsPerYear).toFixed(2),
                      result.rawRes.socialSecurityTax.toFixed(2),
                    ],
                    [
                      'Medicare (1.45% + 0.9% Addl)',
                      (result.rawRes.medicareTax / periodsPerYear).toFixed(2),
                      result.rawRes.medicareTax.toFixed(2),
                    ],
                    ...(result.rawRes.californiaSdi > 0
                      ? [
                        [
                          'California SDI (1.3% uncapped)',
                          (result.rawRes.californiaSdi / periodsPerYear).toFixed(2),
                          result.rawRes.californiaSdi.toFixed(2),
                        ],
                      ]
                      : []),
                    [
                      'Total Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    [
                      'Employer FICA Match (6.2% OASDI + 1.45% Med)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Employer Cost (Base + FICA)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    ['Combined Marginal Rate (%)', `${result.combinedMarginalRate.toFixed(2)}%`, `${result.marginalRate.toFixed(2)}% Fed`],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `united-states-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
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
                  <span className="text-slate-600 dark:text-slate-400">Pre-Tax 401(k) / HSA / IRA Deductions</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
                    −{formatCurrency(result.annualPreTaxDeductions, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Federal Income Tax (Std. Ded. {formatCurrency(result.rawRes.standardDeduction, 'USD', '$', 0)})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.federalIncomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  State Income Tax ({selectedState ? selectedState.code : stateCode})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.stateIncomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Social Security (OASDI 6.2%{result.annualGross > SSA_2026_OASDI_CAP ? ' — Capped at $184,500' : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.socialSecurityTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Medicare (1.45%{result.rawRes.additionalMedicareTax > 0 ? ` + 0.9% Addl: ${formatCurrency(result.rawRes.additionalMedicareTax, 'USD', '$', 2)}` : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.medicareTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.rawRes.californiaSdi > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    California SDI (2026 1.3% Uncapped)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −{formatCurrency(result.rawRes.californiaSdi, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">= Net Annual Take-Home Pay</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Employer FICA Match (6.2% OASDI up to $184,500 + 1.45% Med)</span>
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      +{formatCurrency(result.annualEmployerSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Employer Base Cost (Gross + Employer FICA; excludes FUTA/SUTA)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statutory Federal Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2026 Federal Progressive Tax Bracket Audit (IRS Rev. Proc. 2025-32)
              </h3>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Bracket</th>
                      <th className="py-2 px-2">Taxable Income Range</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Bracket</th>
                      <th className="py-2 pl-2 text-right">Tax in Bracket</th>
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
              marginalRate: result.combinedMarginalRate,
            }}
            computeNetFromAnnualGross={(candGross) => {
              const effPre = Math.min(candGross, preTaxParsed.value);
              const r = calculateUsTax(
                Math.max(0, candGross - effPre),
                candGross,
                filingStatus,
                stateCode,
                taxYear
              );
              const tax = r.federalIncomeTax + r.stateIncomeTax;
              const soc = r.socialSecurityTax + r.medicareTax + r.californiaSdi;
              const tot = tax + soc + effPre;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerFica,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              setCalcMode('forward');
              const perPeriod = Math.round((reqAnnual / periodsPerYear) * 100) / 100;
              setGrossSalaryInput(String(perPeriod));
            }}
          />
        </div>
      ) : (
        /* Fresh State Prompt */
        <div className="text-center py-10 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              {calcMode === 'forward'
                ? 'Enter Gross Salary or Pick a Preset Above'
                : 'Enter Your Target Take-Home Pay Above'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {calcMode === 'forward'
                ? 'Instantly see your 2026 federal tax brackets, state tax, Social Security ($184,500 cap), Medicare, CA 1.3% SDI, 401(k) tax savings, and employer FICA cost.'
                : 'Work backwards from your desired monthly, bi-weekly, or annual net paycheck to the exact 2026 gross salary required across all 50 states and DC.'}
            </p>
          </div>
        </div>
      )}

      {/* Collapsible 2026 Statutory Scope, Sources & Exclusions (Progressive Disclosure) */}
      <details className="group bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-3 p-4 font-semibold text-slate-800 dark:text-slate-200">
          <span>
            2026 Statutory Scope, Sources &amp; Known Exclusions ({METADATA.rulesetId})
          </span>
          <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform shrink-0" />
        </summary>
        <div className="px-4 pb-4 space-y-3 border-t border-slate-200/70 dark:border-slate-800/70 pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <span className="text-slate-400 block text-[11px]">Authorities</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.sourceAuthority}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Ruleset</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Tax Year</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{taxYear} (Jan 1 – Dec 31)</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Last Verified</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.lastVerifiedDate}</span>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed">
            <strong className="text-slate-700 dark:text-slate-300">Scope: </strong>
            {METADATA.calculationScope}
          </p>

          <div>
            <strong className="text-slate-700 dark:text-slate-300 block mb-1">Known Exclusions:</strong>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              {METADATA.knownExclusions.map((ex: string, i: number) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>
        </div>
      </details>

      {/* Honest Browser-Calculation Note */}
      <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
        <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <strong>In-Browser Calculation:</strong> All 2026 US tax, FICA, and reverse gross-up calculations run directly in your browser. KivaroTools does not store your entered salary figures.
        </span>
      </div>
    </div>
  );
}