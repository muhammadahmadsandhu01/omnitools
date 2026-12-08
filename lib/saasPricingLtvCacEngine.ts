/**
 * KivaroTools Client-Side SaaS Pricing Tier, AI COGS Margin & LTV:CAC Payback Modeler Engine (v1.1)
 *
 * 100% browser-local CFO unit economics & AI inference COGS engine:
 * - 4-Tier Hybrid Pricing (Free + Starter + Pro + Enterprise) with Free-User Subsidy Allocation
 * - Bottom-Up AI Token COGS: Input/Output Tokens, Prompt Cache Hit Rate %, Hybrid Model Routing
 * - API Price Shock Stress Test (+0% to +200%) & Model-Comparison Sensitivity Matrix
 * - P50 Median vs. P90 Heavy-User ("Whale") Profitability & Exact Break-Even Request Solver
 * - Payment Processor Fees (Stripe vs. Merchant of Record / Paddle) + VAT/GST Inclusive Stripping
 * - True Gross-Margin LTV, LTV:CAC Ratio, CAC Payback Months, NRR, Annual Prepay Boost & 24-Month Cohort Cash Flow
 * - Investor-Ready 3-Sheet Excel (.xlsx), RFC-4180 CSV & JSON Exporter (CWE-1236 Safe)
 *
 * Zero server uploads. Zero React dependencies. Deterministic math.
 */

import * as XLSX from 'xlsx';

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
    cacPaybackMonths: number | null;
    effectivePaybackWithAnnualPrepay: number | null;
    costPerAiTask: number;
    effectiveUsdToLocalFx: number;
    healthGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    warnings: string[];
    tierResults: TierEconomicsResult[];
    cohort24Months: CohortMonthPoint[];
    modelSensitivity: ModelSensitivityRow[];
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

function evaluateCoreEconomics(
    input: SaasModelInput,
    overridePrimaryModel?: { inputPer1M: number; outputPer1M: number }
): Omit<SaasEconomicsReport, 'modelSensitivity'> {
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

    let totalMrr = 0;
    let totalMonthlyCogs = 0;
    let freeTierSubsidyMonthly = 0;
    let paidOnlyCogs = 0;
    let weightedChurnNum = 0;
    let weightedExpansionNum = 0;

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
        const recommendedPriceForTargetMargin =
            isFree
                ? 0
                : denom > 0.05
                    ? round2((((nonFeeCogsP50 + monthlyFixedFee) / denom) * vatDivisor) / annualDiscountFactor)
                    : round2(tier.monthlyPrice * 2);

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
        const tierGmPerUser = Math.max(0, effectiveMonthlyPrice - totalCogsPerUserP50);
        const tierLtv = isFree ? 0 : tierGmPerUser / tierChurnFrac;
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

    const blendedMonthlyChurnPct = totalMrr > 0 ? weightedChurnNum / totalMrr : 3.0;
    const blendedMonthlyExpansionPct = totalMrr > 0 ? weightedExpansionNum / totalMrr : 0;
    const monthlyNetRetentionFactor = Math.max(0.5, 1 - blendedMonthlyChurnPct / 100 + blendedMonthlyExpansionPct / 100);
    const blendedNrrAnnualPct = Math.pow(monthlyNetRetentionFactor, 12) * 100;

    const monthlyGpPerPaidUser = paidUsers > 0 ? totalMonthlyGrossProfit / paidUsers : 0;
    const blendedLtv =
        monthlyGpPerPaidUser > 0 && blendedMonthlyChurnPct > 0
            ? monthlyGpPerPaidUser / (blendedMonthlyChurnPct / 100)
            : 0;

    const ltvCacRatio =
        input.cacPerPaidCustomer > 0 ? blendedLtv / input.cacPerPaidCustomer : 0;
    const cacPaybackMonths =
        monthlyGpPerPaidUser > 0 ? input.cacPerPaidCustomer / monthlyGpPerPaidUser : null;

    // Annual prepay cash-flow boost: Month-1 upfront cash collected reduces cash payback period
    const month1UpfrontBoost = annualShare * blendedArpa * 11 * Math.max(0, blendedGrossMarginPct / 100);
    const remainingCacAfterM1 = Math.max(0, input.cacPerPaidCustomer - month1UpfrontBoost);
    const rawEffectivePayback =
        monthlyGpPerPaidUser > 0
            ? cacPaybackMonths !== null && cacPaybackMonths <= 1
                ? cacPaybackMonths
                : Math.max(1, remainingCacAfterM1 / monthlyGpPerPaidUser)
            : null;
    const effectivePaybackWithAnnualPrepay =
        rawEffectivePayback !== null && cacPaybackMonths !== null
            ? Math.min(cacPaybackMonths, rawEffectivePayback)
            : rawEffectivePayback;

    if (blendedGrossMarginPct < input.targetGrossMarginPct) {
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
        const survival = Math.pow(1 - blendedMonthlyChurnPct / 100, m - 1);
        const expansion = Math.pow(1 + blendedMonthlyExpansionPct / 100, m - 1);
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

    // Grade calculation (Investor CFO Rubric)
    let gradeScore = 0;
    if (blendedGrossMarginPct >= 75) gradeScore += 35;
    else if (blendedGrossMarginPct >= 65) gradeScore += 28;
    else if (blendedGrossMarginPct >= 50) gradeScore += 18;
    else if (blendedGrossMarginPct >= 30) gradeScore += 8;

    if (ltvCacRatio >= 5) gradeScore += 35;
    else if (ltvCacRatio >= 3) gradeScore += 28;
    else if (ltvCacRatio >= 2) gradeScore += 16;
    else if (ltvCacRatio >= 1) gradeScore += 6;

    if (cacPaybackMonths !== null && cacPaybackMonths <= 6) gradeScore += 30;
    else if (cacPaybackMonths !== null && cacPaybackMonths <= 12) gradeScore += 24;
    else if (cacPaybackMonths !== null && cacPaybackMonths <= 18) gradeScore += 14;
    else if (cacPaybackMonths !== null && cacPaybackMonths <= 24) gradeScore += 6;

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

/**
 * Main entry point: runs complete multi-tier unit economics + 4-model sensitivity matrix.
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

    return {
        ...core,
        modelSensitivity,
    };
}

// ============================================================================
// 4. 3-SHEET INVESTOR EXCEL (.XLSX), RFC-4180 CSV & JSON EXPORTERS
// ============================================================================

function formatCsvRow(cells: Array<string | number | null>): string {
    return cells
        .map((c) => {
            const safe = sanitizeCsvCell(c === null ? '' : c);
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

export function exportSaasEconomicsReport(
    input: SaasModelInput,
    report: SaasEconomicsReport,
    format: 'xlsx' | 'csv' | 'json'
): { fileName: string; mimeType: string; textContent?: string; binaryContent?: Uint8Array } {
    if (format === 'json') {
        return {
            fileName: 'saas_pricing_unit_economics.json',
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify({ input, report }, null, 2),
        };
    }

    if (format === 'csv') {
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
                    t.recommendedPriceForTargetMargin,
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

    // 3-Sheet Investor Excel (.xlsx)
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
            t.recommendedPriceForTargetMargin,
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
        ['Currency', input.currency],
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
        ['LTV : CAC Ratio', report.ltvCacRatio],
        ['CAC Payback (Months)', report.cacPaybackMonths ?? 'N/A'],
        ['Effective Payback w/ Annual Prepay (Months)', report.effectivePaybackWithAnnualPrepay ?? 'N/A'],
    ];
    const wsKpi = XLSX.utils.aoa_to_sheet(kpiAoa);
    wsKpi['!cols'] = [{ wch: 42 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, wsKpi, 'Executive_KPI_Summary');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: 'saas_pricing_ltv_cac_investor_model.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}