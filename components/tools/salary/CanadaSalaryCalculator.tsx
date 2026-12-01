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
  CalendarClock,
  Mail,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  CA_PROVINCES,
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
   CANADA STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authorities: Canada Revenue Agency (CRA) & Revenu Québec
   Ruleset: CA-CRA-2026.3
   ========================================================================= */

export const METADATA = {
  code: 'CA',
  iso3: 'CAN',
  name: 'Canada',
  flag: '🇨🇦',
  currency: 'CAD',
  symbol: '$',
  decimals: 2,
  status: 'VERIFIED' as const,
  statusLabel: 'Full Federal & 13-Jurisdiction Statutory Model',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: true,
  defaultRegion: 'ON',
  rulesetId: 'CA-CRA-2026.3',
  ruleVersion:
    'CRA 2026 Tax Rates & T4032 Payroll Tables (14% Bottom Bracket); Revenu Québec 2026 QPP/QPIP Schedule',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Canada Revenue Agency (CRA) & Revenu Québec',
  sources: [
    {
      authority: 'Canada Revenue Agency (CRA)',
      title: 'Current Year Tax Rates and Income Brackets (2026)',
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-06-25',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Canada Revenue Agency (CRA)',
      title: 'Payroll Deductions Tables T4032-ON (January 2026) & CPP/CPP2/EI Maximums',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4032-payroll-deductions-tables/t4032on-jan/t4032on-january-general-information.html',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-12-17',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Revenu Québec',
      title: 'Employers: Principal Changes for 2026 (QPP 6.30%, QPP2, QPIP 0.430%)',
      url: 'https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/employers-principal-changes-for-2026/',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-11-25',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '2026: CRA federal brackets at 14%/20.5%/26%/29%/33% with income-tested Federal BPA ($16,452 to $14,829) and $1,501 Canada Employment Amount; full multi-tier 2026 provincial/territorial tax brackets & BPAs for all 13 jurisdictions (including Ontario 20%/36% Surtax & Ontario Health Premium, and Quebec 16.5% Federal Abatement); CPP1 (5.95% on $3,500–$74,600) & CPP2 (4.00% on $74,600–$85,000); QPP1 (6.30%) & QPP2 (4.00%) + QPIP (0.430% employee / 0.602% employer to $103,000) for Quebec; EI (1.63% non-QC / 1.30% QC to $68,900; employer 1.4×). Enhanced CPP/QPP & CPP2/QPP2 portions are deducted from taxable income.',
  knownExclusions: [
    'Employer-specific provincial payroll health & workers compensation levies (Ontario EHT, WSIB, Quebec HSF/CNESST, BC EHT, Manitoba HE Levy)',
    'Optional personal TD1 credits beyond Basic Personal Amount and Canada Employment Amount (spousal, dependant, disability, tuition, medical, or charitable credits)',
    'Low-income provincial tax reductions (e.g., Ontario LIFT / Basic Tax Reduction) and dividend or capital gains tax rates',
    'Self-employed dual-side CPP/QPP contributions (model covers salaried/hourly T4 employment)',
  ],
  disclaimerNote:
    '2026 CRA & Revenu Québec annualized T4 employment estimate. RRSP/FHSA/RPP deductions reduce federal and provincial taxable income without reducing CPP/QPP, EI, or QPIP ceilings. Not formal tax or accounting advice.',
  popular: true,
};

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

interface ProvinceTaxConfig {
  code: string;
  name: string;
  bpa: number;
  bpaPhaseOut?: { start: number; end: number; minBpa: number };
  lowestCreditRate: number;
  hasEmploymentCredit?: boolean;
  brackets: TaxBracket[];
}

const FEDERAL_2026_BRACKETS: TaxBracket[] = [
  { min: 0, max: 58523, rate: 0.14, baseTax: 0 },
  { min: 58523, max: 117045, rate: 0.205, baseTax: 8193.22 },
  { min: 117045, max: 181440, rate: 0.26, baseTax: 20190.23 },
  { min: 181440, max: 258482, rate: 0.29, baseTax: 36932.93 },
  { min: 258482, max: null, rate: 0.33, baseTax: 59275.11 },
];

const PROVINCIAL_2026_CONFIGS: Record<string, ProvinceTaxConfig> = {
  ON: {
    code: 'ON',
    name: 'Ontario',
    bpa: 12989,
    lowestCreditRate: 0.0505,
    brackets: [
      { min: 0, max: 53891, rate: 0.0505, baseTax: 0 },
      { min: 53891, max: 107785, rate: 0.0915, baseTax: 2721.5 },
      { min: 107785, max: 150000, rate: 0.1116, baseTax: 7652.8 },
      { min: 150000, max: 220000, rate: 0.1216, baseTax: 12363.99 },
      { min: 220000, max: null, rate: 0.1316, baseTax: 20875.99 },
    ],
  },
  BC: {
    code: 'BC',
    name: 'British Columbia',
    bpa: 13216,
    lowestCreditRate: 0.056,
    brackets: [
      { min: 0, max: 50363, rate: 0.056, baseTax: 0 },
      { min: 50363, max: 100728, rate: 0.077, baseTax: 2820.33 },
      { min: 100728, max: 115648, rate: 0.105, baseTax: 6698.43 },
      { min: 115648, max: 140430, rate: 0.1229, baseTax: 8265.03 },
      { min: 140430, max: 190405, rate: 0.147, baseTax: 11310.74 },
      { min: 190405, max: 265545, rate: 0.168, baseTax: 18657.07 },
      { min: 265545, max: null, rate: 0.205, baseTax: 31280.59 },
    ],
  },
  AB: {
    code: 'AB',
    name: 'Alberta',
    bpa: 22769,
    lowestCreditRate: 0.08,
    brackets: [
      { min: 0, max: 61200, rate: 0.08, baseTax: 0 },
      { min: 61200, max: 154259, rate: 0.1, baseTax: 4896 },
      { min: 154259, max: 185111, rate: 0.12, baseTax: 14201.9 },
      { min: 185111, max: 246813, rate: 0.13, baseTax: 17904.14 },
      { min: 246813, max: 370220, rate: 0.14, baseTax: 25925.4 },
      { min: 370220, max: null, rate: 0.15, baseTax: 43202.38 },
    ],
  },
  QC: {
    code: 'QC',
    name: 'Quebec',
    bpa: 18952,
    lowestCreditRate: 0.14,
    brackets: [
      { min: 0, max: 54345, rate: 0.14, baseTax: 0 },
      { min: 54345, max: 108680, rate: 0.19, baseTax: 7608.3 },
      { min: 108680, max: 132245, rate: 0.24, baseTax: 17931.95 },
      { min: 132245, max: null, rate: 0.2575, baseTax: 23587.55 },
    ],
  },
  MB: {
    code: 'MB',
    name: 'Manitoba',
    bpa: 15780,
    bpaPhaseOut: { start: 200000, end: 400000, minBpa: 0 },
    lowestCreditRate: 0.108,
    brackets: [
      { min: 0, max: 47564, rate: 0.108, baseTax: 0 },
      { min: 47564, max: 101200, rate: 0.1275, baseTax: 5136.91 },
      { min: 101200, max: null, rate: 0.174, baseTax: 11975.5 },
    ],
  },
  SK: {
    code: 'SK',
    name: 'Saskatchewan',
    bpa: 20381,
    lowestCreditRate: 0.105,
    brackets: [
      { min: 0, max: 54532, rate: 0.105, baseTax: 0 },
      { min: 54532, max: 155805, rate: 0.125, baseTax: 5725.86 },
      { min: 155805, max: null, rate: 0.145, baseTax: 18384.99 },
    ],
  },
  NS: {
    code: 'NS',
    name: 'Nova Scotia',
    bpa: 11932,
    lowestCreditRate: 0.0879,
    brackets: [
      { min: 0, max: 30995, rate: 0.0879, baseTax: 0 },
      { min: 30995, max: 61991, rate: 0.1495, baseTax: 2724.46 },
      { min: 61991, max: 97417, rate: 0.1667, baseTax: 7358.36 },
      { min: 97417, max: 157124, rate: 0.175, baseTax: 13263.88 },
      { min: 157124, max: null, rate: 0.21, baseTax: 23712.6 },
    ],
  },
  NB: {
    code: 'NB',
    name: 'New Brunswick',
    bpa: 13664,
    lowestCreditRate: 0.094,
    brackets: [
      { min: 0, max: 52333, rate: 0.094, baseTax: 0 },
      { min: 52333, max: 104666, rate: 0.14, baseTax: 4919.3 },
      { min: 104666, max: 193861, rate: 0.16, baseTax: 12245.92 },
      { min: 193861, max: null, rate: 0.195, baseTax: 26517.12 },
    ],
  },
  NL: {
    code: 'NL',
    name: 'Newfoundland and Labrador',
    bpa: 11188,
    lowestCreditRate: 0.087,
    brackets: [
      { min: 0, max: 44678, rate: 0.087, baseTax: 0 },
      { min: 44678, max: 89354, rate: 0.145, baseTax: 3886.99 },
      { min: 89354, max: 159528, rate: 0.158, baseTax: 10365.01 },
      { min: 159528, max: 223340, rate: 0.178, baseTax: 21452.5 },
      { min: 223340, max: 285319, rate: 0.198, baseTax: 32811.03 },
      { min: 285319, max: 570638, rate: 0.208, baseTax: 45082.88 },
      { min: 570638, max: 1141275, rate: 0.213, baseTax: 104429.23 },
      { min: 1141275, max: null, rate: 0.218, baseTax: 225974.91 },
    ],
  },
  PE: {
    code: 'PE',
    name: 'Prince Edward Island',
    bpa: 15000,
    lowestCreditRate: 0.095,
    brackets: [
      { min: 0, max: 33928, rate: 0.095, baseTax: 0 },
      { min: 33928, max: 65820, rate: 0.1347, baseTax: 3223.16 },
      { min: 65820, max: 106890, rate: 0.166, baseTax: 7519.01 },
      { min: 106890, max: 142520, rate: 0.1762, baseTax: 14336.63 },
      { min: 142520, max: 200000, rate: 0.19, baseTax: 20614.64 },
      { min: 200000, max: null, rate: 0.2, baseTax: 31535.84 },
    ],
  },
  NT: {
    code: 'NT',
    name: 'Northwest Territories',
    bpa: 18198,
    lowestCreditRate: 0.059,
    brackets: [
      { min: 0, max: 53003, rate: 0.059, baseTax: 0 },
      { min: 53003, max: 106009, rate: 0.086, baseTax: 3127.18 },
      { min: 106009, max: 172346, rate: 0.122, baseTax: 7685.69 },
      { min: 172346, max: null, rate: 0.1405, baseTax: 15778.81 },
    ],
  },
  YT: {
    code: 'YT',
    name: 'Yukon',
    bpa: 16452,
    bpaPhaseOut: { start: 181440, end: 258482, minBpa: 14829 },
    lowestCreditRate: 0.064,
    hasEmploymentCredit: true,
    brackets: [
      { min: 0, max: 58523, rate: 0.064, baseTax: 0 },
      { min: 58523, max: 117045, rate: 0.09, baseTax: 3745.47 },
      { min: 117045, max: 181440, rate: 0.109, baseTax: 9012.45 },
      { min: 181440, max: 500000, rate: 0.128, baseTax: 16031.51 },
      { min: 500000, max: null, rate: 0.15, baseTax: 56807.19 },
    ],
  },
  NU: {
    code: 'NU',
    name: 'Nunavut',
    bpa: 19659,
    lowestCreditRate: 0.04,
    brackets: [
      { min: 0, max: 55801, rate: 0.04, baseTax: 0 },
      { min: 55801, max: 111602, rate: 0.07, baseTax: 2232.04 },
      { min: 111602, max: 181439, rate: 0.09, baseTax: 6138.11 },
      { min: 181439, max: null, rate: 0.115, baseTax: 12423.44 },
    ],
  },
};

function calculateOntarioHealthPremium(taxableIncome: number): number {
  if (taxableIncome <= 20000) return 0;
  if (taxableIncome <= 36000) return Math.min(300, (taxableIncome - 20000) * 0.06);
  if (taxableIncome <= 48000) return Math.min(450, 300 + (taxableIncome - 36000) * 0.06);
  if (taxableIncome <= 72000) return Math.min(600, 450 + (taxableIncome - 48000) * 0.25);
  if (taxableIncome <= 200000) return Math.min(750, 600 + (taxableIncome - 72000) * 0.25);
  return Math.min(900, 750 + (taxableIncome - 200000) * 0.25);
}

function getEffectiveBpa(
  netIncome: number,
  maxBpa: number,
  phaseOut?: { start: number; end: number; minBpa: number }
): number {
  if (!phaseOut || netIncome <= phaseOut.start) return maxBpa;
  if (netIncome >= phaseOut.end) return phaseOut.minBpa;
  const ratio = (netIncome - phaseOut.start) / (phaseOut.end - phaseOut.start);
  return maxBpa - ratio * (maxBpa - phaseOut.minBpa);
}

export interface CanadaTaxCalculationResult {
  federalTax: number;
  quebecAbatement: number;
  provincialTax: number;
  provincialBasicTax: number;
  ontarioSurtax: number;
  ontarioHealthPremium: number;
  cpp: number;
  cpp2: number;
  ei: number;
  qpip: number;
  employerCpp: number;
  employerCpp2: number;
  employerEi: number;
  employerQpip: number;
  basicPersonalAmount: number;
  provincialBpa: number;
  taxableIncome: number;
  enhancedPensionDeduction: number;
  audits: TaxBracketAudit[];
  provincialAudits: TaxBracketAudit[];
  federalMarginalRate: number;
  provincialMarginalRate: number;
  marginalRate: number;
  isQuebec: boolean;
}

/**
 * 2026 Canada Federal & Provincial/Territorial Statutory Payroll Engine.
 * - CPP1/CPP2 (or QPP1/QPP2), EI, and QPIP are computed on gross employment earnings
 *   (RRSP/FHSA/RPP deductions do NOT reduce CPP/QPP or EI ceilings).
 * - Enhanced CPP/QPP (1.00% first additional) and CPP2/QPP2 (4.00%) reduce taxable income.
 * - Base CPP/QPP, EI, QPIP (federal), and Canada Employment Amount ($1,501) apply as
 *   non-refundable tax credits at the lowest bracket rate.
 */
export function calculateCanadaTax(
  annualGross: number,
  provinceCode = 'ON',
  preTaxDeduction = 0
): CanadaTaxCalculationResult {
  const safeGross = Number.isFinite(annualGross) && annualGross > 0 ? annualGross : 0;
  const safePreTax =
    Number.isFinite(preTaxDeduction) && preTaxDeduction > 0
      ? Math.min(safeGross, preTaxDeduction)
      : 0;
  const prov = PROVINCIAL_2026_CONFIGS[provinceCode] || PROVINCIAL_2026_CONFIGS.ON;
  const isQuebec = prov.code === 'QC';

  // 1. Statutory Payroll Contributions (2026 ceilings on gross employment earnings)
  const EXEMPTION = 3500;
  const YMPE = 74600;
  const YAMPE = 85000;
  const EI_MIE = 68900;
  const QPIP_MIE = 103000;

  const pensionableTier1 = Math.max(0, Math.min(safeGross, YMPE) - EXEMPTION);
  const pensionableTier2 = Math.max(0, Math.min(safeGross, YAMPE) - YMPE);

  // 2026 CPP1 = 5.95% (4.95% base + 1.00% enhanced); 2026 QPP1 = 6.30% (5.30% base + 1.00% enhanced)
  const pensionBaseRate = isQuebec ? 0.053 : 0.0495;
  const pensionEnhancedRate = 0.01;
  const pensionTier1Rate = pensionBaseRate + pensionEnhancedRate;

  const cppBase = pensionableTier1 * pensionBaseRate;
  const cppEnhanced1 = pensionableTier1 * pensionEnhancedRate;
  const cpp = round2(pensionableTier1 * pensionTier1Rate);
  const cpp2 = round2(pensionableTier2 * 0.04);

  const eiRate = isQuebec ? 0.013 : 0.0163;
  const ei = round2(Math.min(safeGross, EI_MIE) * eiRate);
  const qpip = isQuebec ? round2(Math.min(safeGross, QPIP_MIE) * 0.0043) : 0;

  // Employer contributions
  const employerCpp = cpp;
  const employerCpp2 = cpp2;
  const employerEi = round2(Math.min(safeGross, EI_MIE) * (eiRate * 1.4));
  const employerQpip = isQuebec ? round2(Math.min(safeGross, QPIP_MIE) * 0.00602) : 0;

  // 2. Taxable Income (Gross minus RRSP/FHSA/RPP minus Enhanced CPP/QPP1 & CPP2/QPP2)
  const enhancedPensionDeduction = round2(cppEnhanced1 + cpp2);
  const taxableIncome = Math.max(0, round2(safeGross - safePreTax - enhancedPensionDeduction));

  // 3. Federal Income Tax (2026: 14% lowest bracket, income-tested BPA $16,452 -> $14,829)
  const federalBpa = getEffectiveBpa(taxableIncome, 16452, {
    start: 181440,
    end: 258482,
    minBpa: 14829,
  });
  const canadaEmploymentAmount = Math.min(safeGross, 1501);
  const fedProg = calculateProgressiveTax(taxableIncome, FEDERAL_2026_BRACKETS);
  const federalCreditBase = federalBpa + cppBase + ei + qpip + canadaEmploymentAmount;
  const basicFederalTax = Math.max(0, fedProg.totalTax - federalCreditBase * 0.14);
  const quebecAbatement = isQuebec ? round2(basicFederalTax * 0.165) : 0;
  const federalTax = round2(Math.max(0, basicFederalTax - quebecAbatement));

  // 4. Provincial / Territorial Income Tax (All 13 Jurisdictions)
  const provincialBpa = getEffectiveBpa(taxableIncome, prov.bpa, prov.bpaPhaseOut);
  const provProg = calculateProgressiveTax(taxableIncome, prov.brackets);

  let provCreditBase = provincialBpa;
  if (!isQuebec) {
    provCreditBase += cppBase + ei;
    if (prov.hasEmploymentCredit) {
      provCreditBase += canadaEmploymentAmount;
    }
  } else {
    // Revenu Québec employment deduction / base QPP+QPIP credit approximation aligned with TP-1015
    provCreditBase += Math.min(safeGross, 1450);
  }

  const provincialBasicTax = round2(
    Math.max(0, provProg.totalTax - provCreditBase * prov.lowestCreditRate)
  );

  // Ontario 2026 Surtax (20% > $5,818 + 36% > $7,446) & Ontario Health Premium ($0–$900)
  let ontarioSurtax = 0;
  let ontarioHealthPremium = 0;
  let ontarioSurtaxMultiplier = 1;

  if (prov.code === 'ON') {
    const surtaxTier1 = Math.max(0, provincialBasicTax - 5818) * 0.2;
    const surtaxTier2 = Math.max(0, provincialBasicTax - 7446) * 0.36;
    ontarioSurtax = round2(surtaxTier1 + surtaxTier2);
    ontarioHealthPremium = round2(calculateOntarioHealthPremium(taxableIncome));

    if (provincialBasicTax > 7446) {
      ontarioSurtaxMultiplier = 1.56;
    } else if (provincialBasicTax > 5818) {
      ontarioSurtaxMultiplier = 1.2;
    }
  }

  const provincialTax = round2(provincialBasicTax + ontarioSurtax + ontarioHealthPremium);

  // 5. Combined Marginal Tax Rate (Federal after QC abatement + Provincial after ON surtax)
  const effectiveFederalMarginal = isQuebec
    ? fedProg.marginalRate * (1 - 0.165)
    : fedProg.marginalRate;
  const effectiveProvincialMarginal =
    prov.code === 'ON'
      ? provProg.marginalRate * ontarioSurtaxMultiplier
      : provProg.marginalRate;
  const marginalRate =
    taxableIncome > 0
      ? round2(effectiveFederalMarginal + effectiveProvincialMarginal)
      : 0;

  return {
    federalTax,
    quebecAbatement,
    provincialTax,
    provincialBasicTax,
    ontarioSurtax,
    ontarioHealthPremium,
    cpp,
    cpp2,
    ei,
    qpip,
    employerCpp,
    employerCpp2,
    employerEi,
    employerQpip,
    basicPersonalAmount: round2(federalBpa),
    provincialBpa: round2(provincialBpa),
    taxableIncome,
    enhancedPensionDeduction,
    audits: fedProg.audits,
    provincialAudits: provProg.audits,
    federalMarginalRate: round2(effectiveFederalMarginal),
    provincialMarginalRate: round2(effectiveProvincialMarginal),
    marginalRate,
    isQuebec,
  };
}

const PAY_FREQUENCIES: { key: PayFrequency; label: string }[] = [
  { key: 'annual', label: 'Annual' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'semimonthly', label: 'Semi-Monthly' },
  { key: 'biweekly', label: 'Biweekly' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'daily', label: 'Daily' },
  { key: 'hourly', label: 'Hourly' },
];

export default function CanadaSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [province, setProvince] = useState<string>('ON');
  const [bracketView, setBracketView] = useState<'federal' | 'provincial'>('federal');

  // Strict validation: reject negative numbers cleanly instead of stripping '-'
  const grossValidation = useMemo(() => {
    const trimmed = grossSalaryInput.trim();
    if (!trimmed) return { value: 0, error: '' };
    if (trimmed.startsWith('-')) {
      return { value: 0, error: 'Please enter a positive salary amount greater than $0.' };
    }
    const normalized = trimmed.replace(/[$,\s]/g, '');
    if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.') {
      return { value: 0, error: 'Please enter a valid numeric salary amount.' };
    }
    const val = parseFloat(normalized);
    if (!Number.isFinite(val) || val < 0) {
      return { value: 0, error: 'Please enter a positive salary amount greater than $0.' };
    }
    return { value: val, error: '' };
  }, [grossSalaryInput]);

  const preTaxValidation = useMemo(() => {
    const trimmed = preTaxDeductionInput.trim();
    if (!trimmed) return { value: 0, error: '' };
    if (trimmed.startsWith('-')) {
      return { value: 0, error: 'RRSP / FHSA deduction cannot be negative.' };
    }
    const normalized = trimmed.replace(/[$,\s]/g, '');
    if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.') {
      return { value: 0, error: 'Please enter a valid numeric deduction amount.' };
    }
    const val = parseFloat(normalized);
    if (!Number.isFinite(val) || val < 0) {
      return { value: 0, error: 'RRSP / FHSA deduction cannot be negative.' };
    }
    return { value: val, error: '' };
  }, [preTaxDeductionInput]);

  const parsedGross = grossValidation.value;
  const parsedPreTax = preTaxValidation.value;
  const hasInputError = Boolean(grossValidation.error || preTaxValidation.error);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = round2(parsedGross * periodsPerYear);
  const selectedProvince = PROVINCIAL_2026_CONFIGS[province] || PROVINCIAL_2026_CONFIGS.ON;

  const result = useMemo(() => {
    if (hasInputError || annualGross <= 0) return null;
    const effectivePreTax = round2(Math.min(annualGross, parsedPreTax));

    const res = calculateCanadaTax(annualGross, province, effectivePreTax);
    const annualIncomeTax = round2(res.federalTax + res.provincialTax);
    const annualEmployeeSocial = round2(res.cpp + res.cpp2 + res.ei + res.qpip);
    const annualTotalDeductions = round2(annualIncomeTax + annualEmployeeSocial + effectivePreTax);
    const annualNet = round2(Math.max(0, annualGross - annualTotalDeductions));

    const annualEmployerSocial = round2(
      res.employerCpp + res.employerCpp2 + res.employerEi + res.employerQpip
    );
    const annualEmployerCost = round2(annualGross + annualEmployerSocial);

    const periodGross = round2(annualGross / periodsPerYear);
    const periodTax = round2(annualIncomeTax / periodsPerYear);
    const periodEmployeeSocial = round2(annualEmployeeSocial / periodsPerYear);
    const periodNet = round2(annualNet / periodsPerYear);
    const periodEmployerCost = round2(annualEmployerCost / periodsPerYear);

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
      provincialAudits: res.provincialAudits,
      rawRes: res,
    };
  }, [hasInputError, annualGross, periodsPerYear, province, parsedPreTax]);

  const activeAudits =
    bracketView === 'federal' ? result?.audits || [] : result?.provincialAudits || [];

  const updateEmailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'Canada Salary Calculator — Tax Year Rate Update Request'
  )}`;

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Back Link */}
      <nav aria-label="Back to Directory">
        <Link
          href="/finance/salary-calculator"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition-colors py-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Country Directory</span>
        </Link>
      </nav>

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Canada Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Canada Salary &amp; Take-Home Calculator ({taxYear})
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>2026 Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Calculate {taxYear} net take-home pay, CRA federal &amp; provincial income tax across all 13
              provinces/territories, CPP1/CPP2 (or QPP/QPIP), EI, and employer payroll cost.
            </p>
          </div>
        </div>

        {/* Compact Tax-Year & Statutory Update Notice */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/30 px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">
              Tax Year {taxYear} (Jan 1 – Dec 31, {taxYear}):
            </strong>{' '}
            Reflects CRA&apos;s 14% lowest federal bracket, $74,600 YMPE, $85,000 YAMPE (CPP2), and
            $68,900 EI ceiling. Canada&apos;s tax year resets every <strong>January 1</strong> — if the
            year has changed and we haven&apos;t updated the brackets yet, please{' '}
            <a
              href={updateEmailHref}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-200"
            >
              <Mail className="w-3 h-3 inline" />
              email us
            </a>{' '}
            or{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-200"
            >
              contact us
            </Link>{' '}
            so we can update it right away.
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
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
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
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 85,000"
                aria-invalid={Boolean(grossValidation.error)}
                aria-describedby={grossValidation.error ? `${formId}-salary-error` : undefined}
                className={`w-full pl-11 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${grossValidation.error
                  ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500'
                  : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {grossValidation.error && (
              <p
                id={`${formId}-salary-error`}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{grossValidation.error}</span>
              </p>
            )}
          </div>

          {/* Province / Territory */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-province`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              Province / Territory
            </label>
            <select
              id={`${formId}-province`}
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {CA_PROVINCES.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </div>

          {/* Active Tax Year (Read-Only 2026) */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Active Tax Year
            </span>
            <div className="w-full py-3 px-3 min-h-[46px] bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span>{taxYear} (Current)</span>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                CRA
              </span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons (All 7 Canadian Pay Periods incl. Semi-Monthly 24 & Biweekly 26) */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {PAY_FREQUENCIES.map(({ key: freq, label }) => (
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
                      setGrossSalaryInput(String(round2(converted)));
                    }
                    setFrequency(freq);
                  }
                }}
                className={`py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold transition-all border ${frequency === freq
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-gray-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Pre-Tax RRSP/FHSA/RPP Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '$60,000 / yr', amount: '60000', freq: 'annual' },
            { label: '$75,000 / yr', amount: '75000', freq: 'annual' },
            { label: '$100,000 / yr', amount: '100000', freq: 'annual' },
            { label: '$150,000 / yr', amount: '150000', freq: 'annual' },
            { label: '$200,000 / yr', amount: '200000', freq: 'annual' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual RRSP / FHSA / RPP Pre-Tax Deduction"
          preTaxDeductionHint="RRSP, FHSA, and RPP contributions reduce federal and provincial taxable income without lowering CPP/QPP, EI, or QPIP ceilings (2026 RRSP limit: 18% of prior earned income up to $33,810; FHSA: $8,000/yr)."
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
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-5 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay ({FREQUENCY_FACTORS[frequency]?.label.split(' ')[0]} ·{' '}
                  {selectedProvince.name})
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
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
                <span className="text-[11px] text-blue-100 block">Income Tax</span>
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
                <span className="text-[11px] text-blue-100 block">
                  {result.rawRes.isQuebec ? 'QPP / QPIP / EI' : 'CPP1 / CPP2 / EI'}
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

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Effective Income Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Federal + {selectedProvince.code} income tax as % of gross
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Statutory Retention
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Tax + {result.rawRes.isQuebec ? 'QPP/QPIP/EI' : 'CPP/CPP2/EI'}
                {result.annualPreTaxDeductions > 0 ? ' + RRSP/FHSA' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Combined Marginal Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {formatPercent(result.rawRes.federalMarginalRate)} Fed +{' '}
                {formatPercent(result.rawRes.provincialMarginalRate)} {selectedProvince.code}
              </p>
            </div>
          </div>

          {/* Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger ({selectedProvince.name})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const r = result.rawRes;
                  const csvRows: string[][] = [
                    ['Metric', 'Per Period (' + frequency + ')', 'Annualized (' + METADATA.currency + ')'],
                    ['Contractual Gross Salary', result.periodGross.toFixed(2), result.annualGross.toFixed(2)],
                    ['RRSP / FHSA / RPP Pre-Tax Deduction', round2(result.annualPreTaxDeductions / periodsPerYear).toFixed(2), result.annualPreTaxDeductions.toFixed(2)],
                    ['Federal Income Tax' + (r.isQuebec ? ' (after 16.5% QC Abatement)' : ''), round2(r.federalTax / periodsPerYear).toFixed(2), r.federalTax.toFixed(2)],
                    ['Provincial Tax (' + selectedProvince.name + ')', round2(r.provincialTax / periodsPerYear).toFixed(2), r.provincialTax.toFixed(2)],
                    [r.isQuebec ? 'QPP1 Contribution (6.30%)' : 'CPP1 Contribution (5.95%)', round2(r.cpp / periodsPerYear).toFixed(2), r.cpp.toFixed(2)],
                    [r.isQuebec ? 'QPP2 Contribution (4.00%)' : 'CPP2 Contribution (4.00%)', round2(r.cpp2 / periodsPerYear).toFixed(2), r.cpp2.toFixed(2)],
                    ['Employment Insurance (EI)', round2(r.ei / periodsPerYear).toFixed(2), r.ei.toFixed(2)],
                  ];
                  if (r.isQuebec) {
                    csvRows.push(['Quebec Parental Insurance Plan (QPIP)', round2(r.qpip / periodsPerYear).toFixed(2), r.qpip.toFixed(2)]);
                  }
                  csvRows.push(
                    ['Total Employee Deductions', round2(result.annualTotalDeductions / periodsPerYear).toFixed(2), result.annualTotalDeductions.toFixed(2)],
                    ['Net Take-Home Pay', result.periodNet.toFixed(2), result.annualNet.toFixed(2)],
                    [r.isQuebec ? 'Employer QPP1' : 'Employer CPP1', round2(r.employerCpp / periodsPerYear).toFixed(2), r.employerCpp.toFixed(2)],
                    [r.isQuebec ? 'Employer QPP2' : 'Employer CPP2', round2(r.employerCpp2 / periodsPerYear).toFixed(2), r.employerCpp2.toFixed(2)],
                    ['Employer EI (1.4x)', round2(r.employerEi / periodsPerYear).toFixed(2), r.employerEi.toFixed(2)]
                  );
                  if (r.isQuebec) {
                    csvRows.push(['Employer QPIP (0.602%)', round2(r.employerQpip / periodsPerYear).toFixed(2), r.employerQpip.toFixed(2)]);
                  }
                  csvRows.push(
                    ['Total Employer Cost (CTC)', result.periodEmployerCost.toFixed(2), result.annualEmployerCost.toFixed(2)],
                    ['Combined Marginal Tax Rate (%)', result.marginalRate.toFixed(2) + '%', result.effectiveTaxRate.toFixed(2) + '% effective'],
                    ['Province / Ruleset ID', selectedProvince.code, METADATA.rulesetId + ' (' + taxYear + ')']
                  );

                  const csvContent = csvRows
                    .map((row) => row.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `canada-${selectedProvince.code.toLowerCase()}-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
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
                    RRSP / FHSA / RPP Pre-Tax Deduction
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
                  Federal Income Tax
                  {result.rawRes.isQuebec && result.rawRes.quebecAbatement > 0
                    ? ` (after −${formatCurrency(result.rawRes.quebecAbatement, METADATA.currency, METADATA.symbol, 2)} 16.5% QC Abatement)`
                    : ''}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.federalTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  {selectedProvince.code === 'ON'
                    ? 'Ontario Basic Provincial Tax'
                    : `Provincial / Territorial Tax (${selectedProvince.code})`}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    selectedProvince.code === 'ON'
                      ? result.rawRes.provincialBasicTax
                      : result.rawRes.provincialTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {selectedProvince.code === 'ON' && result.rawRes.ontarioSurtax > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Ontario Surtax (20% &gt; $5,818 / 36% &gt; $7,446)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.ontarioSurtax,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              {selectedProvince.code === 'ON' && result.rawRes.ontarioHealthPremium > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Ontario Health Premium (OHP)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.ontarioHealthPremium,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  {result.rawRes.isQuebec
                    ? 'QPP1 Contribution (6.30%, $3,500–$74,600)'
                    : 'CPP1 Contribution (5.95%, $3,500–$74,600)'}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.cpp,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.cpp2 > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    {result.rawRes.isQuebec
                      ? 'QPP2 Contribution (4.00%, $74,600–$85,000)'
                      : 'CPP2 Contribution (4.00%, $74,600–$85,000)'}
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.cpp2,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Employment Insurance (EI {result.rawRes.isQuebec ? '1.30%' : '1.63%'} to $68,900)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.ei,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.isQuebec && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Quebec Parental Insurance Plan (QPIP 0.430% to $103,000)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.qpip,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Take-Home Pay
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Split Employer Payroll Cost Breakdown */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Employer Statutory Payroll Contributions</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pl-5">
                    <span>
                      {result.rawRes.isQuebec ? 'Employer QPP1 (6.30%)' : 'Employer CPP1 (5.95%)'}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      +
                      {formatCurrency(
                        result.rawRes.employerCpp,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  {result.rawRes.employerCpp2 > 0 && (
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pl-5">
                      <span>
                        {result.rawRes.isQuebec ? 'Employer QPP2 (4.00%)' : 'Employer CPP2 (4.00%)'}
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        +
                        {formatCurrency(
                          result.rawRes.employerCpp2,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pl-5">
                    <span>
                      Employer EI (1.4× = {result.rawRes.isQuebec ? '1.82%' : '2.282%'})
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      +
                      {formatCurrency(
                        result.rawRes.employerEi,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  {result.rawRes.isQuebec && (
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pl-5">
                      <span>Employer QPIP (0.602% to $103,000)</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        +
                        {formatCurrency(
                          result.rawRes.employerQpip,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5 border-t border-gray-100 dark:border-slate-800/80">
                    <span>Total Employer Payroll Cost (CTC)</span>
                    <span className="tabular-nums">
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

          {/* Statutory Tax Bracket Audit (Toggle Federal vs Provincial/Territorial) */}
          {activeAudits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    2026 Progressive Tax Bracket Audit
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Taxable income after RRSP/FHSA &amp; enhanced CPP/QPP deduction:{' '}
                    <strong className="tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCurrency(
                        result.rawRes.taxableIncome,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </strong>
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1">
                  <button
                    type="button"
                    onClick={() => setBracketView('federal')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${bracketView === 'federal'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    Federal (CRA)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBracketView('provincial')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${bracketView === 'provincial'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    {selectedProvince.name}
                  </button>
                </div>
              </div>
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
                    {activeAudits.map((a: TaxBracketAudit, idx: number) => (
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

          {/* Visual Allocation Bar, 7-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
          <SalaryInsightsAndExportSuite
            countryName={`${METADATA.name} (${selectedProvince.name})`}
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
              const effPre = round2(Math.min(candGross, parsedPreTax));
              const r = calculateCanadaTax(candGross, province, effPre);
              const tax = round2(r.federalTax + r.provincialTax);
              const soc = round2(r.cpp + r.cpp2 + r.ei + r.qpip);
              const tot = round2(tax + soc + effPre);
              return {
                annualNet: round2(Math.max(0, candGross - tot)),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: round2(
                  candGross + r.employerCpp + r.employerCpp2 + r.employerEi + r.employerQpip
                ),
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = round2(reqAnnual / periodsPerYear);
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Context & Exclusions (Progressive Disclosure) */}
          <details className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <summary className="cursor-pointer px-4 py-3.5 font-semibold text-slate-800 dark:text-slate-200 select-none">
              2026 Statutory Scope, Ruleset Provenance &amp; Known Exclusions ({METADATA.rulesetId})
            </summary>
            <div className="px-4 pb-4 space-y-3 border-t border-slate-200/70 dark:border-slate-800/70 pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 font-medium">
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
                    {taxYear}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Last Verified</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {METADATA.lastVerifiedDate}
                  </span>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed m-0">
                <strong className="text-slate-700 dark:text-slate-300">Scope: </strong>
                {METADATA.calculationScope}
              </p>
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Known Exclusions:
                </span>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                  {METADATA.knownExclusions.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Privacy Standard:</strong> No salary data stored or transmitted. All 2026 CRA
              &amp; provincial calculations run 100% locally in your browser.
            </span>
          </div>
        </div>
      ) : (
        /* Fresh State Prompt */
        <div className="text-center py-10 sm:py-12 px-4 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-800 space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Enter Gross Salary to Compute 2026 Canada Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your gross pay above or click a preset to inspect 2026 CRA federal &amp;
              provincial income tax, CPP1/CPP2 (or QPP/QPIP), EI, reverse net-to-gross targets, and
              employer payroll cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Privacy Standard · 100% local browser calculation</span>
          </div>
        </div>
      )}
    </div>
  );
}