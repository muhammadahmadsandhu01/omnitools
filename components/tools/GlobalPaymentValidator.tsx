'use client';

import React, { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
    ShieldCheck,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Copy,
    Check,
    Upload,
    FileSpreadsheet,
    Download,
    Code2,
    Sparkles,
    Search,
    Layers,
    Globe2,
    Trash2,
    Wrench,
} from 'lucide-react';
import {
    GLOBAL_VALIDATOR_SAMPLES,
    IBAN_COUNTRIES,
    SAMPLE_BATCH_CSV,
    exportBatchValidation,
    runBatchValidation,
    validateIdentifier,
    type BatchRowInput,
    type BatchValidationSummary,
    type IdentifierKind,
} from '@/lib/globalPaymentValidatorEngine';

const TONE_CLASSES: Record<string, string> = {
    blue: 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200',
    emerald: 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
    amber: 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
    rose: 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200',
    neutral: 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100',
};

const MODE_OPTIONS: ReadonlyArray<{ id: IdentifierKind; label: string }> = [
    { id: 'auto', label: 'Auto-Detect (All Rails)' },
    { id: 'iban', label: 'IBAN (89 Countries)' },
    { id: 'swift_bic', label: 'SWIFT / BIC (ISO 9362)' },
    { id: 'vat_tax_id', label: 'Global VAT / GST / Tax ID' },
    { id: 'us_aba', label: 'US ABA Routing (RTN)' },
    { id: 'uk_sort_code', label: 'UK Sort Code' },
    { id: 'au_bsb', label: 'Australia BSB' },
    { id: 'in_ifsc', label: 'India IFSC' },
    { id: 'ca_eft', label: 'Canada EFT Routing' },
];

function parseDelimitedText(text: string): { headers: string[]; matrix: string[][] } {
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (lines.length === 0) return { headers: [], matrix: [] };

    const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
    const splitLine = (line: string): string[] => {
        const cells: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    cur += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch === delimiter && !inQuotes) {
                cells.push(cur.trim());
                cur = '';
            } else {
                cur += ch;
            }
        }
        cells.push(cur.trim());
        return cells;
    };
    const rows = lines.map(splitLine);

    const firstRow = rows[0];
    const looksLikeHeader =
        rows.length > 1 &&
        firstRow.some((c) => /iban|swift|bic|vat|tax|routing|code|id|vendor|name|account/i.test(c));

    if (looksLikeHeader) {
        return { headers: firstRow, matrix: rows.slice(1) };
    }
    const colCount = Math.max(...rows.map((r) => r.length));
    const headers = Array.from({ length: colCount }, (_, i) => `Column ${i + 1}`);
    return { headers, matrix: rows };
}

export default function GlobalPaymentValidator() {
    const [activeTab, setActiveTab] = useState<'instant' | 'batch' | 'reference'>('instant');
    const [mode, setMode] = useState<IdentifierKind>('auto');
    const [singleInput, setSingleInput] = useState<string>('DE89 3704 0044 0532 0130 00');
    const [copiedKey, setCopiedKey] = useState<string>('');
    const [statusMessage, setStatusMessage] = useState<string>('');

    // Batch cleaner state
    const [batchRawText, setBatchRawText] = useState<string>('');
    const [batchHeaders, setBatchHeaders] = useState<string[]>([]);
    const [batchMatrix, setBatchMatrix] = useState<string[][]>([]);
    const [primaryColIdx, setPrimaryColIdx] = useState<number>(0);
    const [secondaryColIdx, setSecondaryColIdx] = useState<number>(-1);
    const [labelColIdx, setLabelColIdx] = useState<number>(-1);
    const [batchFilter, setBatchFilter] = useState<'all' | 'valid' | 'invalid' | 'warnings' | 'duplicates'>('all');
    const [page, setPage] = useState<number>(1);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Reference search state
    const [refQuery, setRefQuery] = useState<string>('');
    const [sepaOnly, setSepaOnly] = useState<boolean>(false);

    const singleResult = useMemo(() => validateIdentifier(singleInput, mode), [singleInput, mode]);

    const batchSummary: BatchValidationSummary | null = useMemo(() => {
        if (batchMatrix.length === 0) return null;
        const inputs: BatchRowInput[] = batchMatrix
            .map((row, idx) => ({
                rowNumber: idx + 1,
                rawValue: row[primaryColIdx] ?? '',
                secondarySwiftOrIban: secondaryColIdx >= 0 ? (row[secondaryColIdx] ?? '') : undefined,
                label: labelColIdx >= 0 ? (row[labelColIdx] ?? '') : undefined,
            }))
            .filter((r) => r.rawValue.trim().length > 0);
        if (inputs.length === 0) return null;
        return runBatchValidation(inputs, mode);
    }, [batchMatrix, primaryColIdx, secondaryColIdx, labelColIdx, mode]);

    const filteredBatchRows = useMemo(() => {
        if (!batchSummary) return [];
        return batchSummary.rows.filter((r) => {
            if (batchFilter === 'valid') return r.isValid && !r.isDuplicate;
            if (batchFilter === 'invalid') return !r.isValid;
            if (batchFilter === 'warnings') return r.warnings.length > 0;
            if (batchFilter === 'duplicates') return r.isDuplicate;
            return true;
        });
    }, [batchSummary, batchFilter]);

    const PAGE_SIZE = 50;
    const totalPages = Math.max(1, Math.ceil(filteredBatchRows.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pageRows = filteredBatchRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    const filteredCountries = useMemo(() => {
        const q = refQuery.trim().toLowerCase();
        return Object.values(IBAN_COUNTRIES).filter((c) => {
            if (sepaOnly && !c.sepa) return false;
            if (!q) return true;
            return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
        });
    }, [refQuery, sepaOnly]);

    const handleCopy = (key: string, text: string) => {
        if (!text) return;
        navigator.clipboard?.writeText(text);
        setCopiedKey(key);
        setStatusMessage(`Copied ${key} to clipboard.`);
        setTimeout(() => setCopiedKey(''), 1600);
    };

    const applyParsedTable = (headers: string[], matrix: string[][], sourceLabel: string) => {
        setBatchHeaders(headers);
        setBatchMatrix(matrix);
        setPage(1);
        setBatchFilter('all');

        // Auto-select smart columns
        const idCol = headers.findIndex((h) => /iban|identifier|vat|tax|routing|account|code/i.test(h));
        const swiftCol = headers.findIndex((h, i) => i !== idCol && /swift|bic|secondary/i.test(h));
        const lblCol = headers.findIndex((h, i) => i !== idCol && i !== swiftCol && /vendor|name|company|payee|label/i.test(h));

        setPrimaryColIdx(idCol >= 0 ? idCol : 0);
        setSecondaryColIdx(swiftCol >= 0 ? swiftCol : -1);
        setLabelColIdx(lblCol >= 0 ? lblCol : -1);
        setStatusMessage(`Loaded ${matrix.length} rows from ${sourceLabel}.`);
    };

    const handleLoadSampleBatch = () => {
        setBatchRawText(SAMPLE_BATCH_CSV);
        const parsed = parseDelimitedText(SAMPLE_BATCH_CSV);
        applyParsedTable(parsed.headers, parsed.matrix, 'sample vendor batch');
    };

    const handleParsePastedBatch = (text: string) => {
        setBatchRawText(text);
        const parsed = parseDelimitedText(text);
        if (parsed.matrix.length > 0) {
            applyParsedTable(parsed.headers, parsed.matrix, 'pasted text');
        } else {
            setBatchHeaders([]);
            setBatchMatrix([]);
        }
    };

    const handleFileUpload = async (file: File) => {
        try {
            const ext = file.name.toLowerCase();
            if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
                const buf = await file.arrayBuffer();
                const wb = XLSX.read(buf, { type: 'array' });
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const aoa = XLSX.utils.sheet_to_json<Array<string | number | null>>(sheet, { header: 1, defval: '' });
                const cleanRows = aoa
                    .map((r) => r.map((c) => String(c ?? '').trim()))
                    .filter((r) => r.some((c) => c.length > 0));
                if (cleanRows.length > 1) {
                    applyParsedTable(cleanRows[0], cleanRows.slice(1), file.name);
                } else if (cleanRows.length === 1) {
                    applyParsedTable(['Column 1'], cleanRows, file.name);
                }
            } else {
                const text = await file.text();
                setBatchRawText(text.slice(0, 12000));
                const parsed = parseDelimitedText(text);
                applyParsedTable(parsed.headers, parsed.matrix, file.name);
            }
        } catch {
            setStatusMessage('Could not parse file. Please upload a valid CSV or Excel (.xlsx/.xls) file.');
        }
    };

    const handleExport = (format: 'xlsx' | 'clean_csv' | 'audit_csv' | 'json') => {
        if (!batchSummary) return;
        const out = exportBatchValidation(batchSummary, format);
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

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Zero-Upload Privacy Banner & Mode Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local Payment Hygiene:</strong> Vendor IBANs, SWIFT/BICs, VAT/Tax IDs, and payroll routing spreadsheets never leave your device.
                    </span>
                </div>
                <select
                    aria-label="Validation Rail Mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as IdentifierKind)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                    {MODE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>

            {/* Main 3-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                ['instant', 'Instant Validator & Anatomy', Sparkles],
                                ['batch', 'Batch CSV / Excel Cleaner (25k Rows)', Layers],
                                ['reference', '89-Country IBAN & Tax Reference', Globe2],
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
                    <span className="text-[11px] font-medium text-slate-500">
                        Offline algorithmic structure &amp; checksum engine
                    </span>
                </div>

                {/* TAB 1: INSTANT VALIDATOR & ANATOMY BREAKDOWN */}
                {activeTab === 'instant' && (
                    <div className="p-5 sm:p-6 space-y-6">
                        <div className="space-y-2.5">
                            <label htmlFor="global-id-input" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                                Paste Any IBAN, SWIFT/BIC, VAT/GST/ABN/EIN, or Bank Routing Number
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                                <input
                                    id="global-id-input"
                                    type="text"
                                    value={singleInput}
                                    onChange={(e) => setSingleInput(e.target.value)}
                                    placeholder="e.g. DE89 3704 0044 0532 0130 00, DEUTDEFF500, 27AAPFU0939F1ZV, 021000021..."
                                    className="flex-1 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 font-mono text-sm sm:text-base font-semibold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                                />
                                {singleInput && (
                                    <button
                                        type="button"
                                        onClick={() => setSingleInput('')}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Clear
                                    </button>
                                )}
                            </div>

                            {/* 1-Click Global Sample Chips */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="text-[11px] font-semibold text-slate-500 mr-1">Try Global Samples:</span>
                                {GLOBAL_VALIDATOR_SAMPLES.map((s) => (
                                    <button
                                        key={s.label}
                                        type="button"
                                        onClick={() => {
                                            setMode('auto');
                                            setSingleInput(s.value);
                                        }}
                                        title={s.note}
                                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Live Verdict Card */}
                        {singleInput.trim().length > 0 && (
                            <div className="space-y-4">
                                <div
                                    className={`rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${singleResult.isValid
                                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/25'
                                            : 'border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/25'
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        {singleResult.isValid ? (
                                            <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                        ) : (
                                            <XCircle className="w-7 h-7 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                        )}
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-base font-black text-slate-900 dark:text-white">
                                                    {singleResult.isValid ? 'VALID' : 'INVALID'} — {singleResult.kindLabel}
                                                </span>
                                                {singleResult.countryName && (
                                                    <span className="rounded-full bg-slate-900/10 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-bold">
                                                        {singleResult.countryCode} · {singleResult.countryName}
                                                    </span>
                                                )}
                                                {singleResult.checksumVerified && (
                                                    <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                                                        Checksum Verified
                                                    </span>
                                                )}
                                                {singleResult.sepaMember && (
                                                    <span className="rounded-full bg-blue-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                                                        SEPA Eligible
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                                                Print: <strong>{singleResult.formatted}</strong> &nbsp;|&nbsp; Electronic: <strong>{singleResult.cleaned}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('electronic', singleResult.cleaned)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                                        >
                                            {copiedKey === 'electronic' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                            Copy Electronic
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('print', singleResult.formatted)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                                        >
                                            {copiedKey === 'print' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                            Copy Print
                                        </button>
                                    </div>
                                </div>

                                {/* Errors, Warnings & Auto-Repair Hint */}
                                {singleResult.errors.length > 0 && (
                                    <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 space-y-1.5">
                                        {singleResult.errors.map((err, i) => (
                                            <div key={i} className="flex items-start gap-2 text-xs font-medium text-rose-900 dark:text-rose-200">
                                                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                                <span>{err}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {singleResult.warnings.length > 0 && (
                                    <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-2">
                                        {singleResult.warnings.map((w, i) => (
                                            <div key={i} className="flex items-start gap-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                                <span>{w}</span>
                                            </div>
                                        ))}
                                        {singleResult.repairSuggestion && (
                                            <button
                                                type="button"
                                                onClick={() => setSingleInput(singleResult.repairSuggestion!)}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold transition"
                                            >
                                                <Wrench className="w-3.5 h-3.5" />
                                                Apply Suggested Check-Digit Repair ({singleResult.repairSuggestion})
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Visual Anatomy Breakdown */}
                                <div className="space-y-2">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Structural Anatomy Breakdown
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        {singleResult.anatomy.map((seg, i) => (
                                            <div
                                                key={i}
                                                className={`rounded-2xl border p-3.5 space-y-1 ${TONE_CLASSES[seg.tone || 'neutral']}`}
                                            >
                                                <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">{seg.label}</div>
                                                <div className="font-mono text-base font-black break-all">{seg.value}</div>
                                                <div className="text-[11px] opacity-85">{seg.detail}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: ENTERPRISE BATCH CSV / EXCEL VALIDATOR & CLEANER */}
                {activeTab === 'batch' && (
                    <div className="p-5 sm:p-6 space-y-5">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* File Drop / Upload Box */}
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    const f = e.dataTransfer.files?.[0];
                                    if (f) handleFileUpload(f);
                                }}
                                className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-5 flex flex-col items-center justify-center text-center space-y-3"
                            >
                                <Upload className="w-8 h-8 text-blue-600" />
                                <div className="space-y-1">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                                        Upload Vendor / Payroll CSV or Excel (.xlsx, .xls)
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        Processes up to 25,000 rows locally — auto-cleans spaces, flags duplicates &amp; checks IBAN vs. SWIFT country mismatch.
                                    </div>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv,.txt,.xlsx,.xls"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleFileUpload(f);
                                    }}
                                    className="hidden"
                                />
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                                    >
                                        <Upload className="w-3.5 h-3.5" />
                                        Choose CSV / Excel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLoadSampleBatch}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500"
                                    >
                                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                                        Load 10-Row Sample (w/ Fraud &amp; Dupes)
                                    </button>
                                </div>
                            </div>

                            {/* Raw Multi-Line Paste Box */}
                            <div className="space-y-2">
                                <label htmlFor="batch-paste-box" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Or Paste Multi-Line Codes / CSV Directly
                                </label>
                                <textarea
                                    id="batch-paste-box"
                                    rows={6}
                                    value={batchRawText}
                                    onChange={(e) => handleParsePastedBatch(e.target.value)}
                                    placeholder="Paste one IBAN/SWIFT/VAT/Routing per line, or paste CSV with columns..."
                                    className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* Column Mapping Controls */}
                        {batchHeaders.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 text-xs">
                                <label className="space-y-1">
                                    <span className="font-bold text-slate-600 dark:text-slate-300 block">Primary Identifier Column</span>
                                    <select
                                        value={primaryColIdx}
                                        onChange={(e) => setPrimaryColIdx(Number(e.target.value))}
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        {batchHeaders.map((h, i) => (
                                            <option key={i} value={i}>
                                                {h || `Column ${i + 1}`}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="space-y-1">
                                    <span className="font-bold text-slate-600 dark:text-slate-300 block">Optional Cross-Check Column (SWIFT/IBAN)</span>
                                    <select
                                        value={secondaryColIdx}
                                        onChange={(e) => setSecondaryColIdx(Number(e.target.value))}
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value={-1}>None</option>
                                        {batchHeaders.map((h, i) => (
                                            <option key={i} value={i}>
                                                {h || `Column ${i + 1}`}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="space-y-1">
                                    <span className="font-bold text-slate-600 dark:text-slate-300 block">Optional Vendor / Label Column</span>
                                    <select
                                        value={labelColIdx}
                                        onChange={(e) => setLabelColIdx(Number(e.target.value))}
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value={-1}>None</option>
                                        {batchHeaders.map((h, i) => (
                                            <option key={i} value={i}>
                                                {h || `Column ${i + 1}`}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        )}

                        {/* Batch KPI Bar + 4 Enterprise Exports */}
                        {batchSummary && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
                                        <div className="text-[10px] text-slate-500 font-semibold">Total Processed</div>
                                        <div className="text-lg font-black tabular-nums">{batchSummary.totalRows.toLocaleString()}</div>
                                        <div className="text-[10px] text-slate-500">{batchSummary.elapsedMs} ms</div>
                                    </div>
                                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 p-3">
                                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">Valid</div>
                                        <div className="text-lg font-black tabular-nums text-emerald-600 dark:text-emerald-400">{batchSummary.validCount.toLocaleString()}</div>
                                    </div>
                                    <div className="rounded-2xl border border-rose-200 dark:border-rose-900 p-3">
                                        <div className="text-[10px] text-rose-700 dark:text-rose-400 font-semibold">Invalid</div>
                                        <div className="text-lg font-black tabular-nums text-rose-600 dark:text-rose-400">{batchSummary.invalidCount.toLocaleString()}</div>
                                    </div>
                                    <div className="rounded-2xl border border-amber-200 dark:border-amber-900 p-3">
                                        <div className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold">Warnings / Alerts</div>
                                        <div className="text-lg font-black tabular-nums text-amber-600 dark:text-amber-400">{batchSummary.warningCount.toLocaleString()}</div>
                                    </div>
                                    <div className="rounded-2xl border border-purple-200 dark:border-purple-900 p-3">
                                        <div className="text-[10px] text-purple-700 dark:text-purple-400 font-semibold">Duplicates</div>
                                        <div className="text-lg font-black tabular-nums text-purple-600 dark:text-purple-400">{batchSummary.duplicateCount.toLocaleString()}</div>
                                    </div>
                                    <div className="rounded-2xl border border-rose-200 dark:border-rose-900 p-3">
                                        <div className="text-[10px] text-rose-700 dark:text-rose-400 font-semibold">Country Mismatch</div>
                                        <div className="text-lg font-black tabular-nums text-rose-600 dark:text-rose-400">{batchSummary.crossCheckMismatchCount.toLocaleString()}</div>
                                    </div>
                                </div>

                                {/* Filter Pills + Export Toolbar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {(
                                            [
                                                ['all', `All (${batchSummary.totalRows})`],
                                                ['valid', `Clean Valid (${batchSummary.rows.filter((r) => r.isValid && !r.isDuplicate).length})`],
                                                ['invalid', `Invalid (${batchSummary.invalidCount})`],
                                                ['warnings', `Warnings (${batchSummary.warningCount})`],
                                                ['duplicates', `Duplicates (${batchSummary.duplicateCount})`],
                                            ] as const
                                        ).map(([f, lbl]) => (
                                            <button
                                                key={f}
                                                type="button"
                                                onClick={() => {
                                                    setBatchFilter(f);
                                                    setPage(1);
                                                }}
                                                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${batchFilter === f
                                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                                    }`}
                                            >
                                                {lbl}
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
                                            onClick={() => handleExport('clean_csv')}
                                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 dark:border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Clean Valid CSV
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleExport('audit_csv')}
                                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Full Audit CSV
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleExport('json')}
                                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                                        >
                                            <Code2 className="w-3.5 h-3.5" />
                                            JSON
                                        </button>
                                    </div>
                                </div>

                                {/* Paginated Audit Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                                <th className="py-2.5 px-3 font-semibold">#</th>
                                                <th className="py-2.5 px-3 font-semibold">Status</th>
                                                <th className="py-2.5 px-3 font-semibold">Label</th>
                                                <th className="py-2.5 px-3 font-semibold">Cleaned (Electronic)</th>
                                                <th className="py-2.5 px-3 font-semibold">Type / Country</th>
                                                <th className="py-2.5 px-3 font-semibold">Errors, Warnings &amp; Repair</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {pageRows.map((r) => (
                                                <tr key={r.rowNumber} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                                                    <td className="py-2.5 px-3 font-mono text-slate-500">{r.rowNumber}</td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="flex flex-wrap gap-1">
                                                            <span
                                                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.isValid
                                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                                                    }`}
                                                            >
                                                                {r.isValid ? 'VALID' : 'INVALID'}
                                                            </span>
                                                            {r.isDuplicate && (
                                                                <span className="rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 px-2 py-0.5 text-[10px] font-bold">
                                                                    DUP #{r.duplicateOfRow}
                                                                </span>
                                                            )}
                                                            {r.crossCheckStatus === 'mismatch' && (
                                                                <span className="rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                                                    MISMATCH
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300">{r.label || '—'}</td>
                                                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 dark:text-white">{r.cleaned || r.raw}</td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold">{r.kindLabel}</div>
                                                        <div className="text-[10px] text-slate-500">
                                                            {r.countryCode ? `${r.countryCode} · ${r.countryName}` : '—'}
                                                            {r.sepaMember ? ' · SEPA' : ''}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 space-y-0.5 max-w-xs">
                                                        {r.errors.map((e, i) => (
                                                            <div key={i} className="text-rose-600 dark:text-rose-400">{e}</div>
                                                        ))}
                                                        {r.warnings.map((w, i) => (
                                                            <div key={i} className="text-amber-700 dark:text-amber-300">{w}</div>
                                                        ))}
                                                        {r.errors.length === 0 && r.warnings.length === 0 && (
                                                            <span className="text-emerald-600 dark:text-emerald-400">Clean &amp; payment-ready</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <span>
                                            Showing page {safePage} of {totalPages} ({filteredBatchRows.length.toLocaleString()} matching rows)
                                        </span>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                disabled={safePage <= 1}
                                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-bold disabled:opacity-40"
                                            >
                                                Prev
                                            </button>
                                            <button
                                                type="button"
                                                disabled={safePage >= totalPages}
                                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-bold disabled:opacity-40"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: SEARCHABLE 89-COUNTRY IBAN & SEPA REFERENCE */}
                {activeTab === 'reference' && (
                    <div className="p-5 sm:p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="relative flex-1 min-w-[220px] max-w-md">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={refQuery}
                                    onChange={(e) => setRefQuery(e.target.value)}
                                    placeholder="Search 89 IBAN countries (e.g., Germany, PK, UAE, GB)..."
                                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs"
                                />
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={sepaOnly}
                                    onChange={(e) => setSepaOnly(e.target.checked)}
                                    className="rounded accent-blue-600"
                                />
                                SEPA Countries Only
                            </label>
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[420px]">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                    <tr>
                                        <th className="py-2.5 px-3 font-semibold">Code</th>
                                        <th className="py-2.5 px-3 font-semibold">Country</th>
                                        <th className="py-2.5 px-3 font-semibold text-center">Length</th>
                                        <th className="py-2.5 px-3 font-semibold text-center">SEPA</th>
                                        <th className="py-2.5 px-3 font-semibold">Example Structure (Click to Test)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                    {filteredCountries.map((c) => (
                                        <tr key={c.code} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                                            <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{c.code}</td>
                                            <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{c.name}</td>
                                            <td className="py-2 px-3 text-center font-mono">{c.length}</td>
                                            <td className="py-2 px-3 text-center">
                                                {c.sepa ? (
                                                    <span className="rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                                                        SEPA
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="py-2 px-3">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMode('iban');
                                                        setSingleInput(c.example);
                                                        setActiveTab('instant');
                                                    }}
                                                    className="font-mono text-[11px] text-slate-600 dark:text-slate-300 hover:text-blue-600 underline decoration-dotted"
                                                >
                                                    {c.example}
                                                </button>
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