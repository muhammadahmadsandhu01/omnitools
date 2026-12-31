/**
 * South Africa Provisional Tax (IRP6) Enterprise Calculation Engine — 2026/27 & 2025/26 SARS Tax Years
 * Pure TypeScript module (zero React/DOM dependencies, 100% client-side deterministic math).
 *
 * Supported Statutory Domains:
 * 1. Multi-Year SARS Tables: 2026/27 (Budget 2026) and 2025/26 (prior year reconciliation)
 * 2. Multi-Entity Regimes: Natural Person (Individual), Small Business Corporation (SBC Sec 12E), Standard Company (27% CIT)
 * 3. Income Exemptions & Inclusions: Section 10(1)(i) Local Interest Exemption, CGT Annual Exclusion & 40%/80% Inclusion
 * 4. Statutory Deductions & Credits: Section 11F RA Cap (27.5% up to R430,000 / R350,000), Section 6A MTC, Section 6B AMTC
 * 5. IRP6 Schedule & Penalty Engine: Period 1, Period 2, Voluntary Period 3 Top-Up, Paragraph 20 (20%) Underestimation Penalty,
 *    Paragraph 27 (10%) Late Payment Penalty with Paragraph 20(2B) Statutory Offset, and Section 89quat Underpayment Interest.
 */

export type TaxYearKey = '2026-27' | '2025-26';
export type EntityType = 'individual' | 'sbc' | 'company';
export type AgeGroup = 'under65' | '65to74' | '75plus';

export type ProvisionalTaxPresetId =
    | 'consultant_solo'
    | 'hybrid_salary_side_hustle'
    | 'high_earner_director'
    | 'underestimation_risk_demo'
    | 'sbc_pty_ltd';

export interface TaxBracket {
    min: number;
    max: number;
    baseTax: number;
    rate: number;
}

export interface SarsTaxYearConfig {
    key: TaxYearKey;
    id: string;
    label: string;
    shortLabel: string;
    taxYearStart: string;
    taxYearEnd: string;
    period1DueDate: string;
    period2DueDate: string;
    period3DueDate: string;
    individualBrackets: TaxBracket[];
    sbcBrackets: TaxBracket[];
    standardCompanyRate: number;
    rebates: {
        primary: number;
        secondary: number;
        tertiary: number;
    };
    medicalCreditsMonthly: {
        mainMember: number;
        firstDependant: number;
        additionalDependant: number;
    };
    section11F: {
        rate: number;
        annualCap: number;
    };
    localInterestExemption: {
        under65: number;
        age65Plus: number;
    };
    cgt: {
        individualAnnualExclusion: number;
        individualInclusionRate: number;
        corporateInclusionRate: number;
    };
    paragraph20Threshold: number;
    basicAmountEscalationRate: number;
    section89QuatIndividualThreshold: number;
    section89QuatCompanyThreshold: number;
}

export const SARS_TAX_YEARS: Record<TaxYearKey, SarsTaxYearConfig> = {
    '2026-27': {
        key: '2026-27',
        id: 'ZA-SARS-IRP6-2026-27',
        label: '2026/27 Tax Year (1 Mar 2026 – 28 Feb 2027)',
        shortLabel: '2026/27 (Current)',
        taxYearStart: '2026-03-01',
        taxYearEnd: '2027-02-28',
        period1DueDate: '31 August 2026',
        period2DueDate: '26 February 2027',
        period3DueDate: '30 September 2027',
        individualBrackets: [
            { min: 0, max: 245_100, baseTax: 0, rate: 0.18 },
            { min: 245_100, max: 383_100, baseTax: 44_118, rate: 0.26 },
            { min: 383_100, max: 530_200, baseTax: 79_998, rate: 0.31 },
            { min: 530_200, max: 695_800, baseTax: 125_599, rate: 0.36 },
            { min: 695_800, max: 887_000, baseTax: 185_215, rate: 0.39 },
            { min: 887_000, max: 1_878_600, baseTax: 259_783, rate: 0.41 },
            { min: 1_878_600, max: Number.POSITIVE_INFINITY, baseTax: 666_339, rate: 0.45 },
        ],
        sbcBrackets: [
            { min: 0, max: 99_000, baseTax: 0, rate: 0.0 },
            { min: 99_000, max: 365_000, baseTax: 0, rate: 0.07 },
            { min: 365_000, max: 550_000, baseTax: 18_620, rate: 0.21 },
            { min: 550_000, max: Number.POSITIVE_INFINITY, baseTax: 57_470, rate: 0.27 },
        ],
        standardCompanyRate: 0.27,
        rebates: {
            primary: 17_820,
            secondary: 9_765,
            tertiary: 3_249,
        },
        medicalCreditsMonthly: {
            mainMember: 376,
            firstDependant: 376,
            additionalDependant: 254,
        },
        section11F: {
            rate: 0.275,
            annualCap: 430_000,
        },
        localInterestExemption: {
            under65: 23_800,
            age65Plus: 34_500,
        },
        cgt: {
            individualAnnualExclusion: 50_000,
            individualInclusionRate: 0.4,
            corporateInclusionRate: 0.8,
        },
        paragraph20Threshold: 1_000_000,
        basicAmountEscalationRate: 0.08,
        section89QuatIndividualThreshold: 50_000,
        section89QuatCompanyThreshold: 20_000,
    },
    '2025-26': {
        key: '2025-26',
        id: 'ZA-SARS-IRP6-2025-26',
        label: '2025/26 Tax Year (1 Mar 2025 – 28 Feb 2026)',
        shortLabel: '2025/26 (Prior Year)',
        taxYearStart: '2025-03-01',
        taxYearEnd: '2026-02-28',
        period1DueDate: '29 August 2025',
        period2DueDate: '27 February 2026',
        period3DueDate: '30 September 2026',
        individualBrackets: [
            { min: 0, max: 237_100, baseTax: 0, rate: 0.18 },
            { min: 237_100, max: 370_500, baseTax: 42_678, rate: 0.26 },
            { min: 370_500, max: 512_800, baseTax: 77_362, rate: 0.31 },
            { min: 512_800, max: 673_000, baseTax: 121_475, rate: 0.36 },
            { min: 673_000, max: 857_900, baseTax: 179_147, rate: 0.39 },
            { min: 857_900, max: 1_817_000, baseTax: 251_258, rate: 0.41 },
            { min: 1_817_000, max: Number.POSITIVE_INFINITY, baseTax: 644_489, rate: 0.45 },
        ],
        sbcBrackets: [
            { min: 0, max: 95_750, baseTax: 0, rate: 0.0 },
            { min: 95_750, max: 365_000, baseTax: 0, rate: 0.07 },
            { min: 365_000, max: 550_000, baseTax: 18_847.5, rate: 0.21 },
            { min: 550_000, max: Number.POSITIVE_INFINITY, baseTax: 57_697.5, rate: 0.27 },
        ],
        standardCompanyRate: 0.27,
        rebates: {
            primary: 17_235,
            secondary: 9_444,
            tertiary: 3_145,
        },
        medicalCreditsMonthly: {
            mainMember: 364,
            firstDependant: 364,
            additionalDependant: 246,
        },
        section11F: {
            rate: 0.275,
            annualCap: 350_000,
        },
        localInterestExemption: {
            under65: 23_800,
            age65Plus: 34_500,
        },
        cgt: {
            individualAnnualExclusion: 40_000,
            individualInclusionRate: 0.4,
            corporateInclusionRate: 0.8,
        },
        paragraph20Threshold: 1_000_000,
        basicAmountEscalationRate: 0.08,
        section89QuatIndividualThreshold: 50_000,
        section89QuatCompanyThreshold: 20_000,
    },
};

export interface ProvisionalTaxInput {
    taxYear: TaxYearKey;
    entityType: EntityType;
    ageGroup: AgeGroup;
    /** Estimated annual non-PAYE / business / rental / consulting revenue */
    estimatedNonPayeIncome: number;
    /** Deductible operating/business expenses */
    deductibleBusinessExpenses: number;
    /** Annual salaried remuneration subject to PAYE (individuals only) */
    annualSalaryRemuneration: number;
    /** South African local interest earned (Section 10(1)(i) applies to individuals) */
    localInterestIncome: number;
    /** Foreign interest earned (100% taxable, no local exemption) */
    foreignInterestIncome: number;
    /** Net capital gain realized during the year before annual exclusion & inclusion rate */
    grossCapitalGain: number;
    /** Annual Retirement Annuity / Pension / Provident contributions (individuals only) */
    retirementContributions: number;
    /** Total medical aid beneficiaries (0 = none, 1 = main member, 2 = main + 1 dep, etc.) */
    medicalAidMembers: number;
    /** Annual medical aid scheme contributions paid (for Section 6B AMTC) */
    annualMedicalAidContributions: number;
    /** Qualifying out-of-pocket medical expenses not reimbursed by scheme (for Section 6B AMTC) */
    qualifyingOutOfPocketMedical: number;
    /** Disability recognised by SARS (ITR-DD) — unlocks 33.3% Section 6B rate with no 7.5% floor */
    hasDisability: boolean;
    /** PAYE withheld by employer during Period 1 (1 Mar – 31 Aug) */
    payePaidPeriod1: number;
    /** Total PAYE withheld by employer for the full tax year (1 Mar – 28 Feb) */
    payePaidFullYear: number;
    /** Allowable foreign tax credits (Section 6quat) for full year */
    foreignTaxCredits: number;
    /** Override for 1st provisional payment actually paid (null = calculated Period 1 due) */
    actualPeriod1PaidOverride: number | null;
    /** Latest assessed taxable income from SARS ITA34 (Basic Amount) */
    basicAmountBase: number;
    /** Number of 8% escalation years if last assessment is older than 18 months */
    basicAmountEscalationYears: number;
    /** Optional: Actual final taxable income on ITR12/ITR14 for Paragraph 20 & Period 3 simulation */
    simulatedActualTaxableIncome: number | null;
    /** Optional: Override for 2nd provisional estimate declared on IRP6 */
    declaredSecondEstimateOverride: number | null;
    /** Optional: Was the 2nd IRP6 payment made late? (triggers 10% Paragraph 27 penalty, offset against Para 20(2B)) */
    isSecondPaymentLate: boolean;
    /** Estimated months after 30 September effective date if top-up is unpaid (for Section 89quat interest) */
    monthsUnpaidAfterEffectiveDate: number;
    /** Configurable SARS prescribed Section 89quat interest rate (% p.a., e.g. 11.25) */
    section89QuatAnnualRatePercent: number;
}

export interface BracketBreakdownRow {
    rangeLabel: string;
    ratePercent: number;
    taxableInBracket: number;
    taxInBracket: number;
}

export interface UnderestimationPenaltyResult {
    tier: 'tier1_up_to_1m' | 'tier2_above_1m';
    actualTaxableIncome: number;
    declaredSecondEstimate: number;
    effectiveBasicAmount: number;
    requiredSafeHarborIncome: number;
    safeHarborRuleLabel: string;
    isAtRisk: boolean;
    safeHarborNormalTax: number;
    totalTaxPaidByPeriod2: number;
    penaltyBaseShortfall: number;
    grossParagraph20Penalty: number;
    paragraph27LatePaymentPenalty: number;
    netParagraph20PenaltyAfter20_2B: number;
    finalActualTaxLiability: number;
    recommendedPeriod3TopUp: number;
    section89QuatInterestTriggered: boolean;
    estimatedSection89QuatInterest: number;
}

export interface EntityComparisonSummary {
    individualTax: number;
    sbcTax: number;
    standardCompanyTax: number;
    sbcSavingsVsStandardCompany: number;
}

export interface ProvisionalTaxResult {
    rulesetId: string;
    taxYearLabel: string;
    entityType: EntityType;
    grossCombinedIncome: number;
    exemptLocalInterest: number;
    taxableLocalInterest: number;
    taxableCapitalGainIncluded: number;
    netIncomeBeforeRetirement: number;
    maxAllowableRetirementDeduction: number;
    allowableRetirementDeduction: number;
    excessRetirementCarryForward: number;
    estimatedTaxableIncome: number;
    grossNormalTaxBeforeRebates: number;
    ageRebate: number;
    section6AMedicalCredit: number;
    section6BAdditionalMedicalCredit: number;
    totalMedicalCredits: number;
    netAnnualNormalTax: number;
    marginalTaxRatePercent: number;
    effectiveTaxRatePercent: number;
    bracketBreakdown: BracketBreakdownRow[];
    effectiveBasicAmount: number;
    isBelowBasicAmount: boolean;
    period1HalfYearTax: number;
    period1Payable: number;
    period1EffectivePaid: number;
    period2Payable: number;
    totalProvisionalCashDue: number;
    totalTaxRemitted: number;
    recommendedMonthlyTaxReserve: number;
    penaltySimulation: UnderestimationPenaltyResult;
    entityComparison: EntityComparisonSummary;
}

function clampNonNegative(value: number): number {
    if (!Number.isFinite(value) || Number.isNaN(value)) return 0;
    return Math.max(0, value);
}

function roundCurrency(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getAgeRebate(ageGroup: AgeGroup, config: SarsTaxYearConfig): number {
    const { primary, secondary, tertiary } = config.rebates;
    if (ageGroup === '75plus') return primary + secondary + tertiary;
    if (ageGroup === '65to74') return primary + secondary;
    return primary;
}

export function getSection6AMedicalCredit(members: number, config: SarsTaxYearConfig): number {
    const count = Math.floor(clampNonNegative(members));
    if (count <= 0) return 0;
    const { mainMember, firstDependant, additionalDependant } = config.medicalCreditsMonthly;
    let monthly = mainMember;
    if (count >= 2) monthly += firstDependant;
    if (count > 2) monthly += (count - 2) * additionalDependant;
    return monthly * 12;
}

export function calculateSection6BAMTC(params: {
    ageGroup: AgeGroup;
    hasDisability: boolean;
    annualMedicalContributions: number;
    qualifyingOutOfPocket: number;
    section6AAnnualCredit: number;
    taxableIncome: number;
}): number {
    const contributions = clampNonNegative(params.annualMedicalContributions);
    const outOfPocket = clampNonNegative(params.qualifyingOutOfPocket);
    const mtc = clampNonNegative(params.section6AAnnualCredit);
    const taxable = clampNonNegative(params.taxableIncome);

    if (contributions === 0 && outOfPocket === 0) return 0;

    const isSeniorOrDisabled = params.ageGroup !== 'under65' || params.hasDisability;
    if (isSeniorOrDisabled) {
        // 33.3% of excess contributions above 3x MTC + 33.3% of qualifying out-of-pocket expenses (no 7.5% floor)
        const excessContrib = Math.max(0, contributions - 3 * mtc);
        return roundCurrency((excessContrib + outOfPocket) * (1 / 3));
    }

    // Under 65 without disability: 25% of [(excess contrib above 4x MTC + out-of-pocket) - 7.5% of taxable income]
    const excessContrib = Math.max(0, contributions - 4 * mtc);
    const aboveFloor = Math.max(0, excessContrib + outOfPocket - 0.075 * taxable);
    return roundCurrency(aboveFloor * 0.25);
}

export function calculateTaxFromBrackets(
    taxableIncome: number,
    brackets: TaxBracket[]
): { grossTax: number; marginalRate: number; breakdown: BracketBreakdownRow[] } {
    const income = clampNonNegative(taxableIncome);
    let marginalRate = brackets[0].rate;
    let grossTax = 0;
    const breakdown: BracketBreakdownRow[] = [];

    for (const bracket of brackets) {
        const upper = Number.isFinite(bracket.max) ? bracket.max : income;
        const taxableInBracket = Math.max(0, Math.min(income, upper) - bracket.min);
        const taxInBracket = roundCurrency(taxableInBracket * bracket.rate);

        if (income > bracket.min) {
            marginalRate = bracket.rate;
        }

        const rangeLabel = Number.isFinite(bracket.max)
            ? `R${(bracket.min === 0 ? 1 : bracket.min + 1).toLocaleString('en-ZA')} – R${bracket.max.toLocaleString('en-ZA')}`
            : `R${(bracket.min + 1).toLocaleString('en-ZA')}+`;

        breakdown.push({
            rangeLabel,
            ratePercent: Math.round(bracket.rate * 100),
            taxableInBracket: roundCurrency(taxableInBracket),
            taxInBracket,
        });

        if (income > bracket.min && income <= bracket.max) {
            grossTax = bracket.baseTax + (income - bracket.min) * bracket.rate;
        }
    }

    return {
        grossTax: roundCurrency(grossTax),
        marginalRate,
        breakdown,
    };
}

export function calculateEntityNormalTax(params: {
    taxableIncome: number;
    entityType: EntityType;
    ageGroup: AgeGroup;
    medicalAidMembers: number;
    annualMedicalContributions: number;
    qualifyingOutOfPocket: number;
    hasDisability: boolean;
    config: SarsTaxYearConfig;
}): {
    grossTax: number;
    ageRebate: number;
    section6A: number;
    section6B: number;
    netTax: number;
    marginalRate: number;
    breakdown: BracketBreakdownRow[];
} {
    const income = clampNonNegative(params.taxableIncome);

    if (params.entityType === 'company') {
        const tax = roundCurrency(income * params.config.standardCompanyRate);
        return {
            grossTax: tax,
            ageRebate: 0,
            section6A: 0,
            section6B: 0,
            netTax: tax,
            marginalRate: params.config.standardCompanyRate,
            breakdown: [
                {
                    rangeLabel: 'All Taxable Income (Standard CIT)',
                    ratePercent: Math.round(params.config.standardCompanyRate * 100),
                    taxableInBracket: roundCurrency(income),
                    taxInBracket: tax,
                },
            ],
        };
    }

    if (params.entityType === 'sbc') {
        const { grossTax, marginalRate, breakdown } = calculateTaxFromBrackets(
            income,
            params.config.sbcBrackets
        );
        return {
            grossTax,
            ageRebate: 0,
            section6A: 0,
            section6B: 0,
            netTax: grossTax,
            marginalRate,
            breakdown,
        };
    }

    // Individual (Natural Person)
    const { grossTax, marginalRate, breakdown } = calculateTaxFromBrackets(
        income,
        params.config.individualBrackets
    );
    const ageRebate = getAgeRebate(params.ageGroup, params.config);
    const section6A = getSection6AMedicalCredit(params.medicalAidMembers, params.config);
    const section6B = calculateSection6BAMTC({
        ageGroup: params.ageGroup,
        hasDisability: params.hasDisability,
        annualMedicalContributions: params.annualMedicalContributions,
        qualifyingOutOfPocket: params.qualifyingOutOfPocket,
        section6AAnnualCredit: section6A,
        taxableIncome: income,
    });
    const netTax = roundCurrency(Math.max(0, grossTax - ageRebate - section6A - section6B));

    return {
        grossTax,
        ageRebate,
        section6A,
        section6B,
        netTax,
        marginalRate,
        breakdown,
    };
}

export function calculateEffectiveBasicAmount(
    baseAmount: number,
    escalationYears: number,
    config: SarsTaxYearConfig
): number {
    const cleanBase = clampNonNegative(baseAmount);
    const years = Math.min(10, Math.floor(clampNonNegative(escalationYears)));
    if (cleanBase === 0 || years === 0) return roundCurrency(cleanBase);
    return roundCurrency(cleanBase * (1 + config.basicAmountEscalationRate * years));
}

export function calculateProvisionalTax(rawInput: ProvisionalTaxInput): ProvisionalTaxResult {
    const config = SARS_TAX_YEARS[rawInput.taxYear] ?? SARS_TAX_YEARS['2026-27'];
    const isIndividual = rawInput.entityType === 'individual';

    const estimatedNonPayeIncome = clampNonNegative(rawInput.estimatedNonPayeIncome);
    const deductibleBusinessExpenses = clampNonNegative(rawInput.deductibleBusinessExpenses);
    const annualSalaryRemuneration = isIndividual
        ? clampNonNegative(rawInput.annualSalaryRemuneration)
        : 0;
    const localInterestIncome = clampNonNegative(rawInput.localInterestIncome);
    const foreignInterestIncome = clampNonNegative(rawInput.foreignInterestIncome);
    const grossCapitalGain = clampNonNegative(rawInput.grossCapitalGain);
    const retirementContributions = isIndividual
        ? clampNonNegative(rawInput.retirementContributions)
        : 0;
    const medicalAidMembers = isIndividual ? Math.floor(clampNonNegative(rawInput.medicalAidMembers)) : 0;
    const annualMedicalAidContributions = isIndividual
        ? clampNonNegative(rawInput.annualMedicalAidContributions)
        : 0;
    const qualifyingOutOfPocketMedical = isIndividual
        ? clampNonNegative(rawInput.qualifyingOutOfPocketMedical)
        : 0;
    const payePaidPeriod1 = isIndividual ? clampNonNegative(rawInput.payePaidPeriod1) : 0;
    const payePaidFullYear = isIndividual
        ? Math.max(payePaidPeriod1, clampNonNegative(rawInput.payePaidFullYear))
        : 0;
    const foreignTaxCredits = clampNonNegative(rawInput.foreignTaxCredits);

    // Local interest exemption (Section 10(1)(i)) — individuals only
    const interestCap = isIndividual
        ? rawInput.ageGroup === 'under65'
            ? config.localInterestExemption.under65
            : config.localInterestExemption.age65Plus
        : 0;
    const exemptLocalInterest = roundCurrency(Math.min(localInterestIncome, interestCap));
    const taxableLocalInterest = roundCurrency(Math.max(0, localInterestIncome - exemptLocalInterest));

    // CGT inclusion
    const cgtAfterExclusion = isIndividual
        ? Math.max(0, grossCapitalGain - config.cgt.individualAnnualExclusion)
        : grossCapitalGain;
    const cgtRate = isIndividual
        ? config.cgt.individualInclusionRate
        : config.cgt.corporateInclusionRate;
    const taxableCapitalGainIncluded = roundCurrency(cgtAfterExclusion * cgtRate);

    const grossCombinedIncome = roundCurrency(
        estimatedNonPayeIncome +
        annualSalaryRemuneration +
        localInterestIncome +
        foreignInterestIncome +
        grossCapitalGain
    );

    const netBusinessIncome = Math.max(0, estimatedNonPayeIncome - deductibleBusinessExpenses);
    const netIncomeBeforeRetirement = roundCurrency(
        netBusinessIncome +
        annualSalaryRemuneration +
        taxableLocalInterest +
        foreignInterestIncome +
        taxableCapitalGainIncluded
    );

    // Section 11F RA deduction (individuals only): 27.5% of greater of remuneration or taxable income (excl. CGT) capped at annualCap
    const taxableExcludingCgt = Math.max(0, netIncomeBeforeRetirement - taxableCapitalGainIncluded);
    const section11FBase = Math.max(annualSalaryRemuneration, taxableExcludingCgt);
    const maxAllowableRetirementDeduction = isIndividual
        ? roundCurrency(
            Math.min(
                section11FBase * config.section11F.rate,
                config.section11F.annualCap,
                taxableExcludingCgt
            )
        )
        : 0;
    const allowableRetirementDeduction = roundCurrency(
        Math.min(retirementContributions, maxAllowableRetirementDeduction)
    );
    const excessRetirementCarryForward = roundCurrency(
        Math.max(0, retirementContributions - allowableRetirementDeduction)
    );

    const estimatedTaxableIncome = roundCurrency(
        Math.max(0, netIncomeBeforeRetirement - allowableRetirementDeduction)
    );

    const taxEval = calculateEntityNormalTax({
        taxableIncome: estimatedTaxableIncome,
        entityType: rawInput.entityType,
        ageGroup: rawInput.ageGroup,
        medicalAidMembers,
        annualMedicalContributions: annualMedicalAidContributions,
        qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
        hasDisability: rawInput.hasDisability,
        config,
    });

    const effectiveTaxRatePercent =
        estimatedTaxableIncome > 0
            ? roundCurrency((taxEval.netTax / estimatedTaxableIncome) * 100)
            : 0;

    // Basic amount check
    const effectiveBasicAmount = calculateEffectiveBasicAmount(
        rawInput.basicAmountBase,
        rawInput.basicAmountEscalationYears,
        config
    );
    const isBelowBasicAmount =
        effectiveBasicAmount > 0 && estimatedTaxableIncome < effectiveBasicAmount;

    // Period 1 & Period 2 IRP6 calculations
    const period1HalfYearTax = roundCurrency(taxEval.netTax / 2);
    const period1Payable = roundCurrency(
        Math.max(0, period1HalfYearTax - payePaidPeriod1 - foreignTaxCredits / 2)
    );
    const period1EffectivePaid =
        rawInput.actualPeriod1PaidOverride !== null && Number.isFinite(rawInput.actualPeriod1PaidOverride)
            ? roundCurrency(clampNonNegative(rawInput.actualPeriod1PaidOverride))
            : period1Payable;

    const period2Payable = roundCurrency(
        Math.max(0, taxEval.netTax - payePaidFullYear - period1EffectivePaid - foreignTaxCredits)
    );

    const totalProvisionalCashDue = roundCurrency(period1EffectivePaid + period2Payable);
    const totalTaxRemitted = roundCurrency(
        payePaidFullYear + period1EffectivePaid + period2Payable + foreignTaxCredits
    );
    const recommendedMonthlyTaxReserve = roundCurrency(totalProvisionalCashDue / 12);

    // Paragraph 20 Underestimation Penalty, Paragraph 27 Late Penalty Offset & Section 89quat Interest
    const actualTaxableIncome =
        rawInput.simulatedActualTaxableIncome !== null &&
            Number.isFinite(rawInput.simulatedActualTaxableIncome)
            ? roundCurrency(clampNonNegative(rawInput.simulatedActualTaxableIncome))
            : estimatedTaxableIncome;

    const declaredSecondEstimate =
        rawInput.declaredSecondEstimateOverride !== null &&
            Number.isFinite(rawInput.declaredSecondEstimateOverride)
            ? roundCurrency(clampNonNegative(rawInput.declaredSecondEstimateOverride))
            : estimatedTaxableIncome;

    const declaredAnnualTax = calculateEntityNormalTax({
        taxableIncome: declaredSecondEstimate,
        entityType: rawInput.entityType,
        ageGroup: rawInput.ageGroup,
        medicalAidMembers,
        annualMedicalContributions: annualMedicalAidContributions,
        qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
        hasDisability: rawInput.hasDisability,
        config,
    }).netTax;

    const declaredPeriod2Payable = roundCurrency(
        Math.max(0, declaredAnnualTax - payePaidFullYear - period1EffectivePaid - foreignTaxCredits)
    );
    const totalTaxPaidByPeriod2 = roundCurrency(
        payePaidFullYear + period1EffectivePaid + declaredPeriod2Payable + foreignTaxCredits
    );

    const finalActualTaxLiability = calculateEntityNormalTax({
        taxableIncome: actualTaxableIncome,
        entityType: rawInput.entityType,
        ageGroup: rawInput.ageGroup,
        medicalAidMembers,
        annualMedicalContributions: annualMedicalAidContributions,
        qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
        hasDisability: rawInput.hasDisability,
        config,
    }).netTax;

    const recommendedPeriod3TopUp = roundCurrency(
        Math.max(0, finalActualTaxLiability - totalTaxPaidByPeriod2)
    );

    let tier: 'tier1_up_to_1m' | 'tier2_above_1m';
    let requiredSafeHarborIncome: number;
    let safeHarborRuleLabel: string;
    let isAtRisk = false;
    let safeHarborNormalTax = 0;

    if (actualTaxableIncome <= config.paragraph20Threshold) {
        tier = 'tier1_up_to_1m';
        const ninetyPercentActual = roundCurrency(actualTaxableIncome * 0.9);
        if (effectiveBasicAmount > 0) {
            requiredSafeHarborIncome = Math.min(ninetyPercentActual, effectiveBasicAmount);
            safeHarborRuleLabel = 'Lesser of 90% of actual taxable income or Basic Amount';
            isAtRisk =
                declaredSecondEstimate < ninetyPercentActual &&
                declaredSecondEstimate < effectiveBasicAmount;
            const taxOn90 = calculateEntityNormalTax({
                taxableIncome: ninetyPercentActual,
                entityType: rawInput.entityType,
                ageGroup: rawInput.ageGroup,
                medicalAidMembers,
                annualMedicalContributions: annualMedicalAidContributions,
                qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
                hasDisability: rawInput.hasDisability,
                config,
            }).netTax;
            const taxOnBasic = calculateEntityNormalTax({
                taxableIncome: effectiveBasicAmount,
                entityType: rawInput.entityType,
                ageGroup: rawInput.ageGroup,
                medicalAidMembers,
                annualMedicalContributions: annualMedicalAidContributions,
                qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
                hasDisability: rawInput.hasDisability,
                config,
            }).netTax;
            safeHarborNormalTax = Math.min(taxOn90, taxOnBasic);
        } else {
            requiredSafeHarborIncome = ninetyPercentActual;
            safeHarborRuleLabel = '90% of actual taxable income (no Basic Amount entered)';
            isAtRisk = declaredSecondEstimate < ninetyPercentActual;
            safeHarborNormalTax = calculateEntityNormalTax({
                taxableIncome: ninetyPercentActual,
                entityType: rawInput.entityType,
                ageGroup: rawInput.ageGroup,
                medicalAidMembers,
                annualMedicalContributions: annualMedicalAidContributions,
                qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
                hasDisability: rawInput.hasDisability,
                config,
            }).netTax;
        }
    } else {
        tier = 'tier2_above_1m';
        const eightyPercentActual = roundCurrency(actualTaxableIncome * 0.8);
        requiredSafeHarborIncome = eightyPercentActual;
        safeHarborRuleLabel =
            '80% of actual taxable income (Basic Amount safe harbor does not apply above R1M)';
        isAtRisk = declaredSecondEstimate < eightyPercentActual;
        safeHarborNormalTax = calculateEntityNormalTax({
            taxableIncome: eightyPercentActual,
            entityType: rawInput.entityType,
            ageGroup: rawInput.ageGroup,
            medicalAidMembers,
            annualMedicalContributions: annualMedicalAidContributions,
            qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
            hasDisability: rawInput.hasDisability,
            config,
        }).netTax;
    }

    const penaltyBaseShortfall = isAtRisk
        ? roundCurrency(Math.max(0, safeHarborNormalTax - totalTaxPaidByPeriod2))
        : 0;
    const grossParagraph20Penalty = roundCurrency(penaltyBaseShortfall * 0.2);

    // Paragraph 27 (10% late payment penalty on Period 2) & Paragraph 20(2B) statutory offset
    const paragraph27LatePaymentPenalty = rawInput.isSecondPaymentLate
        ? roundCurrency(declaredPeriod2Payable * 0.1)
        : 0;
    const netParagraph20PenaltyAfter20_2B = roundCurrency(
        Math.max(0, grossParagraph20Penalty - paragraph27LatePaymentPenalty)
    );

    // Section 89quat interest (applies if taxable income exceeds R50k individual / R20k company and shortfall unpaid after 30 Sep)
    const sec89Threshold = isIndividual
        ? config.section89QuatIndividualThreshold
        : config.section89QuatCompanyThreshold;
    const monthsLate = Math.min(60, Math.floor(clampNonNegative(rawInput.monthsUnpaidAfterEffectiveDate)));
    const annualRate = clampNonNegative(rawInput.section89QuatAnnualRatePercent) / 100;
    const section89QuatInterestTriggered =
        actualTaxableIncome > sec89Threshold && recommendedPeriod3TopUp > 0 && monthsLate > 0;
    const estimatedSection89QuatInterest = section89QuatInterestTriggered
        ? roundCurrency(recommendedPeriod3TopUp * annualRate * (monthsLate / 12))
        : 0;

    // Entity structure comparison on the same estimated taxable income
    const indComp = calculateEntityNormalTax({
        taxableIncome: estimatedTaxableIncome,
        entityType: 'individual',
        ageGroup: rawInput.ageGroup,
        medicalAidMembers,
        annualMedicalContributions: annualMedicalAidContributions,
        qualifyingOutOfPocket: qualifyingOutOfPocketMedical,
        hasDisability: rawInput.hasDisability,
        config,
    }).netTax;
    const sbcComp = calculateEntityNormalTax({
        taxableIncome: estimatedTaxableIncome,
        entityType: 'sbc',
        ageGroup: rawInput.ageGroup,
        medicalAidMembers: 0,
        annualMedicalContributions: 0,
        qualifyingOutOfPocket: 0,
        hasDisability: false,
        config,
    }).netTax;
    const citComp = calculateEntityNormalTax({
        taxableIncome: estimatedTaxableIncome,
        entityType: 'company',
        ageGroup: rawInput.ageGroup,
        medicalAidMembers: 0,
        annualMedicalContributions: 0,
        qualifyingOutOfPocket: 0,
        hasDisability: false,
        config,
    }).netTax;

    return {
        rulesetId: config.id,
        taxYearLabel: config.label,
        entityType: rawInput.entityType,
        grossCombinedIncome,
        exemptLocalInterest,
        taxableLocalInterest,
        taxableCapitalGainIncluded,
        netIncomeBeforeRetirement,
        maxAllowableRetirementDeduction,
        allowableRetirementDeduction,
        excessRetirementCarryForward,
        estimatedTaxableIncome,
        grossNormalTaxBeforeRebates: taxEval.grossTax,
        ageRebate: taxEval.ageRebate,
        section6AMedicalCredit: taxEval.section6A,
        section6BAdditionalMedicalCredit: taxEval.section6B,
        totalMedicalCredits: roundCurrency(taxEval.section6A + taxEval.section6B),
        netAnnualNormalTax: taxEval.netTax,
        marginalTaxRatePercent: Math.round(taxEval.marginalRate * 100),
        effectiveTaxRatePercent,
        bracketBreakdown: taxEval.breakdown,
        effectiveBasicAmount,
        isBelowBasicAmount,
        period1HalfYearTax,
        period1Payable,
        period1EffectivePaid,
        period2Payable,
        totalProvisionalCashDue,
        totalTaxRemitted,
        recommendedMonthlyTaxReserve,
        penaltySimulation: {
            tier,
            actualTaxableIncome,
            declaredSecondEstimate,
            effectiveBasicAmount,
            requiredSafeHarborIncome,
            safeHarborRuleLabel,
            isAtRisk,
            safeHarborNormalTax,
            totalTaxPaidByPeriod2,
            penaltyBaseShortfall,
            grossParagraph20Penalty,
            paragraph27LatePaymentPenalty,
            netParagraph20PenaltyAfter20_2B,
            finalActualTaxLiability,
            recommendedPeriod3TopUp,
            section89QuatInterestTriggered,
            estimatedSection89QuatInterest,
        },
        entityComparison: {
            individualTax: indComp,
            sbcTax: sbcComp,
            standardCompanyTax: citComp,
            sbcSavingsVsStandardCompany: roundCurrency(Math.max(0, citComp - sbcComp)),
        },
    };
}

export function getProvisionalTaxPreset(id: ProvisionalTaxPresetId): ProvisionalTaxInput {
    const base: ProvisionalTaxInput = {
        taxYear: '2026-27',
        entityType: 'individual',
        ageGroup: 'under65',
        estimatedNonPayeIncome: 960_000,
        deductibleBusinessExpenses: 120_000,
        annualSalaryRemuneration: 0,
        localInterestIncome: 30_000,
        foreignInterestIncome: 0,
        grossCapitalGain: 0,
        retirementContributions: 90_000,
        medicalAidMembers: 2,
        annualMedicalAidContributions: 54_000,
        qualifyingOutOfPocketMedical: 12_000,
        hasDisability: false,
        payePaidPeriod1: 0,
        payePaidFullYear: 0,
        foreignTaxCredits: 0,
        actualPeriod1PaidOverride: null,
        basicAmountBase: 700_000,
        basicAmountEscalationYears: 0,
        simulatedActualTaxableIncome: 756_200,
        declaredSecondEstimateOverride: null,
        isSecondPaymentLate: false,
        monthsUnpaidAfterEffectiveDate: 0,
        section89QuatAnnualRatePercent: 11.25,
    };

    switch (id) {
        case 'consultant_solo':
            return base;
        case 'hybrid_salary_side_hustle':
            return {
                ...base,
                estimatedNonPayeIncome: 280_000,
                deductibleBusinessExpenses: 40_000,
                annualSalaryRemuneration: 600_000,
                localInterestIncome: 18_000,
                retirementContributions: 60_000,
                medicalAidMembers: 3,
                annualMedicalAidContributions: 66_000,
                qualifyingOutOfPocketMedical: 8_000,
                payePaidPeriod1: 68_000,
                payePaidFullYear: 136_000,
                basicAmountBase: 720_000,
                simulatedActualTaxableIncome: 780_000,
            };
        case 'high_earner_director':
            return {
                ...base,
                estimatedNonPayeIncome: 1_950_000,
                deductibleBusinessExpenses: 150_000,
                annualSalaryRemuneration: 450_000,
                localInterestIncome: 45_000,
                grossCapitalGain: 150_000,
                retirementContributions: 430_000,
                medicalAidMembers: 4,
                annualMedicalAidContributions: 96_000,
                qualifyingOutOfPocketMedical: 20_000,
                payePaidPeriod1: 42_000,
                payePaidFullYear: 84_000,
                basicAmountBase: 1_500_000,
                simulatedActualTaxableIncome: 1_881_200,
            };
        case 'underestimation_risk_demo':
            return {
                ...base,
                estimatedNonPayeIncome: 1_400_000,
                deductibleBusinessExpenses: 100_000,
                localInterestIncome: 0,
                retirementContributions: 50_000,
                medicalAidMembers: 1,
                annualMedicalAidContributions: 24_000,
                qualifyingOutOfPocketMedical: 0,
                actualPeriod1PaidOverride: 140_000,
                basicAmountBase: 850_000,
                simulatedActualTaxableIncome: 1_350_000,
                declaredSecondEstimateOverride: 950_000,
                isSecondPaymentLate: false,
                monthsUnpaidAfterEffectiveDate: 4,
            };
        case 'sbc_pty_ltd':
            return {
                ...base,
                entityType: 'sbc',
                estimatedNonPayeIncome: 850_000,
                deductibleBusinessExpenses: 300_000,
                localInterestIncome: 0,
                retirementContributions: 0,
                medicalAidMembers: 0,
                annualMedicalAidContributions: 0,
                qualifyingOutOfPocketMedical: 0,
                basicAmountBase: 480_000,
                simulatedActualTaxableIncome: 550_000,
            };
    }
}

function sanitizeCsvCell(value: string | number): string {
    const str = String(value);
    const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    if (/[",\n\r]/.test(formulaSafe)) {
        return `"${formulaSafe.replace(/"/g, '""')}"`;
    }
    return formulaSafe;
}

export function buildProvisionalTaxCsv(
    input: ProvisionalTaxInput,
    result: ProvisionalTaxResult
): string {
    const config = SARS_TAX_YEARS[input.taxYear];
    const rows: (string | number)[][] = [
        ['Field', 'Value (ZAR / Metric)', 'Statutory Reference / Notes'],
        ['Ruleset ID', result.rulesetId, config.label],
        ['Entity Regime', input.entityType.toUpperCase(), input.entityType === 'individual' ? `Age group: ${input.ageGroup}` : 'Corporate / Section 12E'],
        ['Gross Combined Income', result.grossCombinedIncome, 'Business + Salary + Interest + Gross CGT'],
        ['Deductible Business Expenses', input.deductibleBusinessExpenses, 'Section 11(a) trade deductions'],
        ['Exempt Local Interest (Sec 10(1)(i))', result.exemptLocalInterest, `Taxable local interest: R${result.taxableLocalInterest.toLocaleString('en-ZA')}`],
        ['Taxable Capital Gain Included', result.taxableCapitalGainIncluded, input.entityType === 'individual' ? `40% inclusion after R${config.cgt.individualAnnualExclusion.toLocaleString('en-ZA')} exclusion` : '80% corporate inclusion'],
        ['Allowable Section 11F RA Deduction', result.allowableRetirementDeduction, `27.5% up to R${config.section11F.annualCap.toLocaleString('en-ZA')} (Carry-forward: R${result.excessRetirementCarryForward.toLocaleString('en-ZA')})`],
        ['Estimated Annual Taxable Income', result.estimatedTaxableIncome, 'Basis for IRP6 calculation'],
        ['Gross Normal Tax Before Rebates', result.grossNormalTaxBeforeRebates, `Marginal rate: ${result.marginalTaxRatePercent}%`],
        ['Age Rebate', result.ageRebate, 'Primary / Secondary / Tertiary'],
        ['Section 6A Medical Tax Credits (MTC)', result.section6AMedicalCredit, `${input.medicalAidMembers} beneficiary(ies)`],
        ['Section 6B Additional Medical Credit (AMTC)', result.section6BAdditionalMedicalCredit, input.hasDisability || input.ageGroup !== 'under65' ? '33.3% formula (no 7.5% floor)' : '25% formula (above 7.5% floor)'],
        ['Net Annual Normal Tax', result.netAnnualNormalTax, `Effective rate: ${result.effectiveTaxRatePercent}%`],
        ['1st Provisional Payment (IRP6 P1)', result.period1Payable, `Due ${config.period1DueDate}`],
        ['1st Provisional Effective Paid', result.period1EffectivePaid, 'Credited against Period 2'],
        ['2nd Provisional Payment (IRP6 P2)', result.period2Payable, `Due ${config.period2DueDate}`],
        ['Total Provisional Cash Due (P1 + P2)', result.totalProvisionalCashDue, `Monthly tax reserve: R${result.recommendedMonthlyTaxReserve.toLocaleString('en-ZA')}`],
        ['Paragraph 20 Safe Harbor Floor', result.penaltySimulation.requiredSafeHarborIncome, result.penaltySimulation.safeHarborRuleLabel],
        ['Paragraph 20 Penalty (Source Code 9990)', result.penaltySimulation.netParagraph20PenaltyAfter20_2B, `Gross: R${result.penaltySimulation.grossParagraph20Penalty.toLocaleString('en-ZA')} less Para 27 offset: R${result.penaltySimulation.paragraph27LatePaymentPenalty.toLocaleString('en-ZA')}`],
        ['Voluntary 3rd Top-Up Payment (IRP6 P3)', result.penaltySimulation.recommendedPeriod3TopUp, `Due ${config.period3DueDate}`],
        ['Estimated Section 89quat Interest (Code 9988)', result.penaltySimulation.estimatedSection89QuatInterest, `${input.monthsUnpaidAfterEffectiveDate} mo @ ${input.section89QuatAnnualRatePercent}% p.a.`],
        ['SBC vs Standard 27% Company Tax Savings', result.entityComparison.sbcSavingsVsStandardCompany, `SBC: R${result.entityComparison.sbcTax.toLocaleString('en-ZA')} vs CIT: R${result.entityComparison.standardCompanyTax.toLocaleString('en-ZA')}`],
    ];

    return rows.map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n');
}
