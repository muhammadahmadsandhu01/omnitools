/**
 * KivaroTools Global Cross-Border Customs Duty, Import VAT/GST & Landed Cost Engine (v2.0)
 *
 * 100% browser-local multi-SKU international trade & landed cost calculator:
 * - 14 Official Destination Regimes + Custom Country (US, EU, UK, CA, AU, AE, SA, IN, PK, JP, SG, CH, ZA, BR)
 * - Automatic Legal Valuation Basis: FOB (US, CA, AU, ZA) vs. CIF (EU, UK, AE, SA, IN, PK, JP, SG, CH, BR)
 * - Late-2026 Regulatory Accuracy:
 *   * US: $800 de minimis suspended (Aug 2025), Section 301/Reciprocal tariff, FY 2027 MPF (0.3464%, $34.58–$670.86; $2.77 informal), Ocean HMF (0.125%)
 *   * EU: July 1, 2026 rule — €3/item flat customs duty on B2C consignments <= €150 intrinsic value + IOSS VAT; > €150 or B2B standard CIF duty
 *   * UK: £135 duty-free threshold (20% POS VAT <= £135; CIF duty + 20% Import VAT > £135)
 *   * India: BCD + 10% Social Welfare Surcharge (SWS on BCD) + cascaded IGST
 *   * Pakistan: CIF + Landing Charge + CD + ACD/RD + cascaded 18% Sales Tax + Sec 148 Import Income Tax
 *   * South Africa: Official SARS 10% ATV uplift on FOB for 15% Import VAT
 * - Multi-SKU Shipment Cost Allocation (By Value or By Weight) with exact mathematical conservation
 * - B2B Recoverable Import VAT/GST Toggle (Cash Outlay vs. True Net COGS per Unit)
 * - Retail Pricing & Margin Reverse Solver (30%, 40%, 50%, 60% Gross Margin + Live Margin on Target Price)
 * - DDP vs. DAP/DDU True-Cost & Buyer Refusal Risk Break-Even Calculator
 * - 6-Market Side-by-Side Comparison + Tariff Shock Stress Test (+0% to +100%)
 * - 3-Sheet Enterprise Excel (.xlsx), RFC-4180 CSV & JSON Exporter (CWE-1236 Safe)
 *
 * Zero server uploads. Zero React dependencies. Deterministic math.
 */

// SheetJS (xlsx) is dynamically imported inside exportLandedCostReport() to keep initial bundle lean.

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type DestinationCountryId =
    | 'US'
    | 'EU'
    | 'GB'
    | 'CA'
    | 'AU'
    | 'AE'
    | 'SA'
    | 'IN'
    | 'PK'
    | 'JP'
    | 'SG'
    | 'CH'
    | 'ZA'
    | 'BR'
    | 'CUSTOM';

export type ShippingMode = 'ocean' | 'air' | 'express_courier';
export type AllocationMethod = 'value' | 'weight';
export type ShipmentChannel = 'b2c_parcel' | 'b2b_commercial';

export interface DestinationRuleSpec {
    id: DestinationCountryId;
    name: string;
    currency: string;
    symbol: string;
    valuationBasis: 'FOB' | 'CIF';
    defaultVatGstPct: number;
    vatLabel: string;
    defaultDutyPct: number;
    dutyDeMinimisLocal: number; // 0 = no duty-free de minimis
    taxDeMinimisLocal: number;
    regulatoryNote2026: string;
}

export interface ShipmentSkuInput {
    id: string;
    name: string;
    hsCode: string;
    unitCost: number; // Factory/supplier unit price (FOB) in destination currency
    quantity: number;
    weightKgPerUnit: number;
    dutyRatePct: number; // Base HTS/HS customs duty %
    targetSellingPrice: number; // Optional retail price per unit for margin analysis
}

export interface LandedCostInput {
    destination: DestinationCountryId;
    channel: ShipmentChannel;
    shippingMode: ShippingMode;
    allocationMethod: AllocationMethod;
    isVatRegisteredBusiness: boolean; // If true, Import VAT/GST is shown as recoverable from Net COGS
    supplierFxToDest?: number; // Multiplier to convert supplier unitCost to destination currency (default 1)
    // Shared shipment costs (in destination currency)
    freightCost: number;
    insuranceCost: number;
    customsBrokerageFee: number;
    portTerminalFee: number;
    lastMileDrayageFee: number;
    // Tax & tariff overrides
    vatGstRatePct: number;
    additionalTariffPct: number; // e.g., US Section 301 / Reciprocal, Pakistan ACD+RD, or Tariff Shock
    tariffShockPct: number; // Stress-test extra tariff (+0% to +100%)
    includeUsMpfHmf: boolean; // US Merchandise Processing Fee & Harbor Maintenance Fee
    pakistanLandingPct: number; // Default 1% landing charge for PK
    pakistanIncomeTaxPct: number; // Default 5.5% Sec 148 advance income tax for PK
    // DDP vs DDU comparison inputs
    ddpHandlingFee: number;
    dduRefusalRatePct: number; // Expected % of buyers refusing surprise customs bill at door
    dduReturnLossPerParcel: number; // Return shipping + re-entry + restocking loss per refused parcel
    parcelCount: number; // Number of B2C parcels (or shipments)
    skus: ShipmentSkuInput[];
}

export interface SkuLandedCostResult {
    id: string;
    name: string;
    hsCode: string;
    quantity: number;
    allocationSharePct: number;
    fobTotal: number;
    allocatedFreight: number;
    allocatedInsurance: number;
    customsValue: number;
    baseDuty: number;
    additionalTariff: number;
    surchargesAndFees: number; // SWS / MPF / HMF / Brokerage / Port / Drayage share
    importVatGst: number;
    totalCashLandedCost: number;
    totalNetCogsCost: number; // Excludes recoverable VAT/GST when B2B VAT-registered
    cashLandedPerUnit: number;
    netCogsPerUnit: number;
    markupOverFobPct: number;
    priceFor30PctMargin: number;
    priceFor40PctMargin: number;
    priceFor50PctMargin: number;
    priceFor60PctMargin: number;
    actualGrossMarginPct: number | null; // Based on targetSellingPrice vs netCogsPerUnit
}

export interface DdpVsDduComparison {
    ddpTotalCost: number;
    dduExpectedTotalCost: number; // Base freight + expected refusal losses
    ddpPerParcel: number;
    dduPerParcel: number;
    expectedRefusedParcels: number;
    dduRefusalLossTotal: number;
    breakEvenRefusalRatePct: number | null;
    recommendedIncoterm: 'DDP' | 'DAP / DDU';
    savingsWithRecommended: number;
}

export interface MarketComparisonRow {
    destination: DestinationCountryId;
    name: string;
    currency: string;
    symbol: string;
    valuationBasis: 'FOB' | 'CIF';
    totalDutiesAndTariffs: number;
    totalImportVatGst: number;
    totalCashLandedCost: number;
    cashLandedPerUnit: number;
    primaryCurrencyLandedTotal: number;
    effectiveTaxBurdenPct: number;
}

export interface LandedCostReport {
    destinationSpec: DestinationRuleSpec;
    totalUnits: number;
    totalWeightKg: number;
    totalFobValue: number;
    totalFreightAndInsurance: number;
    totalCustomsValue: number;
    totalBaseDuty: number;
    totalAdditionalTariff: number;
    totalSurcharges: number; // US MPF+HMF, India SWS, Pakistan Income Tax, EU €3 flat duty
    totalImportVatGst: number;
    totalBrokeragePortDrayage: number;
    totalCashLandedCost: number;
    totalNetCogsCost: number;
    blendedCashPerUnit: number;
    blendedNetCogsPerUnit: number;
    effectiveLandedMultiplier: number; // totalCashLandedCost / totalFobValue
    effectiveDutyAndTaxPct: number; // (duty + tariff + surcharges + vat) / totalFobValue * 100
    deMinimisAppliedNote: string | null;
    regulatoryAlerts: string[];
    skuResults: SkuLandedCostResult[];
    ddpVsDdu: DdpVsDduComparison;
    marketComparison: MarketComparisonRow[];
}

export type LandedCostPresetId = 'cn_to_us_fba' | 'cn_to_eu_parcel_2026' | 'us_to_uk_d2c' | 'cn_to_pk_commercial';

export const MAX_LANDED_COST_SKUS = 50;
export const MAX_SCENARIO_JSON_BYTES = 256 * 1024; // 256 KB scenario import cap

export interface QuickHsCategory {
    id: string;
    label: string;
    hsCode: string;
    indicativeDutyPct: number;
    defaultWeightKg: number;
}

export const QUICK_HS_CATEGORIES: ReadonlyArray<QuickHsCategory> = [
    { id: 'electronics', label: 'Consumer Electronics', hsCode: '8518.30', indicativeDutyPct: 4.5, defaultWeightKg: 0.35 },
    { id: 'apparel', label: 'Apparel & Textiles', hsCode: '6110.20', indicativeDutyPct: 12.0, defaultWeightKg: 0.45 },
    { id: 'footwear', label: 'Footwear', hsCode: '6404.11', indicativeDutyPct: 14.0, defaultWeightKg: 0.9 },
    { id: 'home_kitchen', label: 'Home & Kitchen', hsCode: '7323.93', indicativeDutyPct: 6.5, defaultWeightKg: 0.8 },
    { id: 'beauty', label: 'Beauty & Personal Care', hsCode: '3304.99', indicativeDutyPct: 5.0, defaultWeightKg: 0.25 },
    { id: 'solar_battery', label: 'Solar & Batteries', hsCode: '8504.40', indicativeDutyPct: 8.0, defaultWeightKg: 12.0 },
];

// ============================================================================
// 2. 2026 GLOBAL DESTINATION RULES REGISTRY (14 MARKETS + CUSTOM)
// ============================================================================

/** Indicative FX reference rates per 1 USD (used for apples-to-apples 6-market comparison & quick FX helper). */
export const REFERENCE_FX_PER_USD: Record<DestinationCountryId, number> = {
    US: 1.0,
    EU: 0.92,
    GB: 0.79,
    CA: 1.39,
    AU: 1.54,
    AE: 3.6725,
    SA: 3.75,
    IN: 84.5,
    PK: 278.5,
    JP: 154.0,
    SG: 1.34,
    CH: 0.88,
    ZA: 18.2,
    BR: 5.85,
    CUSTOM: 1.0,
};

export const DESTINATION_RULES: Record<DestinationCountryId, DestinationRuleSpec> = {
    US: {
        id: 'US',
        name: 'United States',
        currency: 'USD',
        symbol: '$',
        valuationBasis: 'FOB',
        defaultVatGstPct: 0,
        vatLabel: 'Import Sales Tax (0% Federal)',
        defaultDutyPct: 7.5,
        dutyDeMinimisLocal: 0, // Suspended Aug 29, 2025
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'US $800 de minimis was suspended globally from Aug 29, 2025. Duty applies on FOB value + Section 301/reciprocal tariffs + FY 2027 CBP MPF (0.3464%, $34.58–$670.86; $2.77 informal) & Ocean HMF (0.125%).',
    },
    EU: {
        id: 'EU',
        name: 'European Union (EU-27)',
        currency: 'EUR',
        symbol: '€',
        valuationBasis: 'CIF',
        defaultVatGstPct: 20,
        vatLabel: 'Import VAT (IOSS / Border)',
        defaultDutyPct: 6.5,
        dutyDeMinimisLocal: 150, // Replaced July 1, 2026 by flat €3/item B2C duty
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Effective July 1, 2026: EU ended the €150 duty-free exemption and introduced a flat €3 customs duty per item (tariff line) on B2C consignments <= €150 intrinsic value. Import VAT applies from €0.',
    },
    GB: {
        id: 'GB',
        name: 'United Kingdom',
        currency: 'GBP',
        symbol: '£',
        valuationBasis: 'CIF',
        defaultVatGstPct: 20,
        vatLabel: 'UK Import VAT (20%)',
        defaultDutyPct: 6.0,
        dutyDeMinimisLocal: 135,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'UK consignments <= £135 intrinsic value pay 0% customs duty and 20% VAT at point of sale. Consignments > £135 pay CIF duty + 20% Import VAT on (CIF + Duty).',
    },
    CA: {
        id: 'CA',
        name: 'Canada',
        currency: 'CAD',
        symbol: 'C$',
        valuationBasis: 'FOB',
        defaultVatGstPct: 5,
        vatLabel: 'Canada GST / HST',
        defaultDutyPct: 8.0,
        dutyDeMinimisLocal: 150, // Courier USMCA benchmark (postal is CAD 20)
        taxDeMinimisLocal: 40,
        regulatoryNote2026: 'Canada assesses duty on FOB value. Courier de minimis is C$40 for tax and C$150 for duty (postal shipments remain C$20). GST (5%) or provincial HST applies on (FOB + Duty).',
    },
    AU: {
        id: 'AU',
        name: 'Australia',
        currency: 'AUD',
        symbol: 'A$',
        valuationBasis: 'FOB',
        defaultVatGstPct: 10,
        vatLabel: 'Australia GST (10%)',
        defaultDutyPct: 5.0,
        dutyDeMinimisLocal: 1000,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Australia assesses duty on FOB value with a A$1,000 low-value duty threshold. 10% GST applies on (FOB + International Freight + Insurance + Duty).',
    },
    AE: {
        id: 'AE',
        name: 'United Arab Emirates',
        currency: 'AED',
        symbol: 'AED ',
        valuationBasis: 'CIF',
        defaultVatGstPct: 5,
        vatLabel: 'UAE Import VAT (5%)',
        defaultDutyPct: 5.0,
        dutyDeMinimisLocal: 300,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'UAE applies 5% GCC standard customs duty on CIF value (duty-free <= AED 300 for personal/courier parcels) plus 5% VAT on (CIF + Duty).',
    },
    SA: {
        id: 'SA',
        name: 'Saudi Arabia',
        currency: 'SAR',
        symbol: 'SAR ',
        valuationBasis: 'CIF',
        defaultVatGstPct: 15,
        vatLabel: 'Saudi ZATCA VAT (15%)',
        defaultDutyPct: 5.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Saudi Arabia (ZATCA) assesses customs duty (typically 5%–15%) on CIF value plus 15% VAT on (CIF + Duty).',
    },
    IN: {
        id: 'IN',
        name: 'India',
        currency: 'INR',
        symbol: '₹',
        valuationBasis: 'CIF',
        defaultVatGstPct: 18,
        vatLabel: 'India IGST (18%)',
        defaultDutyPct: 10.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'India cascades Basic Customs Duty (BCD) on CIF + 10% Social Welfare Surcharge (SWS) on BCD + IGST on (CIF + BCD + SWS).',
    },
    PK: {
        id: 'PK',
        name: 'Pakistan',
        currency: 'PKR',
        symbol: 'Rs ',
        valuationBasis: 'CIF',
        defaultVatGstPct: 18,
        vatLabel: 'Pakistan Sales Tax (18%)',
        defaultDutyPct: 11.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Pakistan WeBOC/PSW assesses CD + ACD/RD on (CIF + 1% Landing), Sales Tax (18%) on (Assessable + Duties), and Sec 148 Import Income Tax on the cumulative total.',
    },
    JP: {
        id: 'JP',
        name: 'Japan',
        currency: 'JPY',
        symbol: '¥',
        valuationBasis: 'CIF',
        defaultVatGstPct: 10,
        vatLabel: 'Japan Consumption Tax (10%)',
        defaultDutyPct: 5.0,
        dutyDeMinimisLocal: 10000,
        taxDeMinimisLocal: 10000,
        regulatoryNote2026: 'Japan assesses duty on CIF value with a ¥10,000 de minimis exemption (excluding leather/knitwear exceptions) plus 10% Consumption Tax.',
    },
    SG: {
        id: 'SG',
        name: 'Singapore',
        currency: 'SGD',
        symbol: 'S$',
        valuationBasis: 'CIF',
        defaultVatGstPct: 9,
        vatLabel: 'Singapore GST (9%)',
        defaultDutyPct: 0,
        dutyDeMinimisLocal: 400,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Singapore charges 0% customs duty on most non-excise goods and 9% GST on CIF (OVR GST applies to low-value B2C imports <= S$400).',
    },
    CH: {
        id: 'CH',
        name: 'Switzerland',
        currency: 'CHF',
        symbol: 'CHF ',
        valuationBasis: 'CIF',
        defaultVatGstPct: 8.1,
        vatLabel: 'Switzerland MWST (8.1%)',
        defaultDutyPct: 0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 62,
        regulatoryNote2026: 'Switzerland abolished industrial customs duties (0% on most industrial goods) and charges 8.1% Import VAT (MWST) on CIF when tax due >= CHF 5 (~CHF 62 value).',
    },
    ZA: {
        id: 'ZA',
        name: 'South Africa',
        currency: 'ZAR',
        symbol: 'R',
        valuationBasis: 'FOB',
        defaultVatGstPct: 15,
        vatLabel: 'South Africa SARS VAT (15%)',
        defaultDutyPct: 10.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'South Africa (SARS) calculates duty on FOB value and 15% Import VAT on Added Tax Value (ATV = FOB × 1.10 + Duty).',
    },
    BR: {
        id: 'BR',
        name: 'Brazil',
        currency: 'BRL',
        symbol: 'R$',
        valuationBasis: 'CIF',
        defaultVatGstPct: 17,
        vatLabel: 'Brazil ICMS (Cascaded)',
        defaultDutyPct: 20.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Brazil applies Import Duty (II) on CIF (20% under Remessa Conforme <= $50 or standard/60% above) plus grossed-up state ICMS (~17%–20%).',
    },
    CUSTOM: {
        id: 'CUSTOM',
        name: 'Custom Destination (CIF)',
        currency: 'USD',
        symbol: '$',
        valuationBasis: 'CIF',
        defaultVatGstPct: 15,
        vatLabel: 'Import VAT / GST',
        defaultDutyPct: 10.0,
        dutyDeMinimisLocal: 0,
        taxDeMinimisLocal: 0,
        regulatoryNote2026: 'Custom CIF-based destination using your exact entered duty %, additional tariff %, and Import VAT/GST %.',
    },
};

export function createLandedCostPreset(presetId: LandedCostPresetId = 'cn_to_us_fba'): LandedCostInput {
    if (presetId === 'cn_to_eu_parcel_2026') {
        return {
            destination: 'EU',
            channel: 'b2c_parcel',
            shippingMode: 'express_courier',
            allocationMethod: 'value',
            isVatRegisteredBusiness: false,
            freightCost: 18,
            insuranceCost: 2,
            customsBrokerageFee: 0,
            portTerminalFee: 0,
            lastMileDrayageFee: 0,
            vatGstRatePct: 20,
            additionalTariffPct: 0,
            tariffShockPct: 0,
            includeUsMpfHmf: false,
            pakistanLandingPct: 1,
            pakistanIncomeTaxPct: 5.5,
            ddpHandlingFee: 3.5,
            dduRefusalRatePct: 12,
            dduReturnLossPerParcel: 32,
            parcelCount: 1,
            skus: [
                { id: 'sku-1', name: 'Wireless Earbuds', hsCode: '8518.30', unitCost: 65, quantity: 1, weightKgPerUnit: 0.25, dutyRatePct: 4.5, targetSellingPrice: 129 },
                { id: 'sku-2', name: 'Silicone Case', hsCode: '3926.90', unitCost: 25, quantity: 2, weightKgPerUnit: 0.08, dutyRatePct: 6.5, targetSellingPrice: 45 },
            ],
        };
    }

    if (presetId === 'us_to_uk_d2c') {
        return {
            destination: 'GB',
            channel: 'b2c_parcel',
            shippingMode: 'air',
            allocationMethod: 'value',
            isVatRegisteredBusiness: false,
            freightCost: 420,
            insuranceCost: 35,
            customsBrokerageFee: 65,
            portTerminalFee: 45,
            lastMileDrayageFee: 50,
            vatGstRatePct: 20,
            additionalTariffPct: 0,
            tariffShockPct: 0,
            includeUsMpfHmf: false,
            pakistanLandingPct: 1,
            pakistanIncomeTaxPct: 5.5,
            ddpHandlingFee: 12,
            dduRefusalRatePct: 10,
            dduReturnLossPerParcel: 38,
            parcelCount: 25,
            skus: [
                { id: 'sku-1', name: 'Merino Wool Hoodie', hsCode: '6110.11', unitCost: 38, quantity: 120, weightKgPerUnit: 0.55, dutyRatePct: 12.0, targetSellingPrice: 95 },
            ],
        };
    }

    if (presetId === 'cn_to_pk_commercial') {
        return {
            destination: 'PK',
            channel: 'b2b_commercial',
            shippingMode: 'ocean',
            allocationMethod: 'value',
            isVatRegisteredBusiness: true,
            freightCost: 420000,
            insuranceCost: 45000,
            customsBrokerageFee: 85000,
            portTerminalFee: 110000,
            lastMileDrayageFee: 65000,
            vatGstRatePct: 18,
            additionalTariffPct: 7, // ACD + RD
            tariffShockPct: 0,
            includeUsMpfHmf: false,
            pakistanLandingPct: 1,
            pakistanIncomeTaxPct: 5.5,
            ddpHandlingFee: 0,
            dduRefusalRatePct: 5,
            dduReturnLossPerParcel: 25000,
            parcelCount: 1,
            skus: [
                { id: 'sku-1', name: 'Solar Hybrid Inverter 5kW', hsCode: '8504.40', unitCost: 95000, quantity: 40, weightKgPerUnit: 14, dutyRatePct: 11, targetSellingPrice: 165000 },
                { id: 'sku-2', name: 'LiFePO4 Battery Module', hsCode: '8507.60', unitCost: 140000, quantity: 20, weightKgPerUnit: 42, dutyRatePct: 11, targetSellingPrice: 240000 },
            ],
        };
    }

    // Default: China -> US Ocean Freight FBA Multi-SKU Shipment
    return {
        destination: 'US',
        channel: 'b2b_commercial',
        shippingMode: 'ocean',
        allocationMethod: 'value',
        isVatRegisteredBusiness: false,
        freightCost: 1450,
        insuranceCost: 95,
        customsBrokerageFee: 165,
        portTerminalFee: 240,
        lastMileDrayageFee: 320,
        vatGstRatePct: 0,
        additionalTariffPct: 25, // Section 301 / Reciprocal
        tariffShockPct: 0,
        includeUsMpfHmf: true,
        pakistanLandingPct: 1,
        pakistanIncomeTaxPct: 5.5,
        ddpHandlingFee: 45,
        dduRefusalRatePct: 9,
        dduReturnLossPerParcel: 35,
        parcelCount: 10,
        skus: [
            { id: 'sku-1', name: 'Aluminum Laptop Stand', hsCode: '7616.99', unitCost: 14.5, quantity: 500, weightKgPerUnit: 0.65, dutyRatePct: 2.5, targetSellingPrice: 44.99 },
            { id: 'sku-2', name: 'USB-C 100W GaN Charger', hsCode: '8504.40', unitCost: 11.2, quantity: 400, weightKgPerUnit: 0.22, dutyRatePct: 1.5, targetSellingPrice: 36.99 },
        ],
    };
}

// ============================================================================
// 3. CORE CALCULATION ENGINE (EXACT CONSERVATION)
// ============================================================================

export function round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function sanitizeCsvCell(val: string | number | null | undefined): string {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(s)) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
}

export function sanitizeDownloadFilename(rawName: string, fallback = 'landed_cost_report'): string {
    const base = (rawName || '')
        .replace(/[\\/]+/g, '_')
        .replace(/[\x00-\x1f\x7f<>:"|?*]+/g, '_')
        .replace(/^\.+/, '')
        .trim();
    return base ? base.slice(0, 120) : fallback;
}

function finiteNonNeg(val: unknown, fallback: number, max = 1e12): number {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.min(max, n);
}

export function parseLandedCostScenarioJson(rawJson: string): LandedCostInput | null {
    if (!rawJson || rawJson.length > MAX_SCENARIO_JSON_BYTES) return null;
    try {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        const candidate = (parsed && typeof parsed === 'object' && 'input' in parsed && parsed.input && typeof parsed.input === 'object'
            ? parsed.input
            : parsed) as Record<string, unknown>;

        if (!candidate || typeof candidate !== 'object') return null;

        const destKey = String(candidate.destination || '') as DestinationCountryId;
        if (!(destKey in DESTINATION_RULES)) return null;

        const rule = DESTINATION_RULES[destKey];
        const rawSkus = Array.isArray(candidate.skus) ? candidate.skus.slice(0, MAX_LANDED_COST_SKUS) : [];
        if (rawSkus.length === 0) return null;

        const seenSkuIds = new Set<string>();
        const skus: ShipmentSkuInput[] = rawSkus.map((item, idx) => {
            const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const rawId = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : `sku-imp-${idx + 1}`;
            let uniqueId = rawId;
            let suffix = idx + 1;
            while (seenSkuIds.has(uniqueId)) {
                uniqueId = `${rawId.slice(0, 56)}-${suffix}`;
                suffix += 1;
            }
            seenSkuIds.add(uniqueId);
            return {
                id: uniqueId,
                name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 120) : `Imported SKU #${idx + 1}`,
                hsCode: typeof obj.hsCode === 'string' ? obj.hsCode.trim().slice(0, 24) : '',
                unitCost: finiteNonNeg(obj.unitCost, 0),
                quantity: Math.max(1, Math.round(finiteNonNeg(obj.quantity, 1, 10_000_000))),
                weightKgPerUnit: finiteNonNeg(obj.weightKgPerUnit, 0, 100_000),
                dutyRatePct: finiteNonNeg(obj.dutyRatePct, rule.defaultDutyPct, 200),
                targetSellingPrice: finiteNonNeg(obj.targetSellingPrice, 0),
            };
        });

        const channel: ShipmentChannel = candidate.channel === 'b2c_parcel' ? 'b2c_parcel' : 'b2b_commercial';
        const shippingMode: ShippingMode =
            candidate.shippingMode === 'air' || candidate.shippingMode === 'express_courier'
                ? candidate.shippingMode
                : 'ocean';
        const allocationMethod: AllocationMethod = candidate.allocationMethod === 'weight' ? 'weight' : 'value';
        const rawFx = Number(candidate.supplierFxToDest);

        return {
            destination: destKey,
            channel,
            shippingMode,
            allocationMethod,
            isVatRegisteredBusiness: Boolean(candidate.isVatRegisteredBusiness),
            supplierFxToDest: Number.isFinite(rawFx) && rawFx >= 0.0001 && rawFx <= 100_000 ? rawFx : 1,
            freightCost: finiteNonNeg(candidate.freightCost, 0),
            insuranceCost: finiteNonNeg(candidate.insuranceCost, 0),
            customsBrokerageFee: finiteNonNeg(candidate.customsBrokerageFee, 0),
            portTerminalFee: finiteNonNeg(candidate.portTerminalFee, 0),
            lastMileDrayageFee: finiteNonNeg(candidate.lastMileDrayageFee, 0),
            vatGstRatePct: finiteNonNeg(candidate.vatGstRatePct, rule.defaultVatGstPct, 89),
            additionalTariffPct: finiteNonNeg(candidate.additionalTariffPct, 0, 300),
            tariffShockPct: finiteNonNeg(candidate.tariffShockPct, 0, 100),
            includeUsMpfHmf: typeof candidate.includeUsMpfHmf === 'boolean' ? candidate.includeUsMpfHmf : destKey === 'US',
            pakistanLandingPct: finiteNonNeg(candidate.pakistanLandingPct, 1, 20),
            pakistanIncomeTaxPct: finiteNonNeg(candidate.pakistanIncomeTaxPct, 5.5, 50),
            ddpHandlingFee: finiteNonNeg(candidate.ddpHandlingFee, 0),
            dduRefusalRatePct: finiteNonNeg(candidate.dduRefusalRatePct, 0, 100),
            dduReturnLossPerParcel: finiteNonNeg(candidate.dduReturnLossPerParcel, 0),
            parcelCount: Math.max(1, Math.round(finiteNonNeg(candidate.parcelCount, 1, 1_000_000))),
            skus,
        };
    } catch {
        return null;
    }
}

function evaluateDestinationShipment(
    input: LandedCostInput,
    overrideDest?: DestinationCountryId
): Omit<LandedCostReport, 'marketComparison'> {
    const destId = overrideDest ?? input.destination;
    const spec = DESTINATION_RULES[destId];
    const isOverride = Boolean(overrideDest && overrideDest !== input.destination);

    const vatRate = isOverride ? spec.defaultVatGstPct : Math.max(0, input.vatGstRatePct);
    const addTariffPct = isOverride ? 0 : Math.max(0, input.additionalTariffPct);
    const shockPct = Math.max(0, input.tariffShockPct);
    const freight = Math.max(0, input.freightCost);
    const insurance = Math.max(0, input.insuranceCost);
    const brokerage = Math.max(0, input.customsBrokerageFee);
    const portFee = Math.max(0, input.portTerminalFee);
    const drayage = Math.max(0, input.lastMileDrayageFee);
    const sharedFixedFees = brokerage + portFee + drayage;

    const fxMult = input.supplierFxToDest && input.supplierFxToDest > 0 ? input.supplierFxToDest : 1;
    const skus = input.skus.length > 0 ? input.skus : [];
    const totalUnits = skus.reduce((s, k) => s + Math.max(0, k.quantity), 0);
    const totalFobValue = skus.reduce((s, k) => s + Math.max(0, k.unitCost) * fxMult * Math.max(0, k.quantity), 0);
    const totalWeightKg = skus.reduce((s, k) => s + Math.max(0, k.weightKgPerUnit) * Math.max(0, k.quantity), 0);
    const consignmentCount = input.channel === 'b2c_parcel' ? Math.max(1, input.parcelCount) : 1;
    const perParcelFob = totalFobValue / consignmentCount;
    const perParcelCif = (totalFobValue + freight + insurance) / consignmentCount;

    const useWeightAlloc = input.allocationMethod === 'weight' && totalWeightKg > 0;
    const regulatoryAlerts: string[] = [];
    let deMinimisAppliedNote: string | null = null;

    // Shipment-level US MPF & HMF (when destination is US)
    let shipmentUsMpf = 0;
    let shipmentUsHmf = 0;
    if (destId === 'US' && (isOverride || input.includeUsMpfHmf) && totalFobValue > 0) {
        if (perParcelFob > 2500) {
            // FY 2027 CBP Merchandise Processing Fee effective Oct 1, 2026 (0.3464%, min $34.58, max $670.86 per formal entry)
            shipmentUsMpf = Math.min(670.86, Math.max(34.58, perParcelFob * 0.003464)) * consignmentCount;
        } else {
            // FY 2027 Informal automated entry MPF effective Oct 1, 2026 ($2.77 per parcel/entry)
            shipmentUsMpf = 2.77 * consignmentCount;
        }
        if (input.shippingMode === 'ocean') {
            shipmentUsHmf = totalFobValue * 0.00125;
        }
    }

    // Destination-specific 2026 de minimis logic (evaluated per B2C parcel consignment when channel='b2c_parcel')
    const isEuJuly2026FlatDuty =
        destId === 'EU' && input.channel === 'b2c_parcel' && perParcelFob > 0 && perParcelFob <= 150;
    const isUkDutyExempt = destId === 'GB' && perParcelFob > 0 && perParcelFob <= 135;
    const isAuDutyExempt = destId === 'AU' && perParcelFob > 0 && perParcelFob <= 1000;
    const isCaDutyExempt = destId === 'CA' && input.shippingMode === 'express_courier' && perParcelFob > 0 && perParcelFob <= 150;
    const isCaTaxExempt = destId === 'CA' && input.shippingMode === 'express_courier' && perParcelFob > 0 && perParcelFob <= 40;
    const isAeDutyExempt = destId === 'AE' && input.channel === 'b2c_parcel' && perParcelFob > 0 && perParcelFob <= 300;
    const isJpExempt = destId === 'JP' && perParcelFob > 0 && perParcelFob <= 10000;
    const isChBelowMinTax = destId === 'CH' && perParcelCif * (vatRate / 100) < 5;

    if (destId === 'US') {
        regulatoryAlerts.push('US De Minimis Suspended (Aug 2025): All low-value imports incur standard HTS duty + Section 301/reciprocal tariffs.');
    } else if (isEuJuly2026FlatDuty) {
        const flatTotal = skus.length * 3 * consignmentCount;
        deMinimisAppliedNote = `EU July 1, 2026 Rule Active: Per-parcel intrinsic value (€${perParcelFob.toFixed(2)} <= €150) incurs flat €3.00 duty per tariff line × ${consignmentCount} parcel(s) (€${flatTotal.toFixed(2)}) + IOSS Import VAT.`;
        regulatoryAlerts.push(deMinimisAppliedNote);
    } else if (isUkDutyExempt) {
        deMinimisAppliedNote = 'UK £135 Rule Active: 0% customs duty; 20% UK VAT is collected at point of sale by seller/marketplace.';
        regulatoryAlerts.push(deMinimisAppliedNote);
    } else if (isAuDutyExempt) {
        deMinimisAppliedNote = 'Australia A$1,000 Low-Value Rule Active: 0% customs duty; 10% GST still applies on CIF.';
    } else if (isCaDutyExempt) {
        deMinimisAppliedNote = isCaTaxExempt
            ? 'Canada Courier De Minimis (<= C$40): Duty-free and GST/HST-free.'
            : 'Canada Courier Duty De Minimis (<= C$150): 0% duty; GST/HST still applies.';
    } else if (isAeDutyExempt) {
        deMinimisAppliedNote = 'UAE AED 300 Low-Value Parcel Rule: 0% customs duty; 5% VAT applies.';
    } else if (isJpExempt) {
        deMinimisAppliedNote = 'Japan ¥10,000 De Minimis Active: 0% duty and 0% Consumption Tax (standard goods).';
    }

    let totalCustomsValue = 0;
    let totalBaseDuty = 0;
    let totalAdditionalTariff = 0;
    let totalSurcharges = 0;
    let totalImportVatGst = 0;
    let totalCashLandedCost = 0;
    let totalNetCogsCost = 0;

    const skuResults: SkuLandedCostResult[] = skus.map((sku) => {
        const qty = Math.max(0, sku.quantity);
        const unitFobDest = Math.max(0, sku.unitCost) * fxMult;
        const fob = unitFobDest * qty;
        const wt = Math.max(0, sku.weightKgPerUnit) * qty;

        const share = useWeightAlloc
            ? wt / totalWeightKg
            : totalFobValue > 0
                ? fob / totalFobValue
                : skus.length > 0
                    ? 1 / skus.length
                    : 0;

        const allocFreight = freight * share;
        const allocInsurance = insurance * share;
        const cif = fob + allocFreight + allocInsurance;

        // Assessable / Customs Valuation Basis
        let customsVal = spec.valuationBasis === 'FOB' ? fob : cif;
        if (destId === 'PK') {
            customsVal = cif * (1 + Math.max(0, input.pakistanLandingPct) / 100);
        }

        const dutyRate = isOverride ? spec.defaultDutyPct : Math.max(0, sku.dutyRatePct);
        let baseDuty = 0;
        let addTariff = 0;
        let extraSurcharge = 0;

        if (isEuJuly2026FlatDuty) {
            // €3 flat duty per distinct tariff line per parcel (EU July 1, 2026 temporary rule)
            baseDuty = 0;
            addTariff = shockPct > 0 ? customsVal * (shockPct / 100) : 0;
            extraSurcharge = 3.0 * consignmentCount;
        } else if (isUkDutyExempt || isAuDutyExempt || isCaDutyExempt || isAeDutyExempt || isJpExempt) {
            baseDuty = 0;
            addTariff = shockPct > 0 ? customsVal * (shockPct / 100) : 0;
        } else {
            baseDuty = customsVal * (dutyRate / 100);
            addTariff = customsVal * ((addTariffPct + shockPct) / 100);
        }

        // Country-specific cascading surcharges
        if (destId === 'US') {
            extraSurcharge += (shipmentUsMpf + shipmentUsHmf) * share;
        } else if (destId === 'IN') {
            // India 10% Social Welfare Surcharge on BCD
            extraSurcharge += baseDuty * 0.1;
        }

        // Import VAT / GST calculation
        let vatBase = 0;
        if (destId === 'AU') {
            // Australia GST is always on CIF + Duty even though duty is on FOB
            vatBase = cif + baseDuty + addTariff;
        } else if (destId === 'ZA') {
            // South Africa SARS Added Tax Value (ATV) = FOB * 1.10 + Duty
            vatBase = fob * 1.1 + baseDuty + addTariff;
        } else if (destId === 'IN') {
            vatBase = customsVal + baseDuty + addTariff + extraSurcharge;
        } else {
            vatBase = customsVal + baseDuty + addTariff + (isEuJuly2026FlatDuty ? extraSurcharge : 0);
        }

        let importVat = 0;
        if (isCaTaxExempt || isJpExempt) {
            importVat = 0;
        } else if (isChBelowMinTax) {
            importVat = 0; // Swiss CHF 5 consignment-level minimum tax threshold
        } else if (destId === 'BR' && vatRate > 0 && vatRate < 90) {
            // Brazil ICMS is grossed-up ("por dentro"): base / (1 - icms) - base
            const icmsRate = vatRate / 100;
            importVat = (vatBase / (1 - icmsRate)) * icmsRate;
        } else {
            importVat = vatBase * (vatRate / 100);
        }

        // Pakistan Sec 148 Advance Import Income Tax cascades on (Assessable + Duties + Sales Tax)
        if (destId === 'PK') {
            const pkWhtBase = customsVal + baseDuty + addTariff + importVat;
            extraSurcharge += pkWhtBase * (Math.max(0, input.pakistanIncomeTaxPct) / 100);
        }

        const allocFixedFees = sharedFixedFees * share;
        const skuCashLanded = fob + allocFreight + allocInsurance + baseDuty + addTariff + extraSurcharge + importVat + allocFixedFees;
        const skuNetCogs = input.isVatRegisteredBusiness ? skuCashLanded - importVat : skuCashLanded;

        const cashPerUnit = qty > 0 ? skuCashLanded / qty : 0;
        const netPerUnit = qty > 0 ? skuNetCogs / qty : 0;
        const markupOverFobPct = unitFobDest > 0 ? ((netPerUnit - unitFobDest) / unitFobDest) * 100 : 0;

        const actualGrossMarginPct =
            sku.targetSellingPrice > 0 && netPerUnit >= 0
                ? round2(((sku.targetSellingPrice - netPerUnit) / sku.targetSellingPrice) * 100)
                : null;

        totalCustomsValue += customsVal;
        totalBaseDuty += baseDuty;
        totalAdditionalTariff += addTariff;
        totalSurcharges += extraSurcharge;
        totalImportVatGst += importVat;
        totalCashLandedCost += skuCashLanded;
        totalNetCogsCost += skuNetCogs;

        return {
            id: sku.id,
            name: sku.name,
            hsCode: sku.hsCode,
            quantity: qty,
            allocationSharePct: round2(share * 100),
            fobTotal: round2(fob),
            allocatedFreight: round2(allocFreight),
            allocatedInsurance: round2(allocInsurance),
            customsValue: round2(customsVal),
            baseDuty: round2(baseDuty),
            additionalTariff: round2(addTariff),
            surchargesAndFees: round2(extraSurcharge + allocFixedFees),
            importVatGst: round2(importVat),
            totalCashLandedCost: round2(skuCashLanded),
            totalNetCogsCost: round2(skuNetCogs),
            cashLandedPerUnit: round2(cashPerUnit),
            netCogsPerUnit: round2(netPerUnit),
            markupOverFobPct: round2(markupOverFobPct),
            priceFor30PctMargin: round2(netPerUnit / 0.7),
            priceFor40PctMargin: round2(netPerUnit / 0.6),
            priceFor50PctMargin: round2(netPerUnit / 0.5),
            priceFor60PctMargin: round2(netPerUnit / 0.4),
            actualGrossMarginPct,
        };
    });

    // DDP vs DAP/DDU True-Cost Comparison
    const parcels = Math.max(1, input.parcelCount);
    const borderTaxesTotal = totalBaseDuty + totalAdditionalTariff + totalSurcharges + totalImportVatGst;
    const netNonRecoverableBorderTaxes = input.isVatRegisteredBusiness
        ? totalBaseDuty + totalAdditionalTariff + totalSurcharges
        : borderTaxesTotal;
    const ddpHandlingTotal = Math.max(0, input.ddpHandlingFee) * parcels;
    const ddpTotalCost = totalFobValue + freight + insurance + sharedFixedFees + netNonRecoverableBorderTaxes + ddpHandlingTotal;

    const refusalFrac = Math.min(1, Math.max(0, input.dduRefusalRatePct / 100));
    const expectedRefusedParcels = parcels * refusalFrac;
    const dduRefusalLossTotal = expectedRefusedParcels * Math.max(0, input.dduReturnLossPerParcel);
    const dduExpectedTotalCost = totalFobValue + freight + insurance + dduRefusalLossTotal;

    const ddpBorderDelta = netNonRecoverableBorderTaxes + sharedFixedFees + ddpHandlingTotal;
    const rawBreakEvenPct =
        input.dduReturnLossPerParcel > 0 && parcels > 0
            ? (ddpBorderDelta / (parcels * input.dduReturnLossPerParcel)) * 100
            : null;
    const breakEvenRefusalRatePct =
        rawBreakEvenPct !== null && rawBreakEvenPct <= 100 ? round2(rawBreakEvenPct) : null;

    const recommendedIncoterm: 'DDP' | 'DAP / DDU' = ddpTotalCost <= dduExpectedTotalCost ? 'DDP' : 'DAP / DDU';

    const blendedCashPerUnit = totalUnits > 0 ? totalCashLandedCost / totalUnits : 0;
    const blendedNetCogsPerUnit = totalUnits > 0 ? totalNetCogsCost / totalUnits : 0;
    const effectiveLandedMultiplier = totalFobValue > 0 ? totalCashLandedCost / totalFobValue : 0;
    const effectiveDutyAndTaxPct = totalFobValue > 0 ? (borderTaxesTotal / totalFobValue) * 100 : 0;

    return {
        destinationSpec: spec,
        totalUnits,
        totalWeightKg: round2(totalWeightKg),
        totalFobValue: round2(totalFobValue),
        totalFreightAndInsurance: round2(freight + insurance),
        totalCustomsValue: round2(totalCustomsValue),
        totalBaseDuty: round2(totalBaseDuty),
        totalAdditionalTariff: round2(totalAdditionalTariff),
        totalSurcharges: round2(totalSurcharges),
        totalImportVatGst: round2(totalImportVatGst),
        totalBrokeragePortDrayage: round2(sharedFixedFees),
        totalCashLandedCost: round2(totalCashLandedCost),
        totalNetCogsCost: round2(totalNetCogsCost),
        blendedCashPerUnit: round2(blendedCashPerUnit),
        blendedNetCogsPerUnit: round2(blendedNetCogsPerUnit),
        effectiveLandedMultiplier: round2(effectiveLandedMultiplier),
        effectiveDutyAndTaxPct: round2(effectiveDutyAndTaxPct),
        deMinimisAppliedNote,
        regulatoryAlerts,
        skuResults,
        ddpVsDdu: {
            ddpTotalCost: round2(ddpTotalCost),
            dduExpectedTotalCost: round2(dduExpectedTotalCost),
            ddpPerParcel: round2(ddpTotalCost / parcels),
            dduPerParcel: round2(dduExpectedTotalCost / parcels),
            expectedRefusedParcels: round2(expectedRefusedParcels),
            dduRefusalLossTotal: round2(dduRefusalLossTotal),
            breakEvenRefusalRatePct,
            recommendedIncoterm,
            savingsWithRecommended: round2(Math.abs(ddpTotalCost - dduExpectedTotalCost)),
        },
    };
}

const BENCHMARK_MARKETS: DestinationCountryId[] = ['US', 'EU', 'GB', 'CA', 'AU', 'AE'];

export function calculateLandedCost(input: LandedCostInput): LandedCostReport {
    const primary = evaluateDestinationShipment(input);
    const primaryFxPerUsd = REFERENCE_FX_PER_USD[input.destination] || 1;

    const targetMarkets: DestinationCountryId[] = BENCHMARK_MARKETS.includes(input.destination)
        ? BENCHMARK_MARKETS
        : [input.destination, ...BENCHMARK_MARKETS];

    const marketComparison: MarketComparisonRow[] = targetMarkets.map((dest) => {
        if (dest === input.destination) {
            return {
                destination: dest,
                name: primary.destinationSpec.name,
                currency: primary.destinationSpec.currency,
                symbol: primary.destinationSpec.symbol,
                valuationBasis: primary.destinationSpec.valuationBasis,
                totalDutiesAndTariffs: round2(primary.totalBaseDuty + primary.totalAdditionalTariff + primary.totalSurcharges),
                totalImportVatGst: primary.totalImportVatGst,
                totalCashLandedCost: primary.totalCashLandedCost,
                cashLandedPerUnit: primary.blendedCashPerUnit,
                primaryCurrencyLandedTotal: primary.totalCashLandedCost,
                effectiveTaxBurdenPct: primary.effectiveDutyAndTaxPct,
            };
        }

        const destFxPerUsd = REFERENCE_FX_PER_USD[dest] || 1;
        const fxScale = destFxPerUsd / primaryFxPerUsd;
        const scaledInput: LandedCostInput = {
            ...input,
            supplierFxToDest: 1,
            freightCost: input.freightCost * fxScale,
            insuranceCost: input.insuranceCost * fxScale,
            customsBrokerageFee: input.customsBrokerageFee * fxScale,
            portTerminalFee: input.portTerminalFee * fxScale,
            lastMileDrayageFee: input.lastMileDrayageFee * fxScale,
            ddpHandlingFee: input.ddpHandlingFee * fxScale,
            dduReturnLossPerParcel: input.dduReturnLossPerParcel * fxScale,
            skus: input.skus.map((s) => ({
                ...s,
                unitCost: s.unitCost * (input.supplierFxToDest && input.supplierFxToDest > 0 ? input.supplierFxToDest : 1) * fxScale,
                targetSellingPrice: s.targetSellingPrice * fxScale,
            })),
        };
        const sim = evaluateDestinationShipment(scaledInput, dest);
        return {
            destination: dest,
            name: sim.destinationSpec.name,
            currency: sim.destinationSpec.currency,
            symbol: sim.destinationSpec.symbol,
            valuationBasis: sim.destinationSpec.valuationBasis,
            totalDutiesAndTariffs: round2(sim.totalBaseDuty + sim.totalAdditionalTariff + sim.totalSurcharges),
            totalImportVatGst: sim.totalImportVatGst,
            totalCashLandedCost: sim.totalCashLandedCost,
            cashLandedPerUnit: sim.blendedCashPerUnit,
            primaryCurrencyLandedTotal: round2(sim.totalCashLandedCost / fxScale),
            effectiveTaxBurdenPct: sim.effectiveDutyAndTaxPct,
        };
    });

    return {
        ...primary,
        marketComparison,
    };
}

// ============================================================================
// 4. 3-SHEET IMPORTER EXCEL (.XLSX), RFC-4180 CSV & JSON EXPORTERS
// ============================================================================

function formatCsvRow(cells: Array<string | number | null | undefined>): string {
    return cells
        .map((c) => {
            const safe = sanitizeCsvCell(c);
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

export async function exportLandedCostReport(
    input: LandedCostInput,
    report: LandedCostReport,
    format: 'xlsx' | 'csv' | 'json'
): Promise<{ fileName: string; mimeType: string; textContent?: string; binaryContent?: Uint8Array }> {
    if (format === 'json') {
        return {
            fileName: `landed_cost_${input.destination.toLowerCase()}.json`,
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify({ input, report }, null, 2),
        };
    }

    if (format === 'csv') {
        const header = [
            'SKU', 'HS_Code', 'Qty', 'Allocation_%', 'FOB_Total', 'Freight', 'Insurance',
            'Customs_Value', 'Base_Duty', 'Add_Tariff', 'Surcharges_Fees', 'Import_VAT_GST',
            'Cash_Landed_Total', 'Net_COGS_Total', 'Cash_Per_Unit', 'Net_COGS_Per_Unit',
            'Price_30%_GM', 'Price_40%_GM', 'Price_50%_GM', 'Price_60%_GM', 'Actual_GM_%',
        ];
        const rows = [
            formatCsvRow(header),
            ...report.skuResults.map((s) =>
                formatCsvRow([
                    s.name, s.hsCode, s.quantity, s.allocationSharePct, s.fobTotal, s.allocatedFreight,
                    s.allocatedInsurance, s.customsValue, s.baseDuty, s.additionalTariff,
                    s.surchargesAndFees, s.importVatGst, s.totalCashLandedCost, s.totalNetCogsCost,
                    s.cashLandedPerUnit, s.netCogsPerUnit, s.priceFor30PctMargin, s.priceFor40PctMargin, s.priceFor50PctMargin,
                    s.priceFor60PctMargin, s.actualGrossMarginPct ?? 'N/A',
                ])
            ),
        ];
        return {
            fileName: `landed_cost_skus_${input.destination.toLowerCase()}.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + rows.join('\r\n'),
        };
    }

    // 3-Sheet Importer Excel (.xlsx) — dynamically imported on demand (B-01)
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const wsSku = XLSX.utils.aoa_to_sheet([
        [
            'SKU', 'HS Code', 'Qty', 'Alloc %', 'FOB Total', 'Freight', 'Insurance', 'Customs Val',
            'Base Duty', 'Add Tariff', 'Surcharges & Fees', 'Import VAT/GST', 'Cash Landed',
            'Net COGS', 'Cash/Unit', 'Net COGS/Unit', '30% GM Price', '40% GM Price', '50% GM Price', '60% GM Price', 'Actual GM %',
        ],
        ...report.skuResults.map((s) => [
            sanitizeCsvCell(s.name), sanitizeCsvCell(s.hsCode), s.quantity, s.allocationSharePct,
            s.fobTotal, s.allocatedFreight, s.allocatedInsurance, s.customsValue, s.baseDuty,
            s.additionalTariff, s.surchargesAndFees, s.importVatGst, s.totalCashLandedCost,
            s.totalNetCogsCost, s.cashLandedPerUnit, s.netCogsPerUnit, s.priceFor30PctMargin,
            s.priceFor40PctMargin, s.priceFor50PctMargin, s.priceFor60PctMargin, s.actualGrossMarginPct ?? 'N/A',
        ]),
    ]);
    wsSku['!cols'] = Array(21).fill({ wch: 15 });
    XLSX.utils.book_append_sheet(wb, wsSku, 'SKU_Landed_Cost');

    const wsMarkets = XLSX.utils.aoa_to_sheet([
        ['DDP vs DAP/DDU Comparison', 'Value'],
        ['Recommended Incoterm', report.ddpVsDdu.recommendedIncoterm],
        ['DDP Total Landed Cost', report.ddpVsDdu.ddpTotalCost],
        ['DAP/DDU Expected Total Cost (incl. Refusal Loss)', report.ddpVsDdu.dduExpectedTotalCost],
        ['Break-Even DDU Refusal Rate (%)', report.ddpVsDdu.breakEvenRefusalRatePct ?? 'N/A'],
        ['', ''],
        ['6-Market Comparison (FX-Normalized)', 'Currency', 'Valuation Basis', 'Duties & Tariffs (Local)', 'Import VAT/GST (Local)', 'Cash Landed (Local)', 'Tax Burden %'],
        ...report.marketComparison.map((m) => [
            sanitizeCsvCell(m.name), sanitizeCsvCell(m.currency), m.valuationBasis, m.totalDutiesAndTariffs, m.totalImportVatGst,
            m.totalCashLandedCost, m.effectiveTaxBurdenPct,
        ]),
    ]);
    wsMarkets['!cols'] = [{ wch: 36 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsMarkets, 'DDP_vs_DDU_And_Markets');

    const wsExec = XLSX.utils.aoa_to_sheet([
        ['Customs & Landed Cost Summary', 'Value'],
        ['Destination', sanitizeCsvCell(report.destinationSpec.name)],
        ['Currency', sanitizeCsvCell(report.destinationSpec.currency)],
        ['Legal Valuation Basis', sanitizeCsvCell(report.destinationSpec.valuationBasis)],
        ['Total Units', report.totalUnits],
        ['Total FOB Product Value', report.totalFobValue],
        ['Total Freight & Insurance', report.totalFreightAndInsurance],
        ['Total Customs Duty + Tariffs + Surcharges', round2(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges)],
        ['Total Import VAT / GST', report.totalImportVatGst],
        ['Brokerage, Port & Drayage Fees', report.totalBrokeragePortDrayage],
        ['Total Cash Landed Cost', report.totalCashLandedCost],
        ['True Net COGS (After VAT Recovery)', report.totalNetCogsCost],
        ['Blended Cash Landed / Unit', report.blendedCashPerUnit],
        ['Blended Net COGS / Unit', report.blendedNetCogsPerUnit],
        ['Effective Landed Multiplier (vs FOB)', report.effectiveLandedMultiplier],
    ]);
    wsExec['!cols'] = [{ wch: 42 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsExec, 'Customs_Executive_Summary');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: `global_landed_cost_${input.destination.toLowerCase()}.xlsx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}

// END OF FILE: lib/globalLandedCostEngine.ts