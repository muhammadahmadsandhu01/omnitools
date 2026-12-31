'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  ArrowLeftRight,
  CalendarClock,
  Mail,
  AlertCircle,
} from 'lucide-react';
import {
  TaxBracket,
  calculateProgressiveTax,
  TaxBracketAudit,
  ES_COMMUNITIES,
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
   SPAIN STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: Agencia Estatal de Administración Tributaria (AEAT) & Seguridad Social
   Sources:
     - Orden PJC/297/2026 (BOE-A-2026-7296, 31/03/2026, effective 01/01/2026)
     - Ley 35/2006 (LIRPF Arts. 19.2.f, 20, 51, 57, 63, 74)
     - 2026 Autonomic Scales (Madrid, Cataluña, Andalucía, Comunitat Valenciana Ley 5/2026)
   Ruleset: ES-AEAT-2026.2
   ========================================================================= */

export const ES_2026_CONSTANTS = {
  taxYear: '2026',
  // Seguridad Social — Orden PJC/297/2026 (BOE-A-2026-7296, effective 01/01/2026)
  ssBaseMaximaMonthly: 5101.2,
  ssBaseMaximaAnnual: 61214.4, // 5,101.20 * 12
  ssBaseMinimaMonthly: 1424.4, // Art. 2.2 (SMI + 1/6)
  // Employee SS (Indefinite contract, Régimen General)
  empCommonContingenciesRate: 0.047, // Art. 4.a
  empUnemploymentRate: 0.0155, // Art. 33.2.a.1º (indefinite)
  empVocationalTrainingRate: 0.001, // Art. 33.2.c
  empMeiRate: 0.0015, // Art. 16 (0.90% total = 0.75% employer + 0.15% employee)
  empTotalBaseRate: 0.065, // 6.50%
  // Employer SS (Indefinite contract + 1.25% standard office AT/EP benchmark)
  erCommonContingenciesRate: 0.236, // Art. 4.a
  erUnemploymentRate: 0.055, // Art. 33.2.a.1º
  erFogasaRate: 0.002, // Art. 33.2.b
  erVocationalTrainingRate: 0.006, // Art. 33.2.c
  erMeiRate: 0.0075, // Art. 16
  erAtEpBenchmarkRate: 0.0125, // Standard office occupational risk tariff benchmark
  erTotalBaseRate: 0.319, // 31.90% (30.65% statutory fixed + 1.25% AT/EP benchmark)
  // Cotización Adicional de Solidaridad 2026 — Art. 17 Orden PJC/297/2026
  // Monthly thresholds × 12: €5,101.20 → €61,214.40 | €5,611.32 → €67,335.84 | €7,651.80 → €91,821.60
  solidarityBand1MaxAnnual: 67335.84, // +10% above Base Máxima
  solidarityBand2MaxAnnual: 91821.6, // +50% above Base Máxima
  solidarityBand1EmpRate: 0.0019, // 0.19% employee (of 1.15% total)
  solidarityBand1ErRate: 0.0096, // 0.96% employer (of 1.15% total)
  solidarityBand2EmpRate: 0.0021, // 0.21% employee (of 1.25% total)
  solidarityBand2ErRate: 0.0104, // 1.04% employer (of 1.25% total)
  solidarityBand3EmpRate: 0.0024, // 0.24% employee (of 1.46% total)
  solidarityBand3ErRate: 0.0122, // 1.22% employer (of 1.46% total)
  // IRPF Deductions & Allowances — LIRPF
  generalWorkExpenses: 2000, // Art. 19.2.f LIRPF
  art20Tier1Max: 14852,
  art20Tier1Reduction: 7302,
  art20Tier2Max: 17673.52,
  art20Tier2Slope: 1.75,
  art20Tier3Base: 2364.34,
  art20Tier3Max: 19747.5,
  art20Tier3Slope: 1.14,
  stateMinimoPersonal: 5550, // Art. 57 LIRPF
  individualPensionIrpfCap: 1500, // Art. 52 LIRPF individual plan cap
} as const;

export const METADATA = {
  code: 'ES',
  iso3: 'ESP',
  name: 'Spain',
  flag: '🇪🇸',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: true,
  defaultRegion: 'MD',
  rulesetId: 'ES-AEAT-2026.2',
  ruleVersion:
    'Agencia Tributaria IRPF 2026 (Escala Estatal + Autonómica) & Seguridad Social Orden PJC/297/2026',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Agencia Estatal de Administración Tributaria (AEAT) & Seguridad Social',
  sources: [
    {
      authority: 'Boletín Oficial del Estado (BOE) — Orden PJC/297/2026',
      title: 'Normas legales de cotización a la Seguridad Social para el ejercicio 2026',
      url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7296',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-03-31',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Agencia Estatal de Administración Tributaria (AEAT)',
      title: 'Ley 35/2006 (IRPF) — Escala General, Escalas Autonómicas y Art. 20',
      url: 'https://sede.agenciatributaria.gob.es/Sede/irpf.html',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 IRPF dual State scale (9.5%–24.5%) + Regional Autonomic scales (Madrid, Cataluña, Andalucía, Comunitat Valenciana Ley 5/2026, or General) with €2,000 Art. 19.2.f work expense deduction, Art. 20 low-income work reduction, and state/regional Mínimo Personal credits. Seguridad Social (Orden PJC/297/2026): 6.50% employee (incl. 0.15% MEI) and 31.90% employer benchmark (incl. 0.75% MEI + 1.25% AT/EP) up to €61,214.40/yr Base Máxima, plus 3-band 2026 Cuota de Solidaridad (1.15% / 1.25% / 1.46%) on excess gross.',
  knownExclusions: [
    'Special Expatriate Tax Regime (Ley Beckham — Art. 93 LIRPF 24% flat tax up to €600,000)',
    '12 vs. 14 Pagas monthly split (calculator annualizes pay and divides evenly across 12 months)',
    'Family situation adjustments (Situación familiar 1/2/3, dependent children, maternity, disability, or age 65+ minimums)',
    'Foral tax regimes of the Basque Country (Álava, Bizkaia, Gipuzkoa) and Navarra',
    'Self-employed (Autónomo / RETA) contribution tables and temporary-contract unemployment surcharge (1.60% vs. 1.55%)',
  ],
  disclaimerNote:
    '2026 AEAT IRPF dual scales and Seguridad Social (Orden PJC/297/2026) annualized statutory estimate for Régimen General indefinite contracts.',
  popular: true,
};

// Escala Estatal 2026 (Art. 63 LIRPF)
const ES_STATE_BRACKETS_2026: TaxBracket[] = [
  { min: 0, max: 12450, rate: 0.095, baseTax: 0 },
  { min: 12450, max: 20200, rate: 0.12, baseTax: 1182.75 },
  { min: 20200, max: 35200, rate: 0.15, baseTax: 2112.75 },
  { min: 35200, max: 60000, rate: 0.185, baseTax: 4362.75 },
  { min: 60000, max: 300000, rate: 0.225, baseTax: 8950.75 },
  { min: 300000, max: null, rate: 0.245, baseTax: 62950.75 },
];

interface RegionalIrpfConfig {
  label: string;
  minimoPersonal: number;
  brackets: TaxBracket[];
}

// 2026 Autonomic IRPF Scales & Autonomic Mínimo del Contribuyente
const ES_REGIONAL_CONFIG_2026: Record<string, RegionalIrpfConfig> = {
  // Comunidad de Madrid — D.L. 1/2010 (Ley 13/2023)
  MD: {
    label: 'Comunidad de Madrid',
    minimoPersonal: 5956.65,
    brackets: [
      { min: 0, max: 13362.22, rate: 0.085, baseTax: 0 },
      { min: 13362.22, max: 19004.63, rate: 0.107, baseTax: 1135.79 },
      { min: 19004.63, max: 35425.68, rate: 0.128, baseTax: 1739.53 },
      { min: 35425.68, max: 57320.4, rate: 0.174, baseTax: 3841.42 },
      { min: 57320.4, max: null, rate: 0.205, baseTax: 7651.1 },
    ],
  },
  // Cataluña — Código Tributario D.L. 1/2024 (Decreto-ley 5/2025)
  CT: {
    label: 'Cataluña (Catalunya)',
    minimoPersonal: 5550,
    brackets: [
      { min: 0, max: 12500, rate: 0.095, baseTax: 0 },
      { min: 12500, max: 22000, rate: 0.125, baseTax: 1187.5 },
      { min: 22000, max: 33000, rate: 0.16, baseTax: 2375.0 },
      { min: 33000, max: 53000, rate: 0.19, baseTax: 4135.0 },
      { min: 53000, max: 90000, rate: 0.215, baseTax: 7935.0 },
      { min: 90000, max: 120000, rate: 0.235, baseTax: 15890.0 },
      { min: 120000, max: 175000, rate: 0.245, baseTax: 22940.0 },
      { min: 175000, max: null, rate: 0.255, baseTax: 36415.0 },
    ],
  },
  // Andalucía — Ley 5/2021 (Decreto-ley 7/2022)
  AN: {
    label: 'Andalucía',
    minimoPersonal: 5790,
    brackets: [
      { min: 0, max: 13000, rate: 0.095, baseTax: 0 },
      { min: 13000, max: 21100, rate: 0.12, baseTax: 1235.0 },
      { min: 21100, max: 35200, rate: 0.15, baseTax: 2207.0 },
      { min: 35200, max: 60000, rate: 0.185, baseTax: 4322.0 },
      { min: 60000, max: null, rate: 0.225, baseTax: 8910.0 },
    ],
  },
  // Comunitat Valenciana — Ley 13/1997 (Ley 5/2026, effective 01/01/2026)
  VC: {
    label: 'Comunitat Valenciana',
    minimoPersonal: 6105,
    brackets: [
      { min: 0, max: 12000, rate: 0.088, baseTax: 0 },
      { min: 12000, max: 22000, rate: 0.117, baseTax: 1056.0 },
      { min: 22000, max: 32000, rate: 0.146, baseTax: 2226.0 },
      { min: 32000, max: 42000, rate: 0.17, baseTax: 3686.0 },
      { min: 42000, max: 52000, rate: 0.194, baseTax: 5386.0 },
      { min: 52000, max: 62000, rate: 0.219, baseTax: 7326.0 },
      { min: 62000, max: 72000, rate: 0.244, baseTax: 9516.0 },
      { min: 72000, max: 100000, rate: 0.261, baseTax: 11956.0 },
      { min: 100000, max: 150000, rate: 0.2735, baseTax: 19264.0 },
      { min: 150000, max: 200000, rate: 0.2835, baseTax: 32939.0 },
      { min: 200000, max: null, rate: 0.2935, baseTax: 47114.0 },
    ],
  },
  // General / Standard Complementary Scale (Art. 65 / Castilla-La Mancha benchmark)
  GEN: {
    label: 'General / Benchmark',
    minimoPersonal: 5550,
    brackets: [
      { min: 0, max: 12450, rate: 0.095, baseTax: 0 },
      { min: 12450, max: 20200, rate: 0.12, baseTax: 1182.75 },
      { min: 20200, max: 35200, rate: 0.15, baseTax: 2112.75 },
      { min: 35200, max: 60000, rate: 0.185, baseTax: 4362.75 },
      { min: 60000, max: null, rate: 0.225, baseTax: 8950.75 },
    ],
  },
};

export interface SpainTaxBreakdown {
  incomeTax: number;
  netStateTax: number;
  netRegionalTax: number;
  stateCredit: number;
  regionalCredit: number;
  regionalMinimoPersonal: number;
  regionalLabel: string;
  baseLiquidable: number;
  generalExpensesDeduction: number;
  art20Reduction: number;
  employeeBaseSocial: number;
  employeeSolidarity: number;
  employeeSocial: number;
  employerBaseSocial: number;
  employerSolidarity: number;
  employerSocial: number;
  ssBaseCotizacion: number;
  ssExcessOverCap: number;
  audits: TaxBracketAudit[];
  regionalAudits: TaxBracketAudit[];
  marginalRate: number;
}

/**
 * Computes 2026 Spain IRPF (State + Autonomic) and Seguridad Social (Orden PJC/297/2026).
 *
 * IMPORTANT (LGSS Art. 147 & LIRPF Art. 51):
 * `grossAnnual` is the full contractual gross salary used for Seguridad Social (Base Máxima
 * €61,214.40/yr + 3-band Cuota de Solidaridad). `preTaxIrpfDeduction` (Plan de Pensiones /
 * Retribución Flexible) reduces IRPF `baseLiquidable` ONLY — never Employee or Employer SS.
 */
export function calculateSpainTax(
  grossAnnual: number,
  community = 'MD',
  _taxYear = '2026',
  preTaxIrpfDeduction = 0
): SpainTaxBreakdown {
  void _taxYear;
  const safeGross = Math.max(0, grossAnnual);
  const safePreTax = Math.min(safeGross, Math.max(0, preTaxIrpfDeduction));

  // 1. Seguridad Social Régimen General — Orden PJC/297/2026 (BOE-A-2026-7296)
  const ssBaseCotizacion = Math.min(ES_2026_CONSTANTS.ssBaseMaximaAnnual, safeGross);
  const employeeBaseSocial = ssBaseCotizacion * ES_2026_CONSTANTS.empTotalBaseRate;
  const employerBaseSocial = ssBaseCotizacion * ES_2026_CONSTANTS.erTotalBaseRate;

  // 2. Cuota Adicional de Solidaridad 2026 (Art. 17 Orden PJC/297/2026) on gross > €61,214.40/yr
  let employeeSolidarity = 0;
  let employerSolidarity = 0;
  const ssExcessOverCap = Math.max(0, safeGross - ES_2026_CONSTANTS.ssBaseMaximaAnnual);

  if (ssExcessOverCap > 0) {
    const band1Width = Math.max(
      0,
      Math.min(safeGross, ES_2026_CONSTANTS.solidarityBand1MaxAnnual) -
      ES_2026_CONSTANTS.ssBaseMaximaAnnual
    );
    const band2Width = Math.max(
      0,
      Math.min(safeGross, ES_2026_CONSTANTS.solidarityBand2MaxAnnual) -
      ES_2026_CONSTANTS.solidarityBand1MaxAnnual
    );
    const band3Width = Math.max(0, safeGross - ES_2026_CONSTANTS.solidarityBand2MaxAnnual);

    employeeSolidarity =
      band1Width * ES_2026_CONSTANTS.solidarityBand1EmpRate +
      band2Width * ES_2026_CONSTANTS.solidarityBand2EmpRate +
      band3Width * ES_2026_CONSTANTS.solidarityBand3EmpRate;

    employerSolidarity =
      band1Width * ES_2026_CONSTANTS.solidarityBand1ErRate +
      band2Width * ES_2026_CONSTANTS.solidarityBand2ErRate +
      band3Width * ES_2026_CONSTANTS.solidarityBand3ErRate;
  }

  const employeeSocial = employeeBaseSocial + employeeSolidarity;
  const employerSocial = employerBaseSocial + employerSolidarity;

  // 3. IRPF Taxable Base (Base Liquidable General)
  // Art. 19.2.a LIRPF: mandatory employee SS (incl. solidarity share) is deductible
  const rendimientoNetoPreArt20 = Math.max(0, safeGross - employeeSocial);

  // Art. 20 LIRPF: Reducción por obtención de rendimientos del trabajo (low-income)
  let art20Reduction = 0;
  if (rendimientoNetoPreArt20 > 0 && rendimientoNetoPreArt20 < ES_2026_CONSTANTS.art20Tier3Max) {
    if (rendimientoNetoPreArt20 <= ES_2026_CONSTANTS.art20Tier1Max) {
      art20Reduction = ES_2026_CONSTANTS.art20Tier1Reduction;
    } else if (rendimientoNetoPreArt20 <= ES_2026_CONSTANTS.art20Tier2Max) {
      art20Reduction =
        ES_2026_CONSTANTS.art20Tier1Reduction -
        ES_2026_CONSTANTS.art20Tier2Slope *
        (rendimientoNetoPreArt20 - ES_2026_CONSTANTS.art20Tier1Max);
    } else {
      art20Reduction = Math.max(
        0,
        ES_2026_CONSTANTS.art20Tier3Base -
        ES_2026_CONSTANTS.art20Tier3Slope *
        (rendimientoNetoPreArt20 - ES_2026_CONSTANTS.art20Tier2Max)
      );
    }
  }

  // Art. 19.2.f LIRPF: €2,000 general deductible expenses (capped at net work income)
  const generalExpensesDeduction = Math.min(
    ES_2026_CONSTANTS.generalWorkExpenses,
    rendimientoNetoPreArt20
  );

  // Art. 20 cannot push net work income below 0
  const postExpenses = Math.max(0, rendimientoNetoPreArt20 - generalExpensesDeduction);
  const appliedArt20 = Math.min(postExpenses, art20Reduction);
  const rendimientoNetoReducido = Math.max(0, postExpenses - appliedArt20);

  // Plan de Pensiones / Retribución Flexible reduces IRPF Base Liquidable ONLY
  const baseLiquidable = Math.max(0, rendimientoNetoReducido - safePreTax);

  // 4. Dual State + Regional IRPF Scales
  const regionalConfig = ES_REGIONAL_CONFIG_2026[community] || ES_REGIONAL_CONFIG_2026.GEN;
  const stateRes = calculateProgressiveTax(baseLiquidable, ES_STATE_BRACKETS_2026);
  const regionalRes = calculateProgressiveTax(baseLiquidable, regionalConfig.brackets);

  // 5. Mínimo Personal y Familiar Credits (State €5,550 + Regional Autonomic Minimum)
  const stateCredit = calculateProgressiveTax(
    ES_2026_CONSTANTS.stateMinimoPersonal,
    ES_STATE_BRACKETS_2026
  ).totalTax;
  const regionalCredit = calculateProgressiveTax(
    regionalConfig.minimoPersonal,
    regionalConfig.brackets
  ).totalTax;

  const netStateTax = Math.max(0, stateRes.totalTax - stateCredit);
  const netRegionalTax = Math.max(0, regionalRes.totalTax - regionalCredit);
  const incomeTax = netStateTax + netRegionalTax;

  return {
    incomeTax,
    netStateTax,
    netRegionalTax,
    stateCredit,
    regionalCredit,
    regionalMinimoPersonal: regionalConfig.minimoPersonal,
    regionalLabel: regionalConfig.label,
    baseLiquidable,
    generalExpensesDeduction,
    art20Reduction: appliedArt20,
    employeeBaseSocial,
    employeeSolidarity,
    employeeSocial,
    employerBaseSocial,
    employerSolidarity,
    employerSocial,
    ssBaseCotizacion,
    ssExcessOverCap,
    audits: stateRes.audits,
    regionalAudits: regionalRes.audits,
    marginalRate: baseLiquidable > 0 ? stateRes.marginalRate + regionalRes.marginalRate : 0,
  };
}

/**
 * 60-iteration binary search solving required Annual Gross EUR for a target Annual Net EUR.
 */
export function solveSpainGrossFromTargetNet(
  targetAnnualNet: number,
  community = 'MD',
  annualPreTax = 0
): number {
  if (targetAnnualNet <= 0) return 0;
  let low = targetAnnualNet;
  let high = Math.max(targetAnnualNet * 2.4 + annualPreTax * 2, 10000);

  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    const effPre = Math.min(mid, annualPreTax);
    const r = calculateSpainTax(mid, community, '2026', effPre);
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
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  return { value: normalized, rejectedNegative };
}

const TAX_YEAR_UPDATE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'KivaroTools Spain Salary Calculator — Tax Year Update Request'
)}`;

export default function SpainSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [mode, setMode] = useState<'gross_to_net' | 'net_to_gross'>('gross_to_net');
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [targetNetInput, setTargetNetInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [community, setCommunity] = useState<string>('MD');
  const [auditScaleTab, setAuditScaleTab] = useState<'state' | 'regional'>('state');
  const [inputWarning, setInputWarning] = useState<string>('');

  const parsedGross = useMemo(() => {
    const val = parseFloat(grossSalaryInput);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [grossSalaryInput]);

  const parsedTargetNet = useMemo(() => {
    const val = parseFloat(targetNetInput);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [targetNetInput]);

  const parsedPreTax = useMemo(() => {
    const val = parseFloat(preTaxDeductionInput);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;

  const annualGross = useMemo(() => {
    if (mode === 'gross_to_net') {
      return parsedGross * periodsPerYear;
    }
    const targetAnnualNet = parsedTargetNet * periodsPerYear;
    if (targetAnnualNet <= 0) return 0;
    return solveSpainGrossFromTargetNet(targetAnnualNet, community, parsedPreTax);
  }, [mode, parsedGross, parsedTargetNet, periodsPerYear, community, parsedPreTax]);

  const result = useMemo(() => {
    if (annualGross <= 0) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);

    // Full annualGross goes to SS; effectivePreTax reduces IRPF Base Liquidable ONLY
    const res = calculateSpainTax(annualGross, community, taxYear, effectivePreTax);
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
      regionalAudits: res.regionalAudits,
      rawRes: res,
    };
  }, [annualGross, periodsPerYear, taxYear, community, parsedPreTax]);

  const handleGrossChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setGrossSalaryInput(value);
    setInputWarning(
      rejectedNegative
        ? 'Negative salary values are not allowed. Enter 0 or a positive EUR amount.'
        : ''
    );
  };

  const handleTargetNetChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setTargetNetInput(value);
    setInputWarning(
      rejectedNegative
        ? 'Negative target net values are not allowed. Enter 0 or a positive EUR amount.'
        : ''
    );
  };

  const handlePreTaxChange = (raw: string) => {
    const { value, rejectedNegative } = sanitizePositiveDecimalInput(raw);
    setPreTaxDeductionInput(value);
    if (rejectedNegative) {
      setInputWarning('Plan de Pensiones / Retribución Flexible deduction must be 0 or positive.');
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

  const activeAuditRows =
    auditScaleTab === 'state' ? result?.audits || [] : result?.regionalAudits || [];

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
          <span className="text-4xl select-none" role="img" aria-label="Spain Flag">
            {METADATA.flag}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                Spain Salary Calculator 2026
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>2026 AEAT &amp; SS Verified</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate Spain gross-to-net take-home pay, reverse net-to-gross salary, regional IRPF
              (Madrid, Cataluña, Andalucía, Valencia), 2026 Seguridad Social &amp; Solidarity Fee,
              and employer payroll cost in EUR ({taxYear}).
            </p>
          </div>
        </div>

        {/* Active Tax Year & Update Notification Banner */}
        <div
          role="note"
          aria-label="Spain Tax Year Notice"
          className="flex items-start gap-2.5 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
        >
          <CalendarClock
            className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">Active Tax Year: 2026</strong> —
            Spain&apos;s fiscal year runs <strong>1 January – 31 December</strong> (currently
            updated for <strong>2026 AEAT IRPF</strong> &amp;{' '}
            <strong>Orden PJC/297/2026 Seguridad Social</strong>). If the tax year has changed and
            we haven&apos;t updated the brackets, Base Máxima, MEI, or Solidarity Fee yet, please{' '}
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
            <span className="font-semibold text-slate-800 dark:text-slate-200 break-words">
              {METADATA.sourceAuthority}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.rulesetId}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {taxYear} (Current)
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {METADATA.lastVerifiedDate}
            </span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Statutory Scope:{' '}
          </span>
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
            Tax Year {taxYear} · EUR (€) · Régimen General
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Primary Amount Input */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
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
                placeholder={mode === 'gross_to_net' ? 'e.g. 50000' : 'e.g. 3000'}
                className="w-full pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
          </div>

          {/* Autonomous Community */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-community`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Comunidad Autónoma (Regional IRPF Scale)
            </label>
            <select
              id={`${formId}-community`}
              value={community}
              onChange={(e) => setCommunity(e.target.value)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {ES_COMMUNITIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline Validation Warning */}
        {inputWarning && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{inputWarning}</span>
          </div>
        )}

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
                  onClick={() => handleFrequencyChange(freq)}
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

        {/* Quick Salary Presets & Pre-Tax Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '€28,000 / yr', amount: '28000', freq: 'annual' },
            { label: '€40,000 / yr', amount: '40000', freq: 'annual' },
            { label: '€55,000 / yr', amount: '55000', freq: 'annual' },
            { label: '€80,000 / yr', amount: '80000', freq: 'annual' },
            { label: '€3,000 / mo', amount: '3000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setInputWarning('');
            if (mode === 'net_to_gross') {
              setTargetNetInput(amt);
            } else {
              setGrossSalaryInput(amt);
            }
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual Plan de Pensiones / Retribución Flexible (IRPF Only)"
          preTaxDeductionHint="Reduces IRPF Base Liquidable only (individual Plan de Pensiones cap: €1,500/yr under LIRPF Art. 52). Does not reduce Seguridad Social (LGSS Art. 147)."
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay (or Required Gross in Reverse Mode) */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  {mode === 'net_to_gross'
                    ? `Required Gross Salary (${frequency})`
                    : `Estimated Take-Home Pay (${frequency})`}
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.periodGross : result.periodNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-blue-100 block">
                  {mode === 'net_to_gross' ? 'Required Annual Gross' : 'Annual Net Salary'}
                </span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.annualGross : result.annualNet,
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
                  {mode === 'net_to_gross' ? `Target Net (${frequency})` : `Gross (${frequency})`}
                </span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(
                    mode === 'net_to_gross' ? result.periodNet : result.periodGross,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">IRPF Income Tax</span>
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
                <span className="text-[11px] text-blue-100 block">Seguridad Social</span>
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
                Effective IRPF Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                State + {result.rawRes.regionalLabel} IRPF as share of gross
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
                IRPF + Seguridad Social + pre-tax deductions
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Combined Marginal IRPF Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                State + regional rate on your next {METADATA.currency} of Base Liquidable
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
                  const csvRows = [
                    [
                      'Metric',
                      'Per Period (' + frequency + ')',
                      'Annualized (' + METADATA.currency + ')',
                    ],
                    [
                      'Contractual Gross Salary',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'IRPF State Portion (Cuota Estatal)',
                      (result.rawRes.netStateTax / periodsPerYear).toFixed(2),
                      result.rawRes.netStateTax.toFixed(2),
                    ],
                    [
                      `IRPF Regional Portion (${result.rawRes.regionalLabel})`,
                      (result.rawRes.netRegionalTax / periodsPerYear).toFixed(2),
                      result.rawRes.netRegionalTax.toFixed(2),
                    ],
                    [
                      'Total Statutory Income Tax (IRPF)',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Employee Seguridad Social (6.50% up to €61,214.40)',
                      (result.rawRes.employeeBaseSocial / periodsPerYear).toFixed(2),
                      result.rawRes.employeeBaseSocial.toFixed(2),
                    ],
                    [
                      'Employee Cuota de Solidaridad (2026 Excess Fee)',
                      (result.rawRes.employeeSolidarity / periodsPerYear).toFixed(2),
                      result.rawRes.employeeSolidarity.toFixed(2),
                    ],
                    [
                      'Plan de Pensiones / Retribución Flexible (IRPF Only)',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                      result.annualPreTaxDeductions.toFixed(2),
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
                      'Employer Seguridad Social (31.90% up to €61,214.40)',
                      (result.rawRes.employerBaseSocial / periodsPerYear).toFixed(2),
                      result.rawRes.employerBaseSocial.toFixed(2),
                    ],
                    [
                      'Employer Cuota de Solidaridad (2026 Excess Fee)',
                      (result.rawRes.employerSolidarity / periodsPerYear).toFixed(2),
                      result.rawRes.employerSolidarity.toFixed(2),
                    ],
                    [
                      'Total Employer Payroll Cost (Coste Empresa)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective IRPF Rate / Total Retention (%)',
                      result.effectiveTaxRate.toFixed(2) + '%',
                      result.effectiveTotalRate.toFixed(2) + '%',
                    ],
                    ['Autonomous Community', community, result.rawRes.regionalLabel],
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
                    String(METADATA.name || 'salary')
                      .toLowerCase()
                      .replace(/\s+/g, '-') +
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
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary (Salario Bruto Anual)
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
                    Plan de Pensiones / Retribución Flexible (IRPF Base Only)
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
                  IRPF — State + {result.rawRes.regionalLabel} (Estatal{' '}
                  {formatCurrency(result.rawRes.netStateTax, METADATA.currency, METADATA.symbol, 2)}{' '}
                  + Autonómica{' '}
                  {formatCurrency(
                    result.rawRes.netRegionalTax,
                    METADATA.currency,
                    METADATA.symbol,
                    2
                  )}
                  )
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.incomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Seguridad Social — Employee 6.50% (incl. 0.15% MEI · capped at €61,214.40)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.employeeBaseSocial,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {result.rawRes.employeeSolidarity > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Cuota de Solidaridad 2026 — Employee Share (0.19%–0.24% above €61,214.40)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.employeeSolidarity,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income (Salario Neto Anual)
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

              {/* Separate Total Employer Cost (Coste Empresa) Section */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Employer Payroll Cost (Coste Empresa — Paid Above Gross)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>
                      Employer Seguridad Social (31.90% incl. 0.75% MEI + 1.25% AT/EP · capped at
                      €61,214.40)
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      +
                      {formatCurrency(
                        result.rawRes.employerBaseSocial,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  {result.rawRes.employerSolidarity > 0 && (
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        Employer Cuota de Solidaridad 2026 (0.96%–1.22% above €61,214.40)
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        +
                        {formatCurrency(
                          result.rawRes.employerSolidarity,
                          METADATA.currency,
                          METADATA.symbol,
                          METADATA.decimals
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Total Employer Payroll Cost (Coste Total Empresa)</span>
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

          {/* Statutory Tax Bracket Audit (State + Regional Toggle & Mínimo Personal Credits) */}
          {(result.audits.length > 0 || result.regionalAudits.length > 0) && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    2026 IRPF Marginal Bracket Audit
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Base Liquidable:{' '}
                    <strong className="text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatCurrency(
                        result.rawRes.baseLiquidable,
                        METADATA.currency,
                        METADATA.symbol,
                        2
                      )}
                    </strong>{' '}
                    (after SS, €{result.rawRes.generalExpensesDeduction.toFixed(0)} Art. 19.2.f
                    {result.rawRes.art20Reduction > 0
                      ? `, €${result.rawRes.art20Reduction.toFixed(2)} Art. 20`
                      : ''}
                    {result.annualPreTaxDeductions > 0
                      ? `, €${result.annualPreTaxDeductions.toFixed(2)} pre-tax`
                      : ''}
                    )
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="IRPF Scale Selection"
                  className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1 border border-slate-200 dark:border-slate-700"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={auditScaleTab === 'state'}
                    onClick={() => setAuditScaleTab('state')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${auditScaleTab === 'state'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    State (Estatal)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={auditScaleTab === 'regional'}
                    onClick={() => setAuditScaleTab('regional')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${auditScaleTab === 'regional'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    Regional ({community})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[540px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">Base Liquidable Bracket</th>
                      <th className="py-2 px-2">
                        {auditScaleTab === 'state' ? 'State Rate' : `${community} Rate`}
                      </th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Gross Tax in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {activeAuditRows.map((a: TaxBracketAudit, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40">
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Mínimo Personal Credit ({auditScaleTab === 'state' ? '€5,550.00 State' : `€${result.rawRes.regionalMinimoPersonal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${result.rawRes.regionalLabel}`}):{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                    −
                    {formatCurrency(
                      auditScaleTab === 'state'
                        ? result.rawRes.stateCredit
                        : result.rawRes.regionalCredit,
                      METADATA.currency,
                      METADATA.symbol,
                      2
                    )}
                  </strong>
                </span>
                <span>
                  Net {auditScaleTab === 'state' ? 'State' : 'Regional'} IRPF:{' '}
                  <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(
                      auditScaleTab === 'state'
                        ? result.rawRes.netStateTax
                        : result.rawRes.netRegionalTax,
                      METADATA.currency,
                      METADATA.symbol,
                      2
                    )}
                  </strong>
                </span>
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
              const effPre = Math.min(candGross, parsedPreTax);
              const r = calculateSpainTax(candGross, community, taxYear, effPre);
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
              setMode('gross_to_net');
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
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Local Calculation Privacy Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Calculation:</strong> Tax arithmetic runs locally in your browser so
              your salary figures are not sent to a server.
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
              {mode === 'net_to_gross'
                ? 'Enter Target Net Pay to Solve Required Gross Salary'
                : 'Enter Gross Salary to Compute 2026 Spain Take-Home Pay'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual pay above (or pick a quick preset) to view 2026 AEAT regional
              IRPF, Seguridad Social (6.50% up to €61,214.40 + Solidarity Fee), multi-period net
              pay, and employer payroll cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Calculations run locally in your browser</span>
          </div>
        </div>
      )}
    </div>
  );
}