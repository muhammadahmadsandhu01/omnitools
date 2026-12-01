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
  Calendar,
  Mail,
} from 'lucide-react';
import { CONTACT_EMAIL } from '@/config/site';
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

/* =========================================================================
   JAPAN STATUTORY SALARY CALCULATOR ENGINE (2026 / REIWA 8)
   Authority: National Tax Agency (NTA) & MHLW / Kyokai Kenpo
   Ruleset: JP-NTA-2026.2
   ========================================================================= */

export const METADATA = {
  code: 'JP',
  iso3: 'JPN',
  name: 'Japan',
  flag: '🇯🇵',
  currency: 'JPY',
  symbol: '¥',
  decimals: 0,
  status: 'VERIFIED' as const,
  statusLabel: '2026 NTA Shotokuzei + Juminzei + Capped Shakai Hoken',
  freshness: 'CURRENT' as const,
  defaultTaxYear: '2026',
  supportedTaxYears: ['2026'],
  hasRegions: false,
  rulesetId: 'JP-NTA-2026.2',
  ruleVersion: 'FY 2026 (Reiwa 8) NTA Reform & Tokyo Kyokai Kenpo Schedule',
  lastVerifiedDate: '2026-12-01',
  sourceAuthority: 'National Tax Agency (NTA) & MHLW / Kyokai Kenpo',
  sources: [
    {
      authority: 'National Tax Agency (NTA)',
      title: 'Income Tax Rates (Shotokuzei Slabs) — Tax Answer No. 2260',
      url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-04-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'National Tax Agency (NTA)',
      title: '2026 Deductions for Employment Income Earners (Pamphlet 302_en)',
      url: 'https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/302_en.pdf',
      sourceType: 'TAX_AUTHORITY',
      publicationDate: '2026-10-01',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
    {
      authority: 'PwC Worldwide Tax Summaries',
      title: 'Japan — Individual Taxes on Personal Income & Deductions (2026)',
      url: 'https://taxsummaries.pwc.com/japan/individual/deductions',
      sourceType: 'SECONDARY_VERIFIER',
      publicationDate: '2026-08-07',
      effectiveDate: '2026-01-01',
      lastVerifiedDate: '2026-12-01',
    },
  ],
  calculationScope:
    '2026 (Reiwa 8) NTA 7-band National Income Tax (5%–45%) + 2.1% Reconstruction Surtax; 2026 Employment Income Deduction (¥740,000 minimum up to ¥1,950,000 cap); 2026 tiered National Basic Deduction (¥1,040,000 / ¥670,000 / ¥620,000); 10% Local Resident Tax (Juminzei, ¥430,000 basic deduction) + ¥5,000 per-capita/Forest Environment Tax with First-Year exempt toggle; Tokyo FY2026 capped Shakai Hoken (4.925% Health + 0.115% April 2026 Child Support Levy + optional 0.81% Age 40–64 Kaigo Hoken capped at ¥1,390,000/mo; 9.15% Kosei Nenkin capped at ¥650,000/mo; 0.50% Employment Insurance); iDeCo tax-only deduction; and Tokyo office employer cost.',
  knownExclusions: [
    'Prefectural Health Rate Variations: Uses the Tokyo FY2026 Kyokai Kenpo rate (9.85% total / 4.925% employee). Rates in the other 46 prefectures range from 9.21% (Niigata) to 10.55% (Saga), and corporate Kumiai Kenpo societies set custom rates.',
    'Standard Monthly Remuneration Grade Rounding & Bonuses: Applies exact monthly ceilings (¥650,000/mo Pension; ¥1,390,000/mo Health) to annualized monthly pay rather than discrete Kyokai Kenpo grade tables or separate bonus caps (¥1,500,000/bonus for Pension; ¥5,730,000/yr for Health).',
    'Personal Credits & Family Allowances: Excludes Spouse Deduction (Haigusha Kojo), Dependent Deductions (Fuyo Kojo), Mortgage Loan Credits (Jutaku Loan Kojo), Life/Earthquake Insurance Deductions, and Furusato Nozei resident-tax credits.',
    'Residency Status: Models standard Japan tax residents. Non-residents are subject to a flat 20.42% withholding tax on Japan-sourced salary with no deductions.',
  ],
  disclaimerNote:
    'Models 2026 (Reiwa 8) Japan statutory payroll using Tokyo FY2026 Kyokai Kenpo benchmarks for planning and estimation. Actual payslips vary by prefecture, insurer grade table, bonus split, and year-end adjustment (Nenmatsu Chosei). Not formal tax advice.',
  popular: true,
};

export interface JapanTaxOptions {
  idecoAnnual?: number;
  isAge40To64?: boolean;
  isFirstYearInJapan?: boolean;
}

export interface JapanTaxResult {
  employmentIncomeDeduction: number;
  employmentIncome: number;
  nationalBasicDeduction: number;
  residentBasicDeduction: number;
  effectiveIdeco: number;
  nationalTaxableIncome: number;
  residentTaxableIncome: number;
  baseNationalTax: number;
  reconstructionSurtax: number;
  nationalIncomeTax: number;
  residentTax: number;
  incomeTax: number; // Combined National + Reconstruction Surtax + Resident Tax
  employeeHealth: number;
  employeeChildLevy: number;
  employeeKaigo: number;
  employeePension: number;
  employeeEmploymentIns: number;
  socialInsurance: number;
  employerHealth: number;
  employerChildLevy: number;
  employerKaigo: number;
  employerPension: number;
  employerChildRearing: number;
  employerEmploymentIns: number;
  employerWorkersComp: number;
  employerSocialInsurance: number;
  audits: TaxBracketAudit[];
  marginalRate: number;
}

// FY 2026 Statutory Caps & Tokyo Kyokai Kenpo Rates
const HEALTH_MONTHLY_CAP = 1_390_000;
const PENSION_MONTHLY_CAP = 650_000;

const TOKYO_HEALTH_RATE_EACH = 0.04925; // 9.85% total (March 2026)
const CHILD_SUPPORT_LEVY_EACH = 0.00115; // 0.23% total (April 2026)
const KAIGO_HOKEN_RATE_EACH = 0.0081; // 1.62% total (March 2026, Age 40–64)
const KOSEI_NENKIN_RATE_EACH = 0.0915; // 18.30% total (fixed national)
const EMP_INS_EMPLOYEE_RATE = 0.005; // 0.50% general business (April 2026)
const EMP_INS_EMPLOYER_RATE = 0.0085; // 0.85% general business (April 2026)
const EMPLOYER_CHILD_REARING_RATE = 0.0036; // 0.36% employer-only on pension base
const EMPLOYER_WORKERS_COMP_OFFICE_RATE = 0.003; // 0.30% standard office benchmark
const RECONSTRUCTION_SURTAX_RATE = 0.021; // 2.1% on base national income tax
const RESIDENT_TAX_RATE = 0.1; // 6% municipal + 4% prefectural
const RESIDENT_PER_CAPITA_TOTAL = 5_000; // ¥4,000 local per-capita + ¥1,000 Forest Environment Tax

const JP_NTA_BRACKETS: TaxBracket[] = [
  { min: 0, max: 1_950_000, rate: 0.05, baseTax: 0 },
  { min: 1_950_000, max: 3_300_000, rate: 0.1, baseTax: 97_500 },
  { min: 3_300_000, max: 6_950_000, rate: 0.2, baseTax: 232_500 },
  { min: 6_950_000, max: 9_000_000, rate: 0.23, baseTax: 962_500 },
  { min: 9_000_000, max: 18_000_000, rate: 0.33, baseTax: 1_434_000 },
  { min: 18_000_000, max: 40_000_000, rate: 0.4, baseTax: 4_404_000 },
  { min: 40_000_000, max: null, rate: 0.45, baseTax: 13_204_000 },
];

// 2026 (Reiwa 8) Japan Statutory Engine — NTA 2026 Reform + FY2026 Capped Shakai Hoken
export function calculateJapanTax(
  annualGross: number,
  options: JapanTaxOptions = {}
): JapanTaxResult {
  const safeGross = Math.max(0, Number.isFinite(annualGross) ? annualGross : 0);
  const effectiveIdeco = Math.min(safeGross, Math.max(0, options.idecoAnnual ?? 0));
  const isAge40To64 = Boolean(options.isAge40To64);
  const isFirstYearInJapan = Boolean(options.isFirstYearInJapan);

  if (safeGross <= 0) {
    return {
      employmentIncomeDeduction: 0,
      employmentIncome: 0,
      nationalBasicDeduction: 0,
      residentBasicDeduction: 0,
      effectiveIdeco: 0,
      nationalTaxableIncome: 0,
      residentTaxableIncome: 0,
      baseNationalTax: 0,
      reconstructionSurtax: 0,
      nationalIncomeTax: 0,
      residentTax: 0,
      incomeTax: 0,
      employeeHealth: 0,
      employeeChildLevy: 0,
      employeeKaigo: 0,
      employeePension: 0,
      employeeEmploymentIns: 0,
      socialInsurance: 0,
      employerHealth: 0,
      employerChildLevy: 0,
      employerKaigo: 0,
      employerPension: 0,
      employerChildRearing: 0,
      employerEmploymentIns: 0,
      employerWorkersComp: 0,
      employerSocialInsurance: 0,
      audits: [],
      marginalRate: 0,
    };
  }

  // 1. Shakai Hoken (Always computed on Contractual Gross — NEVER reduced by iDeCo)
  const monthlyGross = safeGross / 12;
  const cappedHealthAnnual = Math.min(monthlyGross, HEALTH_MONTHLY_CAP) * 12;
  const cappedPensionAnnual = Math.min(monthlyGross, PENSION_MONTHLY_CAP) * 12;

  const employeeHealth = Math.round(cappedHealthAnnual * TOKYO_HEALTH_RATE_EACH);
  const employeeChildLevy = Math.round(cappedHealthAnnual * CHILD_SUPPORT_LEVY_EACH);
  const employeeKaigo = isAge40To64
    ? Math.round(cappedHealthAnnual * KAIGO_HOKEN_RATE_EACH)
    : 0;
  const employeePension = Math.round(cappedPensionAnnual * KOSEI_NENKIN_RATE_EACH);
  const employeeEmploymentIns = Math.round(safeGross * EMP_INS_EMPLOYEE_RATE);
  const socialInsurance =
    employeeHealth +
    employeeChildLevy +
    employeeKaigo +
    employeePension +
    employeeEmploymentIns;

  const employerHealth = employeeHealth;
  const employerChildLevy = employeeChildLevy;
  const employerKaigo = employeeKaigo;
  const employerPension = employeePension;
  const employerChildRearing = Math.round(cappedPensionAnnual * EMPLOYER_CHILD_REARING_RATE);
  const employerEmploymentIns = Math.round(safeGross * EMP_INS_EMPLOYER_RATE);
  const employerWorkersComp = Math.round(safeGross * EMPLOYER_WORKERS_COMP_OFFICE_RATE);
  const employerSocialInsurance =
    employerHealth +
    employerChildLevy +
    employerKaigo +
    employerPension +
    employerChildRearing +
    employerEmploymentIns +
    employerWorkersComp;

  // 2. 2026 Employment Income Deduction (Kyuyo Shotoku Kojo — min ¥740,000, cap ¥1,950,000)
  let employmentIncomeDeduction: number;
  if (safeGross <= 2_200_000) {
    employmentIncomeDeduction = Math.min(safeGross, 740_000);
  } else if (safeGross <= 3_600_000) {
    employmentIncomeDeduction = safeGross * 0.3 + 80_000;
  } else if (safeGross <= 6_600_000) {
    employmentIncomeDeduction = safeGross * 0.2 + 440_000;
  } else if (safeGross <= 8_500_000) {
    employmentIncomeDeduction = safeGross * 0.1 + 1_100_000;
  } else {
    employmentIncomeDeduction = 1_950_000;
  }
  employmentIncomeDeduction = Math.round(employmentIncomeDeduction);

  const employmentIncome = Math.max(0, safeGross - employmentIncomeDeduction);

  // 3. 2026 Tiered National Basic Deduction (Kiso Kojo)
  let nationalBasicDeduction: number;
  if (employmentIncome <= 4_890_000) {
    nationalBasicDeduction = 1_040_000;
  } else if (employmentIncome <= 6_550_000) {
    nationalBasicDeduction = 670_000;
  } else if (employmentIncome <= 23_500_000) {
    nationalBasicDeduction = 620_000;
  } else if (employmentIncome <= 24_000_000) {
    nationalBasicDeduction = 480_000;
  } else if (employmentIncome <= 24_500_000) {
    nationalBasicDeduction = 320_000;
  } else if (employmentIncome <= 25_000_000) {
    nationalBasicDeduction = 160_000;
  } else {
    nationalBasicDeduction = 0;
  }

  // 4. Local Resident Tax (Juminzei) Basic Deduction (unchanged in 2026)
  let residentBasicDeduction: number;
  if (employmentIncome <= 24_000_000) {
    residentBasicDeduction = 430_000;
  } else if (employmentIncome <= 24_500_000) {
    residentBasicDeduction = 290_000;
  } else if (employmentIncome <= 25_000_000) {
    residentBasicDeduction = 150_000;
  } else {
    residentBasicDeduction = 0;
  }

  // 5. Taxable Income (NTA truncates to nearest ¥1,000; Social Insurance + iDeCo fully deductible)
  const nationalTaxableIncome =
    Math.floor(
      Math.max(
        0,
        employmentIncome - socialInsurance - effectiveIdeco - nationalBasicDeduction
      ) / 1_000
    ) * 1_000;

  const residentTaxableIncome =
    Math.floor(
      Math.max(
        0,
        employmentIncome - socialInsurance - effectiveIdeco - residentBasicDeduction
      ) / 1_000
    ) * 1_000;

  // 6. National Income Tax (7 NTA Progressive Slabs) + 2.1% Reconstruction Surtax
  const {
    totalTax: baseNationalTaxRaw,
    audits,
    marginalRate,
  } = calculateProgressiveTax(nationalTaxableIncome, JP_NTA_BRACKETS);
  const baseNationalTax = Math.round(baseNationalTaxRaw);
  const reconstructionSurtax = Math.round(baseNationalTaxRaw * RECONSTRUCTION_SURTAX_RATE);
  const nationalIncomeTax = Math.round(
    baseNationalTaxRaw * (1 + RECONSTRUCTION_SURTAX_RATE)
  );

  // 7. Local Resident Tax (10% Juminzei + ¥5,000 Per-Capita / Forest Environment Tax)
  const residentTax = isFirstYearInJapan
    ? 0
    : residentTaxableIncome > 0
      ? Math.round(residentTaxableIncome * RESIDENT_TAX_RATE + RESIDENT_PER_CAPITA_TOTAL)
      : 0;

  const incomeTax = nationalIncomeTax + residentTax;

  return {
    employmentIncomeDeduction,
    employmentIncome,
    nationalBasicDeduction,
    residentBasicDeduction,
    effectiveIdeco,
    nationalTaxableIncome,
    residentTaxableIncome,
    baseNationalTax,
    reconstructionSurtax,
    nationalIncomeTax,
    residentTax,
    incomeTax,
    employeeHealth,
    employeeChildLevy,
    employeeKaigo,
    employeePension,
    employeeEmploymentIns,
    socialInsurance,
    employerHealth,
    employerChildLevy,
    employerKaigo,
    employerPension,
    employerChildRearing,
    employerEmploymentIns,
    employerWorkersComp,
    employerSocialInsurance,
    audits,
    marginalRate,
  };
}

function sanitizeCsvCell(val: string | number): string {
  const s = String(val);
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export default function JapanSalaryCalculator() {
  const formId = useId();
  const taxYear = METADATA.defaultTaxYear;

  // Fresh initial state (Zero-Prefill)
  const [grossSalaryInput, setGrossSalaryInput] = useState<string>('');
  const [inputWarning, setInputWarning] = useState<string>('');
  const [frequency, setFrequency] = useState<PayFrequency>('annual');
  const [preTaxDeductionInput, setPreTaxDeductionInput] = useState<string>('');
  const [isAge40To64, setIsAge40To64] = useState<boolean>(false);
  const [isFirstYearInJapan, setIsFirstYearInJapan] = useState<boolean>(false);

  const handleGrossChange = (raw: string) => {
    if (raw.includes('-')) {
      setInputWarning('Negative salaries are not supported — enter a positive JPY amount.');
      setGrossSalaryInput(raw.replace(/[^0-9.,]/g, ''));
      return;
    }
    setInputWarning('');
    setGrossSalaryInput(raw.replace(/[^0-9.,]/g, ''));
  };

  const handlePreTaxChange = (raw: string) => {
    setPreTaxDeductionInput(raw.replace(/[^0-9.,]/g, ''));
  };

  const parsedGross = useMemo(() => {
    const cleaned = grossSalaryInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [grossSalaryInput]);

  const parsedPreTax = useMemo(() => {
    const cleaned = preTaxDeductionInput.replace(/[^0-9.]/g, '');
    const val = parseFloat(cleaned);
    return isNaN(val) || val < 0 ? 0 : val;
  }, [preTaxDeductionInput]);

  const periodsPerYear = FREQUENCY_FACTORS[frequency]?.periodsPerYear || 1;
  const annualGross = parsedGross * periodsPerYear;

  const result = useMemo(() => {
    if (annualGross <= 0) return null;

    const res = calculateJapanTax(annualGross, {
      idecoAnnual: parsedPreTax,
      isAge40To64,
      isFirstYearInJapan,
    });

    const annualIncomeTax = res.incomeTax;
    const annualEmployeeSocial = res.socialInsurance;
    const annualPreTaxDeductions = res.effectiveIdeco;
    const annualTotalDeductions =
      annualIncomeTax + annualEmployeeSocial + annualPreTaxDeductions;
    const annualNet = Math.max(0, annualGross - annualTotalDeductions);
    const annualEmployerSocial = res.employerSocialInsurance;
    const annualEmployerCost = annualGross + annualEmployerSocial;

    const periodGross = annualGross / periodsPerYear;
    const periodTax = annualIncomeTax / periodsPerYear;
    const periodEmployeeSocial = annualEmployeeSocial / periodsPerYear;
    const periodNet = annualNet / periodsPerYear;
    const periodEmployerCost = annualEmployerCost / periodsPerYear;

    const effectiveTaxRate = (annualIncomeTax / annualGross) * 100;
    const effectiveTotalRate =
      ((annualIncomeTax + annualEmployeeSocial) / annualGross) * 100;

    return {
      annualGross,
      annualPreTaxDeductions,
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
  }, [annualGross, periodsPerYear, parsedPreTax, isAge40To64, isFirstYearInJapan]);

  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'Japan Salary Calculator — Tax Year / Rate Update Request'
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

      {/* Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-4xl select-none" role="img" aria-label="Japan Flag">
            {METADATA.flag}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                Japan Salary &amp; Take-Home Calculator (2026)
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Verified · 2026</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Calculate Japan net take-home pay (Tedori / 手取り), 2026 NTA income tax, 10% Juminzei resident tax, capped Tokyo Shakai Hoken, iDeCo tax relief, reverse net-to-gross salary, and total employer cost.
            </p>
          </div>
        </div>
      </header>

      {/* Active Tax Year & Update-Request Notice */}
      <div className="flex items-start gap-3 p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <Calendar className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
        <p className="m-0">
          <strong className="text-slate-900 dark:text-slate-100">
            Active Tax Year: 2026 (Reiwa 8 — 1 January 2026 – 31 December 2026).
          </strong>{' '}
          Japan&apos;s national income tax resets every <strong>1 January</strong>, while Kyokai Kenpo health insurance updates in <strong>March</strong> and Employment Insurance on <strong>1 April</strong>. If a new tax year or rate revision has taken effect and we haven&apos;t updated the brackets yet, please{' '}
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 underline hover:text-blue-800 dark:hover:text-blue-200"
          >
            <Mail className="w-3 h-3" />
            <span>email us ({CONTACT_EMAIL})</span>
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

      {/* Statutory Metadata Context Box (4-Point Verification Card) */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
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
              Gross Salary ({METADATA.currency} — Gakumen / 額面)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-bold text-slate-400 select-none">
                {METADATA.symbol}
              </span>
              <input
                id={`${formId}-salary`}
                type="text"
                inputMode="numeric"
                value={grossSalaryInput}
                onChange={(e) => handleGrossChange(e.target.value)}
                placeholder="e.g. 6,000,000"
                aria-invalid={Boolean(inputWarning)}
                className="w-full pl-11 pr-4 py-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all tabular-nums"
              />
            </div>
            {inputWarning && (
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                {inputWarning}
              </p>
            )}
          </div>

          {/* Age Bracket (Kaigo Hoken) */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-age`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Age Bracket (Kaigo Hoken)
            </label>
            <select
              id={`${formId}-age`}
              value={isAge40To64 ? '40-64' : 'under-40'}
              onChange={(e) => setIsAge40To64(e.target.value === '40-64')}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="under-40">Under 40 (14.69% Tokyo SH)</option>
              <option value="40-64">Age 40–64 (+0.81% Nursing Care)</option>
            </select>
          </div>

          {/* Resident Tax Status (Juminzei) */}
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-juminzei`}
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Resident Tax (Juminzei)
            </label>
            <select
              id={`${formId}-juminzei`}
              value={isFirstYearInJapan ? 'year-1' : 'year-2-plus'}
              onChange={(e) => setIsFirstYearInJapan(e.target.value === 'year-1')}
              className="w-full py-3 px-3 min-h-[46px] bg-gray-50/70 dark:bg-[#0a0f1a] border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            >
              <option value="year-2-plus">Year 2+ Resident (10% + ¥5,000)</option>
              <option value="year-1">First Year in Japan (¥0 Juminzei)</option>
            </select>
          </div>
        </div>

        {/* Pay Frequency Buttons */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
            Pay Frequency (6 Synchronized Periods)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {(
              ['annual', 'monthly', 'biweekly', 'weekly', 'daily', 'hourly'] as PayFrequency[]
            ).map((freq) => (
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

        {/* Quick Salary Presets & Tax-Deductible iDeCo Drawer */}
        <SalaryPresetBar
          currency={METADATA.currency}
          symbol={METADATA.symbol}
          presets={[
            { label: '¥4,500,000 / yr', amount: '4500000', freq: 'annual' },
            { label: '¥6,000,000 / yr', amount: '6000000', freq: 'annual' },
            { label: '¥8,000,000 / yr', amount: '8000000', freq: 'annual' },
            { label: '¥12,000,000 / yr', amount: '12000000', freq: 'annual' },
            { label: '¥500,000 / mo', amount: '500000', freq: 'monthly' },
          ]}
          onSelectPreset={(amt, freq) => {
            setInputWarning('');
            setGrossSalaryInput(amt);
            if (freq) setFrequency(freq);
          }}
          preTaxDeductionInput={preTaxDeductionInput}
          onPreTaxDeductionChange={handlePreTaxChange}
          preTaxDeductionLabel="Annual iDeCo / Tax-Deductible Personal Contributions (JPY)"
          preTaxDeductionHint="iDeCo and eligible statutory income deductions reduce National & Resident Tax only — never Shakai Hoken. (NISA is after-tax and not income-tax deductible; Furusato Nozei is a resident-tax credit.)"
        />
      </div>

      {/* Results Section */}
      {result ? (
        <div className="space-y-6">
          {/* Hero Result Card: Net Take-Home Pay */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-blue-100">
                  Estimated Take-Home Pay — Tedori ({frequency})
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
                <span className="text-[11px] text-blue-100 block">
                  Income + Resident Tax
                </span>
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
                <span className="text-[11px] text-blue-100 block">Shakai Hoken</span>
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
                Effective Tax Rate
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.effectiveTaxRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                National + 2.1% surtax {isFirstYearInJapan ? '(Year 1: ¥0 Resident Tax)' : '+ 10% Resident Tax'}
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
                All taxes + employee Shakai Hoken
              </p>
            </div>

            <div className="bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                National Marginal Bracket
              </span>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatPercent(result.marginalRate)}
              </div>
              <p className="text-[11px] text-slate-400">
                {isFirstYearInJapan
                  ? 'NTA national slab (+2.1% surtax)'
                  : 'NTA slab (+2.1% surtax & 10% Juminzei)'}
              </p>
            </div>
          </div>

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
                  const csvRows: Array<[string, string | number, string | number]> = [
                    ['Metric', `Per Period (${frequency})`, `Annualized (${METADATA.currency})`],
                    [
                      'Contractual Gross Salary (Gakumen)',
                      Math.round(result.periodGross),
                      Math.round(result.annualGross),
                    ],
                    [
                      'Employment Income Deduction (2026)',
                      Math.round(result.rawRes.employmentIncomeDeduction / periodsPerYear),
                      result.rawRes.employmentIncomeDeduction,
                    ],
                    [
                      'National Basic Deduction (2026 Tiered)',
                      Math.round(result.rawRes.nationalBasicDeduction / periodsPerYear),
                      result.rawRes.nationalBasicDeduction,
                    ],
                    [
                      'iDeCo / Tax-Deductible Contributions',
                      Math.round(result.annualPreTaxDeductions / periodsPerYear),
                      result.annualPreTaxDeductions,
                    ],
                    [
                      'National Income Tax + 2.1% Surtax (Shotokuzei)',
                      Math.round(result.rawRes.nationalIncomeTax / periodsPerYear),
                      result.rawRes.nationalIncomeTax,
                    ],
                    [
                      isFirstYearInJapan
                        ? 'Local Resident Tax (First Year Exempt)'
                        : 'Local Resident Tax (Juminzei 10% + ¥5,000)',
                      Math.round(result.rawRes.residentTax / periodsPerYear),
                      result.rawRes.residentTax,
                    ],
                    [
                      'Employee Health Insurance (Tokyo 4.925%)',
                      Math.round(result.rawRes.employeeHealth / periodsPerYear),
                      result.rawRes.employeeHealth,
                    ],
                    [
                      'Child & Childcare Support Levy (0.115%)',
                      Math.round(result.rawRes.employeeChildLevy / periodsPerYear),
                      result.rawRes.employeeChildLevy,
                    ],
                    ...(isAge40To64
                      ? ([
                        [
                          'Nursing Care Insurance (Kaigo Hoken 0.81%)',
                          Math.round(result.rawRes.employeeKaigo / periodsPerYear),
                          result.rawRes.employeeKaigo,
                        ],
                      ] as Array<[string, number, number]>)
                      : []),
                    [
                      'Employees Pension (Kosei Nenkin 9.15%)',
                      Math.round(result.rawRes.employeePension / periodsPerYear),
                      result.rawRes.employeePension,
                    ],
                    [
                      'Employment Insurance (Koyo Hoken 0.50%)',
                      Math.round(result.rawRes.employeeEmploymentIns / periodsPerYear),
                      result.rawRes.employeeEmploymentIns,
                    ],
                    [
                      'Total Employee Shakai Hoken',
                      Math.round(result.periodEmployeeSocial),
                      result.annualEmployeeSocial,
                    ],
                    [
                      'Net Take-Home Pay (Tedori)',
                      Math.round(result.periodNet),
                      Math.round(result.annualNet),
                    ],
                    [
                      'Employer Social Insurance (Tokyo Office)',
                      Math.round(result.annualEmployerSocial / periodsPerYear),
                      result.annualEmployerSocial,
                    ],
                    [
                      'Total Employer Payroll Cost (CTC)',
                      Math.round(result.periodEmployerCost),
                      Math.round(result.annualEmployerCost),
                    ],
                    [
                      'Effective Tax / Total Retention (%)',
                      `${result.effectiveTaxRate.toFixed(2)}%`,
                      `${result.effectiveTotalRate.toFixed(2)}%`,
                    ],
                    ['Ruleset ID', METADATA.rulesetId, taxYear],
                  ];
                  const csvContent = csvRows
                    .map((r) => r.map((v) => sanitizeCsvCell(v)).join(','))
                    .join('\r\n');
                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `japan-payslip-${taxYear}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                Export CSV Payslip
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-gray-100 dark:border-slate-800/80">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Gross Contractual Salary (Gakumen)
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

              {/* Statutory Allowances Context Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
                <span>
                  Tax-free allowances applied: EID{' '}
                  <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatCurrency(
                      result.rawRes.employmentIncomeDeduction,
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>{' '}
                  · 2026 National Basic{' '}
                  <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatCurrency(
                      result.rawRes.nationalBasicDeduction,
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>{' '}
                  · Shakai Hoken{' '}
                  <strong className="text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatCurrency(
                      result.annualEmployeeSocial,
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>
                </span>
                <span className="tabular-nums">
                  NTA Taxable:{' '}
                  <strong className="text-slate-700 dark:text-slate-300">
                    {formatCurrency(
                      result.rawRes.nationalTaxableIncome,
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>
                </span>
              </div>

              {result.annualPreTaxDeductions > 0 && (
                <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                  <span className="text-slate-600 dark:text-slate-400">
                    iDeCo / Tax-Deductible Contributions{' '}
                    <span className="text-[11px] text-slate-400">(reduces tax only)</span>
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
                  National Income Tax (Shotokuzei + 2.1% Surtax)
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.nationalIncomeTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-b border-gray-100 dark:border-slate-800/80">
                <span className="text-slate-600 dark:text-slate-400">
                  {isFirstYearInJapan
                    ? 'Local Resident Tax (Juminzei — Year 1 Exempt)'
                    : 'Local Resident Tax (Juminzei 10% + ¥5,000)'}
                </span>
                <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  −
                  {formatCurrency(
                    result.rawRes.residentTax,
                    METADATA.currency,
                    METADATA.symbol,
                    METADATA.decimals
                  )}
                </span>
              </div>

              <div className="py-1.5 border-b border-gray-100 dark:border-slate-800/80 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Employee Shakai Hoken (FY2026 Tokyo Capped)
                  </span>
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
                <div className="pl-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Health Insurance (4.925%, cap ¥1.39M/mo)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.rawRes.employeeHealth, METADATA.currency, METADATA.symbol, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Child Support Levy (0.115%, Apr 2026)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.rawRes.employeeChildLevy, METADATA.currency, METADATA.symbol, 0)}
                    </span>
                  </div>
                  {isAge40To64 && (
                    <div className="flex justify-between">
                      <span>Kaigo Hoken (0.81%, Age 40–64)</span>
                      <span className="tabular-nums">
                        {formatCurrency(result.rawRes.employeeKaigo, METADATA.currency, METADATA.symbol, 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Kosei Nenkin Pension (9.15%, cap ¥650k/mo)</span>
                    <span className="tabular-nums">
                      {formatCurrency(result.rawRes.employeePension, METADATA.currency, METADATA.symbol, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Employment Insurance (0.50%, FY2026)</span>
                    <span className="tabular-nums">
                      {formatCurrency(
                        result.rawRes.employeeEmploymentIns,
                        METADATA.currency,
                        METADATA.symbol,
                        0
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs py-2.5 bg-blue-50/50 dark:bg-blue-950/20 px-3 rounded-xl border border-blue-100 dark:border-blue-900/40">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  = Net Annual Spendable Income (Tedori)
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

              {/* Employer Payroll Cost (Separate from Employee Deduction Waterfall) */}
              {result.annualEmployerSocial > 0 && (
                <div className="pt-3 border-t border-dashed border-gray-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        Employer Shakai Hoken &amp; Labor Insurance (Tokyo Office)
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
                  <div className="pl-5 text-[11px] text-slate-400 dark:text-slate-500">
                    Includes employer Health (4.925%), Child Levy (0.115%)
                    {isAge40To64 ? ', Kaigo (0.81%)' : ''}, Pension (9.15%), Child-Rearing (0.36%), Employment Ins (0.85%), and Workers&apos; Comp (0.30% office).
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100 pt-1">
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

          {/* Statutory Tax Bracket Audit */}
          {result.audits && result.audits.length > 0 && (
            <div className="bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Statutory NTA National Tax Bracket Audit (Shotokuzei)
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  +2.1% Reconstruction Surtax:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {formatCurrency(
                      result.rawRes.reconstructionSurtax,
                      METADATA.currency,
                      METADATA.symbol,
                      0
                    )}
                  </strong>
                </span>
              </div>
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="min-w-[580px] w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 pr-2">Tier</th>
                      <th className="py-2 px-2">NTA Taxable Income Bracket</th>
                      <th className="py-2 px-2">Rate</th>
                      <th className="py-2 px-2">Taxable in Tier</th>
                      <th className="py-2 pl-2 text-right">Base Tax in Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                    {result.audits.map((a: TaxBracketAudit, idx: number) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40"
                      >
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
              const r = calculateJapanTax(candGross, {
                idecoAnnual: parsedPreTax,
                isAge40To64,
                isFirstYearInJapan,
              });
              const tot = r.incomeTax + r.socialInsurance + r.effectiveIdeco;
              return {
                annualNet: Math.max(0, candGross - tot),
                annualIncomeTax: r.incomeTax,
                annualEmployeeSocial: r.socialInsurance,
                annualTotalDeductions: tot,
                annualEmployerCost: candGross + r.employerSocialInsurance,
              };
            }}
            onApplyRequiredGross={(reqAnnual) => {
              const perPeriod = Math.round(reqAnnual / periodsPerYear);
              setInputWarning('');
              setGrossSalaryInput(String(perPeriod));
            }}
          />

          {/* Statutory Exclusions Note */}
          {METADATA.knownExclusions && METADATA.knownExclusions.length > 0 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                <span>Statutory Scope Limitations &amp; Exclusions:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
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
              <strong>Local Browser Calculation:</strong> All Japan tax and Shakai Hoken calculations run directly in your browser without sending your salary inputs to KivaroTools servers.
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
              Enter Gross Salary (JPY) to Compute 2026 Net Take-Home Pay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your gross compensation above or tap a quick JPY preset to view 2026 NTA income tax, 10% Juminzei resident tax, capped Tokyo Shakai Hoken, iDeCo tax savings, reverse net-to-gross salary, and total employer cost.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Runs locally in your browser · Zero signup required</span>
          </div>
        </div>
      )}
    </div>
  );
}