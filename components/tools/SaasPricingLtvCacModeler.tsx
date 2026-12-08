'use client';

import React, { useState, useMemo } from 'react';
import {
    ShieldCheck,
    Sparkles,
    Download,
    FileSpreadsheet,
    Code2,
    AlertTriangle,
    RotateCcw,
    TrendingUp,
    Cpu,
    Layers,
    BarChart3,
    Copy,
    Check,
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend,
    ReferenceLine,
} from 'recharts';
import {
    PROCESSOR_FEES,
    SAAS_CURRENCIES,
    SAAS_REFERENCE_FX_PER_USD,
    createSaasPreset,
    exportSaasEconomicsReport,
    runSaasPricingModel,
    type PaymentProcessorId,
    type SaasCurrencyCode,
    type SaasModelInput,
    type SaasPresetId,
    type SaasPricingTierInput,
} from '@/lib/saasPricingLtvCacEngine';

const GRADE_STYLE: Record<string, string> = {
    'A+': 'bg-emerald-600 text-white',
    A: 'bg-emerald-500 text-white',
    B: 'bg-blue-600 text-white',
    C: 'bg-amber-500 text-white',
    D: 'bg-orange-600 text-white',
    F: 'bg-rose-600 text-white',
};

function fmtMoney(val: number, symbol: string, decimals = 0): string {
    const sign = val < 0 ? '-' : '';
    return `${sign}${symbol}${Math.abs(val).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    })}`;
}

/** Formats Recharts tooltip payload values (including array range values) as currency tuples. */
function formatTooltipMoney(
    val: number | string | readonly (number | string)[] | undefined,
    symbol: string,
    label: string | number | undefined
): [string, string] {
    const raw = Array.isArray(val) ? val[0] : val;
    return [fmtMoney(Number(raw ?? 0), symbol, 2), String(label ?? '')];
}

export default function SaasPricingLtvCacModeler() {
    const [input, setInput] = useState<SaasModelInput>(() => createSaasPreset('ai_writing_saas'));
    const [activeTab, setActiveTab] = useState<'tiers' | 'ai_cogs' | 'charts' | 'sensitivity'>('tiers');
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

    const report = useMemo(() => runSaasPricingModel(input), [input]);
    const sym = input.currencySymbol;

    const handleLoadPreset = (presetId: SaasPresetId) => {
        setInput(createSaasPreset(presetId));
        setStatusMessage(`Loaded ${presetId.replace(/_/g, ' ')} preset.`);
    };

    const handleUpdateTier = (
        tierId: SaasPricingTierInput['id'],
        patch: Partial<SaasPricingTierInput>
    ) => {
        setInput((prev) => ({
            ...prev,
            tiers: prev.tiers.map((t) => (t.id === tierId ? { ...t, ...patch } : t)),
        }));
    };

    const handleExport = (format: 'xlsx' | 'csv' | 'json') => {
        const out = exportSaasEconomicsReport(input, report, format);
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
        setStatusMessage(`Downloaded ${out.fileName} locally.`);
    };

    const handleCopySummary = async () => {
        const fxLine =
            input.currency !== 'USD'
                ? `FX Rate: 1 USD = ${report.effectiveUsdToLocalFx} ${input.currency}\n`
                : '';
        const summary = [
            `SaaS Pricing & Unit Economics Summary (${input.currency})`,
            `${fxLine}Unit Grade: ${report.healthGrade} | MRR: ${fmtMoney(report.totalMrr, sym)} | ARR: ${fmtMoney(report.totalArr, sym)}`,
            `Blended Gross Margin: ${report.blendedGrossMarginPct.toFixed(1)}% (Paid-only: ${report.paidOnlyGrossMarginPct.toFixed(1)}%) | Free Subsidy: ${fmtMoney(report.freeTierSubsidyMonthly, sym)}/mo`,
            `LTV: ${fmtMoney(report.blendedLtv, sym)} | CAC: ${fmtMoney(input.cacPerPaidCustomer, sym)} | LTV:CAC: ${report.ltvCacRatio.toFixed(1)}x`,
            `CAC Payback: ${report.cacPaybackMonths !== null ? `${report.cacPaybackMonths.toFixed(1)} mo` : 'N/A'} (w/ Annual Prepay: ${report.effectivePaybackWithAnnualPrepay !== null ? `${report.effectivePaybackWithAnnualPrepay.toFixed(1)} mo` : 'N/A'}) | Annualized NRR: ${report.blendedNrrAnnualPct.toFixed(1)}%`,
            `AI Cost / Task: ${sym}${report.costPerAiTask.toFixed(4)} | Active Alerts: ${report.warnings.length}`,
        ].join('\n');
        try {
            await navigator.clipboard.writeText(summary);
            setCopiedSummary(true);
            setStatusMessage('Copied investor unit economics summary to clipboard.');
            setTimeout(() => setCopiedSummary(false), 2000);
        } catch {
            setStatusMessage('Clipboard access blocked by browser permissions.');
        }
    };

    const tierChartData = useMemo(
        () =>
            report.tierResults
                .filter((t) => !t.isFreeTier)
                .map((t) => ({
                    name: t.name,
                    NetRevenue: t.effectiveMonthlyPrice,
                    P50_COGS: t.totalCogsPerUserP50,
                    P90_COGS: t.totalCogsPerUserP90,
                })),
        [report.tierResults]
    );

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy & Presets Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local CFO Modeler:</strong> Model multi-tier SaaS pricing, AI token COGS, P90 whale risk, and LTV:CAC payback locally with zero server logging.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Currency"
                        value={input.currency}
                        onChange={(e) => {
                            const code = e.target.value as SaasCurrencyCode;
                            setInput((p) => ({
                                ...p,
                                currency: code,
                                currencySymbol: SAAS_CURRENCIES[code],
                                usdToLocalFx: SAAS_REFERENCE_FX_PER_USD[code],
                            }));
                        }}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                        {(Object.keys(SAAS_CURRENCIES) as SaasCurrencyCode[]).map((c) => (
                            <option key={c} value={c}>
                                {c} ({SAAS_CURRENCIES[c].trim()})
                            </option>
                        ))}
                    </select>
                    {input.currency !== 'USD' && (
                        <label
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200"
                            title="Exchange rate used to convert USD-billed LLM token costs and Stripe/Paddle fixed fees into your selected currency"
                        >
                            <span className="font-semibold text-slate-500 whitespace-nowrap">1 USD =</span>
                            <input
                                type="number"
                                min={0.01}
                                step="0.01"
                                aria-label={`USD to ${input.currency} exchange rate`}
                                value={input.usdToLocalFx ?? SAAS_REFERENCE_FX_PER_USD[input.currency]}
                                onChange={(e) => {
                                    const parsed = Number(e.target.value);
                                    setInput((p) => ({
                                        ...p,
                                        usdToLocalFx: Number.isFinite(parsed) && parsed > 0 ? parsed : SAAS_REFERENCE_FX_PER_USD[p.currency],
                                    }));
                                }}
                                className="w-16 bg-transparent font-mono font-bold text-slate-900 dark:text-white focus:outline-none"
                            />
                            <span className="font-bold text-slate-500">{input.currency}</span>
                        </label>
                    )}
                    <button
                        type="button"
                        onClick={() => handleLoadPreset('ai_writing_saas')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                    </button>
                </div>
            </div>

            {/* 1-Click Business Model Presets */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        Startup Presets:
                    </span>
                    {(
                        [
                            ['ai_writing_saas', 'AI Writing SaaS'],
                            ['b2b_devtools', 'B2B DevTools'],
                            ['enterprise_vertical_ai', 'Enterprise Vertical AI'],
                            ['micro_saas', 'Bootstrapped Micro-SaaS'],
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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white transition"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        3-Sheet Investor Excel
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
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    >
                        {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSummary ? 'Copied' : 'Copy Summary'}
                    </button>
                </div>
            </div>

            {/* Executive KPI Dashboard */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl font-black shrink-0 ${GRADE_STYLE[report.healthGrade]}`}>
                        {report.healthGrade}
                    </div>
                    <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500">Unit Grade</div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {fmtMoney(report.totalArr, sym)} ARR
                        </div>
                        <div className="text-[10px] text-slate-500">{fmtMoney(report.totalMrr, sym)}/mo MRR</div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Blended Gross Margin</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${report.blendedGrossMarginPct >= input.targetGrossMarginPct ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {report.blendedGrossMarginPct.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        Paid-only: {report.paidOnlyGrossMarginPct.toFixed(1)}%
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">LTV : CAC Ratio</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${report.ltvCacRatio >= 3 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {report.ltvCacRatio.toFixed(1)}x
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        LTV: {fmtMoney(report.blendedLtv, sym)}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">CAC Payback</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${(report.cacPaybackMonths ?? 99) <= 12 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {report.cacPaybackMonths !== null ? `${report.cacPaybackMonths.toFixed(1)} mo` : '—'}
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        w/ Annual Prepay: {report.effectivePaybackWithAnnualPrepay !== null ? `${report.effectivePaybackWithAnnualPrepay.toFixed(1)} mo` : '—'}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Annualized NRR</div>
                    <div className="mt-1 text-xl font-black tabular-nums text-slate-900 dark:text-white">
                        {report.blendedNrrAnnualPct.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        Churn: {report.blendedMonthlyChurnPct.toFixed(1)}%/mo
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                    <div className="text-[11px] font-medium text-slate-500">Free-Tier Subsidy</div>
                    <div className="mt-1 text-xl font-black tabular-nums text-rose-600 dark:text-rose-400">
                        {fmtMoney(report.freeTierSubsidyMonthly, sym)}/mo
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                        AI Task: {sym}{report.costPerAiTask.toFixed(4)}
                    </div>
                </div>
            </div>

            {/* P90 Whale & Margin Warnings */}
            {report.warnings.length > 0 && (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-1.5">
                    {report.warnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{w}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Main 4-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    {(
                        [
                            ['tiers', 'Pricing Tiers & Unit Economics', Layers],
                            ['ai_cogs', 'AI Token COGS, Routing & Fees', Cpu],
                            ['charts', '24-Month Cohort & Margin Charts', BarChart3],
                            ['sensitivity', 'LLM Model Sensitivity Matrix', TrendingUp],
                        ] as const
                    ).map(([tabId, label, Icon]) => (
                        <button
                            key={tabId}
                            type="button"
                            onClick={() => setActiveTab(tabId)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === tabId
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* TAB 1: 4-Tier Pricing Editor + Live Economics Table */}
                {activeTab === 'tiers' && (
                    <div className="p-5 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
                            {input.tiers.map((tier, idx) => {
                                const res = report.tierResults[idx];
                                return (
                                    <div
                                        key={tier.id}
                                        className={`rounded-2xl border p-4 space-y-3 ${res.isP90Underwater
                                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20'
                                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <input
                                                type="text"
                                                value={tier.name}
                                                aria-label={`${tier.id} tier name`}
                                                onChange={(e) => handleUpdateTier(tier.id, { name: e.target.value })}
                                                className="min-w-0 font-bold text-sm bg-transparent border-b border-transparent focus:border-blue-500 text-slate-900 dark:text-white"
                                            />
                                            {!res.isFreeTier && (
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${res.grossMarginPctP50 >= input.targetGrossMarginPct
                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                                        }`}
                                                >
                                                    {res.grossMarginPctP50.toFixed(1)}% GM
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                                            <label className="space-y-1">
                                                <span className="text-slate-500 block">Price ({sym}/mo)</span>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    disabled={tier.id === 'free'}
                                                    value={tier.monthlyPrice}
                                                    onChange={(e) => handleUpdateTier(tier.id, { monthlyPrice: Math.max(0, Number(e.target.value) || 0) })}
                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono disabled:opacity-50"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-slate-500 block">Active Users</span>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={tier.users}
                                                    onChange={(e) => handleUpdateTier(tier.id, { users: Math.max(0, Number(e.target.value) || 0) })}
                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-slate-500 block">P50 Tasks/mo</span>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={tier.monthlyAiTasks}
                                                    onChange={(e) => handleUpdateTier(tier.id, { monthlyAiTasks: Math.max(0, Number(e.target.value) || 0) })}
                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-slate-500 block">P90 Whale (×)</span>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    step="0.5"
                                                    value={tier.p90Multiplier}
                                                    onChange={(e) => handleUpdateTier(tier.id, { p90Multiplier: Math.max(1, Number(e.target.value) || 1) })}
                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                />
                                            </label>
                                            {tier.id !== 'free' && (
                                                <>
                                                    <label className="space-y-1">
                                                        <span className="text-slate-500 block">Churn %/mo</span>
                                                        <input
                                                            type="number"
                                                            min={0.1}
                                                            max={50}
                                                            step="0.1"
                                                            value={tier.monthlyChurnPct}
                                                            onChange={(e) => handleUpdateTier(tier.id, { monthlyChurnPct: Math.max(0.1, Number(e.target.value) || 0.1) })}
                                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </label>
                                                    <label className="space-y-1">
                                                        <span className="text-slate-500 block">Support ({sym})</span>
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            step="0.5"
                                                            value={tier.supportCostPerUser}
                                                            onChange={(e) => handleUpdateTier(tier.id, { supportCostPerUser: Math.max(0, Number(e.target.value) || 0) })}
                                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                        />
                                                    </label>
                                                </>
                                            )}
                                        </div>

                                        <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 text-[11px] space-y-1">
                                            <div className="flex justify-between">
                                                <span className="text-slate-500">P50 Cost / User:</span>
                                                <strong className="font-mono">{fmtMoney(res.totalCogsPerUserP50, sym, 2)}</strong>
                                            </div>
                                            {!res.isFreeTier && (
                                                <>
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-500">P90 Whale GM:</span>
                                                        <strong className={`font-mono ${res.isP90Underwater ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                            {res.grossMarginPctP90.toFixed(1)}%
                                                        </strong>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-500">Break-Even Cap:</span>
                                                        <strong className="font-mono">
                                                            {res.breakEvenTasksPerMonth !== null ? `${res.breakEvenTasksPerMonth.toLocaleString()} tasks` : '∞'}
                                                        </strong>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-500">Price for {input.targetGrossMarginPct}% GM:</span>
                                                        <strong className="font-mono text-blue-600 dark:text-blue-400">
                                                            {fmtMoney(res.recommendedPriceForTargetMargin, sym, 2)}
                                                        </strong>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 2: AI Inference COGS, Caching, Routing & Acquisition Controls */}
                {activeTab === 'ai_cogs' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                AI Token Cost, Prompt Caching &amp; Model Routing
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Input Tokens / Task</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.ai.inputTokensPerTask}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, inputTokensPerTask: Math.max(0, Number(e.target.value) || 0) } }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Output Tokens / Task</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.ai.outputTokensPerTask}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, outputTokensPerTask: Math.max(0, Number(e.target.value) || 0) } }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Primary Input ($/1M USD)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.1"
                                        value={input.ai.primaryInputPer1M}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, primaryInputPer1M: Math.max(0, Number(e.target.value) || 0) } }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Primary Output ($/1M USD)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.5"
                                        value={input.ai.primaryOutputPer1M}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, primaryOutputPer1M: Math.max(0, Number(e.target.value) || 0) } }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                            </div>

                            <div className="space-y-3 pt-1">
                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold">Prompt Cache Hit Rate</span>
                                        <span className="font-mono font-bold text-blue-600">{input.ai.promptCacheHitPct}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={90}
                                        value={input.ai.promptCacheHitPct}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, promptCacheHitPct: Number(e.target.value) } }))}
                                        className="w-full accent-blue-600"
                                    />
                                </label>

                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold">Hybrid Routing to Fast/Mini Model</span>
                                        <span className="font-mono font-bold text-emerald-600">{input.ai.routingCheapSharePct}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={input.ai.routingCheapSharePct}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, routingCheapSharePct: Number(e.target.value) } }))}
                                        className="w-full accent-emerald-600"
                                    />
                                </label>

                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold">API Price Shock Stress Test</span>
                                        <span className="font-mono font-bold text-rose-600">+{input.ai.apiPriceShockPct}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={200}
                                        step={10}
                                        value={input.ai.apiPriceShockPct}
                                        onChange={(e) => setInput((p) => ({ ...p, ai: { ...p.ai, apiPriceShockPct: Number(e.target.value) } }))}
                                        className="w-full accent-rose-600"
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Acquisition (CAC), Payment Fees, Infra &amp; Tax
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">CAC / Paid Customer ({sym})</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.cacPerPaidCustomer}
                                        onChange={(e) => setInput((p) => ({ ...p, cacPerPaidCustomer: Math.max(0, Number(e.target.value) || 0) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Shared Infra ({sym}/mo)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        value={input.sharedInfraMonthly}
                                        onChange={(e) => setInput((p) => ({ ...p, sharedInfraMonthly: Math.max(0, Number(e.target.value) || 0) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Annual Prepay Share (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={input.annualBillingSharePct}
                                        onChange={(e) => setInput((p) => ({ ...p, annualBillingSharePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">VAT/GST Included (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={30}
                                        value={input.vatIncludedPct}
                                        onChange={(e) => setInput((p) => ({ ...p, vatIncludedPct: Math.min(30, Math.max(0, Number(e.target.value) || 0)) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Annual Discount (%)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={60}
                                        value={input.annualDiscountPct}
                                        onChange={(e) => setInput((p) => ({ ...p, annualDiscountPct: Math.min(60, Math.max(0, Number(e.target.value) || 0)) }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-500 block">Payment Processor / MoR</span>
                                    <select
                                        value={input.paymentProcessor}
                                        onChange={(e) => setInput((p) => ({ ...p, paymentProcessor: e.target.value as PaymentProcessorId }))}
                                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2"
                                    >
                                        {(Object.keys(PROCESSOR_FEES) as Array<Exclude<PaymentProcessorId, 'custom'>>).map((id) => (
                                            <option key={id} value={id}>
                                                {PROCESSOR_FEES[id].label}
                                            </option>
                                        ))}
                                        <option value="custom">Custom Fee % + Fixed</option>
                                    </select>
                                </label>
                            </div>

                            {input.paymentProcessor === 'custom' && (
                                <div className="grid grid-cols-2 gap-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-3">
                                    <label className="space-y-1">
                                        <span className="text-slate-600 dark:text-slate-300 block">Custom Fee (%)</span>
                                        <input
                                            type="number"
                                            min={0}
                                            max={25}
                                            step="0.1"
                                            value={input.customFeePct}
                                            onChange={(e) => setInput((p) => ({ ...p, customFeePct: Math.min(25, Math.max(0, Number(e.target.value) || 0)) }))}
                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-slate-600 dark:text-slate-300 block">Fixed Fee ({sym}/tx)</span>
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.05"
                                            value={input.customFixedFee}
                                            onChange={(e) => setInput((p) => ({ ...p, customFixedFee: Math.max(0, Number(e.target.value) || 0) }))}
                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono"
                                        />
                                    </label>
                                </div>
                            )}

                            <label className="block space-y-1">
                                <span className="text-slate-500 block">Target Gross Margin Threshold (%)</span>
                                <input
                                    type="number"
                                    min={20}
                                    max={95}
                                    value={input.targetGrossMarginPct}
                                    onChange={(e) => setInput((p) => ({ ...p, targetGrossMarginPct: Math.min(95, Math.max(20, Number(e.target.value) || 70)) }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                                />
                            </label>
                        </div>
                    </div>
                )}

                {/* TAB 3: Recharts Cohort & Per-Tier Margin Charts */}
                {activeTab === 'charts' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                24-Month Cumulative Gross Profit vs. CAC Recovery ({input.currency})
                            </h3>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={report.cohort24Months}>
                                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            formatter={(val) => formatTooltipMoney(val, sym, 'Net vs CAC')}
                                            labelFormatter={(m) => `Month ${m}`}
                                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                                        />
                                        <Legend />
                                        <ReferenceLine y={0} stroke="#f43f5e" strokeDasharray="4 4" />
                                        <Area type="monotone" dataKey="netPositionVsCac" name="Net Position vs CAC" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Per-User Net Revenue vs. P50 &amp; P90 Whale COGS
                            </h3>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={tierChartData}>
                                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            formatter={(val, name) => formatTooltipMoney(val, sym, name)}
                                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                                        />
                                        <Legend />
                                        <Bar dataKey="NetRevenue" name="Net Price" fill="#10b981" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="P50_COGS" name="P50 COGS" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="P90_COGS" name="P90 Whale COGS" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: Model-Comparison Sensitivity Matrix */}
                {activeTab === 'sensitivity' && (
                    <div className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            LLM Model Pricing Sensitivity (100% Traffic on Each Model Tier)
                        </h3>
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                        <th className="py-2.5 px-3 font-semibold">Model Tier</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Cost / Task</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Blended GM %</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">Blended LTV</th>
                                        <th className="py-2.5 px-3 font-semibold text-right">CAC Payback</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                    {report.modelSensitivity.map((row) => (
                                        <tr key={row.label}>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{row.label}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">{sym}{row.costPerTask.toFixed(4)}</td>
                                            <td className={`py-2.5 px-3 text-right font-mono font-bold ${row.blendedGrossMarginPct >= input.targetGrossMarginPct ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                {row.blendedGrossMarginPct.toFixed(1)}%
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono">{fmtMoney(row.blendedLtv, sym)}</td>
                                            <td className="py-2.5 px-3 text-right font-mono">
                                                {row.paybackMonths !== null ? `${row.paybackMonths.toFixed(1)} mo` : 'Never'}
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