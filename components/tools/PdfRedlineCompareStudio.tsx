'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
    FileDiff,
    Upload,
    ShieldCheck,
    ArrowLeftRight,
    RotateCcw,
    Download,
    Copy,
    Check,
    AlertTriangle,
    Sparkles,
    SlidersHorizontal,
    Eye,
    Columns2,
    Layers,
    ListChecks,
    FileCode2,
    FileSpreadsheet,
    ChevronLeft,
    ChevronRight,
    Search,
    CheckCircle2,
    Info,
    ScanEye,
} from 'lucide-react';
import {
    parsePdfWithPdfJs,
    parsePdfForCompare,
    compareParsedPdfs,
    computePixelDiffMetrics,
    buildValidSamplePdfBytes,
    exportChangeLogCsv,
    exportChangeLogXlsx,
    exportRedlineHtmlReport,
    exportComparisonAuditJson,
    SAMPLE_PRESETS,
    DEFAULT_IGNORE_RULES,
    type ParsedPdfDocument,
    type ParsedPdfPage,
    type CompareIgnoreRules,
    type SamplePresetId,
    type DiffSeverity,
    type DiffOpType,
    type PdfJsModuleLike,
} from '@/lib/pdfRedlineCompareEngine';
import { loadBrowserPdfJs } from '@/lib/pdfClientEngine';

type StudioViewMode = 'blackline' | 'split' | 'overlay' | 'curtain' | 'ledger';
type VisualOverlaySubmode = 'red-cyan' | 'heatmap';
type LedgerFilter = 'ALL' | 'CRITICAL' | 'INSERT' | 'DELETE' | 'REPLACE' | 'MOVED';

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Renders an actual PDF page via pdfjs-dist onto an HTML5 Canvas (true pixel rasterization of images,
 * logos, signatures, vector charts, borders & fonts). Falls back to clean text-canvas render if unavailable.
 */
async function rasterizePageToCanvas(
    canvas: HTMLCanvasElement,
    doc: ParsedPdfDocument | null,
    page: ParsedPdfPage | null,
    scale: number,
    fallbackLabel: string,
    accentHex: string
): Promise<{ rgba: Uint8ClampedArray; width: number; height: number; usedPdfJs: boolean }> {
    const pdfjs = (await loadBrowserPdfJs()) as unknown as PdfJsModuleLike | null;
    if (pdfjs && doc?.rawBytes && page) {
        try {
            const copy = new Uint8Array(doc.rawBytes.byteLength);
            copy.set(doc.rawBytes);
            const pdfDoc = await pdfjs.getDocument({ data: copy, useSystemFonts: true }).promise;
            const pdfPage = (await pdfDoc.getPage(page.pageNumber)) as unknown as {
                getViewport: (p: { scale: number }) => { width: number; height: number };
                render: (p: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => {
                    promise: Promise<void>;
                };
            };
            const viewport = pdfPage.getViewport({ scale });
            const width = Math.max(1, Math.round(viewport.width));
            const height = Math.max(1, Math.round(viewport.height));
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                await pdfPage.render({ canvasContext: ctx, viewport }).promise;
                const rgba = ctx.getImageData(0, 0, width, height).data;
                if (pdfDoc.destroy) await Promise.resolve(pdfDoc.destroy()).catch(() => undefined);
                return { rgba, width, height, usedPdfJs: true };
            }
            if (pdfDoc.destroy) await Promise.resolve(pdfDoc.destroy()).catch(() => undefined);
        } catch {
            // Fall through to deterministic canvas fallback
        }
    }

    // Deterministic fallback canvas render
    const width = Math.round(640 * Math.min(scale, 1.5));
    const height = Math.round(820 * Math.min(scale, 1.5));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { rgba: new Uint8ClampedArray(width * height * 4), width, height, usedPdfJs: false };

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, width, 42);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, width, 4);
    ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(fallbackLabel, 24, 26);

    if (!page || page.lines.length === 0) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'italic 14px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('No page in this version', 24, 96);
        return { rgba: ctx.getImageData(0, 0, width, height).data, width, height, usedPdfJs: false };
    }

    ctx.fillStyle = '#0f172a';
    const maxWidth = width - 48;
    let y = 74;
    for (let i = 0; i < page.lines.length; i++) {
        const line = page.lines[i];
        const isHeading = i === 0 || (line === line.toUpperCase() && line.length > 6 && line.length < 70);
        ctx.font = isHeading
            ? '700 13px ui-sans-serif, system-ui, sans-serif'
            : '400 12px ui-sans-serif, system-ui, sans-serif';
        const words = line.split(/\s+/);
        let current = '';
        for (const w of words) {
            const test = current ? `${current} ${w}` : w;
            if (ctx.measureText(test).width > maxWidth && current) {
                ctx.fillText(current, 24, y);
                y += isHeading ? 21 : 19;
                current = w;
                if (y > height - 28) break;
            } else {
                current = test;
            }
        }
        if (current && y <= height - 28) {
            ctx.fillText(current, 24, y);
            y += isHeading ? 26 : 22;
        }
        if (y > height - 28) break;
    }

    return { rgba: ctx.getImageData(0, 0, width, height).data, width, height, usedPdfJs: false };
}

export default function PdfRedlineCompareStudio() {
    const [originalDoc, setOriginalDoc] = useState<ParsedPdfDocument | null>(null);
    const [revisedDoc, setRevisedDoc] = useState<ParsedPdfDocument | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [activePreset, setActivePreset] = useState<SamplePresetId | null>(null);

    const [ignoreRules, setIgnoreRules] = useState<CompareIgnoreRules>(DEFAULT_IGNORE_RULES);
    const [showIgnorePanel, setShowIgnorePanel] = useState<boolean>(false);
    const [viewMode, setViewMode] = useState<StudioViewMode>('blackline');
    const [overlaySubmode, setOverlaySubmode] = useState<VisualOverlaySubmode>('red-cyan');
    const [pixelTolerance, setPixelTolerance] = useState<number>(24);
    const [renderScale, setRenderScale] = useState<number>(1.25);
    const [showDiffBoxes, setShowDiffBoxes] = useState<boolean>(true);
    const [curtainPercent, setCurtainPercent] = useState<number>(50);
    const [selectedPairIndex, setSelectedPairIndex] = useState<number>(0);

    const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('ALL');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [activeChangeIdx, setActiveChangeIdx] = useState<number>(0);
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
    const [visualStats, setVisualStats] = useState<{
        diffPercent: number;
        regionCount: number;
        truePixelMode: boolean;
    } | null>(null);

    const origInputRef = useRef<HTMLInputElement>(null);
    const revInputRef = useRef<HTMLInputElement>(null);
    const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
    const curtainOrigCanvasRef = useRef<HTMLCanvasElement>(null);
    const curtainRevCanvasRef = useRef<HTMLCanvasElement>(null);

    const comparison = useMemo(() => {
        if (!originalDoc || !revisedDoc) return null;
        return compareParsedPdfs(originalDoc, revisedDoc, ignoreRules);
    }, [originalDoc, revisedDoc, ignoreRules]);

    const safePairIdx = comparison
        ? Math.min(selectedPairIndex, Math.max(0, comparison.alignedPages.length - 1))
        : 0;
    const activeAlignedPair = comparison ? comparison.alignedPages[safePairIdx] ?? null : null;

    const filteredChanges = useMemo(() => {
        if (!comparison) return [];
        const q = searchQuery.trim().toLowerCase();
        return comparison.allChanges.filter((c) => {
            if (ledgerFilter === 'CRITICAL' && c.severity !== 'CRITICAL') return false;
            if (ledgerFilter === 'INSERT' && c.type !== 'insert') return false;
            if (ledgerFilter === 'DELETE' && c.type !== 'delete') return false;
            if (ledgerFilter === 'REPLACE' && c.type !== 'replace') return false;
            if (ledgerFilter === 'MOVED' && c.type !== 'moved') return false;
            if (q) {
                const hay = `${c.id} ${c.originalText} ${c.revisedText} ${c.riskTags.join(' ')}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [comparison, ledgerFilter, searchQuery]);

    // True PDF.js rasterization + RGBA Pixel Diff + Diff Bounding Boxes
    useEffect(() => {
        if (!activeAlignedPair || !originalDoc || !revisedDoc) return;
        if (viewMode !== 'overlay' && viewMode !== 'curtain') return;

        let cancelled = false;

        const runVisualRender = async () => {
            const origOffscreen = document.createElement('canvas');
            const revOffscreen = document.createElement('canvas');

            const [origRes, revRes] = await Promise.all([
                rasterizePageToCanvas(
                    origOffscreen,
                    originalDoc,
                    activeAlignedPair.originalPage,
                    renderScale,
                    `ORIGINAL — Page ${activeAlignedPair.originalPage?.pageNumber ?? '—'}`,
                    '#e11d48'
                ),
                rasterizePageToCanvas(
                    revOffscreen,
                    revisedDoc,
                    activeAlignedPair.revisedPage,
                    renderScale,
                    `REVISED — Page ${activeAlignedPair.revisedPage?.pageNumber ?? '—'}`,
                    '#0891b2'
                ),
            ]);

            if (cancelled) return;

            // Normalize dimensions to the larger canvas if page sizes differ slightly
            const targetW = Math.max(origRes.width, revRes.width);
            const targetH = Math.max(origRes.height, revRes.height);

            const normalizeBuffer = (srcCanvas: HTMLCanvasElement, w: number, h: number): Uint8ClampedArray => {
                if (srcCanvas.width === w && srcCanvas.height === h) {
                    return srcCanvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, w, h).data ?? new Uint8ClampedArray(w * h * 4);
                }
                const pad = document.createElement('canvas');
                pad.width = w;
                pad.height = h;
                const pCtx = pad.getContext('2d', { willReadFrequently: true });
                if (!pCtx) return new Uint8ClampedArray(w * h * 4);
                pCtx.fillStyle = '#ffffff';
                pCtx.fillRect(0, 0, w, h);
                pCtx.drawImage(srcCanvas, 0, 0);
                return pCtx.getImageData(0, 0, w, h).data;
            };

            const rgbaA = normalizeBuffer(origOffscreen, targetW, targetH);
            const rgbaB = normalizeBuffer(revOffscreen, targetW, targetH);

            const diff = computePixelDiffMetrics(rgbaA, rgbaB, targetW, targetH, pixelTolerance);

            setVisualStats({
                diffPercent: diff.diffPercent,
                regionCount: diff.regions.length,
                truePixelMode: origRes.usedPdfJs || revRes.usedPdfJs,
            });

            if (viewMode === 'overlay' && overlayCanvasRef.current) {
                const target = overlayCanvasRef.current;
                target.width = diff.width;
                target.height = diff.height;
                const ctx = target.getContext('2d');
                if (ctx) {
                    const rgba = overlaySubmode === 'red-cyan' ? diff.overlayRgba : diff.heatmapRgba;
                    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), diff.width, diff.height), 0, 0);
                    if (showDiffBoxes && diff.regions.length > 0) {
                        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
                        ctx.lineWidth = 1.5;
                        for (const box of diff.regions) {
                            ctx.strokeRect(box.x, box.y, box.width, box.height);
                        }
                    }
                }
            }

            if (viewMode === 'curtain') {
                if (curtainOrigCanvasRef.current) {
                    curtainOrigCanvasRef.current.width = targetW;
                    curtainOrigCanvasRef.current.height = targetH;
                    const cCtx = curtainOrigCanvasRef.current.getContext('2d');
                    if (cCtx) {
                        cCtx.fillStyle = '#ffffff';
                        cCtx.fillRect(0, 0, targetW, targetH);
                        cCtx.drawImage(origOffscreen, 0, 0);
                    }
                }
                if (curtainRevCanvasRef.current) {
                    curtainRevCanvasRef.current.width = targetW;
                    curtainRevCanvasRef.current.height = targetH;
                    const cCtx = curtainRevCanvasRef.current.getContext('2d');
                    if (cCtx) {
                        cCtx.fillStyle = '#ffffff';
                        cCtx.fillRect(0, 0, targetW, targetH);
                        cCtx.drawImage(revOffscreen, 0, 0);
                    }
                }
            }
        };

        runVisualRender();
        return () => {
            cancelled = true;
        };
    }, [activeAlignedPair, originalDoc, revisedDoc, viewMode, overlaySubmode, pixelTolerance, renderScale, showDiffBoxes]);

    useEffect(() => {
        if (!comparison || filteredChanges.length === 0) return;
        const onKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if (e.key === 'F8' && !e.shiftKey) {
                e.preventDefault();
                setActiveChangeIdx((prev) => (prev + 1) % filteredChanges.length);
            } else if (e.key === 'F8' && e.shiftKey) {
                e.preventDefault();
                setActiveChangeIdx((prev) => (prev - 1 + filteredChanges.length) % filteredChanges.length);
            } else if (e.key === 'j' || e.key === 'J') {
                setActiveChangeIdx((prev) => (prev + 1) % filteredChanges.length);
            } else if (e.key === 'k' || e.key === 'K') {
                setActiveChangeIdx((prev) => (prev - 1 + filteredChanges.length) % filteredChanges.length);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [comparison, filteredChanges.length]);

    const parseBestAvailable = useCallback(async (bytes: Uint8Array, fileName: string): Promise<ParsedPdfDocument> => {
        const pdfjs = (await loadBrowserPdfJs()) as unknown as PdfJsModuleLike | null;
        if (pdfjs) {
            try {
                return await parsePdfWithPdfJs(bytes, fileName, pdfjs);
            } catch (err) {
                // Re-throw explicit user-facing errors (encryption, size cap, invalid header)
                if (err instanceof Error && /encrypted|250 MB|valid %PDF/i.test(err.message)) {
                    throw err;
                }
            }
        }
        return parsePdfForCompare(bytes, fileName);
    }, []);

    const handleFileUpload = useCallback(
        async (file: File, side: 'original' | 'revised') => {
            setErrorMessage(null);
            setActivePreset(null);
            setIsProcessing(true);
            try {
                const buffer = await file.arrayBuffer();
                const parsed = await parseBestAvailable(new Uint8Array(buffer), file.name);
                if (side === 'original') setOriginalDoc(parsed);
                else setRevisedDoc(parsed);
                setSelectedPairIndex(0);
                setActiveChangeIdx(0);
            } catch (err) {
                setErrorMessage(err instanceof Error ? err.message : 'Failed to parse PDF file.');
            } finally {
                setIsProcessing(false);
            }
        },
        [parseBestAvailable]
    );

    const handleLoadSample = useCallback(
        async (presetId: SamplePresetId) => {
            const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
            if (!preset) return;
            setErrorMessage(null);
            setIsProcessing(true);
            try {
                const origBytes = buildValidSamplePdfBytes(preset.originalPages, preset.originalMeta);
                const revBytes = buildValidSamplePdfBytes(preset.revisedPages, preset.revisedMeta);
                const [parsedOrig, parsedRev] = await Promise.all([
                    parseBestAvailable(origBytes, preset.originalFileName),
                    parseBestAvailable(revBytes, preset.revisedFileName),
                ]);
                setOriginalDoc(parsedOrig);
                setRevisedDoc(parsedRev);
                setActivePreset(presetId);
                setSelectedPairIndex(0);
                setActiveChangeIdx(0);
            } catch (err) {
                setErrorMessage(err instanceof Error ? err.message : 'Failed to load sample PDF pair.');
            } finally {
                setIsProcessing(false);
            }
        },
        [parseBestAvailable]
    );

    const handleSwapVersions = () => {
        setOriginalDoc(revisedDoc);
        setRevisedDoc(originalDoc);
        setSelectedPairIndex(0);
        setActiveChangeIdx(0);
    };

    const handleReset = () => {
        setOriginalDoc(null);
        setRevisedDoc(null);
        setErrorMessage(null);
        setActivePreset(null);
        setIgnoreRules(DEFAULT_IGNORE_RULES);
        setSelectedPairIndex(0);
        setActiveChangeIdx(0);
        setSearchQuery('');
        setLedgerFilter('ALL');
        setVisualStats(null);
        if (origInputRef.current) origInputRef.current.value = '';
        if (revInputRef.current) revInputRef.current.value = '';
    };

    const handleCopySummary = async () => {
        if (!comparison) return;
        const summaryText = [
            `KivaroTools Private PDF Redline Summary (v${comparison.engineVersion})`,
            `Original: ${comparison.original.fileName} (${comparison.original.pageCount}p, SHA-256: ${comparison.original.sha256.slice(0, 12)})`,
            `Revised: ${comparison.revised.fileName} (${comparison.revised.pageCount}p, SHA-256: ${comparison.revised.sha256.slice(0, 12)})`,
            `Similarity: ${comparison.telemetry.overallSimilarityPercent}% | Total Changes: ${comparison.telemetry.totalChanges} | Critical Risks: ${comparison.telemetry.criticalRiskCount} | Moved Clauses: ${comparison.telemetry.movedClausesCount}`,
            '',
            ...comparison.allChanges.slice(0, 20).map(
                (c) => `[${c.id}] (${c.severity} · ${c.type.toUpperCase()}) ${c.originalText ? `− "${c.originalText}"` : ''} ${c.revisedText ? `+ "${c.revisedText}"` : ''}`
            ),
        ].join('\n');
        try {
            await navigator.clipboard.writeText(summaryText);
            setCopiedSummary(true);
            setTimeout(() => setCopiedSummary(false), 2000);
        } catch {
            // Clipboard ignored
        }
    };

    const severityBadgeClass = (sev: DiffSeverity) => {
        if (sev === 'CRITICAL')
            return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
        if (sev === 'MODERATE')
            return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
        return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    };

    const typeBadgeClass = (type: Exclude<DiffOpType, 'equal'>) => {
        if (type === 'insert') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
        if (type === 'delete') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
        if (type === 'moved') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300';
        return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
    };

    return (
        <div className="w-full min-w-0 max-w-full space-y-6">
            {/* Studio Top Bar */}
            <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                            <FileDiff className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    100% Client-Side · Zero Server Uploads
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                    <ScanEye className="h-3.5 w-3.5" />
                                    v2.1 True PDF.js Pixel &amp; CMap Engine
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    Up to 250 MB · 500 Pages
                                </span>
                            </div>
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                Compare two PDF versions locally with true PDF.js page rasterization (images, logos, signatures &amp;
                                fonts), Myers legal redline, moved-clause detection, smart page alignment, and high-risk alerts.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowIgnorePanel((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Ignore Rules
                        </button>
                        {(originalDoc || revisedDoc) && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleSwapVersions}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <ArrowLeftRight className="h-3.5 w-3.5" />
                                    Swap v1 / v2
                                </button>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* One-Click Built-In Sample PDF Pairs */}
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                            Try 1-Click Real PDF Samples:
                        </span>
                        {SAMPLE_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleLoadSample(preset.id)}
                                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${activePreset === preset.id
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200'
                                    }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Collapsible Noise & Ignore Rules Panel */}
                {showIgnorePanel && (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                            {(
                                [
                                    ['ignoreWhitespace', 'Normalize Whitespace'],
                                    ['ignoreCase', 'Ignore Letter Case'],
                                    ['ignorePunctuation', 'Ignore Punctuation'],
                                    ['ignorePageNumbers', 'Ignore Page Numbers'],
                                    ['ignoreHeadersFooters', 'Strip Header / Footer Lines'],
                                ] as const
                            ).map(([key, label]) => (
                                <label key={key} className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={ignoreRules[key]}
                                        onChange={(e) => setIgnoreRules((prev) => ({ ...prev, [key]: e.target.checked }))}
                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    {label}
                                </label>
                            ))}
                        </div>
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2">
                            <label htmlFor="custom-ignore-regex" className="text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">
                                Custom Ignore Regex:
                            </label>
                            <input
                                id="custom-ignore-regex"
                                type="text"
                                value={ignoreRules.customIgnoreRegex}
                                onChange={(e) => setIgnoreRules((prev) => ({ ...prev, customIgnoreRegex: e.target.value }))}
                                placeholder="e.g. DRAFT-\\d+|Confidential\\s+v\\d+"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            />
                        </div>
                    </div>
                )}

                {/* Dual PDF Dropzones */}
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            const f = e.dataTransfer.files?.[0];
                            if (f) handleFileUpload(f, 'original');
                        }}
                        className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 sm:p-5 transition hover:border-rose-400 dark:border-slate-700 dark:bg-slate-800/30"
                    >
                        <input
                            ref={origInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'original');
                            }}
                        />
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <span className="inline-flex rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                    ORIGINAL (v1 — Baseline)
                                </span>
                                {originalDoc ? (
                                    <div className="mt-2 space-y-0.5">
                                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                            {originalDoc.metadata.fileName}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {originalDoc.metadata.pageCount} page(s) · {(originalDoc.metadata.fileSizeBytes / 1024).toFixed(1)} KB ·
                                            SHA-256: <span className="font-mono">{originalDoc.metadata.sha256.slice(0, 10)}…</span>
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        Drop baseline contract, financial report, or proposal PDF here.
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => origInputRef.current?.click()}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 dark:bg-slate-700 dark:hover:bg-blue-600"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                {originalDoc ? 'Replace' : 'Select PDF'}
                            </button>
                        </div>
                    </div>

                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            const f = e.dataTransfer.files?.[0];
                            if (f) handleFileUpload(f, 'revised');
                        }}
                        className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 sm:p-5 transition hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800/30"
                    >
                        <input
                            ref={revInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'revised');
                            }}
                        />
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <span className="inline-flex rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    REVISED (v2 — Comparison)
                                </span>
                                {revisedDoc ? (
                                    <div className="mt-2 space-y-0.5">
                                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                            {revisedDoc.metadata.fileName}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {revisedDoc.metadata.pageCount} page(s) · {(revisedDoc.metadata.fileSizeBytes / 1024).toFixed(1)} KB ·
                                            SHA-256: <span className="font-mono">{revisedDoc.metadata.sha256.slice(0, 10)}…</span>
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        Drop revised counterparty draft or updated PDF version here.
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => revInputRef.current?.click()}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                {revisedDoc ? 'Replace' : 'Select PDF'}
                            </button>
                        </div>
                    </div>
                </div>

                {errorMessage && (
                    <div
                        role="alert"
                        className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                    </div>
                )}
            </div>

            <div className="sr-only" aria-live="polite">
                {isProcessing
                    ? 'Parsing and comparing PDF files locally in browser...'
                    : comparison
                        ? `Comparison complete: ${comparison.telemetry.totalChanges} changes found, ${comparison.telemetry.criticalRiskCount} critical risks.`
                        : 'Ready to compare two PDF documents.'}
            </div>

            {comparison && (
                <>
                    {/* 6-Card Enterprise Telemetry Strip */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Similarity</div>
                            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                                {comparison.telemetry.overallSimilarityPercent}%
                            </div>
                            <div className="text-[11px] text-slate-500">{comparison.telemetry.processingTimeMs} ms local</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Changes</div>
                            <div className="mt-1 text-xl font-extrabold text-blue-600 dark:text-blue-400">
                                {comparison.telemetry.totalChanges}
                            </div>
                            <div className="text-[11px] text-slate-500">
                                +{comparison.telemetry.additionsCount} / −{comparison.telemetry.deletionsCount} / ~{comparison.telemetry.replacementsCount}
                            </div>
                        </div>
                        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                Critical Risks
                            </div>
                            <div className="mt-1 text-xl font-extrabold text-rose-700 dark:text-rose-300">
                                {comparison.telemetry.criticalRiskCount}
                            </div>
                            <div className="text-[11px] text-rose-600/80 dark:text-rose-400/80">Amounts / Negations / Clauses</div>
                        </div>
                        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Moved Clauses
                            </div>
                            <div className="mt-1 text-xl font-extrabold text-indigo-700 dark:text-indigo-300">
                                {comparison.telemetry.movedClausesCount}
                            </div>
                            <div className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80">Relocated (not deleted)</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Aligned Pages</div>
                            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                                {comparison.telemetry.originalPages} → {comparison.telemetry.revisedPages}
                            </div>
                            <div className="text-[11px] text-slate-500">{comparison.telemetry.alignedPagePairs} smart pair(s)</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Visual Pixel Diff</div>
                            <div className="mt-1 text-xl font-extrabold text-cyan-600 dark:text-cyan-400">
                                {visualStats ? `${visualStats.diffPercent}%` : 'Ready'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                                {visualStats
                                    ? `${visualStats.regionCount} zones · ${visualStats.truePixelMode ? 'PDF.js' : 'Fallback'}`
                                    : 'Open Overlay tab'}
                            </div>
                        </div>
                    </div>

                    {comparison.warnings.length > 0 && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 space-y-1">
                            {comparison.warnings.map((w, i) => (
                                <div key={i} className="flex items-start gap-2">
                                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                                    <span>{w}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* View Mode Navigation + Export Toolbar */}
                    <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Comparison View Modes">
                                {(
                                    [
                                        ['blackline', 'Unified Redline', FileDiff],
                                        ['split', 'Side-by-Side', Columns2],
                                        ['overlay', 'Visual Overlay', Layers],
                                        ['curtain', 'Curtain Slider', Eye],
                                        ['ledger', 'Change Ledger & Meta', ListChecks],
                                    ] as const
                                ).map(([mode, label, Icon]) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        role="tab"
                                        aria-selected={viewMode === mode}
                                        onClick={() => setViewMode(mode)}
                                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${viewMode === mode
                                                ? 'bg-blue-600 text-white shadow-xs'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                            }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopySummary}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    {copiedSummary ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                    {copiedSummary ? 'Copied' : 'Copy Summary'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerDownload(
                                            new Blob([exportRedlineHtmlReport(comparison)], { type: 'text/html;charset=utf-8' }),
                                            'kivarotools-pdf-redline-report.html'
                                        )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Redline HTML
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerDownload(
                                            new Blob([exportChangeLogCsv(comparison)], { type: 'text/csv;charset=utf-8' }),
                                            'kivarotools-pdf-changes.csv'
                                        )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5" />
                                    CSV
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const bytes = exportChangeLogXlsx(comparison);
                                        const ab = new ArrayBuffer(bytes.byteLength);
                                        new Uint8Array(ab).set(bytes);
                                        triggerDownload(
                                            new Blob([ab], {
                                                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                            }),
                                            'kivarotools-pdf-changes.xlsx'
                                        );
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5" />
                                    Excel (.xlsx)
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerDownload(
                                            new Blob([exportComparisonAuditJson(comparison)], { type: 'application/json;charset=utf-8' }),
                                            'kivarotools-comparison-audit-cert.json'
                                        )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300"
                                >
                                    <FileCode2 className="h-3.5 w-3.5" />
                                    SHA-256 Cert
                                </button>
                            </div>
                        </div>

                        {(viewMode === 'split' || viewMode === 'overlay' || viewMode === 'curtain') && activeAlignedPair && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={safePairIdx === 0}
                                        onClick={() => setSelectedPairIndex((p) => Math.max(0, p - 1))}
                                        className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                                        aria-label="Previous aligned page pair"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                                        Aligned Pair {safePairIdx + 1} / {comparison.alignedPages.length} — Original p.
                                        {activeAlignedPair.originalPage?.pageNumber ?? '—'} ↔ Revised p.
                                        {activeAlignedPair.revisedPage?.pageNumber ?? '—'}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={safePairIdx >= comparison.alignedPages.length - 1}
                                        onClick={() => setSelectedPairIndex((p) => Math.min(comparison.alignedPages.length - 1, p + 1))}
                                        className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                                        aria-label="Next aligned page pair"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                    {activeAlignedPair.alignmentStatus === 'matched'
                                        ? `Matched (${activeAlignedPair.pageSimilarity}% text similarity)`
                                        : activeAlignedPair.alignmentStatus === 'inserted_page'
                                            ? 'Inserted New Page in Revised'
                                            : 'Deleted Page from Original'}
                                </span>
                            </div>
                        )}

                        {/* VIEW 1: UNIFIED LEGAL BLACKLINE */}
                        {viewMode === 'blackline' && (
                            <div className="space-y-3">
                                {comparison.allChanges.length === 0 ? (
                                    <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                                        Documents are textually identical under the active ignore rules.
                                    </div>
                                ) : (
                                    comparison.allChanges.map((change) => (
                                        <div
                                            key={change.id}
                                            className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2"
                                        >
                                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{change.id}</span>
                                                <span className={`rounded-md px-2 py-0.5 font-bold uppercase ${typeBadgeClass(change.type)}`}>
                                                    {change.type}
                                                </span>
                                                <span className={`rounded-md border px-2 py-0.5 font-bold ${severityBadgeClass(change.severity)}`}>
                                                    {change.severity}
                                                </span>
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    p.{change.originalPage ?? '—'} → p.{change.revisedPage ?? '—'}
                                                </span>
                                                {change.riskTags.map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="rounded-md bg-amber-100/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                            <p className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200 break-words">
                                                {change.inlineTokens.map((tok, tIdx) => {
                                                    if (tok.type === 'delete') {
                                                        return (
                                                            <del
                                                                key={tIdx}
                                                                className="rounded bg-rose-100 px-1 text-rose-800 line-through dark:bg-rose-950/70 dark:text-rose-300"
                                                            >
                                                                {tok.text}
                                                            </del>
                                                        );
                                                    }
                                                    if (tok.type === 'insert') {
                                                        return (
                                                            <ins
                                                                key={tIdx}
                                                                className="rounded bg-emerald-100 px-1 font-semibold text-emerald-900 no-underline dark:bg-emerald-950/70 dark:text-emerald-300"
                                                            >
                                                                {tok.text}
                                                            </ins>
                                                        );
                                                    }
                                                    return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                                                })}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {/* VIEW 2: SIDE-BY-SIDE SPLIT */}
                        {viewMode === 'split' && activeAlignedPair && (
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/20 p-4 dark:border-rose-900/40 dark:bg-rose-950/10 min-w-0">
                                    <div className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                        Original (v1) — Page {activeAlignedPair.originalPage?.pageNumber ?? 'N/A'}
                                    </div>
                                    <div className="space-y-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 break-words">
                                        {activeAlignedPair.originalPage?.lines.length ? (
                                            activeAlignedPair.originalPage.lines.map((line, i) => (
                                                <div key={i} className="rounded bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/70">
                                                    {line}
                                                </div>
                                            ))
                                        ) : (
                                            <p className="italic text-slate-400">No corresponding page in Original v1.</p>
                                        )}
                                    </div>
                                </div>
                                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/20 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/10 min-w-0">
                                    <div className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                        Revised (v2) — Page {activeAlignedPair.revisedPage?.pageNumber ?? 'N/A'}
                                    </div>
                                    <div className="space-y-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 break-words">
                                        {activeAlignedPair.revisedPage?.lines.length ? (
                                            activeAlignedPair.revisedPage.lines.map((line, i) => (
                                                <div key={i} className="rounded bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/70">
                                                    {line}
                                                </div>
                                            ))
                                        ) : (
                                            <p className="italic text-slate-400">No corresponding page in Revised v2.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 3: VISUAL PIXEL OVERLAY (RED/CYAN AEC & HEATMAP) */}
                        {viewMode === 'overlay' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setOverlaySubmode('red-cyan')}
                                            className={`rounded-lg px-3 py-1.5 font-semibold ${overlaySubmode === 'red-cyan'
                                                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                                                    : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                                                }`}
                                        >
                                            Red / Cyan AEC Overlay
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setOverlaySubmode('heatmap')}
                                            className={`rounded-lg px-3 py-1.5 font-semibold ${overlaySubmode === 'heatmap'
                                                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                                                    : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                                                }`}
                                        >
                                            Difference Heatmap
                                        </button>
                                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={showDiffBoxes}
                                                onChange={(e) => setShowDiffBoxes(e.target.checked)}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600"
                                            />
                                            Highlight Diff Zones
                                        </label>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="flex items-center gap-1">
                                            {[1, 1.25, 1.75].map((sc) => (
                                                <button
                                                    key={sc}
                                                    type="button"
                                                    onClick={() => setRenderScale(sc)}
                                                    className={`rounded px-2 py-1 text-[11px] font-semibold ${renderScale === sc
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                                                        }`}
                                                >
                                                    {sc}×
                                                </button>
                                            ))}
                                        </div>
                                        <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                                            <span>Tolerance: {pixelTolerance}</span>
                                            <input
                                                type="range"
                                                min={5}
                                                max={80}
                                                value={pixelTolerance}
                                                onChange={(e) => setPixelTolerance(Number(e.target.value))}
                                                className="w-24 accent-blue-600"
                                            />
                                        </label>
                                    </div>
                                </div>
                                <div className="flex justify-center overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
                                    <canvas ref={overlayCanvasRef} className="max-w-full h-auto rounded-lg shadow-md" />
                                </div>
                            </div>
                        )}

                        {/* VIEW 4: INTERACTIVE CURTAIN SLIDER */}
                        {viewMode === 'curtain' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                        Drag slider to wipe between Original (Left) and Revised (Right): {curtainPercent}%
                                    </span>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={curtainPercent}
                                        onChange={(e) => setCurtainPercent(Number(e.target.value))}
                                        aria-label="Curtain comparison slider"
                                        className="w-full sm:w-64 accent-blue-600"
                                    />
                                </div>
                                <div className="flex justify-center overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
                                    <div className="relative inline-block max-w-full overflow-hidden rounded-lg shadow-md">
                                        <canvas ref={curtainRevCanvasRef} className="block max-w-full h-auto" />
                                        <div
                                            className="absolute inset-0 overflow-hidden border-r-2 border-blue-600"
                                            style={{ width: `${curtainPercent}%` }}
                                        >
                                            <canvas ref={curtainOrigCanvasRef} className="block h-full w-auto max-w-none" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 5: FILTERABLE CHANGE LEDGER + METADATA DIFF */}
                        {viewMode === 'ledger' && (
                            <div className="space-y-6">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap gap-1.5">
                                        {(['ALL', 'CRITICAL', 'REPLACE', 'INSERT', 'DELETE', 'MOVED'] as const).map((f) => (
                                            <button
                                                key={f}
                                                type="button"
                                                onClick={() => {
                                                    setLedgerFilter(f);
                                                    setActiveChangeIdx(0);
                                                }}
                                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${ledgerFilter === f
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                                    }`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="relative w-full sm:w-64">
                                        <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Filter changes (J/K or F8 to jump)..."
                                            className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                        />
                                    </div>
                                </div>

                                <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="min-w-[680px] w-full text-left text-xs border-collapse">
                                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                                            <tr>
                                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">ID</th>
                                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Type / Severity</th>
                                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Pages</th>
                                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Original (v1)</th>
                                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Revised (v2)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {filteredChanges.map((c, idx) => (
                                                <tr
                                                    key={c.id}
                                                    onClick={() => setActiveChangeIdx(idx)}
                                                    className={`cursor-pointer ${idx === Math.min(activeChangeIdx, Math.max(0, filteredChanges.length - 1)) ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                                                        }`}
                                                >
                                                    <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">{c.id}</td>
                                                    <td className="p-3 space-y-1">
                                                        <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${typeBadgeClass(c.type)}`}>
                                                            {c.type}
                                                        </span>{' '}
                                                        <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${severityBadgeClass(c.severity)}`}>
                                                            {c.severity}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 whitespace-nowrap text-slate-500">
                                                        {c.originalPage ?? '—'} → {c.revisedPage ?? '—'}
                                                    </td>
                                                    <td className="p-3 text-rose-700 dark:text-rose-300 break-words">{c.originalText || '—'}</td>
                                                    <td className="p-3 text-emerald-700 dark:text-emerald-300 break-words">{c.revisedText || '—'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div>
                                    <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                                        PDF Metadata, Engine &amp; Revision Trailer Diff
                                    </h3>
                                    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                        <table className="min-w-[540px] w-full text-left text-xs border-collapse">
                                            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                                                <tr>
                                                    <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Property</th>
                                                    <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Original (v1)</th>
                                                    <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Revised (v2)</th>
                                                    <th className="p-2.5 border-b border-slate-200 dark:border-slate-700">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                                {comparison.metadataDiff.map((row) => (
                                                    <tr key={row.field}>
                                                        <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-200">{row.field}</td>
                                                        <td className="p-2.5 font-mono text-slate-600 dark:text-slate-400">{row.originalValue}</td>
                                                        <td className="p-2.5 font-mono text-slate-600 dark:text-slate-400">{row.revisedValue}</td>
                                                        <td className="p-2.5">
                                                            {row.changed ? (
                                                                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                                    CHANGED
                                                                </span>
                                                            ) : (
                                                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                                    MATCH
                                                                </span>
                                                            )}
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
                </>
            )}
        </div>
    );
}