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
  HeartPulse,
  Users,
} from 'lucide-react';
import {
  TaxBracketAudit,
  DE_STATES,
  GermanTaxClass,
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
   GERMANY STATUTORY SALARY CALCULATOR ENGINE
   Authority: Bundesministerium der Finanzen (BMF) & BMAS / BMG
   Tax Year: 2026 (1 January 2026 – 31 December 2026)
   Ruleset: DE-BMF-2026.2
   ========================================================================= */

export type GermanyPvChildStatus =
  | 'childless_23plus'
  | 'one_child_or_under23'
  | 'two_children'
  | 'three_children'
  | 'four_children'
  | 'five_plus_children';

export interface GermanyTaxOptions {
  /** Long-term care (Pflegeversicherung) child status; defaults to 'childless_23plus' (+0.60% surcharge) */
  pvChildStatus?: GermanyPvChildStatus;
  /** Full GKV Zusatzbeitrag percentage (split 50/50 employee & employer); 2026 BMG average is 2.90% */
  gkvZusatzbeitragPercent?: number;
}

export const DE_2026_CONSTANTS = {
  taxYear: '2026',
  grundfreibetrag: 12348,
  zone2Max: 17799,
  zone3Max: 69878,
  zone4Max: 277825,
  arbeitnehmerPauschbetrag: 1230,
  sonderausgabenPauschbetrag: 36,
  entlastungsbetragAlleinerziehende: 4260,
  // BMF PAP 2026 thresholds for Steuerklasse V & VI (§ 39b Abs. 2 S. 7 EStG)
  w1Stkl5: 14071,
  w2Stkl5: 34939,
  w3Stkl5: 222260,
  // Solidaritätszuschlag 2026 (SolzG)
  soliRate: 0.055,
  soliMilderungsFactor: 0.119,
  soliFreigrenzeSingle: 20350,
  soliFreigrenzeJoint: 40700,
  // BMAS Sozialversicherungs-Rechengrößenverordnung 2026
  bbgRvAv: 101400, // €8,450/mo (nationwide unified)
  bbgKvPv: 69750, // €5,812.50/mo
  jaeg: 77400, // €6,450/mo (PKV opt-out threshold)
  // Statutory contribution rates 2026
  rvEmployeeRate: 0.093,
  rvEmployerRate: 0.093,
  avEmployeeRate: 0.013,
  avEmployerRate: 0.013,
  kvGeneralEmployeeRate: 0.073,
  kvGeneralEmployerRate: 0.073,
  kvReducedVspRate: 0.07, // 96% of 7.3% (without Krankengeld) for PAP Vorsorgepauschale
  defaultZusatzbeitragPercent: 2.9, // 2026 BMG official average Zusatzbeitrag (1.45% each)
  pvBaseEmployeeRate: 0.018,
  pvBaseEmployerRate: 0.018,
  pvSaxonyEmployeeRate: 0.023,
  pvSaxonyEmployerRate: 0.013,
  pvChildlessSurcharge: 0.006,
  pvChildDiscountStep: 0.0025, // -0.25% per child from 2nd to 5th child under 25
} as const;

export const METADATA = {
  code: 'DE',
  iso3: 'DEU',
  name: 'Germany',
  flag: '🇩🇪',
  currency: 'EUR',
  symbol: '€',
  decimals: 2,
  status: 'VERIFIED',
  statusLabel: 'Verified Statutory',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'] as const,
  hasRegions: true,
  defaultRegion: 'NW',
  rulesetId: 'DE-BMF-2026.2',
  ruleVersion: 'BMF PAP 2026 (§ 32a EStG) & BMAS/BMG Sozialversicherung 2026',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'Bundesministerium der Finanzen (BMF)',
  sources: [
    {
      authority: 'Bundesministerium der Finanzen (BMF)',
      title: '§ 32a EStG Einkommensteuertarif 2026 & Programmablaufplan (PAP) 2026',
      url: 'https://www.gesetze-im-internet.de/estg/__32a.html',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-11-12',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Bundesregierung & BMAS',
      title: 'Sozialversicherungs-Rechengrößenverordnung 2026 (BBG RV/AV €101,400 · KV/PV €69,750)',
      url: 'https://www.bundesregierung.de/breg-de/aktuelles/beitragsgemessungsgrenzen-2386514',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-10-15',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'Bundesministerium für Gesundheit (BMG)',
      title: 'GKV-Zusatzbeitrag 2026 (2.9%) & Pflegeversicherung Beitragssätze 2026 (3.6% Basis)',
      url: 'https://www.bundesgesundheitsministerium.de/beitraege',
      sourceType: 'GOVERNMENT',
      publicationDate: '2025-11-10',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '2026 BMF § 32a EStG smooth progressive polynomial (Grundfreibetrag €12,348; 42% at €69,879; 45% at €277,826), Steuerklasse I–VI (including Splittingtarif for III & PAP W1/W2/W3 schedule for V/VI), Vorsorgepauschale, Arbeitnehmer-Pauschbetrag (€1,230), Solidaritätszuschlag (€20,350 single / €40,700 joint + 11.9% Milderungszone), conditional Kirchensteuer across all 16 Bundesländer (8% BY/BW, 9% other 14 states), and itemized 2026 social insurance (RV 9.3% & AV 1.3% up to €101,400; GKV 7.3% + half Zusatzbeitrag & PV with Saxony split and childless/child tiers up to €69,750).',
  knownExclusions: [
    'Private health insurance (PKV) individual tariff schedules (2026 JAEG opt-out threshold: €77,400/yr)',
    'Kinderfreibetrag annual tax-return reconciliation vs. Kindergeld (Günstigerprüfung)',
    'Employer U1/U2/Insolvency Umlagen (~2.4% variable) and Berufsgenossenschaft accident insurance',
    'Minijob (€603/mo) / Midijob transition zone, company car (1% Dienstwagen), and commuter allowance (Pendlerpauschale €0.38/km)',
  ],
  disclaimerNote:
    'Models 2026 German BMF PAP Lohnsteuer (§ 32a EStG polynomial), Soli with 11.9% Milderungszone, all 16 Bundesländer Kirchensteuer (8%/9%), and itemized BMAS/BMG statutory social contributions (RV, AV, GKV, PV including Saxony split).',
  popular: true,
};

/**
 * Official 2026 § 32a Abs. 1 EStG basic tariff (UPTAB26).
 * Input zvE is rounded down to whole euros; output tax is rounded down to whole euros.
 */
export function calculateEstg32a2026(zvE: number): number {
  const x = Math.floor(Math.max(0, zvE));
  if (x <= 12348) {
    return 0;
  }
  if (x <= 17799) {
    const y = (x - 12348) / 10000;
    return Math.floor((914.51 * y + 1400) * y);
  }
  if (x <= 69878) {
    const z = (x - 17799) / 10000;
    return Math.floor((173.1 * z + 2397) * z + 1034.87);
  }
  if (x <= 277825) {
    return Math.floor(0.42 * x - 11135.63);
  }
  return Math.floor(0.45 * x - 19470.38);
}

/**
 * Official BMF PAP 2026 UP5-6 helper for Steuerklasse V & VI (§ 39b Abs. 2 S. 7 EStG).
 */
function calculateUp56(zx: number): number {
  const st1 = calculateEstg32a2026(Math.floor(zx * 1.25));
  const st2 = calculateEstg32a2026(Math.floor(zx * 0.75));
  const diff = (st1 - st2) * 2;
  const mist = Math.floor(zx * 0.14);
  return Math.max(diff, mist);
}

/**
 * Official BMF PAP 2026 MST5-6 schedule for Steuerklasse V & VI.
 */
function calculateClass56Tax2026(zvE: number): number {
  const zzx = Math.floor(Math.max(0, zvE));
  if (zzx <= 0) return 0;

  const { w1Stkl5, w2Stkl5, w3Stkl5 } = DE_2026_CONSTANTS;
  if (zzx > w2Stkl5) {
    let st = calculateUp56(w2Stkl5);
    if (zzx > w3Stkl5) {
      st = Math.floor(st + (w3Stkl5 - w2Stkl5) * 0.42);
      st = Math.floor(st + (zzx - w3Stkl5) * 0.45);
    } else {
      st = Math.floor(st + (zzx - w2Stkl5) * 0.42);
    }
    return st;
  }

  let st = calculateUp56(zzx);
  if (zzx > w1Stkl5) {
    const vergl = st;
    const stW1 = calculateUp56(w1Stkl5);
    const hoch = Math.floor(stW1 + (zzx - w1Stkl5) * 0.42);
    if (hoch < vergl) {
      st = hoch;
    }
  }
  return st;
}

/**
 * Analytical marginal rate (%) for § 32a EStG 2026 Grundtarif at taxable income zvE.
 */
function getEstg32aMarginalRatePercent(zvE: number): number {
  const x = Math.floor(Math.max(0, zvE));
  if (x <= 12348) return 0;
  if (x <= 17799) {
    const y = (x - 12348) / 10000;
    return ((2 * 914.51 * y + 1400) / 10000) * 100;
  }
  if (x <= 69878) {
    const z = (x - 17799) / 10000;
    return ((2 * 173.1 * z + 2397) / 10000) * 100;
  }
  if (x <= 277825) return 42;
  return 45;
}

/**
 * Resolve 2026 Pflegeversicherung employee & employer rates by state (Saxony split) and child status.
 */
export function getGermanyPvRates2026(
  stateCode: string,
  pvChildStatus: GermanyPvChildStatus = 'childless_23plus'
): { employeeRate: number; employerRate: number } {
  const isSaxony = stateCode === 'SN';
  const baseEmp = isSaxony
    ? DE_2026_CONSTANTS.pvSaxonyEmployeeRate
    : DE_2026_CONSTANTS.pvBaseEmployeeRate;
  const employerRate = isSaxony
    ? DE_2026_CONSTANTS.pvSaxonyEmployerRate
    : DE_2026_CONSTANTS.pvBaseEmployerRate;

  let adjustment = 0;
  switch (pvChildStatus) {
    case 'childless_23plus':
      adjustment = DE_2026_CONSTANTS.pvChildlessSurcharge; // +0.60%
      break;
    case 'one_child_or_under23':
      adjustment = 0;
      break;
    case 'two_children':
      adjustment = -DE_2026_CONSTANTS.pvChildDiscountStep; // -0.25%
      break;
    case 'three_children':
      adjustment = -DE_2026_CONSTANTS.pvChildDiscountStep * 2; // -0.50%
      break;
    case 'four_children':
      adjustment = -DE_2026_CONSTANTS.pvChildDiscountStep * 3; // -0.75%
      break;
    case 'five_plus_children':
      adjustment = -DE_2026_CONSTANTS.pvChildDiscountStep * 4; // -1.00%
      break;
  }

  return {
    employeeRate: Math.max(0, Number((baseEmp + adjustment).toFixed(4))),
    employerRate,
  };
}

/**
 * Build § 32a EStG 2026 zone-by-zone audit rows matching the exact polynomial tax.
 */
function buildEstg2026Audits(
  zvE: number,
  taxClass: GermanTaxClass,
  totalIncomeTax: number
): TaxBracketAudit[] {
  const x = Math.floor(Math.max(0, zvE));
  if (x <= 0) return [];

  // For Classes V & VI, present effective PAP schedule summary row
  if (taxClass === 'V' || taxClass === 'VI') {
    const effRate = x > 0 ? (totalIncomeTax / x) * 100 : 0;
    return [
      {
        bracketIndex: 1,
        min: 0,
        max: null,
        taxableAmountInBracket: x,
        rate: Number(effRate.toFixed(2)),
        taxForBracket: totalIncomeTax,
        cumulativeTax: totalIncomeTax,
      },
    ];
  }

  const mult = taxClass === 'III' ? 2 : 1;
  const evalTax = (val: number) =>
    mult === 2 ? 2 * calculateEstg32a2026(Math.floor(val / 2)) : calculateEstg32a2026(val);

  const zones: Array<{ min: number; max: number | null; displayRate: number }> = [
    { min: 0, max: 12348 * mult, displayRate: 0 },
    { min: 12348 * mult, max: 17799 * mult, displayRate: 19.0 },
    { min: 17799 * mult, max: 69878 * mult, displayRate: 33.0 },
    { min: 69878 * mult, max: 277825 * mult, displayRate: 42.0 },
    { min: 277825 * mult, max: null, displayRate: 45.0 },
  ];

  const audits: TaxBracketAudit[] = [];
  let prevTax = 0;

  zones.forEach((zone, idx) => {
    if (x <= zone.min && idx > 0) return;
    const upper = zone.max === null ? x : Math.min(x, zone.max);
    const taxableInZone = Math.max(0, upper - zone.min);
    const cumulativeAtUpper = evalTax(upper);
    const taxInZone = Math.max(0, cumulativeAtUpper - prevTax);
    const effectiveZoneRate =
      idx === 0
        ? 0
        : idx === 3
          ? 42
          : idx === 4
            ? 45
            : taxableInZone > 0
              ? Number(((taxInZone / taxableInZone) * 100).toFixed(2))
              : zone.displayRate;

    audits.push({
      bracketIndex: idx + 1,
      min: zone.min,
      max: zone.max,
      taxableAmountInBracket: taxableInZone,
      rate: effectiveZoneRate,
      taxForBracket: taxInZone,
      cumulativeTax: cumulativeAtUpper,
    });
    prevTax = cumulativeAtUpper;
  });

  return audits;
}

export interface GermanyTaxCalculationResult {
  incomeTax: number;
  solidaritySurcharge: number;
  churchTax: number;
  socialSecurity: number;
  employerSocialSecurity: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
  // Itemized 2026 statutory breakdown
  taxableIncome: number;
  vorsorgepauschale: number;
  soliFreigrenze: number;
  churchTaxRate: number;
  employeeRv: number;
  employeeAv: number;
  employeeKv: number;
  employeePv: number;
  employerRv: number;
  employerAv: number;
  employerKv: number;
  employerPv: number;
  empKvRate: number;
  empPvRate: number;
  employerPvRate: number;
}

/**
 * Germany BMF PAP 2026 (§ 32a EStG) & BMAS/BMG Social Insurance Engine.
 * Backward-compatible 5-arg signature with optional 6th options object.
 */
export function calculateGermanyTax(
  grossTaxableAnnual: number,
  taxClass: GermanTaxClass = 'I',
  churchTaxOpted = false,
  stateCode = 'NW',
  _taxYear = '2026',
  options: GermanyTaxOptions = {}
): GermanyTaxCalculationResult {
  const safeGross = Number.isFinite(grossTaxableAnnual) ? Math.max(0, grossTaxableAnnual) : 0;
  const pvChildStatus = options.pvChildStatus ?? 'childless_23plus';
  const rawZusatz =
    options.gkvZusatzbeitragPercent ?? DE_2026_CONSTANTS.defaultZusatzbeitragPercent;
  const zusatzPercent = Number.isFinite(rawZusatz)
    ? Math.min(8, Math.max(0, rawZusatz))
    : DE_2026_CONSTANTS.defaultZusatzbeitragPercent;
  const zusatzHalfRate = zusatzPercent / 100 / 2;

  // 1. Itemized 2026 Statutory Social Insurance (BMAS / BMG)
  const rvBase = Math.min(safeGross, DE_2026_CONSTANTS.bbgRvAv);
  const kvBase = Math.min(safeGross, DE_2026_CONSTANTS.bbgKvPv);

  const empKvRate = DE_2026_CONSTANTS.kvGeneralEmployeeRate + zusatzHalfRate;
  const erKvRate = DE_2026_CONSTANTS.kvGeneralEmployerRate + zusatzHalfRate;
  const { employeeRate: empPvRate, employerRate: employerPvRate } = getGermanyPvRates2026(
    stateCode,
    pvChildStatus
  );

  const employeeRv = Math.round(rvBase * DE_2026_CONSTANTS.rvEmployeeRate * 100) / 100;
  const employeeAv = Math.round(rvBase * DE_2026_CONSTANTS.avEmployeeRate * 100) / 100;
  const employeeKv = Math.round(kvBase * empKvRate * 100) / 100;
  const employeePv = Math.round(kvBase * empPvRate * 100) / 100;
  const socialSecurity =
    Math.round((employeeRv + employeeAv + employeeKv + employeePv) * 100) / 100;

  const employerRv = Math.round(rvBase * DE_2026_CONSTANTS.rvEmployerRate * 100) / 100;
  const employerAv = Math.round(rvBase * DE_2026_CONSTANTS.avEmployerRate * 100) / 100;
  const employerKv = Math.round(kvBase * erKvRate * 100) / 100;
  const employerPv = Math.round(kvBase * employerPvRate * 100) / 100;
  const employerSocialSecurity =
    Math.round((employerRv + employerAv + employerKv + employerPv) * 100) / 100;

  // 2. BMF PAP 2026 Vorsorgepauschale (rounded up to whole euros; no minimum VSP in 2026)
  const vspRv = rvBase * DE_2026_CONSTANTS.rvEmployeeRate;
  const vspKv = kvBase * (DE_2026_CONSTANTS.kvReducedVspRate + zusatzHalfRate);
  const vspPv = kvBase * empPvRate;
  const vorsorgepauschale = safeGross > 0 ? Math.ceil(vspRv + vspKv + vspPv) : 0;

  // 3. Taxable Income (zu versteuerndes Einkommen) per Steuerklasse
  const anp = taxClass === 'VI' ? 0 : DE_2026_CONSTANTS.arbeitnehmerPauschbetrag;
  const sap = taxClass === 'VI' ? 0 : DE_2026_CONSTANTS.sonderausgabenPauschbetrag;
  const efa = taxClass === 'II' ? DE_2026_CONSTANTS.entlastungsbetragAlleinerziehende : 0;

  const taxableIncome = Math.max(0, Math.floor(safeGross - anp - sap - efa - vorsorgepauschale));

  // 4. Lohnsteuer (§ 32a EStG 2026 / Splittingtarif / MST5-6)
  let incomeTax = 0;
  let marginalRate = 0;

  if (safeGross > 0) {
    if (taxClass === 'III') {
      incomeTax = 2 * calculateEstg32a2026(Math.floor(taxableIncome / 2));
      marginalRate = getEstg32aMarginalRatePercent(Math.floor(taxableIncome / 2));
    } else if (taxClass === 'V' || taxClass === 'VI') {
      incomeTax = calculateClass56Tax2026(taxableIncome);
      const step = 100;
      const taxPlus = calculateClass56Tax2026(taxableIncome + step);
      marginalRate = Number((((taxPlus - incomeTax) / step) * 100).toFixed(2));
    } else {
      // Classes I, II, IV
      incomeTax = calculateEstg32a2026(taxableIncome);
      marginalRate = Number(getEstg32aMarginalRatePercent(taxableIncome).toFixed(2));
    }
  }

  // 5. Solidaritätszuschlag 2026 with 11.9% Milderungszone
  const soliFreigrenze =
    taxClass === 'III'
      ? DE_2026_CONSTANTS.soliFreigrenzeJoint
      : DE_2026_CONSTANTS.soliFreigrenzeSingle;
  let solidaritySurcharge = 0;
  if (incomeTax > soliFreigrenze) {
    const fullSoli = incomeTax * DE_2026_CONSTANTS.soliRate;
    const mildSoli = (incomeTax - soliFreigrenze) * DE_2026_CONSTANTS.soliMilderungsFactor;
    solidaritySurcharge = Math.round(Math.min(fullSoli, mildSoli) * 100) / 100;
  }

  // 6. Conditional Kirchensteuer: 8% Bayern / Baden-Württemberg, 9% other 14 states
  const churchTaxRate = stateCode === 'BY' || stateCode === 'BW' ? 0.08 : 0.09;
  const churchTax = churchTaxOpted ? Math.round(incomeTax * churchTaxRate * 100) / 100 : 0;

  // 7. Zone-by-zone § 32a EStG Audit
  const audits = buildEstg2026Audits(taxableIncome, taxClass, incomeTax);

  return {
    incomeTax,
    solidaritySurcharge,
    churchTax,
    socialSecurity,
    employerSocialSecurity,
    audits,
    marginalRate,
    taxableIncome,
    vorsorgepauschale,
    soliFreigrenze,
    churchTaxRate,
    employeeRv,
    employeeAv,
    employeeKv,
    employeePv,
    employerRv,
    employerAv,
    employerKv,
    employerPv,
    empKvRate,
    empPvRate,
    employerPvRate,
  };
}

export default function GermanySalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [taxClass, setTaxClass] = useState<GermanTaxClass>('I');
  const [stateCode, setStateCode] = useState<string>('NW');
  const [churchTax, setChurchTax] = useState<boolean>(false);

  // Progressive disclosure: Advanced 2026 GKV / PV parameters
  const [showAdvancedOptions, setShowAdvancedOptions] = useState<boolean>(false);
  const [pvChildStatus, setPvChildStatus] = useState<GermanyPvChildStatus>('childless_23plus');
  const [zusatzbeitragInput, setZusatzbeitragInput] = useState<string>(
    String(DE_2026_CONSTANTS.defaultZusatzbeitragPercent)
  );

  // Explicit negative-input validation (fixes QA negative-number defect)
  const hasNegativeGross = grossSalaryInput.trim().startsWith('-');
  const hasNegativePreTax = preTaxDeductionInput.trim().startsWith('-');

  const parsedGross = useMemo(() => {
    if (hasNegativeGross) return 0;
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput, hasNegativeGross]);

  const parsedPreTax = useMemo(() => {
    if (hasNegativePreTax) return 0;
    const cleaned = preTaxDeductionInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput, hasNegativePreTax]);

  const parsedZusatzbeitrag = useMemo(() => {
    const cleaned = zusatzbeitragInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    if (Number.isNaN(val) || val < 0) return DE_2026_CONSTANTS.defaultZusatzbeitragPercent;
    return Math.min(8, val);
  }, [zusatzbeitragInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;
    const effectivePreTax = Math.min(annualGross, parsedPreTax);
    const taxableGrossAfterPreTax = Math.max(0, annualGross - effectivePreTax);

    const res = calculateGermanyTax(
      taxableGrossAfterPreTax,
      taxClass,
      churchTax,
      stateCode,
      taxYear,
      {
        pvChildStatus,
        gkvZusatzbeitragPercent: parsedZusatzbeitrag,
      }
    );

    const annualIncomeTax =
      Math.round((res.incomeTax + res.solidaritySurcharge + res.churchTax) * 100) / 100;
    const annualEmployeeSocial = res.socialSecurity;
    const annualTotalDeductions =
      Math.round((annualIncomeTax + annualEmployeeSocial + effectivePreTax) * 100) / 100;
    const annualNet = Math.max(0, Math.round((annualGross - annualTotalDeductions) * 100) / 100);
    const annualEmployerSocial = res.employerSocialSecurity;
    const annualEmployerCost = Math.round((annualGross + annualEmployerSocial) * 100) / 100;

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
  }, [
    annualGross,
    periodsPerYear,
    taxYear,
    taxClass,
    stateCode,
    churchTax,
    parsedPreTax,
    pvChildStatus,
    parsedZusatzbeitrag,
  ]);

  const activeChurchRatePct = stateCode === 'BY' || stateCode === 'BW' ? '8%' : '9%';
  const isSaxony = stateCode === 'SN';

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
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span
            className="text-4xl sm:text-5xl leading-none select-none pt-0.5"
            role="img"
            aria-label="Germany Flag"
          >
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-[240px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Germany Salary &amp; Brutto-Netto Calculator (2026)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · 2026</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Calculate German net take-home pay (Netto), reverse net-to-gross salary, BMF § 32a EStG Lohnsteuer across Steuerklasse I–VI, Soli, 16-state Kirchensteuer, itemized social security (RV, AV, KV, PV), and employer cost (Arbeitgeberbrutto).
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
            Germany&apos;s tax brackets and social-insurance ceilings (Beitragsbemessungsgrenzen) reset every <strong>1 January</strong>. If a new tax year has started and we haven&apos;t updated the 2027 BMF/BMAS rates yet, please{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                'Germany Salary Calculator — Tax Year Update Request'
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-salary`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Gross Salary ({METADATA.currency} · Brutto)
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
                placeholder="e.g. 60,000"
                aria-invalid={hasNegativeGross}
                className={`w-full min-h-[46px] pl-11 pr-4 py-3 bg-gray-50/70 dark:bg-[#0a0f1a] border rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums ${hasNegativeGross
                    ? 'border-rose-400 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  }`}
              />
            </div>
            {hasNegativeGross && (
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 m-0">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Please enter a positive gross salary amount (€0 or higher).</span>
              </p>
            )}
          </div>

          {/* Tax Class */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-class`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Steuerklasse (Tax Class)
            </label>
            <select
              id={`${formId}-class`}
              value={taxClass}
              onChange={(e) => setTaxClass(e.target.value as GermanTaxClass)}
              className="w-full min-h-[46px] py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="I">Class I (Single / Divorced)</option>
              <option value="II">Class II (Single Parent · +€4,260)</option>
              <option value="III">Class III (Married — Higher earner)</option>
              <option value="IV">Class IV (Married — Equal earner)</option>
              <option value="V">Class V (Married — Lower earner)</option>
              <option value="VI">Class VI (Second / Additional job)</option>
            </select>
          </div>

          {/* Federal State */}
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor={`${formId}-de-state`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Bundesland (Federal State)
            </label>
            <select
              id={`${formId}-de-state`}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="w-full min-h-[46px] py-3 px-3 bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              {DE_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name}
                </option>
              ))}
            </select>
            {isSaxony && (
              <p className="text-[11px] text-blue-700 dark:text-blue-300 m-0">
                Saxony (Sachsen) PV split active: 2.30% employee base / 1.30% employer.
              </p>
            )}
          </div>

          {/* Church Tax */}
          <div className="space-y-1.5 flex flex-col justify-end">
            <label className="flex items-center gap-2.5 cursor-pointer min-h-[46px] px-3.5 py-2.5 rounded-xl bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-800 transition-colors">
              <input
                type="checkbox"
                checked={churchTax}
                onChange={(e) => setChurchTax(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span>Kirchensteuer ({activeChurchRatePct})</span>
            </label>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Periods)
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
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-all border ${frequency === freq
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

        {/* Progressive Disclosure: Advanced GKV Zusatzbeitrag & PV Child Tiering */}
        <div className="border-t border-gray-100 dark:border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvancedOptions((prev) => !prev)}
            aria-expanded={showAdvancedOptions}
            className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>
              Health &amp; Care Insurance Options (GKV Zusatzbeitrag {parsedZusatzbeitrag.toFixed(2)}% · PV Child Status)
            </span>
            {showAdvancedOptions ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showAdvancedOptions && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
              <div className="space-y-1.5">
                <label
                  htmlFor={`${formId}-pv-children`}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Pflegeversicherung (PV) Child Status</span>
                </label>
                <select
                  id={`${formId}-pv-children`}
                  value={pvChildStatus}
                  onChange={(e) => setPvChildStatus(e.target.value as GermanyPvChildStatus)}
                  className="w-full min-h-[44px] py-2.5 px-3 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="childless_23plus">
                    Childless (age 23+) — +0.60% surcharge ({isSaxony ? '2.90%' : '2.40%'} emp)
                  </option>
                  <option value="one_child_or_under23">
                    1 child or under age 23 — standard ({isSaxony ? '2.30%' : '1.80%'} emp)
                  </option>
                  <option value="two_children">
                    2 children (under 25) — −0.25% ({isSaxony ? '2.05%' : '1.55%'} emp)
                  </option>
                  <option value="three_children">
                    3 children (under 25) — −0.50% ({isSaxony ? '1.80%' : '1.30%'} emp)
                  </option>
                  <option value="four_children">
                    4 children (under 25) — −0.75% ({isSaxony ? '1.55%' : '1.05%'} emp)
                  </option>
                  <option value="five_plus_children">
                    5+ children (under 25) — −1.00% ({isSaxony ? '1.30%' : '0.80%'} emp)
                  </option>
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  2026 PV base rate is 3.60% (1.80% each; Saxony 2.30% emp / 1.30% er). Child discounts apply per PUEG for children under 25.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={`${formId}-gkv-zusatz`}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <HeartPulse className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>GKV Krankenkasse Zusatzbeitrag (%)</span>
                </label>
                <input
                  id={`${formId}-gkv-zusatz`}
                  type="number"
                  step="0.01"
                  min="0"
                  max="8"
                  value={zusatzbeitragInput}
                  onChange={(e) => setZusatzbeitragInput(e.target.value)}
                  className="w-full min-h-[44px] py-2.5 px-3 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  2026 BMG official average is <strong>2.90%</strong> (split 50/50: 1.45% employee + 1.45% employer; e.g., TK 2026 is 2.69%).
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Quick Salary Presets & Pre-Tax Deduction Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '€45,000 / yr', amount: '45000', freq: 'annual' },
            { label: '€60,000 / yr', amount: '60000', freq: 'annual' },
            { label: '€80,000 / yr', amount: '80000', freq: 'annual' },
            { label: '€100,000 / yr', amount: '100000', freq: 'annual' },
            { label: '€5,000 / mo', amount: '5000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={setPreTaxDeductionInput}
          preTaxDeductionLabel="Annual Tax-Exempt bAV (Betriebliche Altersvorsorge) / Salary Sacrifice"
          preTaxDeductionHint="Occupational pension (Entgeltumwandlung) that reduces taxable gross and social insurance basis up to statutory limits."
        />
        {hasNegativePreTax && (
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 m-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Pre-tax bAV deduction must be €0 or higher.</span>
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
                  Estimated Take-Home Pay ({frequency} · Class {taxClass})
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
                <span className="text-xs text-blue-100 block">Annual Net Salary (Netto)</span>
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
                <span className="text-[11px] text-blue-100 block">Taxes (LSt/Soli/KiSt)</span>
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
                <span className="text-[11px] text-blue-100 block">Social Security (SV)</span>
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
              <span className="text-xs text-slate-500 dark:text-slate-400">Effective Tax Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">Lohnsteuer, Soli &amp; KiSt as % of gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Statutory Retention
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-400">All taxes, social security &amp; bAV</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                § 32a Marginal Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                Rate on next €1 of taxable income (zvE: €{result.rawRes.taxableIncome.toLocaleString('en-US')})
              </p>
            </div>
          </div>

          {/* PKV / JAEG Info Callout when Gross > €77,400 */}
          {result.annualGross > DE_2026_CONSTANTS.jaeg && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Above 2026 JAEG (€77,400):</strong> Your gross exceeds the 2026 compulsory public health insurance threshold (Jahresarbeitsentgeltgrenze). You may opt for Private Health Insurance (PKV); this calculator models statutory GKV capped at the €69,750 KV/PV ceiling.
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
                      'Contractual Gross Salary (Brutto)',
                      result.periodGross.toFixed(2),
                      result.annualGross.toFixed(2),
                    ],
                    ...(result.annualPreTaxDeductions > 0
                      ? [
                        [
                          'Pre-Tax bAV Deduction',
                          (result.annualPreTaxDeductions / periodsPerYear).toFixed(2),
                          result.annualPreTaxDeductions.toFixed(2),
                        ],
                      ]
                      : []),
                    [
                      `Lohnsteuer (Income Tax - Class ${taxClass})`,
                      (result.rawRes.incomeTax / periodsPerYear).toFixed(2),
                      result.rawRes.incomeTax.toFixed(2),
                    ],
                    [
                      'Solidaritätszuschlag (Soli)',
                      (result.rawRes.solidaritySurcharge / periodsPerYear).toFixed(2),
                      result.rawRes.solidaritySurcharge.toFixed(2),
                    ],
                    [
                      `Kirchensteuer (${churchTax ? activeChurchRatePct : '0%'})`,
                      (result.rawRes.churchTax / periodsPerYear).toFixed(2),
                      result.rawRes.churchTax.toFixed(2),
                    ],
                    [
                      'Employee Pension Insurance (RV 9.30%)',
                      (result.rawRes.employeeRv / periodsPerYear).toFixed(2),
                      result.rawRes.employeeRv.toFixed(2),
                    ],
                    [
                      'Employee Unemployment Insurance (AV 1.30%)',
                      (result.rawRes.employeeAv / periodsPerYear).toFixed(2),
                      result.rawRes.employeeAv.toFixed(2),
                    ],
                    [
                      `Employee Health Insurance (GKV ${(result.rawRes.empKvRate * 100).toFixed(2)}%)`,
                      (result.rawRes.employeeKv / periodsPerYear).toFixed(2),
                      result.rawRes.employeeKv.toFixed(2),
                    ],
                    [
                      `Employee Care Insurance (PV ${(result.rawRes.empPvRate * 100).toFixed(2)}%)`,
                      (result.rawRes.employeePv / periodsPerYear).toFixed(2),
                      result.rawRes.employeePv.toFixed(2),
                    ],
                    [
                      'Total Employee Social Security',
                      result.periodEmployeeSocial.toFixed(2),
                      result.annualEmployeeSocial.toFixed(2),
                    ],
                    [
                      'Total Employee Deductions',
                      (result.annualTotalDeductions / periodsPerYear).toFixed(2),
                      result.annualTotalDeductions.toFixed(2),
                    ],
                    [
                      'Net Take-Home Pay (Netto)',
                      result.periodNet.toFixed(2),
                      result.annualNet.toFixed(2),
                    ],
                    [
                      'Employer Statutory Social Contributions (RV/AV/KV/PV)',
                      (result.annualEmployerSocial / periodsPerYear).toFixed(2),
                      result.annualEmployerSocial.toFixed(2),
                    ],
                    [
                      'Total Base Employer Cost (Arbeitgeberbrutto)',
                      result.periodEmployerCost.toFixed(2),
                      result.annualEmployerCost.toFixed(2),
                    ],
                    [
                      'Effective Tax / Total Retention (%)',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.effectiveTotalRate.toFixed(2)}%`,
                    ],
                    ['Ruleset ID / Tax Year', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `germany-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary (Brutto)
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
                    Pre-Tax bAV / Salary Sacrifice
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

              {/* Taxes */}
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Lohnsteuer (Income Tax · Class {taxClass})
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

              {result.rawRes.solidaritySurcharge > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Solidaritätszuschlag (above €
                    {result.rawRes.soliFreigrenze.toLocaleString('en-US')} LSt)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.solidaritySurcharge,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              {result.rawRes.churchTax > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    Kirchensteuer ({activeChurchRatePct} of Lohnsteuer)
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.churchTax,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
              )}

              {/* Itemized Employee Social Security (RV, AV, KV, PV) */}
              <div className="pt-1.5 space-y-1">
                <div className="flex items-center justify-between text-xs py-1 font-semibold text-slate-700 dark:text-slate-300">
                  <span>Sozialversicherung (Employee Total)</span>
                  <span className="text-rose-600 dark:text-rose-400 tabular-nums">
                    −
                    {formatCurrency(
                      result.rawRes.socialSecurity,
                      METADATA.currency,
                      METADATA.symbol,
                      METADATA.decimals
                    )}
                  </span>
                </div>
                <div className="pl-3 sm:pl-4 space-y-1 border-l-2 border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Rentenversicherung (RV · 9.30% up to €101,400)</span>
                    <span className="tabular-nums">
                      −{formatCurrency(result.rawRes.employeeRv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Arbeitslosenversicherung (AV · 1.30% up to €101,400)</span>
                    <span className="tabular-nums">
                      −{formatCurrency(result.rawRes.employeeAv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>
                      Krankenversicherung (GKV · {(result.rawRes.empKvRate * 100).toFixed(2)}% up to €69,750)
                    </span>
                    <span className="tabular-nums">
                      −{formatCurrency(result.rawRes.employeeKv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>
                      Pflegeversicherung (PV · {(result.rawRes.empPvRate * 100).toFixed(2)}% up to €69,750)
                    </span>
                    <span className="tabular-nums">
                      −{formatCurrency(result.rawRes.employeePv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Take-Home */}
              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40 mt-2">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income (Netto)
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

              {/* Employer Cost (Arbeitgeberbrutto) */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Employer Statutory Social Contributions (Arbeitgeberanteile)</span>
                    </span>
                    <span className="tabular-nums">
                      +
                      {formatCurrency(
                        result.annualEmployerSocial,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <div className="pl-3 sm:pl-4 space-y-1 border-l-2 border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center justify-between">
                      <span>Employer RV (9.30%) + AV (1.30%)</span>
                      <span className="tabular-nums">
                        +{formatCurrency(result.rawRes.employerRv + result.rawRes.employerAv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>
                        Employer GKV ({(result.rawRes.empKvRate * 100).toFixed(2)}%) + PV ({(result.rawRes.employerPvRate * 100).toFixed(2)}%)
                      </span>
                      <span className="tabular-nums">
                        +{formatCurrency(result.rawRes.employerKv + result.rawRes.employerPv, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Total Base Employer Cost (Arbeitgeberbrutto)</span>
                    <span className="tabular-nums">
                      {formatCurrency(
                        result.annualEmployerCost,
                        METADATA.currency,
                        METADATA.symbol,
                        METADATA.decimals
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 pt-0.5">
                    Excludes variable employer Umlagen (U1/U2/Insolvency ~2.4%) and Berufsgenossenschaft accident insurance, which depend on company size and industry.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Statutory § 32a EStG Zone Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Statutory § 32a EStG Zone Audit (2026)
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  zvE: €{result.rawRes.taxableIncome.toLocaleString('en-US')} · Vorsorgepauschale: €
                  {result.rawRes.vorsorgepauschale.toLocaleString('en-US')}
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Zone</th>
                      <th className="py-2 px-2">Taxable Income (zvE)</th>
                      <th className="py-2 px-2">Avg / Statutory Rate</th>
                      <th className="py-2 px-2">Taxable in Zone</th>
                      <th className="py-2 pl-2 text-right">Tax in Zone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                      >
                        <td className="py-2 pr-2 font-semibold">Zone {a.bracketIndex}</td>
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

          {/* Visual Allocation Bar, 6-Period Matrix, CSV/Print Export & Reverse Net-to-Gross Solver */}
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
              const r = calculateGermanyTax(
                Math.max(0, candGross - effPre),
                taxClass,
                churchTax,
                stateCode,
                taxYear,
                {
                  pvChildStatus,
                  gkvZusatzbeitragPercent: parsedZusatzbeitrag,
                }
              );
              const tax = r.incomeTax + r.solidaritySurcharge + r.churchTax;
              const soc = r.socialSecurity;
              const tot = tax + soc + effPre;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: tax,
                annualEmployeeSocial: soc,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSocialSecurity,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round(reqAnnual / periodsPerYear);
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

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Browser Calculation:</strong> Salary calculations and CSV exports run locally in your browser without submitting your payroll inputs to our servers.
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
              Enter Gross Salary to Compute 2026 German Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your contractual Brutto pay or click a preset above to calculate 2026 BMF Lohnsteuer, Soli, Kirchensteuer, itemized RV/AV/KV/PV contributions, reverse net-to-gross targets, and employer payroll cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · No account required</span>
          </div>
        </div>
      )}
    </div>
  );
}