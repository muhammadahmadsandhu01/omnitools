'use client';

import React, { useState, useMemo } from 'react';
import {
    ShieldCheck,
    Sparkles,
    Plus,
    Trash2,
    FileSpreadsheet,
    Download,
    Code2,
    AlertTriangle,
    Ship,
    Scale,
    BarChart3,
    Globe2,
    RotateCcw,
    Copy,
    Check,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend,
} from 'recharts';
import {
    DESTINATION_RULES,
    REFERENCE_FX_PER_USD,
    calculateLandedCost,
    createLandedCostPreset,
    exportLandedCostReport,
    type AllocationMethod,
    type DestinationCountryId,
    type LandedCostInput,
    type LandedCostPresetId,
    type ShipmentChannel,
    type ShipmentSkuInput,
    type ShippingMode,
} from '@/lib/globalLandedCostEngine';

function fmtMoney(val: number, symbol: string, decimals = 2): string {
    const sign = val < 0 ? '-' : '';
    return `${sign}${symbol}${Math.abs(val).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    })}`;
}

/** Extracts a finite numeric value from Recharts tooltip payloads (including tuple range values). */
function toTooltipNumber(val: number | string | readonly (number | string)[] | undefined): number {
    const raw = Array.isArray(val) ? val[0] : val;
    const num = Number(raw ?? 0);
    return Number.isFinite(num) ? num : 0;
}

export default function GlobalLandedCostCalculator() {
    const [input, setInput] = useState<LandedCostInput>(() => createLandedCostPreset('cn_to_us_fba'));
    const [activeTab, setActiveTab] = useState<'shipment' | 'ddp_ddu' | 'charts' | 'markets'>('shipment');
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

    const report = useMemo(() => calculateLandedCost(input), [input]);
    const sym = report.destinationSpec.symbol;

    const handleLoadPreset = (presetId: LandedCostPresetId) => {
        setInput(createLandedCostPreset(presetId));
        setStatusMessage(`Loaded ${presetId.replace(/_/g, ' ')} preset.`);
    };

    const handleChangeDestination = (dest: DestinationCountryId) => {
        const rule = DESTINATION_RULES[dest];
        setInput((prev) => ({
            ...prev,
            destination: dest,
            supplierFxToDest: 1,
            vatGstRatePct: rule.defaultVatGstPct,
            includeUsMpfHmf: dest === 'US',
            additionalTariffPct: dest === 'US' ? prev.additionalTariffPct : dest === 'PK' ? 7 : 0,
        }));
        setStatusMessage(`Switched destination to ${rule.name} (${rule.valuationBasis} valuation).`);
    };

    const handleUpdateSku = (id: string, patch: Partial<ShipmentSkuInput>) => {
        setInput((prev) => ({
            ...prev,
            skus: prev.skus.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }));
    };

    const handleAddSku = () => {
        if (input.skus.length >= 50) return;
        const idx = input.skus.length + 1;
        const rule = DESTINATION_RULES[input.destination];
        setInput((prev) => ({
            ...prev,
            skus: [
                ...prev.skus,
                {
                    id: `sku-${Date.now()}`,
                    name: `Product SKU #${idx}`,
                    hsCode: '8471.30',
                    unitCost: 20,
                    quantity: 100,
                    weightKgPerUnit: 0.5,
                    dutyRatePct: rule.defaultDutyPct,
                    targetSellingPrice: 55,
                },
            ],
        }));
    };

    const handleRemoveSku = (id: string) => {
        if (input.skus.length <= 1) return;
        setInput((prev) => ({
            ...prev,
            skus: prev.skus.filter((s) => s.id !== id),
        }));
    };

    const handleExport = (format: 'xlsx' | 'csv' | 'json') => {
        const out = exportLandedCostReport(input, report, format);
        const blob = out.binaryContent
            ? new Blob([out.binaryContent as unknown as BlobPart], { type: out.mimeType })
            : new Blob([out.textContent || ''], { type: out.mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = out.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setStatusMessage(`Exported ${out.fileName} locally.`);
    };

    const handleCopySummary = async () => {
        const lines = [
            `Landed Cost Summary — ${report.destinationSpec.name} (${report.destinationSpec.currency}, ${report.destinationSpec.valuationBasis})`,
            `Total Units: ${report.totalUnits} | FOB: ${fmtMoney(report.totalFobValue, sym)} | Freight+Ins: ${fmtMoney(report.totalFreightAndInsurance, sym)}`,
            `Duties+Tariffs+Surcharges: ${fmtMoney(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges, sym)} | ${report.destinationSpec.vatLabel}: ${fmtMoney(report.totalImportVatGst, sym)}`,
            `Cash Landed Total: ${fmtMoney(report.totalCashLandedCost, sym)} (${fmtMoney(report.blendedCashPerUnit, sym)}/unit)`,
            `True Net COGS: ${fmtMoney(report.totalNetCogsCost, sym)} (${fmtMoney(report.blendedNetCogsPerUnit, sym)}/unit) | Recommended Incoterm: ${report.ddpVsDdu.recommendedIncoterm}`,
        ];
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopiedSummary(true);
            setStatusMessage('Copied executive landed cost summary to clipboard.');
            setTimeout(() => setCopiedSummary(false), 1800);
        } catch {
            setStatusMessage('Clipboard permission blocked — use CSV/Excel download instead.');
        }
    };

    const costStackData = useMemo(
        () => [
            {
                name: 'Shipment Cost Layers',
                ProductFOB: report.totalFobValue,
                FreightIns: report.totalFreightAndInsurance,
                DutiesTariffs: Number((report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges).toFixed(2)),
                ImportVatGst: report.totalImportVatGst,
                BrokeragePort: report.totalBrokeragePortDrayage,
            },
        ],
        [report]
    );

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Zero-Upload Privacy Banner & Destination Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local 2026 Customs Engine:</strong> Supplier FOB quotes, HS duty rates, and landed cost margins never leave your browser.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Destination Market"
                        value={input.destination}
                        onChange={(e) => handleChangeDestination(e.target.value as DestinationCountryId)}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                        {(Object.keys(DESTINATION_RULES) as DestinationCountryId[]).map((id) => (
                            <option key={id} value={id}>
                                {DESTINATION_RULES[id].name} ({DESTINATION_RULES[id].currency} · {DESTINATION_RULES[id].valuationBasis})
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => handleLoadPreset('cn_to_us_fba')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                    </button>
                </div>
            </div>

            {/* 1-Click Global Trade Presets & 3 Exporters */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        Corridor Presets:
                    </span>
                    {(
                        [
                            ['cn_to_us_fba', 'CN → US Ocean FBA'],
                            ['cn_to_eu_parcel_2026', 'CN → EU €115 Parcel (July 2026 €3 Rule)'],
                            ['us_to_uk_d2c', 'US → UK >£135 D2C'],
                            ['cn_to_pk_commercial', 'CN → PK Commercial'],
                        ] as const
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => handleLoadPreset(id)}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleExport('xlsx')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        3-Sheet Excel
                    </button>
                    <button
                        type="button"
                        onClick={() => handleExport('csv')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                        <Download className="w-3.5 h-3.5" />
                        CSV
                    </button>
                    <button
                        type="button"
                        onClick={() => handleExport('json')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                        <Code2 className="w-3.5 h-3.5" />
                        JSON
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleCopySummary()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                        {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSummary ? 'Copied' : 'Copy Summary'}
                    </button>
                </div>
            </div>

            {/* Executive Landed Cost KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Cash Landed Cost</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-slate-900 dark:text-white">
                        {fmtMoney(report.totalCashLandedCost, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        {fmtMoney(report.blendedCashPerUnit, sym)}/unit · {report.effectiveLandedMultiplier.toFixed(2)}× FOB
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">True Net COGS</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                        {fmtMoney(report.totalNetCogsCost, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        {fmtMoney(report.blendedNetCogsPerUnit, sym)}/unit {input.isVatRegisteredBusiness ? '(ex-VAT)' : '(incl. VAT)'}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Customs Duty + Tariffs</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-rose-600 dark:text-rose-400">
                        {fmtMoney(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        Basis: <strong>{report.destinationSpec.valuationBasis}</strong> ({fmtMoney(report.totalCustomsValue, sym, 0)})
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">{report.destinationSpec.vatLabel}</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-amber-600 dark:text-amber-400">
                        {fmtMoney(report.totalImportVatGst, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        Rate: {input.vatGstRatePct}% {input.isVatRegisteredBusiness ? '(Reclaimable)' : '(Non-Recoverable)'}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Freight, Ins. &amp; Port</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-blue-600 dark:text-blue-400">
                        {fmtMoney(report.totalFreightAndInsurance + report.totalBrokeragePortDrayage, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        {report.totalUnits.toLocaleString()} units · {report.totalWeightKg} kg
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Border Tax Burden</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-slate-900 dark:text-white">
                        {report.effectiveDutyAndTaxPct.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        Best Incoterm: <strong>{report.ddpVsDdu.recommendedIncoterm}</strong>
                    </div>
                </div>
            </div>

            {/* 2026 Regulatory Notice Bar */}
            <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 p-3.5 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                    <div>
                        <strong>{report.destinationSpec.name} (2026 Rule):</strong> {report.destinationSpec.regulatoryNote2026}
                    </div>
                    {report.deMinimisAppliedNote && (
                        <div className="font-bold text-emerald-700 dark:text-emerald-300">{report.deMinimisAppliedNote}</div>
                    )}
                </div>
            </div>

            {/* Main 4-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    {(
                        [
                            ['shipment', 'Multi-SKU Shipment & Duty Breakdown', Ship],
                            ['ddp_ddu', 'DDP vs. DAP/DDU Refusal Simulator', Scale],
                            ['charts', 'Cost Stack & Tariff Shock Charts', BarChart3],
                            ['markets', '6-Market Comparison & 2026 Rules', Globe2],
                        ] as const
                    ).map(([id, label, Icon]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setActiveTab(id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === id
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* TAB 1: MULTI-SKU SHIPMENT & SHARED LOGISTICS */}
                {activeTab === 'shipment' && (
                    <div className="p-5 space-y-6 text-xs">
                        {/* Shared Shipment & Tax Controls */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Channel</span>
                                <select
                                    value={input.channel}
                                    onChange={(e) => setInput((p) => ({ ...p, channel: e.target.value as ShipmentChannel }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2"
                                >
                                    <option value="b2b_commercial">B2B Commercial</option>
                                    <option value="b2c_parcel">B2C E-Commerce Parcel</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Shipping Mode</span>
                                <select
                                    value={input.shippingMode}
                                    onChange={(e) => setInput((p) => ({ ...p, shippingMode: e.target.value as ShippingMode }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2"
                                >
                                    <option value="ocean">Ocean Freight</option>
                                    <option value="air">Air Freight</option>
                                    <option value="express_courier">Express Courier</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Allocate Shared Costs By</span>
                                <select
                                    value={input.allocationMethod}
                                    onChange={(e) => setInput((p) => ({ ...p, allocationMethod: e.target.value as AllocationMethod }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2"
                                >
                                    <option value="value">FOB Value ($)</option>
                                    <option value="weight">Shipment Weight (kg)</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Freight ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.freightCost}
                                    onChange={(e) => setInput((p) => ({ ...p, freightCost: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Insurance ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.insuranceCost}
                                    onChange={(e) => setInput((p) => ({ ...p, insuranceCost: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Brokerage ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.customsBrokerageFee}
                                    onChange={(e) => setInput((p) => ({ ...p, customsBrokerageFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Port / Terminal ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.portTerminalFee}
                                    onChange={(e) => setInput((p) => ({ ...p, portTerminalFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Drayage / Delivery ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.lastMileDrayageFee}
                                    onChange={(e) => setInput((p) => ({ ...p, lastMileDrayageFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Import VAT / GST (%)</span>
                                <input
                                    type="number"
                                    min={0}
                                    max={50}
                                    step="0.1"
                                    value={input.vatGstRatePct}
                                    onChange={(e) => setInput((p) => ({ ...p, vatGstRatePct: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">Add&apos;l Tariff / Sec 301 (%)</span>
                                <input
                                    type="number"
                                    min={0}
                                    max={200}
                                    step="0.5"
                                    value={input.additionalTariffPct}
                                    onChange={(e) => setInput((p) => ({ ...p, additionalTariffPct: Math.max(0, Number(e.target.value) || 0) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-500 block font-semibold">
                                    Supplier FX → {report.destinationSpec.currency}
                                </span>
                                <div className="flex items-center gap-1">
                                    <input
                                        type="number"
                                        min={0.01}
                                        step="0.01"
                                        aria-label="Supplier Currency FX Multiplier"
                                        value={input.supplierFxToDest ?? 1}
                                        onChange={(e) =>
                                            setInput((p) => ({
                                                ...p,
                                                supplierFxToDest: Math.max(0.01, Number(e.target.value) || 1),
                                            }))
                                        }
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-mono"
                                    />
                                    {input.destination !== 'US' && input.destination !== 'CUSTOM' && (
                                        <button
                                            type="button"
                                            title={`Set indicative USD → ${report.destinationSpec.currency} rate (${REFERENCE_FX_PER_USD[input.destination]})`}
                                            onClick={() =>
                                                setInput((p) => ({
                                                    ...p,
                                                    supplierFxToDest: REFERENCE_FX_PER_USD[p.destination] || 1,
                                                }))
                                            }
                                            className="shrink-0 rounded-lg border border-blue-200 dark:border-blue-800 px-2 py-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                                        >
                                            USD
                                        </button>
                                    )}
                                </div>
                            </label>

                            <div className="col-span-2 flex flex-wrap items-end gap-4 pb-1.5">
                                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={input.isVatRegisteredBusiness}
                                        onChange={(e) => setInput((p) => ({ ...p, isVatRegisteredBusiness: e.target.checked }))}
                                        className="rounded accent-blue-600"
                                    />
                                    VAT-Registered Business (Reclaim Import VAT from Net COGS)
                                </label>
                                {input.destination === 'US' && (
                                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={input.includeUsMpfHmf}
                                            onChange={(e) => setInput((p) => ({ ...p, includeUsMpfHmf: e.target.checked }))}
                                            className="rounded accent-blue-600"
                                        />
                                        Include US MPF &amp; Ocean HMF
                                    </label>
                                )}
                                {input.destination === 'PK' && (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <label className="inline-flex items-center gap-1.5 font-semibold">
                                            <span className="text-slate-500">Landing %:</span>
                                            <input
                                                type="number"
                                                min={0}
                                                max={10}
                                                step="0.5"
                                                value={input.pakistanLandingPct}
                                                onChange={(e) => setInput((p) => ({ ...p, pakistanLandingPct: Math.max(0, Number(e.target.value) || 0) }))}
                                                className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 font-mono"
                                            />
                                        </label>
                                        <label className="inline-flex items-center gap-1.5 font-semibold">
                                            <span className="text-slate-500">Sec 148 Tax %:</span>
                                            <input
                                                type="number"
                                                min={0}
                                                max={25}
                                                step="0.5"
                                                value={input.pakistanIncomeTaxPct}
                                                onChange={(e) => setInput((p) => ({ ...p, pakistanIncomeTaxPct: Math.max(0, Number(e.target.value) || 0) }))}
                                                className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 font-mono"
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Multi-SKU Editor Table */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Shipment SKUs ({input.skus.length} / 50)
                                </h3>
                                <button
                                    type="button"
                                    disabled={input.skus.length >= 50}
                                    onClick={handleAddSku}
                                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    Add SKU
                                </button>
                            </div>

                            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                            <th className="py-2.5 px-2.5">Product / HS Code</th>
                                            <th className="py-2.5 px-2">Unit FOB ({sym})</th>
                                            <th className="py-2.5 px-2">Qty</th>
                                            <th className="py-2.5 px-2">Wt (kg)</th>
                                            <th className="py-2.5 px-2">Duty %</th>
                                            <th className="py-2.5 px-2">Sell Price ({sym})</th>
                                            <th className="py-2.5 px-2 text-right">Net COGS / Unit</th>
                                            <th className="py-2.5 px-2 text-right">50% GM Price</th>
                                            <th className="py-2.5 px-2 text-right">Actual GM</th>
                                            <th className="py-2.5 px-2"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {input.skus.map((sku, idx) => {
                                            const r = report.skuResults[idx];
                                            return (
                                                <tr key={sku.id}>
                                                    <td className="py-2 px-2.5 min-w-[165px] space-y-1">
                                                        <input
                                                            type="text"
                                                            value={sku.name}
                                                            aria-label="SKU Name"
                                                            onChange={(e) => handleUpdateSku(sku.id, { name: e.target.value })}
                                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-semibold"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={sku.hsCode}
                                                            aria-label="HS Code"
                                                            onChange={(e) => handleUpdateSku(sku.id, { hsCode: e.target.value })}
                                                            placeholder="HS Code"
                                                            className="w-28 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-0.5 font-mono text-[10px]"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            step="0.5"
                                                            aria-label="Unit FOB Cost"
                                                            value={sku.unitCost}
                                                            onChange={(e) => handleUpdateSku(sku.id, { unitCost: Math.max(0, Number(e.target.value) || 0) })}
                                                            className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            aria-label="Quantity"
                                                            value={sku.quantity}
                                                            onChange={(e) => handleUpdateSku(sku.id, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                                                            className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            step="0.1"
                                                            aria-label="Unit Weight kg"
                                                            value={sku.weightKgPerUnit}
                                                            onChange={(e) => handleUpdateSku(sku.id, { weightKgPerUnit: Math.max(0, Number(e.target.value) || 0) })}
                                                            className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={150}
                                                            step="0.5"
                                                            aria-label="Customs Duty Percent"
                                                            value={sku.dutyRatePct}
                                                            onChange={(e) => handleUpdateSku(sku.id, { dutyRatePct: Math.max(0, Number(e.target.value) || 0) })}
                                                            className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            step="0.5"
                                                            aria-label="Target Selling Price"
                                                            value={sku.targetSellingPrice}
                                                            onChange={(e) => handleUpdateSku(sku.id, { targetSellingPrice: Math.max(0, Number(e.target.value) || 0) })}
                                                            className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                                                        {fmtMoney(r.netCogsPerUnit, sym)}
                                                        <div className="text-[10px] font-normal text-slate-500">+{r.markupOverFobPct.toFixed(0)}% vs FOB</div>
                                                    </td>
                                                    <td className="py-2 px-2 text-right font-mono text-blue-600 dark:text-blue-400 font-bold">
                                                        {fmtMoney(r.priceFor50PctMargin, sym)}
                                                    </td>
                                                    <td className={`py-2 px-2 text-right font-mono font-bold ${(r.actualGrossMarginPct ?? 0) >= 40 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                        {r.actualGrossMarginPct !== null ? `${r.actualGrossMarginPct.toFixed(1)}%` : '—'}
                                                    </td>
                                                    <td className="py-2 px-2">
                                                        {input.skus.length > 1 && (
                                                            <button
                                                                type="button"
                                                                aria-label="Remove SKU"
                                                                onClick={() => handleRemoveSku(sku.id)}
                                                                className="text-slate-400 hover:text-rose-600 p-1"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: DDP VS DAP/DDU REFUSAL RISK SIMULATOR */}
                {activeTab === 'ddp_ddu' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Cross-Border DDU Buyer Refusal Risk Parameters
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Number of Parcels / Orders</span>
                                    <input
                                        type="number"
                                        min={1}
                                        value={input.parcelCount}
                                        onChange={(e) => setInput((p) => ({ ...p, parcelCount: Math.max(1, Number(e.target.value) || 1) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">DDP Carrier Handling ({sym}/parcel)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.5"
                                        value={input.ddpHandlingFee}
                                        onChange={(e) => setInput((p) => ({ ...p, ddpHandlingFee: Math.max(0, Number(e.target.value) || 0) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Expected DDU Refusal Rate (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={60}
                                        step="1"
                                        value={input.dduRefusalRatePct}
                                        onChange={(e) => setInput((p) => ({ ...p, dduRefusalRatePct: Math.min(60, Math.max(0, Number(e.target.value) || 0)) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Loss per Refused Parcel ({sym})</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.dduReturnLossPerParcel}
                                        onChange={(e) => setInput((p) => ({ ...p, dduReturnLossPerParcel: Math.max(0, Number(e.target.value) || 0) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-5 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-slate-900 dark:text-white">Recommended Incoterm</span>
                                <span className="rounded-full bg-blue-600 text-white px-3 py-1 text-xs font-black">
                                    {report.ddpVsDdu.recommendedIncoterm}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                                    <div className="text-[10px] text-slate-500">DDP Seller Total Cost</div>
                                    <div className="text-base font-black font-mono">{fmtMoney(report.ddpVsDdu.ddpTotalCost, sym)}</div>
                                    <div className="text-[10px] text-slate-500">{fmtMoney(report.ddpVsDdu.ddpPerParcel, sym)} / parcel</div>
                                </div>
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                                    <div className="text-[10px] text-slate-500">DAP/DDU Seller Expected Cost</div>
                                    <div className="text-base font-black font-mono">{fmtMoney(report.ddpVsDdu.dduExpectedTotalCost, sym)}</div>
                                    <div className="text-[10px] text-rose-600">
                                        Refusal Loss: {fmtMoney(report.ddpVsDdu.dduRefusalLossTotal, sym)} ({report.ddpVsDdu.expectedRefusedParcels} parcels)
                                    </div>
                                </div>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                                Break-Even DDU Refusal Rate: <strong>{report.ddpVsDdu.breakEvenRefusalRatePct !== null ? `${report.ddpVsDdu.breakEvenRefusalRatePct}%` : 'Unreachable (>100% — border duties exceed return loss)'}</strong> — if buyer refusals exceed this rate, DDP is strictly cheaper even when you absorb all duties.
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: COST STACK & TARIFF SHOCK CHARTS */}
                {activeTab === 'charts' && (
                    <div className="p-5 space-y-6">
                        <div className="max-w-md space-y-1 text-xs">
                            <div className="flex justify-between">
                                <span className="font-bold text-slate-700 dark:text-slate-200">Tariff Shock Stress Test (Extra Tariff %)</span>
                                <span className="font-mono font-black text-rose-600">+{input.tariffShockPct}%</span>
                            </div>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={input.tariffShockPct}
                                onChange={(e) => setInput((p) => ({ ...p, tariffShockPct: Number(e.target.value) }))}
                                className="w-full accent-rose-600"
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Landed Cost Composition ({report.destinationSpec.currency})
                                </h3>
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={costStackData}>
                                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip
                                                formatter={(val, name) => [fmtMoney(toTooltipNumber(val), sym), String(name ?? '')]}
                                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                                            />
                                            <Legend />
                                            <Bar dataKey="ProductFOB" name="Product FOB" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="FreightIns" name="Freight & Ins." fill="#06b6d4" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="DutiesTariffs" name="Duties & Tariffs" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="ImportVatGst" name="Import VAT/GST" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="BrokeragePort" name="Brokerage & Port" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    6-Market Border Tax Burden (% of FOB)
                                </h3>
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={report.marketComparison}>
                                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                            <XAxis dataKey="destination" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip
                                                formatter={(val) => [`${toTooltipNumber(val).toFixed(1)}%`, 'Border Tax Burden']}
                                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                                            />
                                            <Bar dataKey="effectiveTaxBurdenPct" name="Border Tax Burden (%)" fill="#10b981" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: 6-MARKET SIDE-BY-SIDE COMPARISON (FX-NORMALIZED) */}
                {activeTab === 'markets' && (
                    <div className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Same Shipment Simulated Across 6 Major Import Markets (FX-Normalized · 2026 Rules)
                            </h3>
                            <span className="text-[11px] text-slate-500">
                                Local thresholds &amp; duties normalized via indicative reference FX rates
                            </span>
                        </div>
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                        <th className="py-2.5 px-3 font-semibold">Destination</th>
                                        <th className="py-2.5 px-3 font-semibold">Basis</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Duties &amp; Tariffs (Local)</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Import VAT / GST (Local)</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Cash Landed (Local)</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">{report.destinationSpec.currency} Equiv.</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Tax Burden %</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                    {report.marketComparison.map((m) => (
                                        <tr key={m.destination} className={m.destination === input.destination ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                                                {m.name} <span className="text-[10px] font-mono text-slate-400">({m.currency})</span>
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">{m.valuationBasis}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(m.totalDutiesAndTariffs, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(m.totalImportVatGst, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono font-bold">{fmtMoney(m.totalCashLandedCost, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono text-slate-600 dark:text-slate-300">
                                                {fmtMoney(m.primaryCurrencyLandedTotal, sym)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                                                {m.effectiveTaxBurdenPct.toFixed(1)}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}