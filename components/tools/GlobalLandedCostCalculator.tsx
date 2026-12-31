'use client';

import React, { useState, useMemo, useRef, useId, useEffect, useCallback } from 'react';
import {
    ShieldCheck,
    Sparkles,
    Plus,
    Trash2,
    FileSpreadsheet,
    Download,
    Upload,
    Code2,
    AlertTriangle,
    Ship,
    Scale,
    BarChart3,
    Globe2,
    RotateCcw,
    Copy,
    Check,
    X,
    ChevronDown,
    ChevronUp,
    Loader2,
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
    MAX_LANDED_COST_SKUS,
    MAX_SCENARIO_JSON_BYTES,
    QUICK_HS_CATEGORIES,
    REFERENCE_FX_PER_USD,
    calculateLandedCost,
    createLandedCostPreset,
    exportLandedCostReport,
    parseLandedCostScenarioJson,
    sanitizeDownloadFilename,
    type AllocationMethod,
    type DestinationCountryId,
    type LandedCostInput,
    type LandedCostPresetId,
    type QuickHsCategory,
    type ShipmentChannel,
    type ShipmentSkuInput,
    type ShippingMode,
} from '@/lib/globalLandedCostEngine';

type WorkbenchTab = 'shipment' | 'ddp_ddu' | 'charts' | 'markets';

const FOCUS_RING =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950';

const WORKBENCH_TABS: ReadonlyArray<{ id: WorkbenchTab; label: string; Icon: typeof Ship }> = [
    { id: 'shipment', label: 'Multi-SKU Shipment & Duty Breakdown', Icon: Ship },
    { id: 'ddp_ddu', label: 'DDP vs. DAP/DDU Refusal Simulator', Icon: Scale },
    { id: 'charts', label: 'Cost Stack & Tariff Shock Charts', Icon: BarChart3 },
    { id: 'markets', label: '6-Market Comparison & 2026 Rules', Icon: Globe2 },
];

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

async function copyTextWithFallback(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Fall through to execCommand fallback
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeDownloadFilename(fileName, 'landed_cost_report');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1500);
}

export default function GlobalLandedCostCalculator() {
    const formId = useId();
    const importInputRef = useRef<HTMLInputElement>(null);
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const copyTimerRef = useRef<number | null>(null);
    const toastTimerRef = useRef<number | null>(null);

    const [input, setInput] = useState<LandedCostInput>(() => createLandedCostPreset('cn_to_us_fba'));
    const [fxDraft, setFxDraft] = useState<string>('1');
    const [activeTab, setActiveTab] = useState<WorkbenchTab>('shipment');
    const [expandedSkuId, setExpandedSkuId] = useState<string | null>(null);
    const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'csv' | 'json' | null>(null);
    const [toast, setToast] = useState<{ message: string; tone: 'info' | 'warning' } | null>(null);
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

    const announce = useCallback((message: string, tone: 'info' | 'warning' = 'info') => {
        setToast({ message, tone });
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
            setToast(null);
            toastTimerRef.current = null;
        }, 4500);
    }, []);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
            if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
        };
    }, []);

    const report = useMemo(() => calculateLandedCost(input), [input]);
    const sym = report.destinationSpec.symbol;

    const handleLoadPreset = (presetId: LandedCostPresetId) => {
        const next = createLandedCostPreset(presetId);
        setInput(next);
        setFxDraft(String(next.supplierFxToDest ?? 1));
        setExpandedSkuId(null);
        announce(`Loaded ${presetId.replace(/_/g, ' ')} preset.`);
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
        setFxDraft('1');
        announce(`Switched destination to ${rule.name} (${rule.valuationBasis} valuation).`);
    };

    const handleUpdateSku = (id: string, patch: Partial<ShipmentSkuInput>) => {
        setInput((prev) => ({
            ...prev,
            skus: prev.skus.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }));
    };

    const handleAddSku = (category?: QuickHsCategory) => {
        if (input.skus.length >= MAX_LANDED_COST_SKUS) {
            announce(`Maximum ${MAX_LANDED_COST_SKUS} SKUs per shipment reached.`, 'warning');
            return;
        }
        const idx = input.skus.length + 1;
        const rule = DESTINATION_RULES[input.destination];
        const newId = `sku-${Date.now()}-${idx}`;
        setInput((prev) => ({
            ...prev,
            skus: [
                ...prev.skus,
                {
                    id: newId,
                    name: category ? `${category.label} #${idx}` : `Product SKU #${idx}`,
                    hsCode: category ? category.hsCode : '8471.30',
                    unitCost: 20,
                    quantity: 100,
                    weightKgPerUnit: category ? category.defaultWeightKg : 0.5,
                    dutyRatePct: category ? category.indicativeDutyPct : rule.defaultDutyPct,
                    targetSellingPrice: 55,
                },
            ],
        }));
        if (category) {
            announce(`Added ${category.label} SKU (indicative HS ${category.hsCode}, ${category.indicativeDutyPct}% duty).`);
        }
    };

    const handleRemoveSku = (id: string) => {
        if (input.skus.length <= 1) return;
        setInput((prev) => ({
            ...prev,
            skus: prev.skus.filter((s) => s.id !== id),
        }));
        if (expandedSkuId === id) setExpandedSkuId(null);
    };

    const handleExport = async (format: 'xlsx' | 'csv' | 'json') => {
        if (exportingFormat) return;
        setExportingFormat(format);
        try {
            const out = await exportLandedCostReport(input, report, format);
            const blob = out.binaryContent
                ? new Blob([out.binaryContent as unknown as BlobPart], { type: out.mimeType })
                : new Blob([out.textContent || ''], { type: out.mimeType });
            triggerBlobDownload(blob, out.fileName);
            announce(`Exported ${out.fileName} locally.`);
        } catch (err) {
            announce(err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}.`, 'warning');
        } finally {
            setExportingFormat(null);
        }
    };

    // Feature 2: Scenario JSON Import with pre-read size cap
    const handleImportScenario = async (file: File) => {
        if (file.size > MAX_SCENARIO_JSON_BYTES) {
            announce('Scenario JSON file is too large (max 256 KB).', 'warning');
            return;
        }
        try {
            const raw = await file.text();
            const restored = parseLandedCostScenarioJson(raw);
            if (!restored) {
                announce('Invalid landed cost scenario JSON. Export a JSON file from this tool to restore it later.', 'warning');
                return;
            }
            setInput(restored);
            setFxDraft(String(restored.supplierFxToDest ?? 1));
            setExpandedSkuId(null);
            setActiveTab('shipment');
            announce(`Restored scenario (${DESTINATION_RULES[restored.destination].name}, ${restored.skus.length} SKU(s)).`);
        } catch {
            announce('Could not read the selected JSON scenario file.', 'warning');
        }
    };

    const handleCopySummary = async () => {
        const lines = [
            `Landed Cost Summary — ${report.destinationSpec.name} (${report.destinationSpec.currency}, ${report.destinationSpec.valuationBasis})`,
            `Total Units: ${report.totalUnits} | FOB: ${fmtMoney(report.totalFobValue, sym)} | Freight+Ins: ${fmtMoney(report.totalFreightAndInsurance, sym)}`,
            `Duties+Tariffs+Surcharges: ${fmtMoney(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges, sym)} | ${report.destinationSpec.vatLabel}: ${fmtMoney(report.totalImportVatGst, sym)}`,
            `Cash Landed Total: ${fmtMoney(report.totalCashLandedCost, sym)} (${fmtMoney(report.blendedCashPerUnit, sym)}/unit)`,
            `True Net COGS: ${fmtMoney(report.totalNetCogsCost, sym)} (${fmtMoney(report.blendedNetCogsPerUnit, sym)}/unit) | Recommended Incoterm: ${report.ddpVsDdu.recommendedIncoterm}`,
        ];
        const ok = await copyTextWithFallback(lines.join('\n'));
        if (ok) {
            setCopiedSummary(true);
            announce('Copied executive landed cost summary to clipboard.');
            if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedSummary(false);
                copyTimerRef.current = null;
            }, 1800);
        } else {
            announce('Clipboard permission blocked — use CSV/Excel download instead.', 'warning');
        }
    };

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
        const total = WORKBENCH_TABS.length;
        let nextIndex: number | null = null;
        if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % total;
        else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + total) % total;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = total - 1;

        if (nextIndex !== null) {
            e.preventDefault();
            const nextTab = WORKBENCH_TABS[nextIndex];
            setActiveTab(nextTab.id);
            tabRefs.current[nextIndex]?.focus();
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
            {/* Single Accessible Toast & Live Region */}
            <div role="status" aria-live="polite">
                {toast && (
                    <div
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-medium shadow-sm ${toast.tone === 'warning'
                            ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                            : 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200'
                            }`}
                    >
                        <span>{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            aria-label="Dismiss status message"
                            className={`inline-flex items-center justify-center rounded-lg min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] hover:bg-black/5 dark:hover:bg-white/10 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>

            {/* Zero-Upload Privacy Banner & Destination Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                        <strong>100% Browser-Local 2026 Customs Engine:</strong> Supplier FOB quotes, HS duty rates, and landed cost margins never leave your browser.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Destination Market"
                        value={input.destination}
                        onChange={(e) => handleChangeDestination(e.target.value as DestinationCountryId)}
                        className={`rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-bold text-slate-800 dark:text-slate-200 ${FOCUS_RING}`}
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
                        className={`inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset
                    </button>
                </div>
            </div>

            {/* 1-Click Global Trade Presets, Scenario Import & 3 Exporters */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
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
                            className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input
                        ref={importInputRef}
                        type="file"
                        accept=".json,application/json"
                        aria-label="Import saved landed cost scenario JSON"
                        className="hidden"
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleImportScenario(f);
                            e.target.value = '';
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Import JSON
                    </button>
                    <button
                        type="button"
                        disabled={exportingFormat !== null}
                        onClick={() => void handleExport('xlsx')}
                        className={`inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        {exportingFormat === 'xlsx' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        ) : (
                            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        3-Sheet Excel
                    </button>
                    <button
                        type="button"
                        disabled={exportingFormat !== null}
                        onClick={() => void handleExport('csv')}
                        className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-60 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        CSV
                    </button>
                    <button
                        type="button"
                        disabled={exportingFormat !== null}
                        onClick={() => void handleExport('json')}
                        className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-60 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        JSON
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleCopySummary()}
                        className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        {copiedSummary ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedSummary ? 'Copied' : 'Copy Summary'}
                    </button>
                </div>
            </div>

            {/* Executive Landed Cost KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Cash Landed Cost</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-slate-900 dark:text-white">
                        {fmtMoney(report.totalCashLandedCost, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        {fmtMoney(report.blendedCashPerUnit, sym)}/unit · {report.effectiveLandedMultiplier.toFixed(2)}× FOB
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">True Net COGS</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                        {fmtMoney(report.totalNetCogsCost, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        {fmtMoney(report.blendedNetCogsPerUnit, sym)}/unit {input.isVatRegisteredBusiness ? '(ex-VAT)' : '(incl. VAT)'}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Customs Duty + Tariffs</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-rose-700 dark:text-rose-400">
                        {fmtMoney(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        Basis: <strong>{report.destinationSpec.valuationBasis}</strong> ({fmtMoney(report.totalCustomsValue, sym, 0)})
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">{report.destinationSpec.vatLabel}</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-amber-700 dark:text-amber-400">
                        {fmtMoney(report.totalImportVatGst, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        Rate: {input.vatGstRatePct}% {input.isVatRegisteredBusiness ? '(Reclaimable)' : '(Non-Recoverable)'}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Freight, Ins. &amp; Port</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-blue-700 dark:text-blue-400">
                        {fmtMoney(report.totalFreightAndInsurance + report.totalBrokeragePortDrayage, sym, 0)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        {report.totalUnits.toLocaleString()} units · {report.totalWeightKg} kg
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Border Tax Burden</div>
                    <div className="mt-1 text-lg font-black tabular-nums text-slate-900 dark:text-white">
                        {report.effectiveDutyAndTaxPct.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">
                        Best Incoterm: <strong>{report.ddpVsDdu.recommendedIncoterm}</strong>
                    </div>
                </div>
            </div>

            {/* 2026 Regulatory Notice Bar */}
            <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 p-3.5 text-xs text-blue-950 dark:text-blue-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                    <div>
                        <strong>{report.destinationSpec.name} (2026 Rule):</strong> {report.destinationSpec.regulatoryNote2026}
                    </div>
                    {report.deMinimisAppliedNote && (
                        <div className="font-bold text-emerald-800 dark:text-emerald-300">{report.deMinimisAppliedNote}</div>
                    )}
                </div>
            </div>

            {/* Main 4-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div
                    role="tablist"
                    aria-label="Landed cost analysis views"
                    className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5"
                >
                    {WORKBENCH_TABS.map(({ id: tabId, label, Icon }, idx) => {
                        const isSelected = activeTab === tabId;
                        return (
                            <button
                                key={tabId}
                                ref={(el) => {
                                    tabRefs.current[idx] = el;
                                }}
                                id={`${formId}-tab-${tabId}`}
                                role="tab"
                                type="button"
                                aria-selected={isSelected}
                                aria-controls={`${formId}-panel-${tabId}`}
                                tabIndex={isSelected ? 0 : -1}
                                onClick={() => setActiveTab(tabId)}
                                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${isSelected
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                {label}
                            </button>
                        );
                    })}
                </div>

                {/* TAB 1: MULTI-SKU SHIPMENT & SHARED LOGISTICS */}
                {activeTab === 'shipment' && (
                    <div
                        id={`${formId}-panel-shipment`}
                        role="tabpanel"
                        aria-labelledby={`${formId}-tab-shipment`}
                        className="p-5 space-y-6 text-xs"
                    >
                        {/* Shared Shipment & Tax Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Channel</span>
                                <select
                                    value={input.channel}
                                    onChange={(e) => setInput((p) => ({ ...p, channel: e.target.value as ShipmentChannel }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                >
                                    <option value="b2b_commercial">B2B Commercial</option>
                                    <option value="b2c_parcel">B2C E-Commerce Parcel</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Shipping Mode</span>
                                <select
                                    value={input.shippingMode}
                                    onChange={(e) => setInput((p) => ({ ...p, shippingMode: e.target.value as ShippingMode }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                >
                                    <option value="ocean">Ocean Freight</option>
                                    <option value="air">Air Freight</option>
                                    <option value="express_courier">Express Courier</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Allocate Shared Costs By</span>
                                <select
                                    value={input.allocationMethod}
                                    onChange={(e) => setInput((p) => ({ ...p, allocationMethod: e.target.value as AllocationMethod }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                >
                                    <option value="value">FOB Value ($)</option>
                                    <option value="weight">Shipment Weight (kg)</option>
                                </select>
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Freight ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.freightCost}
                                    onChange={(e) => setInput((p) => ({ ...p, freightCost: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Insurance ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.insuranceCost}
                                    onChange={(e) => setInput((p) => ({ ...p, insuranceCost: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Brokerage ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.customsBrokerageFee}
                                    onChange={(e) => setInput((p) => ({ ...p, customsBrokerageFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Port / Terminal ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.portTerminalFee}
                                    onChange={(e) => setInput((p) => ({ ...p, portTerminalFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Drayage / Delivery ({sym})</span>
                                <input
                                    type="number"
                                    min={0}
                                    value={input.lastMileDrayageFee}
                                    onChange={(e) => setInput((p) => ({ ...p, lastMileDrayageFee: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Import VAT / GST (%)</span>
                                <input
                                    type="number"
                                    min={0}
                                    max={89}
                                    step="0.1"
                                    value={input.vatGstRatePct}
                                    onChange={(e) => setInput((p) => ({ ...p, vatGstRatePct: Math.min(89, Math.max(0, Number(e.target.value) || 0)) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <label className="space-y-1">
                                <span className="text-slate-700 dark:text-slate-300 block font-semibold">Add&apos;l Tariff / Sec 301 (%)</span>
                                <input
                                    type="number"
                                    min={0}
                                    max={200}
                                    step="0.5"
                                    value={input.additionalTariffPct}
                                    onChange={(e) => setInput((p) => ({ ...p, additionalTariffPct: Math.max(0, Number(e.target.value) || 0) }))}
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                />
                            </label>

                            <div className="space-y-1">
                                <label
                                    htmlFor={`${formId}-supplier-fx`}
                                    className="text-slate-700 dark:text-slate-300 block font-semibold"
                                >
                                    Supplier FX → {report.destinationSpec.currency}
                                </label>
                                <div className="flex items-center gap-1">
                                    <input
                                        id={`${formId}-supplier-fx`}
                                        type="number"
                                        min={0.01}
                                        step="0.01"
                                        value={fxDraft}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            setFxDraft(raw);
                                            const parsed = Number(raw);
                                            if (Number.isFinite(parsed) && parsed > 0) {
                                                setInput((p) => ({ ...p, supplierFxToDest: parsed }));
                                            }
                                        }}
                                        onBlur={() => {
                                            const parsed = Number(fxDraft);
                                            if (!Number.isFinite(parsed) || parsed <= 0) {
                                                setFxDraft('1');
                                                setInput((p) => ({ ...p, supplierFxToDest: 1 }));
                                            }
                                        }}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                    />
                                    {input.destination !== 'US' && input.destination !== 'CUSTOM' && (
                                        <button
                                            type="button"
                                            title={`Set indicative USD → ${report.destinationSpec.currency} rate (${REFERENCE_FX_PER_USD[input.destination]})`}
                                            onClick={() => {
                                                const rate = REFERENCE_FX_PER_USD[input.destination] || 1;
                                                setFxDraft(String(rate));
                                                setInput((p) => ({ ...p, supplierFxToDest: rate }));
                                                announce(`Applied indicative USD → ${report.destinationSpec.currency} FX (${rate}).`);
                                            }}
                                            className={`shrink-0 rounded-lg border border-blue-300 dark:border-blue-800 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            USD
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="sm:col-span-3 lg:col-span-2 flex flex-wrap items-center gap-4 pt-1">
                                <label className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={input.isVatRegisteredBusiness}
                                        onChange={(e) => setInput((p) => ({ ...p, isVatRegisteredBusiness: e.target.checked }))}
                                        className={`h-4 w-4 rounded accent-blue-600 ${FOCUS_RING}`}
                                    />
                                    VAT-Registered Business (Reclaim Import VAT from Net COGS)
                                </label>
                                {input.destination === 'US' && (
                                    <label className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={input.includeUsMpfHmf}
                                            onChange={(e) => setInput((p) => ({ ...p, includeUsMpfHmf: e.target.checked }))}
                                            className={`h-4 w-4 rounded accent-blue-600 ${FOCUS_RING}`}
                                        />
                                        Include US MPF &amp; Ocean HMF
                                    </label>
                                )}
                                {input.destination === 'PK' && (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                                            <span>Landing %:</span>
                                            <input
                                                type="number"
                                                min={0}
                                                max={10}
                                                step="0.5"
                                                value={input.pakistanLandingPct}
                                                onChange={(e) => setInput((p) => ({ ...p, pakistanLandingPct: Math.max(0, Number(e.target.value) || 0) }))}
                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                            />
                                        </label>
                                        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                                            <span>Sec 148 Tax %:</span>
                                            <input
                                                type="number"
                                                min={0}
                                                max={25}
                                                step="0.5"
                                                value={input.pakistanIncomeTaxPct}
                                                onChange={(e) => setInput((p) => ({ ...p, pakistanIncomeTaxPct: Math.max(0, Number(e.target.value) || 0) }))}
                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Multi-SKU Editor Table + Quick Category Helper */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Shipment SKUs ({input.skus.length} / 50)
                                </h3>
                                <button
                                    type="button"
                                    disabled={input.skus.length >= MAX_LANDED_COST_SKUS}
                                    onClick={() => handleAddSku()}
                                    className={`inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold disabled:opacity-40 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                >
                                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                    Add SKU
                                </button>
                            </div>

                            {/* Feature 3: Quick Product Category Duty Helper */}
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                    Quick-Add Category (Indicative HS &amp; Duty %):
                                </span>
                                {QUICK_HS_CATEGORIES.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        disabled={input.skus.length >= MAX_LANDED_COST_SKUS}
                                        onClick={() => handleAddSku(cat)}
                                        className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        + {cat.label} ({cat.indicativeDutyPct}%)
                                    </button>
                                ))}
                            </div>

                            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                                            <th scope="col" className="py-2.5 px-2.5">Product / HS Code</th>
                                            <th scope="col" className="py-2.5 px-2">Unit FOB ({sym})</th>
                                            <th scope="col" className="py-2.5 px-2">Qty</th>
                                            <th scope="col" className="py-2.5 px-2">Wt (kg)</th>
                                            <th scope="col" className="py-2.5 px-2">Duty %</th>
                                            <th scope="col" className="py-2.5 px-2">Sell Price ({sym})</th>
                                            <th scope="col" className="py-2.5 px-2 text-right">Net COGS / Unit</th>
                                            <th scope="col" className="py-2.5 px-2 text-right">50% GM Price</th>
                                            <th scope="col" className="py-2.5 px-2 text-right">Actual GM</th>
                                            <th scope="col" className="py-2.5 px-2 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {input.skus.map((sku, idx) => {
                                            const r = report.skuResults[idx];
                                            const isExpanded = expandedSkuId === sku.id;
                                            const skuLabel = sku.name.trim() || `SKU ${idx + 1}`;
                                            return (
                                                <React.Fragment key={sku.id}>
                                                    <tr>
                                                        <td className="py-2 px-2.5 min-w-[175px] space-y-1">
                                                            <input
                                                                type="text"
                                                                value={sku.name}
                                                                aria-label={`SKU ${idx + 1} Name`}
                                                                onChange={(e) => handleUpdateSku(sku.id, { name: e.target.value })}
                                                                className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-semibold text-base sm:text-xs text-slate-900 dark:text-white ${FOCUS_RING}`}
                                                            />
                                                            <input
                                                                type="text"
                                                                value={sku.hsCode}
                                                                aria-label={`SKU ${idx + 1} HS Code`}
                                                                onChange={(e) => handleUpdateSku(sku.id, { hsCode: e.target.value })}
                                                                placeholder="HS Code"
                                                                className={`w-32 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-[11px] text-slate-800 dark:text-slate-200 ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="0.5"
                                                                aria-label={`${skuLabel} Unit FOB Cost`}
                                                                value={sku.unitCost}
                                                                onChange={(e) => handleUpdateSku(sku.id, { unitCost: Math.max(0, Number(e.target.value) || 0) })}
                                                                className={`w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                aria-label={`${skuLabel} Quantity`}
                                                                value={sku.quantity}
                                                                onChange={(e) => handleUpdateSku(sku.id, { quantity: Math.max(1, Math.round(Number(e.target.value) || 1)) })}
                                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="0.1"
                                                                aria-label={`${skuLabel} Unit Weight kg`}
                                                                value={sku.weightKgPerUnit}
                                                                onChange={(e) => handleUpdateSku(sku.id, { weightKgPerUnit: Math.max(0, Number(e.target.value) || 0) })}
                                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                max={150}
                                                                step="0.5"
                                                                aria-label={`${skuLabel} Customs Duty Percent`}
                                                                value={sku.dutyRatePct}
                                                                onChange={(e) => handleUpdateSku(sku.id, { dutyRatePct: Math.max(0, Number(e.target.value) || 0) })}
                                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="0.5"
                                                                aria-label={`${skuLabel} Target Selling Price`}
                                                                value={sku.targetSellingPrice}
                                                                onChange={(e) => handleUpdateSku(sku.id, { targetSellingPrice: Math.max(0, Number(e.target.value) || 0) })}
                                                                className={`w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                            {fmtMoney(r.netCogsPerUnit, sym)}
                                                            <div className="text-[10px] font-normal text-slate-600 dark:text-slate-400">
                                                                +{r.markupOverFobPct.toFixed(0)}% vs FOB
                                                            </div>
                                                        </td>
                                                        <td className="py-2 px-2 text-right font-mono text-blue-700 dark:text-blue-400 font-bold whitespace-nowrap">
                                                            {fmtMoney(r.priceFor50PctMargin, sym)}
                                                        </td>
                                                        <td
                                                            className={`py-2 px-2 text-right font-mono font-bold whitespace-nowrap ${(r.actualGrossMarginPct ?? 0) >= 40
                                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                                : 'text-rose-700 dark:text-rose-400'
                                                                }`}
                                                        >
                                                            {r.actualGrossMarginPct !== null ? `${r.actualGrossMarginPct.toFixed(1)}%` : '—'}
                                                        </td>
                                                        <td className="py-2 px-2">
                                                            <div className="flex items-center justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    aria-expanded={isExpanded}
                                                                    aria-label={`${isExpanded ? 'Hide' : 'Show'} full breakdown for ${skuLabel}`}
                                                                    onClick={() => setExpandedSkuId(isExpanded ? null : sku.id)}
                                                                    className={`inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] text-slate-700 dark:text-slate-300 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                                                >
                                                                    {isExpanded ? (
                                                                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                                                                    ) : (
                                                                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                                                                    )}
                                                                </button>
                                                                {input.skus.length > 1 && (
                                                                    <button
                                                                        type="button"
                                                                        aria-label={`Remove ${skuLabel}`}
                                                                        onClick={() => handleRemoveSku(sku.id)}
                                                                        className={`inline-flex items-center justify-center rounded-lg min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                                                    >
                                                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                    {/* Feature 1 (B-09): Expandable Per-SKU Cost & 4-Tier Margin Breakdown */}
                                                    {isExpanded && (
                                                        <tr className="bg-slate-50/80 dark:bg-slate-900/60">
                                                            <td colSpan={10} className="p-3.5">
                                                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-[11px]">
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">Allocation Share</span>
                                                                        <strong className="font-mono text-slate-900 dark:text-white">{r.allocationSharePct}%</strong>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">FOB Total</span>
                                                                        <strong className="font-mono text-slate-900 dark:text-white">{fmtMoney(r.fobTotal, sym)}</strong>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">Freight + Ins.</span>
                                                                        <strong className="font-mono text-slate-900 dark:text-white">
                                                                            {fmtMoney(r.allocatedFreight + r.allocatedInsurance, sym)}
                                                                        </strong>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">Duty + Add&apos;l Tariff</span>
                                                                        <strong className="font-mono text-rose-700 dark:text-rose-400">
                                                                            {fmtMoney(r.baseDuty + r.additionalTariff, sym)}
                                                                        </strong>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">Fees, Surcharges &amp; VAT</span>
                                                                        <strong className="font-mono text-amber-700 dark:text-amber-400">
                                                                            {fmtMoney(r.surchargesAndFees + r.importVatGst, sym)}
                                                                        </strong>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-slate-600 dark:text-slate-400 block">Cash Landed / Unit</span>
                                                                        <strong className="font-mono text-slate-900 dark:text-white">
                                                                            {fmtMoney(r.cashLandedPerUnit, sym)}
                                                                        </strong>
                                                                    </div>
                                                                </div>
                                                                <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-3 text-[11px]">
                                                                    <span className="font-bold text-slate-700 dark:text-slate-300">Target Gross Margin Ladder:</span>
                                                                    <span className="font-mono">30% GM: <strong>{fmtMoney(r.priceFor30PctMargin, sym)}</strong></span>
                                                                    <span className="font-mono">40% GM: <strong>{fmtMoney(r.priceFor40PctMargin, sym)}</strong></span>
                                                                    <span className="font-mono text-blue-700 dark:text-blue-400">50% GM: <strong>{fmtMoney(r.priceFor50PctMargin, sym)}</strong></span>
                                                                    <span className="font-mono">60% GM: <strong>{fmtMoney(r.priceFor60PctMargin, sym)}</strong></span>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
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
                    <div
                        id={`${formId}-panel-ddp_ddu`}
                        role="tabpanel"
                        aria-labelledby={`${formId}-tab-ddp_ddu`}
                        className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs"
                    >
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Cross-Border DDU Buyer Refusal Risk Parameters
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-700 dark:text-slate-300 block font-semibold">Number of Parcels / Orders</span>
                                    <input
                                        type="number"
                                        min={1}
                                        value={input.parcelCount}
                                        onChange={(e) => setInput((p) => ({ ...p, parcelCount: Math.max(1, Math.round(Number(e.target.value) || 1)) }))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-700 dark:text-slate-300 block font-semibold">DDP Carrier Handling ({sym}/parcel)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.5"
                                        value={input.ddpHandlingFee}
                                        onChange={(e) => setInput((p) => ({ ...p, ddpHandlingFee: Math.max(0, Number(e.target.value) || 0) }))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-700 dark:text-slate-300 block font-semibold">Expected DDU Refusal Rate (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        step="1"
                                        value={input.dduRefusalRatePct}
                                        onChange={(e) => setInput((p) => ({ ...p, dduRefusalRatePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) }))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-700 dark:text-slate-300 block font-semibold">Loss per Refused Parcel ({sym})</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.dduReturnLossPerParcel}
                                        onChange={(e) => setInput((p) => ({ ...p, dduReturnLossPerParcel: Math.max(0, Number(e.target.value) || 0) }))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 font-mono text-base sm:text-xs ${FOCUS_RING}`}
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                                    <div className="text-[10px] text-slate-600 dark:text-slate-400">DDP Seller Total Cost</div>
                                    <div className="text-base font-black font-mono text-slate-900 dark:text-white">
                                        {fmtMoney(report.ddpVsDdu.ddpTotalCost, sym)}
                                    </div>
                                    <div className="text-[10px] text-slate-600 dark:text-slate-400">
                                        {fmtMoney(report.ddpVsDdu.ddpPerParcel, sym)} / parcel
                                    </div>
                                </div>
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                                    <div className="text-[10px] text-slate-600 dark:text-slate-400">DAP/DDU Seller Expected Cost</div>
                                    <div className="text-base font-black font-mono text-slate-900 dark:text-white">
                                        {fmtMoney(report.ddpVsDdu.dduExpectedTotalCost, sym)}
                                    </div>
                                    <div className="text-[10px] text-rose-700 dark:text-rose-400">
                                        Refusal Loss: {fmtMoney(report.ddpVsDdu.dduRefusalLossTotal, sym)} ({report.ddpVsDdu.expectedRefusedParcels} parcels)
                                    </div>
                                </div>
                            </div>
                            <div className="text-xs text-slate-700 dark:text-slate-300">
                                Break-Even DDU Refusal Rate:{' '}
                                <strong>
                                    {report.ddpVsDdu.breakEvenRefusalRatePct !== null
                                        ? `${report.ddpVsDdu.breakEvenRefusalRatePct}%`
                                        : 'Unreachable (>100% — border duties exceed return loss)'}
                                </strong>{' '}
                                — if buyer refusals exceed this rate, DDP is strictly cheaper even when you absorb all duties.
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: COST STACK & TARIFF SHOCK CHARTS */}
                {activeTab === 'charts' && (
                    <div
                        id={`${formId}-panel-charts`}
                        role="tabpanel"
                        aria-labelledby={`${formId}-tab-charts`}
                        className="p-5 space-y-6"
                    >
                        <div className="max-w-md space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <label htmlFor={`${formId}-tariff-shock`} className="font-bold text-slate-700 dark:text-slate-200">
                                    Tariff Shock Stress Test (Extra Tariff %)
                                </label>
                                <span className="font-mono font-black text-rose-700 dark:text-rose-400">+{input.tariffShockPct}%</span>
                            </div>
                            <input
                                id={`${formId}-tariff-shock`}
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={input.tariffShockPct}
                                onChange={(e) => setInput((p) => ({ ...p, tariffShockPct: Number(e.target.value) }))}
                                className={`w-full min-h-[44px] sm:min-h-0 accent-rose-600 ${FOCUS_RING}`}
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Landed Cost Composition ({report.destinationSpec.currency})
                                </h3>
                                <div
                                    role="img"
                                    aria-label={`Bar chart of landed cost layers in ${report.destinationSpec.currency}: FOB ${fmtMoney(report.totalFobValue, sym)}, Freight and Insurance ${fmtMoney(report.totalFreightAndInsurance, sym)}, Duties and Tariffs ${fmtMoney(report.totalBaseDuty + report.totalAdditionalTariff + report.totalSurcharges, sym)}, Import VAT ${fmtMoney(report.totalImportVatGst, sym)}, Brokerage and Port ${fmtMoney(report.totalBrokeragePortDrayage, sym)}.`}
                                    className="h-64 w-full"
                                >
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
                                <div
                                    role="img"
                                    aria-label={`Bar chart comparing border tax burden percentage of FOB across ${report.marketComparison.map((m) => `${m.destination} ${m.effectiveTaxBurdenPct.toFixed(1)}%`).join(', ')}.`}
                                    className="h-64 w-full"
                                >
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
                    <div
                        id={`${formId}-panel-markets`}
                        role="tabpanel"
                        aria-labelledby={`${formId}-tab-markets`}
                        className="p-5 space-y-3"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Same Shipment Simulated Across 6 Major Import Markets (FX-Normalized · 2026 Rules)
                            </h3>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400">
                                Local thresholds &amp; duties normalized via indicative reference FX rates
                            </span>
                        </div>
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                                        <th scope="col" className="py-2.5 px-3 font-semibold">Destination</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold">Basis</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold text-right">Duties &amp; Tariffs (Local)</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold text-right">Import VAT / GST (Local)</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold text-right">Cash Landed (Local)</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold text-right">{report.destinationSpec.currency} Equiv.</th>
                                        <th scope="col" className="py-2.5 px-3 font-semibold text-right">Tax Burden %</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                    {report.marketComparison.map((m) => (
                                        <tr key={m.destination} className={m.destination === input.destination ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                                                {m.name}{' '}
                                                <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400">({m.currency})</span>
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">{m.valuationBasis}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(m.totalDutiesAndTariffs, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(m.totalImportVatGst, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono font-bold">{fmtMoney(m.totalCashLandedCost, m.symbol)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                                                {fmtMoney(m.primaryCurrencyLandedTotal, sym)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 dark:text-blue-400">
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

// END OF FILE: components/tools/GlobalLandedCostCalculator.tsx