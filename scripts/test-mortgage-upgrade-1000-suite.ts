/**
 * KivaroTools — 1,000+ Upgrade Verification Test Suite for Mortgage & Home Loan Calculator
 * File: scripts/test-mortgage-upgrade-1000-suite.ts
 *
 * Covers the upgraded Mortgage Calculator release across 10 comprehensive blocks (~1,290+ assertions):
 *  1. Block 1: Upgraded 80% vs. 78% LTV PMI Removal Comparison Matrix (432 tests)
 *  2. Block 2: Upgraded Proof Card & FAQ Worked Examples Mathematical Oracle
 *  3. Block 3: All 154 ISO-4217 WORLD_CURRENCIES (Incl. NGN ₦) & Minor-Unit Parity (319+ tests)
 *  4. Block 4: Regional Scenarios (NGN, AED, SGD, ZAR, PHP, SAR, GBP, AUD) & Presets
 *  5. Block 5: Accelerated Biweekly (/ 26 Escrow & 13th-Payment Equivalence) Invariants
 *  6. Block 6: Cash to Close, Synced Closing Costs, Discount Points & Day-1 Curtailment
 *  7. Block 7: RFC-4180 CSV Amortization Export & CWE-1236 Formula-Injection Defense
 *  8. Block 8: Adversarial Input Fuzzing (120 cases) & Engine Throughput Benchmark
 *  9. Block 9: Upgraded config/toolsData.ts Registry Metadata, Keywords & FeatureList
 * 10. Block 10: MortgageCalculatorSeo JSON-LD (FAQPage/HowTo), React SSR & Upgraded UI Checks
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  buildMortgageModel,
  calculatePeriodicPayment,
  annualizeSchedule,
  roundMinor,
  parseCleanNumber,
  toNumber,
  clamp,
  escapeCsvValue,
  generateMortgageCsv,
  WORLD_CURRENCIES,
  MORTGAGE_PRESETS,
  type CalculationInputs,
  type MortgageModelResult,
  type Currency,
} from '../lib/mortgageEngine';
import { tools } from '../config/toolsData';
import MortgageCalculator from '../components/tools/MortgageCalculator';
import MortgageCalculatorSeo, { MORTGAGE_CALCULATOR_FAQS } from '../components/seo/MortgageCalculatorSeo';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assertTest(condition: boolean, id: string, description: string, detail?: string): void {
  totalTests += 1;
  if (condition) {
    passedTests += 1;
  } else {
    failedTests += 1;
    console.error(`❌ FAIL [${id}]: ${description}${detail ? ` — ${detail}` : ''}`);
  }
}

function approxEq(a: number, b: number, tol = 0.02): boolean {
  return Math.abs(a - b) <= tol;
}

const getCurrency = (code: string): Currency => {
  const c = WORLD_CURRENCIES.find((item) => item.code === code);
  if (!c) throw new Error(`Missing currency: ${code}`);
  return c;
};

const USD = getCurrency('USD');

const makeInputs = (overrides: Partial<CalculationInputs> = {}): CalculationInputs => ({
  price: 450_000,
  down: 45_000,
  rate: 6.5,
  years: 30,
  tax: 0,
  insurance: 0,
  hoa: 0,
  pmiRate: 0.5,
  pmiLtv: 80,
  closingPct: 3,
  closingAmount: undefined,
  points: 0,
  lenderFees: 0,
  frequency: 'monthly',
  extra: 0,
  prepay: 0,
  prepayTiming: 'origination',
  prepayPeriod: 1,
  currency: USD,
  ...overrides,
});

// Mirrors pmiLtvComparison drop logic inside components/tools/MortgageCalculator.tsx
function getPmiDropMilestone(m: MortgageModelResult, frequency: 'monthly' | 'biweekly') {
  const perYear = frequency === 'biweekly' ? 26 : 12;
  let last = 0;
  for (let i = m.rows.length - 1; i >= 0; i -= 1) {
    if (m.rows[i].pmi > 0) {
      last = m.rows[i].period;
      break;
    }
  }
  if (last <= 0) return null;
  const dropPeriod = last + 1;
  return {
    lastPmiPeriod: last,
    dropPeriod,
    year: Math.ceil(dropPeriod / perYear),
    totalPmi: m.pmiTotal,
  };
}

console.log('🚀 Starting KivaroTools Mortgage Upgrade 1,000+ Verification Test Suite...\n');

// ============================================================================
// BLOCK 1: 80% vs. 78% LTV PMI Removal Comparison Matrix (432 tests)
// ============================================================================
{
  const prices = [200_000, 350_000, 450_000, 750_000];
  const downPcts = [5, 10, 15];
  const rates = [5.25, 6.5, 7.5];
  const pmiRates = [0.5, 0.85];
  const frequencies: Array<'monthly' | 'biweekly'> = ['monthly', 'biweekly'];
  let idx = 0;

  for (const price of prices) {
    for (const dp of downPcts) {
      for (const rate of rates) {
        for (const pmiRate of pmiRates) {
          for (const frequency of frequencies) {
            idx += 1;
            const down = roundMinor((price * dp) / 100, 2);
            const m80 = buildMortgageModel(makeInputs({ price, down, rate, pmiRate, pmiLtv: 80, frequency }));
            const m78 = buildMortgageModel(makeInputs({ price, down, rate, pmiRate, pmiLtv: 78, frequency }));
            const d80 = getPmiDropMilestone(m80, frequency);
            const d78 = getPmiDropMilestone(m78, frequency);

            assertTest(
              d80 !== null && d78 !== null && d80.totalPmi > 0 && d78.totalPmi > 0,
              `B1-DROP-${idx}`,
              `Both 80% and 78% PMI drop milestones computed for ${dp}% down (${frequency})`,
              `d80=${JSON.stringify(d80)} d78=${JSON.stringify(d78)}`,
            );

            if (d80 && d78) {
              const savingsAt80 = Math.max(0, roundMinor(d78.totalPmi - d80.totalPmi, 2));
              assertTest(
                d78.dropPeriod >= d80.dropPeriod && d78.totalPmi >= d80.totalPmi && savingsAt80 >= 0,
                `B1-ORDER-${idx}`,
                '78% automatic termination never occurs before 80% requested cancellation',
                `drop80=${d80.dropPeriod} (${d80.totalPmi}), drop78=${d78.dropPeriod} (${d78.totalPmi})`,
              );

              const clean80 = m80.rows.slice(d80.lastPmiPeriod).every((r) => r.pmi === 0);
              const clean78 = m78.rows.slice(d78.lastPmiPeriod).every((r) => r.pmi === 0);
              assertTest(
                clean80 && clean78,
                `B1-NOLEAK-${idx}`,
                'Zero PMI leakage after PMI removal drop period at both 80% and 78% LTV',
              );
            }
          }
        }
      }
    }
  }
}

// ============================================================================
// BLOCK 2: Upgraded Proof Card & FAQ Worked Examples Mathematical Oracle
// ============================================================================
{
  // Worked Example 1: $450,000 / 10% down ($405,000 loan) / 6.5% / 30y / 0.5% PMI
  const base80 = buildMortgageModel(makeInputs({ price: 450_000, down: 45_000, rate: 6.5, years: 30, pmiRate: 0.5, pmiLtv: 80 }));
  const base78 = buildMortgageModel(makeInputs({ price: 450_000, down: 45_000, rate: 6.5, years: 30, pmiRate: 0.5, pmiLtv: 78 }));
  const extra250At80 = buildMortgageModel(
    makeInputs({ price: 450_000, down: 45_000, rate: 6.5, years: 30, pmiRate: 0.5, pmiLtv: 80, extra: 250 }),
  );

  const dropBase80 = getPmiDropMilestone(base80, 'monthly');
  const dropBase78 = getPmiDropMilestone(base78, 'monthly');
  const dropExtra80 = getPmiDropMilestone(extra250At80, 'monthly');

  assertTest(dropBase80?.dropPeriod === 96 && dropBase80.year === 8, 'B2-EX1-80-PERIOD', 'FAQ $450k 80% LTV drops at Month 96 (Year 8)', JSON.stringify(dropBase80));
  assertTest(base80.pmiTotal === 15220.01, 'B2-EX1-80-PMI', 'FAQ $450k 80% total PMI === $15,220.01', `got=${base80.pmiTotal}`);
  assertTest(dropBase78?.dropPeriod === 110 && dropBase78.year === 10, 'B2-EX1-78-PERIOD', 'FAQ $450k 78% LTV drops at Month 110 (Year 10)', JSON.stringify(dropBase78));
  assertTest(base78.pmiTotal === 17294.37, 'B2-EX1-78-PMI', 'FAQ $450k 78% total PMI === $17,294.37', `got=${base78.pmiTotal}`);
  assertTest(roundMinor(base78.pmiTotal - base80.pmiTotal, 2) === 2074.36, 'B2-EX1-DIFF', '80% vs 78% PMI difference === $2,074.36');

  assertTest(dropExtra80?.dropPeriod === 63 && dropExtra80.year === 6, 'B2-EX1-EXT-PERIOD', 'Adding +$250/mo moves 80% PMI removal to Month 63 (Year 6)', JSON.stringify(dropExtra80));
  const pmiSavedExtra = roundMinor(base80.pmiTotal - extra250At80.pmiTotal, 2);
  const intSavedExtra = roundMinor(base80.interestTotal - extra250At80.interestTotal, 2);
  assertTest(pmiSavedExtra === 5300.01, 'B2-EX1-EXT-PMISAVE', '+$250/mo saves $5,300.01 in PMI', `got=${pmiSavedExtra}`);
  assertTest(intSavedExtra === 132254.04, 'B2-EX1-EXT-INTSAVE', '+$250/mo saves $132,254.04 in lifetime interest', `got=${intSavedExtra}`);

  // Worked Example 2: $300,000 / 5% down ($285,000 loan) / 6.75% / 30y / 0.75% PMI + $200/mo
  const ex2Base = buildMortgageModel(makeInputs({ price: 300_000, down: 15_000, rate: 6.75, years: 30, pmiRate: 0.75, pmiLtv: 80 }));
  const ex2Extra = buildMortgageModel(makeInputs({ price: 300_000, down: 15_000, rate: 6.75, years: 30, pmiRate: 0.75, pmiLtv: 80, extra: 200 }));
  const ex2MonthsSaved = Math.round((ex2Base.payoffYears - ex2Extra.payoffYears) * 12);
  assertTest(ex2Extra.payoffYears === 22.75 && ex2MonthsSaved === 87, 'B2-EX2-PAYOFF', '$300k +$200/mo pays off in 22.75 yrs (7y 3m early)', `payoffYears=${ex2Extra.payoffYears}`);
  assertTest(roundMinor(ex2Base.interestTotal - ex2Extra.interestTotal, 2) === 108187.79, 'B2-EX2-INTSAVE', '$300k +$200/mo saves $108,187.79 interest', `got=${roundMinor(ex2Base.interestTotal - ex2Extra.interestTotal, 2)}`);
  assertTest(roundMinor(ex2Base.pmiTotal - ex2Extra.pmiTotal, 2) === 7672.64, 'B2-EX2-PMISAVE', '$300k +$200/mo saves $7,672.64 PMI', `got=${roundMinor(ex2Base.pmiTotal - ex2Extra.pmiTotal, 2)}`);

  // Worked Example 3: $500,000 / 10% down ($450,000 loan) / 6.5% / 30y + $200/mo Accelerated Biweekly
  const ex3Monthly = buildMortgageModel(makeInputs({ price: 500_000, down: 50_000, rate: 6.5, years: 30, pmiRate: 0 }));
  const ex3Biweekly = buildMortgageModel(makeInputs({ price: 500_000, down: 50_000, rate: 6.5, years: 30, pmiRate: 0, frequency: 'biweekly', extra: 200 }));
  assertTest(ex3Biweekly.interestTotal === 373708.74, 'B2-EX3-INT', 'Biweekly +$200/mo interest === $373,708.74', `got=${ex3Biweekly.interestTotal}`);
  assertTest(ex3Biweekly.payoffYears === 20.92, 'B2-EX3-YRS', 'Biweekly +$200/mo payoff === 20.92 yrs', `got=${ex3Biweekly.payoffYears}`);
  assertTest(roundMinor(ex3Monthly.interestTotal - ex3Biweekly.interestTotal, 2) === 200238.59, 'B2-EX3-SAVE', 'Biweekly +$200/mo saves $200,238.59 vs standard monthly', `got=${roundMinor(ex3Monthly.interestTotal - ex3Biweekly.interestTotal, 2)}`);

  // 20% down exemption & 19.9% down trigger
  const at20 = buildMortgageModel(makeInputs({ price: 450_000, down: 90_000, pmiRate: 0.75, pmiLtv: 80 }));
  const under20 = buildMortgageModel(makeInputs({ price: 450_000, down: 89_550, pmiRate: 0.75, pmiLtv: 80 }));
  assertTest(at20.pmiTotal === 0 && at20.initialPmiMonthly === 0, 'B2-LTV80-EXEMPT', 'Exact 20% down ($0 PMI) even with positive pmiRate');
  assertTest(under20.pmiTotal > 0 && under20.initialPmiMonthly > 0, 'B2-LTV80-1-TRIG', '19.9% down triggers initial PMI');
}

// ============================================================================
// BLOCK 3: All 154 ISO-4217 WORLD_CURRENCIES (Incl. NGN) & Minor-Unit Parity
// ============================================================================
{
  assertTest(WORLD_CURRENCIES.length === 154, 'B3-CURR-COUNT', `WORLD_CURRENCIES contains 154 currencies (got ${WORLD_CURRENCIES.length})`);
  const uniqueCodes = new Set(WORLD_CURRENCIES.map((c) => c.code));
  assertTest(uniqueCodes.size === 154, 'B3-CURR-UNIQUE', 'All 154 currency codes are unique');

  const keyExpectations: Array<[string, number]> = [
    ['USD', 2],
    ['NGN', 2],
    ['AED', 2],
    ['SGD', 2],
    ['ZAR', 2],
    ['PHP', 2],
    ['SAR', 2],
    ['GBP', 2],
    ['AUD', 2],
    ['EUR', 2],
    ['JPY', 0],
    ['KRW', 0],
    ['BHD', 3],
    ['KWD', 3],
    ['OMR', 3],
  ];
  for (const [code, minor] of keyExpectations) {
    const found = WORLD_CURRENCIES.find((c) => c.code === code);
    assertTest(Boolean(found && found.minorUnit === minor), `B3-KEY-${code}`, `${code} present with minorUnit=${minor}`);
  }

  for (const cur of WORLD_CURRENCIES) {
    const scale = cur.minorUnit === 0 ? 100 : cur.minorUnit === 3 ? 0.4 : 1;
    const price = roundMinor(300_000 * scale, cur.minorUnit);
    const down = roundMinor(30_000 * scale, cur.minorUnit);
    const model = buildMortgageModel(
      makeInputs({
        price,
        down,
        rate: 6.0,
        years: 20,
        pmiRate: 0.5,
        pmiLtv: 80,
        closingPct: 2,
        currency: cur,
      }),
    );

    const decimals = (val: number) => {
      const s = val.toString();
      const dot = s.indexOf('.');
      return dot === -1 ? 0 : s.length - dot - 1;
    };

    assertTest(
      Number.isFinite(model.scheduled) && model.scheduled > 0 && decimals(model.scheduled) <= cur.minorUnit,
      `B3-RUN-SCHED-${cur.code}`,
      `${cur.code} produces finite payment rounded to <= ${cur.minorUnit} decimals`,
    );
    assertTest(
      approxEq(model.principalTotal, model.loan, cur.minorUnit === 0 ? 5 : 0.05) && model.rows[model.rows.length - 1].balance === 0,
      `B3-RUN-BAL-${cur.code}`,
      `${cur.code} amortizes cleanly to 0 ending balance`,
    );
  }
}

// ============================================================================
// BLOCK 4: Regional Scenarios (NGN, AED, SGD, ZAR, PHP, SAR, GBP, AUD) & Presets
// ============================================================================
{
  // Nigeria worked example: ₦50,000,000 / 20% down (₦10M) -> ₦40M loan at 18% over 20 years
  const ngnModel = buildMortgageModel(
    makeInputs({
      price: 50_000_000,
      down: 10_000_000,
      rate: 18,
      years: 20,
      pmiRate: 0.5,
      currency: getCurrency('NGN'),
    }),
  );
  assertTest(ngnModel.loan === 40_000_000 && ngnModel.pmiTotal === 0, 'B4-NGN-LOAN', 'Nigeria ₦50M 20% down => ₦40M loan & 0 PMI');
  assertTest(ngnModel.payoffPeriods === 240 && ngnModel.scheduled > 600_000, 'B4-NGN-SCHED', `Nigeria 18% 20y scheduled payment valid (${ngnModel.scheduled})`);

  const regionalCases: Array<{ code: string; price: number; down: number; rate: number; years: number; extra: number; frequency: 'monthly' | 'biweekly' }> = [
    { code: 'AED', price: 2_000_000, down: 400_000, rate: 4.5, years: 25, extra: 0, frequency: 'monthly' },
    { code: 'SGD', price: 1_500_000, down: 375_000, rate: 3.1, years: 25, extra: 500, frequency: 'monthly' },
    { code: 'ZAR', price: 2_500_000, down: 250_000, rate: 11.25, years: 20, extra: 2000, frequency: 'monthly' },
    { code: 'PHP', price: 6_000_000, down: 1_200_000, rate: 7.25, years: 20, extra: 0, frequency: 'monthly' },
    { code: 'SAR', price: 1_800_000, down: 360_000, rate: 5.1, years: 25, extra: 0, frequency: 'monthly' },
    { code: 'GBP', price: 420_000, down: 63_000, rate: 4.85, years: 25, extra: 300, frequency: 'monthly' },
    { code: 'AUD', price: 850_000, down: 170_000, rate: 6.15, years: 30, extra: 250, frequency: 'biweekly' },
  ];

  for (const rc of regionalCases) {
    const m = buildMortgageModel(
      makeInputs({
        price: rc.price,
        down: rc.down,
        rate: rc.rate,
        years: rc.years,
        extra: rc.extra,
        frequency: rc.frequency,
        currency: getCurrency(rc.code),
      }),
    );
    assertTest(
      m.loan === rc.price - rc.down && m.payoffPeriods > 0 && m.rows[m.rows.length - 1].balance === 0,
      `B4-REG-${rc.code}`,
      `Regional ${rc.code} scenario amortizes cleanly (${m.payoffPeriods} periods)`,
    );
  }

  assertTest(MORTGAGE_PRESETS.length >= 4, 'B4-PRESET-LEN', `MORTGAGE_PRESETS defines ${MORTGAGE_PRESETS.length} scenarios`);
  for (const preset of MORTGAGE_PRESETS) {
    const v = preset.values;
    const price = toNumber(v.homePrice);
    const down = toNumber(v.downPayment);
    const model = buildMortgageModel(
      makeInputs({
        price,
        down,
        rate: toNumber(v.rate),
        years: toNumber(v.term),
        tax: toNumber(v.tax),
        insurance: toNumber(v.insurance),
        hoa: toNumber(v.hoa),
        pmiRate: toNumber(v.pmiRate),
        pmiLtv: toNumber(v.pmiLtv),
        closingPct: toNumber(v.closingPct),
        points: toNumber(v.points),
        lenderFees: toNumber(v.lenderFees),
        frequency: v.frequency,
        extra: toNumber(v.extra),
        prepay: toNumber(v.prepay),
        prepayTiming: v.prepayTiming,
        prepayPeriod: toNumber(v.prepayPeriod) || 1,
      }),
    );
    const expectsPmi = price > 0 && ((price - down) / price) * 100 > 80 && toNumber(v.pmiRate) > 0;
    assertTest(
      model.scheduled > 0 && (expectsPmi ? model.pmiTotal > 0 : model.pmiTotal === 0),
      `B4-PRESET-${preset.id}`,
      `Preset ${preset.id} models validly (pmi=${model.pmiTotal})`,
    );
  }
}

// ============================================================================
// BLOCK 5: Accelerated Biweekly (/ 26 Escrow & 13th-Payment Equivalence) (120 tests)
// ============================================================================
{
  const taxes = [0, 3600, 6500];
  const insList = [0, 1200, 2400];
  const hoas = [0, 250];
  const rates = [4.0, 6.5];
  let bIdx = 0;

  for (const taxVal of taxes) {
    for (const insVal of insList) {
      for (const hoaVal of hoas) {
        for (const r of rates) {
          bIdx += 1;
          const m = buildMortgageModel(makeInputs({ tax: taxVal, insurance: insVal, hoa: hoaVal, rate: r, pmiRate: 0, frequency: 'monthly' }));
          const bw = buildMortgageModel(makeInputs({ tax: taxVal, insurance: insVal, hoa: hoaVal, rate: r, pmiRate: 0, frequency: 'biweekly' }));

          assertTest(
            bw.scheduled === roundMinor(m.scheduled / 2, 2),
            `B5-HALF-${bIdx}`,
            'Biweekly base P&I equals half of monthly P&I',
          );
          assertTest(
            m.tax === roundMinor(taxVal / 12, 2) && m.insurance === roundMinor(insVal / 12, 2) && m.hoa === hoaVal,
            `B5-ESCROW-MO-${bIdx}`,
            'Monthly tax/ins divided by 12 and HOA preserved in monthly equivalent',
          );

          // Annual escrow divided across 26 periods vs annualized UI check: (monthlyEscrow * 12) / 26 == annual / 26
          const biweeklyEscrow = roundMinor(((bw.tax + bw.insurance + bw.hoa) * 12) / 26, 2);
          const expectedAnnualDiv26 = roundMinor((taxVal + insVal + hoaVal * 12) / 26, 2);
          assertTest(
            approxEq(biweeklyEscrow, expectedAnnualDiv26, 0.05),
            `B5-ESCROW-26-${bIdx}`,
            'Biweekly per-period escrow equals annual tax + insurance + annual HOA divided by 26 (not halved)',
          );
          assertTest(
            bw.payoffPeriods < m.payoffPeriods * (26 / 12) && bw.interestTotal < m.interestTotal,
            `B5-ACCEL-${bIdx}`,
            'Accelerated biweekly 26 half-payments shorten loan and lower interest',
          );
        }
      }
    }
  }
}

// ============================================================================
// BLOCK 6: Cash to Close, Synced Closing Costs, Discount Points & Day-1 Curtailment
// ============================================================================
{
  const feesCases = [0, 1200, 3500];
  const ptsCases = [0, 1.5, 2.5];
  const prepayCases = [0, 15_000];
  let cIdx = 0;

  for (const lenderFees of feesCases) {
    for (const pts of ptsCases) {
      for (const prepay of prepayCases) {
        cIdx += 1;
        const pctModel = buildMortgageModel(
          makeInputs({
            price: 400_000,
            down: 80_000,
            closingPct: 3,
            points: pts,
            lenderFees,
            prepay,
            prepayTiming: 'origination',
          }),
        );
        const amtModel = buildMortgageModel(
          makeInputs({
            price: 400_000,
            down: 80_000,
            closingPct: 99,
            closingAmount: 14_500,
            points: pts,
            lenderFees,
            prepay,
            prepayTiming: 'origination',
          }),
        );
        const periodPrepayModel = buildMortgageModel(
          makeInputs({
            price: 400_000,
            down: 80_000,
            closingPct: 3,
            points: pts,
            lenderFees,
            prepay,
            prepayTiming: 'period',
            prepayPeriod: 12,
          }),
        );

        assertTest(pctModel.closing === 12_000, `B6-CLOSING-PCT-${cIdx}`, '3% of $400k closing === $12,000');
        assertTest(amtModel.closing === 14_500, `B6-CLOSING-AMT-${cIdx}`, 'Explicit closingAmount overrides closingPct');
        assertTest(
          pctModel.points === roundMinor((320_000 * pts) / 100, 2),
          `B6-PTS-${cIdx}`,
          `Discount points (${pts} pts) calculated on $320k loan amount`,
        );
        assertTest(
          pctModel.cashToClose === roundMinor(80_000 + 12_000 + pctModel.points + lenderFees + prepay, 2),
          `B6-CTC-${cIdx}`,
          'Cash to Close equals down + closing + points + lenderFees + Day-1 origination prepay',
        );
        assertTest(
          periodPrepayModel.appliedPrepayAtOrigination === 0 &&
            (prepay > 0 ? periodPrepayModel.rows[11].extra >= prepay : periodPrepayModel.rows[11].extra === 0),
          `B6-PERIOD-PREPAY-${cIdx}`,
          'Period-scheduled lump sum applies in period #12 rather than Day-1 origination',
        );
      }
    }
  }
}

// ============================================================================
// BLOCK 7: RFC-4180 CSV Export & CWE-1236 Formula-Injection Defense
// ============================================================================
{
  const maliciousStrings = ['=SUM(A1:A10)', '+cmd|calc', '-2+3', '@HYPERLINK("http://x")', '=1+1', '+A1', '-B2', '@C3'];
  for (const s of maliciousStrings) {
    const esc = escapeCsvValue(s);
    assertTest(
      esc.startsWith("'") || esc.startsWith("\"'"),
      `B7-CWE-${s}`,
      `CWE-1236 prefixes dangerous formula "${s}" with single quote`,
    );
  }

  const normalQuotes = ['hello,world', 'line1\nline2', 'line1\r\nline2', 'say "hi"', null, undefined, 'safe-text', 1234.56];
  assertTest(escapeCsvValue(normalQuotes[0]) === '"hello,world"', 'B7-CSV-COMMA', 'Quotes fields containing commas');
  assertTest(escapeCsvValue(normalQuotes[1]) === '"line1\nline2"', 'B7-CSV-LF', 'Quotes fields containing LF');
  assertTest(escapeCsvValue(normalQuotes[2]) === '"line1\r\nline2"', 'B7-CSV-CRLF', 'Quotes fields containing CRLF');
  assertTest(escapeCsvValue(normalQuotes[3]) === '"say ""hi"""', 'B7-CSV-DQUOTE', 'Escapes embedded double quotes');
  assertTest(escapeCsvValue(normalQuotes[4]) === '""' && escapeCsvValue(normalQuotes[5]) === '""', 'B7-CSV-NULL', 'Null/undefined produce empty quoted cell');
  assertTest(escapeCsvValue(normalQuotes[6]) === 'safe-text' && escapeCsvValue(normalQuotes[7]) === '1234.56', 'B7-CSV-SAFE', 'Safe strings and numbers preserved unquoted');

  const sampleModel = buildMortgageModel(makeInputs({ extra: 250 }));
  const periodicCsv = generateMortgageCsv(sampleModel.rows, {
    currencyName: 'US Dollar',
    currencyCode: 'USD',
    minorUnit: 2,
    frequency: 'monthly',
    price: sampleModel.price,
    down: sampleModel.down,
    downPct: 10,
    loan: sampleModel.loan,
    rate: 6.5,
    term: 30,
    cashToClose: sampleModel.cashToClose,
    interestTotal: sampleModel.interestTotal,
    pmiTotal: sampleModel.pmiTotal,
    totalCost: sampleModel.totalCost,
    scheduleView: 'monthly',
  });
  const yearlyRows = annualizeSchedule(sampleModel.rows, 2);
  const yearlyCsv = generateMortgageCsv(yearlyRows, {
    currencyName: 'Nigerian Naira',
    currencyCode: 'NGN',
    minorUnit: 2,
    frequency: 'biweekly',
    price: 50_000_000,
    down: 10_000_000,
    downPct: 20,
    loan: 40_000_000,
    rate: 18,
    term: 20,
    cashToClose: 11_500_000,
    interestTotal: sampleModel.interestTotal,
    pmiTotal: 0,
    totalCost: sampleModel.totalCost,
    scheduleView: 'yearly',
  });

  const pLines = periodicCsv.split('\r\n');
  const yLines = yearlyCsv.split('\r\n');
  assertTest(periodicCsv.startsWith('\uFEFF# KivaroTools Mortgage Amortization Schedule'), 'B7-CSV-BOM', 'CSV includes UTF-8 BOM for Excel');
  assertTest(pLines.length === 14 + sampleModel.rows.length, 'B7-CSV-ROWS-MO', `Periodic CSV row count matches (${sampleModel.rows.length} data lines)`);
  assertTest(yLines.length === 14 + yearlyRows.length && yearlyCsv.includes('Nigerian Naira (NGN)'), 'B7-CSV-ROWS-YR', 'Yearly NGN CSV metadata & row count match');
  assertTest(pLines[13] === 'Period,Year,Payment,Principal,Interest,PMI,Extra Principal,Ending Balance', 'B7-CSV-HDR', 'Exact 8-column header row emitted');
}

// ============================================================================
// BLOCK 8: Adversarial Input Fuzzing (120 cases) & Throughput Benchmark
// ============================================================================
{
  const fuzzStrings = [
    ['$1,250,000.50', 1250000.5],
    [' 45,000 ', 45000],
    ['abc', NaN],
    ['', NaN],
    ['0.00', 0],
    ['-500', -500],
  ] as const;

  for (const [raw, expected] of fuzzStrings) {
    const parsed = parseCleanNumber(raw);
    assertTest(
      Number.isNaN(expected) ? Number.isNaN(parsed) : parsed === expected,
      `B8-PARSE-${String(raw)}`,
      `parseCleanNumber(${JSON.stringify(raw)})`,
    );
  }

  // Zero-rate, 100%-down, 100-year biweekly (2,600 periods), excessive origination prepay
  const zeroRate = buildMortgageModel(makeInputs({ rate: 0, years: 10, pmiRate: 0 }));
  assertTest(zeroRate.interestTotal === 0 && zeroRate.principalTotal === zeroRate.loan, 'B8-ZERO-RATE', '0% interest loan amortizes purely principal');

  const fullDown = buildMortgageModel(makeInputs({ price: 300_000, down: 300_000 }));
  assertTest(fullDown.loan === 0 && fullDown.scheduled === 0 && fullDown.rows.length === 0, 'B8-FULL-DOWN', '100% down payment produces $0 loan and 0 rows');

  const centennialBiweekly = buildMortgageModel(makeInputs({ price: 500_000, down: 100_000, rate: 5.5, years: 100, pmiRate: 0, frequency: 'biweekly' }));
  const centennialZeroRateBw = buildMortgageModel(makeInputs({ price: 500_000, down: 100_000, rate: 0, years: 100, pmiRate: 0, frequency: 'biweekly' }));
  assertTest(
    centennialBiweekly.rows.length > 1000 &&
      centennialBiweekly.rows[centennialBiweekly.rows.length - 1].balance === 0 &&
      centennialZeroRateBw.rows.length === 2400 &&
      centennialZeroRateBw.rows[centennialZeroRateBw.rows.length - 1].balance === 0,
    'B8-100YR-BW',
    `100-year biweekly loans solve without truncation (${centennialBiweekly.rows.length} / ${centennialZeroRateBw.rows.length} periods)`,
  );

  const overPrepay = buildMortgageModel(makeInputs({ price: 200_000, down: 40_000, prepay: 200_000, prepayTiming: 'origination' }));
  assertTest(
    overPrepay.appliedPrepayAtOrigination === 160_000 && overPrepay.unappliedPrepayment === 40_000 && overPrepay.rows.length === 0,
    'B8-OVER-PREPAY',
    'Origination prepay > loan clamps cleanly and reports unappliedPrepayment=$40,000',
  );

  // Systematic 110 fuzz permutations
  for (let i = 0; i < 110; i += 1) {
    const price = i % 11 === 0 ? 0 : 50_000 + i * 17_321;
    const down = i % 7 === 0 ? price * 1.5 : (price * ((i * 13) % 95)) / 100;
    const rate = i % 9 === 0 ? 0 : ((i * 7) % 2500) / 100;
    const years = Math.max(1, (i % 40) + 1);
    const model = buildMortgageModel(
      makeInputs({
        price,
        down,
        rate,
        years,
        extra: (i % 5) * 150,
        pmiRate: (i % 4) * 0.35,
        pmiLtv: i % 2 === 0 ? 80 : 78,
        frequency: i % 3 === 0 ? 'biweekly' : 'monthly',
      }),
    );
    const sane =
      Number.isFinite(model.scheduled) &&
      Number.isFinite(model.interestTotal) &&
      Number.isFinite(model.pmiTotal) &&
      Number.isFinite(model.totalCost) &&
      model.down <= model.price &&
      (model.loan === 0 || model.rows[model.rows.length - 1].balance === 0);
    assertTest(sane, `B8-FUZZ-${i}`, `Fuzz permutation #${i} terminates cleanly with zero NaN/Infinity`);
  }

  // Performance throughput benchmark: 1,000 full 30-year builds under 2000ms
  const start = Date.now();
  let sink = 0;
  for (let i = 0; i < 1000; i += 1) {
    const m = buildMortgageModel(makeInputs({ price: 350_000 + i * 100, extra: i % 500 }));
    sink += m.interestTotal;
  }
  const elapsedMs = Date.now() - start;
  assertTest(sink > 0 && elapsedMs < 2000, 'B8-PERF-1000', `1,000 full 30-year schedules built in ${elapsedMs}ms (<2000ms)`);
}

// ============================================================================
// BLOCK 9: Upgraded config/toolsData.ts Registry Metadata & Keywords
// ============================================================================
{
  const mortgageTool = tools.find((t) => t.id === 'mortgage-calculator');
  assertTest(Boolean(mortgageTool), 'B9-REG-EXISTS', 'mortgage-calculator registered in config/toolsData.ts');
  assertTest(mortgageTool?.status === 'published' && mortgageTool?.categoryId === 'finance', 'B9-REG-CAT', 'Published under finance category');
  assertTest(
    mortgageTool?.seoTitle === 'Mortgage Calculator: PITI, PMI & CSV Export',
    'B9-REG-SEOTITLE',
    `Upgraded seoTitle matches: "${mortgageTool?.seoTitle}"`,
  );
  assertTest(
    Boolean(mortgageTool?.description.includes('80%/78% LTV PMI removal') && mortgageTool?.description.includes('154 currencies')),
    'B9-REG-DESC',
    'Description highlights PITI, 80%/78% LTV PMI removal, and 154 currencies',
  );
  const expectedKeywords = [
    'mortgage calculator',
    'mortgage calculator piti pmi',
    'pmi removal calculator',
    'mortgage calculator with 78 ltv automatic pmi cancellation',
    'mortgage calculator nigeria',
    'mortgage calculator singapore extra payment',
    'mortgage calculator uae amortization',
    'bond repayment calculator extra payment',
    'uk mortgage overpayment calculator csv download',
    'australia fortnightly mortgage calculator extra repayments csv',
  ];
  for (const kw of expectedKeywords) {
    assertTest(Boolean(mortgageTool?.keywords?.includes(kw)), `B9-KW-${kw}`, `Target keyword present: "${kw}"`);
  }
  assertTest(
    Array.isArray(mortgageTool?.featureList) && mortgageTool!.featureList.length === 4,
    'B9-FEATURES-LEN',
    '4 upgraded featureList highlights present',
  );
  assertTest(
    Boolean(mortgageTool?.relatedToolSlugs?.length && mortgageTool.relatedToolSlugs.every((s) => tools.some((t) => t.slug === s))),
    'B9-RELATED-VALID',
    'All relatedToolSlugs resolve to existing tools in toolsData',
  );
}

// ============================================================================
// BLOCK 10: MortgageCalculatorSeo JSON-LD, React SSR & Upgraded UI Verification
// ============================================================================
{
  assertTest(MORTGAGE_CALCULATOR_FAQS.length === 14, 'B10-FAQ-COUNT', `MORTGAGE_CALCULATOR_FAQS exports 14 FAQs (got ${MORTGAGE_CALCULATOR_FAQS.length})`);
  assertTest(
    MORTGAGE_CALCULATOR_FAQS.some((f) => f.answer.includes('$132,254.04') && f.question.includes('80% vs. 78% LTV')),
    'B10-FAQ-PMI-PROOF',
    'FAQ #1 cites exact 80%/78% LTV and +$250/mo PMI proof ($132,254.04)',
  );
  assertTest(
    MORTGAGE_CALCULATOR_FAQS.some((f) => f.answer.includes('divide by 26') || f.question.includes('divide by 26')),
    'B10-FAQ-BIWEEKLY-26',
    'FAQ explains biweekly / 26 escrow division vs halved P&I',
  );
  assertTest(
    MORTGAGE_CALCULATOR_FAQS.some((f) => f.question.includes('Nigeria') && f.answer.includes('NGN') && f.answer.includes('MREIF')),
    'B10-FAQ-NIGERIA',
    'FAQ covers Nigeria (NGN) and NHF/MREIF distinction',
  );

  const seoHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(MortgageCalculatorSeo));
  assertTest(seoHtml.length > 15_000, 'B10-SEO-LEN', `MortgageCalculatorSeo SSR rendered ${seoHtml.length} chars`);
  assertTest(
    seoHtml.includes('application/ld+json') && seoHtml.includes('"@type":"FAQPage"') && seoHtml.includes('"@type":"HowTo"'),
    'B10-SEO-JSONLD',
    'Emits FAQPage and HowTo JSON-LD scripts cleanly',
  );
  assertTest(!seoHtml.includes('"@type":"SoftwareApplication"'), 'B10-SEO-NOSOFT', 'Does not emit duplicate SoftwareApplication JSON-LD');
  assertTest(
    seoHtml.includes('80% Request') &&
      seoHtml.includes('78% Auto HPA') &&
      seoHtml.includes('$15,220.01') &&
      seoHtml.includes('$17,294.37') &&
      seoHtml.includes('NGN') &&
      seoHtml.includes('Nigeria') &&
      seoHtml.includes('consumerfinance.gov') &&
      seoHtml.includes('fanniemae.com'),
    'B10-SEO-CONTENT',
    'Rendered SEO HTML includes 80%/78% PMI proof figures, NGN example & official CFPB/Fannie Mae sources',
  );

  const uiHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(MortgageCalculator));
  assertTest(uiHtml.length > 10_000, 'B10-UI-LEN', `MortgageCalculator SSR rendered ${uiHtml.length} chars`);
  assertTest(
    uiHtml.includes('Naira (NGN)') && uiHtml.includes('US Dollar (USD)') && uiHtml.includes('Select Currency'),
    'B10-UI-CURRENCIES',
    'UI renders currency selector with NGN and USD options',
  );
  assertTest(
    uiHtml.includes('Home Purchase Price') &&
      uiHtml.includes('Monthly (12/yr)') &&
      uiHtml.includes('Biweekly (26/yr)') &&
      uiHtml.includes('Quick Scenario Presets'),
    'B10-UI-CONTROLS',
    'UI renders fresh-state loan terms, frequency toggle, and quick presets',
  );

  const uiSource = fs.readFileSync(path.resolve(process.cwd(), 'components/tools/MortgageCalculator.tsx'), 'utf8');
  assertTest(uiSource.includes("NGN: '₦'"), 'B10-SRC-NGN-SYM', 'MortgageCalculator includes NGN naira symbol map');
  assertTest(uiSource.includes('const showInlinePmi = hasPrice && currentDownPct < 20;'), 'B10-SRC-INLINE-PMI', 'MortgageCalculator includes inline <20% down PMI panel trigger');
  assertTest(uiSource.includes('const pmiLtvComparison = useMemo(') && uiSource.includes('pmiLtv: 80') && uiSource.includes('pmiLtv: 78'), 'B10-SRC-PMI-COMP', 'MortgageCalculator includes 80% vs 78% PMI comparison memo');
}

// ============================================================================
// SUMMARY
// ============================================================================
console.log('\n======================================================================');
console.log(`🏁 Mortgage Upgrade Test Suite Finished: ${passedTests} / ${totalTests} Passed`);
if (failedTests === 0) {
  console.log(`🎉 100% OF ALL ${totalTests} TESTS PASSED WITH ZERO ERRORS!`);
  console.log('✅ Upgraded MortgageCalculator, MortgageCalculatorSeo, mortgageEngine & toolsData verified.');
} else {
  console.error(`❌ ${failedTests} tests failed!`);
  process.exit(1);
}
