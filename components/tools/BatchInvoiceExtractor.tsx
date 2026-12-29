'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
    ShieldCheck,
    Upload,
    FileSpreadsheet,
    Download,
    Code2,
    Sparkles,
    CheckCircle2,
    AlertTriangle,
    Trash2,
    FileText,
    Layers,
    ScanLine,
    ClipboardPaste,
    Search,
    Copy,
    Check,
    ChevronDown,
    ChevronUp,
    RotateCcw,
    Undo2,
    Plus,
    FileUp,
    SlidersHorizontal,
    Calculator,
    ArrowLeftRight,
    X,
} from 'lucide-react';
import {
    DEFAULT_XERO_ACCOUNT_CODES,
    EXPENSE_CATEGORIES,
    SAMPLE_GLOBAL_INVOICES,
    SUPPORTED_CURRENCIES,
    createManualInvoiceRecord,
    exportExtractedInvoices,
    exportExtractedInvoicesAsync,
    parseImportedBatchJson,
    parseInvoiceOrReceiptText,
    recomputeBatchAudit,
    round2,
    type AccountingExportFormat,
    type DateOrderPreference,
    type ExpenseCategory,
    type ExtractedDocType,
    type ExtractedInvoiceRecord,
    type ExtractedLineItem,
} from '@/lib/batchInvoiceExtractorEngine';
import { loadBrowserPdfJs } from '@/lib/pdfClientEngine';
import { loadBrowserTesseract } from '@/lib/bankStatementConverterEngine';

const MAX_DIGITAL_PDF_PAGES = 20;
const MAX_OCR_PDF_PAGES = 4;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per invoice/receipt file
const MAX_JSON_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB saved batch JSON
const MAX_OCR_DIMENSION = 2400; // Downscale high-MP photos before OCR to bound RAM
const MAX_UNDO_STEPS = 25;

interface PdfTextItemLike {
    str?: string;
    transform?: number[];
}

interface TesseractWorkerLike {
    recognize: (image: HTMLCanvasElement) => Promise<{ data?: { text?: string } }>;
    terminate: () => Promise<unknown>;
}

interface ToastState {
    type: 'success' | 'info' | 'error';
    message: string;
}

interface BatchProgressState {
    current: number;
    total: number;
    fileName: string;
}

/**
 * Reconstructs clean reading-order lines from pdfjs-dist text items using X/Y coordinates
 * so multi-column totals and line-item tables stay aligned on the same row.
 */
function reconstructPdfLines(items: PdfTextItemLike[]): string {
    const rows: Array<{ y: number; cells: Array<{ x: number; text: string }> }> = [];
    for (const item of items) {
        const text = (item.str ?? '').trim();
        if (!text) continue;
        const x = item.transform?.[4] ?? 0;
        const y = item.transform?.[5] ?? 0;
        let row = rows.find((r) => Math.abs(r.y - y) <= 3.5);
        if (!row) {
            row = { y, cells: [] };
            rows.push(row);
        }
        row.cells.push({ x, text });
    }
    rows.sort((a, b) => b.y - a.y);
    return rows
        .map((r) =>
            r.cells
                .sort((a, b) => a.x - b.x)
                .map((c) => c.text)
                .join('   ')
        )
        .join('\n');
}

/** Grayscale + contrast boost on an HTMLCanvasElement for faded thermal receipts */
function enhanceCanvasForOcr(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
        const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.45 + 128));
        d[i] = boosted;
        d[i + 1] = boosted;
        d[i + 2] = boosted;
    }
    ctx.putImageData(img, 0, 0);
}

/** Releases backing GPU/RAM bitmap allocation immediately after OCR */
function releaseCanvas(canvas: HTMLCanvasElement): void {
    canvas.width = 0;
    canvas.height = 0;
}

/** Lazy reusable Tesseract WASM worker that streams one canvas at a time */
class BatchOcrSession {
    private worker: TesseractWorkerLike | null = null;

    async recognizeCanvas(canvas: HTMLCanvasElement): Promise<string> {
        if (!this.worker) {
            const tesseract = await loadBrowserTesseract();
            if (!tesseract) {
                throw new Error('Local WebAssembly OCR engine failed to load.');
            }
            this.worker = (await tesseract.createWorker('eng', 1)) as unknown as TesseractWorkerLike;
        }
        const res = await this.worker.recognize(canvas);
        return res.data?.text || '';
    }

    async dispose(): Promise<void> {
        if (this.worker) {
            try {
                await this.worker.terminate();
            } finally {
                this.worker = null;
            }
        }
    }
}

async function extractTextFromUploadedFile(
    file: File,
    ocrSession: BatchOcrSession,
    shouldAbort: () => boolean
): Promise<{ text: string; source: 'pdf_text' | 'ocr_scan' }> {
    if (file.size > MAX_FILE_SIZE_BYTES) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        throw new Error(`File is ${sizeMb} MB (exceeds 25 MB browser-local cap). Split or compress before uploading.`);
    }

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.txt')) {
        return { text: await file.text(), source: 'pdf_text' };
    }

    if (lower.endsWith('.pdf')) {
        const pdfjsLib = await loadBrowserPdfJs();
        if (!pdfjsLib) {
            throw new Error('Browser PDF.js engine failed to load.');
        }
        const buf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true, isEvalSupported: false }).promise;
        try {
            const pageTexts: string[] = [];
            const maxPages = Math.min(pdf.numPages, MAX_DIGITAL_PDF_PAGES);

            for (let p = 1; p <= maxPages; p++) {
                if (shouldAbort()) break;
                const page = await pdf.getPage(p);
                const content = await page.getTextContent();
                const reconstructed = reconstructPdfLines(content.items);
                pageTexts.push(reconstructed);
            }

            const combined = pageTexts.join('\n').trim();
            // If native PDF text layer has enough text, use it directly (instant & exact)
            if (combined.length >= 40) {
                return { text: combined, source: 'pdf_text' };
            }

            // Scanned / image-only PDF fallback -> stream 1 page at a time to bound RAM
            const ocrChunks: string[] = [];
            const ocrPages = Math.min(pdf.numPages, MAX_OCR_PDF_PAGES);
            for (let p = 1; p <= ocrPages; p++) {
                if (shouldAbort()) break;
                const page = await pdf.getPage(p);
                const baseViewport = page.getViewport({ scale: 1.0 });
                const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
                const safeScale = Math.min(2.0, MAX_OCR_DIMENSION / maxSide);
                const viewport = page.getViewport({ scale: safeScale });
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(viewport.width));
                canvas.height = Math.max(1, Math.round(viewport.height));
                try {
                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    if (ctx) {
                        await page.render({ canvasContext: ctx, viewport }).promise;
                        enhanceCanvasForOcr(canvas);
                        const pageText = await ocrSession.recognizeCanvas(canvas);
                        ocrChunks.push(pageText);
                    }
                } finally {
                    releaseCanvas(canvas);
                }
            }
            return { text: ocrChunks.join('\n'), source: 'ocr_scan' };
        } finally {
            pdf.destroy?.();
        }
    }

    // Image receipt (JPG, PNG, WebP) -> downscale >2400px, contrast boost, stream OCR & free canvas
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_OCR_DIMENSION / Math.max(bitmap.width, bitmap.height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    try {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        try {
            if (!ctx) {
                return { text: '', source: 'ocr_scan' };
            }
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        } finally {
            bitmap.close();
        }
        enhanceCanvasForOcr(canvas);
        const text = await ocrSession.recognizeCanvas(canvas);
        return { text, source: 'ocr_scan' };
    } finally {
        releaseCanvas(canvas);
    }
}

/** Clipboard helper with Safari / iframe execCommand fallback */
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
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        document.body.removeChild(ta);
    }
}

interface SmoothNumberInputProps {
    value: number;
    ariaLabel: string;
    onCommit: (next: number) => void;
    onBeforeFirstChange?: () => void;
    className?: string;
}

/**
 * Editable numeric cell that keeps local draft text while focused so users can
 * backspace, type decimals, or enter negative Credit Note amounts smoothly.
 */
function SmoothNumberInput({
    value,
    ariaLabel,
    onCommit,
    onBeforeFirstChange,
    className = '',
}: SmoothNumberInputProps) {
    const [focused, setFocused] = useState(false);
    const [draft, setDraft] = useState(String(value));
    const pushedUndoRef = useRef(false);

    const displayValue = focused ? draft : String(value);

    const commitWithUndoGuard = (next: number) => {
        if (!pushedUndoRef.current && next !== value) {
            pushedUndoRef.current = true;
            onBeforeFirstChange?.();
        }
        onCommit(next);
    };

    return (
        <input
            type="text"
            inputMode="decimal"
            aria-label={ariaLabel}
            value={displayValue}
            onFocus={() => {
                pushedUndoRef.current = false;
                setFocused(true);
                setDraft(String(value));
            }}
            onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                const trimmed = raw.trim();
                if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
                    return;
                }
                const parsed = Number(trimmed.replace(/,/g, ''));
                if (Number.isFinite(parsed)) {
                    commitWithUndoGuard(round2(parsed));
                }
            }}
            onBlur={() => {
                setFocused(false);
                const trimmed = draft.trim();
                if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
                    commitWithUndoGuard(0);
                    return;
                }
                const parsed = Number(trimmed.replace(/,/g, ''));
                if (Number.isFinite(parsed)) {
                    commitWithUndoGuard(round2(parsed));
                }
            }}
            className={className}
        />
    );
}

type BatchFilterMode = 'all' | 'matched' | 'review' | 'duplicates';
type WorkbenchTabId = 'batch' | 'line_items' | 'paste';

const TAB_ORDER: ReadonlyArray<WorkbenchTabId> = ['batch', 'line_items', 'paste'];

const FOCUS_RING =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400';

const INPUT_FOCUS_RING =
    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400';

export default function BatchInvoiceExtractor() {
    const [records, setRecords] = useState<ExtractedInvoiceRecord[]>([]);
    const [undoStack, setUndoStack] = useState<ExtractedInvoiceRecord[][]>([]);
    const [datePref, setDatePref] = useState<DateOrderPreference>('auto');
    const [activeTab, setActiveTab] = useState<WorkbenchTabId>('batch');
    const [filterMode, setFilterMode] = useState<BatchFilterMode>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [expandedRowId, setExpandedRowId] = useState<string>('');
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [progressLabel, setProgressLabel] = useState<string>('');
    const [progressState, setProgressState] = useState<BatchProgressState | null>(null);
    const [isExportingXlsx, setIsExportingXlsx] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [batchErrorBanner, setBatchErrorBanner] = useState<string>('');
    const [copiedJson, setCopiedJson] = useState<boolean>(false);
    const [pasteFileName, setPasteFileName] = useState<string>('Email_Invoice.txt');
    const [pasteText, setPasteText] = useState<string>('');
    const [inspectedDocId, setInspectedDocId] = useState<string>('');
    const [lineItemDocId, setLineItemDocId] = useState<string>('');
    const [bulkCategory, setBulkCategory] = useState<ExpenseCategory>('Software & SaaS');
    const [showXeroDrawer, setShowXeroDrawer] = useState<boolean>(false);
    const [customXeroCodes, setCustomXeroCodes] = useState<Record<ExpenseCategory, string>>(() => ({
        ...DEFAULT_XERO_ACCOUNT_CODES,
    }));
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [toast, setToast] = useState<ToastState | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const jsonImportInputRef = useRef<HTMLInputElement | null>(null);
    const abortBatchRef = useRef<boolean>(false);
    const dragDepthRef = useRef<number>(0);
    const recordsRef = useRef<ExtractedInvoiceRecord[]>(records);
    const undoStackRef = useRef<ExtractedInvoiceRecord[][]>(undoStack);
    const activeTimersRef = useRef<Set<number>>(new Set());
    const toastTimerRef = useRef<number | null>(null);
    const tabRefs = useRef<Record<WorkbenchTabId, HTMLButtonElement | null>>({
        batch: null,
        line_items: null,
        paste: null,
    });

    // Keep refs synced safely inside useEffect (React 19 StrictMode / ESLint clean)
    useEffect(() => {
        recordsRef.current = records;
    }, [records]);

    useEffect(() => {
        undoStackRef.current = undoStack;
    }, [undoStack]);

    // Clean up all pending timers on unmount
    useEffect(() => {
        const timers = activeTimersRef.current;
        return () => {
            if (toastTimerRef.current !== null) {
                window.clearTimeout(toastTimerRef.current);
                toastTimerRef.current = null;
            }
            timers.forEach((id) => window.clearTimeout(id));
            timers.clear();
        };
    }, []);

    const scheduleTimer = useCallback((fn: () => void, ms: number) => {
        const id = window.setTimeout(() => {
            activeTimersRef.current.delete(id);
            fn();
        }, ms);
        activeTimersRef.current.add(id);
        return id;
    }, []);

    const announceAndToast = useCallback((type: ToastState['type'], message: string) => {
        setStatusMessage(message);
        setToast({ type, message });
        if (toastTimerRef.current !== null) {
            window.clearTimeout(toastTimerRef.current);
            toastTimerRef.current = null;
        }
        // Error toasts persist until manually dismissed; success/info auto-dismiss after 4s
        if (type !== 'error') {
            toastTimerRef.current = window.setTimeout(() => {
                setToast(null);
                toastTimerRef.current = null;
            }, 4000);
        }
    }, []);

    const pushUndoSnapshot = useCallback((snapshot: ExtractedInvoiceRecord[]) => {
        setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snapshot]);
    }, []);

    const handleUndo = useCallback(() => {
        const stack = undoStackRef.current;
        if (stack.length === 0) return;
        const previous = stack[stack.length - 1];
        setUndoStack(stack.slice(0, -1));
        setRecords(previous);
        setExpandedRowId('');
        announceAndToast('info', 'Undid last batch change.');
    }, [announceAndToast]);

    const audit = useMemo(() => recomputeBatchAudit(records), [records]);

    const filteredRecords = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return audit.records.filter((r) => {
            if (filterMode === 'matched' && r.mathStatus !== 'matched') return false;
            if (filterMode === 'review' && !(r.mathStatus === 'mismatch' || r.confidenceScore < 70 || Boolean(r.extractionError))) {
                return false;
            }
            if (filterMode === 'duplicates' && !r.isDuplicate) return false;
            if (q) {
                const hay = `${r.vendorName} ${r.invoiceNumber} ${r.fileName} ${r.category} ${r.currency} ${r.vendorTaxId}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [audit.records, filterMode, searchQuery]);

    const handleCopyJson = useCallback(async () => {
        if (audit.totalDocs === 0) return;
        const out = exportExtractedInvoices(audit, 'json', customXeroCodes);
        const ok = await copyTextWithFallback(out.textContent || '');
        if (ok) {
            setCopiedJson(true);
            announceAndToast('success', 'Copied structured JSON audit to clipboard.');
            scheduleTimer(() => setCopiedJson(false), 1800);
        } else {
            announceAndToast('error', 'Clipboard permission blocked — use the JSON download button instead.');
        }
    }, [audit, customXeroCodes, announceAndToast, scheduleTimer]);

    // Global keyboard shortcuts (Ctrl/Cmd+Z undo outside inputs, Ctrl/Cmd+Alt+C copy JSON, Esc dismiss)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const isEditable =
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.isContentEditable);

            if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !isEditable) {
                if (undoStackRef.current.length > 0) {
                    e.preventDefault();
                    handleUndo();
                }
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.altKey && e.key.toLowerCase() === 'c') {
                if (recordsRef.current.length > 0) {
                    e.preventDefault();
                    void handleCopyJson();
                }
                return;
            }
            if (e.key === 'Escape') {
                if (toast) {
                    setToast(null);
                } else if (showXeroDrawer) {
                    setShowXeroDrawer(false);
                } else if (expandedRowId) {
                    setExpandedRowId('');
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [handleUndo, handleCopyJson, toast, showXeroDrawer, expandedRowId]);

    const handleLoadSamples = () => {
        pushUndoSnapshot(recordsRef.current);
        const parsed = SAMPLE_GLOBAL_INVOICES.map((s, idx) =>
            parseInvoiceOrReceiptText(s.rawText, s.fileName, 'sample', datePref, `sample-${idx + 1}`)
        );
        setRecords(parsed);
        setBatchErrorBanner('');
        setFilterMode('all');
        setSearchQuery('');
        setExpandedRowId('');
        setActiveTab('batch');
        announceAndToast(
            'success',
            `Loaded ${parsed.length} global sample documents (US, EU w/ discount, UK receipt, Credit Note & duplicate).`
        );
    };

    const handleProcessFiles = async (fileList: FileList | File[]) => {
        const files = Array.from(fileList).filter((f) => /\.(pdf|png|jpe?g|webp|txt)$/i.test(f.name));
        if (files.length === 0) {
            announceAndToast('error', 'Please upload PDF, JPG, PNG, WebP, or TXT invoice/receipt files.');
            return;
        }

        abortBatchRef.current = false;
        setIsProcessing(true);
        setBatchErrorBanner('');
        const newlyExtracted: ExtractedInvoiceRecord[] = [];
        const failedNames: string[] = [];
        const ocrSession = new BatchOcrSession();
        let processedCount = 0;

        try {
            for (let i = 0; i < files.length; i++) {
                if (abortBatchRef.current) break;
                const f = files[i];
                setProgressState({ current: i + 1, total: files.length, fileName: f.name });
                setProgressLabel(`Extracting ${i + 1} / ${files.length}: ${f.name}...`);
                try {
                    const { text, source } = await extractTextFromUploadedFile(
                        f,
                        ocrSession,
                        () => abortBatchRef.current
                    );
                    if (abortBatchRef.current) break;
                    newlyExtracted.push(parseInvoiceOrReceiptText(text, f.name, source, datePref));
                } catch (err) {
                    const msg =
                        err instanceof Error
                            ? err.message
                            : 'Unable to read or decode file (may be password-protected or corrupted).';
                    failedNames.push(`${f.name}: ${msg}`);
                    newlyExtracted.push(parseInvoiceOrReceiptText('', f.name, 'ocr_scan', datePref, undefined, msg));
                }
                processedCount++;
            }
        } finally {
            await ocrSession.dispose();
        }

        if (newlyExtracted.length > 0) {
            pushUndoSnapshot(recordsRef.current);
            setRecords((prev) => [...prev, ...newlyExtracted]);
        }

        const wasCancelled = abortBatchRef.current;
        abortBatchRef.current = false;
        setIsProcessing(false);
        setProgressLabel('');
        setProgressState(null);
        setActiveTab('batch');

        if (failedNames.length > 0) {
            setBatchErrorBanner(
                `${failedNames.length} file(s) had extraction errors — expand the flagged row(s) below for details.`
            );
        }

        if (wasCancelled) {
            announceAndToast(
                'info',
                `Batch extraction cancelled after ${processedCount} of ${files.length} file(s).`
            );
        } else {
            announceAndToast('success', `Extracted ${newlyExtracted.length} document(s) locally in your browser.`);
        }
    };

    const handleImportJson = async (file: File) => {
        if (file.size > MAX_JSON_IMPORT_BYTES) {
            announceAndToast('error', 'JSON file exceeds 5 MB limit.');
            return;
        }
        try {
            const raw = await file.text();
            const parsed = parseImportedBatchJson(raw);
            if (!parsed.records) {
                announceAndToast('error', parsed.error || 'Invalid JSON batch file.');
                return;
            }
            pushUndoSnapshot(recordsRef.current);
            setRecords((prev) => [...prev, ...parsed.records!]);
            setBatchErrorBanner('');
            setFilterMode('all');
            setActiveTab('batch');
            announceAndToast('success', `Imported ${parsed.records.length} invoice record(s) from ${file.name}.`);
        } catch {
            announceAndToast('error', `Could not read ${file.name}. Ensure it is a valid UTF-8 JSON file.`);
        }
    };

    const handleAddManualRow = () => {
        pushUndoSnapshot(recordsRef.current);
        const rec = createManualInvoiceRecord('USD');
        setRecords((prev) => [...prev, rec]);
        setFilterMode('all');
        setSearchQuery('');
        setExpandedRowId(rec.id);
        setActiveTab('batch');
        announceAndToast('info', 'Added a blank manual invoice row.');
    };

    const handleParsePasted = () => {
        if (!pasteText.trim()) return;
        pushUndoSnapshot(recordsRef.current);
        const rec = parseInvoiceOrReceiptText(pasteText, pasteFileName || 'Pasted_Invoice.txt', 'raw_paste', datePref);
        setRecords((prev) => [...prev, rec]);
        setPasteText('');
        setActiveTab('batch');
        announceAndToast('success', `Parsed ${rec.vendorName} (${rec.currency} ${rec.grandTotal}).`);
    };

    const handleUpdateRecord = (id: string, patch: Partial<ExtractedInvoiceRecord>, saveUndo = false) => {
        if (saveUndo) {
            pushUndoSnapshot(recordsRef.current);
        }
        setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    };

    const handleRemoveRecord = (id: string) => {
        pushUndoSnapshot(recordsRef.current);
        setRecords((prev) => prev.filter((r) => r.id !== id));
        if (expandedRowId === id) setExpandedRowId('');
        announceAndToast('info', 'Removed row from batch.');
    };

    const handleRecalculateTotal = (rec: ExtractedInvoiceRecord) => {
        const expected = round2(rec.subtotal - rec.discountAmount + rec.taxAmount + rec.tipOrShipping);
        handleUpdateRecord(rec.id, { grandTotal: expected }, true);
        announceAndToast('success', `Recalculated Grand Total to ${rec.currency} ${expected.toFixed(2)}.`);
    };

    const handleFlipCreditNoteSigns = (rec: ExtractedInvoiceRecord) => {
        const flip = (n: number) => (n === 0 ? 0 : round2(-n));
        const nextType: ExtractedDocType = rec.grandTotal >= 0 ? 'Credit Note' : 'Invoice';
        const nextItems: ExtractedLineItem[] = rec.lineItems.map((li) => ({
            ...li,
            unitPrice: flip(li.unitPrice),
            lineTotal: flip(li.lineTotal),
        }));
        handleUpdateRecord(
            rec.id,
            {
                documentType: nextType,
                subtotal: flip(rec.subtotal),
                discountAmount: flip(rec.discountAmount),
                taxAmount: flip(rec.taxAmount),
                tipOrShipping: flip(rec.tipOrShipping),
                grandTotal: flip(rec.grandTotal),
                lineItems: nextItems,
            },
            true
        );
        announceAndToast('info', `Flipped amounts and set document type to ${nextType}.`);
    };

    const handleRemoveAllDuplicates = () => {
        if (audit.duplicateCount === 0) return;
        const dupIds = new Set(audit.records.filter((r) => r.isDuplicate).map((r) => r.id));
        if (dupIds.size === 0) return;
        pushUndoSnapshot(recordsRef.current);
        setRecords((prev) => prev.filter((r) => !dupIds.has(r.id)));
        if (dupIds.has(expandedRowId)) setExpandedRowId('');
        setFilterMode('all');
        announceAndToast('success', `Removed ${dupIds.size} duplicate row(s).`);
    };

    const handleBulkApplyCategory = () => {
        if (filteredRecords.length === 0) return;
        const visibleIds = new Set(filteredRecords.map((r) => r.id));
        pushUndoSnapshot(recordsRef.current);
        setRecords((prev) => prev.map((r) => (visibleIds.has(r.id) ? { ...r, category: bulkCategory } : r)));
        announceAndToast('success', `Applied "${bulkCategory}" to ${visibleIds.size} visible row(s).`);
    };

    const handleUpdateLineItem = (
        docId: string,
        itemIndex: number,
        patch: Partial<ExtractedLineItem>,
        autoRecalcLineTotal = false
    ) => {
        setRecords((prev) =>
            prev.map((r) => {
                if (r.id !== docId) return r;
                const nextItems = r.lineItems.map((li, idx) => {
                    if (idx !== itemIndex) return li;
                    const updated = { ...li, ...patch };
                    if (autoRecalcLineTotal) {
                        updated.lineTotal = round2(updated.quantity * updated.unitPrice);
                    }
                    return updated;
                });
                return { ...r, lineItems: nextItems };
            })
        );
    };

    const handleAddLineItem = (docId: string) => {
        pushUndoSnapshot(recordsRef.current);
        setRecords((prev) =>
            prev.map((r) =>
                r.id === docId
                    ? {
                        ...r,
                        lineItems: [
                            ...r.lineItems,
                            { description: 'New Line Item', quantity: 1, unitPrice: 0, lineTotal: 0 },
                        ],
                    }
                    : r
            )
        );
        announceAndToast('info', 'Added line item row.');
    };

    const handleRemoveLineItem = (docId: string, itemIndex: number) => {
        pushUndoSnapshot(recordsRef.current);
        setRecords((prev) =>
            prev.map((r) =>
                r.id === docId ? { ...r, lineItems: r.lineItems.filter((_, idx) => idx !== itemIndex) } : r
            )
        );
        announceAndToast('info', 'Removed line item.');
    };

    const handleSyncSubtotalFromLineItems = (doc: ExtractedInvoiceRecord) => {
        const sum = round2(doc.lineItems.reduce((acc, li) => acc + li.lineTotal, 0));
        handleUpdateRecord(doc.id, { subtotal: sum }, true);
        announceAndToast('success', `Synced ${doc.vendorName} subtotal to ${doc.currency} ${sum.toFixed(2)}.`);
    };

    const handleExport = async (format: AccountingExportFormat) => {
        if (audit.totalDocs === 0) return;
        try {
            if (format === 'xlsx') setIsExportingXlsx(true);
            const out = await exportExtractedInvoicesAsync(audit, format, customXeroCodes);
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
            scheduleTimer(() => URL.revokeObjectURL(url), 1000);
            announceAndToast('success', `Downloaded ${out.fileName} locally.`);
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Export failed.';
            announceAndToast('error', `Export failed: ${msg}`);
        } finally {
            if (format === 'xlsx') setIsExportingXlsx(false);
        }
    };

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentId: WorkbenchTabId) => {
        const idx = TAB_ORDER.indexOf(currentId);
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ORDER.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = TAB_ORDER.length - 1;
        if (nextIdx !== -1) {
            e.preventDefault();
            const nextId = TAB_ORDER[nextIdx];
            setActiveTab(nextId);
            tabRefs.current[nextId]?.focus();
        }
    };

    const inspectedDoc = audit.records.find((r) => r.id === inspectedDocId) || audit.records[0] || null;
    const activeLineItemDoc = audit.records.find((r) => r.id === lineItemDocId) || audit.records[0] || null;

    const handleKpiFilterJump = (mode: BatchFilterMode) => {
        setFilterMode(mode);
        setActiveTab('batch');
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            {/* Single sr-only live region for screen-reader status announcements */}
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy Banner & Date Format Control */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local PDF &amp; Receipt OCR:</strong> Digital PDFs (up to {MAX_DIGITAL_PDF_PAGES}{' '}
                        pages/doc) &amp; scanned receipts (up to {MAX_OCR_PDF_PAGES} OCR pages/doc, 25 MB/file) process locally in RAM —
                        zero cloud uploads, unlimited files.
                    </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="kt-date-order" className="font-semibold text-slate-700 dark:text-slate-300">
                        Date Order:
                    </label>
                    <select
                        id="kt-date-order"
                        aria-label="Date Order Preference"
                        value={datePref}
                        onChange={(e) => {
                            const nextPref = e.target.value as DateOrderPreference;
                            if (recordsRef.current.length > 0) {
                                pushUndoSnapshot(recordsRef.current);
                            }
                            setDatePref(nextPref);
                            setRecords((prev) =>
                                prev.map((rec) => {
                                    if (!rec.rawText) return rec;
                                    const reparsed = parseInvoiceOrReceiptText(
                                        rec.rawText,
                                        rec.fileName,
                                        rec.source,
                                        nextPref,
                                        rec.id,
                                        rec.extractionError
                                    );
                                    return {
                                        ...rec,
                                        issueDate: reparsed.issueDate || rec.issueDate,
                                        dueDate: reparsed.dueDate || rec.dueDate,
                                    };
                                })
                            );
                        }}
                        className={`min-h-[44px] md:min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs font-bold text-slate-800 dark:text-slate-200 ${INPUT_FOCUS_RING}`}
                    >
                        <option value="auto">Auto (EU/ISO First)</option>
                        <option value="dmy">DD/MM/YYYY (EU / UK / Global)</option>
                        <option value="mdy">MM/DD/YYYY (US)</option>
                    </select>
                </div>
            </div>

            {/* Visible Toast Notification (screen-reader announcements handled by single sr-only live region above) */}
            {toast && (
                <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-medium ${toast.type === 'error'
                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                            : toast.type === 'success'
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                : 'border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        {toast.type === 'error' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>{toast.message}</span>
                    </div>
                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setToast(null)}
                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-lg px-2 text-xs font-bold underline hover:opacity-80 ${FOCUS_RING}`}
                    >
                        <X className="w-3.5 h-3.5" />
                        Dismiss
                    </button>
                </div>
            )}

            {batchErrorBanner && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>{batchErrorBanner}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setBatchErrorBanner('')}
                        className={`min-h-[44px] md:min-h-[36px] px-2 text-[11px] font-bold underline hover:opacity-80 ${FOCUS_RING}`}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* Multi-File Drag & Drop Zone */}
            <div
                onDragEnter={(e) => {
                    e.preventDefault();
                    dragDepthRef.current += 1;
                    setIsDragging(true);
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                }}
                onDragLeave={(e) => {
                    e.preventDefault();
                    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
                    if (dragDepthRef.current === 0) setIsDragging(false);
                }}
                onDrop={(e) => {
                    e.preventDefault();
                    dragDepthRef.current = 0;
                    setIsDragging(false);
                    if (e.dataTransfer.files?.length && !isProcessing) {
                        void handleProcessFiles(e.dataTransfer.files);
                    }
                }}
                className={`rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center space-y-4 shadow-sm transition-colors motion-reduce:transition-none ${isDragging
                        ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]'
                    }`}
            >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                    {isProcessing ? (
                        <ScanLine className="w-6 h-6 animate-pulse motion-reduce:animate-none" />
                    ) : (
                        <Upload className="w-6 h-6" />
                    )}
                </div>
                <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        {isProcessing ? progressLabel : 'Drop Multiple PDF Invoices, Credit Notes, or Receipt Photos (JPG, PNG, WebP)'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                        Digital PDFs parse instantaneously via X/Y coordinate reconstruction; scanned PDFs &amp; thermal receipt photos
                        automatically reuse a single local WASM OCR worker with contrast enhancement.
                    </p>
                </div>

                {/* Streaming Progress Bar + Cancel Button */}
                {isProcessing && progressState && (
                    <div className="max-w-md mx-auto space-y-2">
                        <div
                            role="progressbar"
                            aria-label="Batch extraction progress"
                            aria-valuenow={progressState.current}
                            aria-valuemin={0}
                            aria-valuemax={progressState.total}
                            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                        >
                            <div
                                className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all motion-reduce:transition-none"
                                style={{
                                    width: `${Math.min(100, Math.round((progressState.current / Math.max(1, progressState.total)) * 100))}%`,
                                }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            <span className="truncate max-w-[260px]">{progressState.fileName}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    abortBatchRef.current = true;
                                }}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 ${FOCUS_RING}`}
                            >
                                <X className="w-3.5 h-3.5" />
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                    onChange={(e) => {
                        if (e.target.files?.length) void handleProcessFiles(e.target.files);
                        e.target.value = '';
                    }}
                    className="hidden"
                />

                <input
                    ref={jsonImportInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleImportJson(file);
                        e.target.value = '';
                    }}
                    className="hidden"
                />

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => fileInputRef.current?.click()}
                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2.5 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Upload className="w-4 h-4" />
                        Select PDFs / Receipt Images
                    </button>
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={handleLoadSamples}
                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        Load 5 Global Samples (US + EU Discount + UK + Credit Note + Duplicate)
                    </button>
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => jsonImportInputRef.current?.click()}
                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <FileUp className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                        Import JSON
                    </button>
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={handleAddManualRow}
                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Plus className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                        Add Manual Row
                    </button>
                    {undoStack.length > 0 && (
                        <button
                            type="button"
                            onClick={handleUndo}
                            className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            <Undo2 className="w-3.5 h-3.5" />
                            Undo ({undoStack.length})
                        </button>
                    )}
                    {records.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                pushUndoSnapshot(recordsRef.current);
                                setRecords([]);
                                setExpandedRowId('');
                                setBatchErrorBanner('');
                                announceAndToast('info', 'Cleared batch.');
                            }}
                            className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear Batch ({records.length})
                        </button>
                    )}
                </div>
            </div>

            {/* Executive Batch KPI Strip (Clickable Filter Shortcuts) + 6 Accounting Exports */}
            {audit.totalDocs > 0 && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                        <button
                            type="button"
                            aria-pressed={filterMode === 'all' && activeTab === 'batch'}
                            onClick={() => handleKpiFilterJump('all')}
                            className={`text-left rounded-2xl border p-4 bg-white dark:bg-[#111827] transition motion-reduce:transition-none hover:border-blue-500 ${FOCUS_RING} ${filterMode === 'all' && activeTab === 'batch'
                                    ? 'border-blue-500 ring-1 ring-blue-500/40'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                        >
                            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Documents Extracted</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-slate-900 dark:text-white">{audit.totalDocs}</div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-400">{audit.totalLineItems} line items parsed</div>
                        </button>
                        <button
                            type="button"
                            aria-pressed={filterMode === 'matched' && activeTab === 'batch'}
                            onClick={() => handleKpiFilterJump('matched')}
                            className={`text-left rounded-2xl border p-4 bg-white dark:bg-[#111827] transition motion-reduce:transition-none hover:border-emerald-500 ${FOCUS_RING} ${filterMode === 'matched' && activeTab === 'batch'
                                    ? 'border-emerald-500 ring-1 ring-emerald-500/40'
                                    : 'border-emerald-200 dark:border-emerald-900'
                                }`}
                        >
                            <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400">Math Reconciled</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                                {audit.matchedCount} / {audit.totalDocs}
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-400">Sub - Disc + Tax + Tip = Total</div>
                        </button>
                        <button
                            type="button"
                            aria-pressed={filterMode === 'review' && activeTab === 'batch'}
                            onClick={() => handleKpiFilterJump('review')}
                            className={`text-left rounded-2xl border p-4 bg-white dark:bg-[#111827] transition motion-reduce:transition-none hover:border-amber-500 ${FOCUS_RING} ${filterMode === 'review' && activeTab === 'batch'
                                    ? 'border-amber-500 ring-1 ring-amber-500/40'
                                    : 'border-amber-200 dark:border-amber-900'
                                }`}
                        >
                            <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-400">Needs Review</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-amber-700 dark:text-amber-400">
                                {audit.needsReviewCount}
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-400">Click to filter flagged rows</div>
                        </button>
                        <button
                            type="button"
                            aria-pressed={filterMode === 'duplicates' && activeTab === 'batch'}
                            onClick={() => handleKpiFilterJump('duplicates')}
                            className={`text-left rounded-2xl border p-4 bg-white dark:bg-[#111827] transition motion-reduce:transition-none hover:border-purple-500 ${FOCUS_RING} ${filterMode === 'duplicates' && activeTab === 'batch'
                                    ? 'border-purple-500 ring-1 ring-purple-500/40'
                                    : 'border-purple-200 dark:border-purple-900'
                                }`}
                        >
                            <div className="text-[11px] font-semibold text-purple-800 dark:text-purple-400">Duplicates Flagged</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-purple-700 dark:text-purple-400">
                                {audit.duplicateCount}
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-400">Auto-excluded from QBO/Xero</div>
                        </button>
                        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Net Totals by Currency</div>
                            <div className="mt-1 space-y-0.5 font-mono text-[11px] font-bold text-slate-900 dark:text-slate-100">
                                {Object.entries(audit.totalsByCurrency).map(([cur, v]) => (
                                    <div key={cur}>
                                        {cur}: {v.spend.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Tax: {v.tax.toFixed(2)})
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 6 Accounting Export Buttons + Copy JSON + Xero GL Mapper Toggle */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-400 mr-1">Export Batch:</span>
                            <button
                                type="button"
                                disabled={isExportingXlsx}
                                onClick={() => void handleExport('xlsx')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-3.5 py-1.5 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                {isExportingXlsx ? 'Building Excel...' : '3-Sheet Excel (.xlsx)'}
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleExport('qbo_csv')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-emerald-300 dark:border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Download className="w-3.5 h-3.5" />
                                QuickBooks CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleExport('xero_csv')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-cyan-300 dark:border-cyan-800 px-3 py-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-950/30 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Download className="w-3.5 h-3.5" />
                                Xero Bills CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleExport('expensify_csv')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Download className="w-3.5 h-3.5" />
                                Expensify / Concur CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleExport('clean_csv')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Download className="w-3.5 h-3.5" />
                                Clean CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleExport('json')}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Code2 className="w-3.5 h-3.5" />
                                JSON
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleCopyJson()}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedJson ? 'Copied' : 'Copy JSON'}
                            </button>
                            <button
                                type="button"
                                aria-expanded={showXeroDrawer}
                                onClick={() => setShowXeroDrawer((v) => !v)}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${showXeroDrawer
                                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-200'
                                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500'
                                    }`}
                            >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                Xero GL Codes
                            </button>
                        </div>

                        {/* Collapsible Custom Xero GL Account Code Mapper (uses styled div, zero new headings) */}
                        {showXeroDrawer && (
                            <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-cyan-950/20 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                                        Xero GL Account Codes (Overrides *AccountCode in Xero Bills CSV)
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomXeroCodes({ ...DEFAULT_XERO_ACCOUNT_CODES });
                                            announceAndToast('info', 'Reset Xero GL account codes to defaults.');
                                        }}
                                        className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 ${FOCUS_RING}`}
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        Reset Defaults
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                    {EXPENSE_CATEGORIES.map((cat) => (
                                        <div key={cat} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5">
                                            <label
                                                htmlFor={`xero-gl-${cat}`}
                                                className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate"
                                                title={cat}
                                            >
                                                {cat}
                                            </label>
                                            <input
                                                id={`xero-gl-${cat}`}
                                                type="text"
                                                value={customXeroCodes[cat]}
                                                onChange={(e) =>
                                                    setCustomXeroCodes((prev) => ({ ...prev, [cat]: e.target.value }))
                                                }
                                                className={`w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono text-base sm:text-xs font-bold text-slate-900 dark:text-white ${INPUT_FOCUS_RING}`}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Main 3-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div
                    role="tablist"
                    aria-label="Invoice extraction workbench views"
                    className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5"
                >
                    {(
                        [
                            ['batch', `Extracted Batch & Inline Editor (${audit.totalDocs})`, Layers],
                            ['line_items', `Line Items & Categories (${audit.totalLineItems})`, FileText],
                            ['paste', 'Raw Text Paste / OCR Inspector', ClipboardPaste],
                        ] as const
                    ).map(([id, label, Icon]) => (
                        <button
                            key={id}
                            ref={(el) => {
                                tabRefs.current[id] = el;
                            }}
                            id={`tab-${id}`}
                            role="tab"
                            type="button"
                            aria-selected={activeTab === id}
                            aria-controls={`panel-${id}`}
                            tabIndex={activeTab === id ? 0 : -1}
                            onClick={() => setActiveTab(id)}
                            onKeyDown={(e) => handleTabKeyDown(e, id)}
                            className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${activeTab === id
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* TAB 1: EXTRACTED BATCH + INLINE CELL EDITOR + AUDIT WARNINGS */}
                {activeTab === 'batch' && (
                    <div id="panel-batch" role="tabpanel" aria-labelledby="tab-batch" className="p-5 space-y-4">
                        {audit.records.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-600 dark:text-slate-400 space-y-3">
                                <p>
                                    No documents extracted yet. Drop PDFs/receipt images above, click{' '}
                                    <strong>Load 5 Global Samples</strong>, or add a manual row to start.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Search, Filter & Bulk Actions Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            aria-label="Filter extracted documents"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search vendor, invoice #, tax ID, file..."
                                            className={`min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-3 py-1.5 text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                        {(
                                            [
                                                ['all', `All (${audit.totalDocs})`],
                                                ['matched', `Matched (${audit.matchedCount})`],
                                                ['review', `Needs Review (${audit.needsReviewCount})`],
                                                ['duplicates', `Duplicates (${audit.duplicateCount})`],
                                            ] as const
                                        ).map(([mode, label]) => (
                                            <button
                                                key={mode}
                                                type="button"
                                                aria-pressed={filterMode === mode}
                                                onClick={() => setFilterMode(mode)}
                                                className={`min-h-[44px] md:min-h-[34px] rounded-lg px-2.5 py-1 transition motion-reduce:transition-none ${FOCUS_RING} ${filterMode === mode
                                                        ? 'bg-slate-900 dark:bg-blue-600 text-white'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Compact Bulk Actions Strip */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-slate-600 dark:text-slate-400">Bulk Actions:</span>
                                        <select
                                            aria-label="Bulk Expense Category"
                                            value={bulkCategory}
                                            onChange={(e) => setBulkCategory(e.target.value as ExpenseCategory)}
                                            className={`min-h-[44px] md:min-h-[32px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-semibold text-slate-800 dark:text-slate-200 ${INPUT_FOCUS_RING}`}
                                        >
                                            {EXPENSE_CATEGORIES.map((c) => (
                                                <option key={c} value={c}>
                                                    {c}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={filteredRecords.length === 0}
                                            onClick={handleBulkApplyCategory}
                                            className={`min-h-[44px] md:min-h-[32px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-50 ${FOCUS_RING}`}
                                        >
                                            Apply to Visible ({filteredRecords.length})
                                        </button>
                                    </div>
                                    {audit.duplicateCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveAllDuplicates}
                                            className={`min-h-[44px] md:min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/30 px-2.5 py-1 text-xs font-bold text-purple-800 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-950/50 ${FOCUS_RING}`}
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Remove All Duplicates ({audit.duplicateCount})
                                        </button>
                                    )}
                                </div>

                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                                                <th scope="col" className="py-2.5 px-2.5">Audit</th>
                                                <th scope="col" className="py-2.5 px-2.5">Vendor / File</th>
                                                <th scope="col" className="py-2.5 px-2">Invoice #</th>
                                                <th scope="col" className="py-2.5 px-2">Date</th>
                                                <th scope="col" className="py-2.5 px-2">Category</th>
                                                <th scope="col" className="py-2.5 px-2">Cur</th>
                                                <th scope="col" className="py-2.5 px-2">Subtotal</th>
                                                <th scope="col" className="py-2.5 px-2">Discount</th>
                                                <th scope="col" className="py-2.5 px-2">Tax / VAT</th>
                                                <th scope="col" className="py-2.5 px-2">Tip / Ship</th>
                                                <th scope="col" className="py-2.5 px-2">Total</th>
                                                <th scope="col" className="py-2.5 px-2">
                                                    <span className="sr-only">Actions</span>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {filteredRecords.map((r) => {
                                                const isExpanded = expandedRowId === r.id;
                                                return (
                                                    <React.Fragment key={r.id}>
                                                        <tr
                                                            className={
                                                                r.isDuplicate
                                                                    ? 'bg-purple-50/40 dark:bg-purple-950/20'
                                                                    : r.extractionError
                                                                        ? 'bg-rose-50/40 dark:bg-rose-950/20'
                                                                        : ''
                                                            }
                                                        >
                                                            <td className="py-2 px-2.5 space-y-1">
                                                                <button
                                                                    type="button"
                                                                    aria-expanded={isExpanded}
                                                                    aria-label={`Inspect audit details for ${r.vendorName}`}
                                                                    onClick={() => setExpandedRowId(isExpanded ? '' : r.id)}
                                                                    title={
                                                                        r.warnings.length > 0
                                                                            ? r.warnings.join('\n')
                                                                            : 'Inspect metadata & warnings'
                                                                    }
                                                                    className={`min-h-[44px] sm:min-h-[32px] flex items-center gap-1 rounded-lg px-1 hover:opacity-80 ${FOCUS_RING}`}
                                                                >
                                                                    {r.mathStatus === 'matched' && !r.extractionError ? (
                                                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                                                    ) : (
                                                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                                                    )}
                                                                    <span className="font-mono font-bold text-[11px]">{r.confidenceScore}%</span>
                                                                    {isExpanded ? (
                                                                        <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                                                                    ) : (
                                                                        <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                                                    )}
                                                                </button>
                                                                {r.warnings.length > 0 && (
                                                                    <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-400">
                                                                        {r.warnings.length} warning{r.warnings.length > 1 ? 's' : ''}
                                                                    </div>
                                                                )}
                                                                {r.isDuplicate && (
                                                                    <span className="inline-block rounded-full bg-purple-700 text-white px-2 py-0.5 text-[9px] font-bold">
                                                                        DUPLICATE
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-2 px-2.5 min-w-[165px] space-y-1">
                                                                <input
                                                                    type="text"
                                                                    aria-label="Vendor Name"
                                                                    value={r.vendorName}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { vendorName: e.target.value })}
                                                                    className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-semibold ${INPUT_FOCUS_RING}`}
                                                                />
                                                                <div
                                                                    className="text-[10px] text-slate-600 dark:text-slate-400 truncate max-w-[180px]"
                                                                    title={r.fileName}
                                                                >
                                                                    {r.documentType} · {r.fileName}
                                                                </div>
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="text"
                                                                    aria-label="Invoice Number"
                                                                    value={r.invoiceNumber}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { invoiceNumber: e.target.value })}
                                                                    className={`w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="text"
                                                                    aria-label="Issue Date"
                                                                    value={r.issueDate}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { issueDate: e.target.value })}
                                                                    placeholder="YYYY-MM-DD"
                                                                    className={`w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <select
                                                                    aria-label="Expense Category"
                                                                    value={r.category}
                                                                    onChange={(e) =>
                                                                        handleUpdateRecord(r.id, {
                                                                            category: e.target.value as ExpenseCategory,
                                                                        })
                                                                    }
                                                                    className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                >
                                                                    {EXPENSE_CATEGORIES.map((c) => (
                                                                        <option key={c} value={c}>
                                                                            {c}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <select
                                                                    aria-label="Currency"
                                                                    value={r.currency}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { currency: e.target.value })}
                                                                    className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 font-mono font-bold text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                >
                                                                    {SUPPORTED_CURRENCIES.map((cur) => (
                                                                        <option key={cur} value={cur}>
                                                                            {cur}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <SmoothNumberInput
                                                                    value={r.subtotal}
                                                                    ariaLabel="Subtotal"
                                                                    onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                    onCommit={(next) => handleUpdateRecord(r.id, { subtotal: next })}
                                                                    className={`w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <SmoothNumberInput
                                                                    value={r.discountAmount}
                                                                    ariaLabel="Discount"
                                                                    onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                    onCommit={(next) => handleUpdateRecord(r.id, { discountAmount: next })}
                                                                    className={`w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <SmoothNumberInput
                                                                    value={r.taxAmount}
                                                                    ariaLabel="Tax or VAT"
                                                                    onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                    onCommit={(next) => handleUpdateRecord(r.id, { taxAmount: next })}
                                                                    className={`w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <SmoothNumberInput
                                                                    value={r.tipOrShipping}
                                                                    ariaLabel="Tip or Shipping"
                                                                    onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                    onCommit={(next) => handleUpdateRecord(r.id, { tipOrShipping: next })}
                                                                    className={`w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <SmoothNumberInput
                                                                    value={r.grandTotal}
                                                                    ariaLabel="Grand Total"
                                                                    onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                    onCommit={(next) => handleUpdateRecord(r.id, { grandTotal: next })}
                                                                    className={`w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-mono font-bold ${INPUT_FOCUS_RING}`}
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Remove row ${r.vendorName}`}
                                                                    onClick={() => handleRemoveRecord(r.id)}
                                                                    className={`min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 ${FOCUS_RING}`}
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </td>
                                                        </tr>

                                                        {/* Expandable Audit Details, Warnings, 1-Click Fixes & Metadata Drawer */}
                                                        {isExpanded && (
                                                            <tr className="bg-slate-50/80 dark:bg-slate-900/60">
                                                                <td colSpan={12} className="p-4 space-y-3">
                                                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                                                        <div>
                                                                            <label
                                                                                htmlFor={`doc-type-${r.id}`}
                                                                                className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1"
                                                                            >
                                                                                Document Type
                                                                            </label>
                                                                            <select
                                                                                id={`doc-type-${r.id}`}
                                                                                aria-label="Document Type"
                                                                                value={r.documentType}
                                                                                onChange={(e) =>
                                                                                    handleUpdateRecord(
                                                                                        r.id,
                                                                                        { documentType: e.target.value as ExtractedDocType },
                                                                                        true
                                                                                    )
                                                                                }
                                                                                className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                            >
                                                                                <option value="Invoice">Invoice</option>
                                                                                <option value="Receipt">Receipt</option>
                                                                                <option value="Credit Note">Credit Note</option>
                                                                            </select>
                                                                        </div>
                                                                        <div>
                                                                            <label
                                                                                htmlFor={`due-date-${r.id}`}
                                                                                className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1"
                                                                            >
                                                                                Due Date
                                                                            </label>
                                                                            <input
                                                                                id={`due-date-${r.id}`}
                                                                                type="text"
                                                                                aria-label="Due Date"
                                                                                value={r.dueDate}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { dueDate: e.target.value })}
                                                                                placeholder="YYYY-MM-DD"
                                                                                className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <label
                                                                                htmlFor={`tax-id-${r.id}`}
                                                                                className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1"
                                                                            >
                                                                                Vendor Tax ID (VAT / GSTIN / EIN)
                                                                            </label>
                                                                            <input
                                                                                id={`tax-id-${r.id}`}
                                                                                type="text"
                                                                                aria-label="Vendor Tax ID"
                                                                                value={r.vendorTaxId}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { vendorTaxId: e.target.value })}
                                                                                className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <label
                                                                                htmlFor={`pay-ref-${r.id}`}
                                                                                className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1"
                                                                            >
                                                                                Payment Reference / IBAN
                                                                            </label>
                                                                            <input
                                                                                id={`pay-ref-${r.id}`}
                                                                                type="text"
                                                                                aria-label="Payment Reference"
                                                                                value={r.paymentReference}
                                                                                onChange={(e) =>
                                                                                    handleUpdateRecord(r.id, { paymentReference: e.target.value })
                                                                                }
                                                                                className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                                            />
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <div className="space-y-1">
                                                                            {r.warnings.length > 0 ? (
                                                                                r.warnings.map((w, idx) => (
                                                                                    <div
                                                                                        key={idx}
                                                                                        className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
                                                                                    >
                                                                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                                                                        <span>{w}</span>
                                                                                    </div>
                                                                                ))
                                                                            ) : (
                                                                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                                                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                                                                    <span>All reconciliation checks passed with zero warnings.</span>
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleRecalculateTotal(r)}
                                                                                className={`min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 ${FOCUS_RING}`}
                                                                            >
                                                                                <Calculator className="w-3 h-3" />
                                                                                Recalculate Total
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleFlipCreditNoteSigns(r)}
                                                                                className={`min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-2.5 py-1 text-[11px] font-bold text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/50 ${FOCUS_RING}`}
                                                                            >
                                                                                <ArrowLeftRight className="w-3 h-3" />
                                                                                {r.grandTotal < 0 ? 'Flip Signs (Invoice)' : 'Flip Signs (Credit Note)'}
                                                                            </button>
                                                                            {(r.isDuplicate || r.ignoreDuplicate) && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        handleUpdateRecord(
                                                                                            r.id,
                                                                                            { ignoreDuplicate: !r.ignoreDuplicate },
                                                                                            true
                                                                                        )
                                                                                    }
                                                                                    className={`min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-purple-300 dark:border-purple-800 px-2.5 py-1 text-[11px] font-bold text-purple-800 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/30 ${FOCUS_RING}`}
                                                                                >
                                                                                    <RotateCcw className="w-3 h-3" />
                                                                                    {r.ignoreDuplicate
                                                                                        ? 'Restore Duplicate Flag'
                                                                                        : 'Mark as Unique (Include in Exports)'}
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setInspectedDocId(r.id);
                                                                                    setActiveTab('paste');
                                                                                }}
                                                                                className={`min-h-[44px] sm:min-h-[32px] rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 ${FOCUS_RING}`}
                                                                            >
                                                                                Inspect Raw Text
                                                                            </button>
                                                                        </div>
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
                            </>
                        )}
                    </div>
                )}

                {/* TAB 2: EXTRACTED LINE ITEMS (INLINE EDITOR) & CURRENCY-SAFE CATEGORY TOTALS */}
                {activeTab === 'line_items' && (
                    <div id="panel-line_items" role="tabpanel" aria-labelledby="tab-line_items" className="p-5 space-y-5 text-xs">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Spend by Expense Category (Per Currency)
                                    </h3>
                                    {!audit.isSingleCurrency && (
                                        <span className="rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold">
                                            Multi-Currency Separated
                                        </span>
                                    )}
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800">
                                                <th scope="col" className="py-2 px-3">Currency</th>
                                                <th scope="col" className="py-2 px-3">Category</th>
                                                <th scope="col" className="py-2 px-3 text-right">Docs</th>
                                                <th scope="col" className="py-2 px-3 text-right">Net Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {Object.entries(audit.totalsByCategoryByCurrency).flatMap(([cur, catMap]) =>
                                                Object.entries(catMap).map(([cat, v]) => (
                                                    <tr key={`${cur}-${cat}`}>
                                                        <td className="py-2 px-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                                                            {cur}
                                                        </td>
                                                        <td className="py-2 px-3 font-semibold">{cat}</td>
                                                        <td className="py-2 px-3 text-right font-mono">{v.count}</td>
                                                        <td className="py-2 px-3 text-right font-mono font-bold">
                                                            {cur} {v.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Extracted Line Items ({audit.totalLineItems})
                                    </h3>
                                    {activeLineItemDoc && (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <select
                                                aria-label="Select document for line-item editing"
                                                value={activeLineItemDoc.id}
                                                onChange={(e) => setLineItemDocId(e.target.value)}
                                                className={`min-h-[44px] md:min-h-[36px] max-w-[170px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-base sm:text-xs font-semibold ${INPUT_FOCUS_RING}`}
                                            >
                                                {audit.records.map((r) => (
                                                    <option key={r.id} value={r.id}>
                                                        {r.vendorName} ({r.lineItems.length})
                                                    </option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => handleAddLineItem(activeLineItemDoc.id)}
                                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 ${FOCUS_RING}`}
                                            >
                                                <Plus className="w-3 h-3" />
                                                Add Item
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleSyncSubtotalFromLineItems(activeLineItemDoc)}
                                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 ${FOCUS_RING}`}
                                            >
                                                <Calculator className="w-3 h-3" />
                                                Sync Subtotal
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-80">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                            <tr>
                                                <th scope="col" className="py-2 px-2.5">Description</th>
                                                <th scope="col" className="py-2 px-2 text-right">Qty</th>
                                                <th scope="col" className="py-2 px-2 text-right">Unit</th>
                                                <th scope="col" className="py-2 px-2 text-right">Total</th>
                                                <th scope="col" className="py-2 px-2">
                                                    <span className="sr-only">Remove line item</span>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {activeLineItemDoc && activeLineItemDoc.lineItems.length > 0 ? (
                                                activeLineItemDoc.lineItems.map((li, idx) => (
                                                    <tr key={`${activeLineItemDoc.id}-${idx}`}>
                                                        <td className="py-1.5 px-2.5 min-w-[160px]">
                                                            <input
                                                                type="text"
                                                                aria-label={`Line item ${idx + 1} description`}
                                                                value={li.description}
                                                                onChange={(e) =>
                                                                    handleUpdateLineItem(activeLineItemDoc.id, idx, {
                                                                        description: e.target.value,
                                                                    })
                                                                }
                                                                className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-1.5 px-2">
                                                            <SmoothNumberInput
                                                                value={li.quantity}
                                                                ariaLabel={`Line item ${idx + 1} quantity`}
                                                                onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                onCommit={(next) =>
                                                                    handleUpdateLineItem(
                                                                        activeLineItemDoc.id,
                                                                        idx,
                                                                        { quantity: next },
                                                                        true
                                                                    )
                                                                }
                                                                className={`w-16 text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-1.5 px-2">
                                                            <SmoothNumberInput
                                                                value={li.unitPrice}
                                                                ariaLabel={`Line item ${idx + 1} unit price`}
                                                                onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                onCommit={(next) =>
                                                                    handleUpdateLineItem(
                                                                        activeLineItemDoc.id,
                                                                        idx,
                                                                        { unitPrice: next },
                                                                        true
                                                                    )
                                                                }
                                                                className={`w-20 text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-1.5 px-2">
                                                            <SmoothNumberInput
                                                                value={li.lineTotal}
                                                                ariaLabel={`Line item ${idx + 1} total`}
                                                                onBeforeFirstChange={() => pushUndoSnapshot(recordsRef.current)}
                                                                onCommit={(next) =>
                                                                    handleUpdateLineItem(
                                                                        activeLineItemDoc.id,
                                                                        idx,
                                                                        { lineTotal: next },
                                                                        false
                                                                    )
                                                                }
                                                                className={`w-24 text-right rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 font-mono font-bold text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                                            />
                                                        </td>
                                                        <td className="py-1.5 px-2 text-right">
                                                            <button
                                                                type="button"
                                                                aria-label={`Remove line item ${idx + 1}`}
                                                                onClick={() => handleRemoveLineItem(activeLineItemDoc.id, idx)}
                                                                className={`min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 ${FOCUS_RING}`}
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5} className="py-6 text-center text-slate-600 dark:text-slate-400">
                                                        {activeLineItemDoc
                                                            ? 'No line items parsed for this document yet. Click Add Item to insert one.'
                                                            : 'Extract or add a document first to inspect or edit line items.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: RAW TEXT PASTE & OCR INSPECTOR */}
                {activeTab === 'paste' && (
                    <div
                        id="panel-paste"
                        role="tabpanel"
                        aria-labelledby="tab-paste"
                        className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs"
                    >
                        <div className="space-y-3">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Paste Email Invoice or Raw Receipt Text
                            </h3>
                            <input
                                type="text"
                                aria-label="Pasted Document Name"
                                value={pasteFileName}
                                onChange={(e) => setPasteFileName(e.target.value)}
                                placeholder="Document Name"
                                className={`min-h-[44px] md:min-h-[36px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                            />
                            <textarea
                                rows={7}
                                aria-label="Raw Invoice or Receipt Text"
                                value={pasteText}
                                onChange={(e) => setPasteText(e.target.value)}
                                placeholder="Paste raw invoice or receipt text here to parse and add to your batch..."
                                className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                            />
                            <button
                                type="button"
                                onClick={handleParsePasted}
                                className={`min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                Parse &amp; Add to Batch
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Extracted Text / OCR Inspector</h3>
                                {audit.records.length > 0 && (
                                    <select
                                        aria-label="Inspect Document"
                                        value={inspectedDoc?.id || ''}
                                        onChange={(e) => setInspectedDocId(e.target.value)}
                                        className={`min-h-[44px] md:min-h-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-base sm:text-xs ${INPUT_FOCUS_RING}`}
                                    >
                                        {audit.records.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.fileName}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] overflow-auto max-h-64 whitespace-pre-wrap">
                                {inspectedDoc
                                    ? inspectedDoc.rawText || '(No text extracted)'
                                    : 'Extract a document to inspect its raw PDF/OCR text.'}
                            </pre>
                        </div>
                    </div>
                )}

                {/* Subtle Keyboard Shortcut Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 px-5 py-2 text-[11px] text-slate-600 dark:text-slate-400">
                    <span>
                        Shortcuts: <kbd className="rounded border border-slate-300 dark:border-slate-700 px-1 py-0.5 font-mono text-[10px]">Ctrl/⌘+Z</kbd> Undo ·{' '}
                        <kbd className="rounded border border-slate-300 dark:border-slate-700 px-1 py-0.5 font-mono text-[10px]">Ctrl/⌘+Alt+C</kbd> Copy JSON ·{' '}
                        <kbd className="rounded border border-slate-300 dark:border-slate-700 px-1 py-0.5 font-mono text-[10px]">Esc</kbd> Dismiss
                    </span>
                    <span>100% client-side · Zero files uploaded</span>
                </div>
            </div>
        </div>
    );
}
// END OF FILE: BatchInvoiceExtractor.tsx