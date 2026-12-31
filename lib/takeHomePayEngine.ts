/**
 * Enterprise Global Take-Home Pay, Tax & Employer Cost Engine
 * 100% deterministic, zero-dependency, client-side TypeScript engine supporting
 * all 249 ISO 3166-1 alpha-2 countries/territories, flat & progressive custom tax brackets,
 * reverse Net-to-Gross goal solving, PTO/holiday adjustment, overtime, 13th-month pay,
 * employer CTC modeling, side-by-side offer comparison, and RFC-4180 CWE-1236 safe CSV export.
 */

export type PayFrequency =
    | 'hourly'
    | 'daily'
    | 'weekly'
    | 'biweekly'
    | 'semimonthly'
    | 'monthly'
    | 'quarterly'
    | 'annual';

export type CalculationMode = 'gross-to-net' | 'net-to-gross';
export type TaxModel = 'flat' | 'progressive';
export type DeductionValueType = 'percent' | 'fixed-monthly' | 'fixed-annual';

export interface CustomTaxBracket {
    id: string;
    /** Lower bound of annual taxable income (inclusive) */
    min: number;
    /** Upper bound of annual taxable income (null = no upper limit) */
    max: number | null;
    /** Marginal tax rate in percent (0–100) */
    rate: number;
}

export interface CustomDeductionItem {
    id: string;
    label: string;
    value: number;
    type: DeductionValueType;
    category: 'pre-tax' | 'post-tax';
}

export interface CustomSalaryInput {
    /** ISO 3166-1 alpha-2 country code */
    countryCode: string;
    /** Display country name (used in CSV/summary) */
    countryName: string;
    /** ISO 4217 currency code */
    currency: string;
    /** Currency symbol */
    symbol: string;
    /** Forward Gross->Net or Reverse Net->Gross solver */
    mode: CalculationMode;
    /** Entered salary amount (Gross in gross-to-net mode, or Target Net in net-to-gross mode) */
    amount: number;
    /** Pay frequency of the entered amount */
    frequency: PayFrequency;

    /** Work schedule & PTO/holiday parameters */
    hoursPerWeek: number;
    daysPerWeek: number;
    holidaysPerYear: number;
    vacationDaysPerYear: number;
    /** When true, hourly/daily inputs deduct holidays & vacation days from working days */
    adjustForTimeOff: boolean;

    /** Extra compensation */
    annualBonus: number;
    /** Extra monthly salaries (e.g. 1 for 13th-month salary, 0 for standard 12 months) */
    extraPayMonths: number;
    overtimeHoursPerWeek: number;
    overtimeMultiplier: number;

    /** Income tax configuration */
    taxModel: TaxModel;
    /** Flat income tax rate (%) when taxModel === 'flat' */
    flatTaxRate: number;
    /** Custom progressive brackets when taxModel === 'progressive' */
    progressiveBrackets: CustomTaxBracket[];
    /** Annual tax-free personal allowance / standard deduction */
    taxFreeAllowance: number;
    /** Annual direct tax credit / rebate subtracted after tax is computed */
    annualTaxRebate: number;

    /** Employee social security / payroll contribution */
    employeeSocialRate: number;
    /** Optional annual wage cap for employee social security (0 or null = uncapped) */
    employeeSocialCap: number | null;

    /** Custom pre-tax and post-tax deductions */
    deductions: CustomDeductionItem[];

    /** Employer-side payroll cost (CTC) */
    employerSocialRate: number;
    employerSocialCap: number | null;
    employerPensionRate: number;
    employerFixedBenefitsAnnual: number;
}

export interface PeriodBreakdown {
    hourly: number;
    daily: number;
    weekly: number;
    biweekly: number;
    semimonthly: number;
    monthly: number;
    quarterly: number;
    annual: number;
}

export interface ProgressiveBracketResult {
    id: string;
    label: string;
    min: number;
    max: number | null;
    rate: number;
    taxableAmount: number;
    taxAmount: number;
}

export interface DeductionLineResult {
    id: string;
    label: string;
    category: 'pre-tax' | 'post-tax';
    annualAmount: number;
    monthlyAmount: number;
}

export interface CustomSalaryResult {
    mode: CalculationMode;
    countryCode: string;
    countryName: string;
    currency: string;
    symbol: string;
    /** Annual base contractual salary (excluding bonus/overtime/extra months) */
    annualBaseGross: number;
    /** Annual extra compensation (bonus + 13th-month + overtime) */
    annualBonus: number;
    annualExtraMonthPay: number;
    annualOvertimePay: number;
    /** Total annual gross compensation */
    annualTotalGross: number;
    /** Annual pre-tax deductions total */
    annualPreTaxDeductions: number;
    /** Annual taxable income after pre-tax deductions & tax-free allowance */
    annualTaxableIncome: number;
    /** Annual income tax before rebate */
    annualGrossIncomeTax: number;
    /** Annual income tax after rebate (floored at 0) */
    annualIncomeTax: number;
    /** Annual employee social security / payroll tax */
    annualEmployeeSocial: number;
    /** Annual post-tax deductions total */
    annualPostTaxDeductions: number;
    /** Total annual employee deductions (pre-tax + income tax + social + post-tax) */
    annualTotalDeductions: number;
    /** Annual net take-home pay */
    annualNet: number;

    /** Employer-side payroll cost breakdown */
    annualEmployerSocial: number;
    annualEmployerPension: number;
    annualEmployerFixedBenefits: number;
    annualEmployerTotalExtras: number;
    annualEmployerCost: number;
    employerBurdenPercent: number;

    /** Key rates */
    effectiveTaxRate: number;
    effectiveTotalDeductionRate: number;
    marginalTaxRate: number;
    netRetentionPercent: number;

    /** Detailed breakdowns */
    grossByPeriod: PeriodBreakdown;
    netByPeriod: PeriodBreakdown;
    /** Holidays & vacation adjusted net/gross equivalents (Calculator.net parity) */
    adjustedGrossByPeriod: PeriodBreakdown;
    adjustedNetByPeriod: PeriodBreakdown;
    bracketBreakdown: ProgressiveBracketResult[];
    deductionLines: DeductionLineResult[];

    /** Reverse solver metadata */
    solverTargetAnnualNet?: number;
    solverError?: number;
    solverConverged?: boolean;

    /** Sanitization warnings (e.g. negative values clamped to 0) */
    warnings: string[];
}

export interface SalaryComparisonDelta {
    annualNetDiff: number;
    monthlyNetDiff: number;
    annualGrossDiff: number;
    annualTaxDiff: number;
    annualEmployerCostDiff: number;
    effectiveTaxRateDiff: number;
    netPercentChange: number;
    higherNetOffer: 'A' | 'B' | 'TIE';
}

export const DEFAULT_PROGRESSIVE_BRACKETS: CustomTaxBracket[] = [
    { id: 'slab-1', min: 0, max: 15000, rate: 0 },
    { id: 'slab-2', min: 15000, max: 45000, rate: 15 },
    { id: 'slab-3', min: 45000, max: 100000, rate: 25 },
    { id: 'slab-4', min: 100000, max: null, rate: 32 },
];

export const PAY_FREQUENCY_LABELS: Record<PayFrequency, string> = {
    hourly: 'Hourly',
    daily: 'Daily',
    weekly: 'Weekly',
    biweekly: 'Bi-Weekly (26/yr)',
    semimonthly: 'Semi-Monthly (24/yr)',
    monthly: 'Monthly (12/yr)',
    quarterly: 'Quarterly (4/yr)',
    annual: 'Annual (1/yr)',
};

function clampNumber(val: number, min: number, max: number, label: string, warnings: string[]): number {
    if (!Number.isFinite(val)) {
        warnings.push(`${label} was invalid and reset to ${min}.`);
        return min;
    }
    if (val < min) {
        warnings.push(`${label} cannot be negative and was clamped to ${min}.`);
        return min;
    }
    if (val > max) {
        warnings.push(`${label} exceeded maximum (${max}) and was clamped.`);
        return max;
    }
    return val;
}

export function getWorkMetrics(
    hoursPerWeek: number,
    daysPerWeek: number,
    holidaysPerYear: number,
    vacationDaysPerYear: number
) {
    const safeHoursPerWeek = Math.max(1, Math.min(168, Number.isFinite(hoursPerWeek) ? hoursPerWeek : 40));
    const safeDaysPerWeek = Math.max(1, Math.min(7, Number.isFinite(daysPerWeek) ? daysPerWeek : 5));
    const hoursPerDay = safeHoursPerWeek / safeDaysPerWeek;
    const unadjustedDaysPerYear = safeDaysPerWeek * 52;
    const unadjustedHoursPerYear = safeHoursPerWeek * 52;
    const totalTimeOffDays = Math.max(
        0,
        Math.min(unadjustedDaysPerYear - 1, (holidaysPerYear || 0) + (vacationDaysPerYear || 0))
    );
    const adjustedDaysPerYear = Math.max(1, unadjustedDaysPerYear - totalTimeOffDays);
    const adjustedHoursPerYear = adjustedDaysPerYear * hoursPerDay;

    return {
        safeHoursPerWeek,
        safeDaysPerWeek,
        hoursPerDay,
        unadjustedDaysPerYear,
        unadjustedHoursPerYear,
        adjustedDaysPerYear,
        adjustedHoursPerYear,
        adjustmentFactor: adjustedDaysPerYear / unadjustedDaysPerYear,
    };
}

export function annualizeAmount(
    amount: number,
    frequency: PayFrequency,
    hoursPerWeek: number,
    daysPerWeek: number,
    holidaysPerYear: number,
    vacationDaysPerYear: number,
    adjustForTimeOff: boolean
): number {
    const m = getWorkMetrics(hoursPerWeek, daysPerWeek, holidaysPerYear, vacationDaysPerYear);
    const workingHours = adjustForTimeOff ? m.adjustedHoursPerYear : m.unadjustedHoursPerYear;
    const workingDays = adjustForTimeOff ? m.adjustedDaysPerYear : m.unadjustedDaysPerYear;

    switch (frequency) {
        case 'hourly':
            return amount * workingHours;
        case 'daily':
            return amount * workingDays;
        case 'weekly':
            return amount * (adjustForTimeOff ? workingDays / m.safeDaysPerWeek : 52);
        case 'biweekly':
            return amount * 26;
        case 'semimonthly':
            return amount * 24;
        case 'monthly':
            return amount * 12;
        case 'quarterly':
            return amount * 4;
        case 'annual':
            return amount;
    }
}

export function splitAnnualToPeriods(
    annualAmount: number,
    hoursPerWeek: number,
    daysPerWeek: number,
    holidaysPerYear: number,
    vacationDaysPerYear: number,
    useAdjustedWorkDays: boolean
): PeriodBreakdown {
    const m = getWorkMetrics(hoursPerWeek, daysPerWeek, holidaysPerYear, vacationDaysPerYear);
    const divHours = useAdjustedWorkDays ? m.adjustedHoursPerYear : m.unadjustedHoursPerYear;
    const divDays = useAdjustedWorkDays ? m.adjustedDaysPerYear : m.unadjustedDaysPerYear;
    const divWeeks = useAdjustedWorkDays ? m.adjustedDaysPerYear / m.safeDaysPerWeek : 52;

    return {
        hourly: annualAmount / divHours,
        daily: annualAmount / divDays,
        weekly: annualAmount / divWeeks,
        biweekly: annualAmount / 26,
        semimonthly: annualAmount / 24,
        monthly: annualAmount / 12,
        quarterly: annualAmount / 4,
        annual: annualAmount,
    };
}

function computeProgressiveTax(
    taxableIncome: number,
    brackets: CustomTaxBracket[],
    symbol: string
): { totalTax: number; marginalRate: number; breakdown: ProgressiveBracketResult[] } {
    if (taxableIncome <= 0 || brackets.length === 0) {
        return { totalTax: 0, marginalRate: 0, breakdown: [] };
    }

    const sorted = [...brackets]
        .map((b) => ({
            ...b,
            min: Math.max(0, Number.isFinite(b.min) ? b.min : 0),
            max: b.max !== null && Number.isFinite(b.max) ? Math.max(0, b.max) : null,
            rate: Math.max(0, Math.min(100, Number.isFinite(b.rate) ? b.rate : 0)),
        }))
        .sort((a, b) => a.min - b.min);

    let totalTax = 0;
    let marginalRate = 0;
    const breakdown: ProgressiveBracketResult[] = [];

    for (let i = 0; i < sorted.length; i++) {
        const slab = sorted[i];
        const upper = slab.max === null ? Infinity : Math.max(slab.min, slab.max);
        if (taxableIncome <= slab.min) {
            breakdown.push({
                id: slab.id,
                label:
                    slab.max === null
                        ? `Above ${symbol}${slab.min.toLocaleString('en-US')}`
                        : `${symbol}${slab.min.toLocaleString('en-US')} – ${symbol}${slab.max.toLocaleString('en-US')}`,
                min: slab.min,
                max: slab.max,
                rate: slab.rate,
                taxableAmount: 0,
                taxAmount: 0,
            });
            continue;
        }

        const slice = Math.max(0, Math.min(taxableIncome, upper) - slab.min);
        const tax = slice * (slab.rate / 100);
        totalTax += tax;
        if (slice > 0) {
            marginalRate = slab.rate;
        }

        breakdown.push({
            id: slab.id,
            label:
                slab.max === null
                    ? `Above ${symbol}${slab.min.toLocaleString('en-US')}`
                    : `${symbol}${slab.min.toLocaleString('en-US')} – ${symbol}${slab.max.toLocaleString('en-US')}`,
            min: slab.min,
            max: slab.max,
            rate: slab.rate,
            taxableAmount: slice,
            taxAmount: tax,
        });
    }

    return { totalTax, marginalRate, breakdown };
}

function evaluateForwardFromAnnualBase(
    annualBaseGross: number,
    input: CustomSalaryInput,
    warnings: string[]
): CustomSalaryResult {
    const m = getWorkMetrics(
        input.hoursPerWeek,
        input.daysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear
    );

    const safeBase = Math.max(0, annualBaseGross);
    const annualBonus = clampNumber(input.annualBonus, 0, 1e12, 'Annual bonus', warnings);
    const extraPayMonths = clampNumber(input.extraPayMonths, 0, 12, 'Extra pay months', warnings);
    const overtimeHoursPerWeek = clampNumber(input.overtimeHoursPerWeek, 0, 100, 'Overtime hours/week', warnings);
    const overtimeMultiplier = clampNumber(input.overtimeMultiplier, 1, 5, 'Overtime multiplier', warnings);

    const baseHourlyRate = safeBase / m.unadjustedHoursPerYear;
    const annualOvertimePay = overtimeHoursPerWeek * baseHourlyRate * overtimeMultiplier * 52;
    const annualExtraMonthPay = (safeBase / 12) * extraPayMonths;
    const annualTotalGross = safeBase + annualBonus + annualExtraMonthPay + annualOvertimePay;

    // Custom pre-tax & post-tax deductions
    let annualPreTaxDeductions = 0;
    let annualPostTaxDeductions = 0;
    const deductionLines: DeductionLineResult[] = [];

    for (const item of input.deductions) {
        const val = Math.max(0, Number.isFinite(item.value) ? item.value : 0);
        let annualAmt = 0;
        if (item.type === 'percent') {
            annualAmt = annualTotalGross * (Math.min(100, val) / 100);
        } else if (item.type === 'fixed-monthly') {
            annualAmt = val * 12;
        } else {
            annualAmt = val;
        }

        if (item.category === 'pre-tax') {
            annualPreTaxDeductions += annualAmt;
        } else {
            annualPostTaxDeductions += annualAmt;
        }

        deductionLines.push({
            id: item.id,
            label: item.label || 'Custom Deduction',
            category: item.category,
            annualAmount: annualAmt,
            monthlyAmount: annualAmt / 12,
        });
    }

    // Cap pre-tax deductions at total gross
    annualPreTaxDeductions = Math.min(annualPreTaxDeductions, annualTotalGross);

    const taxFreeAllowance = clampNumber(input.taxFreeAllowance, 0, 1e12, 'Tax-free allowance', warnings);
    const annualTaxRebate = clampNumber(input.annualTaxRebate, 0, 1e12, 'Annual tax rebate', warnings);

    const annualTaxableIncome = Math.max(0, annualTotalGross - annualPreTaxDeductions - taxFreeAllowance);

    let annualGrossIncomeTax = 0;
    let marginalTaxRate = 0;
    let bracketBreakdown: ProgressiveBracketResult[] = [];

    if (input.taxModel === 'progressive') {
        const prog = computeProgressiveTax(annualTaxableIncome, input.progressiveBrackets, input.symbol);
        annualGrossIncomeTax = prog.totalTax;
        marginalTaxRate = prog.marginalRate;
        bracketBreakdown = prog.breakdown;
    } else {
        const flatRate = clampNumber(input.flatTaxRate, 0, 100, 'Flat income tax rate', warnings);
        annualGrossIncomeTax = annualTaxableIncome * (flatRate / 100);
        marginalTaxRate = annualTaxableIncome > 0 ? flatRate : 0;
        bracketBreakdown = [
            {
                id: 'flat-rate',
                label: `Flat Tax Rate (${flatRate.toFixed(2)}%)`,
                min: 0,
                max: null,
                rate: flatRate,
                taxableAmount: annualTaxableIncome,
                taxAmount: annualGrossIncomeTax,
            },
        ];
    }

    const annualIncomeTax = Math.max(0, annualGrossIncomeTax - annualTaxRebate);

    // Employee Social Security / Payroll Contribution (with optional wage cap)
    const empSocRate = clampNumber(input.employeeSocialRate, 0, 100, 'Employee social rate', warnings);
    const empSocBase =
        input.employeeSocialCap && input.employeeSocialCap > 0
            ? Math.min(annualTotalGross, input.employeeSocialCap)
            : annualTotalGross;
    const annualEmployeeSocial = empSocBase * (empSocRate / 100);

    const annualTotalDeductions =
        annualPreTaxDeductions + annualIncomeTax + annualEmployeeSocial + annualPostTaxDeductions;
    const annualNet = Math.max(0, annualTotalGross - annualTotalDeductions);

    // Employer-side costs (Cost-to-Company)
    const erSocRate = clampNumber(input.employerSocialRate, 0, 100, 'Employer social rate', warnings);
    const erSocBase =
        input.employerSocialCap && input.employerSocialCap > 0
            ? Math.min(annualTotalGross, input.employerSocialCap)
            : annualTotalGross;
    const annualEmployerSocial = erSocBase * (erSocRate / 100);

    const erPensionRate = clampNumber(input.employerPensionRate, 0, 100, 'Employer pension rate', warnings);
    const annualEmployerPension = annualTotalGross * (erPensionRate / 100);
    const annualEmployerFixedBenefits = clampNumber(
        input.employerFixedBenefitsAnnual,
        0,
        1e12,
        'Employer fixed benefits',
        warnings
    );
    const annualEmployerTotalExtras =
        annualEmployerSocial + annualEmployerPension + annualEmployerFixedBenefits;
    const annualEmployerCost = annualTotalGross + annualEmployerTotalExtras;
    const employerBurdenPercent =
        annualTotalGross > 0 ? (annualEmployerTotalExtras / annualTotalGross) * 100 : 0;

    const effectiveTaxRate = annualTotalGross > 0 ? (annualIncomeTax / annualTotalGross) * 100 : 0;
    const effectiveTotalDeductionRate =
        annualTotalGross > 0 ? (annualTotalDeductions / annualTotalGross) * 100 : 0;
    const netRetentionPercent = annualTotalGross > 0 ? (annualNet / annualTotalGross) * 100 : 0;

    const grossByPeriod = splitAnnualToPeriods(
        annualTotalGross,
        m.safeHoursPerWeek,
        m.safeDaysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear,
        false
    );
    const netByPeriod = splitAnnualToPeriods(
        annualNet,
        m.safeHoursPerWeek,
        m.safeDaysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear,
        false
    );

    // Holidays & Vacation adjusted breakdown
    const adjustedAnnualGross = annualTotalGross * m.adjustmentFactor;
    const adjustedAnnualNet = annualNet * m.adjustmentFactor;
    const adjustedGrossByPeriod = splitAnnualToPeriods(
        adjustedAnnualGross,
        m.safeHoursPerWeek,
        m.safeDaysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear,
        false
    );
    const adjustedNetByPeriod = splitAnnualToPeriods(
        adjustedAnnualNet,
        m.safeHoursPerWeek,
        m.safeDaysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear,
        false
    );

    return {
        mode: input.mode,
        countryCode: input.countryCode,
        countryName: input.countryName,
        currency: input.currency,
        symbol: input.symbol,
        annualBaseGross: safeBase,
        annualBonus,
        annualExtraMonthPay,
        annualOvertimePay,
        annualTotalGross,
        annualPreTaxDeductions,
        annualTaxableIncome,
        annualGrossIncomeTax,
        annualIncomeTax,
        annualEmployeeSocial,
        annualPostTaxDeductions,
        annualTotalDeductions,
        annualNet,
        annualEmployerSocial,
        annualEmployerPension,
        annualEmployerFixedBenefits,
        annualEmployerTotalExtras,
        annualEmployerCost,
        employerBurdenPercent,
        effectiveTaxRate,
        effectiveTotalDeductionRate,
        marginalTaxRate,
        netRetentionPercent,
        grossByPeriod,
        netByPeriod,
        adjustedGrossByPeriod,
        adjustedNetByPeriod,
        bracketBreakdown,
        deductionLines,
        warnings,
    };
}

/**
 * Main entry point: calculates Gross-to-Net OR solves Reverse Net-to-Gross
 * using a 60-iteration deterministic binary search solver.
 */
export function calculateCustomSalary(input: CustomSalaryInput): CustomSalaryResult {
    const warnings: string[] = [];
    const safeAmount = clampNumber(input.amount, 0, 1e12, 'Salary amount', warnings);

    if (input.mode === 'gross-to-net') {
        const annualBase = annualizeAmount(
            safeAmount,
            input.frequency,
            input.hoursPerWeek,
            input.daysPerWeek,
            input.holidaysPerYear,
            input.vacationDaysPerYear,
            input.adjustForTimeOff
        );
        return evaluateForwardFromAnnualBase(annualBase, input, warnings);
    }

    // Reverse Net -> Gross Goal Solver (60-iteration bisection)
    const targetAnnualNet = annualizeAmount(
        safeAmount,
        input.frequency,
        input.hoursPerWeek,
        input.daysPerWeek,
        input.holidaysPerYear,
        input.vacationDaysPerYear,
        input.adjustForTimeOff
    );

    if (targetAnnualNet <= 0) {
        const zeroResult = evaluateForwardFromAnnualBase(0, input, warnings);
        return {
            ...zeroResult,
            solverTargetAnnualNet: 0,
            solverError: 0,
            solverConverged: true,
        };
    }

    let low = 0;
    let high = Math.max(targetAnnualNet * 2, 10000);

    // Expand upper bound until net(high) >= targetAnnualNet
    let safetyCounter = 0;
    while (safetyCounter < 40) {
        const probe = evaluateForwardFromAnnualBase(high, input, []);
        if (probe.annualNet >= targetAnnualNet) break;
        high *= 2;
        safetyCounter++;
    }

    // Check if even at massive gross, 100% deductions prevent reaching target
    const maxProbe = evaluateForwardFromAnnualBase(high, input, []);
    if (maxProbe.annualNet < targetAnnualNet) {
        warnings.push(
            'Combined tax and deduction rates are too high to reach the requested target net salary.'
        );
        return {
            ...maxProbe,
            solverTargetAnnualNet: targetAnnualNet,
            solverError: Math.abs(maxProbe.annualNet - targetAnnualNet),
            solverConverged: false,
            warnings,
        };
    }

    // 60-iteration bisection achieves precision well below 0.0001 currency units
    for (let iter = 0; iter < 60; iter++) {
        const mid = (low + high) / 2;
        const midRes = evaluateForwardFromAnnualBase(mid, input, []);
        if (midRes.annualNet < targetAnnualNet) {
            low = mid;
        } else {
            high = mid;
        }
    }

    const finalRes = evaluateForwardFromAnnualBase((low + high) / 2, input, warnings);
    const solverError = Math.abs(finalRes.annualNet - targetAnnualNet);

    return {
        ...finalRes,
        solverTargetAnnualNet: targetAnnualNet,
        solverError,
        solverConverged: solverError < 0.05,
    };
}

/**
 * Compares Offer A vs. Offer B custom salary results.
 */
export function compareCustomSalaries(
    a: CustomSalaryResult,
    b: CustomSalaryResult
): SalaryComparisonDelta {
    const annualNetDiff = b.annualNet - a.annualNet;
    const monthlyNetDiff = b.netByPeriod.monthly - a.netByPeriod.monthly;
    const annualGrossDiff = b.annualTotalGross - a.annualTotalGross;
    const annualTaxDiff = b.annualIncomeTax - a.annualIncomeTax;
    const annualEmployerCostDiff = b.annualEmployerCost - a.annualEmployerCost;
    const effectiveTaxRateDiff = b.effectiveTaxRate - a.effectiveTaxRate;
    const netPercentChange = a.annualNet > 0 ? (annualNetDiff / a.annualNet) * 100 : 0;

    let higherNetOffer: 'A' | 'B' | 'TIE' = 'TIE';
    if (Math.abs(annualNetDiff) >= 0.01) {
        higherNetOffer = annualNetDiff > 0 ? 'B' : 'A';
    }

    return {
        annualNetDiff,
        monthlyNetDiff,
        annualGrossDiff,
        annualTaxDiff,
        annualEmployerCostDiff,
        effectiveTaxRateDiff,
        netPercentChange,
        higherNetOffer,
    };
}

/**
 * Formats currency cleanly with symbol and locale separators.
 */
export function formatCurrencyValue(value: number, symbol: string, decimals = 2): string {
    const safe = Number.isFinite(value) ? value : 0;
    const sign = safe < 0 ? '-' : '';
    const abs = Math.abs(safe);
    const formatted = abs.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
    return `${sign}${symbol}${formatted}`;
}

/**
 * RFC-4180 CSV field sanitizer with CWE-1236 Spreadsheet Formula Injection defense.
 */
export function sanitizeCsvCell(raw: string | number): string {
    const str = String(raw ?? '');
    const trimmed = str.replace(/\r?\n/g, ' ');
    const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
    if (/[",]/.test(neutralized)) {
        return `"${neutralized.replace(/"/g, '""')}"`;
    }
    return neutralized;
}

/**
 * Exports a structured, RFC-4180 + CWE-1236 safe CSV payslip summary.
 */
export function buildCustomSalaryCsv(result: CustomSalaryResult): string {
    const rows: Array<[string, string, string]> = [
        ['Metric', 'Monthly', 'Annual'],
        [
            `Jurisdiction (${result.countryCode})`,
            result.countryName,
            `${result.currency} (${result.symbol})`,
        ],
        [
            'Calculation Mode',
            result.mode === 'gross-to-net' ? 'Gross to Net' : 'Reverse Net to Gross',
            'User-Defined Custom Estimate',
        ],
        [
            'Base Contractual Gross',
            (result.annualBaseGross / 12).toFixed(2),
            result.annualBaseGross.toFixed(2),
        ],
        [
            'Bonus / Extra Months / Overtime',
            ((result.annualBonus + result.annualExtraMonthPay + result.annualOvertimePay) / 12).toFixed(2),
            (result.annualBonus + result.annualExtraMonthPay + result.annualOvertimePay).toFixed(2),
        ],
        [
            'Total Gross Compensation',
            result.grossByPeriod.monthly.toFixed(2),
            result.annualTotalGross.toFixed(2),
        ],
        [
            'Pre-Tax Deductions',
            (result.annualPreTaxDeductions / 12).toFixed(2),
            result.annualPreTaxDeductions.toFixed(2),
        ],
        [
            'Taxable Income',
            (result.annualTaxableIncome / 12).toFixed(2),
            result.annualTaxableIncome.toFixed(2),
        ],
        [
            'Income Tax',
            (result.annualIncomeTax / 12).toFixed(2),
            result.annualIncomeTax.toFixed(2),
        ],
        [
            'Employee Social Contributions',
            (result.annualEmployeeSocial / 12).toFixed(2),
            result.annualEmployeeSocial.toFixed(2),
        ],
        [
            'Post-Tax Deductions',
            (result.annualPostTaxDeductions / 12).toFixed(2),
            result.annualPostTaxDeductions.toFixed(2),
        ],
        [
            'Total Deductions',
            (result.annualTotalDeductions / 12).toFixed(2),
            result.annualTotalDeductions.toFixed(2),
        ],
        [
            'Net Take-Home Pay',
            result.netByPeriod.monthly.toFixed(2),
            result.annualNet.toFixed(2),
        ],
        [
            'Employer Payroll Extras',
            (result.annualEmployerTotalExtras / 12).toFixed(2),
            result.annualEmployerTotalExtras.toFixed(2),
        ],
        [
            'Total Employer Cost (CTC)',
            (result.annualEmployerCost / 12).toFixed(2),
            result.annualEmployerCost.toFixed(2),
        ],
        [
            'Effective Income Tax Rate (%)',
            `${result.effectiveTaxRate.toFixed(2)}%`,
            `Marginal: ${result.marginalTaxRate.toFixed(2)}%`,
        ],
        [
            'Net Retention (%)',
            `${result.netRetentionPercent.toFixed(2)}%`,
            `Employer Burden: +${result.employerBurdenPercent.toFixed(2)}%`,
        ],
    ];

    return rows.map((r) => r.map(sanitizeCsvCell).join(',')).join('\r\n');
}