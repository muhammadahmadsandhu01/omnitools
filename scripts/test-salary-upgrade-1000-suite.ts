/**
 * KivaroTools — 1,250+ Enterprise Test Suite for Global & Country Salary Calculator Upgrade
 * File: scripts/test-salary-upgrade-1000-suite.ts
 *
 * Covers the upgraded 10 country engines, Hub 22-country engine & reverse solver,
 * RFC-4180/CWE-1236 CSV sanitization, route & metadata parity, SEO JSON-LD & React SSR:
 *  1. Block 1: United States 2026 Engine (4 Filing Statuses, 50 States + DC, $184.5k FICA, CA SDI, Reverse)
 *  2. Block 2: United Kingdom 2026/27 Engine (EWNI vs Scotland, 15% Employer NI, £100k Taper, Student Loans)
 *  3. Block 3: Canada 2026 Engine (14% Federal, 13 Provinces, CPP1/CPP2 $85k, EI, Québec QPP & QPIP)
 *  4. Block 4: Germany 2026 Engine (§32a EStG Polynomial, Classes I–VI, BBG Caps, Soli, Church, PV Split)
 *  5. Block 5: Australia FY 2026–27 Engine (15% Cut, LITO, Medicare Shade-In, 12% Payday Super & MCB)
 *  6. Block 6: Switzerland 2026 Engine (ESTV Art. 36 DBG, 7 Cantons, BVG 2026, Pillar 3a Cap, Reverse)
 *  7. Block 7: New Zealand FY 2026–27 Engine (IRD PAYE Brackets, 1.75% ACC Cap, 3.5%/3.0% KiwiSaver)
 *  8. Block 8: South Africa (SARS 2027), South Korea (NTS 2026 + 9.5% NPS) & UAE (GPSSA + Gratuity)
 *  9. Block 9: Global 22-Country Hub Engine, 50-Iter Reverse Solver & CWE-1236 CSV Sanitization
 * 10. Block 10: Config/Route/Metadata Parity, Dynamic Static Params, FAQ/JSON-LD & Full React SSR
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';

import SalaryCalculator, {
  GLOBAL_COUNTRIES,
  US_STATES,
  CA_PROVINCES,
  DE_STATES,
  CH_CANTONS,
  FREQUENCY_FACTORS,
  parseNumericInput,
  formatCurrency,
  formatPercent,
  calculateSalaryTakeHome,
  solveRequiredGrossSalary,
  sanitizeCsvField,
  generateSalaryCsvExport,
  getCountrySlug,
  type PayFrequency,
  type UsFilingStatus,
  type GermanTaxClass,
  type EarningsState,
  type DeductionsState,
} from '../components/tools/SalaryCalculator';

import UnitedStatesSalaryCalculator, {
  METADATA as US_META,
  calculateUsTax,
  solveGrossFromTargetNet,
} from '../components/tools/salary/UnitedStatesSalaryCalculator';
import UnitedKingdomSalaryCalculator, {
  METADATA as UK_META,
  UK_2026_27_CONSTANTS,
  UK_2026_27_STUDENT_LOAN_THRESHOLDS,
  calculateUkTax,
  computeUkStudentLoan,
  type UkStudentLoanPlan,
} from '../components/tools/salary/UnitedKingdomSalaryCalculator';
import CanadaSalaryCalculator, {
  METADATA as CA_META,
  calculateCanadaTax,
} from '../components/tools/salary/CanadaSalaryCalculator';
import GermanySalaryCalculator, {
  METADATA as DE_META,
  DE_2026_CONSTANTS,
  calculateEstg32a2026,
  getGermanyPvRates2026,
  calculateGermanyTax,
  type GermanyPvChildStatus,
} from '../components/tools/salary/GermanySalaryCalculator';
import AustraliaSalaryCalculator, {
  METADATA as AU_META,
  AU_2026_27_CONSTANTS,
  splitAustraliaPackage,
  calculateAustraliaTax,
} from '../components/tools/salary/AustraliaSalaryCalculator';
import SwitzerlandSalaryCalculator, {
  METADATA as CH_META,
  CH_2026_CONSTANTS,
  CH_CANTONAL_BENCHMARK_RATES,
  calculateSwitzerlandTax,
} from '../components/tools/salary/SwitzerlandSalaryCalculator';
import NewZealandSalaryCalculator, {
  METADATA as NZ_META,
  NZ_STATUTORY_CONSTANTS_2026_27,
  calculateNewZealandTax,
} from '../components/tools/salary/NewZealandSalaryCalculator';
import SouthAfricaSalaryCalculator, {
  METADATA as ZA_META,
  ZA_SARS_2027_REBATES,
  ZA_SARS_2027_CAPS,
  calculateAnnualMedicalCredit,
  getAgeRebate,
  calculateSouthAfricaTax,
  type SouthAfricaAgeGroup,
} from '../components/tools/salary/SouthAfricaSalaryCalculator';
import SouthKoreaSalaryCalculator, {
  METADATA as KR_META,
  KR_STATUTORY_CONSTANTS_2026,
  calculateSouthKoreaTax,
} from '../components/tools/salary/SouthKoreaSalaryCalculator';
import UnitedArabEmiratesSalaryCalculator, {
  METADATA as AE_META,
  calculateUaeTax,
} from '../components/tools/salary/UnitedArabEmiratesSalaryCalculator';
import FranceSalaryCalculator, {
  METADATA as FR_META,
  FR_2026_CONSTANTS,
  FR_HOUSEHOLD_OPTIONS,
  calculateFranceTax,
} from '../components/tools/salary/FranceSalaryCalculator';
import IndiaSalaryCalculator, {
  METADATA as IN_META,
  calculateIndiaTax,
} from '../components/tools/salary/IndiaSalaryCalculator';
import SingaporeSalaryCalculator, {
  METADATA as SG_META,
  SG_2026_CONSTANTS,
  calculateSingaporeTax,
} from '../components/tools/salary/SingaporeSalaryCalculator';
import PakistanSalaryCalculator, {
  PK_METADATA as PK_META,
  PK_EOBI_REGIONS,
  calculatePakistanTax,
  type EobiRegionKey,
} from '../components/tools/salary/PakistanSalaryCalculator';
import JapanSalaryCalculator, {
  METADATA as JP_META,
  calculateJapanTax,
} from '../components/tools/salary/JapanSalaryCalculator';

import SalaryCalculatorSeo, { SALARY_CALCULATOR_FAQS } from '../components/seo/SalaryCalculatorSeo';
import UnitedStatesSalaryCalculatorSeo, { US_SALARY_FAQS } from '../components/seo/salary/UnitedStatesSalaryCalculatorSeo';
import UnitedKingdomSalaryCalculatorSeo, { UK_SALARY_FAQS } from '../components/seo/salary/UnitedKingdomSalaryCalculatorSeo';
import CanadaSalaryCalculatorSeo, { CANADA_SALARY_FAQS } from '../components/seo/salary/CanadaSalaryCalculatorSeo';
import GermanySalaryCalculatorSeo, { GERMANY_SALARY_FAQS } from '../components/seo/salary/GermanySalaryCalculatorSeo';
import AustraliaSalaryCalculatorSeo, { AUSTRALIA_SALARY_FAQS } from '../components/seo/salary/AustraliaSalaryCalculatorSeo';
import SwitzerlandSalaryCalculatorSeo, { SWITZERLAND_SALARY_FAQS } from '../components/seo/salary/SwitzerlandSalaryCalculatorSeo';
import NewZealandSalaryCalculatorSeo, { NEW_ZEALAND_SALARY_FAQS } from '../components/seo/salary/NewZealandSalaryCalculatorSeo';
import SouthAfricaSalaryCalculatorSeo, { SOUTH_AFRICA_SALARY_FAQS } from '../components/seo/salary/SouthAfricaSalaryCalculatorSeo';
import SouthKoreaSalaryCalculatorSeo, { SOUTH_KOREA_SALARY_FAQS } from '../components/seo/salary/SouthKoreaSalaryCalculatorSeo';
import UnitedArabEmiratesSalaryCalculatorSeo, { UAE_SALARY_FAQS } from '../components/seo/salary/UnitedArabEmiratesSalaryCalculatorSeo';
import FranceSalaryCalculatorSeo, { FRANCE_SALARY_FAQS } from '../components/seo/salary/FranceSalaryCalculatorSeo';
import IndiaSalaryCalculatorSeo, { INDIA_SALARY_FAQS } from '../components/seo/salary/IndiaSalaryCalculatorSeo';
import SingaporeSalaryCalculatorSeo, { SINGAPORE_SALARY_FAQS } from '../components/seo/salary/SingaporeSalaryCalculatorSeo';
import PakistanSalaryCalculatorSeo, { PAKISTAN_SALARY_FAQS } from '../components/seo/salary/PakistanSalaryCalculatorSeo';
import JapanSalaryCalculatorSeo, { JAPAN_SALARY_FAQS } from '../components/seo/salary/JapanSalaryCalculatorSeo';

import { SALARY_COUNTRIES, SALARY_COUNTRY_SLUGS } from '../config/salaryCountries';
import {
  COUNTRY_METADATA,
  COUNTRY_SEO_META,
  generateStaticParams,
  buildCountryProgrammaticKeywords,
} from '../app/[category]/[slug]/[country]/page';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures: string[] = [];

function assertTest(condition: boolean, id: string, desc: string, detail?: string): void {
  totalTests += 1;
  if (condition) {
    passedTests += 1;
  } else {
    failedTests += 1;
    failures.push(`❌ FAIL [${id}]: ${desc}${detail ? ` — ${detail}` : ''}`);
  }
}

function approxEq(actual: number, expected: number, tol = 0.02): boolean {
  return Math.abs(actual - expected) <= tol;
}

const ZERO_DEDUCTIONS: DeductionsState = {
  retirementPreTax: 0,
  retirementPreTaxType: 'fixed',
  healthInsurancePreTax: 0,
  hsaFsaPreTax: 0,
  otherPreTax: 0,
  unionDuesPostTax: 0,
  postTaxInsurance: 0,
  loanRepaymentPostTax: 0,
  otherPostTax: 0,
};

const EMPTY_EARNINGS: EarningsState = {
  baseSalary: 0,
  bonus: 0,
  commission: 0,
  overtime: 0,
  allowances: 0,
  taxableBenefits: 0,
  nonTaxableBenefits: 0,
  otherIncome: 0,
};

async function run(): Promise<void> {
  console.log('🚀 Running KivaroTools Global & Country Salary Upgrade 1,250+ Test Suite...\n');

  // ========================================================================
  // BLOCK 1: UNITED STATES 2026 ENGINE (US-FED-2026.3)
  // ========================================================================
  {
    assertTest(US_META.rulesetId === 'US-FED-2026.3', 'B1-META', 'US ruleset is US-FED-2026.3');
    const zeroUs = calculateUsTax(0, 0, 'single', 'TX', '2026');
    assertTest(
      zeroUs.federalIncomeTax === 0 && zeroUs.socialSecurityTax === 0 && zeroUs.medicareTax === 0 && zeroUs.stateIncomeTax === 0,
      'B1-ZERO',
      'US $0 returns 0 across all taxes',
    );

    const negUs = calculateUsTax(-50000, -50000, 'single', 'CA', '2026');
    assertTest(
      negUs.federalIncomeTax === 0 && negUs.californiaSdi === 0 && negUs.employerFica === 0,
      'B1-NEG',
      'US negative input clamps cleanly to 0',
    );

    // $100k Single TX oracle (Std Ded $16,100 => taxable $83,900 => Fed $13,170.00 = 13.17% effective)
    const tx100 = calculateUsTax(100000, 100000, 'single', 'TX', '2026');
    assertTest(tx100.standardDeduction === 16100, 'B1-STD-SINGLE', 'Single 2026 std deduction is $16,100');
    assertTest(approxEq(tx100.federalIncomeTax, 13170, 0.01), 'B1-TX100-FED', `$100k Single TX fed tax = $13,170 (got ${tx100.federalIncomeTax})`);
    assertTest(tx100.stateIncomeTax === 0 && tx100.californiaSdi === 0, 'B1-TX100-STATE', 'TX has 0 state income tax & 0 CA SDI');
    assertTest(approxEq(tx100.employerFica, 7650, 0.01), 'B1-TX100-ERFICA', `$100k employer FICA = $7,650 (got ${tx100.employerFica})`);
    assertTest(tx100.marginalRate === 22, 'B1-TX100-MARG', '$100k Single federal marginal rate = 22%');

    // SS wage cap ($184,500 => $11,439 max) & Additional Medicare over $200k (single) / $250k (mfj) / $125k (mfs)
    const us300Single = calculateUsTax(300000, 300000, 'single', 'TX', '2026');
    assertTest(approxEq(us300Single.socialSecurityTax, 184500 * 0.062, 0.01), 'B1-SS-CAP', 'Social Security caps at $184,500 * 6.2% = $11,439');
    assertTest(approxEq(us300Single.additionalMedicareTax, 100000 * 0.009, 0.01), 'B1-ADDMED-S', 'Single Additional Medicare 0.9% over $200k');

    const us300Mfj = calculateUsTax(300000, 300000, 'mfj', 'TX', '2026');
    assertTest(us300Mfj.standardDeduction === 32200, 'B1-STD-MFJ', 'MFJ 2026 std deduction = $32,200');
    assertTest(approxEq(us300Mfj.additionalMedicareTax, 50000 * 0.009, 0.01), 'B1-ADDMED-MFJ', 'MFJ Additional Medicare 0.9% over $250k');

    const us300Mfs = calculateUsTax(300000, 300000, 'mfs', 'TX', '2026');
    assertTest(approxEq(us300Mfs.additionalMedicareTax, 175000 * 0.009, 0.01), 'B1-ADDMED-MFS', 'MFS Additional Medicare 0.9% over $125k');

    const us100Hoh = calculateUsTax(100000, 100000, 'hoh', 'TX', '2026');
    assertTest(us100Hoh.standardDeduction === 24150, 'B1-STD-HOH', 'HOH 2026 std deduction = $24,150');
    assertTest(us100Hoh.federalIncomeTax < tx100.federalIncomeTax, 'B1-HOH-LESS-SINGLE', 'HOH pays less fed tax than Single at $100k');

    // CA progressive + 1.3% uncapped SDI; NY progressive
    const ca250 = calculateUsTax(250000, 250000, 'single', 'CA', '2026');
    assertTest(approxEq(ca250.californiaSdi, 250000 * 0.013, 0.01), 'B1-CA-SDI', 'CA SDI is 1.3% uncapped');
    assertTest(ca250.stateIncomeTax > 15000 && ca250.stateMarginalRate === 9.3, 'B1-CA-PROG', 'CA progressive tax accurate at $250k');

    const ny250 = calculateUsTax(250000, 250000, 'single', 'NY', '2026');
    assertTest(ny250.stateIncomeTax > 13000 && ny250.californiaSdi === 0, 'B1-NY-PROG', 'NY progressive tax computed with 0 CA SDI');

    // Sweep all 51 US states/DC at $120k and $250k
    const zeroTaxStates = new Set(['AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY']);
    for (const st of US_STATES) {
      const r120 = calculateUsTax(120000, 120000, 'single', st.code, '2026');
      assertTest(Number.isFinite(r120.federalIncomeTax) && Number.isFinite(r120.stateIncomeTax) && r120.employerFica > 0, `B1-ST120-${st.code}`, `US state ${st.code} finite @ $120k`);
      if (zeroTaxStates.has(st.code)) {
        assertTest(r120.stateIncomeTax === 0, `B1-ZEROTX-${st.code}`, `${st.code} has 0 state income tax`);
      } else {
        assertTest(r120.stateIncomeTax > 0, `B1-POSST-${st.code}`, `${st.code} has positive state income tax @ $120k`);
      }
    }

    // Reverse solver round-trips across states, statuses, and 401(k) pre-tax
    const statuses: UsFilingStatus[] = ['single', 'mfj', 'hoh'];
    const targetNets = [45000, 75000, 110000, 160000];
    for (const status of statuses) {
      for (const st of ['TX', 'CA', 'NY', 'FL']) {
        for (const tgt of targetNets) {
          const pre = st === 'CA' ? 10000 : 0;
          const reqGross = solveGrossFromTargetNet(tgt, pre, status, st);
          const check = calculateUsTax(Math.max(0, reqGross - pre), reqGross, status, st, '2026');
          const actualNet = reqGross - (check.federalIncomeTax + check.stateIncomeTax + check.socialSecurityTax + check.medicareTax + check.californiaSdi + pre);
          assertTest(approxEq(actualNet, tgt, 0.05), `B1-REV-${status}-${st}-${tgt}`, `US reverse solver converges for $${tgt} (${status}/${st})`);
        }
      }
    }
  }

  // ========================================================================
  // BLOCK 2: UNITED KINGDOM 2026/27 ENGINE (UK-HMRC-2026.2)
  // ========================================================================
  {
    assertTest(UK_META.rulesetId === 'UK-HMRC-2026.2', 'B2-META', 'UK ruleset is UK-HMRC-2026.2');
    assertTest(UK_2026_27_CONSTANTS.niEmployerRate === 0.15 && UK_2026_27_CONSTANTS.niEmployerSecondaryThreshold === 5000, 'B2-ERNI-CONST', 'UK 2026/27 15% employer NI > £5,000');

    // £60,000 EWNI employer NI oracle (£60k - £5k) * 15% = £8,250 -> CTC = £68,250
    const uk60 = calculateUkTax(60000, 'EWNI', '2026-2027');
    assertTest(approxEq(uk60.employerNi, 8250, 0.01), 'B2-UK60-ERNI', `£60k EWNI Employer NI = £8,250 (got £${uk60.employerNi})`);
    assertTest(uk60.personalAllowance === 12570 && !uk60.isInTaperZone, 'B2-UK60-PA', '£60k has full £12,570 PA');

    // £100k–£125,140 PA taper trap (60% EWNI marginal income tax)
    const uk110 = calculateUkTax(110000, 'EWNI', '2026-2027');
    assertTest(uk110.isInTaperZone && uk110.taperLossAmount === 5000 && uk110.personalAllowance === 7570, 'B2-TAPER-110', '£110k loses £5,000 PA (remaining £7,570)');
    assertTest(approxEq(uk110.marginalRate, 60, 0.01), 'B2-TAPER-60PCT', `£110k EWNI effective marginal tax = 60% (got ${uk110.marginalRate}%)`);

    const uk130 = calculateUkTax(130000, 'EWNI', '2026-2027');
    assertTest(uk130.personalAllowance === 0 && !uk130.isInTaperZone && uk130.marginalRate === 45, 'B2-TAPER-EXHAUST', '£130k PA exhausted -> 45% marginal');

    // EWNI & Scotland salary sweep
    const ukSweep = [0, 5000, 12570, 20000, 35000, 50270, 60000, 80000, 100000, 115000, 125140, 150000, 200000, 250000];
    let prevEwniNet = -1;
    let prevSctNet = -1;
    for (const g of ukSweep) {
      const e = calculateUkTax(g, 'EWNI', '2026-2027');
      const s = calculateUkTax(g, 'SCT', '2026-2027');
      const netE = g - e.incomeTax - e.nationalInsurance;
      const netS = g - s.incomeTax - s.nationalInsurance;
      assertTest(netE >= prevEwniNet && netS >= prevSctNet, `B2-MONO-${g}`, `UK net pay monotonically increases at £${g}`);
      assertTest(approxEq(e.personalAllowance, s.personalAllowance, 0.01), `B2-PA-PARITY-${g}`, `EWNI and SCT share identical PA at £${g}`);
      assertTest(approxEq(e.nationalInsurance, s.nationalInsurance, 0.01), `B2-NI-PARITY-${g}`, `EWNI and SCT share UK-wide NI at £${g}`);
      prevEwniNet = netE;
      prevSctNet = netS;
    }

    // Scottish high earners pay higher income tax than EWNI at £60k+
    assertTest(calculateUkTax(60000, 'SCT').incomeTax > uk60.incomeTax, 'B2-SCT-VS-EWNI', 'Scotland higher income tax than EWNI at £60k');

    // Student Loans sweep across all plans & postgrad toggle
    const plans: UkStudentLoanPlan[] = ['none', 'plan1', 'plan2', 'plan4', 'plan5'];
    for (const plan of plans) {
      for (const pg of [false, true]) {
        for (const g of [20000, 26000, 35000, 55000, 90000]) {
          const loan = computeUkStudentLoan(g, plan, pg);
          const expectedUG = plan === 'none' ? 0 : Math.max(0, g - UK_2026_27_STUDENT_LOAN_THRESHOLDS[plan]) * 0.09;
          const expectedPG = pg ? Math.max(0, g - UK_2026_27_STUDENT_LOAN_THRESHOLDS.postgrad) * 0.06 : 0;
          assertTest(approxEq(loan, expectedUG + expectedPG, 0.01), `B2-SL-${plan}-${pg}-${g}`, `UK Student loan ${plan}/pg=${pg} @ £${g}`);
        }
      }
    }
  }

  // ========================================================================
  // BLOCK 3: CANADA 2026 ENGINE (CA-CRA-2026.3)
  // ========================================================================
  {
    assertTest(CA_META.rulesetId === 'CA-CRA-2026.3', 'B3-META', 'CA ruleset is CA-CRA-2026.3');
    const zeroCa = calculateCanadaTax(0, 'ON', 0);
    assertTest(zeroCa.federalTax === 0 && zeroCa.provincialTax === 0 && zeroCa.cpp === 0 && zeroCa.ei === 0, 'B3-ZERO', 'CA $0 yields zero taxes & contributions');

    // Verify 2026 CPP1 ($74,600 YMPE) & CPP2 ($85,000 YAMPE) + EI ($68,900 MIE)
    const ca100On = calculateCanadaTax(100000, 'ON', 0);
    assertTest(approxEq(ca100On.cpp, (74600 - 3500) * 0.0595, 0.02), 'B3-ON100-CPP1', `ON $100k CPP1 hits cap ($4,230.45, got ${ca100On.cpp})`);
    assertTest(approxEq(ca100On.cpp2, (85000 - 74600) * 0.04, 0.01), 'B3-ON100-CPP2', `ON $100k CPP2 hits cap ($416.00, got ${ca100On.cpp2})`);
    assertTest(approxEq(ca100On.ei, 68900 * 0.0163, 0.02), 'B3-ON100-EI', `ON $100k EI hits cap ($1,123.07, got ${ca100On.ei})`);
    assertTest(approxEq(ca100On.employerEi, ca100On.ei * 1.4, 0.03), 'B3-ON100-EREI', 'Employer EI is 1.4x employee EI');

    // Verify RRSP reduces tax WITHOUT reducing CPP/EI caps
    const ca100Rrsp = calculateCanadaTax(100000, 'ON', 15000);
    assertTest(ca100Rrsp.cpp === ca100On.cpp && ca100Rrsp.cpp2 === ca100On.cpp2 && ca100Rrsp.ei === ca100On.ei, 'B3-RRSP-CAPS', 'RRSP does NOT reduce CPP/CPP2/EI');
    assertTest(ca100Rrsp.federalTax < ca100On.federalTax && ca100Rrsp.provincialTax < ca100On.provincialTax, 'B3-RRSP-SAVE', 'RRSP saves federal + provincial tax');

    // Québec special QPP (6.30%), QPIP (0.43% to $103k), EI (1.30%), and 16.5% federal abatement
    const qc110 = calculateCanadaTax(110000, 'QC', 0);
    const on110 = calculateCanadaTax(110000, 'ON', 0);
    assertTest(qc110.isQuebec && !on110.isQuebec, 'B3-QC-FLAG', 'QC sets isQuebec=true');
    assertTest(approxEq(qc110.cpp, (74600 - 3500) * 0.063, 0.02), 'B3-QC-QPP1', 'QC QPP1 uses 6.30% rate');
    assertTest(approxEq(qc110.qpip, 103000 * 0.0043, 0.01), 'B3-QC-QPIP', `QC QPIP caps at $103k * 0.43% ($442.90, got ${qc110.qpip})`);
    assertTest(approxEq(qc110.ei, 68900 * 0.013, 0.02), 'B3-QC-EI', 'QC EI uses reduced 1.30% rate');
    assertTest(qc110.federalTax < on110.federalTax, 'B3-QC-ABATEMENT', 'QC 16.5% abatement lowers federal tax vs ON');

    // Federal BPA phase-out ($16,452 at $100k -> $14,829 above $258,482)
    const ca300 = calculateCanadaTax(300000, 'ON', 0);
    assertTest(ca100On.basicPersonalAmount === 16452 && ca300.basicPersonalAmount === 14829, 'B3-BPA-PHASEOUT', 'Federal BPA phases from $16,452 down to $14,829');

    // Sweep all 13 CA provinces across 6 income levels
    for (const p of CA_PROVINCES) {
      for (const g of [35000, 60000, 85000, 120000, 200000, 320000]) {
        const res = calculateCanadaTax(g, p.code, 0);
        const totalDed = res.federalTax + res.provincialTax + res.cpp + res.cpp2 + res.ei + res.qpip;
        assertTest(totalDed >= 0 && totalDed < g && res.marginalRate > 0, `B3-PROV-${p.code}-${g}`, `CA ${p.code} valid @ $${g}`);
      }
    }
  }

  // ========================================================================
  // BLOCK 4: GERMANY 2026 ENGINE (DE-BMF-2026.2)
  // ========================================================================
  {
    assertTest(DE_META.rulesetId === 'DE-BMF-2026.2', 'B4-META', 'DE ruleset is DE-BMF-2026.2');
    // §32a EStG continuity across zone boundaries (12348, 17799, 69878, 277825)
    assertTest(calculateEstg32a2026(12348) === 0, 'B4-ESTG-GRUND', 'Grundfreibetrag 12,348 EUR yields 0 tax');
    assertTest(calculateEstg32a2026(12349) >= 0 && calculateEstg32a2026(17799) < calculateEstg32a2026(17800), 'B4-ESTG-Z2Z3', 'Zone 2->3 strictly increasing');
    assertTest(calculateEstg32a2026(69878) <= calculateEstg32a2026(69879), 'B4-ESTG-Z3Z4', 'Zone 3->4 continuous');
    assertTest(calculateEstg32a2026(277825) <= calculateEstg32a2026(277826), 'B4-ESTG-Z4Z5', 'Zone 4->5 (45% Reichensteuer) continuous');

    // Pflegeversicherung Saxony (SN) vs rest + all 6 child statuses
    const pvStatuses: GermanyPvChildStatus[] = [
      'childless_23plus', 'one_child_or_under23', 'two_children', 'three_children', 'four_children', 'five_plus_children',
    ];
    for (const st of ['NW', 'SN']) {
      for (const ch of pvStatuses) {
        const pv = getGermanyPvRates2026(st, ch);
        assertTest(pv.employeeRate > 0 && pv.employerRate > 0, `B4-PV-${st}-${ch}`, `PV rates positive for ${st}/${ch}`);
      }
    }
    const snChildless = getGermanyPvRates2026('SN', 'childless_23plus');
    const nwChildless = getGermanyPvRates2026('NW', 'childless_23plus');
    assertTest(snChildless.employeeRate > nwChildless.employeeRate && snChildless.employerRate < nwChildless.employerRate, 'B4-PV-SN-SPLIT', 'Saxony shifts 0.5pp PV from employer to employee');

    // €70,000 Germany Employer CTC oracle (€84,778.63 with 2026 BMG 2.90% Zusatzbeitrag)
    const de70 = calculateGermanyTax(70000, 'I', false, 'NW', '2026');
    assertTest(approxEq(70000 + de70.employerSocialSecurity, 84778.63, 0.02), 'B4-DE70-CTC', `€70k NW employer CTC = €84,778.63 (got ${(70000 + de70.employerSocialSecurity).toFixed(2)})`);
    assertTest(de70.socialSecurity > 0 && DE_2026_CONSTANTS.bbgKvPv === 69750 && DE_2026_CONSTANTS.bbgRvAv === 101400, 'B4-DE70-BBG', 'DE 2026 BBG KV/PV = €69,750, RV/AV = €101,400');

    // BBG social security capping above €101,400
    const de110 = calculateGermanyTax(110000, 'I', false, 'NW', '2026');
    const de200 = calculateGermanyTax(200000, 'I', false, 'NW', '2026');
    assertTest(de110.socialSecurity === de200.socialSecurity && de110.employerSocialSecurity === de200.employerSocialSecurity, 'B4-BBG-CAP', 'Above €101,400 BBG, social insurance contributions stay capped');

    // Church tax 8% in BY/BW vs 9% elsewhere
    const byChurch = calculateGermanyTax(80000, 'I', true, 'BY', '2026');
    const nwChurch = calculateGermanyTax(80000, 'I', true, 'NW', '2026');
    assertTest(byChurch.churchTaxRate === 0.08 && nwChurch.churchTaxRate === 0.09, 'B4-CHURCH-RATE', 'Church tax 0.08 in BY vs 0.09 in NW');
    assertTest(nwChurch.churchTax > byChurch.churchTax, 'B4-CHURCH-AMT', '9% church tax > 8% church tax at identical income');

    // Steuerklasse ordering at €65,000: III < I ≈ IV < II (wait II < I with EFA) < V <= VI
    const classes: GermanTaxClass[] = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const taxByClass: Record<GermanTaxClass, number> = {} as Record<GermanTaxClass, number>;
    for (const cl of classes) {
      taxByClass[cl] = calculateGermanyTax(65000, cl, false, 'NW', '2026').incomeTax;
    }
    assertTest(taxByClass.III < taxByClass.II && taxByClass.II < taxByClass.I && taxByClass.I === taxByClass.IV && taxByClass.IV < taxByClass.V && taxByClass.V <= taxByClass.VI, 'B4-STKL-ORDER', 'Steuerklasse I–VI tax ordering holds: III < II < I == IV < V <= VI');

    // Sweep DE states
    for (const st of DE_STATES) {
      const r = calculateGermanyTax(75000, 'I', true, st.code, '2026');
      assertTest(r.incomeTax > 0 && r.socialSecurity > 0 && r.churchTax > 0, `B4-STATE-${st.code}`, `Germany state ${st.code} complete`);
    }
  }

  // ========================================================================
  // BLOCK 5: AUSTRALIA FY 2026–27 ENGINE (AU-ATO-2026.2)
  // ========================================================================
  {
    assertTest(AU_META.rulesetId === 'AU-ATO-2026.2', 'B5-META', 'AU ruleset is AU-ATO-2026.2');
    assertTest(AU_2026_27_CONSTANTS.bracket2Rate === 0.15 && AU_2026_27_CONSTANTS.sgRate === 0.12 && AU_2026_27_CONSTANTS.mcbAnnual === 270830, 'B5-CONST', 'AU 2026-27 15% bracket, 12% SG, $270,830 MCB');

    // Package split both plus_super and incl_super below & above MCB
    const pPlus = splitAustraliaPackage(100000, 'plus_super');
    assertTest(pPlus.baseGrossAnnual === 100000 && approxEq(pPlus.packageTotalAnnual, 112000, 0.01), 'B5-SPLIT-PLUS', 'Plus super: $100k base -> $112k total package');
    const pIncl = splitAustraliaPackage(112000, 'incl_super');
    assertTest(approxEq(pIncl.baseGrossAnnual, 100000, 0.01), 'B5-SPLIT-INCL', 'Incl super: $112k package -> $100k base');
    const pOver = splitAustraliaPackage(350000, 'incl_super');
    assertTest(approxEq(pOver.baseGrossAnnual, 350000 - AU_2026_27_CONSTANTS.maxMandatorySgAnnual, 0.01), 'B5-SPLIT-MCB', 'Incl super above MCB adds exact $32,499.60 max SG');

    // ATO FY 2026-27 second bracket 15%: tax at $45,000 before LITO = 0.15 * (45000-18200) = $4,020, LITO = $325 -> $3,695
    const au45 = calculateAustraliaTax(45000, '2026-2027');
    assertTest(au45.incomeTaxBeforeLito === 4020 && au45.litoApplied === 325 && au45.incomeTax === 3695, 'B5-ATO45', `AU $45k post-LITO income tax = $3,695 (got ${au45.incomeTax})`);

    // Medicare exemption <= $28,011 and shade-in $28,012–$35,013
    const au28 = calculateAustraliaTax(28011, '2026-2027');
    assertTest(au28.medicareLevy === 0, 'B5-MED-EXEMPT', 'Medicare Levy is $0 at $28,011');
    const au30 = calculateAustraliaTax(30000, '2026-2027');
    assertTest(approxEq(au30.medicareLevy, 0.1 * (30000 - 28011), 0.01), 'B5-MED-SHADE', 'Medicare Levy shade-in 10% applies at $30,000');

    // Super cap above $270,830 MCB & concessional headroom warning
    const au300 = calculateAustraliaTax(300000, '2026-2027', { qualifyingEarningsAnnual: 300000, salarySacrificeAnnual: 5000 });
    assertTest(au300.superCappedByMcb && approxEq(au300.employerSuperannuation, 32499.6, 0.01) && au300.exceedsConcessionalCap, 'B5-AU-MCB', 'AU $300k caps SG at $32,499.60 & flags $32,500 concessional cap exceedance');

    const auSweep = [0, 18200, 25000, 32000, 45000, 66667, 90000, 120000, 135000, 180000, 190000, 250000, 300000];
    let prevAuNet = -1;
    for (const g of auSweep) {
      const r = calculateAustraliaTax(g, '2026-2027');
      const net = g - r.incomeTax - r.medicareLevy;
      assertTest(net >= prevAuNet && net >= 0, `B5-MONO-${g}`, `AU monotonic net @ A$${g}`);
      prevAuNet = net;
    }
  }

  // ========================================================================
  // BLOCK 6: SWITZERLAND 2026 ENGINE (CH-ESTV-2026.2)
  // ========================================================================
  {
    assertTest(CH_META.rulesetId === 'CH-ESTV-2026.2', 'B6-META', 'CH ruleset is CH-ESTV-2026.2');
    assertTest(CH_2026_CONSTANTS.pillar3aMaxWithBvg === 7258 && CH_2026_CONSTANTS.bvgMaxCoordinatedSalary === 64260, 'B6-CONST', 'CH 2026 Pillar 3a cap 7,258 & BVG max coord 64,260');

    // Table 1 Zurich 2026 Oracles (exact match to SwitzerlandSalaryCalculatorSeo.tsx)
    const zhOracles: Array<[number, number, number, number, number]> = [
      // [gross, empSoc, totalTax, net, ctc]
      [80000, 8195.45, 9365.65, 62438.90, 89795.45],
      [100000, 10131.05, 12798.10, 77070.85, 112131.05],
      [120000, 11611.05, 16520.62, 91868.33, 134011.05],
      [150000, 13793.25, 22712.75, 113494.00, 166782.45],
      [160000, 14323.25, 24916.44, 120760.31, 177452.45],
      [250000, 19093.25, 46805.54, 184101.21, 273482.45],
    ];
    for (const [g, expSoc, expTax, expNet, expCtc] of zhOracles) {
      const r = calculateSwitzerlandTax(g, 'ZH', '2026', 0);
      const totalTax = r.federalTax + r.cantonalTax;
      const net = g - totalTax - r.employeeSocial;
      const ctc = g + r.employerSocial;
      assertTest(approxEq(r.employeeSocial, expSoc, 0.02), `B6-ZH-SOC-${g}`, `CH ZH ${g} emp social = ${expSoc} (got ${r.employeeSocial.toFixed(2)})`);
      assertTest(approxEq(totalTax, expTax, 0.02), `B6-ZH-TAX-${g}`, `CH ZH ${g} total tax = ${expTax} (got ${totalTax.toFixed(2)})`);
      assertTest(approxEq(net, expNet, 0.02), `B6-ZH-NET-${g}`, `CH ZH ${g} net = ${expNet} (got ${net.toFixed(2)})`);
      assertTest(approxEq(ctc, expCtc, 0.02), `B6-ZH-CTC-${g}`, `CH ZH ${g} CTC = ${expCtc} (got ${ctc.toFixed(2)})`);
    }

    // Table 2: All 7 Cantons on CHF 120,000 Gross
    const cantonOracles: Array<[string, number, number, number]> = [
      ['ZG', 3238.11, 6395.28, 98755.56],
      ['LU', 3238.11, 11314.73, 93836.11],
      ['ZH', 3238.11, 13282.51, 91868.33],
      ['BS', 3238.11, 16726.12, 88424.72],
      ['VD', 3238.11, 17710.01, 87440.83],
      ['BE', 3238.11, 18201.96, 86948.88],
      ['GE', 3238.11, 18693.90, 86456.94],
    ];
    for (const [cCode, expFed, expCant, expNet] of cantonOracles) {
      const r = calculateSwitzerlandTax(120000, cCode, '2026', 0);
      const net = 120000 - (r.federalTax + r.cantonalTax) - r.employeeSocial;
      assertTest(approxEq(r.federalTax, expFed, 0.02), `B6-CANT-FED-${cCode}`, `CH ${cCode} 120k fed tax = ${expFed}`);
      assertTest(approxEq(r.cantonalTax, expCant, 0.02), `B6-CANT-LOC-${cCode}`, `CH ${cCode} 120k cantonal tax = ${expCant}`);
      assertTest(approxEq(net, expNet, 0.02), `B6-CANT-NET-${cCode}`, `CH ${cCode} 120k net = ${expNet}`);
    }

    // Pillar 3a CHF 7,258 deduction saves exact CHF 1,458.86 on 120k ZH while social security stays 11,611.05
    const zh120NoP3 = calculateSwitzerlandTax(120000, 'ZH', '2026', 0);
    const zh120FullP3 = calculateSwitzerlandTax(120000, 'ZH', '2026', 7258);
    const zh120OverP3 = calculateSwitzerlandTax(120000, 'ZH', '2026', 15000);
    const zhTaxNoP3 = zh120NoP3.federalTax + zh120NoP3.cantonalTax;
    const zhTaxFullP3 = zh120FullP3.federalTax + zh120FullP3.cantonalTax;
    const zhTaxOverP3 = zh120OverP3.federalTax + zh120OverP3.cantonalTax;
    assertTest(approxEq(zh120FullP3.employeeSocial, 11611.05, 0.01), 'B6-P3A-SOC-UNCHANGED', 'Pillar 3a never reduces AHV/ALV/BVG/NBU');
    assertTest(approxEq(zhTaxFullP3, 15061.76, 0.02), 'B6-P3A-TAX-AFTER', `ZH 120k + Pillar 3a tax = 15,061.76 (got ${zhTaxFullP3.toFixed(2)})`);
    assertTest(approxEq(zhTaxNoP3 - zhTaxFullP3, 1458.86, 0.02), 'B6-P3A-SAVING', 'Pillar 3a saves exact CHF 1,458.86');
    assertTest(zh120OverP3.effectivePillar3a === 7258 && zhTaxOverP3 === zhTaxFullP3, 'B6-P3A-CAP', 'Pillar 3a > 7,258 clamps to 7,258');

    // Constitutional 11.5% federal ceiling above CHF 793,900 taxable
    const chHigh = calculateSwitzerlandTax(1200000, 'ZH', '2026', 0);
    assertTest(chHigh.federalTax <= chHigh.federalTaxableIncome * 0.115 + 0.01, 'B6-FED-115CAP', 'Federal tax respects 11.5% constitutional ceiling');

    // Reverse solver (mirroring SalaryInsightsAndExportSuite 60-iteration bisection) matches exact SEO benchmarks
    const solveChTargetGross = (targetAnnualNet: number, canton = 'ZH', p3a = 0): number => {
      let low = targetAnnualNet;
      let high = Math.max(targetAnnualNet * 5, targetAnnualNet + 100000);
      let bestGross = high;
      let bestDiff = Infinity;
      for (let iter = 0; iter < 60; iter++) {
        const mid = (low + high) / 2;
        const r = calculateSwitzerlandTax(mid, canton, '2026', p3a);
        const net = Math.max(0, mid - (r.federalTax + r.cantonalTax) - r.employeeSocial - r.effectivePillar3a);
        const diff = net - targetAnnualNet;
        if (Math.abs(diff) < bestDiff) {
          bestDiff = Math.abs(diff);
          bestGross = mid;
        }
        if (Math.abs(diff) < 0.005) break;
        if (diff < 0) low = mid;
        else high = mid;
      }
      return Math.round(bestGross * 100) / 100;
    };
    assertTest(approxEq(solveChTargetGross(7000 * 12, 'ZH'), 109365.31, 0.03), 'B6-REV-7K', 'Target CHF 7k/mo => CHF 109,365.31/yr');
    assertTest(approxEq(solveChTargetGross(7500 * 12, 'ZH'), 117474.80, 0.03), 'B6-REV-7500', 'Target CHF 7.5k/mo => CHF 117,474.80/yr');
    assertTest(approxEq(solveChTargetGross(10000 * 12, 'ZH'), 158936.61, 0.03), 'B6-REV-10K', 'Target CHF 10k/mo => CHF 158,936.61/yr');
    for (const c of Object.keys(CH_CANTONAL_BENCHMARK_RATES)) {
      const req = solveChTargetGross(84000, c, 3000);
      const back = calculateSwitzerlandTax(req, c, '2026', 3000);
      const actualNet = req - (back.federalTax + back.cantonalTax) - back.employeeSocial - back.effectivePillar3a;
      assertTest(approxEq(actualNet, 84000, 0.05), `B6-REV-CANT-${c}`, `CH reverse solver round-trips in canton ${c}`);
    }
  }

  // ========================================================================
  // BLOCK 7: NEW ZEALAND FY 2026–27 ENGINE (NZ-IRD-2026.2)
  // ========================================================================
  {
    assertTest(NZ_META.rulesetId === 'NZ-IRD-2026.2', 'B7-META', 'NZ ruleset is NZ-IRD-2026.2');
    assertTest(NZ_STATUTORY_CONSTANTS_2026_27.accRate === 0.0175 && NZ_STATUTORY_CONSTANTS_2026_27.accCap === 156641 && NZ_STATUTORY_CONSTANTS_2026_27.defaultKiwisaverEmployeeRate === 0.035, 'B7-CONST', 'NZ 2026-27 ACC 1.75% <= $156,641 & 3.5% KiwiSaver default');

    const nzZero = calculateNewZealandTax(0, 0.035, '2026-2027');
    assertTest(nzZero.incomeTax === 0 && nzZero.accLevy === 0 && nzZero.kiwisaverEmployee === 0, 'B7-ZERO', 'NZ $0 produces 0 tax/ACC/KiwiSaver');

    // ACC caps at $156,641 -> max $2,741.22
    const nz200 = calculateNewZealandTax(200000, 0.035, '2026-2027');
    assertTest(approxEq(nz200.accLevy, 2741.22, 0.02), 'B7-ACC-CAP', `NZ $200k ACC caps at $2,741.22 (got ${nz200.accLevy.toFixed(2)})`);

    // KiwiSaver modes: 0% -> 0 er, 3% temp reduction -> 3% er, 3.5%/6%/10% -> 3.5% er
    const ks0 = calculateNewZealandTax(100000, 0);
    const ks3 = calculateNewZealandTax(100000, 0.03);
    const ks35 = calculateNewZealandTax(100000, 0.035);
    const ks8 = calculateNewZealandTax(100000, 0.08);
    assertTest(ks0.kiwisaverEmployee === 0 && ks0.kiwisaverEmployer === 0, 'B7-KS-0', 'KiwiSaver 0% gives 0/0');
    assertTest(ks3.kiwisaverEmployerRate === 0.03 && approxEq(ks3.kiwisaverEmployer, 3000, 0.01), 'B7-KS-3', 'KiwiSaver 3% temporary reduction matches 3% employer');
    assertTest(ks35.kiwisaverEmployerRate === 0.035 && approxEq(ks35.kiwisaverEmployer, 3500, 0.01), 'B7-KS-35', 'KiwiSaver 3.5% default matches 3.5% employer');
    assertTest(ks8.kiwisaverEmployee === 8000 && ks8.kiwisaverEmployerRate === 0.035, 'B7-KS-8', 'KiwiSaver 8% employee keeps 3.5% compulsory employer match');

    const nzSweep = [15600, 45000, 53500, 78100, 110000, 156641, 180000, 250000];
    let prevNzNet = -1;
    for (const g of nzSweep) {
      const r = calculateNewZealandTax(g, 0.035, '2026-2027');
      const net = g - r.incomeTax - r.employeeSocial;
      assertTest(net >= prevNzNet && r.incomeTax >= 0, `B7-MONO-${g}`, `NZ monotonic net @ NZ$${g}`);
      prevNzNet = net;
    }
  }

  // ========================================================================
  // BLOCK 8: SOUTH AFRICA (ZA-SARS-2027.1), SOUTH KOREA (KR-NTS-2026.2) & UAE
  // ========================================================================
  {
    // --- South Africa ---
    assertTest(ZA_META.rulesetId === 'ZA-SARS-2027.1', 'B8-ZA-META', 'ZA ruleset is ZA-SARS-2027.1');
    const ageGroups: SouthAfricaAgeGroup[] = ['under65', '65to74', '75plus'];
    assertTest(
      getAgeRebate('under65') === ZA_SARS_2027_REBATES.primary &&
        getAgeRebate('65to74') === ZA_SARS_2027_REBATES.primary + ZA_SARS_2027_REBATES.secondary &&
        getAgeRebate('75plus') > getAgeRebate('65to74'),
      'B8-ZA-REBATES',
      'ZA SARS 2027 age rebates strictly step up by age',
    );
    for (const ag of ageGroups) {
      assertTest(calculateSouthAfricaTax(0, '2026-2027', { ageGroup: ag }).incomeTax === 0, `B8-ZA-ZERO-${ag}`, `ZA R0 zero tax for ${ag}`);
    }
    assertTest(
      calculateAnnualMedicalCredit(0) === 0 &&
        calculateAnnualMedicalCredit(1) === 376 * 12 &&
        calculateAnnualMedicalCredit(2) === (376 + 376) * 12 &&
        calculateAnnualMedicalCredit(4) === (376 + 376 + 254 * 2) * 12,
      'B8-ZA-MED',
      'Section 6A annual medical credits exact for 0/1/2/4 beneficiaries',
    );
    // Oracle from SalaryCalculatorSeo FAQ #1: R500,000 gross -> CTC R507,125.44 (UIF R2,125.44 + SDL R5,000)
    const za500 = calculateSouthAfricaTax(500000, '2026-2027');
    assertTest(approxEq(za500.employerUif, 2125.44, 0.01) && approxEq(za500.employerSdl, 5000, 0.01), 'B8-ZA500-ER', 'ZA R500k employer UIF R2,125.44 + SDL R5,000');
    assertTest(approxEq(500000 + za500.employerSocial, 507125.44, 0.01), 'B8-ZA500-CTC', 'ZA R500k CTC = R507,125.44');
    const zaNoSdl = calculateSouthAfricaTax(500000, '2026-2027', { includeEmployerSdl: false });
    assertTest(zaNoSdl.employerSdl === 0 && zaNoSdl.employeeSocial === ZA_SARS_2027_CAPS.uifAnnualCeiling * 0.01, 'B8-ZA-NOSDL', 'SDL exemption toggle clears SDL cleanly');

    // --- South Korea ---
    assertTest(KR_META.rulesetId === 'KR-NTS-2026.2', 'B8-KR-META', 'KR ruleset is KR-NTS-2026.2');
    assertTest(KR_STATUTORY_CONSTANTS_2026.npsEmployeeRate === 0.0475 && KR_STATUTORY_CONSTANTS_2026.npsAnnualCap === 79080000, 'B8-KR-CONST', 'KR 2026 9.5% NPS & ₩79.08M cap');
    const kr60m = calculateSouthKoreaTax(60_000_000, '2026');
    const kr120m = calculateSouthKoreaTax(120_000_000, '2026');
    assertTest(!kr60m.npsCapped && kr120m.npsCapped, 'B8-KR-NPSCAP', 'KR NPS uncapped at ₩60M and capped at ₩120M');
    assertTest(approxEq(kr120m.npsEmployee, 79_080_000 * 0.0475, 1), 'B8-KR-NPSAMT', 'KR NPS employee max = ₩79,080,000 * 4.75%');
    assertTest(approxEq(kr60m.localIncomeTax, kr60m.nationalIncomeTax * 0.1, 1), 'B8-KR-LOCAL10', 'KR local income tax = 10% of national tax');
    let prevKrNet = -1;
    for (const g of [20_000_000, 40_000_000, 60_000_000, 80_000_000, 120_000_000, 200_000_000, 350_000_000]) {
      const r = calculateSouthKoreaTax(g, '2026');
      const net = g - r.incomeTax - r.employeeSocial;
      assertTest(net >= prevKrNet && r.employerSocial > r.employeeSocial * 0.9, `B8-KR-SWEEP-${g}`, `KR net monotonic @ ₩${g}`);
      prevKrNet = net;
    }

    // --- United Arab Emirates ---
    assertTest(AE_META.rulesetId === 'AE-MOHRE-2026.1', 'B8-AE-META', 'AE ruleset is AE-MOHRE-2026.1');
    const aeExpat = calculateUaeTax(360000, 'expatriate', '2026', 'law_1999', 60);
    assertTest(aeExpat.incomeTax === 0 && aeExpat.employeeSocial === 0 && approxEq(aeExpat.employerSocial, 360000 * 0.6 * (21 / 365), 0.02), 'B8-AE-EXPAT', 'UAE expat has 0 tax/emp social and 21/365 basic gratuity');
    const aeNat1999 = calculateUaeTax(800000, 'national', '2026', 'law_1999', 60);
    assertTest(aeNat1999.isCapped && approxEq(aeNat1999.employeeSocial, 600000 * 0.05, 0.01) && approxEq(aeNat1999.employerSocial, 600000 * 0.125, 0.01), 'B8-AE-1999', 'UAE Law 1999 caps at AED 600k (5% emp / 12.5% er)');
    const aeNat2023Low = calculateUaeTax(180000, 'national', '2026', 'law_2023', 60);
    const aeNat2023High = calculateUaeTax(900000, 'national', '2026', 'law_2023', 60);
    assertTest(aeNat2023Low.govtSubsidyApplied && aeNat2023Low.employerSocialRate === 12.5, 'B8-AE-2023-LOW', 'UAE Law 2023 < 240k applies 2.5% govt subsidy -> 12.5% employer');
    assertTest(aeNat2023High.isCapped && !aeNat2023High.govtSubsidyApplied && approxEq(aeNat2023High.employeeSocial, 840000 * 0.11, 0.01) && approxEq(aeNat2023High.employerSocial, 840000 * 0.15, 0.01), 'B8-AE-2023-HIGH', 'UAE Law 2023 > 840k caps 11% emp / 15% er');
  }

  // ========================================================================
  // BLOCK 8B: FRANCE (FR-DGFIP-2026.2), INDIA (IN-CBDT-2026.3), SINGAPORE (SG-IRAS-2026.2),
  //           PAKISTAN (PK-FBR-2026.3) & JAPAN (JP-NTA-2026.2)
  // ========================================================================
  {
    // --- France ---
    assertTest(FR_META.rulesetId === 'FR-DGFIP-2026.2' && FR_2026_CONSTANTS.passAnnual === 48060, 'B8B-FR-META', 'FR ruleset FR-DGFIP-2026.2 with 2026 PASS €48,060');
    const frNonCadre = calculateFranceTax(60000, '2026', { employeeStatus: 'non_cadre', householdStatus: 'single' });
    const frCadre = calculateFranceTax(60000, '2026', { employeeStatus: 'cadre', householdStatus: 'single' });
    const frPer = calculateFranceTax(60000, '2026', { employeeStatus: 'cadre', householdStatus: 'single', perDeductionAnnual: 5000 });
    assertTest(frCadre.socialContributions > frNonCadre.socialContributions && frCadre.socialBreakdown.apec > 0 && frNonCadre.socialBreakdown.apec === 0, 'B8B-FR-CADRE', 'France Cadre includes APEC & higher employer prévoyance');
    assertTest(frPer.socialContributions === frCadre.socialContributions && frPer.incomeTax < frCadre.incomeTax && frPer.perTaxSaved > 0, 'B8B-FR-PER', 'PER reduces France IR only without lowering URSSAF/Agirc-Arrco');
    const frHigh = calculateFranceTax(400000, '2026', { employeeStatus: 'cadre', householdStatus: 'single' });
    assertTest(frHigh.cehr > 0, 'B8B-FR-CEHR', 'CEHR applies above €250k single');
    for (const h of FR_HOUSEHOLD_OPTIONS) {
      const r = calculateFranceTax(80000, '2026', { employeeStatus: 'cadre', householdStatus: h.id });
      assertTest(r.parts === h.parts && r.incomeTax >= 0 && r.netBeforeTax > 0, `B8B-FR-HH-${h.id}`, `France QF household ${h.id} computes validly`);
    }

    // --- India ---
    assertTest(IN_META.rulesetId === 'IN-CBDT-2026.3', 'B8B-IN-META', 'IN ruleset IN-CBDT-2026.3');
    const in1275New = calculateIndiaTax(1275000, 'new');
    assertTest(in1275New.standardDeduction === 75000 && in1275New.taxableIncome === 1200000 && in1275New.totalTax === 0, 'B8B-IN-ZERO-1275', 'India New Regime ₹12.75L gross has zero tax after ₹75k std ded + Sec 87A');
    const in1290New = calculateIndiaTax(1290000, 'new');
    assertTest(in1290New.marginalRelief87A > 0 && approxEq(in1290New.incomeTax, 15000, 0.01), 'B8B-IN-MARGINAL-RELIEF', 'India 87A marginal relief caps excess tax to excess income above ₹12L');
    const in1275Old = calculateIndiaTax(1275000, 'old');
    assertTest(in1275Old.standardDeduction === 50000 && in1275Old.totalTax > 0, 'B8B-IN-OLD-STD', 'Old Regime ₹50k std deduction + higher tax at ₹12.75L');
    const in6CrNew = calculateIndiaTax(60000000, 'new');
    const in6CrOld = calculateIndiaTax(60000000, 'old');
    assertTest(in6CrNew.surchargeRate === 0.25 && in6CrOld.surchargeRate === 0.37, 'B8B-IN-SURCHARGE-CAP', 'New Regime caps top surcharge at 25% vs Old Regime 37%');

    // --- Singapore ---
    assertTest(SG_META.rulesetId === 'SG-IRAS-2026.2' && SG_2026_CONSTANTS.CPF_ANNUAL_OW_CEILING === 96000, 'B8B-SG-META', 'SG ruleset SG-IRAS-2026.2 & S$96,000 CPF ceiling');
    const sgCit = calculateSingaporeTax(120000, 'citizen', '2026', { includeEarnedIncomeRelief: true, srsAndTopUpRelief: 10000 });
    assertTest(approxEq(sgCit.employeeCpf, 19200, 0.01) && approxEq(sgCit.employerCpf, 16320, 0.01), 'B8B-SG-CPF-CAP', 'Singapore citizen CPF caps at S$19,200 emp / S$16,320 er');
    assertTest(sgCit.earnedIncomeRelief === 1000 && sgCit.srsAndTopUpReliefApplied === 10000, 'B8B-SG-RELIEFS', 'SG EIR + SRS tax relief applied without altering CPF');
    const sgEp = calculateSingaporeTax(120000, 'ep-resident', '2026');
    const sgNr = calculateSingaporeTax(120000, 'non-resident', '2026');
    assertTest(sgEp.employeeCpf === 0 && sgEp.employerCpf === 0, 'B8B-SG-EP-NOCPF', 'EP Resident pays 0 CPF');
    assertTest(sgNr.nonResidentFlatApplied && approxEq(sgNr.incomeTax, 120000 * 0.15, 0.01), 'B8B-SG-NR-FLAT15', 'Non-resident (<183d) uses 15% flat floor');

    // --- Pakistan ---
    assertTest(PK_META.rulesetId === 'PK-FBR-2026.3', 'B8B-PK-META', 'PK ruleset PK-FBR-2026.3');
    const pk600 = calculatePakistanTax(600000, '2026-2027', 'ict');
    assertTest(pk600.incomeTax === 0 && pk600.surcharge === 0 && pk600.employeeEobi === 407 * 12 && pk600.employerEobi === 2035 * 12, 'B8B-PK-EXEMPT-EOBI', 'PK ₨600k has 0 income tax & ICT EOBI ₨407/₨2,035 mo');
    const pkRegions: EobiRegionKey[] = ['ict', 'sindh', 'punjab_kp', 'balochistan'];
    for (const rk of pkRegions) {
      const rp = calculatePakistanTax(2400000, '2026-2027', rk);
      assertTest(rp.employeeEobi === PK_EOBI_REGIONS[rk].employeeMonthly * 12 && rp.surcharge === 0, `B8B-PK-REG-${rk}`, `PK EOBI ${rk} accurate & 0 Sec 4AB surcharge`);
    }

    // --- Japan ---
    assertTest(JP_META.rulesetId === 'JP-NTA-2026.2', 'B8B-JP-META', 'JP ruleset JP-NTA-2026.2');
    const jpBase = calculateJapanTax(10_000_000, { isAge40To64: false, isFirstYearInJapan: false, idecoAnnual: 0 });
    const jpAge40 = calculateJapanTax(10_000_000, { isAge40To64: true, isFirstYearInJapan: false, idecoAnnual: 0 });
    const jpFirst = calculateJapanTax(10_000_000, { isAge40To64: false, isFirstYearInJapan: true, idecoAnnual: 276_000 });
    assertTest(jpAge40.employeeKaigo > 0 && jpBase.employeeKaigo === 0, 'B8B-JP-KAIGO', 'Japan age 40-64 adds Kaigo Hoken');
    assertTest(jpFirst.residentTax === 0 && jpFirst.socialInsurance === jpBase.socialInsurance && jpFirst.nationalIncomeTax < jpBase.nationalIncomeTax, 'B8B-JP-IDECO-Y1', 'Japan first-year exempts resident tax; iDeCo lowers income tax without lowering Shakai Hoken');
    assertTest(jpBase.reconstructionSurtax > 0 && approxEq(jpBase.nationalIncomeTax, jpBase.baseNationalTax + jpBase.reconstructionSurtax, 5), 'B8B-JP-SURTAX', '2.1% Reconstruction Surtax included');
  }

  // ========================================================================
  // BLOCK 9: GLOBAL HUB ENGINE, 50-ITER REVERSE SOLVER & CWE-1236 CSV
  // ========================================================================
  {
    // Formatters & numeric parsers
    assertTest(parseNumericInput('CHF 120,500.75') === 120500.75 && parseNumericInput(-40) === 0, 'B9-PARSE', 'parseNumericInput handles currency/negatives');
    assertTest(formatPercent(22.356, 2) === '22.36%', 'B9-FMT-PCT', 'formatPercent rounds cleanly');
    assertTest(formatCurrency(1000, 'USD', '$', 2).includes('1,000.00'), 'B9-FMT-CUR', 'formatCurrency formats decimals');

    // Sweep all 212 global jurisdictions and all 22 statutory countries x 7 PayFrequency options
    const allFreqs: PayFrequency[] = ['annual', 'monthly', 'semimonthly', 'biweekly', 'weekly', 'daily', 'hourly'];
    const allHubCodes = Object.keys(GLOBAL_COUNTRIES);
    assertTest(allHubCodes.length === 212, 'B9-HUB-COUNT', `GLOBAL_COUNTRIES covers 212 global jurisdictions (got ${allHubCodes.length})`);
    for (const code of allHubCodes) {
      const cDef = GLOBAL_COUNTRIES[code];
      const rAll = calculateSalaryTakeHome(code, cDef.defaultTaxYear, 'annual', { ...EMPTY_EARNINGS, baseSalary: 50000 }, ZERO_DEDUCTIONS, { region: cDef.defaultRegion });
      assertTest(Number.isFinite(rAll.annualNetTakeHome) && rAll.annualNetTakeHome >= 0 && rAll.annualNetTakeHome <= rAll.annualGrossCompensation, `B9-ALL-${code}`, `Global jurisdiction ${code} calculates cleanly`);
    }
    const statutoryCodes = SALARY_COUNTRIES.map((c) => c.code);
    for (const code of statutoryCodes) {
      const cDef = GLOBAL_COUNTRIES[code];
      const annualSample = ['PK', 'IN', 'JP', 'KR'].includes(code) ? 5000000 : ['MX', 'ZA'].includes(code) ? 500000 : 80000;
      const annRes = calculateSalaryTakeHome(code, cDef.defaultTaxYear, 'annual', { ...EMPTY_EARNINGS, baseSalary: annualSample }, ZERO_DEDUCTIONS, { region: cDef.defaultRegion });
      assertTest(annRes.annualNetTakeHome > 0 && annRes.annualNetTakeHome <= annRes.annualGrossCompensation, `B9-HUB-ANN-${code}`, `Hub ${code} produces bounded positive net pay`);
      for (const freq of allFreqs) {
        const periods = FREQUENCY_FACTORS[freq].periodsPerYear;
        const periodSalary = annualSample / periods;
        const pRes = calculateSalaryTakeHome(code, cDef.defaultTaxYear, freq, { ...EMPTY_EARNINGS, baseSalary: periodSalary }, ZERO_DEDUCTIONS, { region: cDef.defaultRegion });
        assertTest(approxEq(pRes.annualGrossCompensation, annualSample, 1), `B9-HUB-FREQ-${code}-${freq}`, `Hub ${code} annualizes ${freq} accurately`);
      }
    }

    // Reverse solver across 12 major statutory countries
    const revCountries: Array<[string, number]> = [
      ['US', 80000], ['GB', 50000], ['DE', 55000], ['CA', 75000], ['AU', 85000], ['CH', 90000],
      ['NZ', 75000], ['ZA', 360000], ['KR', 50000000], ['AE', 240000], ['IN', 1500000], ['PK', 2400000],
    ];
    for (const [code, targetAnnual] of revCountries) {
      const cDef = GLOBAL_COUNTRIES[code];
      const rev = solveRequiredGrossSalary(targetAnnual, 'annual', code, cDef.defaultTaxYear, ZERO_DEDUCTIONS, { region: cDef.defaultRegion });
      assertTest(rev.converged && rev.discrepancy <= 5.0, `B9-HUB-REV-${code}`, `Hub reverse solver converges for ${code} (discrepancy=${rev.discrepancy.toFixed(2)})`);
    }

    // CWE-1236 Formula Injection Defense & RFC-4180 CSV Export
    const payloads = ['=CMD|"/C calc"!A0', '+SUM(A1:A2)', '-1+1', '@SUM(1,2)', '\tcmd', '\rattack'];
    for (const pl of payloads) {
      const safe = sanitizeCsvField(pl);
      assertTest(!/^[=+\-@\t\r]/.test(safe.replace(/^"/, '')), `B9-CSV-SAFE-${pl[0].charCodeAt(0)}`, 'sanitizeCsvField neutralizes leading formula character');
    }
    const sampleRes = calculateSalaryTakeHome('US', '2026', 'annual', { ...EMPTY_EARNINGS, baseSalary: 100000 }, ZERO_DEDUCTIONS, { region: 'TX' });
    const csv = generateSalaryCsvExport(sampleRes);
    assertTest(csv.includes('Parameter,Annual Amount') && csv.includes('US-FED-2026.3') && csv.includes('\r\n'), 'B9-CSV-EXPORT', 'generateSalaryCsvExport emits CRLF RFC-4180 CSV with rulesetId');
  }

  // ========================================================================
  // BLOCK 10: CONFIG/ROUTE PARITY, SEO METADATA & FULL REACT SSR
  // ========================================================================
  {
    assertTest(SALARY_COUNTRIES.length === 22 && new Set(SALARY_COUNTRY_SLUGS).size === 22, 'B10-SLUGS-22', '22 unique salary country slugs in config/salaryCountries.ts');
    const staticParams = generateStaticParams();
    assertTest(staticParams.length === 22, 'B10-STATIC-PARAMS', 'generateStaticParams emits 22 static country pages');

    const expectedUpgradedRulesets: Record<string, string> = {
      PK: 'PK-FBR-2026.3',
      US: 'US-FED-2026.3',
      GB: 'UK-HMRC-2026.2',
      DE: 'DE-BMF-2026.2',
      IN: 'IN-CBDT-2026.3',
      CA: 'CA-CRA-2026.3',
      AU: 'AU-ATO-2026.2',
      SG: 'SG-IRAS-2026.2',
      AE: 'AE-MOHRE-2026.1',
      FR: 'FR-DGFIP-2026.2',
      JP: 'JP-NTA-2026.2',
      CH: 'CH-ESTV-2026.2',
      NZ: 'NZ-IRD-2026.2',
      ZA: 'ZA-SARS-2027.1',
      KR: 'KR-NTS-2026.2',
    };
    for (const item of SALARY_COUNTRIES) {
      const hubDef = GLOBAL_COUNTRIES[item.code];
      const pageMeta = COUNTRY_METADATA[item.code];
      const seoMeta = COUNTRY_SEO_META[item.slug];
      assertTest(Boolean(hubDef) && Boolean(pageMeta) && Boolean(seoMeta), `B10-PARITY-${item.slug}`, `All registries have ${item.slug}`);
      assertTest(getCountrySlug(hubDef) === item.slug, `B10-SLUG-MATCH-${item.code}`, `getCountrySlug matches ${item.slug}`);
      assertTest(!seoMeta.title.includes('KivaroTools'), `B10-NO-BRAND-DUP-${item.slug}`, `${item.slug} SEO title omits duplicate KivaroTools suffix`);
      assertTest(buildCountryProgrammaticKeywords(item.name, item.currency, pageMeta.defaultTaxYear, pageMeta.sourceAuthority, pageMeta.rulesetId).length >= 20, `B10-KW-${item.slug}`, `Programmatic keywords generated for ${item.slug}`);
      if (expectedUpgradedRulesets[item.code]) {
        assertTest(pageMeta.rulesetId === expectedUpgradedRulesets[item.code], `B10-RULESET-${item.code}`, `Route metadata uses upgraded ruleset ${expectedUpgradedRulesets[item.code]}`);
      }
    }

    // Verify zero SEO leaks and full SSR render across Hub + 10 upgraded Calculators + 11 SEO components
    const ssrTools: Array<[string, React.ComponentType]> = [
      ['SalaryCalculatorHub', SalaryCalculator],
      ['Pakistan', PakistanSalaryCalculator],
      ['UnitedStates', UnitedStatesSalaryCalculator],
      ['UnitedKingdom', UnitedKingdomSalaryCalculator],
      ['Canada', CanadaSalaryCalculator],
      ['Germany', GermanySalaryCalculator],
      ['India', IndiaSalaryCalculator],
      ['Australia', AustraliaSalaryCalculator],
      ['Singapore', SingaporeSalaryCalculator],
      ['France', FranceSalaryCalculator],
      ['Japan', JapanSalaryCalculator],
      ['Switzerland', SwitzerlandSalaryCalculator],
      ['NewZealand', NewZealandSalaryCalculator],
      ['SouthAfrica', SouthAfricaSalaryCalculator],
      ['SouthKorea', SouthKoreaSalaryCalculator],
      ['UnitedArabEmirates', UnitedArabEmiratesSalaryCalculator],
    ];
    for (const [name, Comp] of ssrTools) {
      const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp));
      assertTest(html.length > 1000 && !html.includes('NaN') && !html.includes('undefined'), `B10-SSR-TOOL-${name}`, `${name} SSR renders cleanly without NaN/undefined`);
    }
    assertTest(!ReactDOMServer.renderToStaticMarkup(React.createElement(SwitzerlandSalaryCalculator)).includes('FAQPage'), 'B10-CH-NOT-SEO', 'SwitzerlandSalaryCalculator renders calculator UI, NOT SEO duplicate');

    const seoSuites: Array<[string, React.ComponentType, number]> = [
      ['HubSeo', SalaryCalculatorSeo, SALARY_CALCULATOR_FAQS.length],
      ['PKSéo', PakistanSalaryCalculatorSeo, PAKISTAN_SALARY_FAQS.length],
      ['USSéo', UnitedStatesSalaryCalculatorSeo, US_SALARY_FAQS.length],
      ['UKSéo', UnitedKingdomSalaryCalculatorSeo, UK_SALARY_FAQS.length],
      ['CASéo', CanadaSalaryCalculatorSeo, CANADA_SALARY_FAQS.length],
      ['DESéo', GermanySalaryCalculatorSeo, GERMANY_SALARY_FAQS.length],
      ['INSéo', IndiaSalaryCalculatorSeo, INDIA_SALARY_FAQS.length],
      ['AUSéo', AustraliaSalaryCalculatorSeo, AUSTRALIA_SALARY_FAQS.length],
      ['SGSéo', SingaporeSalaryCalculatorSeo, SINGAPORE_SALARY_FAQS.length],
      ['FRSéo', FranceSalaryCalculatorSeo, FRANCE_SALARY_FAQS.length],
      ['JPSéo', JapanSalaryCalculatorSeo, JAPAN_SALARY_FAQS.length],
      ['CHSéo', SwitzerlandSalaryCalculatorSeo, SWITZERLAND_SALARY_FAQS.length],
      ['NZSéo', NewZealandSalaryCalculatorSeo, NEW_ZEALAND_SALARY_FAQS.length],
      ['ZASéo', SouthAfricaSalaryCalculatorSeo, SOUTH_AFRICA_SALARY_FAQS.length],
      ['KRSéo', SouthKoreaSalaryCalculatorSeo, SOUTH_KOREA_SALARY_FAQS.length],
      ['AESéo', UnitedArabEmiratesSalaryCalculatorSeo, UAE_SALARY_FAQS.length],
    ];
    for (const [name, Comp, faqCount] of seoSuites) {
      const html = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp));
      assertTest(faqCount >= 8, `B10-FAQ-MIN-${name}`, `${name} exports >= 8 FAQs (${faqCount})`);
      assertTest(html.includes('"@type":"FAQPage"') && !html.includes('"@type":"SoftwareApplication"'), `B10-SCHEMA-${name}`, `${name} emits FAQPage JSON-LD and omits SoftwareApplication`);
      assertTest(html.includes('/finance/salary-calculator'), `B10-LINKS-${name}`, `${name} includes internal hub/calculator links`);
    }

    // Confirm zero default exports duplicated across all 22 tool components
    const toolDir = path.resolve(process.cwd(), 'components/tools/salary');
    const files = fs.readdirSync(toolDir).filter((f) => f.endsWith('SalaryCalculator.tsx'));
    assertTest(files.length === 22, 'B10-DIR-COUNT', 'components/tools/salary holds 22 country calculators');
    for (const f of files) {
      const content = fs.readFileSync(path.join(toolDir, f), 'utf8');
      assertTest(content.startsWith("'use client';"), `B10-CLIENT-${f}`, `${f} begins with 'use client'`);
    }
  }

  console.log('\n======================================================================');
  console.log(`🏁 Global & Country Salary Suite Finished: ${passedTests} / ${totalTests} Passed`);
  if (failedTests > 0) {
    console.error(`❌ FAILED TESTS: ${failedTests}`);
    failures.slice(0, 30).forEach((f) => console.error(f));
    process.exit(1);
  } else {
    console.log(`🎉 100% OF ALL ${totalTests} TESTS PASSED WITH ZERO ERRORS!`);
  }
}

run().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
