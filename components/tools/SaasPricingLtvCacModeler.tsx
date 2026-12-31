'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback, Suspense } from 'react';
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
    Undo2,
    Pin,
    PinOff,
    Share2,
    Upload,
    Keyboard,
    ChevronDown,
    SlidersHorizontal,
    Wand2,
} from 'lucide-react';
import {
    PROCESSOR_FEES,
    SAAS_CURRENCIES,
    SAAS_REFERENCE_FX_PER_USD,
    createSaasPreset,
    decodeSaasModelFromHash,
    encodeSaasModelToHash,
    exportSaasEconomicsReportAsync,
    parseImportedSaasJson,
    round2,
    runSaasPricingModel,
    type PaymentProcessorId,
    type SaasCurrencyCode,
    type SaasModelInput,
    type SaasPresetId,
    type SaasPricingTierInput,
    type CohortMonthPoint,
} from '@/lib/saasPricingLtvCacEngine';

interface TierChartDatum {
    name: string;
    NetRevenue: number;
    P50_COGS: number;
    P90_COGS: number;
}

interface SaasPricingChartsProps {
    currency: string;
    symbol: string;
    cohort24Months: CohortMonthPoint[];
    tierChartData: TierChartDatum[];
}

function formatTooltipMoney(
    val: number | string | readonly (number | string)[] | undefined,
    symbol: string,
    label: string | number | undefined
): [string, string] {
    const raw = Array.isArray(val) ? val[0] : val;
    return [fmtMoney(Number(raw ?? 0), symbol, 2), String(label ?? '')];
}

const LazySaasPricingCharts = React.lazy(async () => {
    const {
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
    } = await import('recharts');

    function SaasPricingChartsInline({
        currency,
        symbol,
        cohort24Months,
        tierChartData,
    }: SaasPricingChartsProps) {
        return (
            <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        24-Month Cumulative Gross Profit vs. CAC Recovery ({currency})
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                        Values above the dashed zero line represent net positive cash contribution after recovering CAC.
                    </p>
                    <div
                        className="h-64 w-full"
                        role="img"
                        aria-label={`24-Month Cumulative Gross Profit vs CAC Recovery chart in ${currency}`}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={cohort24Months}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip
                                    formatter={(val) => formatTooltipMoney(val, symbol, 'Net vs CAC')}
                                    labelFormatter={(m) => `Month ${m}`}
                                    contentStyle={{
                                        backgroundColor: '#0f172a',
                                        border: '1px solid #334155',
                                        borderRadius: '12px',
                                        color: '#f8fafc',
                                        fontSize: '12px',
                                    }}
                                />
                                <Legend />
                                <ReferenceLine y={0} stroke="#f43f5e" strokeDasharray="4 4" />
                                <Area
                                    type="monotone"
                                    dataKey="netPositionVsCac"
                                    name="Net Position vs CAC"
                                    stroke="#2563eb"
                                    fill="#3b82f6"
                                    fillOpacity={0.2}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Per-User Net Revenue vs. P50 &amp; P90 Whale COGS
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                        When the red P90 Whale bar exceeds the green Net Price bar, heavy users are unprofitable.
                    </p>
                    <div
                        className="h-64 w-full"
                        role="img"
                        aria-label="Per-User Net Revenue versus P50 and P90 Whale COGS bar chart"
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={tierChartData}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip
                                    formatter={(val, name) => formatTooltipMoney(val, symbol, name)}
                                    contentStyle={{
                                        backgroundColor: '#0f172a',
                                        border: '1px solid #334155',
                                        borderRadius: '12px',
                                        color: '#f8fafc',
                                        fontSize: '12px',
                                    }}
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
        );
    }

    return { default: SaasPricingChartsInline };
});

type TabId = 'tiers' | 'ai_cogs' | 'charts' | 'sensitivity';

const TAB_ITEMS: ReadonlyArray<{ id: TabId; label: string; shortLabel: string; Icon: typeof Layers }> = [
    { id: 'tiers', label: 'Pricing Tiers & Unit Economics', shortLabel: 'Pricing Tiers', Icon: Layers },
    { id: 'ai_cogs', label: 'AI Token COGS, Routing & Fees', shortLabel: 'AI COGS & Fees', Icon: Cpu },
    { id: 'charts', label: '24-Month Cohort & Margin Charts', shortLabel: 'Cohort Charts', Icon: BarChart3 },
    { id: 'sensitivity', label: 'LLM Sensitivity & CFO Levers', shortLabel: 'Sensitivity & Levers', Icon: TrendingUp },
];

const PRESET_LIST: ReadonlyArray<[SaasPresetId, string]> = [
    ['ai_writing_saas', 'AI Writing SaaS'],
    ['b2b_devtools', 'B2B DevTools'],
    ['enterprise_vertical_ai', 'Enterprise Vertical AI'],
    ['micro_saas', 'Bootstrapped Micro-SaaS'],
];

const GRADE_STYLE: Record<string, string> = {
    'A+': 'bg-emerald-700 text-white',
    A: 'bg-emerald-700 text-white',
    B: 'bg-blue-700 text-white',
    C: 'bg-amber-700 text-white',
    D: 'bg-orange-700 text-white',
    F: 'bg-rose-700 text-white',
};

interface UndoEntry {
    label: string;
    snapshot: SaasModelInput;
}

interface FxScalePrompt {
    fromCurrency: SaasCurrencyCode;
    toCurrency: SaasCurrencyCode;
    factor: number;
}

function fmtMoney(val: number, symbol: string, decimals = 0): string {
    const sign = val < 0 ? '-' : '';
    return `${sign}${symbol}${Math.abs(val).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    })}`;
}

function fmtSigned(val: number, suffix = '', decimals = 1): string {
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(decimals)}${suffix}`;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }
    if (typeof document === 'undefined') return false;
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

/**
 * Numeric input that prevents snap-back fighting while users clear/retype values (B-08 fix),
 * while updating live on valid numbers and clamping on blur.
 */
interface SmoothNumberInputProps {
    value: number;
    onCommit: (next: number) => void;
    min?: number;
    max?: number;
    step?: number | string;
    disabled?: boolean;
    ariaLabel?: string;
    className?: string;
}

function SmoothNumberInput({
    value,
    onCommit,
    min = 0,
    max,
    step,
    disabled,
    ariaLabel,
    className = '',
}: SmoothNumberInputProps) {
    const [focused, setFocused] = useState(false);
    const [draft, setDraft] = useState<string>(String(value));

    useEffect(() => {
        if (!focused) {
            setDraft(String(value));
        }
    }, [value, focused]);

    const clamp = (n: number) => {
        let clamped = Math.max(min, n);
        if (typeof max === 'number') clamped = Math.min(max, clamped);
        return clamped;
    };

    return (
        <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label={ariaLabel}
            value={focused ? draft : String(value)}
            onFocus={() => {
                setFocused(true);
                setDraft(String(value));
            }}
            onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                if (raw.trim() === '' || raw === '-' || raw === '.') return;
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) {
                    onCommit(clamp(parsed));
                }
            }}
            onBlur={() => {
                setFocused(false);
                const parsed = Number(draft);
                if (draft.trim() === '' || !Number.isFinite(parsed)) {
                    setDraft(String(value));
                } else {
                    const next = clamp(parsed);
                    onCommit(next);
                    setDraft(String(next));
                }
            }}
            className={className}
        />
    );
}

export default function SaasPricingLtvCacModeler() {
    const [input, setInput] = useState<SaasModelInput>(() => createSaasPreset('ai_writing_saas'));
    const [activePreset, setActivePreset] = useState<SaasPresetId | null>('ai_writing_saas');
    const [activeTab, setActiveTab] = useState<TabId>('tiers');
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [toastError, setToastError] = useState<boolean>(false);
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
    const [copiedLink, setCopiedLink] = useState<boolean>(false);
    const [exportingExcel, setExportingExcel] = useState<boolean>(false);
    const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
    const [baselineInput, setBaselineInput] = useState<SaasModelInput | null>(null);
    const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
    const [advancedTiersOpen, setAdvancedTiersOpen] = useState<boolean>(false);
    const [advancedAiOpen, setAdvancedAiOpen] = useState<boolean>(false);
    const [fxPrompt, setFxPrompt] = useState<FxScalePrompt | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
        tiers: null,
        ai_cogs: null,
        charts: null,
        sensitivity: null,
    });
    const copiedSummaryTimerRef = useRef<number | null>(null);
    const copiedLinkTimerRef = useRef<number | null>(null);
    const toastTimerRef = useRef<number | null>(null);
    const inputRef = useRef<SaasModelInput>(input);
    useEffect(() => {
        inputRef.current = input;
    }, [input]);

    // Load shared model from URL hash on mount (100% client-side)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const decoded = decodeSaasModelFromHash(window.location.hash);
        if (decoded) {
            setInput(decoded);
            setActivePreset(null);
            setStatusMessage('Loaded shared SaaS pricing scenario from URL.');
        }
    }, []);

    // Cleanup timers on unmount (B-09 fix)
    useEffect(() => {
        return () => {
            if (copiedSummaryTimerRef.current) window.clearTimeout(copiedSummaryTimerRef.current);
            if (copiedLinkTimerRef.current) window.clearTimeout(copiedLinkTimerRef.current);
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        };
    }, []);

    const undoStackRef = useRef<UndoEntry[]>(undoStack);
    useEffect(() => {
        undoStackRef.current = undoStack;
    }, [undoStack]);

    const announce = useCallback((msg: string, isError = false) => {
        setStatusMessage(msg);
        setToastError(isError);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        if (!isError) {
            toastTimerRef.current = window.setTimeout(() => {
                setStatusMessage('');
                setToastError(false);
            }, 4000);
        }
    }, []);

    const pushUndo = useCallback((label: string, snapshot: SaasModelInput) => {
        setUndoStack((prev) => [...prev.slice(-24), { label, snapshot }]);
    }, []);

    const handleUndo = useCallback(() => {
        const currentStack = undoStackRef.current;
        if (currentStack.length === 0) return;
        const last = currentStack[currentStack.length - 1];
        setUndoStack(currentStack.slice(0, -1));
        setInput(last.snapshot);
        setActivePreset(null);
        setFxPrompt(null);
        announce(`Undid "${last.label}".`);
    }, [announce]);

    const report = useMemo(() => runSaasPricingModel(input), [input]);
    const baselineReport = useMemo(
        () => (baselineInput ? runSaasPricingModel(baselineInput) : null),
        [baselineInput]
    );
    const sym = input.currencySymbol;

    const handleLoadPreset = useCallback(
        (presetId: SaasPresetId) => {
            pushUndo(`Load ${presetId.replace(/_/g, ' ')}`, inputRef.current);
            setInput(createSaasPreset(presetId));
            setActivePreset(presetId);
            setFxPrompt(null);
            announce(`Loaded ${presetId.replace(/_/g, ' ')} preset.`);
        },
        [pushUndo, announce]
    );

    const handleUpdateTier = useCallback(
        (tierId: SaasPricingTierInput['id'], patch: Partial<SaasPricingTierInput>) => {
            setActivePreset(null);
            setInput((prev) => ({
                ...prev,
                tiers: prev.tiers.map((t) => (t.id === tierId ? { ...t, ...patch } : t)),
            }));
        },
        []
    );

    const handleCurrencyChange = (nextCode: SaasCurrencyCode) => {
        const prevCode = input.currency;
        if (nextCode === prevCode) return;
        const prevFx = input.usdToLocalFx ?? SAAS_REFERENCE_FX_PER_USD[prevCode] ?? 1;
        const nextFx = SAAS_REFERENCE_FX_PER_USD[nextCode] ?? 1;
        const factor = prevFx > 0 ? nextFx / prevFx : 1;

        pushUndo(`Switch currency to ${nextCode}`, input);
        setActivePreset(null);
        setInput((p) => ({
            ...p,
            currency: nextCode,
            currencySymbol: SAAS_CURRENCIES[nextCode],
            usdToLocalFx: nextFx,
        }));
        if (Math.abs(factor - 1) > 0.01) {
            setFxPrompt({ fromCurrency: prevCode, toCurrency: nextCode, factor });
        } else {
            setFxPrompt(null);
        }
        announce(`Switched display currency to ${nextCode}.`);
    };

    const handleApplyFxScaling = () => {
        if (!fxPrompt) return;
        const { factor, toCurrency } = fxPrompt;
        pushUndo(`Scale amounts to ${toCurrency}`, input);
        setInput((p) => ({
            ...p,
            sharedInfraMonthly: round2(p.sharedInfraMonthly * factor),
            cacPerPaidCustomer: round2(p.cacPerPaidCustomer * factor),
            customFixedFee: round2(p.customFixedFee * factor),
            tiers: p.tiers.map((t) => ({
                ...t,
                monthlyPrice: t.id === 'free' ? 0 : round2(t.monthlyPrice * factor),
                supportCostPerUser: round2(t.supportCostPerUser * factor),
            })),
        }));
        setFxPrompt(null);
        announce(`Scaled tier prices, CAC, infra, and support by ${round2(factor)}× for ${toCurrency}.`);
    };

    const handleApplyRecommendedPrices = () => {
        const achievablePaid = report.tierResults.filter((t) => !t.isFreeTier && t.isTargetMarginAchievable);
        if (achievablePaid.length === 0) {
            announce('Target Gross Margin is unachievable under current fee and VAT settings.', true);
            return;
        }
        pushUndo('Apply recommended prices', input);
        setActivePreset(null);
        setInput((prev) => ({
            ...prev,
            tiers: prev.tiers.map((t) => {
                const res = report.tierResults.find((r) => r.id === t.id);
                if (!res || res.isFreeTier || !res.isTargetMarginAchievable) return t;
                return { ...t, monthlyPrice: res.recommendedPriceForTargetMargin };
            }),
        }));
        announce(`Applied recommended prices for ${input.targetGrossMarginPct}% Target Gross Margin.`);
    };

    const handleApplySingleRecommendedPrice = (tierId: SaasPricingTierInput['id'], price: number, name: string) => {
        pushUndo(`Set ${name} price to ${sym}${price}`, input);
        handleUpdateTier(tierId, { monthlyPrice: price });
        announce(`Updated ${name} price to ${fmtMoney(price, sym, 2)}/mo.`);
    };

    const handleCapP90Whales = () => {
        const underwater = report.tierResults.filter((t) => t.isP90Underwater && t.breakEvenTasksPerMonth !== null);
        if (underwater.length === 0) return;
        pushUndo('Cap P90 whale tasks', input);
        setActivePreset(null);
        setInput((prev) => ({
            ...prev,
            tiers: prev.tiers.map((t) => {
                const res = report.tierResults.find((r) => r.id === t.id);
                if (!res || !res.isP90Underwater || res.breakEvenTasksPerMonth === null) return t;
                const safeP50 = Math.max(0, Math.floor(res.breakEvenTasksPerMonth / Math.max(1, t.p90Multiplier)));
                return { ...t, monthlyAiTasks: safeP50 };
            }),
        }));
        announce('Adjusted P50 task caps so P90 heavy users stay above break-even.');
    };

    const handleExport = async (format: 'xlsx' | 'csv' | 'json') => {
        try {
            if (format === 'xlsx') setExportingExcel(true);
            const out = await exportSaasEconomicsReportAsync(input, report, format);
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
            // Defer revoke so Safari/iOS WebKit finishes download (B-09 fix)
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            announce(`Downloaded ${out.fileName} locally.`);
        } catch {
            announce(`Could not generate ${format.toUpperCase()} export in this browser.`, true);
        } finally {
            if (format === 'xlsx') setExportingExcel(false);
        }
    };

    const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            announce('JSON file exceeds 2 MB safety limit.', true);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const text = typeof reader.result === 'string' ? reader.result : '';
            const { input: parsed, error } = parseImportedSaasJson(text);
            if (!parsed) {
                announce(error || 'Invalid JSON model file.', true);
                return;
            }
            pushUndo(`Import ${file.name}`, inputRef.current);
            setInput(parsed);
            setActivePreset(null);
            setFxPrompt(null);
            announce(`Imported scenario from ${file.name}.`);
        };
        reader.onerror = () => announce('Could not read the selected file.', true);
        reader.readAsText(file);
    };

    const handleCopySummary = useCallback(async () => {
        const fxLine =
            input.currency !== 'USD'
                ? `FX Rate: 1 USD = ${report.effectiveUsdToLocalFx} ${input.currency}\n`
                : '';
        const ltvCacText = report.isOrganicZeroCac
            ? 'Organic (Zero CAC)'
            : `${report.ltvCacRatio.toFixed(1)}x`;
        const summary = [
            `SaaS Pricing & Unit Economics Summary (${input.currency})`,
            `${fxLine}Unit Grade: ${report.healthGrade} | MRR: ${fmtMoney(report.totalMrr, sym)} | ARR: ${fmtMoney(report.totalArr, sym)}`,
            `Blended Gross Margin: ${report.blendedGrossMarginPct.toFixed(1)}% (Paid-only: ${report.paidOnlyGrossMarginPct.toFixed(1)}%) | Free Subsidy: ${fmtMoney(report.freeTierSubsidyMonthly, sym)}/mo`,
            `LTV: ${fmtMoney(report.blendedLtv, sym)} | CAC: ${fmtMoney(input.cacPerPaidCustomer, sym)} | LTV:CAC: ${ltvCacText} | Max CAC (3:1): ${fmtMoney(report.maxAffordableCacFor3x, sym)}`,
            `CAC Payback: ${report.cacPaybackMonths !== null ? `${report.cacPaybackMonths.toFixed(1)} mo` : 'N/A'} (w/ Annual Prepay: ${report.effectivePaybackWithAnnualPrepay !== null ? `${report.effectivePaybackWithAnnualPrepay.toFixed(1)} mo` : 'N/A'}) | Annualized NRR: ${report.blendedNrrAnnualPct.toFixed(1)}%`,
            `AI Cost / Task: ${sym}${report.costPerAiTask.toFixed(4)} | Active Alerts: ${report.warnings.length}`,
        ].join('\n');
        const ok = await copyTextWithFallback(summary);
        if (ok) {
            setCopiedSummary(true);
            announce('Copied investor unit economics summary to clipboard.');
            if (copiedSummaryTimerRef.current) window.clearTimeout(copiedSummaryTimerRef.current);
            copiedSummaryTimerRef.current = window.setTimeout(() => setCopiedSummary(false), 2000);
        } else {
            announce('Clipboard access blocked by browser permissions.', true);
        }
    }, [input, report, sym, announce]);

    const handleShareLink = async () => {
        if (typeof window === 'undefined') return;
        try {
            const hash = encodeSaasModelToHash(input);
            const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
            window.history.replaceState(null, '', hash);
            const ok = await copyTextWithFallback(shareUrl);
            if (ok) {
                setCopiedLink(true);
                announce('Copied private client-side scenario link to clipboard.');
                if (copiedLinkTimerRef.current) window.clearTimeout(copiedLinkTimerRef.current);
                copiedLinkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
            } else {
                announce('Updated URL hash, but clipboard copy was blocked.', true);
            }
        } catch {
            announce('Could not encode share link for this scenario.', true);
        }
    };

    const handleToggleBaseline = () => {
        if (baselineInput) {
            setBaselineInput(null);
            announce('Cleared pinned Scenario A baseline.');
        } else {
            setBaselineInput(JSON.parse(JSON.stringify(input)) as SaasModelInput);
            announce('Pinned current model as Scenario A baseline. Edit any input to compare deltas.');
        }
    };

    const handleRestoreBaseline = () => {
        if (!baselineInput) return;
        pushUndo('Restore pinned baseline', input);
        setInput(JSON.parse(JSON.stringify(baselineInput)) as SaasModelInput);
        setActivePreset(null);
        announce('Restored pinned Scenario A baseline.');
    };

    // Global keyboard shortcuts (Ctrl/Cmd+Z outside inputs, Ctrl/Cmd+Alt+C copy, Esc close popovers)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const isEditable =
                target?.tagName === 'INPUT' ||
                target?.tagName === 'TEXTAREA' ||
                target?.tagName === 'SELECT' ||
                target?.isContentEditable;

            if (e.key === 'Escape' && shortcutsOpen) {
                setShortcutsOpen(false);
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 'c') {
                e.preventDefault();
                void handleCopySummary();
                return;
            }
            if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !isEditable) {
                e.preventDefault();
                handleUndo();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [shortcutsOpen, handleCopySummary, handleUndo]);

    // WAI-ARIA Tablist arrow-key navigation
    const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ITEMS.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = TAB_ITEMS.length - 1;
        else return;

        e.preventDefault();
        const nextTab = TAB_ITEMS[nextIdx].id;
        setActiveTab(nextTab);
        tabRefs.current[nextTab]?.focus();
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

    const hasUnderwaterP90 = report.tierResults.some((t) => t.isP90Underwater && t.breakEvenTasksPerMonth !== null);

    return (
        <div className="text-slate-900 dark:text-slate-50 w-full max-w-7xl mx-auto space-y-5">
            {/* Screen-reader live status & subtle toast */}
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {statusMessage && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${toastError
                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                            : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                        }`}
                >
                    <span>{statusMessage}</span>
                    <button
                        type="button"
                        onClick={() => setStatusMessage('')}
                        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center min-h-[44px] sm:min-h-[24px] px-2 rounded underline text-xs shrink-0 cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* 1. Privacy, Currency, Baseline & Utility Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-950 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local CFO Modeler:</strong> Model multi-tier SaaS pricing, AI token COGS, P90 whale risk, and LTV:CAC payback locally with zero server logging.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Currency"
                        value={input.currency}
                        onChange={(e) => handleCurrencyChange(e.target.value as SaasCurrencyCode)}
                        className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-bold text-slate-900 dark:text-slate-100"
                    >
                        {(Object.keys(SAAS_CURRENCIES) as SaasCurrencyCode[]).map((c) => (
                            <option key={c} value={c}>
                                {c} ({SAAS_CURRENCIES[c].trim()})
                            </option>
                        ))}
                    </select>

                    {input.currency !== 'USD' && (
                        <label
                            className="min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-700 dark:text-slate-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600 dark:focus-within:outline-blue-400"
                            title="Exchange rate used to convert USD-billed LLM token costs and Stripe/Paddle fixed fees into your selected currency"
                        >
                            <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">1 USD =</span>
                            <SmoothNumberInput
                                min={0.01}
                                step="0.01"
                                ariaLabel={`USD to ${input.currency} exchange rate`}
                                value={input.usdToLocalFx ?? SAAS_REFERENCE_FX_PER_USD[input.currency]}
                                onCommit={(val) => {
                                    setActivePreset(null);
                                    setInput((p) => ({ ...p, usdToLocalFx: val }));
                                }}
                                className="w-16 bg-transparent font-mono font-bold text-base sm:text-xs text-slate-900 dark:text-white focus:outline-none"
                            />
                            <span className="font-bold text-slate-600 dark:text-slate-300">{input.currency}</span>
                        </label>
                    )}

                    <button
                        type="button"
                        onClick={handleToggleBaseline}
                        aria-pressed={Boolean(baselineInput)}
                        title="Pin current scenario as Baseline A to compare live deltas"
                        className={`min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition motion-reduce:transition-none cursor-pointer ${baselineInput
                                ? 'border-indigo-400 bg-indigo-600 text-white hover:bg-indigo-700'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-500'
                            }`}
                    >
                        {baselineInput ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                        <span>{baselineInput ? 'Unpin Baseline' : 'Pin Baseline'}</span>
                    </button>

                    {undoStack.length > 0 && (
                        <button
                            type="button"
                            onClick={handleUndo}
                            title={`Undo: ${undoStack[undoStack.length - 1]?.label} (Ctrl/Cmd+Z)`}
                            className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition motion-reduce:transition-none cursor-pointer"
                        >
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>Undo</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setShortcutsOpen((p) => !p)}
                        aria-expanded={shortcutsOpen}
                        aria-label="Keyboard shortcuts"
                        title="Keyboard shortcuts"
                        className={`min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition motion-reduce:transition-none cursor-pointer ${shortcutsOpen
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                    >
                        <Keyboard className="w-3.5 h-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => handleLoadPreset('ai_writing_saas')}
                        className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                    </button>
                </div>
            </div>

            {/* Optional FX Scaling Helper Prompt (B-07 fix — preserves default behavior unless user clicks) */}
            {fxPrompt && (
                <div className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-blue-950 dark:text-blue-100">
                        You switched from <strong>{fxPrompt.fromCurrency}</strong> to <strong>{fxPrompt.toCurrency}</strong>. USD-billed AI token costs now convert at the new FX rate, while your listed tier prices kept their original numbers. Scale existing prices, CAC, infra &amp; support by <strong>{round2(fxPrompt.factor)}×</strong>?
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleApplyFxScaling}
                            className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-xl bg-blue-600 hover:bg-blue-700 px-3 text-xs font-bold text-white cursor-pointer"
                        >
                            Scale Amounts by FX
                        </button>
                        <button
                            type="button"
                            onClick={() => setFxPrompt(null)}
                            className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-xl border border-blue-300 dark:border-blue-700 px-3 text-xs font-semibold text-blue-900 dark:text-blue-200 cursor-pointer"
                        >
                            Keep As-Is
                        </button>
                    </div>
                </div>
            )}

            {/* Keyboard Shortcuts Reference */}
            {shortcutsOpen && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-200">
                    <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                                Ctrl/⌘ + Z
                            </kbd>
                            Undo (outside inputs)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                                Ctrl/⌘ + Alt + C
                            </kbd>
                            Copy Investor Summary
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                                ← / →
                            </kbd>
                            Switch Workbench Tabs
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                                Esc
                            </kbd>
                            Close Popover
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShortcutsOpen(false)}
                        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center min-h-[44px] sm:min-h-[24px] px-2 rounded text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* 2. 1-Click Business Model Presets + Export / Share Actions */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        Startup Presets:
                    </span>
                    {PRESET_LIST.map(([id, label]) => {
                        const isActive = activePreset === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => handleLoadPreset(id)}
                                className={`min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-xl border px-3 text-xs font-semibold transition motion-reduce:transition-none cursor-pointer ${isActive
                                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300'
                                    }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        disabled={exportingExcel}
                        onClick={() => void handleExport('xlsx')}
                        className="min-h-[44px] md:min-h-[36px] bg-blue-600 hover:bg-blue-700 text-white border border-transparent transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>{exportingExcel ? 'Building Excel…' : '3-Sheet Investor Excel'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleExport('csv')}
                        className="min-h-[44px] md:min-h-[36px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleExport('json')}
                        className="min-h-[44px] md:min-h-[36px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>JSON</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title="Import a previously exported .json model"
                        className="min-h-[44px] md:min-h-[36px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import</span>
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleImportJsonFile}
                        className="sr-only"
                        aria-label="Import saved SaaS pricing JSON model"
                    />
                    <button
                        type="button"
                        onClick={() => void handleCopySummary()}
                        title="Copy Investor Summary (Ctrl/Cmd+Alt+C)"
                        className="min-h-[44px] md:min-h-[36px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleShareLink()}
                        title="Encode scenario into private URL hash and copy link"
                        className="min-h-[44px] md:min-h-[36px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Link Copied' : 'Share Link'}</span>
                    </button>
                </div>
            </div>

            {/* Scenario A vs. B Snapshot Delta Strip */}
            {baselineReport && (
                <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                            <Pin className="w-3.5 h-3.5" />
                            Scenario A (Pinned) → Scenario B (Current):
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                            MRR: {fmtMoney(report.totalMrr - baselineReport.totalMrr, sym)}
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                            GM: {fmtSigned(report.blendedGrossMarginPct - baselineReport.blendedGrossMarginPct, '%')}
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                            LTV:CAC: {fmtSigned(report.ltvCacRatio - baselineReport.ltvCacRatio, 'x')}
                        </span>
                        {report.cacPaybackMonths !== null && baselineReport.cacPaybackMonths !== null && (
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                                Payback: {fmtSigned(report.cacPaybackMonths - baselineReport.cacPaybackMonths, ' mo')}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleRestoreBaseline}
                            className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-indigo-800 dark:text-indigo-200 cursor-pointer"
                        >
                            Restore Baseline
                        </button>
                        <button
                            type="button"
                            onClick={handleToggleBaseline}
                            className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-lg px-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                        >
                            Clear
                        </button>
                    </div>
                </div>
            )}

            {/* 3. Executive KPI Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4 flex items-center gap-3">
                    <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl font-black shrink-0 ${GRADE_STYLE[report.healthGrade]}`}
                        aria-label={`Unit economics health grade ${report.healthGrade}`}
                    >
                        {report.healthGrade}
                    </div>
                    <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Unit Grade</div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {fmtMoney(report.totalArr, sym)} ARR
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                            {fmtMoney(report.totalMrr, sym)}/mo MRR
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Blended Gross Margin</span>
                    </div>
                    <div
                        className={`mt-1 text-xl font-black tabular-nums ${report.blendedGrossMarginPct >= input.targetGrossMarginPct
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                    >
                        {report.blendedGrossMarginPct.toFixed(1)}%
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Paid-only: {report.paidOnlyGrossMarginPct.toFixed(1)}%</span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                            Target {input.targetGrossMarginPct}%
                        </span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">LTV : CAC Ratio</div>
                    <div
                        className={`mt-1 text-xl font-black tabular-nums ${report.isOrganicZeroCac || report.ltvCacRatio >= 3
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                    >
                        {report.isOrganicZeroCac ? 'Organic (∞)' : `${report.ltvCacRatio.toFixed(1)}x`}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>LTV: {fmtMoney(report.blendedLtv, sym)}</span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                            Healthy ≥ 3x
                        </span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">CAC Payback</div>
                    <div
                        className={`mt-1 text-xl font-black tabular-nums ${(report.cacPaybackMonths ?? 99) <= 12
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                    >
                        {report.cacPaybackMonths !== null ? `${report.cacPaybackMonths.toFixed(1)} mo` : '—'}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>
                            w/ Annual Prepay:{' '}
                            {report.effectivePaybackWithAnnualPrepay !== null
                                ? `${report.effectivePaybackWithAnnualPrepay.toFixed(1)} mo`
                                : '—'}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                            ≤ 12 mo
                        </span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Annualized NRR</div>
                    <div className="mt-1 text-xl font-black tabular-nums text-slate-900 dark:text-white">
                        {report.paidUsers > 0 ? `${report.blendedNrrAnnualPct.toFixed(1)}%` : '—'}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Churn: {report.blendedMonthlyChurnPct.toFixed(1)}%/mo</span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                            Target ≥ 100%
                        </span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm p-4">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Free-Tier Subsidy</div>
                    <div className="mt-1 text-xl font-black tabular-nums text-rose-700 dark:text-rose-400">
                        {fmtMoney(report.freeTierSubsidyMonthly, sym)}/mo
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        AI Task: {sym}{report.costPerAiTask.toFixed(4)}
                    </div>
                </div>
            </div>

            {/* Empty / Zero-Paid-Users State */}
            {report.paidUsers === 0 && (
                <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-slate-700 dark:text-slate-200">
                        <strong>No paid users modeled yet.</strong> Add at least 1 active user on Starter, Pro, or Enterprise—or load a startup preset—to calculate LTV, NRR, and CAC Payback.
                    </span>
                    <button
                        type="button"
                        onClick={() => handleLoadPreset('ai_writing_saas')}
                        className="min-h-[44px] md:min-h-[36px] bg-blue-600 hover:bg-blue-700 text-white border border-transparent transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 rounded-xl px-3 text-xs font-bold cursor-pointer"
                    >
                        Load AI Writing Preset
                    </button>
                </div>
            )}

            {/* P90 Whale & Margin Warnings + 1-Click Fixes */}
            {report.warnings.length > 0 && (
                <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 space-y-2.5">
                    <div className="space-y-1.5">
                        {report.warnings.map((w, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200">
                                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                                <span>{w}</span>
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        {hasUnderwaterP90 && (
                            <button
                                type="button"
                                onClick={handleCapP90Whales}
                                className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-3 text-xs font-bold text-white cursor-pointer"
                            >
                                <Wand2 className="w-3.5 h-3.5" />
                                <span>Cap P90 Whales at Break-Even</span>
                            </button>
                        )}
                        {report.paidUsers > 0 && report.blendedGrossMarginPct < input.targetGrossMarginPct && (
                            <button
                                type="button"
                                onClick={handleApplyRecommendedPrices}
                                className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 cursor-pointer"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Apply Recommended {input.targetGrossMarginPct}% GM Prices</span>
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* 4. Main 4-Tab WAI-ARIA Workbench */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
                <div
                    role="tablist"
                    aria-label="SaaS Pricing Modeler views"
                    className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-5 py-3"
                >
                    {TAB_ITEMS.map(({ id, label, shortLabel, Icon }, idx) => {
                        const isSelected = activeTab === id;
                        return (
                            <button
                                key={id}
                                ref={(el) => {
                                    tabRefs.current[id] = el;
                                }}
                                id={`kt-saas-tab-${id}`}
                                role="tab"
                                type="button"
                                aria-selected={isSelected}
                                aria-controls={`kt-saas-panel-${id}`}
                                tabIndex={isSelected ? 0 : -1}
                                onClick={() => setActiveTab(id)}
                                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                                className={`min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition motion-reduce:transition-none cursor-pointer ${isSelected
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="hidden sm:inline">{label}</span>
                                <span className="sm:hidden">{shortLabel}</span>
                            </button>
                        );
                    })}
                </div>

                {/* TAB 1: 4-Tier Pricing Editor + Live Economics */}
                {activeTab === 'tiers' && (
                    <div
                        id="kt-saas-panel-tiers"
                        role="tabpanel"
                        aria-labelledby="kt-saas-tab-tiers"
                        className="p-4 sm:p-5 space-y-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Edit prices, user counts, P50 median AI tasks, and P90 heavy-user multipliers across all 4 tiers.
                            </p>
                            <button
                                type="button"
                                onClick={() => setAdvancedTiersOpen((p) => !p)}
                                aria-expanded={advancedTiersOpen}
                                className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>{advancedTiersOpen ? 'Hide' : 'Show'} Expansion % &amp; Free Support</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform motion-reduce:transition-none ${advancedTiersOpen ? 'rotate-180' : ''}`} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
                            {input.tiers.map((tier, idx) => {
                                const res = report.tierResults[idx];
                                return (
                                    <div
                                        key={tier.id}
                                        className={`rounded-2xl border p-4 space-y-3 ${res.isP90Underwater
                                                ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <input
                                                type="text"
                                                value={tier.name}
                                                aria-label={`${tier.id} tier name`}
                                                onChange={(e) => handleUpdateTier(tier.id, { name: e.target.value })}
                                                className="min-w-0 font-bold text-base sm:text-sm bg-transparent rounded px-1 -mx-1 border-b border-transparent focus:border-blue-500 text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                                            />
                                            {!res.isFreeTier && (
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold shrink-0 ${res.grossMarginPctP50 >= input.targetGrossMarginPct
                                                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                                                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                                                        }`}
                                                >
                                                    {res.grossMarginPctP50.toFixed(1)}% GM
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            <label className="space-y-1">
                                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                    Price ({sym}/mo)
                                                </span>
                                                <SmoothNumberInput
                                                    min={0}
                                                    disabled={tier.id === 'free'}
                                                    value={tier.monthlyPrice}
                                                    onCommit={(val) => handleUpdateTier(tier.id, { monthlyPrice: val })}
                                                    className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white disabled:opacity-50"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                    Active Users
                                                </span>
                                                <SmoothNumberInput
                                                    min={0}
                                                    value={tier.users}
                                                    onCommit={(val) => handleUpdateTier(tier.id, { users: Math.round(val) })}
                                                    className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                    P50 Tasks/mo
                                                </span>
                                                <SmoothNumberInput
                                                    min={0}
                                                    value={tier.monthlyAiTasks}
                                                    onCommit={(val) => handleUpdateTier(tier.id, { monthlyAiTasks: val })}
                                                    className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                />
                                            </label>
                                            <label className="space-y-1">
                                                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                    P90 Whale (×)
                                                </span>
                                                <SmoothNumberInput
                                                    min={1}
                                                    step="0.5"
                                                    value={tier.p90Multiplier}
                                                    onCommit={(val) => handleUpdateTier(tier.id, { p90Multiplier: val })}
                                                    className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                />
                                            </label>
                                            {tier.id !== 'free' && (
                                                <>
                                                    <label className="space-y-1">
                                                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                            Churn %/mo
                                                        </span>
                                                        <SmoothNumberInput
                                                            min={0.1}
                                                            max={50}
                                                            step="0.1"
                                                            value={tier.monthlyChurnPct}
                                                            onCommit={(val) => handleUpdateTier(tier.id, { monthlyChurnPct: val })}
                                                            className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                        />
                                                    </label>
                                                    <label className="space-y-1">
                                                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                                            Support ({sym})
                                                        </span>
                                                        <SmoothNumberInput
                                                            min={0}
                                                            step="0.5"
                                                            value={tier.supportCostPerUser}
                                                            onCommit={(val) => handleUpdateTier(tier.id, { supportCostPerUser: val })}
                                                            className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                        />
                                                    </label>
                                                </>
                                            )}

                                            {/* Progressive disclosure for previously hidden engine inputs (B-03 fix) */}
                                            {advancedTiersOpen && tier.id !== 'free' && (
                                                <label className="col-span-2 space-y-1">
                                                    <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 block">
                                                        Expansion MRR %/mo (drives NRR)
                                                    </span>
                                                    <SmoothNumberInput
                                                        min={0}
                                                        max={50}
                                                        step="0.5"
                                                        value={tier.expansionPct}
                                                        onCommit={(val) => handleUpdateTier(tier.id, { expansionPct: val })}
                                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                    />
                                                </label>
                                            )}
                                            {advancedTiersOpen && tier.id === 'free' && (
                                                <label className="col-span-2 space-y-1">
                                                    <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 block">
                                                        Free-Tier Support ({sym}/user)
                                                    </span>
                                                    <SmoothNumberInput
                                                        min={0}
                                                        step="0.05"
                                                        value={tier.supportCostPerUser}
                                                        onCommit={(val) => handleUpdateTier(tier.id, { supportCostPerUser: val })}
                                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                                    />
                                                </label>
                                            )}
                                        </div>

                                        <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 text-xs space-y-1.5">
                                            <div className="flex justify-between">
                                                <span className="text-slate-600 dark:text-slate-300">P50 Cost / User:</span>
                                                <strong className="font-mono text-slate-900 dark:text-white">
                                                    {fmtMoney(res.totalCogsPerUserP50, sym, 2)}
                                                </strong>
                                            </div>
                                            {!res.isFreeTier && (
                                                <>
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-600 dark:text-slate-300">P90 Whale GM:</span>
                                                        <strong
                                                            className={`font-mono ${res.isP90Underwater
                                                                    ? 'text-rose-700 dark:text-rose-400'
                                                                    : 'text-emerald-700 dark:text-emerald-400'
                                                                }`}
                                                        >
                                                            {res.grossMarginPctP90.toFixed(1)}%
                                                        </strong>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-600 dark:text-slate-300">Break-Even Cap:</span>
                                                        <strong className="font-mono text-slate-900 dark:text-white">
                                                            {res.breakEvenTasksPerMonth !== null
                                                                ? `${res.breakEvenTasksPerMonth.toLocaleString()} tasks`
                                                                : '∞'}
                                                        </strong>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-slate-600 dark:text-slate-300">
                                                            Price for {input.targetGrossMarginPct}% GM:
                                                        </span>
                                                        {res.isTargetMarginAchievable ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleApplySingleRecommendedPrice(
                                                                        tier.id,
                                                                        res.recommendedPriceForTargetMargin,
                                                                        tier.name
                                                                    )
                                                                }
                                                                title="Click to apply this recommended monthly price"
                                                                className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center min-h-[44px] sm:min-h-[24px] px-1.5 -mr-1.5 rounded font-mono font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                                                            >
                                                                {fmtMoney(res.recommendedPriceForTargetMargin, sym, 2)}
                                                            </button>
                                                        ) : (
                                                            <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400">
                                                                Unachievable
                                                            </span>
                                                        )}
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
                    <div
                        id="kt-saas-panel-ai_cogs"
                        role="tabpanel"
                        aria-labelledby="kt-saas-tab-ai_cogs"
                        className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs"
                    >
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                AI Token Cost, Prompt Caching &amp; Model Routing
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">Input Tokens / Task</span>
                                    <SmoothNumberInput
                                        min={0}
                                        value={input.ai.inputTokensPerTask}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, inputTokensPerTask: val } }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">Output Tokens / Task</span>
                                    <SmoothNumberInput
                                        min={0}
                                        value={input.ai.outputTokensPerTask}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, outputTokensPerTask: val } }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">Primary Input ($/1M USD)</span>
                                    <SmoothNumberInput
                                        min={0}
                                        step="0.1"
                                        value={input.ai.primaryInputPer1M}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, primaryInputPer1M: val } }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">Primary Output ($/1M USD)</span>
                                    <SmoothNumberInput
                                        min={0}
                                        step="0.5"
                                        value={input.ai.primaryOutputPer1M}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, primaryOutputPer1M: val } }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                            </div>

                            <div className="space-y-3.5 pt-1">
                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">Prompt Cache Hit Rate</span>
                                        <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                                            {input.ai.promptCacheHitPct}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={90}
                                        value={input.ai.promptCacheHitPct}
                                        onChange={(e) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, promptCacheHitPct: Number(e.target.value) } }));
                                        }}
                                        className="w-full min-h-[44px] sm:min-h-[28px] py-2 accent-blue-600 cursor-pointer"
                                    />
                                </label>

                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                                            Hybrid Routing to Fast/Mini Model
                                        </span>
                                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                            {input.ai.routingCheapSharePct}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={input.ai.routingCheapSharePct}
                                        onChange={(e) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, routingCheapSharePct: Number(e.target.value) } }));
                                        }}
                                        className="w-full min-h-[44px] sm:min-h-[28px] py-2 accent-emerald-600 cursor-pointer"
                                    />
                                </label>

                                <label className="block space-y-1">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                                            API Price Shock Stress Test
                                        </span>
                                        <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                                            +{input.ai.apiPriceShockPct}%
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={200}
                                        step={10}
                                        value={input.ai.apiPriceShockPct}
                                        onChange={(e) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ai: { ...p.ai, apiPriceShockPct: Number(e.target.value) } }));
                                        }}
                                        className="w-full min-h-[44px] sm:min-h-[28px] py-2 accent-rose-600 cursor-pointer"
                                    />
                                </label>
                            </div>

                            {/* Progressive disclosure for cheap model rates & cache discount (B-03 fix) */}
                            <div className="pt-1">
                                <button
                                    type="button"
                                    onClick={() => setAdvancedAiOpen((p) => !p)}
                                    aria-expanded={advancedAiOpen}
                                    className="min-h-[44px] md:min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                                >
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                    <span>{advancedAiOpen ? 'Hide' : 'Edit'} Fast/Mini Model Rates &amp; Cache Discount</span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform motion-reduce:transition-none ${advancedAiOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {advancedAiOpen && (
                                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3">
                                        <label className="space-y-1">
                                            <span className="text-slate-700 dark:text-slate-300 font-medium block">
                                                Fast Input ($/1M USD)
                                            </span>
                                            <SmoothNumberInput
                                                min={0}
                                                step="0.05"
                                                value={input.ai.cheapInputPer1M}
                                                onCommit={(val) => {
                                                    setActivePreset(null);
                                                    setInput((p) => ({ ...p, ai: { ...p.ai, cheapInputPer1M: val } }));
                                                }}
                                                className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                            />
                                        </label>
                                        <label className="space-y-1">
                                            <span className="text-slate-700 dark:text-slate-300 font-medium block">
                                                Fast Output ($/1M USD)
                                            </span>
                                            <SmoothNumberInput
                                                min={0}
                                                step="0.1"
                                                value={input.ai.cheapOutputPer1M}
                                                onCommit={(val) => {
                                                    setActivePreset(null);
                                                    setInput((p) => ({ ...p, ai: { ...p.ai, cheapOutputPer1M: val } }));
                                                }}
                                                className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                            />
                                        </label>
                                        <label className="space-y-1">
                                            <span className="text-slate-700 dark:text-slate-300 font-medium block">
                                                Cache Discount (%)
                                            </span>
                                            <SmoothNumberInput
                                                min={0}
                                                max={95}
                                                step="5"
                                                value={input.ai.cacheDiscountPct}
                                                onCommit={(val) => {
                                                    setActivePreset(null);
                                                    setInput((p) => ({ ...p, ai: { ...p.ai, cacheDiscountPct: val } }));
                                                }}
                                                className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Acquisition (CAC), Payment Fees, Infra &amp; Tax
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        CAC / Paid Customer ({sym})
                                    </span>
                                    <SmoothNumberInput
                                        min={0}
                                        value={input.cacPerPaidCustomer}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, cacPerPaidCustomer: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        Shared Infra ({sym}/mo)
                                    </span>
                                    <SmoothNumberInput
                                        min={0}
                                        value={input.sharedInfraMonthly}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, sharedInfraMonthly: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        Annual Prepay Share (%)
                                    </span>
                                    <SmoothNumberInput
                                        min={0}
                                        max={100}
                                        value={input.annualBillingSharePct}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, annualBillingSharePct: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        VAT/GST Included (%)
                                    </span>
                                    <SmoothNumberInput
                                        min={0}
                                        max={30}
                                        value={input.vatIncludedPct}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, vatIncludedPct: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        Annual Discount (%)
                                    </span>
                                    <SmoothNumberInput
                                        min={0}
                                        max={60}
                                        value={input.annualDiscountPct}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, annualDiscountPct: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        Payment Processor / MoR
                                    </span>
                                    <select
                                        value={input.paymentProcessor}
                                        onChange={(e) => {
                                            setActivePreset(null);
                                            setInput((p) => ({
                                                ...p,
                                                paymentProcessor: e.target.value as PaymentProcessorId,
                                            }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs text-slate-900 dark:text-white"
                                    >
                                        {(Object.keys(PROCESSOR_FEES) as Array<Exclude<PaymentProcessorId, 'custom'>>).map(
                                            (id) => (
                                                <option key={id} value={id}>
                                                    {PROCESSOR_FEES[id].label}
                                                </option>
                                            )
                                        )}
                                        <option value="custom">Custom Fee % + Fixed</option>
                                    </select>
                                </label>
                            </div>

                            {input.paymentProcessor === 'custom' && (
                                <div className="grid grid-cols-2 gap-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-3">
                                    <label className="space-y-1">
                                        <span className="text-slate-700 dark:text-slate-300 font-medium block">
                                            Custom Fee (%)
                                        </span>
                                        <SmoothNumberInput
                                            min={0}
                                            max={25}
                                            step="0.1"
                                            value={input.customFeePct}
                                            onCommit={(val) => {
                                                setActivePreset(null);
                                                setInput((p) => ({ ...p, customFeePct: val }));
                                            }}
                                            className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                        />
                                    </label>
                                    <label className="space-y-1">
                                        <span className="text-slate-700 dark:text-slate-300 font-medium block">
                                            Fixed Fee ({sym}/tx)
                                        </span>
                                        <SmoothNumberInput
                                            min={0}
                                            step="0.05"
                                            value={input.customFixedFee}
                                            onCommit={(val) => {
                                                setActivePreset(null);
                                                setInput((p) => ({ ...p, customFixedFee: val }));
                                            }}
                                            className="min-h-[44px] md:min-h-[36px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                        />
                                    </label>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        Target Gross Margin Threshold (%)
                                    </span>
                                    <SmoothNumberInput
                                        min={20}
                                        max={95}
                                        value={input.targetGrossMarginPct}
                                        onCommit={(val) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, targetGrossMarginPct: val }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs font-mono text-slate-900 dark:text-white"
                                    />
                                </label>
                                <label className="space-y-1">
                                    <span className="text-slate-600 dark:text-slate-300 font-medium block">
                                        LTV Horizon Cap
                                    </span>
                                    <select
                                        value={input.ltvHorizonMonths ?? 0}
                                        onChange={(e) => {
                                            setActivePreset(null);
                                            setInput((p) => ({ ...p, ltvHorizonMonths: Number(e.target.value) }));
                                        }}
                                        className="min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base sm:text-xs text-slate-900 dark:text-white"
                                    >
                                        <option value={0}>Uncapped (1 ÷ Churn)</option>
                                        <option value={36}>36 Months (3 Years)</option>
                                        <option value={60}>60 Months (5 Years)</option>
                                        <option value={120}>120 Months (10 Years)</option>
                                    </select>
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: Lazy-Loaded Recharts Cohort & Per-Tier Margin Charts */}
                {activeTab === 'charts' && (
                    <div
                        id="kt-saas-panel-charts"
                        role="tabpanel"
                        aria-labelledby="kt-saas-tab-charts"
                    >
                        <Suspense
                            fallback={
                                <div className="p-8 text-center text-xs text-slate-600 dark:text-slate-300">
                                    Loading interactive cohort &amp; margin charts…
                                </div>
                            }
                        >
                            <LazySaasPricingCharts
                                currency={input.currency}
                                symbol={sym}
                                cohort24Months={report.cohort24Months}
                                tierChartData={tierChartData}
                            />
                        </Suspense>
                    </div>
                )}

                {/* TAB 4: LLM Model Sensitivity + 5-Lever CFO Impact Ranker & Max CAC */}
                {activeTab === 'sensitivity' && (
                    <div
                        id="kt-saas-panel-sensitivity"
                        role="tabpanel"
                        aria-labelledby="kt-saas-tab-sensitivity"
                        className="p-4 sm:p-5 space-y-6"
                    >
                        {/* 5-Lever CFO Impact Ranker & Max Affordable CAC */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                                        5-Lever CFO Impact Ranker (Ranked by Highest LTV:CAC Lift)
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                        See which single pricing, retention, routing, caching, or acquisition move improves unit economics fastest.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs">
                                    <span className="text-slate-600 dark:text-slate-300">Max Affordable CAC (for 3:1 LTV:CAC): </span>
                                    <strong className="font-mono text-emerald-800 dark:text-emerald-300">
                                        {fmtMoney(report.maxAffordableCacFor3x, sym)}
                                    </strong>
                                </div>
                            </div>

                            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Lever</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">New GM %</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Δ GM</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">New LTV</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Δ LTV:CAC</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Δ Payback</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {report.leverImpacts.map((row, i) => (
                                            <tr key={row.id} className={i === 0 ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''}>
                                                <td className="py-2.5 px-3">
                                                    <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                                                        <span>{row.label}</span>
                                                        {i === 0 && (
                                                            <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:text-emerald-200">
                                                                Top Lever
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                                        {row.description}
                                                    </div>
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                                                    {row.newGrossMarginPct.toFixed(1)}%
                                                </td>
                                                <td className={`py-2.5 px-3 text-right font-mono font-bold ${row.deltaGrossMarginPct > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                                                    {fmtSigned(row.deltaGrossMarginPct, '%')}
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-slate-900 dark:text-white">
                                                    {fmtMoney(row.newLtv, sym)}
                                                </td>
                                                <td className={`py-2.5 px-3 text-right font-mono font-bold ${row.deltaLtvCacRatio > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                                                    {report.isOrganicZeroCac ? 'Organic' : fmtSigned(row.deltaLtvCacRatio, 'x')}
                                                </td>
                                                <td className={`py-2.5 px-3 text-right font-mono font-bold ${(row.deltaPaybackMonths ?? 0) < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                                                    {row.deltaPaybackMonths !== null ? fmtSigned(row.deltaPaybackMonths, ' mo') : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* 4-Model LLM Sensitivity Table */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    LLM Model Pricing Sensitivity (100% Traffic on Each Model Tier)
                                </h3>
                                {input.ai.apiPriceShockPct > 0 && (
                                    <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:text-rose-200">
                                        Includes +{input.ai.apiPriceShockPct}% API Price Shock
                                    </span>
                                )}
                            </div>
                            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Model Tier</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Cost / Task</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Blended GM %</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">Blended LTV</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-right">CAC Payback</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {report.modelSensitivity.map((row) => (
                                            <tr key={row.label}>
                                                <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                                                    {row.label}
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                                                    {sym}{row.costPerTask.toFixed(4)}
                                                </td>
                                                <td
                                                    className={`py-2.5 px-3 text-right font-mono font-bold ${row.blendedGrossMarginPct >= input.targetGrossMarginPct
                                                            ? 'text-emerald-700 dark:text-emerald-400'
                                                            : 'text-rose-700 dark:text-rose-400'
                                                        }`}
                                                >
                                                    {row.blendedGrossMarginPct.toFixed(1)}%
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                                                    {fmtMoney(row.blendedLtv, sym)}
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-slate-800 dark:text-slate-200">
                                                    {row.paybackMonths !== null ? `${row.paybackMonths.toFixed(1)} mo` : 'Never'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
// END OF FILE: SaasPricingLtvCacModeler.tsx