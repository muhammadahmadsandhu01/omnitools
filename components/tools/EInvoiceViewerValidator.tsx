'use client';

import React, { useState, useRef, useId, useMemo, useEffect, useCallback } from 'react';
import {
    UploadCloud,
    FileText,
    ShieldCheck,
    CheckCircle2,
    AlertTriangle,
    AlertCircle,
    Download,
    Printer,
    Sparkles,
    Trash2,
    QrCode,
    Code2,
    FileSpreadsheet,
    Paperclip,
    Search,
    Loader2,
    Copy,
    Check,
    X,
    ClipboardPaste,
    FileCode2,
} from 'lucide-react';
import {
    MAX_EINVOICE_BATCH,
    MAX_EINVOICE_FILE_BYTES,
    MAX_XML_CHARS,
    buildAuditSummaryText,
    buildSampleEInvoiceXml,
    decodeZatcaQrBase64,
    exportEInvoicesBatch,
    formatXmlPretty,
    parseEInvoiceFile,
    parseEInvoiceXml,
    sanitizeDownloadFilename,
    type ParsedEInvoice,
    type SampleEInvoiceId,
    type ValidationSeverity,
    type ZatcaQrDecodedData,
} from '@/lib/eInvoiceViewerEngine';

type WorkbenchTab = 'invoice' | 'audit' | 'qr' | 'xml';
type BatchFilter = 'all' | 'failed' | 'warnings' | 'passed';
type AuditFilter = 'all' | ValidationSeverity;

const FOCUS_RING =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950';

const WORKBENCH_TABS: ReadonlyArray<{ id: WorkbenchTab; label: string; Icon: typeof FileText }> = [
    { id: 'invoice', label: 'Readable Paper Invoice', Icon: FileText },
    { id: 'audit', label: '25-Rule Compliance Audit', Icon: ShieldCheck },
    { id: 'qr', label: 'ZATCA QR & Attachments', Icon: QrCode },
    { id: 'xml', label: 'Formatted XML Inspector', Icon: Code2 },
];

function formatMoney(amount: number, currency: string): string {
    return `${currency} ${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function isDeltaWithinTolerance(delta: number): boolean {
    return Math.abs(Math.round(delta * 100)) <= 1;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Fall through to legacy execCommand fallback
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
    a.download = sanitizeDownloadFilename(fileName, 'e_invoice_download');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1500);
}

export default function EInvoiceViewerValidator() {
    const formId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const copyXmlTimerRef = useRef<number | null>(null);
    const copyAuditTimerRef = useRef<number | null>(null);
    const toastTimerRef = useRef<number | null>(null);
    const printTimerRef = useRef<number | null>(null);

    const [invoices, setInvoices] = useState<ParsedEInvoice[]>([]);
    const [selectedIndex, setSelectedIndex] = useState<number>(0);
    const [activeTab, setActiveTab] = useState<WorkbenchTab>('invoice');
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'csv' | 'json' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; tone: 'info' | 'warning' } | null>(null);
    const [xmlSearch, setXmlSearch] = useState<string>('');
    const [copiedXml, setCopiedXml] = useState<boolean>(false);
    const [copiedAudit, setCopiedAudit] = useState<boolean>(false);

    // Feature 1: Raw XML Paste Drawer
    const [showPasteXml, setShowPasteXml] = useState<boolean>(false);
    const [rawXmlInput, setRawXmlInput] = useState<string>('');
    const [rawXmlName, setRawXmlName] = useState<string>('');

    // Feature 3: Batch Filter
    const [batchFilter, setBatchFilter] = useState<BatchFilter>('all');

    // Feature 4: Audit Severity Filter
    const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');

    // Standalone ZATCA Base64 TLV QR Decoder state
    const [manualQrInput, setManualQrInput] = useState<string>('');
    const [manualQrResult, setManualQrResult] = useState<ZatcaQrDecodedData | null>(null);
    const [manualQrError, setManualQrError] = useState<string | null>(null);

    const announce = useCallback((message: string, tone: 'info' | 'warning' = 'info') => {
        setToast({ message, tone });
        if (toastTimerRef.current !== null) {
            window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
            setToast(null);
            toastTimerRef.current = null;
        }, 4500);
    }, []);

    useEffect(() => {
        return () => {
            if (copyXmlTimerRef.current !== null) window.clearTimeout(copyXmlTimerRef.current);
            if (copyAuditTimerRef.current !== null) window.clearTimeout(copyAuditTimerRef.current);
            if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
            if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
        };
    }, []);

    const activeInvoice = invoices[selectedIndex] || null;
    const prettyXml = useMemo(() => (activeInvoice ? formatXmlPretty(activeInvoice.rawXml) : ''), [activeInvoice]);

    const filteredXmlLines = useMemo(() => {
        if (!prettyXml) return [];
        const lines = prettyXml.split('\n');
        const q = xmlSearch.trim().toLowerCase();
        if (!q) return lines;
        return lines.filter((line) => line.toLowerCase().includes(q));
    }, [prettyXml, xmlSearch]);

    // Batch summary & filtered indices (Feature 3)
    const batchSummary = useMemo(() => {
        let passed = 0;
        let failed = 0;
        let withWarnings = 0;
        const totalsByCurrency: Record<string, number> = {};

        for (const inv of invoices) {
            if (inv.isValid) passed += 1;
            else failed += 1;
            if (inv.findings.some((f) => f.severity === 'warning')) withWarnings += 1;
            const cur = inv.currencyCode || 'EUR';
            totalsByCurrency[cur] = (totalsByCurrency[cur] || 0) + inv.mathAudit.payableAmount;
        }

        return { passed, failed, withWarnings, totalsByCurrency };
    }, [invoices]);

    const filteredBatchEntries = useMemo(() => {
        return invoices
            .map((inv, idx) => ({ inv, idx }))
            .filter(({ inv }) => {
                if (batchFilter === 'failed') return !inv.isValid;
                if (batchFilter === 'passed') return inv.isValid;
                if (batchFilter === 'warnings') return inv.findings.some((f) => f.severity === 'warning');
                return true;
            });
    }, [invoices, batchFilter]);

    // Audit severity counts & filtered findings (Feature 4)
    const auditCounts = useMemo(() => {
        if (!activeInvoice) return { error: 0, warning: 0, info: 0 };
        let errorCount = 0;
        let warningCount = 0;
        let infoCount = 0;
        for (const f of activeInvoice.findings) {
            if (f.severity === 'error') errorCount += 1;
            else if (f.severity === 'warning') warningCount += 1;
            else infoCount += 1;
        }
        return { error: errorCount, warning: warningCount, info: infoCount };
    }, [activeInvoice]);

    const filteredFindings = useMemo(() => {
        if (!activeInvoice) return [];
        if (auditFilter === 'all') return activeInvoice.findings;
        return activeInvoice.findings.filter((f) => f.severity === auditFilter);
    }, [activeInvoice, auditFilter]);

    const handleFiles = async (fileList: FileList | File[]) => {
        const allIncoming = Array.from(fileList);
        if (allIncoming.length === 0) return;

        const skippedCount = Math.max(0, allIncoming.length - MAX_EINVOICE_BATCH);
        const incoming = allIncoming.slice(0, MAX_EINVOICE_BATCH);

        setIsProcessing(true);
        setError(null);
        const parsedList: ParsedEInvoice[] = [];
        const errors: string[] = [];

        if (skippedCount > 0) {
            errors.push(
                `Batch limit is ${MAX_EINVOICE_BATCH} files. Processed the first ${MAX_EINVOICE_BATCH} file(s) and skipped ${skippedCount} extra file(s).`
            );
        }

        for (const file of incoming) {
            // B-02: Pre-read size guard BEFORE loading file.arrayBuffer() into memory
            if (file.size > MAX_EINVOICE_FILE_BYTES) {
                const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                errors.push(`${file.name}: File is ${sizeMb} MB, exceeding the 50 MB local browser limit.`);
                continue;
            }
            try {
                const ab = await file.arrayBuffer();
                const parsed = await parseEInvoiceFile(new Uint8Array(ab), file.name);
                parsedList.push(parsed);
            } catch (err) {
                errors.push(`${file.name}: ${err instanceof Error ? err.message : 'Failed to parse e-invoice.'}`);
            }
        }

        if (parsedList.length > 0) {
            setInvoices(parsedList);
            setSelectedIndex(0);
            setBatchFilter('all');
            setAuditFilter('all');
            setActiveTab('invoice');
            announce(
                skippedCount > 0
                    ? `Parsed ${parsedList.length} e-invoice(s) locally (${skippedCount} skipped over 50-file limit).`
                    : `Parsed ${parsedList.length} e-invoice file(s) locally.`,
                skippedCount > 0 ? 'warning' : 'info'
            );
        }
        if (errors.length > 0) {
            setError(errors.join(' | '));
        }
        setIsProcessing(false);
    };

    const handleParseRawXml = () => {
        setError(null);
        const trimmed = rawXmlInput.trim();
        if (!trimmed) {
            setError('Paste a UBL 2.1 or UN/CEFACT CII XML payload before parsing.');
            return;
        }
        if (trimmed.length > MAX_XML_CHARS) {
            setError('Pasted XML exceeds the maximum 15 MB local character limit.');
            return;
        }
        if (invoices.length >= MAX_EINVOICE_BATCH) {
            setError(`Batch already contains the maximum ${MAX_EINVOICE_BATCH} invoices. Reset the workspace before adding more.`);
            return;
        }
        try {
            const label = rawXmlName.trim() || 'pasted_e_invoice.xml';
            const parsed = parseEInvoiceXml(trimmed, label, false);
            const nextIndex = invoices.length;
            setInvoices((prev) => [...prev, parsed]);
            setSelectedIndex(nextIndex);
            setBatchFilter('all');
            setAuditFilter('all');
            setActiveTab('invoice');
            setShowPasteXml(false);
            setRawXmlInput('');
            setRawXmlName('');
            announce(`Parsed pasted XML (${parsed.standardLabel}) locally.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to parse pasted XML.');
        }
    };

    const handleLoadSample = (sampleId: SampleEInvoiceId) => {
        setError(null);
        const sample = buildSampleEInvoiceXml(sampleId);
        const parsed = parseEInvoiceXml(sample.xml, sample.fileName, false);
        setInvoices([parsed]);
        setSelectedIndex(0);
        setBatchFilter('all');
        setAuditFilter('all');
        setActiveTab('invoice');
        announce(`Loaded sample e-invoice: ${sample.fileName}.`);
    };

    const handleReset = () => {
        setInvoices([]);
        setSelectedIndex(0);
        setBatchFilter('all');
        setAuditFilter('all');
        setError(null);
        setXmlSearch('');
        setRawXmlInput('');
        setRawXmlName('');
        setShowPasteXml(false);
        setManualQrInput('');
        setManualQrResult(null);
        setManualQrError(null);
        announce('Workspace cleared.');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleExportBatch = async (format: 'xlsx' | 'csv' | 'json') => {
        if (invoices.length === 0 || exportingFormat) return;
        setExportingFormat(format);
        setError(null);
        try {
            const out = await exportEInvoicesBatch(invoices, format);
            const blob = out.binaryContent
                ? new Blob([out.binaryContent as unknown as BlobPart], { type: out.mimeType })
                : new Blob([out.textContent || ''], { type: out.mimeType });
            triggerBlobDownload(blob, out.fileName);
            announce(`Exported ${out.fileName} locally.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()} file.`);
        } finally {
            setExportingFormat(null);
        }
    };

    // Feature 2: 1-Click Download Extracted XML
    const handleDownloadXml = () => {
        if (!activeInvoice) return;
        const rawBase = activeInvoice.invoiceNumber || activeInvoice.sourceFileName.replace(/\.(pdf|xml)$/i, '') || 'e_invoice';
        const fileName = sanitizeDownloadFilename(`${rawBase.replace(/[^a-zA-Z0-9_-]+/g, '_')}.xml`, 'e_invoice.xml');
        const blob = new Blob([activeInvoice.rawXml], { type: 'application/xml;charset=utf-8;' });
        triggerBlobDownload(blob, fileName);
        announce(`Downloaded ${fileName} locally.`);
    };

    const handleDownloadAttachment = (fileName: string, mimeType: string, base64Content: string) => {
        try {
            const bin = atob(base64Content.replace(/\s+/g, ''));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const safeName = sanitizeDownloadFilename(fileName, 'e_invoice_attachment.bin');
            const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
            triggerBlobDownload(blob, safeName);
            announce(`Saved attachment ${safeName}.`);
        } catch {
            setError(`Attachment "${fileName}" contains invalid Base64 data and could not be decoded.`);
        }
    };

    // Feature 5 (B-08): Always-Invoice Print Mode
    const handlePrintInvoice = () => {
        if (!activeInvoice) return;
        if (activeTab !== 'invoice') {
            setActiveTab('invoice');
            if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
            printTimerRef.current = window.setTimeout(() => {
                window.print();
                printTimerRef.current = null;
            }, 120);
        } else {
            window.print();
        }
    };

    const handleDecodeManualQr = () => {
        setManualQrError(null);
        const decoded = decodeZatcaQrBase64(manualQrInput);
        if (!decoded) {
            setManualQrResult(null);
            setManualQrError('Could not decode ZATCA TLV Base64 string. Ensure you pasted the full Base64 QR payload.');
            return;
        }
        setManualQrResult(decoded);
        announce(`Decoded ZATCA ${decoded.phase} QR code locally.`);
    };

    const handleCopyPrettyXml = async () => {
        if (!prettyXml) return;
        const ok = await copyTextWithFallback(prettyXml);
        if (ok) {
            setCopiedXml(true);
            announce('Copied formatted XML to clipboard.');
            if (copyXmlTimerRef.current !== null) window.clearTimeout(copyXmlTimerRef.current);
            copyXmlTimerRef.current = window.setTimeout(() => {
                setCopiedXml(false);
                copyXmlTimerRef.current = null;
            }, 1800);
        } else {
            announce('Clipboard access blocked by browser.', 'warning');
        }
    };

    const handleCopyAuditSummary = async () => {
        if (!activeInvoice) return;
        const summary = buildAuditSummaryText(activeInvoice);
        const ok = await copyTextWithFallback(summary);
        if (ok) {
            setCopiedAudit(true);
            announce('Copied compliance audit summary to clipboard.');
            if (copyAuditTimerRef.current !== null) window.clearTimeout(copyAuditTimerRef.current);
            copyAuditTimerRef.current = window.setTimeout(() => {
                setCopiedAudit(false);
                copyAuditTimerRef.current = null;
            }, 1800);
        } else {
            announce('Clipboard access blocked by browser.', 'warning');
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

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            {/* Single Accessible Toast & Live Region */}
            <div role="status" aria-live="polite" className="print:hidden">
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

            {/* Privacy Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 print:hidden">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                        <strong>100% Browser-Local E-Invoice Reader &amp; 25-Rule Auditor:</strong> Supports UBL 2.1 (Peppol, XRechnung, ZATCA Phase 2), UN/CEFACT CII (ZUGFeRD, Factur-X) &amp; Hybrid PDF/A-3 with zero server uploads.
                    </span>
                </div>
                {invoices.length > 0 && (
                    <button
                        type="button"
                        onClick={handleReset}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset
                    </button>
                )}
            </div>

            {/* Upload Dropzone, Paste Raw XML & Instant Samples */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-4 print:hidden">
                <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload XML or hybrid PDF e-invoices"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 sm:px-6 py-8 text-center transition motion-reduce:transition-none cursor-pointer ${FOCUS_RING} ${isDragging
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0a0f1a]/60 hover:border-blue-500'
                        }`}
                >
                    <input
                        ref={fileInputRef}
                        id={`${formId}-file`}
                        type="file"
                        accept=".xml,.pdf,application/xml,text/xml,application/pdf"
                        multiple
                        className="hidden"
                        aria-label="Select XML or hybrid PDF e-invoice files"
                        onChange={(e) => {
                            if (e.target.files?.length) void handleFiles(e.target.files);
                            e.target.value = '';
                        }}
                    />
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 mb-3">
                        {isProcessing ? (
                            <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        ) : (
                            <UploadCloud className="w-6 h-6" aria-hidden="true" />
                        )}
                    </div>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                        Drop up to {MAX_EINVOICE_BATCH} E-Invoice XML or Hybrid PDF/A-3 files here
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
                        Auto-detects XRechnung, Peppol BIS 3.0, ZUGFeRD 2.x, Factur-X (/AF &amp; /Kids PDF/A-3), NLCIUS, and Saudi ZATCA Phase 2. Batch-exports consolidated 3-sheet Excel (.xlsx), CSV, and JSON.
                    </p>
                </div>

                {/* Samples + Paste Raw XML Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            Try Instant Global Sample:
                        </span>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('de_xrechnung_ubl')}
                            className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            Germany XRechnung (UBL 2.1)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('eu_facturx_cii')}
                            className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            France / EU Factur-X (CII)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('sa_zatca_phase2')}
                            className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            Saudi ZATCA Phase 2 (QR + SAR)
                        </button>
                    </div>

                    <button
                        type="button"
                        aria-expanded={showPasteXml}
                        aria-controls={`${formId}-paste-xml-panel`}
                        onClick={() => setShowPasteXml((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                    >
                        <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                        {showPasteXml ? 'Hide Raw XML Paste' : 'Paste Raw XML'}
                    </button>
                </div>

                {/* Feature 1: Raw XML Paste & Inspect Drawer */}
                {showPasteXml && (
                    <div
                        id={`${formId}-paste-xml-panel`}
                        className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-3"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label
                                    htmlFor={`${formId}-raw-xml-name`}
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Optional Label / Filename
                                </label>
                                <input
                                    id={`${formId}-raw-xml-name`}
                                    type="text"
                                    value={rawXmlName}
                                    onChange={(e) => setRawXmlName(e.target.value)}
                                    placeholder="e.g. erp_invoice_2026.xml"
                                    className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-white ${FOCUS_RING}`}
                                />
                            </div>
                        </div>
                        <div>
                            <label
                                htmlFor={`${formId}-raw-xml-textarea`}
                                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                            >
                                Paste UBL 2.1 or UN/CEFACT CII XML
                            </label>
                            <textarea
                                id={`${formId}-raw-xml-textarea`}
                                rows={5}
                                value={rawXmlInput}
                                onChange={(e) => setRawXmlInput(e.target.value)}
                                placeholder="<?xml version=&quot;1.0&quot; encoding=&quot;UTF-8&quot;?><Invoice ...>"
                                className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handleParseRawXml}
                                className={`inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Parse &amp; Validate XML
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setRawXmlInput('');
                                    setRawXmlName('');
                                    setShowPasteXml(false);
                                }}
                                className={`rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
                    >
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{error}</span>
                    </div>
                )}
            </div>

            {/* Batch Summary + Export Bar */}
            {activeInvoice && (
                <div className="space-y-6">
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm print:hidden">
                        <div className="flex flex-wrap items-center gap-3">
                            <div
                                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${activeInvoice.isValid
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                    }`}
                            >
                                {activeInvoice.isValid ? (
                                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                                )}
                                {activeInvoice.isValid
                                    ? `Valid (${activeInvoice.complianceScore}/100)`
                                    : `Errors Found (${activeInvoice.complianceScore}/100)`}
                            </div>

                            <div className="text-xs">
                                <div className="font-bold text-slate-900 dark:text-white">
                                    {activeInvoice.standardLabel} · #{activeInvoice.invoiceNumber}
                                </div>
                                <div className="text-slate-600 dark:text-slate-400">
                                    {activeInvoice.documentTypeLabel} · Math Audit:{' '}
                                    <strong className={activeInvoice.mathAudit.isMathematicallyValid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>
                                        {activeInvoice.mathAudit.isMathematicallyValid ? '100% Reconciled' : 'Mismatch'}
                                    </strong>
                                    {activeInvoice.extractedFromPdf && ' · Extracted from Hybrid PDF/A-3'}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handlePrintInvoice}
                                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                Print / Save PDF
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadXml}
                                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {activeInvoice.extractedFromPdf ? 'Download Extracted XML' : 'Download XML'}
                            </button>
                            <button
                                type="button"
                                disabled={exportingFormat !== null}
                                onClick={() => void handleExportBatch('xlsx')}
                                className={`inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                {exportingFormat === 'xlsx' ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                ) : (
                                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                3-Sheet Excel (.xlsx)
                            </button>
                            <button
                                type="button"
                                disabled={exportingFormat !== null}
                                onClick={() => void handleExportBatch('csv')}
                                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 disabled:opacity-60 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                CSV
                            </button>
                            <button
                                type="button"
                                disabled={exportingFormat !== null}
                                onClick={() => void handleExportBatch('json')}
                                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 disabled:opacity-60 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                            >
                                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                                JSON
                            </button>
                        </div>
                    </div>

                    {/* Feature 3: Batch Health Summary & Multi-File Switcher */}
                    {invoices.length > 1 && (
                        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3 shadow-sm print:hidden">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                        Batch ({invoices.length} files):
                                    </span>
                                    <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 font-semibold text-emerald-800 dark:text-emerald-300">
                                        {batchSummary.passed} Valid
                                    </span>
                                    <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 px-2.5 py-0.5 font-semibold text-rose-800 dark:text-rose-300">
                                        {batchSummary.failed} Errors
                                    </span>
                                    {batchSummary.withWarnings > 0 && (
                                        <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                                            {batchSummary.withWarnings} With Warnings
                                        </span>
                                    )}
                                    <span className="text-slate-600 dark:text-slate-400 font-mono">
                                        Total Payable:{' '}
                                        {Object.entries(batchSummary.totalsByCurrency)
                                            .map(([cur, amt]) => formatMoney(amt, cur))
                                            .join(' · ')}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter batch invoices">
                                    {(
                                        [
                                            ['all', `All (${invoices.length})`],
                                            ['failed', `Errors (${batchSummary.failed})`],
                                            ['warnings', `Warnings (${batchSummary.withWarnings})`],
                                            ['passed', `Valid (${batchSummary.passed})`],
                                        ] as const
                                    ).map(([filterKey, label]) => (
                                        <button
                                            key={filterKey}
                                            type="button"
                                            aria-pressed={batchFilter === filterKey}
                                            onClick={() => {
                                                setBatchFilter(filterKey);
                                                const matching = invoices
                                                    .map((inv, i) => ({ inv, i }))
                                                    .filter(({ inv }) => {
                                                        if (filterKey === 'failed') return !inv.isValid;
                                                        if (filterKey === 'passed') return inv.isValid;
                                                        if (filterKey === 'warnings') return inv.findings.some((f) => f.severity === 'warning');
                                                        return true;
                                                    });
                                                if (matching.length > 0 && !matching.some((m) => m.i === selectedIndex)) {
                                                    setSelectedIndex(matching[0].i);
                                                    setAuditFilter('all');
                                                }
                                            }}
                                            className={`rounded-xl px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold border transition motion-reduce:transition-none ${FOCUS_RING} ${batchFilter === filterKey
                                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                                                }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {filteredBatchEntries.length === 0 ? (
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    No invoices match the selected filter.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-2" role="group" aria-label="Switch active invoice">
                                    {filteredBatchEntries.map(({ inv, idx }) => (
                                        <button
                                            key={`${inv.sourceFileName}_${idx}`}
                                            type="button"
                                            aria-pressed={selectedIndex === idx}
                                            onClick={() => {
                                                setSelectedIndex(idx);
                                                setAuditFilter('all');
                                            }}
                                            className={`rounded-xl px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold border transition motion-reduce:transition-none ${FOCUS_RING} ${selectedIndex === idx
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                                                }`}
                                        >
                                            {inv.invoiceNumber || inv.sourceFileName} ({inv.isValid ? 'OK' : 'ERR'})
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* 4-Tab Workbench */}
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                        <div
                            role="tablist"
                            aria-label="E-Invoice inspection views"
                            className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 print:hidden"
                        >
                            {WORKBENCH_TABS.map(({ id: tabId, label, Icon }, idx) => {
                                const isSelected = activeTab === tabId;
                                const displayLabel =
                                    tabId === 'audit' ? `${label} (${activeInvoice.findings.length})` : label;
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
                                        {displayLabel}
                                    </button>
                                );
                            })}
                        </div>

                        {/* TAB 1: Readable Paper Invoice View */}
                        {activeTab === 'invoice' && (
                            <div
                                id={`${formId}-panel-invoice`}
                                role="tabpanel"
                                aria-labelledby={`${formId}-tab-invoice`}
                                className="p-6 sm:p-8 space-y-6"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                                    <div>
                                        <div className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                            {activeInvoice.documentTypeLabel} ({activeInvoice.standardLabel})
                                        </div>
                                        <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                                            Invoice #{activeInvoice.invoiceNumber}
                                        </h2>
                                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                                            {activeInvoice.buyerReference && (
                                                <span>
                                                    Buyer Ref / Leitweg-ID:{' '}
                                                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                                        {activeInvoice.buyerReference}
                                                    </span>
                                                </span>
                                            )}
                                            {activeInvoice.orderReference && (
                                                <span>
                                                    PO / Order Ref:{' '}
                                                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                                        {activeInvoice.orderReference}
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-left sm:text-right text-xs space-y-1">
                                        <div>
                                            <span className="text-slate-600 dark:text-slate-400">Issue Date:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.issueDate || '—'}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-600 dark:text-slate-400">Due Date:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.dueDate || '—'}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-600 dark:text-slate-400">Currency:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.currencyCode}</strong>
                                        </div>
                                    </div>
                                </div>

                                {/* Seller & Buyer Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1 text-xs">
                                        <div className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 text-[10px]">
                                            Seller / Supplier
                                        </div>
                                        <div className="text-sm font-bold text-slate-900 dark:text-white">{activeInvoice.seller.name || '—'}</div>
                                        <div className="text-slate-700 dark:text-slate-300">{activeInvoice.seller.street}</div>
                                        <div className="text-slate-700 dark:text-slate-300">
                                            {activeInvoice.seller.postalCode} {activeInvoice.seller.city} {activeInvoice.seller.countryCode}
                                        </div>
                                        {activeInvoice.seller.vatId && (
                                            <div className="pt-1 font-mono text-slate-700 dark:text-slate-300">
                                                VAT ID: <strong>{activeInvoice.seller.vatId}</strong>
                                            </div>
                                        )}
                                        {activeInvoice.seller.email && (
                                            <div className="text-slate-600 dark:text-slate-400">Email: {activeInvoice.seller.email}</div>
                                        )}
                                        {activeInvoice.seller.endpointId && (
                                            <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                                Endpoint: {activeInvoice.seller.endpointId}
                                            </div>
                                        )}
                                    </div>

                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1 text-xs">
                                        <div className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 text-[10px]">
                                            Buyer / Customer
                                        </div>
                                        <div className="text-sm font-bold text-slate-900 dark:text-white">{activeInvoice.buyer.name || '—'}</div>
                                        <div className="text-slate-700 dark:text-slate-300">{activeInvoice.buyer.street}</div>
                                        <div className="text-slate-700 dark:text-slate-300">
                                            {activeInvoice.buyer.postalCode} {activeInvoice.buyer.city} {activeInvoice.buyer.countryCode}
                                        </div>
                                        {activeInvoice.buyer.vatId && (
                                            <div className="pt-1 font-mono text-slate-700 dark:text-slate-300">
                                                VAT ID: <strong>{activeInvoice.buyer.vatId}</strong>
                                            </div>
                                        )}
                                        {activeInvoice.buyer.email && (
                                            <div className="text-slate-600 dark:text-slate-400">Email: {activeInvoice.buyer.email}</div>
                                        )}
                                        {activeInvoice.buyer.endpointId && (
                                            <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                                Endpoint: {activeInvoice.buyer.endpointId}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Line Items Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                                                <th scope="col" className="py-2.5 px-3 font-semibold">#</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Item / Service</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Qty</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">VAT</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold text-right">Line Net</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {activeInvoice.lines.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} className="py-5 px-3 text-center text-slate-600 dark:text-slate-400">
                                                        No line items present in this invoice XML.
                                                    </td>
                                                </tr>
                                            ) : (
                                                activeInvoice.lines.map((ln, idx) => (
                                                    <tr key={`${ln.id}_${idx}`}>
                                                        <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{ln.id}</td>
                                                        <td className="py-2.5 px-3">
                                                            <div className="font-semibold text-slate-900 dark:text-white">
                                                                {ln.name || '(Unnamed Line Item)'}
                                                            </div>
                                                            {ln.description && (
                                                                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                                                    {ln.description}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap text-slate-800 dark:text-slate-200">
                                                            {ln.quantity} {ln.unitLabel}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap text-slate-800 dark:text-slate-200">
                                                            {formatMoney(ln.unitPrice, activeInvoice.currencyCode)}
                                                        </td>
                                                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                                                            {ln.vatRate}% ({ln.vatCategoryLabel})
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                                            {formatMoney(ln.lineNetAmount, activeInvoice.currencyCode)}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Payment Details & Monetary Totals */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1.5 text-slate-800 dark:text-slate-200">
                                        <div className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 text-[10px]">
                                            Payment Details
                                        </div>
                                        <div>Method: <strong>{activeInvoice.payment.meansLabel || '—'}</strong></div>
                                        {activeInvoice.payment.accountName && (
                                            <div>Account Name: <strong>{activeInvoice.payment.accountName}</strong></div>
                                        )}
                                        {activeInvoice.payment.iban && (
                                            <div className="flex flex-wrap items-center gap-2 font-mono">
                                                <span>IBAN: <strong>{activeInvoice.payment.iban}</strong></span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${activeInvoice.payment.ibanValid
                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                                        }`}
                                                >
                                                    {activeInvoice.payment.ibanValid ? 'Mod-97 Valid' : 'Invalid Checksum'}
                                                </span>
                                            </div>
                                        )}
                                        {activeInvoice.payment.bic && <div className="font-mono">BIC/SWIFT: {activeInvoice.payment.bic}</div>}
                                        {activeInvoice.payment.paymentReference && <div>Reference: {activeInvoice.payment.paymentReference}</div>}
                                        {activeInvoice.payment.paymentTerms && <div>Terms: {activeInvoice.payment.paymentTerms}</div>}
                                        {activeInvoice.note && <p className="pt-2 text-slate-600 dark:text-slate-400 italic">{activeInvoice.note}</p>}
                                    </div>

                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2 text-xs">
                                        {(activeInvoice.mathAudit.allowanceTotalAmount > 0 || activeInvoice.mathAudit.chargeTotalAmount > 0) && (
                                            <>
                                                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                                    <span>Sum of Line Net</span>
                                                    <span className="font-mono">
                                                        {formatMoney(activeInvoice.mathAudit.sumOfLineNet, activeInvoice.currencyCode)}
                                                    </span>
                                                </div>
                                                {activeInvoice.mathAudit.allowanceTotalAmount > 0 && (
                                                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                                        <span>Document Allowances (Discount)</span>
                                                        <span className="font-mono">
                                                            -{formatMoney(activeInvoice.mathAudit.allowanceTotalAmount, activeInvoice.currencyCode)}
                                                        </span>
                                                    </div>
                                                )}
                                                {activeInvoice.mathAudit.chargeTotalAmount > 0 && (
                                                    <div className="flex justify-between text-slate-700 dark:text-slate-300">
                                                        <span>Document Charges</span>
                                                        <span className="font-mono">
                                                            +{formatMoney(activeInvoice.mathAudit.chargeTotalAmount, activeInvoice.currencyCode)}
                                                        </span>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        <div className="flex justify-between">
                                            <span className="text-slate-600 dark:text-slate-400">Tax Exclusive (Net)</span>
                                            <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                                {formatMoney(activeInvoice.mathAudit.taxExclusiveAmount, activeInvoice.currencyCode)}
                                            </span>
                                        </div>
                                        {activeInvoice.vatBreakdown.map((v, i) => (
                                            <div key={i} className="space-y-0.5">
                                                <div className="flex justify-between text-slate-700 dark:text-slate-300">
                                                    <span>VAT {v.rate}% ({v.categoryLabel})</span>
                                                    <span className="font-mono">{formatMoney(v.taxAmount, activeInvoice.currencyCode)}</span>
                                                </div>
                                                {v.exemptionReason && (
                                                    <div className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                                                        Reason: {v.exemptionReason}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 font-semibold text-slate-900 dark:text-white">
                                            <span>Tax Inclusive Total</span>
                                            <span className="font-mono">
                                                {formatMoney(activeInvoice.mathAudit.taxInclusiveAmount, activeInvoice.currencyCode)}
                                            </span>
                                        </div>
                                        {activeInvoice.mathAudit.prepaidAmount > 0 && (
                                            <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                                <span>Prepaid Amount</span>
                                                <span className="font-mono">
                                                    -{formatMoney(activeInvoice.mathAudit.prepaidAmount, activeInvoice.currencyCode)}
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex justify-between border-t border-slate-300 dark:border-slate-700 pt-2 text-base font-black text-slate-900 dark:text-white">
                                            <span>Amount Due</span>
                                            <span className="font-mono text-blue-600 dark:text-blue-400">
                                                {formatMoney(activeInvoice.mathAudit.payableAmount, activeInvoice.currencyCode)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: Compliance & Math Audit */}
                        {activeTab === 'audit' && (
                            <div
                                id={`${formId}-panel-audit`}
                                role="tabpanel"
                                aria-labelledby={`${formId}-tab-audit`}
                                className="p-5 sm:p-6 space-y-5"
                            >
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-600 dark:text-slate-400">Line Sum Δ</div>
                                        <div
                                            className={`mt-1 font-mono text-base font-bold ${isDeltaWithinTolerance(activeInvoice.mathAudit.lineSumDelta)
                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                : 'text-rose-700 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeInvoice.mathAudit.lineSumDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-600 dark:text-slate-400">VAT Sum Δ</div>
                                        <div
                                            className={`mt-1 font-mono text-base font-bold ${isDeltaWithinTolerance(activeInvoice.mathAudit.vatSumDelta)
                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                : 'text-rose-700 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeInvoice.mathAudit.vatSumDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-600 dark:text-slate-400">Gross Total Δ</div>
                                        <div
                                            className={`mt-1 font-mono text-base font-bold ${isDeltaWithinTolerance(activeInvoice.mathAudit.inclusiveDelta)
                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                : 'text-rose-700 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeInvoice.mathAudit.inclusiveDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-600 dark:text-slate-400">Payable Δ</div>
                                        <div
                                            className={`mt-1 font-mono text-base font-bold ${isDeltaWithinTolerance(activeInvoice.mathAudit.payableDelta)
                                                ? 'text-emerald-700 dark:text-emerald-400'
                                                : 'text-rose-700 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeInvoice.mathAudit.payableDelta.toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                {/* Feature 4: Audit Severity Filter + Copy Audit Summary */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter compliance findings by severity">
                                        {(
                                            [
                                                ['all', `All (${activeInvoice.findings.length})`],
                                                ['error', `Errors (${auditCounts.error})`],
                                                ['warning', `Warnings (${auditCounts.warning})`],
                                                ['info', `Info (${auditCounts.info})`],
                                            ] as const
                                        ).map(([sevKey, label]) => (
                                            <button
                                                key={sevKey}
                                                type="button"
                                                aria-pressed={auditFilter === sevKey}
                                                onClick={() => setAuditFilter(sevKey)}
                                                className={`rounded-xl px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold border transition motion-reduce:transition-none ${FOCUS_RING} ${auditFilter === sevKey
                                                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => void handleCopyAuditSummary()}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        {copiedAudit ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                        )}
                                        {copiedAudit ? 'Summary Copied!' : 'Copy Audit Summary'}
                                    </button>
                                </div>

                                {activeInvoice.findings.length === 0 ? (
                                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
                                        <div>
                                            <div className="font-bold text-sm">
                                                All 25 EN 16931 / Line-Math / VAT / IBAN &amp; Profile Checks Passed
                                            </div>
                                            <p className="text-xs">Zero mathematical or mandatory-field compliance errors detected.</p>
                                        </div>
                                    </div>
                                ) : filteredFindings.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-600 dark:text-slate-400">
                                        No findings with severity &ldquo;{auditFilter}&rdquo;.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {filteredFindings.map((f) => (
                                            <div key={f.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.severity === 'error'
                                                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                                            : f.severity === 'warning'
                                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                                                : 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
                                                            }`}
                                                    >
                                                        {f.severity}
                                                    </span>
                                                    <span className="font-mono font-bold text-slate-900 dark:text-white">{f.ruleId}</span>
                                                    <span className="text-slate-600 dark:text-slate-400">{f.field}</span>
                                                </div>
                                                <p className="text-slate-700 dark:text-slate-300">{f.message}</p>
                                                {f.expected && f.actual && (
                                                    <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                                        Expected: {f.expected} · Actual: {f.actual}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 3: ZATCA TLV QR Decoder & Embedded Attachments */}
                        {activeTab === 'qr' && (
                            <div
                                id={`${formId}-panel-qr`}
                                role="tabpanel"
                                aria-labelledby={`${formId}-tab-qr`}
                                className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
                            >
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        ZATCA Phase 1 &amp; Phase 2 TLV QR Inspector
                                    </h3>
                                    {activeInvoice.zatcaQr ? (
                                        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 text-xs space-y-1.5 text-slate-800 dark:text-slate-200">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                                                    Embedded {activeInvoice.zatcaQr.phase} QR Decoded
                                                </span>
                                                {activeInvoice.zatcaQr.matchesXmlTotals !== null && (
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${activeInvoice.zatcaQr.matchesXmlTotals
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-rose-600 text-white'
                                                            }`}
                                                    >
                                                        {activeInvoice.zatcaQr.matchesXmlTotals ? 'QR Matches XML Totals' : 'QR / XML Total Mismatch!'}
                                                    </span>
                                                )}
                                            </div>
                                            <div>Tag 1 (Seller): <strong>{activeInvoice.zatcaQr.sellerName}</strong></div>
                                            <div className="font-mono">
                                                Tag 2 (VAT ID): <strong>{activeInvoice.zatcaQr.vatNumber}</strong> ({activeInvoice.zatcaQr.isValidVat15 ? 'Valid 15-digit' : 'Invalid'})
                                            </div>
                                            <div className="font-mono">Tag 3 (Timestamp): {activeInvoice.zatcaQr.timestamp}</div>
                                            <div className="font-mono">
                                                Tag 4 (Total): {activeInvoice.zatcaQr.invoiceTotal} · Tag 5 (VAT): {activeInvoice.zatcaQr.vatTotal}
                                            </div>
                                            {activeInvoice.zatcaQr.xmlHash && (
                                                <div className="font-mono break-all">Tag 6 (XML Hash): {activeInvoice.zatcaQr.xmlHash}</div>
                                            )}
                                            {activeInvoice.zatcaQr.ecdsaSignature && (
                                                <div className="font-mono break-all">
                                                    Tag 7 (ECDSA Sig): {activeInvoice.zatcaQr.ecdsaSignature.slice(0, 48)}…
                                                </div>
                                            )}
                                            {activeInvoice.zatcaQr.publicKey && (
                                                <div className="font-mono break-all">
                                                    Tag 8 (Public Key): {activeInvoice.zatcaQr.publicKey.slice(0, 48)}…
                                                </div>
                                            )}
                                            {activeInvoice.zatcaQr.zatcaStamp && (
                                                <div className="font-mono break-all">
                                                    Tag 9 (ZATCA Stamp): {activeInvoice.zatcaQr.zatcaStamp.slice(0, 48)}…
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-600 dark:text-slate-400">
                                            No embedded ZATCA QR tag in this invoice. You can paste any standalone Base64 ZATCA QR below:
                                        </p>
                                    )}

                                    <div className="space-y-2 pt-2">
                                        <label
                                            htmlFor={`${formId}-manual-qr`}
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                                        >
                                            Standalone ZATCA Base64 TLV QR Payload
                                        </label>
                                        <textarea
                                            id={`${formId}-manual-qr`}
                                            rows={3}
                                            value={manualQrInput}
                                            onChange={(e) => setManualQrInput(e.target.value)}
                                            placeholder="Paste standalone ZATCA Base64 TLV QR string..."
                                            className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 font-mono text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleDecodeManualQr}
                                            className={`rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            Decode Standalone ZATCA QR
                                        </button>
                                        {manualQrError && (
                                            <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
                                                {manualQrError}
                                            </p>
                                        )}
                                        {manualQrResult && (
                                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-3.5 text-xs space-y-1.5 font-mono text-slate-800 dark:text-slate-200">
                                                <div className="font-sans font-bold text-emerald-700 dark:text-emerald-300">
                                                    {manualQrResult.phase} · Decoded Tags 1–{manualQrResult.zatcaStamp ? '9' : manualQrResult.xmlHash ? '8' : '5'}
                                                </div>
                                                <div>Tag 1 (Seller): <strong>{manualQrResult.sellerName}</strong></div>
                                                <div>
                                                    Tag 2 (VAT ID): <strong>{manualQrResult.vatNumber}</strong> ({manualQrResult.isValidVat15 ? 'Valid 15-digit' : 'Invalid'})
                                                </div>
                                                <div>Tag 3 (Timestamp): {manualQrResult.timestamp || '—'}</div>
                                                <div>
                                                    Tag 4 (Total): {manualQrResult.invoiceTotal} · Tag 5 (VAT): {manualQrResult.vatTotal}
                                                </div>
                                                {manualQrResult.xmlHash && (
                                                    <div className="break-all">Tag 6 (XML Hash): {manualQrResult.xmlHash}</div>
                                                )}
                                                {manualQrResult.ecdsaSignature && (
                                                    <div className="break-all">
                                                        Tag 7 (ECDSA Sig): {manualQrResult.ecdsaSignature.slice(0, 48)}…
                                                    </div>
                                                )}
                                                {manualQrResult.publicKey && (
                                                    <div className="break-all">
                                                        Tag 8 (Public Key): {manualQrResult.publicKey.slice(0, 48)}…
                                                    </div>
                                                )}
                                                {manualQrResult.zatcaStamp && (
                                                    <div className="break-all">
                                                        Tag 9 (ZATCA Stamp): {manualQrResult.zatcaStamp.slice(0, 48)}…
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <Paperclip className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                        Embedded XML Attachments ({activeInvoice.attachments.length})
                                    </h3>
                                    {activeInvoice.attachments.length === 0 ? (
                                        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-600 dark:text-slate-400">
                                            No embedded binary attachments (PDFs/timesheets) found inside this XML.
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {activeInvoice.attachments.map((att) => (
                                                <div
                                                    key={att.id}
                                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-slate-900 dark:text-white truncate">{att.fileName}</div>
                                                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                                            {att.mimeType} · {(att.byteLength / 1024).toFixed(1)} KB
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDownloadAttachment(att.fileName, att.mimeType, att.base64Content)}
                                                        className={`rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 min-h-[44px] sm:min-h-0 font-bold text-white shrink-0 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                                    >
                                                        Save File
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: Searchable Pretty-Printed XML Inspector */}
                        {activeTab === 'xml' && (
                            <div
                                id={`${formId}-panel-xml`}
                                role="tabpanel"
                                aria-labelledby={`${formId}-tab-xml`}
                                className="p-5 space-y-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="relative flex-1 min-w-[220px] max-w-md">
                                        <label htmlFor={`${formId}-xml-search`} className="sr-only">
                                            Filter formatted XML lines
                                        </label>
                                        <Search
                                            className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                            aria-hidden="true"
                                        />
                                        <input
                                            id={`${formId}-xml-search`}
                                            type="text"
                                            value={xmlSearch}
                                            onChange={(e) => setXmlSearch(e.target.value)}
                                            placeholder="Filter formatted XML lines (e.g. IBAN, TaxAmount, Leitweg)..."
                                            className={`min-w-0 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-slate-100 ${FOCUS_RING}`}
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleDownloadXml}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                                            Download XML
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleCopyPrettyXml()}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            {copiedXml ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                            )}
                                            {copiedXml ? 'Copied!' : 'Copy XML'}
                                        </button>
                                    </div>
                                </div>

                                <pre
                                    tabIndex={0}
                                    aria-label="Formatted e-invoice XML"
                                    className={`max-h-[480px] overflow-auto rounded-2xl bg-slate-950 p-4 text-[11px] leading-relaxed text-emerald-300 font-mono whitespace-pre-wrap break-all ${FOCUS_RING}`}
                                >
                                    {filteredXmlLines.length > 0
                                        ? filteredXmlLines.join('\n')
                                        : 'No XML lines match your filter.'}
                                </pre>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// END OF FILE: components/tools/EInvoiceViewerValidator.tsx