'use client';

import React, { useState, useMemo, useRef } from 'react';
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
} from 'lucide-react';
import {
    EXPENSE_CATEGORIES,
    SAMPLE_GLOBAL_INVOICES,
    SUPPORTED_CURRENCIES,
    exportExtractedInvoices,
    parseInvoiceOrReceiptText,
    recomputeBatchAudit,
    type AccountingExportFormat,
    type DateOrderPreference,
    type ExpenseCategory,
    type ExtractedDocType,
    type ExtractedInvoiceRecord,
} from '@/lib/batchInvoiceExtractorEngine';
import { loadBrowserPdfJs } from '@/lib/pdfClientEngine';
import { loadBrowserTesseract } from '@/lib/bankStatementConverterEngine';

const MAX_DIGITAL_PDF_PAGES = 20;
const MAX_OCR_PDF_PAGES = 4;

interface PdfTextItemLike {
    str?: string;
    transform?: number[];
}

interface TesseractWorkerLike {
    recognize: (image: HTMLCanvasElement) => Promise<{ data?: { text?: string } }>;
    terminate: () => Promise<unknown>;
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

/** Lazy reusable Tesseract WASM worker for an entire batch (avoids re-init per file) */
class BatchOcrSession {
    private worker: TesseractWorkerLike | null = null;

    async recognizeCanvases(canvases: HTMLCanvasElement[]): Promise<string[]> {
        if (!this.worker) {
            const tesseract = await loadBrowserTesseract();
            if (!tesseract) {
                throw new Error('Local WebAssembly OCR engine failed to load.');
            }
            this.worker = (await tesseract.createWorker('eng', 1)) as unknown as TesseractWorkerLike;
        }
        const texts: string[] = [];
        for (const canvas of canvases) {
            const res = await this.worker.recognize(canvas);
            texts.push(res.data?.text || '');
        }
        return texts;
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
    ocrSession: BatchOcrSession
): Promise<{ text: string; source: 'pdf_text' | 'ocr_scan' }> {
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
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise;
        try {
            const pageTexts: string[] = [];
            const maxPages = Math.min(pdf.numPages, MAX_DIGITAL_PDF_PAGES);

            for (let p = 1; p <= maxPages; p++) {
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

            // Scanned / image-only PDF fallback -> render up to 4 pages to Canvas & run reusable local WASM OCR
            const ocrCanvases: HTMLCanvasElement[] = [];
            const ocrPages = Math.min(pdf.numPages, MAX_OCR_PDF_PAGES);
            for (let p = 1; p <= ocrPages; p++) {
                const page = await pdf.getPage(p);
                const viewport = page.getViewport({ scale: 2.0 });
                const canvas = document.createElement('canvas');
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                    await page.render({ canvasContext: ctx, viewport }).promise;
                    enhanceCanvasForOcr(canvas);
                    ocrCanvases.push(canvas);
                }
            }
            if (ocrCanvases.length === 0) {
                return { text: '', source: 'ocr_scan' };
            }
            const ocrChunks = await ocrSession.recognizeCanvases(ocrCanvases);
            return { text: ocrChunks.join('\n'), source: 'ocr_scan' };
        } finally {
            pdf.destroy?.();
        }
    }

    // Image receipt (JPG, PNG, WebP) -> Canvas contrast boost + reusable local WASM OCR
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
        bitmap.close();
        return { text: '', source: 'ocr_scan' };
    }
    try {
        ctx.drawImage(bitmap, 0, 0);
    } finally {
        bitmap.close();
    }
    enhanceCanvasForOcr(canvas);
    const [text = ''] = await ocrSession.recognizeCanvases([canvas]);
    return { text, source: 'ocr_scan' };
}

type BatchFilterMode = 'all' | 'matched' | 'review' | 'duplicates';

export default function BatchInvoiceExtractor() {
    const [records, setRecords] = useState<ExtractedInvoiceRecord[]>([]);
    const [datePref, setDatePref] = useState<DateOrderPreference>('auto');
    const [activeTab, setActiveTab] = useState<'batch' | 'line_items' | 'paste'>('batch');
    const [filterMode, setFilterMode] = useState<BatchFilterMode>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [expandedRowId, setExpandedRowId] = useState<string>('');
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [progressLabel, setProgressLabel] = useState<string>('');
    const [batchErrorBanner, setBatchErrorBanner] = useState<string>('');
    const [copiedJson, setCopiedJson] = useState<boolean>(false);
    const [pasteFileName, setPasteFileName] = useState<string>('Email_Invoice.txt');
    const [pasteText, setPasteText] = useState<string>('');
    const [inspectedDocId, setInspectedDocId] = useState<string>('');
    const [statusMessage, setStatusMessage] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement | null>(null);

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

    const handleLoadSamples = () => {
        const parsed = SAMPLE_GLOBAL_INVOICES.map((s, idx) =>
            parseInvoiceOrReceiptText(s.rawText, s.fileName, 'sample', datePref, `sample-${idx + 1}`)
        );
        setRecords(parsed);
        setBatchErrorBanner('');
        setFilterMode('all');
        setSearchQuery('');
        setActiveTab('batch');
        setStatusMessage(`Loaded ${parsed.length} global sample documents (US, EU w/ discount, UK receipt, Credit Note & duplicate).`);
    };

    const handleProcessFiles = async (fileList: FileList | File[]) => {
        const files = Array.from(fileList).filter((f) => /\.(pdf|png|jpe?g|webp|txt)$/i.test(f.name));
        if (files.length === 0) {
            setStatusMessage('Please upload PDF, JPG, PNG, WebP, or TXT invoice/receipt files.');
            return;
        }

        setIsProcessing(true);
        setBatchErrorBanner('');
        const newlyExtracted: ExtractedInvoiceRecord[] = [];
        const failedNames: string[] = [];
        const ocrSession = new BatchOcrSession();

        try {
            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                setProgressLabel(`Extracting ${i + 1} / ${files.length}: ${f.name}...`);
                try {
                    const { text, source } = await extractTextFromUploadedFile(f, ocrSession);
                    newlyExtracted.push(parseInvoiceOrReceiptText(text, f.name, source, datePref));
                } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Unable to read or decode file (may be password-protected or corrupted).';
                    failedNames.push(`${f.name}: ${msg}`);
                    newlyExtracted.push(
                        parseInvoiceOrReceiptText('', f.name, 'ocr_scan', datePref, undefined, msg)
                    );
                }
            }
        } finally {
            await ocrSession.dispose();
        }

        setRecords((prev) => [...prev, ...newlyExtracted]);
        setIsProcessing(false);
        setProgressLabel('');
        setActiveTab('batch');
        if (failedNames.length > 0) {
            setBatchErrorBanner(`${failedNames.length} file(s) had extraction errors — expand the flagged row(s) below for details.`);
        }
        setStatusMessage(`Extracted ${newlyExtracted.length} document(s) locally in your browser.`);
    };

    const handleParsePasted = () => {
        if (!pasteText.trim()) return;
        const rec = parseInvoiceOrReceiptText(pasteText, pasteFileName || 'Pasted_Invoice.txt', 'raw_paste', datePref);
        setRecords((prev) => [...prev, rec]);
        setPasteText('');
        setActiveTab('batch');
        setStatusMessage(`Parsed ${rec.vendorName} (${rec.currency} ${rec.grandTotal}).`);
    };

    const handleUpdateRecord = (id: string, patch: Partial<ExtractedInvoiceRecord>) => {
        setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    };

    const handleRemoveRecord = (id: string) => {
        setRecords((prev) => prev.filter((r) => r.id !== id));
        if (expandedRowId === id) setExpandedRowId('');
    };

    const handleExport = (format: AccountingExportFormat) => {
        if (audit.totalDocs === 0) return;
        const out = exportExtractedInvoices(audit, format);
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

    const handleCopyJson = async () => {
        if (audit.totalDocs === 0) return;
        try {
            const out = exportExtractedInvoices(audit, 'json');
            await navigator.clipboard.writeText(out.textContent || '');
            setCopiedJson(true);
            setStatusMessage('Copied structured JSON audit to clipboard.');
            setTimeout(() => setCopiedJson(false), 1800);
        } catch {
            setStatusMessage('Clipboard permission blocked — use the JSON download button instead.');
        }
    };

    const inspectedDoc = audit.records.find((r) => r.id === inspectedDocId) || audit.records[0] || null;

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy Banner & Date Format Control */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local PDF &amp; Receipt OCR:</strong> Digital PDFs (up to {MAX_DIGITAL_PDF_PAGES} pages/doc) &amp; scanned receipts (up to {MAX_OCR_PDF_PAGES} OCR pages/doc) process locally in RAM — zero cloud uploads, unlimited files.
                    </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">Date Order:</span>
                    <select
                        aria-label="Date Order Preference"
                        value={datePref}
                        onChange={(e) => {
                            const nextPref = e.target.value as DateOrderPreference;
                            setDatePref(nextPref);
                            setRecords((prev) =>
                                prev.map((rec) => {
                                    if (!rec.rawText) return rec;
                                    const reparsed = parseInvoiceOrReceiptText(rec.rawText, rec.fileName, rec.source, nextPref, rec.id, rec.extractionError);
                                    return { ...rec, issueDate: reparsed.issueDate || rec.issueDate, dueDate: reparsed.dueDate || rec.dueDate };
                                })
                            );
                        }}
                        className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-bold text-slate-800 dark:text-slate-200"
                    >
                        <option value="auto">Auto (EU/ISO First)</option>
                        <option value="dmy">DD/MM/YYYY (EU / UK / Global)</option>
                        <option value="mdy">MM/DD/YYYY (US)</option>
                    </select>
                </div>
            </div>

            {batchErrorBanner && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>{batchErrorBanner}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setBatchErrorBanner('')}
                        className="text-[11px] font-bold underline hover:opacity-80"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* Multi-File Drag & Drop Zone */}
            <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.length) handleProcessFiles(e.dataTransfer.files);
                }}
                className="rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 sm:p-8 text-center space-y-4 shadow-sm"
            >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                    {isProcessing ? <ScanLine className="w-6 h-6 animate-pulse" /> : <Upload className="w-6 h-6" />}
                </div>
                <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        {isProcessing ? progressLabel : 'Drop Multiple PDF Invoices, Credit Notes, or Receipt Photos (JPG, PNG, WebP)'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto">
                        Digital PDFs parse instantaneously via X/Y coordinate reconstruction; scanned PDFs &amp; thermal receipt photos automatically reuse a single local WASM OCR worker with contrast enhancement.
                    </p>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                    onChange={(e) => {
                        if (e.target.files?.length) handleProcessFiles(e.target.files);
                        e.target.value = '';
                    }}
                    className="hidden"
                />

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2.5 text-xs font-bold text-white transition"
                    >
                        <Upload className="w-4 h-4" />
                        Select PDFs / Receipt Images
                    </button>
                    <button
                        type="button"
                        disabled={isProcessing}
                        onClick={handleLoadSamples}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                    >
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        Load 5 Global Samples (US + EU Discount + UK + Credit Note + Duplicate)
                    </button>
                    {records.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setRecords([]);
                                setExpandedRowId('');
                                setBatchErrorBanner('');
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear Batch ({records.length})
                        </button>
                    )}
                </div>
            </div>

            {/* Executive Batch KPI Strip + 6 Accounting Exports */}
            {audit.totalDocs > 0 && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] text-slate-500">Documents Extracted</div>
                            <div className="mt-1 text-xl font-black tabular-nums">{audit.totalDocs}</div>
                            <div className="text-[10px] text-slate-500">{audit.totalLineItems} line items parsed</div>
                        </div>
                        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Math Reconciled</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                                {audit.matchedCount} / {audit.totalDocs}
                            </div>
                            <div className="text-[10px] text-slate-500">Sub - Disc + Tax + Tip = Total</div>
                        </div>
                        <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] text-amber-700 dark:text-amber-400">Needs Review</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                                {audit.needsReviewCount}
                            </div>
                            <div className="text-[10px] text-slate-500">Click row chevron for warnings</div>
                        </div>
                        <div className="rounded-2xl border border-purple-200 dark:border-purple-900 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] text-purple-700 dark:text-purple-400">Duplicates Flagged</div>
                            <div className="mt-1 text-xl font-black tabular-nums text-purple-600 dark:text-purple-400">
                                {audit.duplicateCount}
                            </div>
                            <div className="text-[10px] text-slate-500">Auto-excluded from QBO/Xero</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-[11px] text-slate-500">Net Totals by Currency</div>
                            <div className="mt-1 space-y-0.5 font-mono text-[11px] font-bold">
                                {Object.entries(audit.totalsByCurrency).map(([cur, v]) => (
                                    <div key={cur}>
                                        {cur}: {v.spend.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Tax: {v.tax.toFixed(2)})
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* 6 Accounting Export Buttons + Copy JSON */}
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3">
                        <span className="text-xs font-bold text-slate-500 mr-1">Export Batch:</span>
                        <button
                            type="button"
                            onClick={() => handleExport('xlsx')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            3-Sheet Excel (.xlsx)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('qbo_csv')}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 dark:border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                        >
                            <Download className="w-3.5 h-3.5" />
                            QuickBooks CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('xero_csv')}
                            className="inline-flex items-center gap-1 rounded-xl border border-cyan-300 dark:border-cyan-800 px-3 py-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Xero Bills CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('expensify_csv')}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Expensify / Concur CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('clean_csv')}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Clean CSV
                        </button>
                        <button
                            type="button"
                            onClick={() => handleExport('json')}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                            <Code2 className="w-3.5 h-3.5" />
                            JSON
                        </button>
                        <button
                            type="button"
                            onClick={handleCopyJson}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                        >
                            {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedJson ? 'Copied' : 'Copy JSON'}
                        </button>
                    </div>
                </div>
            )}

            {/* Main 3-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    {(
                        [
                            ['batch', `Extracted Batch & Inline Editor (${audit.totalDocs})`, Layers],
                            ['line_items', `Line Items & Categories (${audit.totalLineItems})`, FileText],
                            ['paste', 'Raw Text Paste / OCR Inspector', ClipboardPaste],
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

                {/* TAB 1: EXTRACTED BATCH + INLINE CELL EDITOR + AUDIT WARNINGS */}
                {activeTab === 'batch' && (
                    <div className="p-5 space-y-4">
                        {audit.records.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-500">
                                No documents extracted yet. Drop PDFs/receipt images above or click <strong>Load 5 Global Samples</strong> to preview the accounting table.
                            </div>
                        ) : (
                            <>
                                {/* Search & Filter Controls */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            aria-label="Filter extracted documents"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search vendor, invoice #, tax ID, file..."
                                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs"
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
                                                onClick={() => setFilterMode(mode)}
                                                className={`rounded-lg px-2.5 py-1 transition ${filterMode === mode
                                                        ? 'bg-slate-900 dark:bg-blue-600 text-white'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                                <th className="py-2.5 px-2.5">Audit</th>
                                                <th className="py-2.5 px-2.5">Vendor / File</th>
                                                <th className="py-2.5 px-2">Invoice #</th>
                                                <th className="py-2.5 px-2">Date</th>
                                                <th className="py-2.5 px-2">Category</th>
                                                <th className="py-2.5 px-2">Cur</th>
                                                <th className="py-2.5 px-2">Subtotal</th>
                                                <th className="py-2.5 px-2">Discount</th>
                                                <th className="py-2.5 px-2">Tax / VAT</th>
                                                <th className="py-2.5 px-2">Tip / Ship</th>
                                                <th className="py-2.5 px-2">Total</th>
                                                <th className="py-2.5 px-2"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {filteredRecords.map((r) => {
                                                const isExpanded = expandedRowId === r.id;
                                                return (
                                                    <React.Fragment key={r.id}>
                                                        <tr className={r.isDuplicate ? 'bg-purple-50/40 dark:bg-purple-950/20' : r.extractionError ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}>
                                                            <td className="py-2 px-2.5 space-y-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setExpandedRowId(isExpanded ? '' : r.id)}
                                                                    title={r.warnings.length > 0 ? r.warnings.join('\n') : 'Inspect metadata & warnings'}
                                                                    className="flex items-center gap-1 hover:opacity-80"
                                                                >
                                                                    {r.mathStatus === 'matched' && !r.extractionError ? (
                                                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                                                    ) : (
                                                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                                                    )}
                                                                    <span className="font-mono font-bold text-[11px]">{r.confidenceScore}%</span>
                                                                    {isExpanded ? (
                                                                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                                                                    ) : (
                                                                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                                                    )}
                                                                </button>
                                                                {r.warnings.length > 0 && (
                                                                    <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                                                        {r.warnings.length} warning{r.warnings.length > 1 ? 's' : ''}
                                                                    </div>
                                                                )}
                                                                {r.isDuplicate && (
                                                                    <span className="inline-block rounded-full bg-purple-600 text-white px-2 py-0.5 text-[9px] font-bold">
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
                                                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-semibold"
                                                                />
                                                                <div className="text-[10px] text-slate-500 truncate max-w-[180px]" title={r.fileName}>
                                                                    {r.documentType} · {r.fileName}
                                                                </div>
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="text"
                                                                    aria-label="Invoice Number"
                                                                    value={r.invoiceNumber}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { invoiceNumber: e.target.value })}
                                                                    className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="text"
                                                                    aria-label="Issue Date"
                                                                    value={r.issueDate}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { issueDate: e.target.value })}
                                                                    placeholder="YYYY-MM-DD"
                                                                    className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <select
                                                                    aria-label="Expense Category"
                                                                    value={r.category}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { category: e.target.value as ExpenseCategory })}
                                                                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px]"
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
                                                                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 font-mono font-bold text-[11px]"
                                                                >
                                                                    {SUPPORTED_CURRENCIES.map((cur) => (
                                                                        <option key={cur} value={cur}>
                                                                            {cur}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    aria-label="Subtotal"
                                                                    value={r.subtotal}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { subtotal: Number(e.target.value) || 0 })}
                                                                    className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    aria-label="Discount Amount"
                                                                    value={r.discountAmount}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { discountAmount: Number(e.target.value) || 0 })}
                                                                    className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    aria-label="Tax or VAT"
                                                                    value={r.taxAmount}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { taxAmount: Number(e.target.value) || 0 })}
                                                                    className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    aria-label="Tip or Shipping"
                                                                    value={r.tipOrShipping}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { tipOrShipping: Number(e.target.value) || 0 })}
                                                                    className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <input
                                                                    type="number"
                                                                    step="0.01"
                                                                    aria-label="Grand Total"
                                                                    value={r.grandTotal}
                                                                    onChange={(e) => handleUpdateRecord(r.id, { grandTotal: Number(e.target.value) || 0 })}
                                                                    className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono font-bold"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-2">
                                                                <button
                                                                    type="button"
                                                                    aria-label="Remove Row"
                                                                    onClick={() => handleRemoveRecord(r.id)}
                                                                    className="text-slate-400 hover:text-rose-600 p-1"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </td>
                                                        </tr>

                                                        {/* Expandable Audit Details, Warnings & Metadata Drawer */}
                                                        {isExpanded && (
                                                            <tr className="bg-slate-50/80 dark:bg-slate-900/60">
                                                                <td colSpan={12} className="p-4 space-y-3">
                                                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                                                        <div>
                                                                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Document Type</label>
                                                                            <select
                                                                                aria-label="Document Type"
                                                                                value={r.documentType}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { documentType: e.target.value as ExtractedDocType })}
                                                                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs"
                                                                            >
                                                                                <option value="Invoice">Invoice</option>
                                                                                <option value="Receipt">Receipt</option>
                                                                                <option value="Credit Note">Credit Note</option>
                                                                            </select>
                                                                        </div>
                                                                        <div>
                                                                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Due Date</label>
                                                                            <input
                                                                                type="text"
                                                                                aria-label="Due Date"
                                                                                value={r.dueDate}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { dueDate: e.target.value })}
                                                                                placeholder="YYYY-MM-DD"
                                                                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs"
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Vendor Tax ID (VAT / GSTIN / EIN)</label>
                                                                            <input
                                                                                type="text"
                                                                                aria-label="Vendor Tax ID"
                                                                                value={r.vendorTaxId}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { vendorTaxId: e.target.value })}
                                                                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs"
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Payment Reference / IBAN</label>
                                                                            <input
                                                                                type="text"
                                                                                aria-label="Payment Reference"
                                                                                value={r.paymentReference}
                                                                                onChange={(e) => handleUpdateRecord(r.id, { paymentReference: e.target.value })}
                                                                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 font-mono text-xs"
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

                                                                        <div className="flex items-center gap-2">
                                                                            {(r.isDuplicate || r.ignoreDuplicate) && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleUpdateRecord(r.id, { ignoreDuplicate: !r.ignoreDuplicate })}
                                                                                    className="inline-flex items-center gap-1 rounded-lg border border-purple-300 dark:border-purple-800 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/30"
                                                                                >
                                                                                    <RotateCcw className="w-3 h-3" />
                                                                                    {r.ignoreDuplicate ? 'Restore Duplicate Flag' : 'Mark as Unique (Include in Exports)'}
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setInspectedDocId(r.id);
                                                                                    setActiveTab('paste');
                                                                                }}
                                                                                className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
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

                {/* TAB 2: EXTRACTED LINE ITEMS & CURRENCY-SAFE CATEGORY TOTALS */}
                {activeTab === 'line_items' && (
                    <div className="p-5 space-y-5 text-xs">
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
                                                <th className="py-2 px-3">Currency</th>
                                                <th className="py-2 px-3">Category</th>
                                                <th className="py-2 px-3 text-right">Docs</th>
                                                <th className="py-2 px-3 text-right">Net Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {Object.entries(audit.totalsByCategoryByCurrency).flatMap(([cur, catMap]) =>
                                                Object.entries(catMap).map(([cat, v]) => (
                                                    <tr key={`${cur}-${cat}`}>
                                                        <td className="py-2 px-3 font-mono font-bold text-slate-600 dark:text-slate-300">{cur}</td>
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
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Extracted Line Items ({audit.totalLineItems})</h3>
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-72">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                            <tr>
                                                <th className="py-2 px-3">Vendor</th>
                                                <th className="py-2 px-3">Description</th>
                                                <th className="py-2 px-3 text-right">Qty</th>
                                                <th className="py-2 px-3 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {audit.records.flatMap((r) =>
                                                r.lineItems.map((li, idx) => (
                                                    <tr key={`${r.id}-${idx}`}>
                                                        <td className="py-2 px-3 font-medium">{r.vendorName}</td>
                                                        <td className="py-2 px-3">{li.description}</td>
                                                        <td className="py-2 px-3 text-right font-mono">{li.quantity}</td>
                                                        <td className="py-2 px-3 text-right font-mono font-bold">
                                                            {r.currency} {li.lineTotal.toFixed(2)}
                                                        </td>
                                                    </tr>
                                                ))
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
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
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
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono"
                            />
                            <textarea
                                rows={7}
                                aria-label="Raw Invoice or Receipt Text"
                                value={pasteText}
                                onChange={(e) => setPasteText(e.target.value)}
                                placeholder="Paste raw invoice or receipt text here to parse and add to your batch..."
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono"
                            />
                            <button
                                type="button"
                                onClick={handleParsePasted}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white"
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
                                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-xs"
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
                                {inspectedDoc ? inspectedDoc.rawText || '(No text extracted)' : 'Extract a document to inspect its raw PDF/OCR text.'}
                            </pre>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}