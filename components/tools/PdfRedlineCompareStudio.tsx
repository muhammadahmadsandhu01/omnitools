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
    ChevronUp,
    ChevronDown,
    Search,
    CheckCircle2,
    Info,
    ScanEye,
    ImageDown,
    Loader2,
    Link2,
} from 'lucide-react';
import {
    parsePdfWithPdfJs,
    parsePdfForCompare,
    compareParsedPdfs,
    buildSplitViewRows,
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
    type SplitViewRow,
} from '@/lib/pdfRedlineCompareEngine';
import { loadBrowserPdfJs } from '@/lib/pdfClientEngine';

type StudioViewMode = 'blackline' | 'split' | 'overlay' | 'curtain' | 'ledger';
type VisualOverlaySubmode = 'red-cyan' | 'heatmap';
type LedgerFilter = 'ALL' | 'CRITICAL' | 'INSERT' | 'DELETE' | 'REPLACE' | 'MOVED';

const VIEW_MODES: ReadonlyArray<readonly [StudioViewMode, string, typeof FileDiff]> = [
    ['blackline', 'Unified Redline', FileDiff],
    ['split', 'Side-by-Side', Columns2],
    ['overlay', 'Visual Overlay', Layers],
    ['curtain', 'Curtain Slider', Eye],
    ['ledger', 'Change Ledger & Meta', ListChecks],
] as const;

function scrollElementIntoViewSafe(el: HTMLElement | null) {
    if (!el || typeof window === 'undefined') return;
    const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'center',
    });
}

function copyTextWithFallback(text: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        return navigator.clipboard
            .writeText(text)
            .then(() => true)
            .catch(() => legacyExecCommandCopy(text));
    }
    return Promise.resolve(legacyExecCommandCopy(text));
}

function legacyExecCommandCopy(text: string): boolean {
    if (typeof document === 'undefined') return false;
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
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
            const pdfDoc = await pdfjs.getDocument({ data: copy, useSystemFonts: true, isEvalSupported: false }).promise;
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
        ctx.fillStyle = '#64748b';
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
    const [rawCustomRegex, setRawCustomRegex] = useState<string>(DEFAULT_IGNORE_RULES.customIgnoreRegex);
    const [showIgnorePanel, setShowIgnorePanel] = useState<boolean>(false);
    const [viewMode, setViewMode] = useState<StudioViewMode>('blackline');
    const [overlaySubmode, setOverlaySubmode] = useState<VisualOverlaySubmode>('red-cyan');
    const [pixelTolerance, setPixelTolerance] = useState<number>(24);
    const [renderScale, setRenderScale] = useState<number>(1.25);
    const [showDiffBoxes, setShowDiffBoxes] = useState<boolean>(true);
    const [curtainPercent, setCurtainPercent] = useState<number>(50);
    const [selectedPairIndex, setSelectedPairIndex] = useState<number>(0);
    const [syncSplitScroll, setSyncSplitScroll] = useState<boolean>(true);

    const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('ALL');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [activeChangeIdx, setActiveChangeIdx] = useState<number>(0);
    const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
    const [isRasterizing, setIsRasterizing] = useState<boolean>(false);
    const [visualFallbackNotice, setVisualFallbackNotice] = useState<string | null>(null);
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
    const splitOrigPaneRef = useRef<HTMLDivElement>(null);
    const splitRevPaneRef = useRef<HTMLDivElement>(null);
    const isSyncingScrollRef = useRef<boolean>(false);
    const tabRefs = useRef<Record<StudioViewMode, HTMLButtonElement | null>>({
        blackline: null,
        split: null,
        overlay: null,
        curtain: null,
        ledger: null,
    });
    const changeElMapRef = useRef<Map<string, HTMLElement>>(new Map());
    const pendingScrollChangeIdRef = useRef<string | null>(null);
    const pendingRevokeTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
    const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Safari-safe deferred Blob URL download with unmount cleanup
    const triggerSafeDownload = useCallback((blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        const timer = setTimeout(() => {
            URL.revokeObjectURL(url);
            pendingRevokeTimersRef.current.delete(timer);
        }, 1500);
        pendingRevokeTimersRef.current.add(timer);
    }, []);

    // Cleanup timers on unmount
    useEffect(() => {
        const revokeTimers = pendingRevokeTimersRef.current;
        return () => {
            revokeTimers.forEach((t) => clearTimeout(t));
            revokeTimers.clear();
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        };
    }, []);

    // Debounce custom ignore regex (250ms) so typing never blocks the UI thread
    useEffect(() => {
        const timer = setTimeout(() => {
            setIgnoreRules((prev) =>
                prev.customIgnoreRegex === rawCustomRegex ? prev : { ...prev, customIgnoreRegex: rawCustomRegex }
            );
        }, 250);
        return () => clearTimeout(timer);
    }, [rawCustomRegex]);

    const comparison = useMemo(() => {
        if (!originalDoc || !revisedDoc) return null;
        return compareParsedPdfs(originalDoc, revisedDoc, ignoreRules);
    }, [originalDoc, revisedDoc, ignoreRules]);

    const safePairIdx = comparison
        ? Math.min(selectedPairIndex, Math.max(0, comparison.alignedPages.length - 1))
        : 0;
    const activeAlignedPair = comparison ? comparison.alignedPages[safePairIdx] ?? null : null;

    const splitViewRows: SplitViewRow[] = useMemo(() => {
        if (!activeAlignedPair) return [];
        return buildSplitViewRows(activeAlignedPair, ignoreRules);
    }, [activeAlignedPair, ignoreRules]);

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

    // Active navigable change list depends on current view (filtered in ledger, full list elsewhere)
    const navigableChanges = useMemo(() => {
        if (!comparison) return [];
        return viewMode === 'ledger' ? filteredChanges : comparison.allChanges;
    }, [comparison, filteredChanges, viewMode]);

    const clampedChangeIdx = navigableChanges.length > 0
        ? Math.min(activeChangeIdx, navigableChanges.length - 1)
        : 0;
    const activeChangeId = navigableChanges[clampedChangeIdx]?.id ?? null;

    const jumpToChangeIndex = useCallback(
        (nextIdx: number) => {
            if (!comparison || navigableChanges.length === 0) return;
            const wrapped = ((nextIdx % navigableChanges.length) + navigableChanges.length) % navigableChanges.length;
            setActiveChangeIdx(wrapped);
            const targetChange = navigableChanges[wrapped];
            if (!targetChange) return;

            // In Split view, defer scrolling until React commits the switched aligned page pair
            if (viewMode === 'split') {
                const pairIdx = comparison.alignedPages.findIndex((pair) =>
                    pair.changes.some((c) => c.id === targetChange.id)
                );
                if (pairIdx !== -1 && pairIdx !== safePairIdx) {
                    pendingScrollChangeIdRef.current = targetChange.id;
                    setSelectedPairIndex(pairIdx);
                    return;
                }
            }

            requestAnimationFrame(() => {
                const el = changeElMapRef.current.get(targetChange.id) ?? null;
                scrollElementIntoViewSafe(el);
            });
        },
        [comparison, navigableChanges, viewMode, safePairIdx]
    );

    // Execute deferred cross-page Split View scroll after the new page rows commit
    useEffect(() => {
        const pendingId = pendingScrollChangeIdRef.current;
        if (!pendingId) return;
        pendingScrollChangeIdRef.current = null;
        requestAnimationFrame(() => {
            const el = changeElMapRef.current.get(pendingId) ?? null;
            scrollElementIntoViewSafe(el);
        });
    }, [safePairIdx, viewMode, splitViewRows]);

    // True PDF.js rasterization + RGBA Pixel Diff + Diff Bounding Boxes
    useEffect(() => {
        if (!activeAlignedPair || !originalDoc || !revisedDoc) return;
        if (viewMode !== 'overlay' && viewMode !== 'curtain') return;

        let cancelled = false;
        setIsRasterizing(true);
        setVisualFallbackNotice(null);

        const runVisualRender = async () => {
            try {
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

                const usedPdfJs = origRes.usedPdfJs || revRes.usedPdfJs;
                if (!usedPdfJs) {
                    setVisualFallbackNotice(
                        'PDF.js rasterizer unavailable for this page — displaying deterministic text-canvas preview.'
                    );
                }

                // Normalize dimensions to the larger canvas if page sizes differ slightly
                const targetW = Math.max(origRes.width, revRes.width);
                const targetH = Math.max(origRes.height, revRes.height);

                const normalizeBuffer = (srcCanvas: HTMLCanvasElement, w: number, h: number): Uint8ClampedArray => {
                    if (srcCanvas.width === w && srcCanvas.height === h) {
                        return (
                            srcCanvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, w, h).data ??
                            new Uint8ClampedArray(w * h * 4)
                        );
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
                    truePixelMode: usedPdfJs,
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
            } finally {
                if (!cancelled) setIsRasterizing(false);
            }
        };

        runVisualRender();
        return () => {
            cancelled = true;
        };
    }, [activeAlignedPair, originalDoc, revisedDoc, viewMode, overlaySubmode, pixelTolerance, renderScale, showDiffBoxes]);

    // Global keyboard shortcuts (J / K / F8 / Shift+F8) with isContentEditable guard & scroll-into-view
    useEffect(() => {
        if (!comparison || navigableChanges.length === 0) return;
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const tag = target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === 'F8' && !e.shiftKey) {
                e.preventDefault();
                jumpToChangeIndex(clampedChangeIdx + 1);
            } else if (e.key === 'F8' && e.shiftKey) {
                e.preventDefault();
                jumpToChangeIndex(clampedChangeIdx - 1);
            } else if (e.key === 'j' || e.key === 'J') {
                e.preventDefault();
                jumpToChangeIndex(clampedChangeIdx + 1);
            } else if (e.key === 'k' || e.key === 'K') {
                e.preventDefault();
                jumpToChangeIndex(clampedChangeIdx - 1);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [comparison, navigableChanges.length, clampedChangeIdx, jumpToChangeIndex]);

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % VIEW_MODES.length;
        else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + VIEW_MODES.length) % VIEW_MODES.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = VIEW_MODES.length - 1;

        if (nextIdx !== -1) {
            e.preventDefault();
            const nextMode = VIEW_MODES[nextIdx][0];
            setViewMode(nextMode);
            tabRefs.current[nextMode]?.focus();
        }
    };

    const handleSplitScroll = (source: 'orig' | 'rev') => {
        if (!syncSplitScroll || isSyncingScrollRef.current) return;
        const from = source === 'orig' ? splitOrigPaneRef.current : splitRevPaneRef.current;
        const to = source === 'orig' ? splitRevPaneRef.current : splitOrigPaneRef.current;
        if (!from || !to) return;
        isSyncingScrollRef.current = true;
        to.scrollTop = from.scrollTop;
        requestAnimationFrame(() => {
            isSyncingScrollRef.current = false;
        });
    };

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
        setRawCustomRegex(DEFAULT_IGNORE_RULES.customIgnoreRegex);
        setSelectedPairIndex(0);
        setActiveChangeIdx(0);
        setSearchQuery('');
        setLedgerFilter('ALL');
        setVisualStats(null);
        setVisualFallbackNotice(null);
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
                (c) =>
                    `[${c.id}] (${c.severity} · ${c.type.toUpperCase()}) ${c.originalText ? `− "${c.originalText}"` : ''} ${c.revisedText ? `+ "${c.revisedText}"` : ''}`
            ),
        ].join('\n');

        const ok = await copyTextWithFallback(summaryText);
        if (ok) {
            setCopiedSummary(true);
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => {
                setCopiedSummary(false);
                copyTimeoutRef.current = null;
            }, 2000);
        }
    };

    const handleDownloadOverlayPng = () => {
        const canvas = overlayCanvasRef.current;
        if (!canvas || !activeAlignedPair) return;
        const pageTag = activeAlignedPair.revisedPage?.pageNumber ?? activeAlignedPair.originalPage?.pageNumber ?? safePairIdx + 1;
        canvas.toBlob((blob) => {
            if (!blob) return;
            triggerSafeDownload(blob, `kivarotools-pdf-visual-diff-p${pageTag}.png`);
        }, 'image/png');
    };

    const severityBadgeClass = (sev: DiffSeverity) => {
        if (sev === 'CRITICAL')
            return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
        if (sev === 'MODERATE')
            return 'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    };

    const typeBadgeClass = (type: Exclude<DiffOpType, 'equal'>) => {
        if (type === 'insert') return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
        if (type === 'delete') return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
        if (type === 'moved') return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300';
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
    };

    const registerChangeRef = (id: string | null) => (el: HTMLElement | null) => {
        if (!id) return;
        if (el) changeElMapRef.current.set(id, el);
        else changeElMapRef.current.delete(id);
    };

    const focusRingClass =
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900';

    return (
        <div className="w-full min-w-0 max-w-full space-y-6">
            {/* Studio Top Bar */}
            <section
                aria-labelledby="pdf-compare-controls-heading"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <h2 id="pdf-compare-controls-heading" className="sr-only">
                    PDF Upload and Comparison Controls
                </h2>

                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                            <FileDiff className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    100% Client-Side · Zero Server Uploads
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                                    <ScanEye className="h-3.5 w-3.5" aria-hidden="true" />
                                    v2.1 True PDF.js Pixel &amp; CMap Engine
                                </span>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    Up to 250 MB · 500 Pages
                                </span>
                            </div>
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                                Compare two PDF versions locally with true PDF.js page rasterization (images, logos, signatures &amp;
                                fonts), Myers legal redline, moved-clause detection, smart page alignment, and high-risk alerts.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowIgnorePanel((v) => !v)}
                            aria-expanded={showIgnorePanel}
                            aria-controls="pdf-ignore-rules-panel"
                            className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${focusRingClass}`}
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                            Ignore Rules
                        </button>
                        {(originalDoc || revisedDoc) && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleSwapVersions}
                                    aria-label="Swap Original v1 and Revised v2 files"
                                    className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${focusRingClass}`}
                                >
                                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                                    Swap v1 / v2
                                </button>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 ${focusRingClass}`}
                                >
                                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                    Reset
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* One-Click Built-In Sample PDF Pairs */}
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            Try 1-Click Real PDF Samples:
                        </span>
                        {SAMPLE_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleLoadSample(preset.id)}
                                title={preset.subtitle}
                                className={`min-h-[44px] sm:min-h-[34px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${focusRingClass} ${activePreset === preset.id
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200'
                                    }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Collapsible Noise & Ignore Rules Panel */}
                {showIgnorePanel && (
                    <div
                        id="pdf-ignore-rules-panel"
                        className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                            {(
                                [
                                    ['ignoreWhitespace', 'Normalize Whitespace'],
                                    ['ignoreCase', 'Ignore Letter Case'],
                                    ['ignorePunctuation', 'Ignore Punctuation'],
                                    ['ignorePageNumbers', 'Ignore Page Numbers'],
                                    ['ignoreHeadersFooters', 'Strip Header / Footer Lines'],
                                ] as const
                            ).map(([key, label]) => (
                                <label
                                    key={key}
                                    className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-2 font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                                >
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
                            <label
                                htmlFor="custom-ignore-regex"
                                className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0"
                            >
                                Custom Ignore Regex:
                            </label>
                            <input
                                id="custom-ignore-regex"
                                type="text"
                                value={rawCustomRegex}
                                onChange={(e) => setRawCustomRegex(e.target.value)}
                                placeholder="e.g. DRAFT-\\d+|Confidential\\s+v\\d+"
                                className={`min-h-[44px] sm:min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-xs font-mono text-slate-900 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${focusRingClass}`}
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
                            aria-label="Upload Original v1 Baseline PDF"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'original');
                                e.target.value = '';
                            }}
                        />
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <span className="inline-flex rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                                    ORIGINAL (v1 — Baseline)
                                </span>
                                {originalDoc ? (
                                    <div className="mt-2 space-y-0.5">
                                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                            {originalDoc.metadata.fileName}
                                        </p>
                                        <p className="text-xs text-slate-600 dark:text-slate-300">
                                            {originalDoc.metadata.pageCount} page(s) · {(originalDoc.metadata.fileSizeBytes / 1024).toFixed(1)} KB ·
                                            SHA-256: <span className="font-mono">{originalDoc.metadata.sha256.slice(0, 10)}…</span>
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                                        Drop baseline contract, financial report, or proposal PDF here.
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => origInputRef.current?.click()}
                                className={`inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 dark:bg-slate-700 dark:hover:bg-blue-600 ${focusRingClass}`}
                            >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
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
                            aria-label="Upload Revised v2 Comparison PDF"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'revised');
                                e.target.value = '';
                            }}
                        />
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <span className="inline-flex rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    REVISED (v2 — Comparison)
                                </span>
                                {revisedDoc ? (
                                    <div className="mt-2 space-y-0.5">
                                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                            {revisedDoc.metadata.fileName}
                                        </p>
                                        <p className="text-xs text-slate-600 dark:text-slate-300">
                                            {revisedDoc.metadata.pageCount} page(s) · {(revisedDoc.metadata.fileSizeBytes / 1024).toFixed(1)} KB ·
                                            SHA-256: <span className="font-mono">{revisedDoc.metadata.sha256.slice(0, 10)}…</span>
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                                        Drop revised counterparty draft or updated PDF version here.
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => revInputRef.current?.click()}
                                className={`inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 ${focusRingClass}`}
                            >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                {revisedDoc ? 'Replace' : 'Select PDF'}
                            </button>
                        </div>
                    </div>
                </div>

                {isProcessing && (
                    <div
                        role="status"
                        className="mt-4 flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
                    >
                        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                        Parsing PDF text layers &amp; computing local SHA-256 checksums…
                    </div>
                )}

                {errorMessage && (
                    <div
                        role="alert"
                        className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{errorMessage}</span>
                    </div>
                )}
            </section>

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
                    <section aria-labelledby="pdf-compare-telemetry-heading">
                        <h2 id="pdf-compare-telemetry-heading" className="sr-only">
                            Comparison Summary Metrics
                        </h2>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                    Similarity
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                                    {comparison.telemetry.overallSimilarityPercent}%
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                    {comparison.telemetry.processingTimeMs} ms local
                                </div>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                    Total Changes
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-blue-700 dark:text-blue-400">
                                    {comparison.telemetry.totalChanges}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                    +{comparison.telemetry.additionsCount} / −{comparison.telemetry.deletionsCount} / ~{comparison.telemetry.replacementsCount}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                    Critical Risks
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-rose-800 dark:text-rose-200">
                                    {comparison.telemetry.criticalRiskCount}
                                </div>
                                <div className="text-[11px] text-rose-700 dark:text-rose-300">Amounts / Negations / Clauses</div>
                            </div>
                            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                    Moved Clauses
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-indigo-800 dark:text-indigo-200">
                                    {comparison.telemetry.movedClausesCount}
                                </div>
                                <div className="text-[11px] text-indigo-700 dark:text-indigo-300">Relocated (not deleted)</div>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                    Aligned Pages
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                                    {comparison.telemetry.originalPages} → {comparison.telemetry.revisedPages}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                    {comparison.telemetry.alignedPagePairs} smart pair(s)
                                </div>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                                    Visual Pixel Diff
                                </div>
                                <div className="mt-1 text-xl font-extrabold text-cyan-700 dark:text-cyan-400">
                                    {visualStats ? `${visualStats.diffPercent}%` : 'Ready'}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                    {visualStats
                                        ? `${visualStats.regionCount} zones · ${visualStats.truePixelMode ? 'PDF.js' : 'Fallback'}`
                                        : 'Open Overlay tab'}
                                </div>
                            </div>
                        </div>
                    </section>

                    {comparison.warnings.length > 0 && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 space-y-1">
                            {comparison.warnings.map((w, i) => (
                                <div key={i} className="flex items-start gap-2">
                                    <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>{w}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* View Mode Navigation + Export Toolbar */}
                    <section
                        aria-labelledby="pdf-compare-workspace-heading"
                        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
                    >
                        <h2 id="pdf-compare-workspace-heading" className="sr-only">
                            Comparison Workspace and Exports
                        </h2>

                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Comparison View Modes">
                                {VIEW_MODES.map(([mode, label, Icon], idx) => (
                                    <button
                                        key={mode}
                                        ref={(el) => {
                                            tabRefs.current[mode] = el;
                                        }}
                                        id={`tab-${mode}`}
                                        type="button"
                                        role="tab"
                                        aria-selected={viewMode === mode}
                                        aria-controls={`panel-${mode}`}
                                        tabIndex={viewMode === mode ? 0 : -1}
                                        onClick={() => setViewMode(mode)}
                                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                                        className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${focusRingClass} ${viewMode === mode
                                                ? 'bg-blue-600 text-white shadow-xs'
                                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                                            }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopySummary}
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${focusRingClass}`}
                                >
                                    {copiedSummary ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                    ) : (
                                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                    {copiedSummary ? 'Copied' : 'Copy Summary'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerSafeDownload(
                                            new Blob([exportRedlineHtmlReport(comparison)], { type: 'text/html;charset=utf-8' }),
                                            'kivarotools-pdf-redline-report.html'
                                        )
                                    }
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${focusRingClass}`}
                                >
                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                    Redline HTML
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerSafeDownload(
                                            new Blob([exportChangeLogCsv(comparison)], { type: 'text/csv;charset=utf-8' }),
                                            'kivarotools-pdf-changes.csv'
                                        )
                                    }
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${focusRingClass}`}
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                                    CSV
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const bytes = exportChangeLogXlsx(comparison);
                                        const ab = new ArrayBuffer(bytes.byteLength);
                                        new Uint8Array(ab).set(bytes);
                                        triggerSafeDownload(
                                            new Blob([ab], {
                                                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                            }),
                                            'kivarotools-pdf-changes.xlsx'
                                        );
                                    }}
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 ${focusRingClass}`}
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                                    Excel (.xlsx)
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        triggerSafeDownload(
                                            new Blob([exportComparisonAuditJson(comparison)], { type: 'application/json;charset=utf-8' }),
                                            'kivarotools-comparison-audit-cert.json'
                                        )
                                    }
                                    className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300 ${focusRingClass}`}
                                >
                                    <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    SHA-256 Cert
                                </button>
                            </div>
                        </div>

                        {/* Change-to-Change Navigator Bar (Unified Redline, Side-by-Side, Change Ledger) */}
                        {(viewMode === 'blackline' || viewMode === 'split' || viewMode === 'ledger') &&
                            navigableChanges.length > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => jumpToChangeIndex(clampedChangeIdx - 1)}
                                            aria-label="Previous change"
                                            className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${focusRingClass}`}
                                        >
                                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                            Prev
                                        </button>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                                            Change {clampedChangeIdx + 1} of {navigableChanges.length}
                                            {activeChangeId ? (
                                                <span className="ml-1.5 font-mono text-blue-700 dark:text-blue-400">
                                                    ({activeChangeId})
                                                </span>
                                            ) : null}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => jumpToChangeIndex(clampedChangeIdx + 1)}
                                            aria-label="Next change"
                                            className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${focusRingClass}`}
                                        >
                                            Next
                                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                    <span className="text-[11px] text-slate-600 dark:text-slate-400">
                                        Shortcuts: <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900">J</kbd> /{' '}
                                        <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900">K</kbd> or{' '}
                                        <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900">F8</kbd>
                                    </span>
                                </div>
                            )}

                        {(viewMode === 'split' || viewMode === 'overlay' || viewMode === 'curtain') && activeAlignedPair && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={safePairIdx === 0}
                                        onClick={() => setSelectedPairIndex((p) => Math.max(0, p - 1))}
                                        className={`inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 ${focusRingClass}`}
                                        aria-label="Previous aligned page pair"
                                    >
                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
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
                                        className={`inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 ${focusRingClass}`}
                                        aria-label="Next aligned page pair"
                                    >
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {viewMode === 'split' && (
                                        <label className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                            <input
                                                type="checkbox"
                                                checked={syncSplitScroll}
                                                onChange={(e) => setSyncSplitScroll(e.target.checked)}
                                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <Link2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                            Sync Scroll
                                        </label>
                                    )}
                                    <span className="rounded-full bg-blue-100 px-2.5 py-1 font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                                        {activeAlignedPair.alignmentStatus === 'matched'
                                            ? `Matched (${activeAlignedPair.pageSimilarity}% text similarity)`
                                            : activeAlignedPair.alignmentStatus === 'inserted_page'
                                                ? 'Inserted New Page in Revised'
                                                : 'Deleted Page from Original'}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* VIEW 1: UNIFIED LEGAL BLACKLINE */}
                        {viewMode === 'blackline' && (
                            <div
                                id="panel-blackline"
                                role="tabpanel"
                                aria-labelledby="tab-blackline"
                                tabIndex={0}
                                className={`space-y-3 ${focusRingClass}`}
                            >
                                {comparison.allChanges.length === 0 ? (
                                    <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                                        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                                        Documents are textually identical under the active ignore rules.
                                    </div>
                                ) : (
                                    comparison.allChanges.map((change, idx) => {
                                        const isActive = change.id === activeChangeId;
                                        return (
                                            <div
                                                key={change.id}
                                                ref={registerChangeRef(change.id)}
                                                onClick={() => setActiveChangeIdx(idx)}
                                                className={`cursor-pointer rounded-2xl border p-4 space-y-2 transition ${isActive
                                                        ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/30'
                                                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/30'
                                                    }`}
                                            >
                                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                                        {change.id}
                                                    </span>
                                                    <span className={`rounded-md px-2 py-0.5 font-bold uppercase ${typeBadgeClass(change.type)}`}>
                                                        {change.type}
                                                    </span>
                                                    <span className={`rounded-md border px-2 py-0.5 font-bold ${severityBadgeClass(change.severity)}`}>
                                                        {change.severity}
                                                    </span>
                                                    <span className="text-slate-600 dark:text-slate-300">
                                                        p.{change.originalPage ?? '—'} → p.{change.revisedPage ?? '—'}
                                                    </span>
                                                    {change.riskTags.map((tag) => (
                                                        <span
                                                            key={tag}
                                                            className="rounded-md bg-amber-100/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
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
                                                                    className="rounded bg-rose-100 px-1 text-rose-900 line-through dark:bg-rose-950/70 dark:text-rose-200"
                                                                >
                                                                    {tok.text}
                                                                </del>
                                                            );
                                                        }
                                                        if (tok.type === 'insert') {
                                                            return (
                                                                <ins
                                                                    key={tIdx}
                                                                    className="rounded bg-emerald-100 px-1 font-semibold text-emerald-900 no-underline dark:bg-emerald-950/70 dark:text-emerald-200"
                                                                >
                                                                    {tok.text}
                                                                </ins>
                                                            );
                                                        }
                                                        return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                                                    })}
                                                </p>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {/* VIEW 2: HIGHLIGHTED SIDE-BY-SIDE SPLIT WITH SYNC SCROLL */}
                        {viewMode === 'split' && activeAlignedPair && (
                            <div
                                id="panel-split"
                                role="tabpanel"
                                aria-labelledby="tab-split"
                                tabIndex={0}
                                className={`grid grid-cols-1 gap-4 lg:grid-cols-2 ${focusRingClass}`}
                            >
                                {/* Original (v1) Pane */}
                                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/20 p-4 dark:border-rose-900/40 dark:bg-rose-950/10 min-w-0">
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                                            Original (v1) — Page {activeAlignedPair.originalPage?.pageNumber ?? 'N/A'}
                                        </span>
                                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                            Deletions &amp; Replaced Text
                                        </span>
                                    </div>
                                    <div
                                        ref={splitOrigPaneRef}
                                        onScroll={() => handleSplitScroll('orig')}
                                        className="max-h-[620px] overflow-y-auto space-y-1.5 pr-1 text-xs font-mono text-slate-800 dark:text-slate-200 break-words"
                                    >
                                        {splitViewRows.length > 0 ? (
                                            splitViewRows.map((row) => {
                                                const isActive = Boolean(row.changeId && row.changeId === activeChangeId);
                                                const rowBg =
                                                    row.op === 'delete'
                                                        ? 'bg-rose-100/90 border-l-4 border-rose-500 dark:bg-rose-950/50 dark:border-rose-400'
                                                        : row.op === 'replace'
                                                            ? 'bg-amber-50/90 border-l-4 border-amber-500 dark:bg-amber-950/30 dark:border-amber-400'
                                                            : row.op === 'moved'
                                                                ? 'bg-indigo-50/90 border-l-4 border-indigo-500 dark:bg-indigo-950/40 dark:border-indigo-400'
                                                                : row.op === 'insert'
                                                                    ? 'bg-slate-100/60 border-l-4 border-transparent text-slate-600 dark:bg-slate-900/40 dark:text-slate-300'
                                                                    : 'bg-white/90 border-l-4 border-transparent dark:bg-slate-900/70';

                                                return (
                                                    <div
                                                        key={`orig-${row.rowKey}`}
                                                        ref={row.changeId ? registerChangeRef(row.changeId) : undefined}
                                                        className={`flex gap-2.5 rounded px-2.5 py-1.5 ${rowBg} ${isActive ? 'ring-2 ring-blue-500' : ''
                                                            }`}
                                                    >
                                                        <span className="w-6 shrink-0 select-none text-right text-[10px] text-slate-700 dark:text-slate-300">
                                                            {row.origLineNum ?? '·'}
                                                        </span>
                                                        <div className="min-w-0 flex-1 leading-relaxed">
                                                            {row.op === 'replace' ? (
                                                                row.inlineTokens.map((tok, tIdx) => {
                                                                    if (tok.type === 'insert') return null;
                                                                    if (tok.type === 'delete') {
                                                                        return (
                                                                            <del
                                                                                key={tIdx}
                                                                                className="rounded bg-rose-200/90 px-0.5 text-rose-950 line-through dark:bg-rose-900/80 dark:text-rose-100"
                                                                            >
                                                                                {tok.text}
                                                                            </del>
                                                                        );
                                                                    }
                                                                    return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                                                                })
                                                            ) : row.origText ? (
                                                                <span>{row.origText}</span>
                                                            ) : (
                                                                <span className="italic select-none">— inserted in v2 —</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <p className="italic text-slate-600 dark:text-slate-400">
                                                No corresponding page in Original v1.
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Revised (v2) Pane */}
                                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/20 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/10 min-w-0">
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                                            Revised (v2) — Page {activeAlignedPair.revisedPage?.pageNumber ?? 'N/A'}
                                        </span>
                                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                            Insertions &amp; Updated Text
                                        </span>
                                    </div>
                                    <div
                                        ref={splitRevPaneRef}
                                        onScroll={() => handleSplitScroll('rev')}
                                        className="max-h-[620px] overflow-y-auto space-y-1.5 pr-1 text-xs font-mono text-slate-800 dark:text-slate-200 break-words"
                                    >
                                        {splitViewRows.length > 0 ? (
                                            splitViewRows.map((row) => {
                                                const isActive = Boolean(row.changeId && row.changeId === activeChangeId);
                                                const rowBg =
                                                    row.op === 'insert'
                                                        ? 'bg-emerald-100/90 border-l-4 border-emerald-500 dark:bg-emerald-950/50 dark:border-emerald-400'
                                                        : row.op === 'replace'
                                                            ? 'bg-blue-50/90 border-l-4 border-blue-500 dark:bg-blue-950/30 dark:border-blue-400'
                                                            : row.op === 'moved'
                                                                ? 'bg-indigo-50/90 border-l-4 border-indigo-500 dark:bg-indigo-950/40 dark:border-indigo-400'
                                                                : row.op === 'delete'
                                                                    ? 'bg-slate-100/60 border-l-4 border-transparent text-slate-600 dark:bg-slate-900/40 dark:text-slate-300'
                                                                    : 'bg-white/90 border-l-4 border-transparent dark:bg-slate-900/70';

                                                return (
                                                    <div
                                                        key={`rev-${row.rowKey}`}
                                                        className={`flex gap-2.5 rounded px-2.5 py-1.5 ${rowBg} ${isActive ? 'ring-2 ring-blue-500' : ''
                                                            }`}
                                                    >
                                                        <span className="w-6 shrink-0 select-none text-right text-[10px] text-slate-700 dark:text-slate-300">
                                                            {row.revLineNum ?? '·'}
                                                        </span>
                                                        <div className="min-w-0 flex-1 leading-relaxed">
                                                            {row.op === 'replace' ? (
                                                                row.inlineTokens.map((tok, tIdx) => {
                                                                    if (tok.type === 'delete') return null;
                                                                    if (tok.type === 'insert') {
                                                                        return (
                                                                            <ins
                                                                                key={tIdx}
                                                                                className="rounded bg-emerald-200/90 px-0.5 font-semibold text-emerald-950 no-underline dark:bg-emerald-900/80 dark:text-emerald-100"
                                                                            >
                                                                                {tok.text}
                                                                            </ins>
                                                                        );
                                                                    }
                                                                    return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
                                                                })
                                                            ) : row.revText ? (
                                                                <span>{row.revText}</span>
                                                            ) : (
                                                                <span className="italic select-none">— removed from v1 —</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <p className="italic text-slate-600 dark:text-slate-400">
                                                No corresponding page in Revised v2.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 3: VISUAL PIXEL OVERLAY (RED/CYAN AEC & HEATMAP) */}
                        {viewMode === 'overlay' && (
                            <div
                                id="panel-overlay"
                                role="tabpanel"
                                aria-labelledby="tab-overlay"
                                tabIndex={0}
                                className={`space-y-4 ${focusRingClass}`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            aria-pressed={overlaySubmode === 'red-cyan'}
                                            onClick={() => setOverlaySubmode('red-cyan')}
                                            className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-3 py-1.5 font-semibold ${focusRingClass} ${overlaySubmode === 'red-cyan'
                                                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                                                    : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                                }`}
                                        >
                                            Red / Cyan AEC Overlay
                                        </button>
                                        <button
                                            type="button"
                                            aria-pressed={overlaySubmode === 'heatmap'}
                                            onClick={() => setOverlaySubmode('heatmap')}
                                            className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-3 py-1.5 font-semibold ${focusRingClass} ${overlaySubmode === 'heatmap'
                                                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                                                    : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                                }`}
                                        >
                                            Difference Heatmap
                                        </button>
                                        <label className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={showDiffBoxes}
                                                onChange={(e) => setShowDiffBoxes(e.target.checked)}
                                                className="h-4 w-4 rounded border-slate-300 text-amber-600"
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
                                                    aria-pressed={renderScale === sc}
                                                    onClick={() => setRenderScale(sc)}
                                                    className={`min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[36px] rounded px-2 py-1 text-[11px] font-semibold ${focusRingClass} ${renderScale === sc
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                                        }`}
                                                >
                                                    {sc}×
                                                </button>
                                            ))}
                                        </div>
                                        <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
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
                                        <button
                                            type="button"
                                            onClick={handleDownloadOverlayPng}
                                            disabled={isRasterizing}
                                            className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200 ${focusRingClass}`}
                                        >
                                            <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
                                            Download Diff PNG
                                        </button>
                                    </div>
                                </div>

                                {isRasterizing && (
                                    <div
                                        role="status"
                                        className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200"
                                    >
                                        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                                        Rasterizing PDF pages &amp; computing pixel diff overlay…
                                    </div>
                                )}

                                {visualFallbackNotice && !isRasterizing && (
                                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        {visualFallbackNotice}
                                    </div>
                                )}

                                <div className="flex justify-center overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
                                    <canvas
                                        ref={overlayCanvasRef}
                                        aria-label="Visual pixel diff overlay canvas"
                                        className="max-w-full h-auto rounded-lg shadow-md"
                                    />
                                </div>
                            </div>
                        )}

                        {/* VIEW 4: INTERACTIVE CURTAIN SLIDER */}
                        {viewMode === 'curtain' && (
                            <div
                                id="panel-curtain"
                                role="tabpanel"
                                aria-labelledby="tab-curtain"
                                tabIndex={0}
                                className={`space-y-4 ${focusRingClass}`}
                            >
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

                                {isRasterizing && (
                                    <div
                                        role="status"
                                        className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200"
                                    >
                                        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none shrink-0" aria-hidden="true" />
                                        Rendering Original &amp; Revised page canvases…
                                    </div>
                                )}

                                {visualFallbackNotice && !isRasterizing && (
                                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        {visualFallbackNotice}
                                    </div>
                                )}

                                <div className="flex justify-center overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
                                    <div className="relative inline-block max-w-full overflow-hidden rounded-lg shadow-md">
                                        <canvas
                                            ref={curtainRevCanvasRef}
                                            aria-label="Revised PDF page canvas"
                                            className="block max-w-full h-auto"
                                        />
                                        <div
                                            className="absolute inset-0 overflow-hidden border-r-2 border-blue-600"
                                            style={{ width: `${curtainPercent}%` }}
                                        >
                                            <canvas
                                                ref={curtainOrigCanvasRef}
                                                aria-label="Original PDF page canvas"
                                                className="block h-full w-auto max-w-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VIEW 5: FILTERABLE CHANGE LEDGER + METADATA DIFF */}
                        {viewMode === 'ledger' && (
                            <div
                                id="panel-ledger"
                                role="tabpanel"
                                aria-labelledby="tab-ledger"
                                tabIndex={0}
                                className={`space-y-6 ${focusRingClass}`}
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap gap-1.5">
                                        {(['ALL', 'CRITICAL', 'REPLACE', 'INSERT', 'DELETE', 'MOVED'] as const).map((f) => (
                                            <button
                                                key={f}
                                                type="button"
                                                aria-pressed={ledgerFilter === f}
                                                onClick={() => {
                                                    setLedgerFilter(f);
                                                    setActiveChangeIdx(0);
                                                }}
                                                className={`min-h-[44px] sm:min-h-[32px] rounded-lg px-3 py-1 text-xs font-semibold ${focusRingClass} ${ledgerFilter === f
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                                                    }`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="relative w-full sm:w-72">
                                        <Search
                                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400"
                                            aria-hidden="true"
                                        />
                                        <input
                                            type="text"
                                            aria-label="Filter changes by keyword, ID, or risk tag"
                                            value={searchQuery}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setActiveChangeIdx(0);
                                            }}
                                            placeholder="Filter changes (J/K or F8 to jump)..."
                                            className={`min-h-[44px] sm:min-h-[36px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${focusRingClass}`}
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
                                            {filteredChanges.length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} className="p-6 text-center text-slate-600 dark:text-slate-400">
                                                        No changes match the current filter or search query.
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredChanges.map((c, idx) => (
                                                    <tr
                                                        key={c.id}
                                                        ref={registerChangeRef(c.id)}
                                                        onClick={() => setActiveChangeIdx(idx)}
                                                        className={`cursor-pointer transition ${idx === clampedChangeIdx
                                                                ? 'bg-blue-50/80 dark:bg-blue-950/40'
                                                                : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                                                            }`}
                                                    >
                                                        <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-100">
                                                            {c.id}
                                                        </td>
                                                        <td className="p-3 space-y-1">
                                                            <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${typeBadgeClass(c.type)}`}>
                                                                {c.type}
                                                            </span>{' '}
                                                            <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${severityBadgeClass(c.severity)}`}>
                                                                {c.severity}
                                                            </span>
                                                        </td>
                                                        <td className="p-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                                                            {c.originalPage ?? '—'} → {c.revisedPage ?? '—'}
                                                        </td>
                                                        <td className="p-3 text-rose-800 dark:text-rose-300 break-words">
                                                            {c.originalText || '—'}
                                                        </td>
                                                        <td className="p-3 text-emerald-800 dark:text-emerald-300 break-words">
                                                            {c.revisedText || '—'}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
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
                                                        <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-100">
                                                            {row.field}
                                                        </td>
                                                        <td className="p-2.5 font-mono text-slate-700 dark:text-slate-300">
                                                            {row.originalValue}
                                                        </td>
                                                        <td className="p-2.5 font-mono text-slate-700 dark:text-slate-300">
                                                            {row.revisedValue}
                                                        </td>
                                                        <td className="p-2.5">
                                                            {row.changed ? (
                                                                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                                                                    CHANGED
                                                                </span>
                                                            ) : (
                                                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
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
                    </section>
                </>
            )}
        </div>
    );
}
// END OF FILE: PdfRedlineCompareStudio.tsx