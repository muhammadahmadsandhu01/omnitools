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
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Users,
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
   FRANCE STATUTORY SALARY CALCULATOR ENGINE
   Authority: Direction Générale des Finances Publiques (DGFiP) / URSSAF
   Tax Year: 2026 (1 January 2026 – 31 December 2026)
   Ruleset: FR-DGFIP-2026.2
   ========================================================================= */

export type FranceEmployeeStatus = 'cadre' | 'non_cadre';

export type FranceHouseholdStatus =
  | 'single'
  | 'single_1_child'
  | 'single_2_children'
  | 'married_0_children'
  | 'married_1_child'
  | 'married_2_children'
  | 'married_3_children';

export interface FranceTaxOptions {
  /** Private-sector status: 'cadre' (executive, includes APEC & mandatory 1.50% T1 employer prévoyance) or 'non_cadre' */
  employeeStatus?: FranceEmployeeStatus;
  /** Quotient Familial household configuration (parts fiscales) */
  householdStatus?: FranceHouseholdStatus;
  /** Voluntary annual PER (Plan Épargne Retraite) contribution — reduces IR taxable income ONLY, never URSSAF social charges */
  perDeductionAnnual?: number;
}

export const FR_HOUSEHOLD_OPTIONS: ReadonlyArray<{
  id: FranceHouseholdStatus;
  label: string;
  parts: number;
  baseParts: number;
  isJoint: boolean;
  maxQfAdvantage: number;
}> = [
  {
    id: 'single',
    label: 'Single Adult (1 part fiscale)',
    parts: 1.0,
    baseParts: 1.0,
    isJoint: false,
    maxQfAdvantage: 0,
  },
  {
    id: 'single_1_child',
    label: 'Single Parent · 1 Child (2.0 parts)',
    parts: 2.0,
    baseParts: 1.0,
    isJoint: false,
    maxQfAdvantage: 4262, // 2026 official single-parent first-child cap (Service-Public F1419)
  },
  {
    id: 'single_2_children',
    label: 'Single Parent · 2 Children (2.5 parts)',
    parts: 2.5,
    baseParts: 1.0,
    isJoint: false,
    maxQfAdvantage: 4262 + 1807, // €6,069
  },
  {
    id: 'married_0_children',
    label: 'Married / PACS · No Children (2.0 parts)',
    parts: 2.0,
    baseParts: 2.0,
    isJoint: true,
    maxQfAdvantage: 0,
  },
  {
    id: 'married_1_child',
    label: 'Married / PACS · 1 Child (2.5 parts)',
    parts: 2.5,
    baseParts: 2.0,
    isJoint: true,
    maxQfAdvantage: 1807, // €1,807 per extra half-share
  },
  {
    id: 'married_2_children',
    label: 'Married / PACS · 2 Children (3.0 parts)',
    parts: 3.0,
    baseParts: 2.0,
    isJoint: true,
    maxQfAdvantage: 3614, // 2 × €1,807
  },
  {
    id: 'married_3_children',
    label: 'Married / PACS · 3 Children (4.0 parts)',
    parts: 4.0,
    baseParts: 2.0,
    isJoint: true,
    maxQfAdvantage: 7228, // 4 × €1,807 (3rd child = 1 full part = 2 half-shares)
  },
] as const;

export const FR_2026_CONSTANTS = {
  taxYear: '2026',
  // 2026 Social Security Ceiling (PASS / PMSS — BOSS / URSSAF)
  passAnnual: 48060,
  pmssMonthly: 4005,
  pass4Annual: 192240, // 4 × PASS (CSG 98.25% cap, APEC cap, Unemployment/AGS cap)
  pass8Annual: 384480, // 8 × PASS (Agirc-Arrco T2 & CET cap)
  // 2026 Barème Progressif IR (Loi n° 2026-103, +0.9% indexation — Service-Public F1419)
  irT1Max: 11600,
  irT2Max: 29579,
  irT3Max: 84577,
  irT4Max: 181917,
  // 2026 10% Abattement pour Frais Professionnels (impots.gouv.fr)
  abattementRate: 0.1,
  abattementMin: 509,
  abattementMax: 14555,
  // 2026 Plafonnement du Quotient Familial (Service-Public F1419 / F2705)
  qfHalfShareCap: 1807,
  qfSingleParentFirstChildCap: 4262,
  // 2026 Décote (economie.gouv.fr)
  decoteRate: 0.4525,
  decoteForfaitSingle: 897,
  decoteForfaitJoint: 1483,
  // 2026 PER Statutory Cap (10% of 8 × PASS)
  perMaxCap: 38448,
  // 2026 CEHR (Contribution Exceptionnelle sur les Hauts Revenus — CGI Art. 223 sexies)
  cehrSingleT1: 250000,
  cehrSingleT2: 500000,
  cehrJointT1: 500000,
  cehrJointT2: 1000000,
  cehrRate1: 0.03,
  cehrRate2: 0.04,
  // 2026 Employee Social Contribution Rates (URSSAF & Agirc-Arrco Circulaire 2025-16-SG-DRJ)
  empVieillessePlaf: 0.069, // ≤ 1 PASS
  empVieillesseDeplaf: 0.004, // Total gross
  empAgircT1: 0.0315, // ≤ 1 PASS
  empCegT1: 0.0086, // ≤ 1 PASS
  empAgircT2: 0.0864, // 1–8 PASS
  empCegT2: 0.0108, // 1–8 PASS
  empCet: 0.0014, // 0–8 PASS only when gross > 1 PASS
  empApec: 0.00024, // Cadre only, ≤ 4 PASS
  csgBaseFactor: 0.9825, // Applied up to 4 PASS; 100% above 4 PASS
  empCsgDeductible: 0.068,
  empCsgNonDeductible: 0.024,
  empCrdsNonDeductible: 0.005,
  // 2026 Employer Social Contribution Rates (Standard Private-Sector Baseline, Excl. RGDU)
  erMaladie: 0.13, // Standard rate on total gross
  erCsa: 0.003, // Contribution Solidarité Autonomie
  erVieillessePlaf: 0.0855, // ≤ 1 PASS
  erVieillesseDeplaf: 0.0211, // 2026 rate (increased from 2.02%)
  erAllocFamiliales: 0.0525, // Standard rate on total gross
  erChomage: 0.04, // Unédic 4.00% ≤ 4 PASS
  erAgs: 0.0025, // AGS 0.25% ≤ 4 PASS
  erAgircT1: 0.0472, // ≤ 1 PASS
  erCegT1: 0.0129, // ≤ 1 PASS
  erAgircT2: 0.1295, // 1–8 PASS
  erCegT2: 0.0162, // 1–8 PASS
  erCet: 0.0021, // 0–8 PASS only when gross > 1 PASS
  erApec: 0.00036, // Cadre only, ≤ 4 PASS
  erPrevoyanceCadreT1: 0.015, // Mandatory ANI 2017 employer death/disability cover on T1 (Cadre only)
  erFnal: 0.001, // <50 employees baseline (0.50% for ≥50)
  erAtMpBaseline: 0.01, // Representative office AT/MP baseline (varies by company risk code)
} as const;

export const FR_2026_IR_BRACKETS: TaxBracket[] = [
  { min: 0, max: 11600, rate: 0.0, baseTax: 0 },
  { min: 11600, max: 29579, rate: 0.11, baseTax: 0 },
  { min: 29579, max: 84577, rate: 0.3, baseTax: 1977.69 },
  { min: 84577, max: 181917, rate: 0.41, baseTax: 18477.09 },
  { min: 181917, max: null, rate: 0.45, baseTax: 58386.49 },
];

export const METADATA = {
  code: 'FR',
  iso3: 'FRA',
  name: 'France',
  flag: '🇫🇷',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'] as const,
  hasRegions: false,
  rulesetId: 'FR-DGFIP-2026.2',
  ruleVersion:
    'Loi de Finances 2026 (Loi n° 2026-103), CGI Art. 197 & URSSAF / Agirc-Arrco 2026',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'Direction Générale des Finances Publiques (DGFiP) & URSSAF',
  sources: [
    {
      authority: 'Service-Public.gouv.fr / DGFiP',
      title: 'Barème progressif de l’impôt sur le revenu 2026 (Loi n° 2026-103) & Quotient Familial',
      url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-02-19',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Ministère de l’Économie (economie.gouv.fr)',
      title: 'Décote de l’impôt sur le revenu 2026 (€897 single / €1,483 joint, 45.25%)',
      url: 'https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mon-impot-sur-le-revenu/pouvez-vous-beneficier-de-la-decote-de-limpot-sur-le-revenu',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-02-20',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'URSSAF & BOSS',
      title: 'Plafond de la Sécurité sociale 2026 (PASS €48,060 / PMSS €4,005) & Taux de cotisations secteur privé',
      url: 'https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html',
      sourceType: 'GOVERNMENT',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'Agirc-Arrco',
      title: 'Cotisations au régime Agirc-Arrco 2026 (Tranches 1 & 2, CEG, CET, APEC)',
      url: 'https://reglementation.agirc-arrco.fr/home/baremes/listes-area/baremes-1/cotisations-au-regime-agirc-arrco-en-2026.html',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2025-10-30',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 Loi de Finances Barème IR (0%/11%/30%/41%/45%; €11,600–€181,917), Quotient Familial (1–4 parts with €1,807 / €4,262 plafonnement), 2026 Décote (€897/€1,483), 10% Abattement (€509–€14,555), CEHR (3%–4% >€250k/€500k), PER IR-only relief (up to €38,448), and itemized 2026 URSSAF/Agirc-Arrco/CSG-CRDS/APEC contributions anchored to €48,060 PASS.',
  knownExclusions: [
    '2026 RGDU (Réduction Générale Dégressive Unique) employer-side reductions for lower salaries below 3× SMIC — employer Superbrut reflects standard full-rate private-sector URSSAF charges',
    'Company-specific Mutuelle (complementary health insurance), Ticket Restaurant meal vouchers, and employer-specific Versement Mobilité / AT-MP risk surcharges',
    'Alsace-Moselle local health insurance surcharge (+1.30% employee contribution)',
    'Impatriate Tax Regime (Article 155 B CGI — 30%–50% exemption) and itemized Frais Réels deductions in lieu of the standard 10% abattement',
    'CDHR (Contribution Différentielle sur les Hauts Revenus 20% minimum floor) and specific tax credits (childcare, domestic help, charitable donations)',
  ],
  disclaimerNote:
    'Models 2026 DGFiP Barème IR, Quotient Familial, Décote, CEHR, PER IR-only relief, and itemized 2026 URSSAF/Agirc-Arrco/CSG-CRDS payroll deductions (PASS €48,060). Excludes RGDU low-wage employer relief, company mutuelle, and Alsace-Moselle local surcharge.',
  popular: true,
};

export interface FranceSocialBreakdown {
  vieillessePlaf: number;
  vieillesseDeplaf: number;
  agircArrcoT1: number;
  agircArrcoT2: number;
  cet: number;
  apec: number;
  csgDeductible: number;
  csgNonDeductible: number;
  crdsNonDeductible: number;
  deductibleTotal: number;
  nonDeductibleTotal: number;
  totalEmployeeSocial: number;
}

export interface FranceEmployerBreakdown {
  maladieCsa: number;
  vieillessePlaf: number;
  vieillesseDeplaf: number;
  allocFamiliales: number;
  chomageAgs: number;
  agircArrcoTotal: number;
  apecAndPrevoyanceCadre: number;
  fnalAndAtMpBaseline: number;
  totalEmployerSocial: number;
}

export interface FranceTaxResult {
  incomeTax: number;
  irBeforeDecote: number;
  decote: number;
  cehr: number;
  qfPlafonnementApplied: boolean;
  socialContributions: number;
  employerContributions: number;
  netBeforeTax: number;
  netImposableBeforeAbattement: number;
  fraisPro: number;
  effectivePerDeduction: number;
  netTaxableIncome: number;
  perTaxSaved: number;
  parts: number;
  socialBreakdown: FranceSocialBreakdown;
  employerBreakdown: FranceEmployerBreakdown;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

function computeIrAndCehr(
  netTaxableIncome: number,
  household: (typeof FR_HOUSEHOLD_OPTIONS)[number]
): {
  irBeforeDecote: number;
  decote: number;
  irAfterDecote: number;
  cehr: number;
  qfPlafonnementApplied: boolean;
  audits: TaxBracketAudit[];
  marginalRate: number;
} {
  const C = FR_2026_CONSTANTS;
  if (netTaxableIncome <= 0) {
    return {
      irBeforeDecote: 0,
      decote: 0,
      irAfterDecote: 0,
      cehr: 0,
      qfPlafonnementApplied: false,
      audits: [],
      marginalRate: 0,
    };
  }

  // Step 1: Compute IR using actual household parts
  const quotient = netTaxableIncome / household.parts;
  const actualEval = calculateProgressiveTax(quotient, FR_2026_IR_BRACKETS);
  const irActual = actualEval.totalTax * household.parts;

  // Step 2: Check Plafonnement du Quotient Familial when extra parts > 0
  let irBeforeDecote = irActual;
  let qfPlafonnementApplied = false;
  let audits = actualEval.audits.map((a) => ({
    ...a,
    taxableAmountInBracket: a.taxableAmountInBracket * household.parts,
    taxForBracket: a.taxForBracket * household.parts,
  }));
  let marginalRate = actualEval.marginalRate;

  if (household.parts > household.baseParts && household.maxQfAdvantage > 0) {
    const baseQuotient = netTaxableIncome / household.baseParts;
    const baseEval = calculateProgressiveTax(baseQuotient, FR_2026_IR_BRACKETS);
    const irBase = baseEval.totalTax * household.baseParts;
    const minAllowedIr = Math.max(0, irBase - household.maxQfAdvantage);
    if (irActual < minAllowedIr) {
      irBeforeDecote = minAllowedIr;
      qfPlafonnementApplied = true;
      audits = baseEval.audits.map((a) => ({
        ...a,
        taxableAmountInBracket: a.taxableAmountInBracket * household.baseParts,
        taxForBracket: a.taxForBracket * household.baseParts,
      }));
      marginalRate = baseEval.marginalRate;
    }
  }

  // Step 3: 2026 Décote (economie.gouv.fr)
  const forfait = household.isJoint ? C.decoteForfaitJoint : C.decoteForfaitSingle;
  const rawDecote = forfait - C.decoteRate * irBeforeDecote;
  const decote = rawDecote > 0 ? Math.min(irBeforeDecote, rawDecote) : 0;
  const irAfterDecote = Math.max(0, irBeforeDecote - decote);

  // Step 4: 2026 CEHR (Contribution Exceptionnelle sur les Hauts Revenus)
  const t1 = household.isJoint ? C.cehrJointT1 : C.cehrSingleT1;
  const t2 = household.isJoint ? C.cehrJointT2 : C.cehrSingleT2;
  let cehr = 0;
  if (netTaxableIncome > t1) {
    cehr += Math.min(netTaxableIncome - t1, t2 - t1) * C.cehrRate1;
  }
  if (netTaxableIncome > t2) {
    cehr += (netTaxableIncome - t2) * C.cehrRate2;
  }

  return {
    irBeforeDecote,
    decote,
    irAfterDecote,
    cehr,
    qfPlafonnementApplied,
    audits,
    marginalRate,
  };
}

/**
 * France 2026 Statutory Payroll & Income Tax Engine (FR-DGFIP-2026.2)
 * Backward-compatible signature: calculateFranceTax(grossAnnual, taxYear?, options?)
 */
export function calculateFranceTax(
  grossAnnual: number,
  _taxYear = '2026',
  options?: FranceTaxOptions
): FranceTaxResult {
  void _taxYear;
  const C = FR_2026_CONSTANTS;
  const gross = Math.max(0, grossAnnual);
  const employeeStatus: FranceEmployeeStatus = options?.employeeStatus ?? 'non_cadre';
  const householdId: FranceHouseholdStatus = options?.householdStatus ?? 'single';
  const household =
    FR_HOUSEHOLD_OPTIONS.find((h) => h.id === householdId) ?? FR_HOUSEHOLD_OPTIONS[0];
  const requestedPer = Math.max(0, options?.perDeductionAnnual ?? 0);

  if (gross <= 0) {
    return {
      incomeTax: 0,
      irBeforeDecote: 0,
      decote: 0,
      cehr: 0,
      qfPlafonnementApplied: false,
      socialContributions: 0,
      employerContributions: 0,
      netBeforeTax: 0,
      netImposableBeforeAbattement: 0,
      fraisPro: 0,
      effectivePerDeduction: 0,
      netTaxableIncome: 0,
      perTaxSaved: 0,
      parts: household.parts,
      socialBreakdown: {
        vieillessePlaf: 0,
        vieillesseDeplaf: 0,
        agircArrcoT1: 0,
        agircArrcoT2: 0,
        cet: 0,
        apec: 0,
        csgDeductible: 0,
        csgNonDeductible: 0,
        crdsNonDeductible: 0,
        deductibleTotal: 0,
        nonDeductibleTotal: 0,
        totalEmployeeSocial: 0,
      },
      employerBreakdown: {
        maladieCsa: 0,
        vieillessePlaf: 0,
        vieillesseDeplaf: 0,
        allocFamiliales: 0,
        chomageAgs: 0,
        agircArrcoTotal: 0,
        apecAndPrevoyanceCadre: 0,
        fnalAndAtMpBaseline: 0,
        totalEmployerSocial: 0,
      },
      audits: [],
      marginalRate: 0,
    };
  }

  // Tranches anchored to 2026 PASS (€48,060)
  const tranche1 = Math.min(gross, C.passAnnual);
  const tranche2 = Math.max(0, Math.min(gross, C.pass8Annual) - C.passAnnual);
  const upTo4Pass = Math.min(gross, C.pass4Annual);
  const above4Pass = Math.max(0, gross - C.pass4Annual);
  const upTo8Pass = Math.min(gross, C.pass8Annual);

  // 1. Itemized 2026 Employee Social Contributions (Cotisations Salariales)
  const vieillessePlaf = tranche1 * C.empVieillessePlaf;
  const vieillesseDeplaf = gross * C.empVieillesseDeplaf;
  const agircArrcoT1 = tranche1 * (C.empAgircT1 + C.empCegT1);
  const agircArrcoT2 = tranche2 * (C.empAgircT2 + C.empCegT2);
  const cet = gross > C.passAnnual ? upTo8Pass * C.empCet : 0;
  const apec = employeeStatus === 'cadre' ? upTo4Pass * C.empApec : 0;

  // CSG / CRDS base: 98.25% up to 4 PASS, 100% above 4 PASS
  const csgBase = upTo4Pass * C.csgBaseFactor + above4Pass;
  const csgDeductible = csgBase * C.empCsgDeductible;
  const csgNonDeductible = csgBase * C.empCsgNonDeductible;
  const crdsNonDeductible = csgBase * C.empCrdsNonDeductible;

  const deductibleTotal =
    vieillessePlaf +
    vieillesseDeplaf +
    agircArrcoT1 +
    agircArrcoT2 +
    cet +
    apec +
    csgDeductible;
  const nonDeductibleTotal = csgNonDeductible + crdsNonDeductible;
  const totalEmployeeSocial = deductibleTotal + nonDeductibleTotal;

  // Salaire Net Avant Impôt (before Prélèvement à la Source)
  const netBeforeTax = Math.max(0, gross - totalEmployeeSocial);

  // 2. Statutory Revenu Net Imposable (Net Avant Impôt + Non-Deductible CSG/CRDS)
  const netImposableBeforeAbattement = Math.max(0, gross - deductibleTotal);

  // 2026 10% Abattement pour Frais Professionnels (€509 min – €14,555 max)
  const rawFraisPro = Math.min(
    C.abattementMax,
    Math.max(C.abattementMin, netImposableBeforeAbattement * C.abattementRate)
  );
  const fraisPro = Math.min(netImposableBeforeAbattement, rawFraisPro);
  const taxableAfterFraisPro = Math.max(0, netImposableBeforeAbattement - fraisPro);

  // 3. Voluntary PER Deduction (IR ONLY — never cuts URSSAF/Agirc-Arrco/CSG social charges)
  const effectivePerDeduction = Math.min(requestedPer, C.perMaxCap, taxableAfterFraisPro);
  const netTaxableIncome = Math.max(0, taxableAfterFraisPro - effectivePerDeduction);

  // 4. 2026 Barème IR + Quotient Familial + Décote + CEHR
  const taxResult = computeIrAndCehr(netTaxableIncome, household);
  const incomeTax = taxResult.irAfterDecote + taxResult.cehr;

  // Calculate exact IR saved by PER contribution
  let perTaxSaved = 0;
  if (effectivePerDeduction > 0) {
    const withoutPer = computeIrAndCehr(taxableAfterFraisPro, household);
    const taxWithoutPer = withoutPer.irAfterDecote + withoutPer.cehr;
    perTaxSaved = Math.max(0, taxWithoutPer - incomeTax);
  }

  // 5. Itemized 2026 Employer Social Contributions (Standard Private-Sector Superbrut Baseline)
  const erMaladieCsa = gross * (C.erMaladie + C.erCsa);
  const erVieillessePlaf = tranche1 * C.erVieillessePlaf;
  const erVieillesseDeplaf = gross * C.erVieillesseDeplaf;
  const erAllocFamiliales = gross * C.erAllocFamiliales;
  const erChomageAgs = upTo4Pass * (C.erChomage + C.erAgs);
  const erAgircArrcoTotal =
    tranche1 * (C.erAgircT1 + C.erCegT1) +
    tranche2 * (C.erAgircT2 + C.erCegT2) +
    (gross > C.passAnnual ? upTo8Pass * C.erCet : 0);
  const erApecAndPrevoyanceCadre =
    employeeStatus === 'cadre'
      ? upTo4Pass * C.erApec + tranche1 * C.erPrevoyanceCadreT1
      : 0;
  const erFnalAndAtMpBaseline = gross * (C.erFnal + C.erAtMpBaseline);

  const totalEmployerSocial =
    erMaladieCsa +
    erVieillessePlaf +
    erVieillesseDeplaf +
    erAllocFamiliales +
    erChomageAgs +
    erAgircArrcoTotal +
    erApecAndPrevoyanceCadre +
    erFnalAndAtMpBaseline;

  return {
    incomeTax,
    irBeforeDecote: taxResult.irBeforeDecote,
    decote: taxResult.decote,
    cehr: taxResult.cehr,
    qfPlafonnementApplied: taxResult.qfPlafonnementApplied,
    socialContributions: totalEmployeeSocial,
    employerContributions: totalEmployerSocial,
    netBeforeTax,
    netImposableBeforeAbattement,
    fraisPro,
    effectivePerDeduction,
    netTaxableIncome,
    perTaxSaved,
    parts: household.parts,
    socialBreakdown: {
      vieillessePlaf,
      vieillesseDeplaf,
      agircArrcoT1,
      agircArrcoT2,
      cet,
      apec,
      csgDeductible,
      csgNonDeductible,
      crdsNonDeductible,
      deductibleTotal,
      nonDeductibleTotal,
      totalEmployeeSocial,
    },
    employerBreakdown: {
      maladieCsa: erMaladieCsa,
      vieillessePlaf: erVieillessePlaf,
      vieillesseDeplaf: erVieillesseDeplaf,
      allocFamiliales: erAllocFamiliales,
      chomageAgs: erChomageAgs,
      agircArrcoTotal: erAgircArrcoTotal,
      apecAndPrevoyanceCadre: erApecAndPrevoyanceCadre,
      fnalAndAtMpBaseline: erFnalAndAtMpBaseline,
      totalEmployerSocial,
    },
    audits: taxResult.audits,
    marginalRate: taxResult.marginalRate,
  };
}

function sanitizePositiveDecimalInput(raw: string): string {
  // Reject negative signs and non-numeric characters (fixes negative-value flip bug)
  const stripped = raw.replace(/[^0-9.,]/g, '').replace(/,/g, '');
  const parts = stripped.split('.');
  if (parts.length <= 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export default function FranceSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [employeeStatus, setEmployeeStatus] = useState<FranceEmployeeStatus>('non_cadre');
  const [householdStatus, setHouseholdStatus] = useState<FranceHouseholdStatus>('single');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [showSocialBreakdown, setShowSocialBreakdown] = useState<boolean>(false);

  const parsedGross = useMemo(() => {
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedPer = useMemo(() => {
    const cleaned = preTaxDeductionInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const res = calculateFranceTax(annualGross, taxYear, {
      employeeStatus,
      householdStatus,
      perDeductionAnnual: parsedPer,
    });

    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.socialContributions;
    const annualPerDeduction = res.effectivePerDeduction;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial + annualPerDeduction;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualNetBeforeTax = res.netBeforeTax;
    const annualEmployerSocial = res.employerContributions;
    const annualEmployerCost = annualGross + annualEmployerSocial;

    const periodGross = annualGross / periodsPerYear;
    const periodNetBeforeTax = annualNetBeforeTax / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate = (annualTotalDeductions / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions: annualPerDeduction,
      annualNetBeforeTax,
      annualIncomeTax,
      annualEmployeeSocial,
      annualTotalDeductions,
      annualNet,
      annualEmployerSocial,
      annualEmployerCost,
      periodGross,
      periodNetBeforeTax,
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
  }, [annualGross, periodsPerYear, taxYear, employeeStatus, householdStatus, parsedPer]);

  const selectedHousehold =
    FR_HOUSEHOLD_OPTIONS.find((h) => h.id === householdStatus) ?? FR_HOUSEHOLD_OPTIONS[0];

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
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span
            className="text-4xl sm:text-5xl leading-none select-none pt-0.5"
            role="img"
            aria-label="France Flag"
          >
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                France Salary &amp; Brut-to-Net Calculator (2026)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · 2026</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Calculate French net take-home pay (Salaire Net Avant &amp; Après Impôt), 2026 DGFiP Barème IR, Quotient Familial, itemized URSSAF/Agirc-Arrco/CSG-CRDS charges, PER tax relief, reverse net-to-gross salary, and employer cost (Superbrut).
            </p>
          </div>
        </div>

        {/* Active Tax Year & Update Notification Banner */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="m-0">
            <strong className="text-slate-900 dark:text-slate-100">
              Active Tax Year: 2026 (1 January 2026 – 31 December 2026).
            </strong>{' '}
            France&apos;s income tax brackets (Barème IR) and URSSAF PASS ceiling (€48,060/year) reset every <strong>1 January</strong> under the Loi de Finances. If a new tax year has started and we haven&apos;t updated the 2027 DGFiP/URSSAF rates yet, please{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                'France Salary Calculator — Tax Year Update Request'
              )}`}
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              email us ({CONTACT_EMAIL})
            </a>{' '}
            or notify us via{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              Contact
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
              {taxYear} (Active)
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
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Gross Salary ({METADATA.currency} · Salaire Brut)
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
                onChange={(e) => setGrossSalaryInput(sanitizePositiveDecimalInput(e.target.value))}
                placeholder="e.g. 50000"
                className="w-full pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
          </div>

          {/* Employee Status: Non-Cadre vs Cadre */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-status`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
            >
              <Briefcase className="w-3.5 h-3.5 text-slate-400" />
              <span>Employee Status</span>
            </label>
            <select
              id={`${formId}-status`}
              value={employeeStatus}
              onChange={(e) => setEmployeeStatus(e.target.value as FranceEmployeeStatus)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="non_cadre">Private Sector — Non-Cadre</option>
              <option value="cadre">Private Sector — Cadre (APEC + Prév.)</option>
            </select>
          </div>

          {/* Household / Quotient Familial */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-household`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
            >
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>Quotient Familial</span>
            </label>
            <select
              id={`${formId}-household`}
              value={householdStatus}
              onChange={(e) => setHouseholdStatus(e.target.value as FranceHouseholdStatus)}
              className="w-full py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {FR_HOUSEHOLD_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Synchronized Input Periods)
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

        {/* Quick Salary Presets & Pre-Tax PER Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '€35,000 / yr', amount: '35000', freq: 'annual' },
            { label: '€50,000 / yr', amount: '50000', freq: 'annual' },
            { label: '€75,000 / yr', amount: '75000', freq: 'annual' },
            { label: '€120,000 / yr', amount: '120000', freq: 'annual' },
            { label: '€4,005 / mo (1 PMSS)', amount: '4005', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={(val) =>
            setPreTaxDeductionInput(sanitizePositiveDecimalInput(val))
          }
          preTaxDeductionLabel="Annual PER (Plan Épargne Retraite) Tax-Deductible Contribution"
          preTaxDeductionHint="Reduces DGFiP Impôt sur le Revenu taxable income only (up to €38,448 cap in 2026); never reduces URSSAF/Agirc-Arrco social security charges."
        />

        {parsedPer > FR_2026_CONSTANTS.perMaxCap && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Your entered PER contribution exceeds the 2026 statutory employee ceiling of{' '}
              <strong>€38,448</strong> (10% of 8 × PASS). Tax relief is capped at €38,448.
            </span>
          </div>
        )}
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Net Après Impôt — Take-Home ({frequency})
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
                <span className="text-xs text-blue-100 block">Annual Net Après Impôt</span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(
                    result.annualNet,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
                <span className="text-[11px] text-blue-100/90 block mt-0.5 tabular-nums">
                  Net Avant Impôt:{' '}
                  {formatCurrency(
                    result.periodNetBeforeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}{' '}
                  / {frequency}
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
                <span className="text-[11px] text-blue-100 block">Social Charges</span>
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
                <span className="text-[11px] text-blue-100 block">Income Tax (IR / PAS)</span>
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
                IR{result.rawRes.cehr > 0 ? ' + CEHR' : ''} as share of gross salary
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
                Social charges + IR{result.annualPreTaxDeductions > 0 ? ' + PER' : ''}
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Marginal Tax Bracket (TMI)
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {selectedHousehold.parts} part{selectedHousehold.parts > 1 ? 's' : ''} fiscale
                {result.rawRes.qfPlafonnementApplied ? ' (QF capped)' : ''}
              </p>
            </div>
          </div>

          {/* PER Tax Savings Callout (visible when PER > 0) */}
          {result.rawRes.effectivePerDeduction > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-900 dark:text-emerald-200">
              <span>
                <strong>PER Income Tax Savings:</strong> Contributing{' '}
                <strong>
                  {formatCurrency(
                    result.rawRes.effectivePerDeduction,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </strong>{' '}
                to your Plan Épargne Retraite reduces your 2026 Impôt sur le Revenu by{' '}
                <strong>
                  {formatCurrency(
                    result.rawRes.perTaxSaved,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </strong>{' '}
                (URSSAF social charges remain unchanged).
              </span>
              <span className="font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                −{formatCurrency(result.rawRes.perTaxSaved, METADATA.currency, METADATA.symbol, 2)}{' '}
                IR
              </span>
            </div>
          )}

          {/* Waterfall Reconciliation Ledger */}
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
                    [
                      'Metric',
                      `Per Period (${frequency})`,
                      `Annualized (${METADATA.currency})`,
                    ],
                    [
                      'Contractual Gross Salary (Salaire Brut)',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    [
                      'Employee Social Contributions (URSSAF / Agirc-Arrco / CSG-CRDS)',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
                    ],
                    [
                      'Net Before Income Tax (Salaire Net Avant Impôt)',
                      result.periodNetBeforeTax.toFixed(2),
                      result.annualNetBeforeTax.toFixed(2),
                    ],
                    [
                      'Taxable Net Income (Revenu Net Imposable after 10% Abattement & PER)',
                      (result.rawRes.netTaxableIncome / periodsPerYear).toFixed(2),
                      result.rawRes.netTaxableIncome.toFixed(2),
                    ],
                    [
                      'Statutory Income Tax (Impôt sur le Revenu + CEHR)',
                      result.periodTax.toFixed(2),
                      result.annualIncomeTax.toFixed(2),
                    ],
                    [
                      'Voluntary PER Contribution (IR Relief Only)',
                      (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                      result.annualPreTaxDeductions.toFixed(2),
                    ],
                    [
                      'Net Take-Home Pay (Salaire Net Après Impôt)',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Employer Social Contributions (Cotisations Patronales Baseline)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Employer Cost (Superbrut)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective IR Rate / Total Retention (%)',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.effectiveTotalRate.toFixed(2)}%`,
                    ],
                    [
                      'Status / Quotient Familial / Ruleset ID',
                      `${employeeStatus === 'cadre' ? 'Cadre' : 'Non-Cadre'} (${selectedHousehold.parts} parts)`,
                      `${METADATA.rulesetId} (${taxYear})`,
                    ],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `france-payslip-${taxYear}.csv`;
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
                  Contractual Gross Salary (Salaire Brut)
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

              {/* Employee Social Charges Row + Collapsible Itemized Breakdown */}
              <div className="py-1 border-b border-gray-100 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setShowSocialBreakdown((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      Cotisations Sociales Salariales (
                      {formatPercent((result.annualEmployeeSocial / result.annualGross) * 100)})
                    </span>
                    {showSocialBreakdown ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.annualEmployeeSocial,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>

                {showSocialBreakdown && (
                  <div className="pl-4 pr-1 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <div className="flex justify-between">
                      <span>Assurance Vieillesse Plafonnée (6.90% ≤ €48,060 PASS)</span>
                      <span className="tabular-nums">
                        −{formatCurrency(result.rawRes.socialBreakdown.vieillessePlaf, 'EUR', '€', 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Assurance Vieillesse Déplafonnée (0.40% total gross)</span>
                      <span className="tabular-nums">
                        −{formatCurrency(result.rawRes.socialBreakdown.vieillesseDeplaf, 'EUR', '€', 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Agirc-Arrco T1 + CEG T1 (4.01% ≤ 1 PASS)</span>
                      <span className="tabular-nums">
                        −{formatCurrency(result.rawRes.socialBreakdown.agircArrcoT1, 'EUR', '€', 2)}
                      </span>
                    </div>
                    {result.rawRes.socialBreakdown.agircArrcoT2 > 0 && (
                      <div className="flex justify-between">
                        <span>Agirc-Arrco T2 + CEG T2 (9.72% on 1–8 PASS)</span>
                        <span className="tabular-nums">
                          −{formatCurrency(result.rawRes.socialBreakdown.agircArrcoT2, 'EUR', '€', 2)}
                        </span>
                      </div>
                    )}
                    {result.rawRes.socialBreakdown.cet > 0 && (
                      <div className="flex justify-between">
                        <span>CET — Contribution d&apos;Équilibre Technique (0.14% &gt; 1 PASS)</span>
                        <span className="tabular-nums">
                          −{formatCurrency(result.rawRes.socialBreakdown.cet, 'EUR', '€', 2)}
                        </span>
                      </div>
                    )}
                    {result.rawRes.socialBreakdown.apec > 0 && (
                      <div className="flex justify-between">
                        <span>APEC Cadre (0.024% ≤ 4 PASS)</span>
                        <span className="tabular-nums">
                          −{formatCurrency(result.rawRes.socialBreakdown.apec, 'EUR', '€', 2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>CSG Déductible (6.80% on 98.25% ≤ 4 PASS)</span>
                      <span className="tabular-nums">
                        −{formatCurrency(result.rawRes.socialBreakdown.csgDeductible, 'EUR', '€', 2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-amber-700 dark:text-amber-300">
                      <span>CSG Non-Déductible (2.40%) + CRDS (0.50%) — Added to Net Imposable</span>
                      <span className="tabular-nums">
                        −{formatCurrency(result.rawRes.socialBreakdown.nonDeductibleTotal, 'EUR', '€', 2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Visible Salaire Net Avant Impôt Line */}
              <div className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  = Salaire Net Avant Impôt (Before PAS Income Tax)
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(
                    result.annualNetBeforeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Taxable Base Transparency Row */}
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] py-1 px-1 text-slate-500 dark:text-slate-400 border-b border-gray-100 dark:border-slate-800/80">
                <span>
                  Revenu Net Imposable (incl. non-deductible CSG/CRDS, minus €
                  {Math.round(result.rawRes.fraisPro).toLocaleString()} 10% Abattement
                  {result.rawRes.effectivePerDeduction > 0
                    ? ` & €${Math.round(result.rawRes.effectivePerDeduction).toLocaleString()} PER`
                    : ''}
                  )
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatCurrency(result.rawRes.netTaxableIncome, 'EUR', '€', 2)}
                </span>
              </div>

              {/* Income Tax (IR) */}
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Impôt sur le Revenu (2026 Barème IR
                  {result.rawRes.decote > 0
                    ? ` · incl. −${formatCurrency(result.rawRes.decote, 'EUR', '€', 0)} Décote`
                    : ''}
                  {result.rawRes.cehr > 0
                    ? ` + ${formatCurrency(result.rawRes.cehr, 'EUR', '€', 0)} CEHR`
                    : ''}
                  )
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.annualIncomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              {/* Voluntary PER Contribution */}
              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Voluntary PER Retirement Contribution (Saved{' '}
                    {formatCurrency(result.rawRes.perTaxSaved, 'EUR', '€', 2)} IR)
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

              {/* Final Net Après Impôt */}
              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/60 dark:bg-blue-950/25 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Salaire Net Après Impôt (Annual Spendable Take-Home)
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

              {/* Employer Superbrut Section */}
              <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>
                      Cotisations Patronales — Employer URSSAF Baseline (
                      {formatPercent((result.annualEmployerSocial / result.annualGross) * 100)})
                    </span>
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    +
                    {formatCurrency(
                      result.annualEmployerSocial,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                  <span>Total Employer Cost (Coût Total Employeur / Superbrut)</span>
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
            </div>
          </div>

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2026 DGFiP Barème IR Marginal Bracket Audit ({selectedHousehold.parts} part
                  {selectedHousehold.parts > 1 ? 's' : ''})
                </h3>
                {result.rawRes.qfPlafonnementApplied && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    QF Plafonnement Cap Active
                  </span>
                )}
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tranche</th>
                      <th className="py-2 px-2">Per-Part Income Band (2026)</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Household Taxable in Band</th>
                      <th className="py-2 pl-2 text-right">Gross IR in Band</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                      >
                        <td className="py-2 pr-2 font-semibold">Tranche {a.bracketIndex}</td>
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
              {result.rawRes.decote > 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  Note: 2026 Décote relief of{' '}
                  <strong>
                    {formatCurrency(result.rawRes.decote, METADATA.currency, METADATA.symbol, 2)}
                  </strong>{' '}
                  is subtracted after summing the bracket bands above.
                </p>
              )}
            </div>
          )}

          {/* Visual Allocation Bar, Multi-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateFranceTax(candGross, taxYear, {
                employeeStatus,
                householdStatus,
                perDeductionAnnual: parsedPer,
              });
              const tot = r.incomeTax + r.socialContributions + r.effectivePerDeduction;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: r.incomeTax,
                annualEmployeeSocial: r.socialContributions,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerContributions,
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
                2026 Statutory Scope Limitations &amp; Exclusions:
              </span>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {METADATA.knownExclusions.map((ex: string, i: number) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Client-Side Calculation:</strong> Salary inputs and tax calculations run locally in your browser via JavaScript—no salary figures are sent to a KivaroTools backend server.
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
              Enter Gross Salary (Salaire Brut) to Compute 2026 Net Take-Home
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual pay above to view Salaire Net Avant &amp; Après Impôt, itemized 2026 URSSAF &amp; Agirc-Arrco deductions, DGFiP Barème IR brackets, PER tax savings, and employer Superbrut cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · No server upload of salary inputs</span>
          </div>
        </div>
      )}
    </div>
  );
}