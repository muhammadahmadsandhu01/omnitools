/**
 * KivaroTools Client-Side SaaS Pricing Tier, AI COGS Margin & LTV:CAC Payback Modeler Engine (v1.2)
 *
 * 100% browser-local CFO unit economics & AI inference COGS engine:
 * - 4-Tier Hybrid Pricing (Free + Starter + Pro + Enterprise) with Free-User Subsidy Allocation
 * - Bottom-Up AI Token COGS: Input/Output Tokens, Prompt Cache Hit Rate %, Cache Discount %, Hybrid Model Routing
 * - API Price Shock Stress Test (+0% to +200%) & Model-Comparison Sensitivity Matrix
 * - 5-Lever CFO Impact Ranker & Max Affordable CAC for 3:1 LTV:CAC
 * - P50 Median vs. P90 Heavy-User ("Whale") Profitability & Exact Break-Even Request Solver
 * - Payment Processor Fees (Stripe vs. Merchant of Record / Paddle) + VAT/GST Inclusive Stripping
 * - True Gross-Margin LTV (with optional LTV Horizon Cap), LTV:CAC Ratio, CAC Payback Months,
 *   Cash-Collection Annual Prepay Payback, NRR & 24-Month Cohort Cash Flow
 * - Investor-Ready 3-Sheet Excel (.xlsx, dynamically imported), RFC-4180 CSV & JSON Exporter (CWE-1236 Safe)
 * - Client-Side URL Hash Serializer & Safe JSON Model Importer
 *
 * Zero server uploads. Zero React dependencies. Deterministic math.
 */

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type PaymentProcessorId = 'stripe_us' | 'stripe_intl' | 'mor_paddle' | 'custom';
export type SaasCurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR' | 'PKR' | 'AED' | 'ZAR' | 'SGD';

export interface SaasPricingTierInput {
    id: 'free' | 'starter' | 'pro' | 'enterprise';
    name: string;
    monthlyPrice: number; // Seat/account price per month
    users: number; // Active accounts on this tier
    monthlyAiTasks: number; // Median (P50) AI tasks per user per month
    p90Multiplier: number; // Heavy user multiplier (e.g., 4x–5x median)
    monthlyChurnPct: number; // Monthly logo churn % (0-100)
    expansionPct: number; // Monthly expansion MRR % (upgrades/overages)
    supportCostPerUser: number; // Direct support/CS COGS per user/month
}

export interface AiInferenceConfig {
    inputTokensPerTask: number;
    outputTokensPerTask: number;
    promptCacheHitPct: number; // 0 - 95%
    cacheDiscountPct: number; // Typically 75% - 90% cheaper than uncached input
    primaryModelName: string;
    primaryInputPer1M: number; // $ per 1M input tokens
    primaryOutputPer1M: number; // $ per 1M output tokens
    routingCheapSharePct: number; // 0 - 100% routed to cheaper fast model
    cheapModelName: string;
    cheapInputPer1M: number;
    cheapOutputPer1M: number;
    apiPriceShockPct: number; // Stress test: 0%, +50%, +100%
}

export interface SaasModelInput {
    currency: SaasCurrencyCode;
    currencySymbol: string;
    usdToLocalFx?: number; // 1 USD in local currency (defaults to SAAS_REFERENCE_FX_PER_USD[currency])
    vatIncludedPct: number; // 0 if tax-exclusive, e.g., 20 for UK/EU VAT-inclusive pricing
    paymentProcessor: PaymentProcessorId;
    customFeePct: number;
    customFixedFee: number;
    annualBillingSharePct: number; // % of paid users on annual prepay
    annualDiscountPct: number; // e.g., 20% discount for annual plan
    sharedInfraMonthly: number; // Hosting, DB, CDN, vector DB fixed monthly COGS
    cacPerPaidCustomer: number; // Blended Customer Acquisition Cost
    targetGrossMarginPct: number; // Target margin threshold (e.g., 70%)
    ltvHorizonMonths?: number; // Optional LTV cap in months (0 or omitted = uncapped, preserves default)
    ai: AiInferenceConfig;
    tiers: SaasPricingTierInput[];
}

export interface TierEconomicsResult {
    id: SaasPricingTierInput['id'];
    name: string;
    isFreeTier: boolean;
    users: number;
    effectiveMonthlyPrice: number; // Net of annual discount & VAT strip
    grossMrr: number;
    aiCostPerUserP50: number;
    aiCostPerUserP90: number;
    paymentFeePerUser: number;
    infraSharePerUser: number;
    supportCostPerUser: number;
    totalCogsPerUserP50: number;
    totalCogsPerUserP90: number;
    grossMarginPctP50: number;
    grossMarginPctP90: number;
    isP90Underwater: boolean;
    breakEvenTasksPerMonth: number | null; // Tasks at which user becomes loss-making
    recommendedPriceForTargetMargin: number;
    isTargetMarginAchievable: boolean; // False when targetGm + feePct*vatDivisor >= 95%
    tierMonthlyGrossProfit: number;
    tierLtv: number;
    tierLtvCacRatio: number;
    tierPaybackMonths: number | null;
}

export interface CohortMonthPoint {
    month: number;
    activeCustomersPct: number;
    monthlyRevenue: number;
    monthlyCogs: number;
    monthlyGrossProfit: number;
    cumulativeGrossProfit: number;
    netPositionVsCac: number;
}

export interface ModelSensitivityRow {
    label: string;
    inputPer1M: number;
    outputPer1M: number;
    costPerTask: number;
    blendedGrossMarginPct: number;
    blendedLtv: number;
    paybackMonths: number | null;
}

export interface LeverImpactRow {
    id: 'price_up_15' | 'churn_down_1' | 'routing_up_20' | 'cache_up_20' | 'cac_down_20';
    label: string;
    description: string;
    newGrossMarginPct: number;
    deltaGrossMarginPct: number;
    newLtv: number;
    deltaLtv: number;
    newLtvCacRatio: number;
    deltaLtvCacRatio: number;
    newPaybackMonths: number | null;
    deltaPaybackMonths: number | null;
}

export interface SaasEconomicsReport {
    totalUsers: number;
    paidUsers: number;
    freeUsers: number;
    totalMrr: number;
    totalArr: number;
    totalMonthlyCogs: number;
    freeTierSubsidyMonthly: number;
    totalMonthlyGrossProfit: number;
    blendedArpa: number;
    blendedGrossMarginPct: number;
    paidOnlyGrossMarginPct: number;
    blendedMonthlyChurnPct: number;
    blendedNrrAnnualPct: number;
    blendedLtv: number;
    ltvCacRatio: number;
    isOrganicZeroCac: boolean;
    maxAffordableCacFor3x: number;
    cacPaybackMonths: number | null;
    effectivePaybackWithAnnualPrepay: number | null;
    costPerAiTask: number;
    effectiveUsdToLocalFx: number;
    healthGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    warnings: string[];
    tierResults: TierEconomicsResult[];
    cohort24Months: CohortMonthPoint[];
    modelSensitivity: ModelSensitivityRow[];
    leverImpacts: LeverImpactRow[];
}

export type SaasPresetId = 'ai_writing_saas' | 'b2b_devtools' | 'enterprise_vertical_ai' | 'micro_saas';

// ============================================================================
// 2. CONSTANTS, CURRENCIES & 4 INSTANT STARTUP PRESETS
// ============================================================================

export const SAAS_CURRENCIES: Record<SaasCurrencyCode, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: 'C$',
    AUD: 'A$',
    INR: '₹',
    PKR: 'Rs',
    AED: 'AED ',
    ZAR: 'R',
    SGD: 'S$',
};

export const SAAS_REFERENCE_FX_PER_USD: Record<SaasCurrencyCode, number> = {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    CAD: 1.38,
    AUD: 1.53,
    INR: 85.0,
    PKR: 278.5,
    AED: 3.67,
    ZAR: 18.2,
    SGD: 1.34,
};

export function resolveUsdToLocalFx(input: Pick<SaasModelInput, 'currency' | 'usdToLocalFx'>): number {
    if (input.currency === 'USD') return 1;
    if (typeof input.usdToLocalFx === 'number' && Number.isFinite(input.usdToLocalFx) && input.usdToLocalFx > 0) {
        return input.usdToLocalFx;
    }
    return SAAS_REFERENCE_FX_PER_USD[input.currency] ?? 1;
}

export const PROCESSOR_FEES: Record<Exclude<PaymentProcessorId, 'custom'>, { pct: number; fixed: number; label: string }> = {
    stripe_us: { pct: 3.6, fixed: 0.3, label: 'Stripe US + Billing (2.9% + 0.7% + $0.30)' },
    stripe_intl: { pct: 5.1, fixed: 0.3, label: 'Stripe Intl + Billing (4.4% + 0.7% + $0.30)' },
    mor_paddle: { pct: 5.0, fixed: 0.5, label: 'Merchant of Record — Paddle / LemonSqueezy (5% + $0.50)' },
};

export const SENSITIVITY_MODEL_BENCHMARKS: ReadonlyArray<{
    label: string;
    inputPer1M: number;
    outputPer1M: number;
}> = [
        { label: 'Flash / Mini Tier ($0.25 / $1.50)', inputPer1M: 0.25, outputPer1M: 1.5 },
        { label: 'Balanced Mid-Tier ($1.50 / $7.50)', inputPer1M: 1.5, outputPer1M: 7.5 },
        { label: 'Frontier Standard ($3.00 / $15.00)', inputPer1M: 3.0, outputPer1M: 15.0 },
        { label: 'Heavy Reasoning ($10.00 / $40.00)', inputPer1M: 10.0, outputPer1M: 40.0 },
    ];

export function createSaasPreset(presetId: SaasPresetId = 'ai_writing_saas'): SaasModelInput {
    if (presetId === 'b2b_devtools') {
        return {
            currency: 'USD',
            currencySymbol: '$',
            usdToLocalFx: 1,
            vatIncludedPct: 0,
            paymentProcessor: 'stripe_us',
            customFeePct: 3.6,
            customFixedFee: 0.3,
            annualBillingSharePct: 35,
            annualDiscountPct: 20,
            sharedInfraMonthly: 650,
            cacPerPaidCustomer: 380,
            targetGrossMarginPct: 75,
            ltvHorizonMonths: 0,
            ai: {
                inputTokensPerTask: 6000,
                outputTokensPerTask: 1200,
                promptCacheHitPct: 60,
                cacheDiscountPct: 80,
                primaryModelName: 'Frontier Code Model',
                primaryInputPer1M: 3.0,
                primaryOutputPer1M: 15.0,
                routingCheapSharePct: 50,
                cheapModelName: 'Fast Mini Model',
                cheapInputPer1M: 0.3,
                cheapOutputPer1M: 1.5,
                apiPriceShockPct: 0,
            },
            tiers: [
                { id: 'free', name: 'Free Hobby', monthlyPrice: 0, users: 1200, monthlyAiTasks: 25, p90Multiplier: 3, monthlyChurnPct: 0, expansionPct: 0, supportCostPerUser: 0.1 },
                { id: 'starter', name: 'Developer', monthlyPrice: 29, users: 280, monthlyAiTasks: 250, p90Multiplier: 4, monthlyChurnPct: 4.0, expansionPct: 1.0, supportCostPerUser: 1.2 },
                { id: 'pro', name: 'Team', monthlyPrice: 99, users: 110, monthlyAiTasks: 900, p90Multiplier: 4, monthlyChurnPct: 2.2, expansionPct: 3.0, supportCostPerUser: 3.5 },
                { id: 'enterprise', name: 'Enterprise', monthlyPrice: 499, users: 18, monthlyAiTasks: 3500, p90Multiplier: 3, monthlyChurnPct: 1.0, expansionPct: 4.5, supportCostPerUser: 25.0 },
            ],
        };
    }

    if (presetId === 'enterprise_vertical_ai') {
        return {
            currency: 'USD',
            currencySymbol: '$',
            usdToLocalFx: 1,
            vatIncludedPct: 0,
            paymentProcessor: 'stripe_us',
            customFeePct: 2.9,
            customFixedFee: 0.3,
            annualBillingSharePct: 70,
            annualDiscountPct: 15,
            sharedInfraMonthly: 2400,
            cacPerPaidCustomer: 2200,
            targetGrossMarginPct: 70,
            ltvHorizonMonths: 0,
            ai: {
                inputTokensPerTask: 12000,
                outputTokensPerTask: 2000,
                promptCacheHitPct: 55,
                cacheDiscountPct: 75,
                primaryModelName: 'Frontier Reasoning',
                primaryInputPer1M: 4.0,
                primaryOutputPer1M: 20.0,
                routingCheapSharePct: 35,
                cheapModelName: 'Balanced Fast Model',
                cheapInputPer1M: 0.75,
                cheapOutputPer1M: 3.75,
                apiPriceShockPct: 0,
            },
            tiers: [
                { id: 'free', name: 'Sandbox', monthlyPrice: 0, users: 150, monthlyAiTasks: 15, p90Multiplier: 2, monthlyChurnPct: 0, expansionPct: 0, supportCostPerUser: 0.5 },
                { id: 'starter', name: 'Growth', monthlyPrice: 199, users: 65, monthlyAiTasks: 400, p90Multiplier: 3.5, monthlyChurnPct: 2.5, expansionPct: 2.0, supportCostPerUser: 10 },
                { id: 'pro', name: 'Scale', monthlyPrice: 599, users: 35, monthlyAiTasks: 1400, p90Multiplier: 3.5, monthlyChurnPct: 1.5, expansionPct: 3.5, supportCostPerUser: 28 },
                { id: 'enterprise', name: 'Enterprise', monthlyPrice: 1999, users: 12, monthlyAiTasks: 4200, p90Multiplier: 3, monthlyChurnPct: 0.8, expansionPct: 5.0, supportCostPerUser: 85 },
            ],
        };
    }

    if (presetId === 'micro_saas') {
        return {
            currency: 'USD',
            currencySymbol: '$',
            usdToLocalFx: 1,
            vatIncludedPct: 0,
            paymentProcessor: 'mor_paddle',
            customFeePct: 5.0,
            customFixedFee: 0.5,
            annualBillingSharePct: 25,
            annualDiscountPct: 20,
            sharedInfraMonthly: 120,
            cacPerPaidCustomer: 65,
            targetGrossMarginPct: 80,
            ltvHorizonMonths: 0,
            ai: {
                inputTokensPerTask: 2000,
                outputTokensPerTask: 500,
                promptCacheHitPct: 40,
                cacheDiscountPct: 75,
                primaryModelName: 'Balanced Mid-Tier',
                primaryInputPer1M: 1.5,
                primaryOutputPer1M: 7.5,
                routingCheapSharePct: 70,
                cheapModelName: 'Flash-Lite',
                cheapInputPer1M: 0.2,
                cheapOutputPer1M: 1.2,
                apiPriceShockPct: 0,
            },
            tiers: [
                { id: 'free', name: 'Free', monthlyPrice: 0, users: 800, monthlyAiTasks: 15, p90Multiplier: 3, monthlyChurnPct: 0, expansionPct: 0, supportCostPerUser: 0.05 },
                { id: 'starter', name: 'Indie', monthlyPrice: 15, users: 220, monthlyAiTasks: 180, p90Multiplier: 4, monthlyChurnPct: 5.0, expansionPct: 0.5, supportCostPerUser: 0.5 },
                { id: 'pro', name: 'Pro', monthlyPrice: 39, users: 95, monthlyAiTasks: 550, p90Multiplier: 4, monthlyChurnPct: 3.0, expansionPct: 1.5, supportCostPerUser: 1.2 },
                { id: 'enterprise', name: 'Agency', monthlyPrice: 129, users: 14, monthlyAiTasks: 1800, p90Multiplier: 3, monthlyChurnPct: 1.8, expansionPct: 2.5, supportCostPerUser: 5.0 },
            ],
        };
    }

    // Default: AI Writing / Copilot SaaS
    return {
        currency: 'USD',
        currencySymbol: '$',
        usdToLocalFx: 1,
        vatIncludedPct: 0,
        paymentProcessor: 'stripe_us',
        customFeePct: 3.6,
        customFixedFee: 0.3,
        annualBillingSharePct: 30,
        annualDiscountPct: 20,
        sharedInfraMonthly: 450,
        cacPerPaidCustomer: 180,
        targetGrossMarginPct: 70,
        ltvHorizonMonths: 0,
        ai: {
            inputTokensPerTask: 4000,
            outputTokensPerTask: 800,
            promptCacheHitPct: 50,
            cacheDiscountPct: 75,
            primaryModelName: 'Frontier Standard',
            primaryInputPer1M: 2.5,
            primaryOutputPer1M: 12.0,
            routingCheapSharePct: 45,
            cheapModelName: 'Flash / Mini',
            cheapInputPer1M: 0.25,
            cheapOutputPer1M: 1.5,
            apiPriceShockPct: 0,
        },
        tiers: [
            { id: 'free', name: 'Free Tier', monthlyPrice: 0, users: 1500, monthlyAiTasks: 20, p90Multiplier: 3, monthlyChurnPct: 0, expansionPct: 0, supportCostPerUser: 0.1 },
            { id: 'starter', name: 'Starter', monthlyPrice: 29, users: 320, monthlyAiTasks: 300, p90Multiplier: 5, monthlyChurnPct: 4.5, expansionPct: 1.0, supportCostPerUser: 1.5 },
            { id: 'pro', name: 'Pro', monthlyPrice: 79, users: 140, monthlyAiTasks: 950, p90Multiplier: 4.5, monthlyChurnPct: 2.8, expansionPct: 2.5, supportCostPerUser: 3.0 },
            { id: 'enterprise', name: 'Business', monthlyPrice: 249, users: 25, monthlyAiTasks: 2800, p90Multiplier: 3.5, monthlyChurnPct: 1.5, expansionPct: 4.0, supportCostPerUser: 15.0 },
        ],
    };
}

// ============================================================================
// 3. CORE CALCULATION ENGINE
// ============================================================================

export function round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function sanitizeCsvCell(val: string | number): string {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(s)) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
}

/**
 * Computes exact cost of a single AI task factoring in prompt caching,
 * hybrid model routing, and API price-shock stress multiplier.
 */
export function computeCostPerAiTask(
    ai: AiInferenceConfig,
    overridePrimary?: { inputPer1M: number; outputPer1M: number },
    usdToLocalFx = 1
): number {
    const safeFx = Number.isFinite(usdToLocalFx) && usdToLocalFx > 0 ? usdToLocalFx : 1;
    const shockMult = Math.max(0, 1 + (ai.apiPriceShockPct || 0) / 100);
    const cacheHit = Math.min(0.95, Math.max(0, ai.promptCacheHitPct / 100));
    const cacheDisc = Math.min(0.95, Math.max(0, ai.cacheDiscountPct / 100));
    const cheapShare = overridePrimary ? 0 : Math.min(1, Math.max(0, ai.routingCheapSharePct / 100));
    const primaryShare = 1 - cheapShare;

    const pIn = (overridePrimary ? overridePrimary.inputPer1M : ai.primaryInputPer1M) * shockMult;
    const pOut = (overridePrimary ? overridePrimary.outputPer1M : ai.primaryOutputPer1M) * shockMult;
    const cIn = ai.cheapInputPer1M * shockMult;
    const cOut = ai.cheapOutputPer1M * shockMult;

    const effectiveInRate = primaryShare * pIn + cheapShare * cIn;
    const effectiveOutRate = primaryShare * pOut + cheapShare * cOut;

    const inputCost =
        ((ai.inputTokensPerTask * (1 - cacheHit) * effectiveInRate) +
            (ai.inputTokensPerTask * cacheHit * effectiveInRate * (1 - cacheDisc))) /
        1_000_000;
    const outputCost = (ai.outputTokensPerTask * effectiveOutRate) / 1_000_000;

    return Math.max(0, (inputCost + outputCost) * safeFx);
}

function getProcessorFees(input: SaasModelInput, usdToLocalFx: number): { pct: number; fixed: number } {
    if (input.paymentProcessor === 'custom') {
        return {
            pct: Math.max(0, input.customFeePct),
            fixed: Math.max(0, input.customFixedFee),
        };
    }
    const preset = PROCESSOR_FEES[input.paymentProcessor];
    return { pct: preset.pct, fixed: preset.fixed * usdToLocalFx };
}

/**
 * Cash-collection schedule for effective CAC payback with annual prepay (B-01 fix).
 * Month 1 collects 12 months of GP from annual subscribers plus 1 month from monthly subscribers.
 * Months 2–12 collect only from the monthly cohort (no double-counting annual subscribers).
 * Month 13, 25, ... add retained annual renewals.
 */
function computeEffectiveCashPaybackMonths(
    cac: number,
    monthlyGpPerPaidUser: number,
    annualShare: number,
    monthlyChurnPct: number,
    standardPaybackMonths: number | null
): number | null {
    if (monthlyGpPerPaidUser <= 0) return null;
    if (cac <= 0) return 0;
    if (annualShare <= 0) return standardPaybackMonths;

    const month1Cash = (annualShare * 12 + (1 - annualShare)) * monthlyGpPerPaidUser;
    if (month1Cash >= cac) {
        const fractional = cac / month1Cash;
        return standardPaybackMonths !== null ? Math.min(standardPaybackMonths, fractional) : fractional;
    }

    let cumCash = month1Cash;
    const monthlyRetention = Math.max(0, 1 - monthlyChurnPct / 100);
    const maxMonths = 120;

    for (let m = 2; m <= maxMonths; m++) {
        const monthlyCohortCash = (1 - annualShare) * monthlyGpPerPaidUser;
        const isAnnualRenewal = (m - 1) % 12 === 0;
        const annualRenewalCash = isAnnualRenewal
            ? annualShare * Math.pow(monthlyRetention, m - 1) * 12 * monthlyGpPerPaidUser
            : 0;
        const deltaCash = monthlyCohortCash + annualRenewalCash;

        if (deltaCash > 0 && cumCash + deltaCash >= cac) {
            const needed = cac - cumCash;
            const exactMonth = isAnnualRenewal && annualRenewalCash >= needed
                ? m
                : (m - 1) + Math.min(1, needed / deltaCash);
            return standardPaybackMonths !== null ? Math.min(standardPaybackMonths, exactMonth) : exactMonth;
        }
        cumCash += deltaCash;
    }

    return standardPaybackMonths;
}

function evaluateCoreEconomics(
    input: SaasModelInput,
    overridePrimaryModel?: { inputPer1M: number; outputPer1M: number }
): Omit<SaasEconomicsReport, 'modelSensitivity' | 'leverImpacts'> {
    const warnings: string[] = [];
    const effectiveUsdToLocalFx = resolveUsdToLocalFx(input);
    const costPerAiTask = computeCostPerAiTask(input.ai, overridePrimaryModel, effectiveUsdToLocalFx);
    const { pct: feePct, fixed: feeFixed } = getProcessorFees(input, effectiveUsdToLocalFx);

    const totalUsers = input.tiers.reduce((s, t) => s + Math.max(0, t.users), 0);
    const paidUsers = input.tiers
        .filter((t) => t.id !== 'free' && t.monthlyPrice > 0)
        .reduce((s, t) => s + Math.max(0, t.users), 0);
    const freeUsers = Math.max(0, totalUsers - paidUsers);

    const infraPerUser = totalUsers > 0 ? Math.max(0, input.sharedInfraMonthly) / totalUsers : 0;
    const annualShare = Math.min(1, Math.max(0, input.annualBillingSharePct / 100));
    const annualDisc = Math.min(0.6, Math.max(0, input.annualDiscountPct / 100));
    const vatDivisor = 1 + Math.max(0, input.vatIncludedPct) / 100;
    const targetGmFrac = Math.min(0.95, Math.max(0.1, input.targetGrossMarginPct / 100));
    const ltvHorizonCap =
        typeof input.ltvHorizonMonths === 'number' && Number.isFinite(input.ltvHorizonMonths) && input.ltvHorizonMonths > 0
            ? input.ltvHorizonMonths
            : 0;

    let totalMrr = 0;
    let totalMonthlyCogs = 0;
    let freeTierSubsidyMonthly = 0;
    let paidOnlyCogs = 0;
    let weightedChurnNum = 0;
    let weightedExpansionNum = 0;
    let unachievableMarginWarned = false;

    const tierResults: TierEconomicsResult[] = input.tiers.map((tier) => {
        const users = Math.max(0, tier.users);
        const isFree = tier.id === 'free' || tier.monthlyPrice <= 0;

        // Effective monthly revenue per user after annual discount & VAT/GST stripping
        const discountedPrice = isFree
            ? 0
            : tier.monthlyPrice * (1 - annualShare * annualDisc);
        const effectiveMonthlyPrice = isFree ? 0 : discountedPrice / vatDivisor;
        const grossMrr = effectiveMonthlyPrice * users;

        // Payment fee (annual prepay spreads the fixed fee across 12 months)
        const monthlyFixedFee = feeFixed * (1 - annualShare) + (feeFixed / 12) * annualShare;
        const paymentFeePerUser = isFree ? 0 : discountedPrice * (feePct / 100) + monthlyFixedFee;

        const aiCostPerUserP50 = Math.max(0, tier.monthlyAiTasks) * costPerAiTask;
        const aiCostPerUserP90 = Math.max(0, tier.monthlyAiTasks * Math.max(1, tier.p90Multiplier)) * costPerAiTask;

        const totalCogsPerUserP50 =
            aiCostPerUserP50 + paymentFeePerUser + infraPerUser + Math.max(0, tier.supportCostPerUser);
        const totalCogsPerUserP90 =
            aiCostPerUserP90 + paymentFeePerUser + infraPerUser + Math.max(0, tier.supportCostPerUser);

        const grossMarginPctP50 =
            effectiveMonthlyPrice > 0
                ? ((effectiveMonthlyPrice - totalCogsPerUserP50) / effectiveMonthlyPrice) * 100
                : isFree
                    ? 0
                    : -100;
        const grossMarginPctP90 =
            effectiveMonthlyPrice > 0
                ? ((effectiveMonthlyPrice - totalCogsPerUserP90) / effectiveMonthlyPrice) * 100
                : isFree
                    ? 0
                    : -100;

        const isP90Underwater = !isFree && totalCogsPerUserP90 > effectiveMonthlyPrice;

        // Break-even tasks: tasks where AI cost eats all remaining margin after non-AI COGS
        const nonAiCogs = paymentFeePerUser + infraPerUser + Math.max(0, tier.supportCostPerUser);
        const headroom = effectiveMonthlyPrice - nonAiCogs;
        const breakEvenTasksPerMonth =
            isFree || costPerAiTask <= 0
                ? null
                : headroom <= 0
                    ? 0
                    : Math.floor(headroom / costPerAiTask);

        // Recommended listed monthly price to achieve targetGrossMarginPct on P50 usage
        // Accounts for VAT-inclusive processor fee drag and blended annual billing discount
        const nonFeeCogsP50 = aiCostPerUserP50 + infraPerUser + Math.max(0, tier.supportCostPerUser);
        const annualDiscountFactor = Math.max(0.1, 1 - annualShare * annualDisc);
        const denom = 1 - targetGmFrac - (feePct / 100) * vatDivisor;
        const isTargetMarginAchievable = isFree || denom > 0.05;
        const recommendedPriceForTargetMargin =
            isFree
                ? 0
                : isTargetMarginAchievable
                    ? round2((((nonFeeCogsP50 + monthlyFixedFee) / denom) * vatDivisor) / annualDiscountFactor)
                    : round2(tier.monthlyPrice * 2);

        if (!isFree && !isTargetMarginAchievable && !unachievableMarginWarned) {
            unachievableMarginWarned = true;
            warnings.push(
                `Target Gross Margin (${input.targetGrossMarginPct}%) is mathematically unachievable with a ${round2(feePct)}% payment fee and ${round2(input.vatIncludedPct)}% VAT — lower Target GM or switch payment processor.`
            );
        }

        const tierMonthlyCogs = totalCogsPerUserP50 * users;
        const tierMonthlyGrossProfit = grossMrr - tierMonthlyCogs;

        totalMrr += grossMrr;
        totalMonthlyCogs += tierMonthlyCogs;
        if (isFree) {
            freeTierSubsidyMonthly += tierMonthlyCogs;
        } else {
            paidOnlyCogs += tierMonthlyCogs;
            weightedChurnNum += grossMrr * Math.max(0.1, tier.monthlyChurnPct);
            weightedExpansionNum += grossMrr * Math.max(0, tier.expansionPct);
        }

        const tierChurnFrac = Math.max(0.001, tier.monthlyChurnPct / 100);
        const tierLifespanMonths = ltvHorizonCap > 0 ? Math.min(1 / tierChurnFrac, ltvHorizonCap) : 1 / tierChurnFrac;
        const tierGmPerUser = Math.max(0, effectiveMonthlyPrice - totalCogsPerUserP50);
        const tierLtv = isFree ? 0 : tierGmPerUser * tierLifespanMonths;
        const tierLtvCacRatio =
            !isFree && input.cacPerPaidCustomer > 0 ? tierLtv / input.cacPerPaidCustomer : 0;
        const tierPaybackMonths =
            !isFree && tierGmPerUser > 0 ? input.cacPerPaidCustomer / tierGmPerUser : null;

        if (isP90Underwater) {
            warnings.push(
                `${tier.name} P90 heavy users (${Math.round(tier.monthlyAiTasks * tier.p90Multiplier)} tasks/mo) cost ${input.currencySymbol}${round2(totalCogsPerUserP90)} vs. ${input.currencySymbol}${round2(effectiveMonthlyPrice)} net revenue — add usage caps or credit overages.`
            );
        }

        return {
            id: tier.id,
            name: tier.name,
            isFreeTier: isFree,
            users,
            effectiveMonthlyPrice: round2(effectiveMonthlyPrice),
            grossMrr: round2(grossMrr),
            aiCostPerUserP50: round2(aiCostPerUserP50),
            aiCostPerUserP90: round2(aiCostPerUserP90),
            paymentFeePerUser: round2(paymentFeePerUser),
            infraSharePerUser: round2(infraPerUser),
            supportCostPerUser: round2(tier.supportCostPerUser),
            totalCogsPerUserP50: round2(totalCogsPerUserP50),
            totalCogsPerUserP90: round2(totalCogsPerUserP90),
            grossMarginPctP50: round2(grossMarginPctP50),
            grossMarginPctP90: round2(grossMarginPctP90),
            isP90Underwater,
            breakEvenTasksPerMonth,
            recommendedPriceForTargetMargin,
            isTargetMarginAchievable,
            tierMonthlyGrossProfit: round2(tierMonthlyGrossProfit),
            tierLtv: round2(tierLtv),
            tierLtvCacRatio: round2(tierLtvCacRatio),
            tierPaybackMonths: tierPaybackMonths !== null ? round2(tierPaybackMonths) : null,
        };
    });

    const totalArr = totalMrr * 12;
    const totalMonthlyGrossProfit = totalMrr - totalMonthlyCogs;
    const blendedArpa = paidUsers > 0 ? totalMrr / paidUsers : 0;
    const blendedGrossMarginPct = totalMrr > 0 ? (totalMonthlyGrossProfit / totalMrr) * 100 : 0;
    const paidOnlyGrossMarginPct = totalMrr > 0 ? ((totalMrr - paidOnlyCogs) / totalMrr) * 100 : 0;

    // B-05 fix: Do not fabricate 3.0% churn / 69.4% NRR when there are zero paid users
    const blendedMonthlyChurnPct = totalMrr > 0 ? weightedChurnNum / totalMrr : 0;
    const blendedMonthlyExpansionPct = totalMrr > 0 ? weightedExpansionNum / totalMrr : 0;
    const monthlyNetRetentionFactor =
        totalMrr > 0
            ? Math.max(0.5, 1 - blendedMonthlyChurnPct / 100 + blendedMonthlyExpansionPct / 100)
            : 0;
    const blendedNrrAnnualPct = totalMrr > 0 ? Math.pow(monthlyNetRetentionFactor, 12) * 100 : 0;

    const monthlyGpPerPaidUser = paidUsers > 0 ? totalMonthlyGrossProfit / paidUsers : 0;
    const blendedLifespanMonths =
        blendedMonthlyChurnPct > 0
            ? ltvHorizonCap > 0
                ? Math.min(1 / (blendedMonthlyChurnPct / 100), ltvHorizonCap)
                : 1 / (blendedMonthlyChurnPct / 100)
            : 0;
    const blendedLtv =
        monthlyGpPerPaidUser > 0 && blendedLifespanMonths > 0
            ? monthlyGpPerPaidUser * blendedLifespanMonths
            : 0;

    const isOrganicZeroCac = input.cacPerPaidCustomer <= 0 && blendedLtv > 0;
    const ltvCacRatio =
        input.cacPerPaidCustomer > 0 ? blendedLtv / input.cacPerPaidCustomer : 0;
    const maxAffordableCacFor3x = round2(blendedLtv / 3);
    const cacPaybackMonths =
        monthlyGpPerPaidUser > 0 ? input.cacPerPaidCustomer / monthlyGpPerPaidUser : null;

    // B-01 fix: Exact cash-collection annual prepay payback schedule
    const effectivePaybackWithAnnualPrepay = computeEffectiveCashPaybackMonths(
        input.cacPerPaidCustomer,
        monthlyGpPerPaidUser,
        annualShare,
        blendedMonthlyChurnPct,
        cacPaybackMonths
    );

    if (paidUsers > 0 && blendedGrossMarginPct < input.targetGrossMarginPct) {
        warnings.push(
            `Blended Gross Margin (${round2(blendedGrossMarginPct)}%) is below your ${input.targetGrossMarginPct}% target — consider routing more tasks to a faster model or raising Starter/Pro prices.`
        );
    }
    if (cacPaybackMonths !== null && cacPaybackMonths > 12) {
        warnings.push(
            `CAC Payback (${round2(cacPaybackMonths)} months) exceeds the 12-month SaaS benchmark — push annual billing or lower CAC.`
        );
    }

    // 24-Month Single-Customer Cohort Cash-Flow Projection
    const cohort24Months: CohortMonthPoint[] = [];
    let cumulativeGp = 0;
    const cogsPerPaidUser = paidUsers > 0 ? totalMonthlyCogs / paidUsers : 0;
    for (let m = 1; m <= 24; m++) {
        const survival = totalMrr > 0 ? Math.pow(1 - blendedMonthlyChurnPct / 100, m - 1) : 0;
        const expansion = totalMrr > 0 ? Math.pow(1 + blendedMonthlyExpansionPct / 100, m - 1) : 0;
        const rev = blendedArpa * survival * expansion;
        const cogs = cogsPerPaidUser * survival * expansion;
        const gp = rev - cogs;
        cumulativeGp += gp;
        cohort24Months.push({
            month: m,
            activeCustomersPct: round2(survival * 100),
            monthlyRevenue: round2(rev),
            monthlyCogs: round2(cogs),
            monthlyGrossProfit: round2(gp),
            cumulativeGrossProfit: round2(cumulativeGp),
            netPositionVsCac: round2(cumulativeGp - input.cacPerPaidCustomer),
        });
    }

    // Grade calculation (Investor CFO Rubric — B-02 fix for organic $0 CAC)
    let gradeScore = 0;
    if (paidUsers > 0) {
        if (blendedGrossMarginPct >= 75) gradeScore += 35;
        else if (blendedGrossMarginPct >= 65) gradeScore += 28;
        else if (blendedGrossMarginPct >= 50) gradeScore += 18;
        else if (blendedGrossMarginPct >= 30) gradeScore += 8;

        if (isOrganicZeroCac || ltvCacRatio >= 5) gradeScore += 35;
        else if (ltvCacRatio >= 3) gradeScore += 28;
        else if (ltvCacRatio >= 2) gradeScore += 16;
        else if (ltvCacRatio >= 1) gradeScore += 6;

        if (cacPaybackMonths !== null && cacPaybackMonths <= 6) gradeScore += 30;
        else if (cacPaybackMonths !== null && cacPaybackMonths <= 12) gradeScore += 24;
        else if (cacPaybackMonths !== null && cacPaybackMonths <= 18) gradeScore += 14;
        else if (cacPaybackMonths !== null && cacPaybackMonths <= 24) gradeScore += 6;
    }

    let healthGrade: SaasEconomicsReport['healthGrade'] = 'F';
    if (gradeScore >= 92) healthGrade = 'A+';
    else if (gradeScore >= 82) healthGrade = 'A';
    else if (gradeScore >= 68) healthGrade = 'B';
    else if (gradeScore >= 52) healthGrade = 'C';
    else if (gradeScore >= 35) healthGrade = 'D';

    return {
        totalUsers,
        paidUsers,
        freeUsers,
        totalMrr: round2(totalMrr),
        totalArr: round2(totalArr),
        totalMonthlyCogs: round2(totalMonthlyCogs),
        freeTierSubsidyMonthly: round2(freeTierSubsidyMonthly),
        totalMonthlyGrossProfit: round2(totalMonthlyGrossProfit),
        blendedArpa: round2(blendedArpa),
        blendedGrossMarginPct: round2(blendedGrossMarginPct),
        paidOnlyGrossMarginPct: round2(paidOnlyGrossMarginPct),
        blendedMonthlyChurnPct: round2(blendedMonthlyChurnPct),
        blendedNrrAnnualPct: round2(blendedNrrAnnualPct),
        blendedLtv: round2(blendedLtv),
        ltvCacRatio: round2(ltvCacRatio),
        isOrganicZeroCac,
        maxAffordableCacFor3x,
        cacPaybackMonths: cacPaybackMonths !== null ? round2(cacPaybackMonths) : null,
        effectivePaybackWithAnnualPrepay:
            effectivePaybackWithAnnualPrepay !== null ? round2(effectivePaybackWithAnnualPrepay) : null,
        costPerAiTask: Math.round(costPerAiTask * 100000) / 100000,
        effectiveUsdToLocalFx: round2(effectiveUsdToLocalFx),
        healthGrade,
        warnings,
        tierResults,
        cohort24Months,
    };
}

function computeLeverImpacts(
    input: SaasModelInput,
    base: Omit<SaasEconomicsReport, 'modelSensitivity' | 'leverImpacts'>
): LeverImpactRow[] {
    const scenarios: Array<{
        id: LeverImpactRow['id'];
        label: string;
        description: string;
        mutate: (src: SaasModelInput) => SaasModelInput;
    }> = [
            {
                id: 'price_up_15',
                label: '+15% Paid Tier Prices',
                description: 'Raise listed monthly prices across all paid tiers by 15%.',
                mutate: (src) => ({
                    ...src,
                    tiers: src.tiers.map((t) =>
                        t.id === 'free' ? t : { ...t, monthlyPrice: round2(t.monthlyPrice * 1.15) }
                    ),
                }),
            },
            {
                id: 'churn_down_1',
                label: '-1.0% Monthly Churn',
                description: 'Reduce monthly logo churn by 1 percentage point (floor 0.1%).',
                mutate: (src) => ({
                    ...src,
                    tiers: src.tiers.map((t) =>
                        t.id === 'free' ? t : { ...t, monthlyChurnPct: Math.max(0.1, round2(t.monthlyChurnPct - 1.0)) }
                    ),
                }),
            },
            {
                id: 'routing_up_20',
                label: '+20% Fast-Model Routing',
                description: 'Route 20% more AI tasks to your cheaper fast/mini model (max 100%).',
                mutate: (src) => ({
                    ...src,
                    ai: { ...src.ai, routingCheapSharePct: Math.min(100, src.ai.routingCheapSharePct + 20) },
                }),
            },
            {
                id: 'cache_up_20',
                label: '+20% Prompt Cache Hit Rate',
                description: 'Increase prompt cache hit rate by 20 percentage points (max 95%).',
                mutate: (src) => ({
                    ...src,
                    ai: { ...src.ai, promptCacheHitPct: Math.min(95, src.ai.promptCacheHitPct + 20) },
                }),
            },
            {
                id: 'cac_down_20',
                label: '-20% Acquisition Cost (CAC)',
                description: 'Lower blended CAC per paid customer by 20%.',
                mutate: (src) => ({
                    ...src,
                    cacPerPaidCustomer: round2(src.cacPerPaidCustomer * 0.8),
                }),
            },
        ];

    return scenarios
        .map((sc) => {
            const sim = evaluateCoreEconomics(sc.mutate(input));
            const deltaPayback =
                sim.cacPaybackMonths !== null && base.cacPaybackMonths !== null
                    ? round2(sim.cacPaybackMonths - base.cacPaybackMonths)
                    : null;
            return {
                id: sc.id,
                label: sc.label,
                description: sc.description,
                newGrossMarginPct: sim.blendedGrossMarginPct,
                deltaGrossMarginPct: round2(sim.blendedGrossMarginPct - base.blendedGrossMarginPct),
                newLtv: sim.blendedLtv,
                deltaLtv: round2(sim.blendedLtv - base.blendedLtv),
                newLtvCacRatio: sim.ltvCacRatio,
                deltaLtvCacRatio: round2(sim.ltvCacRatio - base.ltvCacRatio),
                newPaybackMonths: sim.cacPaybackMonths,
                deltaPaybackMonths: deltaPayback,
            };
        })
        .sort((a, b) => {
            if (base.isOrganicZeroCac) {
                return b.deltaGrossMarginPct - a.deltaGrossMarginPct || b.deltaLtv - a.deltaLtv;
            }
            return b.deltaLtvCacRatio - a.deltaLtvCacRatio || b.deltaGrossMarginPct - a.deltaGrossMarginPct;
        });
}

/**
 * Main entry point: runs complete multi-tier unit economics + 4-model sensitivity matrix + 5-lever CFO ranker.
 */
export function runSaasPricingModel(input: SaasModelInput): SaasEconomicsReport {
    const core = evaluateCoreEconomics(input);
    const modelSensitivity: ModelSensitivityRow[] = SENSITIVITY_MODEL_BENCHMARKS.map((m) => {
        const sim = evaluateCoreEconomics(input, {
            inputPer1M: m.inputPer1M,
            outputPer1M: m.outputPer1M,
        });
        return {
            label: m.label,
            inputPer1M: m.inputPer1M,
            outputPer1M: m.outputPer1M,
            costPerTask: sim.costPerAiTask,
            blendedGrossMarginPct: sim.blendedGrossMarginPct,
            blendedLtv: sim.blendedLtv,
            paybackMonths: sim.cacPaybackMonths,
        };
    });

    const leverImpacts = computeLeverImpacts(input, core);

    return {
        ...core,
        modelSensitivity,
        leverImpacts,
    };
}

// ============================================================================
// 4. SHAREABLE URL HASH & SAFE JSON MODEL IMPORTER (100% CLIENT-SIDE)
// ============================================================================

const VALID_CURRENCIES = new Set<string>(Object.keys(SAAS_CURRENCIES));
const VALID_PROCESSORS = new Set<string>(['stripe_us', 'stripe_intl', 'mor_paddle', 'custom']);
const TIER_IDS: ReadonlyArray<SaasPricingTierInput['id']> = ['free', 'starter', 'pro', 'enterprise'];

function safeNum(val: unknown, fallback: number, min = 0, max = 1e9): number {
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

export function normalizeSaasModelInput(raw: unknown): SaasModelInput | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const candidate = (obj.input && typeof obj.input === 'object' ? obj.input : obj) as Record<string, unknown>;
    const fallback = createSaasPreset('ai_writing_saas');

    const currency: SaasCurrencyCode =
        typeof candidate.currency === 'string' && VALID_CURRENCIES.has(candidate.currency)
            ? (candidate.currency as SaasCurrencyCode)
            : fallback.currency;

    const paymentProcessor: PaymentProcessorId =
        typeof candidate.paymentProcessor === 'string' && VALID_PROCESSORS.has(candidate.paymentProcessor)
            ? (candidate.paymentProcessor as PaymentProcessorId)
            : fallback.paymentProcessor;

    const rawAi = (candidate.ai && typeof candidate.ai === 'object' ? candidate.ai : {}) as Record<string, unknown>;
    const rawTiers = Array.isArray(candidate.tiers) ? candidate.tiers : [];

    const tiers: SaasPricingTierInput[] = TIER_IDS.map((tierId, idx) => {
        const fbTier = fallback.tiers[idx];
        const found = rawTiers.find(
            (t) => t && typeof t === 'object' && (t as Record<string, unknown>).id === tierId
        ) as Record<string, unknown> | undefined;
        if (!found) return { ...fbTier };
        return {
            id: tierId,
            name: typeof found.name === 'string' && found.name.trim() ? found.name.trim().slice(0, 40) : fbTier.name,
            monthlyPrice: tierId === 'free' ? 0 : safeNum(found.monthlyPrice, fbTier.monthlyPrice, 0, 1e7),
            users: Math.round(safeNum(found.users, fbTier.users, 0, 1e8)),
            monthlyAiTasks: safeNum(found.monthlyAiTasks, fbTier.monthlyAiTasks, 0, 1e7),
            p90Multiplier: safeNum(found.p90Multiplier, fbTier.p90Multiplier, 1, 100),
            monthlyChurnPct: tierId === 'free' ? 0 : safeNum(found.monthlyChurnPct, fbTier.monthlyChurnPct, 0.1, 100),
            expansionPct: tierId === 'free' ? 0 : safeNum(found.expansionPct, fbTier.expansionPct, 0, 100),
            supportCostPerUser: safeNum(found.supportCostPerUser, fbTier.supportCostPerUser, 0, 1e6),
        };
    });

    return {
        currency,
        currencySymbol: SAAS_CURRENCIES[currency],
        usdToLocalFx: currency === 'USD' ? 1 : safeNum(candidate.usdToLocalFx, SAAS_REFERENCE_FX_PER_USD[currency], 0.0001, 1e6),
        vatIncludedPct: safeNum(candidate.vatIncludedPct, fallback.vatIncludedPct, 0, 30),
        paymentProcessor,
        customFeePct: safeNum(candidate.customFeePct, fallback.customFeePct, 0, 25),
        customFixedFee: safeNum(candidate.customFixedFee, fallback.customFixedFee, 0, 1e5),
        annualBillingSharePct: safeNum(candidate.annualBillingSharePct, fallback.annualBillingSharePct, 0, 100),
        annualDiscountPct: safeNum(candidate.annualDiscountPct, fallback.annualDiscountPct, 0, 60),
        sharedInfraMonthly: safeNum(candidate.sharedInfraMonthly, fallback.sharedInfraMonthly, 0, 1e8),
        cacPerPaidCustomer: safeNum(candidate.cacPerPaidCustomer, fallback.cacPerPaidCustomer, 0, 1e8),
        targetGrossMarginPct: safeNum(candidate.targetGrossMarginPct, fallback.targetGrossMarginPct, 10, 95),
        ltvHorizonMonths: safeNum(candidate.ltvHorizonMonths, 0, 0, 240),
        ai: {
            inputTokensPerTask: safeNum(rawAi.inputTokensPerTask, fallback.ai.inputTokensPerTask, 0, 1e7),
            outputTokensPerTask: safeNum(rawAi.outputTokensPerTask, fallback.ai.outputTokensPerTask, 0, 1e7),
            promptCacheHitPct: safeNum(rawAi.promptCacheHitPct, fallback.ai.promptCacheHitPct, 0, 95),
            cacheDiscountPct: safeNum(rawAi.cacheDiscountPct, fallback.ai.cacheDiscountPct, 0, 95),
            primaryModelName:
                typeof rawAi.primaryModelName === 'string' && rawAi.primaryModelName.trim()
                    ? rawAi.primaryModelName.trim().slice(0, 50)
                    : fallback.ai.primaryModelName,
            primaryInputPer1M: safeNum(rawAi.primaryInputPer1M, fallback.ai.primaryInputPer1M, 0, 1e5),
            primaryOutputPer1M: safeNum(rawAi.primaryOutputPer1M, fallback.ai.primaryOutputPer1M, 0, 1e5),
            routingCheapSharePct: safeNum(rawAi.routingCheapSharePct, fallback.ai.routingCheapSharePct, 0, 100),
            cheapModelName:
                typeof rawAi.cheapModelName === 'string' && rawAi.cheapModelName.trim()
                    ? rawAi.cheapModelName.trim().slice(0, 50)
                    : fallback.ai.cheapModelName,
            cheapInputPer1M: safeNum(rawAi.cheapInputPer1M, fallback.ai.cheapInputPer1M, 0, 1e5),
            cheapOutputPer1M: safeNum(rawAi.cheapOutputPer1M, fallback.ai.cheapOutputPer1M, 0, 1e5),
            apiPriceShockPct: safeNum(rawAi.apiPriceShockPct, fallback.ai.apiPriceShockPct, 0, 500),
        },
        tiers,
    };
}

export function parseImportedSaasJson(rawText: string): { input: SaasModelInput | null; error?: string } {
    try {
        const parsed: unknown = JSON.parse(rawText);
        const normalized = normalizeSaasModelInput(parsed);
        if (!normalized) {
            return { input: null, error: 'JSON file does not contain a valid SaaS pricing model object.' };
        }
        return { input: normalized };
    } catch {
        return { input: null, error: 'Invalid JSON syntax. Please import a valid .json export from this tool.' };
    }
}

export function encodeSaasModelToHash(input: SaasModelInput): string {
    const json = JSON.stringify(input);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
    }
    const base64Url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `#model=${base64Url}`;
}

export function decodeSaasModelFromHash(hash: string): SaasModelInput | null {
    if (!hash || !hash.includes('model=')) return null;
    try {
        const raw = hash.split('model=')[1]?.split('&')[0];
        if (!raw) return null;
        const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
        const bin = atob(padded);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
            bytes[i] = bin.charCodeAt(i);
        }
        const json = new TextDecoder().decode(bytes);
        return normalizeSaasModelInput(JSON.parse(json));
    } catch {
        return null;
    }
}

// ============================================================================
// 5. 3-SHEET INVESTOR EXCEL (.XLSX, LAZY-LOADED), RFC-4180 CSV & JSON EXPORTERS
// ============================================================================

export interface ExportedSaasFile {
    fileName: string;
    mimeType: string;
    textContent?: string;
    binaryContent?: Uint8Array;
}

function formatCsvRow(cells: Array<string | number | null>): string {
    return cells
        .map((c) => {
            const safe = sanitizeCsvCell(c === null ? '' : c);
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

/**
 * Synchronous exporter for lightweight CSV and JSON formats (zero xlsx bundle cost).
 */
export function exportSaasEconomicsReport(
    input: SaasModelInput,
    report: SaasEconomicsReport,
    format: 'csv' | 'json'
): ExportedSaasFile {
    if (format === 'json') {
        return {
            fileName: 'saas_pricing_unit_economics.json',
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify({ input, report }, null, 2),
        };
    }

    const header = [
        'Tier',
        'Users',
        'Effective_Net_Price',
        'Monthly_MRR',
        'AI_Cost_P50',
        'AI_Cost_P90',
        'Payment_Fee',
        'Infra_Share',
        'Support_COGS',
        'Total_COGS_P50',
        'Gross_Margin_%_P50',
        'Gross_Margin_%_P90',
        'Break_Even_Tasks',
        'Recommended_Price',
        'Tier_LTV',
        'LTV_CAC_Ratio',
        'Payback_Months',
    ];
    const rows = [
        formatCsvRow(header),
        ...report.tierResults.map((t) =>
            formatCsvRow([
                t.name,
                t.users,
                t.effectiveMonthlyPrice,
                t.grossMrr,
                t.aiCostPerUserP50,
                t.aiCostPerUserP90,
                t.paymentFeePerUser,
                t.infraSharePerUser,
                t.supportCostPerUser,
                t.totalCogsPerUserP50,
                t.grossMarginPctP50,
                t.grossMarginPctP90,
                t.breakEvenTasksPerMonth ?? 'N/A',
                t.isTargetMarginAchievable ? t.recommendedPriceForTargetMargin : 'Unachievable',
                t.tierLtv,
                t.tierLtvCacRatio,
                t.tierPaybackMonths ?? 'N/A',
            ])
        ),
    ];
    return {
        fileName: 'saas_tier_economics.csv',
        mimeType: 'text/csv;charset=utf-8;',
        textContent: '\uFEFF' + rows.join('\r\n'),
    };
}

/**
 * Async exporter that dynamically loads SheetJS (`xlsx`) only when Excel export is requested,
 * keeping ~400 KB+ out of the initial page bundle for faster mobile LCP.
 * Sheet names remain identical to SEO/contract: Tier_Economics_COGS, 24Mo_Cohort_CashFlow, Executive_KPI_Summary.
 */
export async function exportSaasEconomicsReportAsync(
    input: SaasModelInput,
    report: SaasEconomicsReport,
    format: 'xlsx' | 'csv' | 'json'
): Promise<ExportedSaasFile> {
    if (format === 'csv' || format === 'json') {
        return exportSaasEconomicsReport(input, report, format);
    }

    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const tierAoa: Array<Array<string | number>> = [
        [
            'Tier',
            'Users',
            'Net Price',
            'MRR',
            'AI COGS (P50)',
            'AI COGS (P90)',
            'Payment Fee',
            'Infra/User',
            'Support',
            'Total COGS (P50)',
            'GM% (P50)',
            'GM% (P90)',
            'Break-Even Tasks',
            'Target-Margin Price',
            'LTV',
            'LTV:CAC',
            'Payback (Mo)',
        ],
        ...report.tierResults.map((t) => [
            sanitizeCsvCell(t.name),
            t.users,
            t.effectiveMonthlyPrice,
            t.grossMrr,
            t.aiCostPerUserP50,
            t.aiCostPerUserP90,
            t.paymentFeePerUser,
            t.infraSharePerUser,
            t.supportCostPerUser,
            t.totalCogsPerUserP50,
            t.grossMarginPctP50,
            t.grossMarginPctP90,
            t.breakEvenTasksPerMonth ?? 'N/A',
            t.isTargetMarginAchievable ? t.recommendedPriceForTargetMargin : 'Unachievable',
            t.tierLtv,
            t.tierLtvCacRatio,
            t.tierPaybackMonths ?? 'N/A',
        ]),
    ];
    const wsTiers = XLSX.utils.aoa_to_sheet(tierAoa);
    wsTiers['!cols'] = Array(17).fill({ wch: 15 });
    XLSX.utils.book_append_sheet(wb, wsTiers, 'Tier_Economics_COGS');

    const cohortAoa: Array<Array<string | number>> = [
        ['Month', 'Retained %', 'Monthly Revenue', 'Monthly COGS', 'Monthly Gross Profit', 'Cumulative GP', 'Net vs CAC'],
        ...report.cohort24Months.map((c) => [
            c.month,
            c.activeCustomersPct,
            c.monthlyRevenue,
            c.monthlyCogs,
            c.monthlyGrossProfit,
            c.cumulativeGrossProfit,
            c.netPositionVsCac,
        ]),
    ];
    const wsCohort = XLSX.utils.aoa_to_sheet(cohortAoa);
    wsCohort['!cols'] = Array(7).fill({ wch: 18 });
    XLSX.utils.book_append_sheet(wb, wsCohort, '24Mo_Cohort_CashFlow');

    const kpiAoa: Array<Array<string | number>> = [
        ['Executive SaaS KPI', 'Value'],
        ['Currency', sanitizeCsvCell(input.currency)],
        ['USD to Local FX Rate', report.effectiveUsdToLocalFx],
        ['Health Grade', report.healthGrade],
        ['Total MRR', report.totalMrr],
        ['Total ARR', report.totalArr],
        ['Blended ARPA (Paid)', report.blendedArpa],
        ['Blended Gross Margin % (Incl. Free Subsidy)', report.blendedGrossMarginPct],
        ['Paid-Only Gross Margin %', report.paidOnlyGrossMarginPct],
        ['Monthly Free-Tier Subsidy Cost', report.freeTierSubsidyMonthly],
        ['Cost Per AI Task', report.costPerAiTask],
        ['Blended Monthly Churn %', report.blendedMonthlyChurnPct],
        ['Annualized Net Revenue Retention (NRR %)', report.blendedNrrAnnualPct],
        ['Blended Customer LTV', report.blendedLtv],
        ['CAC per Paid Customer', input.cacPerPaidCustomer],
        ['Max Affordable CAC (3:1 LTV:CAC)', report.maxAffordableCacFor3x],
        ['LTV : CAC Ratio', report.isOrganicZeroCac ? 'Organic (Zero CAC)' : report.ltvCacRatio],
        ['CAC Payback (Months)', report.cacPaybackMonths ?? 'N/A'],
        ['Effective Payback w/ Annual Prepay (Months)', report.effectivePaybackWithAnnualPrepay ?? 'N/A'],
    ];
    const wsKpi = XLSX.utils.aoa_to_sheet(kpiAoa);
    wsKpi['!cols'] = [{ wch: 44 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsKpi, 'Executive_KPI_Summary');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: 'saas_pricing_ltv_cac_investor_model.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}
// END OF FILE: saasPricingLtvCacEngine.ts