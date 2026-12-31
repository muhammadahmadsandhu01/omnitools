'use client';

import { useState, useId, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Building2,
  ChevronLeft,
  CheckCircle2,
  ArrowRight,
  Calendar,
  Mail,
  RotateCcw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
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
   SOUTH KOREA STATUTORY SALARY CALCULATOR ENGINE (2026)
   Authority: National Tax Service (NTS / 국세청), NPS (국민연금공단) & NHIS (국민건강보험공단)
   Ruleset: KR-NTS-2026.2
   Tax Year: 1 January – 31 December 2026
   ========================================================================= */

export const KR_STATUTORY_CONSTANTS_2026 = {
  taxYearLabel: '2026',
  taxYearPeriod: '1 Jan – 31 Dec 2026',
  // National Pension (국민연금): 4.75% employee / 4.75% employer (9.5% total) in 2026
  // Standard monthly income ceiling: ₩6,590,000/mo (Jul 2026 – Jun 2027) = ₩79,080,000/yr
  // Upcoming reform: rises +0.25pp each to 5.00% employee / 5.00% employer on 1 Jan 2027
  npsEmployeeRate: 0.0475,
  npsEmployerRate: 0.0475,
  npsMonthlyCap: 6_590_000,
  npsAnnualCap: 79_080_000,
  npsMonthlyFloor: 410_000,
  // National Health Insurance (건강보험): 3.595% employee / 3.595% employer (7.19% total) in 2026
  nhiEmployeeRate: 0.03595,
  nhiEmployerRate: 0.03595,
  // Long-Term Care Insurance (장기요양보험): 13.14% of NHI premium (= 0.472383% each) in 2026
  ltciRateOfNhi: 0.1314,
  // Employment Insurance (고용보험): 0.90% employee / 1.15% employer baseline (<150 employees)
  eiEmployeeRate: 0.009,
  eiEmployerBaselineRate: 0.0115,
  // Basic Personal Deduction (기본공제 - Single Filer)
  basicPersonalDeduction: 1_500_000,
  // Earned Income Deduction cap (근로소득공제 한도)
  earnedIncomeDeductionCap: 20_000_000,
  // Non-Taxable Meal Allowance cap (비과세 식대 한도): ₩200,000/mo = ₩2,400,000/yr
  mealAllowanceMonthlyCap: 200_000,
  mealAllowanceAnnualCap: 2_400_000,
  // Local Income Tax surtax (지방소득세): 10% of net National Income Tax
  localIncomeTaxRate: 0.1,
} as const;

export const METADATA = {
  code: 'KR',
  iso3: 'KOR',
  name: 'South Korea',
  flag: '🇰🇷',
  currency: 'KRW',
  symbol: '₩',
  decimals: 0,
  status: 'VERIFIED',
  statusLabel: '2026 NTS & 4대보험 Verified',
  freshness: 'CURRENT',
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'KR-NTS-2026.2',
  ruleVersion: 'National Tax Service Income Tax Act (소득세법) + 2026 4 Major Insurances (4대보험)',
  lastVerifiedDate: '2026-11-30',
  sourceAuthority: 'National Tax Service (NTS / 국세청), NPS & NHIS',
  sources: [
    {
      authority: 'National Tax Service (국세청)',
      title: 'Individual Income Tax Guide & Progressive Rates (근로소득세 기본세율)',
      url: 'https://www.nts.go.kr/english/cm/cntnts/cntntsView.do?mi=10793&cntntsId=8644',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'National Pension Service (국민연금공단)',
      title: '2026 National Pension 9.5% Contribution Rate & ₩6,590,000 Monthly Ceiling',
      url: 'https://www.nps.or.kr/eng/ntnlpnsplan/cntb/getOHAI0013M0.do',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-07-01',
      effectiveDate: '2026-07-01',
      lastVerifiedDate: '2026-11-30',
    },
    {
      authority: 'National Health Insurance Service (국민건강보험공단)',
      title: '2026 Health Insurance (3.595%) & Long-Term Care (13.14% of NHI) Rates',
      url: 'https://www.nhis.or.kr/english/index.do',
      sourceType: 'STATUTORY_INSTITUTION',
      publicationDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-11-30',
    },
  ],
  calculationScope:
    '2026 South Korea salaried employee payroll: 5-tier Earned Income Deduction (근로소득공제, up to ₩20M), ₩1.5M Basic Personal Deduction (기본공제), full deductibility of all 4 employee social insurances (NPS Art. 51-3; NHI/LTCI/EI Art. 52), 8 progressive NTS brackets (6%–45%), Article 59 Earned Income Tax Credit (₩740k–₩200k tiered caps), 10% Local Income Tax (지방소득세), optional non-taxable meal allowance (비과세 식대, up to ₩200,000/mo), and 2026 4 Major Insurances (NPS 4.75% capped at ₩6,590,000/mo, NHI 3.595%, LTCI 13.14% of NHI = 0.4724%, EI 0.90% employee / 1.15% employer baseline).',
  knownExclusions: [
    '19% Foreign Worker Flat Tax option (외국인 단일세율, 20.9% incl. local tax — forfeits all deductions/credits; typically beneficial above ~₩130M–₩150M/yr)',
    'Dependent & spouse family deductions (부양가족공제) beyond single filer',
    'Year-end tax settlement (연말정산) credits: IRP/pension savings (12%–15% up to ₩9M), credit card, medical, education, donation, and housing credits',
    'Employer-only Industrial Accident Compensation Insurance (산재보험 / IACI, 0.6%–18.6% by industry) and statutory Severance Pay accrual (퇴직금, ~8.33% or 1 month per year after 1 year of service)',
    'Freelancer / independent contractor 3.3% withholding tax regime (사업소득 3.3%)',
  ],
  disclaimerNote:
    '2026 statutory estimate for a single salaried resident employee under the Korean Income Tax Act and 4 Major Insurances. Actual monthly payroll withholding follows the NTS Simplified Withholding Tax Table (근로소득 간이세액표) and reconciles at year-end settlement (연말정산).',
  popular: true,
};

export interface SouthKoreaTaxResult {
  nationalIncomeTax: number;
  localIncomeTax: number;
  incomeTax: number;
  earnedIncomeDeduction: number;
  basicDeduction: number;
  taxableIncome: number;
  rawNationalTax: number;
  earnedIncomeTaxCredit: number;
  npsEmployee: number;
  nhiEmployee: number;
  ltcEmployee: number;
  eiEmployee: number;
  employeeSocial: number;
  npsEmployer: number;
  nhiEmployer: number;
  ltcEmployer: number;
  eiEmployer: number;
  employerSocial: number;
  npsCapped: boolean;
  audits: TaxBracketAudit[];
  nationalMarginalRate: number;
  marginalRate: number;
}

const KR_NATIONAL_BRACKETS_2026: TaxBracket[] = [
  { min: 0, max: 14_000_000, rate: 0.06, baseTax: 0 },
  { min: 14_000_000, max: 50_000_000, rate: 0.15, baseTax: 840_000 },
  { min: 50_000_000, max: 88_000_000, rate: 0.24, baseTax: 6_240_000 },
  { min: 88_000_000, max: 150_000_000, rate: 0.35, baseTax: 15_360_000 },
  { min: 150_000_000, max: 300_000_000, rate: 0.38, baseTax: 37_060_000 },
  { min: 300_000_000, max: 500_000_000, rate: 0.4, baseTax: 94_060_000 },
  { min: 500_000_000, max: 1_000_000_000, rate: 0.42, baseTax: 174_060_000 },
  { min: 1_000_000_000, max: null, rate: 0.45, baseTax: 384_060_000 },
];

// South Korea (KR) — 2026 NTS Income Tax Act (소득세법) + 4 Major Insurances (4대보험)
export function calculateSouthKoreaTax(
  grossTaxableAnnual: number,
  _taxYear = '2026'
): SouthKoreaTaxResult {
  void _taxYear;
  const safeGross = Math.max(0, Number.isFinite(grossTaxableAnnual) ? grossTaxableAnnual : 0);
  const C = KR_STATUTORY_CONSTANTS_2026;

  // 1. 4 Major Insurances (4대보험) — 2026 Statutory Rates
  // National Pension (국민연금): 4.75% employee / 4.75% employer, capped at ₩6,590,000/mo (₩79,080,000/yr)
  const npsLiable = Math.min(safeGross, C.npsAnnualCap);
  const npsCapped = safeGross > C.npsAnnualCap;
  const npsEmployee = npsLiable * C.npsEmployeeRate;
  const npsEmployer = npsLiable * C.npsEmployerRate;

  // National Health Insurance (건강보험): 3.595% each
  const nhiEmployee = safeGross * C.nhiEmployeeRate;
  const nhiEmployer = safeGross * C.nhiEmployerRate;

  // Long-Term Care Insurance (장기요양보험): 13.14% of NHI (= 0.472383% each)
  const ltcEmployee = nhiEmployee * C.ltciRateOfNhi;
  const ltcEmployer = nhiEmployer * C.ltciRateOfNhi;

  // Employment Insurance (고용보험): 0.90% employee, 1.15% employer baseline (<150 staff)
  const eiEmployee = safeGross * C.eiEmployeeRate;
  const eiEmployer = safeGross * C.eiEmployerBaselineRate;

  const employeeSocial = npsEmployee + nhiEmployee + ltcEmployee + eiEmployee;
  const employerSocial = npsEmployer + nhiEmployer + ltcEmployer + eiEmployer;

  // 2. Earned Income Deduction (근로소득공제 - Income Tax Act Art. 47)
  let earnedIncomeDeduction = 0;
  if (safeGross <= 5_000_000) {
    earnedIncomeDeduction = safeGross * 0.7;
  } else if (safeGross <= 15_000_000) {
    earnedIncomeDeduction = 3_500_000 + (safeGross - 5_000_000) * 0.4;
  } else if (safeGross <= 45_000_000) {
    earnedIncomeDeduction = 7_500_000 + (safeGross - 15_000_000) * 0.15;
  } else if (safeGross <= 100_000_000) {
    earnedIncomeDeduction = 12_000_000 + (safeGross - 45_000_000) * 0.05;
  } else {
    earnedIncomeDeduction = Math.min(
      C.earnedIncomeDeductionCap,
      14_750_000 + (safeGross - 100_000_000) * 0.02
    );
  }

  // 3. Tax Base: Gross - Earned Income Deduction - Basic Personal Deduction (₩1.5M) - All 4 Employee Insurances (Art. 51-3 & Art. 52)
  const basicDeduction = safeGross > 0 ? C.basicPersonalDeduction : 0;
  const taxableIncome = Math.max(
    0,
    safeGross - earnedIncomeDeduction - basicDeduction - employeeSocial
  );

  // 4. 8 National Progressive Brackets (Income Tax Act Art. 55)
  const { totalTax: rawNationalTax, audits, marginalRate: nationalMarginalRate } =
    calculateProgressiveTax(taxableIncome, KR_NATIONAL_BRACKETS_2026);

  // 5. Earned Income Tax Credit (근로소득세액공제 - Income Tax Act Art. 59)
  let earnedIncomeTaxCredit = 0;
  if (rawNationalTax > 0) {
    if (rawNationalTax <= 1_300_000) {
      earnedIncomeTaxCredit = rawNationalTax * 0.55;
    } else {
      earnedIncomeTaxCredit = 715_000 + (rawNationalTax - 1_300_000) * 0.3;
    }

    // Statutory tiered credit ceiling by total taxable salary
    let creditCap = 740_000;
    if (safeGross <= 33_000_000) {
      creditCap = 740_000;
    } else if (safeGross <= 70_000_000) {
      creditCap = Math.max(660_000, 740_000 - (safeGross - 33_000_000) * 0.008);
    } else if (safeGross <= 120_000_000) {
      creditCap = Math.max(500_000, 660_000 - (safeGross - 70_000_000) * 0.5);
    } else {
      creditCap = Math.max(200_000, 500_000 - (safeGross - 120_000_000) * 0.5);
    }
    earnedIncomeTaxCredit = Math.min(earnedIncomeTaxCredit, creditCap);
  }

  const nationalIncomeTax = Math.max(0, rawNationalTax - earnedIncomeTaxCredit);
  // 6. Local Income Tax (지방소득세): mandatory 10% surtax on net National Income Tax
  const localIncomeTax = nationalIncomeTax * C.localIncomeTaxRate;
  const incomeTax = nationalIncomeTax + localIncomeTax;

  return {
    nationalIncomeTax,
    localIncomeTax,
    incomeTax,
    earnedIncomeDeduction,
    basicDeduction,
    taxableIncome,
    rawNationalTax,
    earnedIncomeTaxCredit,
    npsEmployee,
    nhiEmployee,
    ltcEmployee,
    eiEmployee,
    employeeSocial,
    npsEmployer,
    nhiEmployer,
    ltcEmployer,
    eiEmployer,
    employerSocial,
    npsCapped,
    audits,
    nationalMarginalRate,
    marginalRate: nationalMarginalRate * (1 + C.localIncomeTaxRate),
  };
}

/** CWE-1236 formula-safe CSV cell serializer */
function sanitizeCsvCell(val: string | number): string {
  const s = String(val);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function SouthKoreaSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [mealAllowanceInput, setMealAllowanceInput] = useState<string>('');
  const [showBracketAudit, setShowBracketAudit] = useState<boolean>(false);

  // Strict negative-input detection (rejects "-50000000" instead of silently stripping "-")
  const isNegativeGross = useMemo(() => {
    const trimmed = grossSalaryInput.trim();
    return trimmed.startsWith('-') || trimmed.startsWith('−');
  }, [grossSalaryInput]);

  const isNegativeMeal = useMemo(() => {
    const trimmed = mealAllowanceInput.trim();
    return trimmed.startsWith('-') || trimmed.startsWith('−');
  }, [mealAllowanceInput]);

  const parsedGross = useMemo(() => {
    if (isNegativeGross) return 0;
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput, isNegativeGross]);

  const parsedMealRaw = useMemo(() => {
    if (isNegativeMeal) return 0;
    const cleaned = mealAllowanceInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }, [mealAllowanceInput, isNegativeMeal]);

  const mealExceedsCap = parsedMealRaw > KR_STATUTORY_CONSTANTS_2026.mealAllowanceAnnualCap;

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;
  const frequencyLabel = frequency.charAt(0).toUpperCase() + frequency.slice(1);

  const result = useMemo(() => {
    if (annualGross <= 0 || isNegativeGross) return null;

    // Non-taxable meal allowance (비과세 식대) is strictly capped at ₩2,400,000/yr (₩200,000/mo)
    // and remains part of the employee's take-home cash while being exempt from tax & 4대보험.
    const effectiveMealAllowance = Math.min(
      annualGross,
      parsedMealRaw,
      KR_STATUTORY_CONSTANTS_2026.mealAllowanceAnnualCap
    );
    const taxableGross = Math.max(0, annualGross - effectiveMealAllowance);

    const res = calculateSouthKoreaTax(taxableGross, taxYear);
    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.employeeSocial;
    const annualTotalDeductions = annualIncomeTax + annualEmployeeSocial;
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
      effectiveMealAllowance,
      taxableGross,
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
  }, [annualGross, isNegativeGross, periodsPerYear, taxYear, parsedMealRaw]);

  const handleReset = () => {
    setGrossSalaryInput('');
    setMealAllowanceInput('');
    setFrequency('annual');
  };

  const updateMailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'South Korea Salary Calculator — Tax Year Update Request'
  )}&body=${encodeURIComponent(
    'Hi KivaroTools team,\n\nSouth Korea’s tax year or 4 Major Insurances rates have updated. Please review and update the NTS income tax brackets and 4대보험 rates on the South Korea Salary Calculator.\n'
  )}`;

  const handleExportCsv = () => {
    if (!result) return;
    const r = result.rawRes;
    const p = periodsPerYear;
    const csvRows: (string | number)[][] = [
      ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
      ['Contractual Gross Salary', result.periodGross.toFixed(0), result.annualGross.toFixed(0)],
      [
        'Non-Taxable Meal Allowance (비과세 식대 — Exempt)',
        (result.effectiveMealAllowance / p).toFixed(0),
        result.effectiveMealAllowance.toFixed(0),
      ],
      ['Taxable Gross Salary', (result.taxableGross / p).toFixed(0), result.taxableGross.toFixed(0)],
      [
        'National Income Tax (국세 — After Art. 59 Credit)',
        (r.nationalIncomeTax / p).toFixed(0),
        r.nationalIncomeTax.toFixed(0),
      ],
      [
        'Local Income Tax (지방소득세 — 10% Surtax)',
        (r.localIncomeTax / p).toFixed(0),
        r.localIncomeTax.toFixed(0),
      ],
      ['Total Income Tax', result.periodTax.toFixed(0), result.annualIncomeTax.toFixed(0)],
      [
        'National Pension — Employee (국민연금 4.75%)',
        (r.npsEmployee / p).toFixed(0),
        r.npsEmployee.toFixed(0),
      ],
      [
        'National Health Insurance — Employee (건강보험 3.595%)',
        (r.nhiEmployee / p).toFixed(0),
        r.nhiEmployee.toFixed(0),
      ],
      [
        'Long-Term Care Insurance — Employee (장기요양 13.14% of NHI)',
        (r.ltcEmployee / p).toFixed(0),
        r.ltcEmployee.toFixed(0),
      ],
      [
        'Employment Insurance — Employee (고용보험 0.90%)',
        (r.eiEmployee / p).toFixed(0),
        r.eiEmployee.toFixed(0),
      ],
      [
        'Total 4 Major Insurances — Employee (4대보험)',
        result.periodEmployeeSocial.toFixed(0),
        result.annualEmployeeSocial.toFixed(0),
      ],
      [
        'Total Statutory Deductions',
        (result.annualTotalDeductions / p).toFixed(0),
        result.annualTotalDeductions.toFixed(0),
      ],
      ['Net Take-Home Pay (실수령액)', result.periodNet.toFixed(0), result.annualNet.toFixed(0)],
      [
        'Employer National Pension (4.75%)',
        (r.npsEmployer / p).toFixed(0),
        r.npsEmployer.toFixed(0),
      ],
      [
        'Employer Health Insurance (3.595%)',
        (r.nhiEmployer / p).toFixed(0),
        r.nhiEmployer.toFixed(0),
      ],
      [
        'Employer Long-Term Care (13.14% of NHI)',
        (r.ltcEmployer / p).toFixed(0),
        r.ltcEmployer.toFixed(0),
      ],
      [
        'Employer Employment Insurance (1.15% Baseline)',
        (r.eiEmployer / p).toFixed(0),
        r.eiEmployer.toFixed(0),
      ],
      [
        'Total Employer 4 Major Insurances (Excl. IACI & Severance)',
        (result.annualEmployerSocial / p).toFixed(0),
        result.annualEmployerSocial.toFixed(0),
      ],
      [
        'Base Total Employer Payroll Cost (CTC)',
        result.periodEmployerCost.toFixed(0),
        result.annualEmployerCost.toFixed(0),
      ],
      [
        'Effective Income Tax Rate (%)',
        `${result.effectiveTaxRate.toFixed(2)}%`,
        `Total Retention: ${result.effectiveTotalRate.toFixed(2)}%`,
      ],
      ['Ruleset ID', METADATA.rulesetId, taxYear],
    ];
    const csvContent = csvRows.map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `south-korea-payslip-${taxYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Back Link */}
      <nav aria-label="Back to Directory">
        <Link
          href="/finance/salary-calculator"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline transition-colors min-h-[36px]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Country Directory</span>
        </Link>
      </nav>

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-start gap-3">
          <span className="text-4xl select-none leading-none mt-0.5" role="img" aria-label="South Korea Flag">
            {METADATA.flag}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                South Korea Salary &amp; Take-Home Pay Calculator (2026)
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{METADATA.statusLabel}</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Calculate South Korea net take-home pay (실수령액), 2026 4 Major Insurances (4대보험), NTS income tax + 10% local tax, reverse net-to-gross salary, and employer cost in KRW.
            </p>
          </div>
        </div>

        {/* Active Tax Year & Rollover Notice */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <Calendar className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
          <div>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              Active Tax Year: {KR_STATUTORY_CONSTANTS_2026.taxYearLabel} ({KR_STATUTORY_CONSTANTS_2026.taxYearPeriod}).
            </span>{' '}
            South Korea&apos;s tax year resets every <strong>1 January</strong> (National Pension is scheduled to rise from 4.75% to 5.00% each on 1 January 2027, and the NPS monthly income ceiling updates every <strong>1 July</strong>). If a new tax year has started or statutory rates change before we update this page, please{' '}
            <a
              href={updateMailto}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              <Mail className="w-3 h-3 inline" />
              email us at {CONTACT_EMAIL}
            </a>{' '}
            or notify us via our{' '}
            <Link
              href="/contact"
              className="font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
            >
              Contact page
            </Link>{' '}
            so we can update it right away.
          </div>
        </div>
      </header>

      {/* Statutory Metadata Context Box */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-medium">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Authority</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.sourceAuthority}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Ruleset</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.rulesetId}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Tax Year</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {KR_STATUTORY_CONSTANTS_2026.taxYearLabel} (Current)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Last Verified</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{METADATA.lastVerifiedDate}</span>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">2026 Statutory Scope: </span>
          {METADATA.calculationScope}
        </div>
      </div>

      {/* Input Section */}
      <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Gross Salary */}
          <div className="space-y-1.5 lg:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${formId}-salary`} className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Gross Salary ({METADATA.currency} — {frequencyLabel})
              </label>
              {(grossSalaryInput || mealAllowanceInput) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="numeric"
                value={grossSalaryInput}
                onChange={(e) => setGrossSalaryInput(e.target.value)}
                placeholder="e.g. 60,000,000"
                aria-invalid={isNegativeGross}
                className={`w-full pl-11 pr-4 py-3 min-h-[48px] bg-gray-50/70 dark:bg-[#0a0f1a] border ${isNegativeGross
                    ? 'border-rose-500 focus:ring-rose-500'
                    : 'border-gray-200 dark:border-slate-800 focus:ring-blue-500'
                  } rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all tabular-nums`}
              />
            </div>
            {isNegativeGross && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Please enter a positive salary amount greater than ₩0.</span>
              </p>
            )}
          </div>

          {/* Active Tax Year Display */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Statutory Tax Year
            </span>
            <div className="w-full py-3 px-3.5 min-h-[48px] flex items-center justify-between bg-slate-50 dark:bg-slate-900/70 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>2026 (Current)</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                NTS 2026
              </span>
            </div>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Periods)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]).map((freq) => (
              <button
                key={freq}
                type="button"
                aria-pressed={frequency === freq}
                onClick={() => {
                  if (freq !== frequency) {
                    if (parsedGross > 0) {
                      const currentAnnual = parsedGross * (FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1);
                      const nextPeriods = FREQUENCY_FACTORS[freq]?.periodsPerYear || 1;
                      const converted = currentAnnual / nextPeriods;
                      setGrossSalaryInput(String(Math.round(converted)));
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
            ))}
          </div>
        </div>

        {/* Quick Salary Presets & Non-Taxable Meal Allowance Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '₩40,000,000 / yr', amount: '40000000', freq: 'annual' },
            { label: '₩60,000,000 / yr', amount: '60000000', freq: 'annual' },
            { label: '₩85,000,000 / yr', amount: '85000000', freq: 'annual' },
            { label: '₩120,000,000 / yr', amount: '120000000', freq: 'annual' },
            { label: '₩5,000,000 / mo', amount: '5000000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={mealAllowanceInput}
          onPreTaxDeductionChange={setMealAllowanceInput}
          preTaxDeductionLabel="Annual Non-Taxable Meal Allowance (비과세 식대)"
          preTaxDeductionHint="Exempt from NTS income tax and 4 Major Insurances up to ₩200,000/month (₩2,400,000/year) when your employer does not provide free meals. Stays in your take-home pay."
        />

        {(isNegativeMeal || mealExceedsCap) && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isNegativeMeal
                ? 'Meal allowance cannot be negative and has been treated as ₩0.'
                : 'South Korea’s statutory non-taxable meal allowance (비과세 식대) is capped at ₩2,400,000/year (₩200,000/month). Amounts above ₩2,400,000 are automatically capped in the calculation.'}
            </span>
          </div>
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
                  Estimated Take-Home Pay ({frequencyLabel} · 실수령액)
                </span>
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums mt-1">
                  {formatCurrency(result.periodNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </div>
              </div>
              <div className="sm:text-right">
                <span className="text-xs text-blue-100 block">
                  {frequency === 'monthly' ? 'Annual Net Salary' : 'Monthly Net Take-Home'}
                </span>
                <span className="text-xl sm:text-2xl font-bold tabular-nums">
                  {formatCurrency(
                    frequency === 'monthly' ? result.annualNet : result.annualNet / 12,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[11px] text-blue-100 block">Gross ({frequencyLabel})</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">Income Tax (Nat + Local)</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-100 block">4 Major Insurances</span>
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {formatCurrency(result.periodEmployeeSocial, METADATA.currency, METADATA.symbol, METADATA.decimals)}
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
              <p className="text-[11px] text-slate-500 dark:text-slate-400">National + 10% Local tax / gross</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Total Statutory Retention</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTotalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Income tax + all 4 Major Insurances</p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Combined Marginal Rate</span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatPercent(result.rawRes.nationalMarginalRate)} NTS + 10% Local surtax
              </p>
            </div>
          </div>

          {/* Itemized Waterfall Reconciliation Ledger */}
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Annual Payroll Waterfall Ledger (2026 Itemized)</span>
              </h3>
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-1.5">
              {/* Gross & Meal Allowance */}
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Gross Contractual Salary</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(result.annualGross, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {result.effectiveMealAllowance > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    ↳ Incl. Non-Taxable Meal Allowance (비과세 식대 — Exempt from Tax &amp; 4대보험)
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(result.effectiveMealAllowance, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                  </span>
                </div>
              )}

              {/* Income Tax Itemized */}
              <div className="pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Income Tax (NTS + 10% Local)
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  National Income Tax (국세 — after ₩{Math.round(result.rawRes.earnedIncomeTaxCredit).toLocaleString('en-US')} Art. 59 credit)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.nationalIncomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Local Income Tax (지방소득세 — 10% surtax)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.localIncomeTax, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* 4 Major Insurances Itemized (Employee) */}
              <div className="pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Employee 4 Major Insurances (4대보험 · 2026 Rates)
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  National Pension (국민연금 · 4.75%{result.rawRes.npsCapped ? ' · Capped at ₩6.59M/mo' : ''})
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.npsEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  National Health Insurance (건강보험 · 3.595%)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.nhiEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Long-Term Care Insurance (장기요양 · 13.14% of NHI ≈ 0.472%)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.ltcEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80 pl-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Employment Insurance (고용보험 · 0.90%)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −{formatCurrency(result.rawRes.eiEmployee, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Net Annual Spendable Income */}
              <div className="flex items-center justify-between text-xs py-2.5 mt-2 bg-blue-50/60 dark:bg-blue-950/25 px-3.5 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">= Net Annual Take-Home Pay (실수령액)</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                  {formatCurrency(result.annualNet, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                </span>
              </div>

              {/* Employer Cost Breakdown */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 mt-2 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Employer 4 Major Insurances &amp; Base Payroll Cost (CTC)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">NPS (4.75%)</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        +{formatCurrency(result.rawRes.npsEmployer, METADATA.currency, METADATA.symbol, 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">NHI (3.595%)</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        +{formatCurrency(result.rawRes.nhiEmployer, METADATA.currency, METADATA.symbol, 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">LTCI (0.472%)</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        +{formatCurrency(result.rawRes.ltcEmployer, METADATA.currency, METADATA.symbol, 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">EI (1.15% base)</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        +{formatCurrency(result.rawRes.eiEmployer, METADATA.currency, METADATA.symbol, 0)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
                    <span>Base Total Employer Cost (Gross + 4대보험)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.annualEmployerCost, METADATA.currency, METADATA.symbol, METADATA.decimals)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Note: Excludes employer-only Industrial Accident Insurance (산재보험 / IACI, 0.6%–18.6% by industry) and statutory Severance Pay accrual (퇴직금, ~8.33% or 1 month/year after 1 year of service). Larger employers (&ge;150 staff) pay 1.35%–1.75% Employment Insurance.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Progressive Disclosure: Statutory Marginal Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <button
                type="button"
                onClick={() => setShowBracketAudit((prev) => !prev)}
                aria-expanded={showBracketAudit}
                className="w-full flex items-center justify-between gap-2 text-left min-h-[40px]"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    NTS Progressive Bracket Audit (Tax Base: {formatCurrency(result.rawRes.taxableIncome, METADATA.currency, METADATA.symbol, 0)})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    After ₩{Math.round(result.rawRes.earnedIncomeDeduction).toLocaleString('en-US')} Earned Income Deduction, ₩1,500,000 Basic Deduction &amp; ₩{Math.round(result.rawRes.employeeSocial).toLocaleString('en-US')} 4대보험 deductions
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                  <span>{showBracketAudit ? 'Hide Slabs' : 'View Slabs'}</span>
                  {showBracketAudit ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showBracketAudit && (
                <div className="overflow-x-auto overscroll-x-contain pt-2 border-t border-gray-100 dark:border-slate-800">
                  <table className="min-w-[540px] w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                        <th className="py-2 pr-2">Tier</th>
                        <th className="py-2 px-2">Taxable Base Bracket</th>
                        <th className="py-2 px-2">NTS Rate</th>
                        <th className="py-2 px-2">Taxable in Tier</th>
                        <th className="py-2 pl-2 text-right">Raw NTS Tax</th>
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
                            {formatCurrency(a.taxableAmountInBracket, METADATA.currency, METADATA.symbol, 0)}
                          </td>
                          <td className="py-2 pl-2 text-right tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                            {formatCurrency(a.taxForBracket, METADATA.currency, METADATA.symbol, 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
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
              annualPreTaxDeductions: 0,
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
              const effMeal = Math.min(
                candGross,
                parsedMealRaw,
                KR_STATUTORY_CONSTANTS_2026.mealAllowanceAnnualCap
              );
              const r = calculateSouthKoreaTax(Math.max(0, candGross - effMeal), taxYear);
              const tot = r.incomeTax + r.employeeSocial;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: r.incomeTax,
                annualEmployeeSocial: r.employeeSocial,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSocial,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round(reqAnnual / periodsPerYear);
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Statutory Scope Limitations &amp; Exclusions:
            </span>
            <ul className="list-disc pl-5 space-y-1 text-[11px]">
              {METADATA.knownExclusions.map((ex: string, i: number) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>

          {/* Privacy Standard Banner */}
          <div className="flex items-center gap-2 p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              <strong>Local Browser Calculation:</strong> Your salary inputs are calculated locally in your browser without submitting payroll figures to a server.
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
              Enter Your Gross Salary to Calculate 2026 Korean Net Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Type your annual or monthly KRW salary above (or pick a quick preset) to view itemized 2026 4 Major Insurances, NTS + 10% Local tax, reverse net-to-gross targets, and employer cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · 2026 NTS &amp; 4대보험 rates</span>
          </div>
        </div>
      )}
    </div>
  );
}