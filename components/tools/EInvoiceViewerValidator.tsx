'use client';

import React, { useState, useRef, useId, useMemo } from 'react';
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
} from 'lucide-react';
import {
    MAX_EINVOICE_BATCH,
    buildSampleEInvoiceXml,
    decodeZatcaQrBase64,
    exportEInvoicesBatch,
    formatXmlPretty,
    parseEInvoiceFile,
    parseEInvoiceXml,
    type ParsedEInvoice,
    type SampleEInvoiceId,
    type ZatcaQrDecodedData,
} from '@/lib/eInvoiceViewerEngine';

function formatMoney(amount: number, currency: string): string {
    return `${currency} ${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export default function EInvoiceViewerValidator() {
    const formId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [invoices, setInvoices] = useState<ParsedEInvoice[]>([]);
    const [selectedIndex, setSelectedIndex] = useState<number>(0);
    const [activeTab, setActiveTab] = useState<'invoice' | 'audit' | 'qr' | 'xml'>('invoice');
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [xmlSearch, setXmlSearch] = useState<string>('');
    const [copiedXml, setCopiedXml] = useState<boolean>(false);

    // Standalone ZATCA Base64 TLV QR Decoder state
    const [manualQrInput, setManualQrInput] = useState<string>('');
    const [manualQrResult, setManualQrResult] = useState<ZatcaQrDecodedData | null>(null);
    const [manualQrError, setManualQrError] = useState<string | null>(null);

    const activeInvoice = invoices[selectedIndex] || null;
    const prettyXml = useMemo(() => (activeInvoice ? formatXmlPretty(activeInvoice.rawXml) : ''), [activeInvoice]);

    const handleFiles = async (fileList: FileList | File[]) => {
        const incoming = Array.from(fileList).slice(0, MAX_EINVOICE_BATCH);
        if (incoming.length === 0) return;

        setIsProcessing(true);
        setError(null);
        const parsedList: ParsedEInvoice[] = [];
        const errors: string[] = [];

        for (const file of incoming) {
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
            setActiveTab('invoice');
            setStatusMessage(`Parsed ${parsedList.length} e-invoice file(s) locally.`);
        }
        if (errors.length > 0) {
            setError(errors.join(' | '));
        }
        setIsProcessing(false);
    };

    const handleLoadSample = (sampleId: SampleEInvoiceId) => {
        setError(null);
        const sample = buildSampleEInvoiceXml(sampleId);
        const parsed = parseEInvoiceXml(sample.xml, sample.fileName, false);
        setInvoices([parsed]);
        setSelectedIndex(0);
        setActiveTab('invoice');
        setStatusMessage(`Loaded sample e-invoice: ${sample.fileName}.`);
    };

    const handleReset = () => {
        setInvoices([]);
        setSelectedIndex(0);
        setError(null);
        setXmlSearch('');
        setManualQrInput('');
        setManualQrResult(null);
        setManualQrError(null);
        setStatusMessage('Workspace cleared.');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleExportBatch = (format: 'xlsx' | 'csv' | 'json') => {
        if (invoices.length === 0) return;
        const out = exportEInvoicesBatch(invoices, format);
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

    const handleDownloadAttachment = (fileName: string, mimeType: string, base64Content: string) => {
        try {
            const bin = atob(base64Content.replace(/\s+/g, ''));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch {
            setError(`Attachment "${fileName}" contains invalid Base64 data and could not be decoded.`);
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
        setStatusMessage(`Decoded ZATCA ${decoded.phase} QR code locally.`);
    };

    const handleCopyPrettyXml = async () => {
        if (!prettyXml) return;
        try {
            await navigator.clipboard.writeText(prettyXml);
            setCopiedXml(true);
            setStatusMessage('Copied formatted XML to clipboard.');
            setTimeout(() => setCopiedXml(false), 1800);
        } catch {
            setStatusMessage('Clipboard access blocked by browser.');
        }
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 print:hidden">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local E-Invoice Reader &amp; 25-Rule Auditor:</strong> Supports UBL 2.1 (Peppol, XRechnung, ZATCA Phase 2), UN/CEFACT CII (ZUGFeRD, Factur-X) &amp; Hybrid PDF/A-3 with zero server uploads.
                    </span>
                </div>
                {invoices.length > 0 && (
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                        Reset
                    </button>
                )}
            </div>

            {/* Upload Dropzone & Instant Samples */}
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
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 sm:px-6 py-8 text-center transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDragging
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
                        onChange={(e) => {
                            if (e.target.files?.length) void handleFiles(e.target.files);
                            e.target.value = '';
                        }}
                    />
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 mb-3">
                        {isProcessing ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
                    </div>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                        Drop up to {MAX_EINVOICE_BATCH} E-Invoice XML or Hybrid PDF/A-3 files here
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                        Auto-detects XRechnung, Peppol BIS 3.0, ZUGFeRD 2.x, Factur-X (/AF &amp; /Kids PDF/A-3), NLCIUS, and Saudi ZATCA Phase 2. Batch-exports consolidated 3-sheet Excel (.xlsx), CSV, and JSON.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        Try Instant Global Sample:
                    </span>
                    <button
                        type="button"
                        onClick={() => handleLoadSample('de_xrechnung_ubl')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                    >
                        Germany XRechnung (UBL 2.1)
                    </button>
                    <button
                        type="button"
                        onClick={() => handleLoadSample('eu_facturx_cii')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                    >
                        France / EU Factur-X (CII)
                    </button>
                    <button
                        type="button"
                        onClick={() => handleLoadSample('sa_zatca_phase2')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                    >
                        Saudi ZATCA Phase 2 (QR + SAR)
                    </button>
                </div>

                {error && (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}
            </div>

            {/* Batch Selector + Export Bar */}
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
                                    <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                    <AlertTriangle className="w-4 h-4" />
                                )}
                                {activeInvoice.isValid ? `Valid (${activeInvoice.complianceScore}/100)` : `Errors Found (${activeInvoice.complianceScore}/100)`}
                            </div>

                            <div className="text-xs">
                                <div className="font-bold text-slate-900 dark:text-white">
                                    {activeInvoice.standardLabel} · #{activeInvoice.invoiceNumber}
                                </div>
                                <div className="text-slate-500 dark:text-slate-400">
                                    {activeInvoice.documentTypeLabel} · Math Audit:{' '}
                                    <strong className={activeInvoice.mathAudit.isMathematicallyValid ? 'text-emerald-600' : 'text-rose-600'}>
                                        {activeInvoice.mathAudit.isMathematicallyValid ? '100% Reconciled' : 'Mismatch'}
                                    </strong>
                                    {activeInvoice.extractedFromPdf && ' · Extracted from Hybrid PDF/A-3'}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                Print / Save PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExportBatch('xlsx')}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white transition"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                3-Sheet Excel (.xlsx)
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExportBatch('csv')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                            >
                                <Download className="w-3.5 h-3.5" />
                                CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExportBatch('json')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                            >
                                <Code2 className="w-3.5 h-3.5" />
                                JSON
                            </button>
                        </div>
                    </div>

                    {/* Multi-file Batch Switcher */}
                    {invoices.length > 1 && (
                        <div className="flex flex-wrap gap-2 print:hidden">
                            {invoices.map((inv, idx) => (
                                <button
                                    key={`${inv.sourceFileName}_${idx}`}
                                    type="button"
                                    onClick={() => setSelectedIndex(idx)}
                                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${selectedIndex === idx
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    {inv.invoiceNumber || inv.sourceFileName} ({inv.isValid ? 'OK' : 'ERR'})
                                </button>
                            ))}
                        </div>
                    )}

                    {/* 4-Tab Workbench */}
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 print:hidden">
                            {(
                                [
                                    ['invoice', 'Readable Paper Invoice', FileText],
                                    ['audit', `25-Rule Compliance Audit (${activeInvoice.findings.length})`, ShieldCheck],
                                    ['qr', 'ZATCA QR & Attachments', QrCode],
                                    ['xml', 'Formatted XML Inspector', Code2],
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

                        {/* TAB 1: Readable Paper Invoice View */}
                        {activeTab === 'invoice' && (
                            <div className="p-6 sm:p-8 space-y-6">
                                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                                    <div>
                                        <div className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                            {activeInvoice.documentTypeLabel} ({activeInvoice.standardLabel})
                                        </div>
                                        <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                                            Invoice #{activeInvoice.invoiceNumber}
                                        </h2>
                                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                            {activeInvoice.buyerReference && (
                                                <span>
                                                    Buyer Ref / Leitweg-ID: <span className="font-mono font-semibold">{activeInvoice.buyerReference}</span>
                                                </span>
                                            )}
                                            {activeInvoice.orderReference && (
                                                <span>
                                                    PO / Order Ref: <span className="font-mono font-semibold">{activeInvoice.orderReference}</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-left sm:text-right text-xs space-y-1">
                                        <div>
                                            <span className="text-slate-500">Issue Date:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.issueDate || '—'}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Due Date:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.dueDate || '—'}</strong>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Currency:</span>{' '}
                                            <strong className="font-mono text-slate-900 dark:text-white">{activeInvoice.currencyCode}</strong>
                                        </div>
                                    </div>
                                </div>

                                {/* Seller & Buyer Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1 text-xs">
                                        <div className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Seller / Supplier</div>
                                        <div className="text-sm font-bold text-slate-900 dark:text-white">{activeInvoice.seller.name || '—'}</div>
                                        <div>{activeInvoice.seller.street}</div>
                                        <div>
                                            {activeInvoice.seller.postalCode} {activeInvoice.seller.city} {activeInvoice.seller.countryCode}
                                        </div>
                                        {activeInvoice.seller.vatId && (
                                            <div className="pt-1 font-mono text-slate-600 dark:text-slate-300">
                                                VAT ID: <strong>{activeInvoice.seller.vatId}</strong>
                                            </div>
                                        )}
                                        {activeInvoice.seller.email && (
                                            <div className="text-slate-500">Email: {activeInvoice.seller.email}</div>
                                        )}
                                        {activeInvoice.seller.endpointId && (
                                            <div className="font-mono text-[11px] text-slate-500">Endpoint: {activeInvoice.seller.endpointId}</div>
                                        )}
                                    </div>

                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 space-y-1 text-xs">
                                        <div className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Buyer / Customer</div>
                                        <div className="text-sm font-bold text-slate-900 dark:text-white">{activeInvoice.buyer.name || '—'}</div>
                                        <div>{activeInvoice.buyer.street}</div>
                                        <div>
                                            {activeInvoice.buyer.postalCode} {activeInvoice.buyer.city} {activeInvoice.buyer.countryCode}
                                        </div>
                                        {activeInvoice.buyer.vatId && (
                                            <div className="pt-1 font-mono text-slate-600 dark:text-slate-300">
                                                VAT ID: <strong>{activeInvoice.buyer.vatId}</strong>
                                            </div>
                                        )}
                                        {activeInvoice.buyer.email && (
                                            <div className="text-slate-500">Email: {activeInvoice.buyer.email}</div>
                                        )}
                                        {activeInvoice.buyer.endpointId && (
                                            <div className="font-mono text-[11px] text-slate-500">Endpoint: {activeInvoice.buyer.endpointId}</div>
                                        )}
                                    </div>
                                </div>

                                {/* Line Items Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                                <th className="py-2.5 px-3 font-semibold">#</th>
                                                <th className="py-2.5 px-3 font-semibold">Item / Service</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                                                <th className="py-2.5 px-3 font-semibold">VAT</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Line Net</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {activeInvoice.lines.map((ln, idx) => (
                                                <tr key={`${ln.id}_${idx}`}>
                                                    <td className="py-2.5 px-3 font-mono text-slate-500">{ln.id}</td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold text-slate-900 dark:text-white">{ln.name || '(Unnamed Line Item)'}</div>
                                                        {ln.description && <div className="text-[11px] text-slate-500">{ln.description}</div>}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                                                        {ln.quantity} {ln.unitLabel}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                                                        {formatMoney(ln.unitPrice, activeInvoice.currencyCode)}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        {ln.vatRate}% ({ln.vatCategoryLabel})
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                                        {formatMoney(ln.lineNetAmount, activeInvoice.currencyCode)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Payment Details & Monetary Totals */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1.5">
                                        <div className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">Payment Details</div>
                                        <div>Method: <strong>{activeInvoice.payment.meansLabel || '—'}</strong></div>
                                        {activeInvoice.payment.accountName && <div>Account Name: <strong>{activeInvoice.payment.accountName}</strong></div>}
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
                                        {activeInvoice.note && <p className="pt-2 text-slate-500 italic">{activeInvoice.note}</p>}
                                    </div>

                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2 text-xs">
                                        {(activeInvoice.mathAudit.allowanceTotalAmount > 0 || activeInvoice.mathAudit.chargeTotalAmount > 0) && (
                                            <>
                                                <div className="flex justify-between text-slate-500">
                                                    <span>Sum of Line Net</span>
                                                    <span className="font-mono">{formatMoney(activeInvoice.mathAudit.sumOfLineNet, activeInvoice.currencyCode)}</span>
                                                </div>
                                                {activeInvoice.mathAudit.allowanceTotalAmount > 0 && (
                                                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                                        <span>Document Allowances (Discount)</span>
                                                        <span className="font-mono">-{formatMoney(activeInvoice.mathAudit.allowanceTotalAmount, activeInvoice.currencyCode)}</span>
                                                    </div>
                                                )}
                                                {activeInvoice.mathAudit.chargeTotalAmount > 0 && (
                                                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                                                        <span>Document Charges</span>
                                                        <span className="font-mono">+{formatMoney(activeInvoice.mathAudit.chargeTotalAmount, activeInvoice.currencyCode)}</span>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Tax Exclusive (Net)</span>
                                            <span className="font-mono font-semibold">{formatMoney(activeInvoice.mathAudit.taxExclusiveAmount, activeInvoice.currencyCode)}</span>
                                        </div>
                                        {activeInvoice.vatBreakdown.map((v, i) => (
                                            <div key={i} className="space-y-0.5">
                                                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                                    <span>VAT {v.rate}% ({v.categoryLabel})</span>
                                                    <span className="font-mono">{formatMoney(v.taxAmount, activeInvoice.currencyCode)}</span>
                                                </div>
                                                {v.exemptionReason && (
                                                    <div className="text-[10px] text-slate-400 italic">Reason: {v.exemptionReason}</div>
                                                )}
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 font-semibold">
                                            <span>Tax Inclusive Total</span>
                                            <span className="font-mono">{formatMoney(activeInvoice.mathAudit.taxInclusiveAmount, activeInvoice.currencyCode)}</span>
                                        </div>
                                        {activeInvoice.mathAudit.prepaidAmount > 0 && (
                                            <div className="flex justify-between text-slate-500">
                                                <span>Prepaid Amount</span>
                                                <span className="font-mono">-{formatMoney(activeInvoice.mathAudit.prepaidAmount, activeInvoice.currencyCode)}</span>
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
                            <div className="p-5 sm:p-6 space-y-5">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-500">Line Sum Δ</div>
                                        <div className={`mt-1 font-mono text-base font-bold ${activeInvoice.mathAudit.lineSumDelta === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {activeInvoice.mathAudit.lineSumDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-500">VAT Sum Δ</div>
                                        <div className={`mt-1 font-mono text-base font-bold ${activeInvoice.mathAudit.vatSumDelta === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {activeInvoice.mathAudit.vatSumDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-500">Gross Total Δ</div>
                                        <div className={`mt-1 font-mono text-base font-bold ${activeInvoice.mathAudit.inclusiveDelta === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {activeInvoice.mathAudit.inclusiveDelta.toFixed(2)}
                                        </div>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                                        <div className="text-slate-500">Payable Δ</div>
                                        <div className={`mt-1 font-mono text-base font-bold ${activeInvoice.mathAudit.payableDelta === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            {activeInvoice.mathAudit.payableDelta.toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                {activeInvoice.findings.length === 0 ? (
                                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                        <div>
                                            <div className="font-bold text-sm">All 25 EN 16931 / Line-Math / VAT / IBAN &amp; Profile Checks Passed</div>
                                            <p className="text-xs">Zero mathematical or mandatory-field compliance errors detected.</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {activeInvoice.findings.map((f) => (
                                            <div key={f.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.severity === 'error'
                                                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                                            }`}
                                                    >
                                                        {f.severity}
                                                    </span>
                                                    <span className="font-mono font-bold text-slate-900 dark:text-white">{f.ruleId}</span>
                                                    <span className="text-slate-500">{f.field}</span>
                                                </div>
                                                <p className="text-slate-700 dark:text-slate-300">{f.message}</p>
                                                {f.expected && f.actual && (
                                                    <p className="font-mono text-[11px] text-slate-500">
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
                            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        ZATCA Phase 1 &amp; Phase 2 TLV QR Inspector
                                    </h3>
                                    {activeInvoice.zatcaQr ? (
                                        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 text-xs space-y-1.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-emerald-700 dark:text-emerald-300">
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
                                            <div className="font-mono">Tag 2 (VAT ID): <strong>{activeInvoice.zatcaQr.vatNumber}</strong> ({activeInvoice.zatcaQr.isValidVat15 ? 'Valid 15-digit' : 'Invalid'})</div>
                                            <div className="font-mono">Tag 3 (Timestamp): {activeInvoice.zatcaQr.timestamp}</div>
                                            <div className="font-mono">Tag 4 (Total): {activeInvoice.zatcaQr.invoiceTotal} · Tag 5 (VAT): {activeInvoice.zatcaQr.vatTotal}</div>
                                            {activeInvoice.zatcaQr.xmlHash && (
                                                <div className="font-mono break-all">Tag 6 (XML Hash): {activeInvoice.zatcaQr.xmlHash}</div>
                                            )}
                                            {activeInvoice.zatcaQr.ecdsaSignature && (
                                                <div className="font-mono break-all">Tag 7 (ECDSA Sig): {activeInvoice.zatcaQr.ecdsaSignature.slice(0, 48)}…</div>
                                            )}
                                            {activeInvoice.zatcaQr.publicKey && (
                                                <div className="font-mono break-all">Tag 8 (Public Key): {activeInvoice.zatcaQr.publicKey.slice(0, 48)}…</div>
                                            )}
                                            {activeInvoice.zatcaQr.zatcaStamp && (
                                                <div className="font-mono break-all">Tag 9 (ZATCA Stamp): {activeInvoice.zatcaQr.zatcaStamp.slice(0, 48)}…</div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">No embedded ZATCA QR tag in this invoice. You can paste any standalone Base64 ZATCA QR below:</p>
                                    )}

                                    <div className="space-y-2 pt-2">
                                        <textarea
                                            rows={3}
                                            value={manualQrInput}
                                            onChange={(e) => setManualQrInput(e.target.value)}
                                            placeholder="Paste standalone ZATCA Base64 TLV QR string..."
                                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 font-mono text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleDecodeManualQr}
                                            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white"
                                        >
                                            Decode Standalone ZATCA QR
                                        </button>
                                        {manualQrError && <p className="text-xs text-rose-600">{manualQrError}</p>}
                                        {manualQrResult && (
                                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1 font-mono">
                                                <div>{manualQrResult.phase} · {manualQrResult.sellerName}</div>
                                                <div>VAT: {manualQrResult.vatNumber} ({manualQrResult.isValidVat15 ? 'Valid 15-digit' : 'Invalid'})</div>
                                                <div>Total: {manualQrResult.invoiceTotal} (VAT {manualQrResult.vatTotal})</div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <Paperclip className="w-4 h-4 text-blue-600" />
                                        Embedded XML Attachments ({activeInvoice.attachments.length})
                                    </h3>
                                    {activeInvoice.attachments.length === 0 ? (
                                        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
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
                                                        <div className="text-[11px] text-slate-500">
                                                            {att.mimeType} · {(att.byteLength / 1024).toFixed(1)} KB
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDownloadAttachment(att.fileName, att.mimeType, att.base64Content)}
                                                        className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 font-bold text-white shrink-0"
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
                            <div className="p-5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="relative flex-1 min-w-[220px] max-w-md">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={xmlSearch}
                                            onChange={(e) => setXmlSearch(e.target.value)}
                                            placeholder="Filter formatted XML lines (e.g. IBAN, TaxAmount, Leitweg)..."
                                            className="min-w-0 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => void handleCopyPrettyXml()}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                                    >
                                        {copiedXml ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                        {copiedXml ? 'Copied XML' : 'Copy Formatted XML'}
                                    </button>
                                </div>
                                <pre className="overflow-x-auto max-h-[480px] rounded-2xl bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed">
                                    <code>
                                        {xmlSearch.trim()
                                            ? prettyXml
                                                .split('\n')
                                                .filter((ln) => ln.toLowerCase().includes(xmlSearch.trim().toLowerCase()))
                                                .join('\n') || '(No matching XML lines)'
                                            : prettyXml}
                                    </code>
                                </pre>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}