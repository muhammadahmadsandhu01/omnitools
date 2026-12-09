'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback, useId } from 'react';
import {
    ShieldCheck,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Copy,
    Check,
    Upload,
    FileSpreadsheet,
    FileCode2,
    Download,
    Code2,
    Sparkles,
    Search,
    Layers,
    Globe2,
    Trash2,
    Wrench,
    Loader2,
    ChevronDown,
    ChevronUp,
    X,
} from 'lucide-react';
import {
    DOMESTIC_ROUTING_REFERENCE,
    GLOBAL_VALIDATOR_SAMPLES,
    GLOBAL_VAT_REFERENCE,
    IBAN_COUNTRIES,
    MAX_BATCH_FILE_BYTES,
    MAX_BATCH_ROWS,
    SAMPLE_BATCH_CSV,
    SAMPLE_SEPA_PAIN001_XML,
    explainIbanMod97,
    exportBatchValidation,
    looksLikeHeaderRow,
    parseSepaPain001Xml,
    runBatchValidation,
    runBatchValidationChunked,
    validateIdentifier,
    type BatchRowInput,
    type BatchValidationSummary,
    type IdentifierKind,
    type SepaPain001ParseResult,
} from '@/lib/globalPaymentValidatorEngine';

type MainTab = 'instant' | 'batch' | 'reference';
type RefSubTab = 'iban' | 'vat' | 'routing';
type NoticeTone = 'info' | 'success' | 'warning';

const FOCUS_RING =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950';

const TONE_CLASSES: Record<string, string> = {
    blue: 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200',
    emerald: 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
    amber: 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
    rose: 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200',
    neutral: 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100',
};

const MODE_OPTIONS: ReadonlyArray<{ id: IdentifierKind; label: string }> = [
    { id: 'auto', label: 'Auto-Detect (All Rails)' },
    { id: 'iban', label: 'IBAN (89 Countries + BBAN)' },
    { id: 'swift_bic', label: 'SWIFT / BIC (ISO 9362)' },
    { id: 'vat_tax_id', label: 'Global VAT / GST / Tax ID' },
    { id: 'us_aba', label: 'US ABA Routing (RTN)' },
    { id: 'uk_sort_code', label: 'UK Sort Code' },
    { id: 'au_bsb', label: 'Australia BSB' },
    { id: 'in_ifsc', label: 'India IFSC' },
    { id: 'ca_eft', label: 'Canada EFT Routing' },
    { id: 'nz_bank', label: 'New Zealand Bank Account' },
];

const MAIN_TABS: ReadonlyArray<{ id: MainTab; label: string; Icon: typeof Sparkles }> = [
    { id: 'instant', label: 'Instant Validator & Anatomy', Icon: Sparkles },
    { id: 'batch', label: 'Batch CSV / Excel / SEPA XML (25k+ Rows)', Icon: Layers },
    { id: 'reference', label: '89-Country IBAN, Tax & Routing Reference', Icon: Globe2 },
];

const REF_SUB_TABS: ReadonlyArray<{ id: RefSubTab; label: string }> = [
    { id: 'iban', label: '89 IBAN Countries' },
    { id: 'vat', label: 'Global VAT / GST / Tax IDs' },
    { id: 'routing', label: '6 Domestic Routing Rails' },
];

/** RFC-4180 multiline-safe delimited text parser with stack-safe column count */
function parseDelimitedText(text: string): { headers: string[]; matrix: string[][] } {
    const clean = text.replace(/^\uFEFF/, '');
    if (!clean.trim()) return { headers: [], matrix: [] };

    // Detect delimiter from first non-empty line outside quotes
    const firstLine = clean.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
    const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';

    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (inQuotes) {
            if (ch === '"') {
                if (clean[i + 1] === '"') {
                    currentCell += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                currentCell += ch;
            }
        } else if (ch === '"') {
            inQuotes = true;
        } else if (ch === delimiter) {
            currentRow.push(currentCell.trim());
            currentCell = '';
        } else if (ch === '\r' || ch === '\n') {
            if (ch === '\r' && clean[i + 1] === '\n') i++;
            currentRow.push(currentCell.trim());
            if (currentRow.some((c) => c.length > 0)) {
                rows.push(currentRow);
            }
            currentRow = [];
            currentCell = '';
        } else {
            currentCell += ch;
        }
    }

    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
    }

    if (rows.length === 0) return { headers: [], matrix: [] };

    if (looksLikeHeaderRow(rows[0], rows.length)) {
        return { headers: rows[0], matrix: rows.slice(1) };
    }
    const colCount = rows.reduce((max, r) => (r.length > max ? r.length : max), 0);
    const headers = Array.from({ length: colCount }, (_, i) => `Column ${i + 1}`);
    return { headers, matrix: rows };
}

async function copyTextWithFallback(text: string): Promise<boolean> {
    if (!text) return false;
    try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Fall through to legacy textarea copy
    }
    try {
        if (typeof document === 'undefined') return false;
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

export default function GlobalPaymentValidator() {
    const idPrefix = useId();
    const [activeTab, setActiveTab] = useState<MainTab>('instant');
    const [refSubTab, setRefSubTab] = useState<RefSubTab>('iban');
    const [mode, setMode] = useState<IdentifierKind>('auto');
    const [singleInput, setSingleInput] = useState<string>('DE89 3704 0044 0532 0130 00');
    const [showMod97Proof, setShowMod97Proof] = useState<boolean>(false);
    const [copiedKey, setCopiedKey] = useState<string>('');
    const [notice, setNotice] = useState<{ text: string; tone: NoticeTone } | null>(null);
    const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'clean_csv' | 'audit_csv' | 'json' | null>(null);

    // Batch cleaner state
    const [batchRawText, setBatchRawText] = useState<string>('');
    const [batchHeaders, setBatchHeaders] = useState<string[]>([]);
    const [batchMatrix, setBatchMatrix] = useState<string[][]>([]);
    const [sepaMeta, setSepaMeta] = useState<Omit<SepaPain001ParseResult, 'rows'> | null>(null);
    const [primaryColIdx, setPrimaryColIdx] = useState<number>(0);
    const [secondaryColIdx, setSecondaryColIdx] = useState<number>(-1);
    const [labelColIdx, setLabelColIdx] = useState<number>(-1);
    const [amountColIdx, setAmountColIdx] = useState<number>(-1);
    const [batchFilter, setBatchFilter] = useState<'all' | 'valid' | 'invalid' | 'warnings' | 'duplicates'>('all');
    const [page, setPage] = useState<number>(1);
    const [batchSummary, setBatchSummary] = useState<BatchValidationSummary | null>(null);
    const [isProcessingBatch, setIsProcessingBatch] = useState<boolean>(false);
    const [batchProgress, setBatchProgress] = useState<{ processed: number; total: number }>({ processed: 0, total: 0 });
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Reference search state
    const [refQuery, setRefQuery] = useState<string>('');
    const [sepaOnly, setSepaOnly] = useState<boolean>(false);

    // Timers ref for clean unmount & Safari blob URL revocation
    const timersRef = useRef<number[]>([]);
    const copyTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
            timersRef.current.forEach((t) => window.clearTimeout(t));
            timersRef.current = [];
        };
    }, []);

    const announce = useCallback((text: string, tone: NoticeTone = 'info') => {
        setNotice({ text, tone });
    }, []);

    const singleResult = useMemo(() => validateIdentifier(singleInput, mode), [singleInput, mode]);
    const mod97Trace = useMemo(
        () => (singleResult.kind === 'iban' && singleResult.cleaned.length >= 5 ? explainIbanMod97(singleResult.cleaned) : null),
        [singleResult.kind, singleResult.cleaned]
    );

    // Non-blocking chunked batch validation (instant for <= 1,500 rows, chunked with progress for up to 50k rows)
    useEffect(() => {
        if (batchMatrix.length === 0) {
            setBatchSummary(null);
            setIsProcessingBatch(false);
            return;
        }

        const inputs: BatchRowInput[] = batchMatrix
            .map((row, idx) => ({
                rowNumber: idx + 1,
                rawValue: row[primaryColIdx] ?? '',
                secondarySwiftOrIban: secondaryColIdx >= 0 ? (row[secondaryColIdx] ?? '') : undefined,
                label: labelColIdx >= 0 ? (row[labelColIdx] ?? '') : undefined,
                amount: amountColIdx >= 0 ? (row[amountColIdx] ?? '') : undefined,
            }))
            .filter((r) => r.rawValue.trim().length > 0);

        if (inputs.length === 0) {
            setBatchSummary(null);
            setIsProcessingBatch(false);
            return;
        }

        if (inputs.length <= 1500) {
            setBatchSummary(runBatchValidation(inputs, mode));
            setIsProcessingBatch(false);
            return;
        }

        let cancelled = false;
        setIsProcessingBatch(true);
        setBatchProgress({ processed: 0, total: inputs.length });

        runBatchValidationChunked(
            inputs,
            mode,
            (processed, total) => {
                if (!cancelled) setBatchProgress({ processed, total });
            },
            1500
        ).then((summary) => {
            if (!cancelled) {
                setBatchSummary(summary);
                setIsProcessingBatch(false);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [batchMatrix, primaryColIdx, secondaryColIdx, labelColIdx, amountColIdx, mode]);

    const cleanValidCount = useMemo(
        () => (batchSummary ? batchSummary.rows.filter((r) => r.isValid && !r.isDuplicate).length : 0),
        [batchSummary]
    );

    const repairableCount = useMemo(
        () => (batchSummary ? batchSummary.rows.filter((r) => !r.isValid && Boolean(r.repairSuggestion)).length : 0),
        [batchSummary]
    );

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

    const hasAmountColumn = useMemo(
        () => Boolean(batchSummary?.rows.some((r) => r.amount && r.amount.trim().length > 0)),
        [batchSummary]
    );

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

    const filteredVatRef = useMemo(() => {
        const q = refQuery.trim().toLowerCase();
        if (!q) return GLOBAL_VAT_REFERENCE;
        return GLOBAL_VAT_REFERENCE.filter(
            (v) =>
                v.country.toLowerCase().includes(q) ||
                v.prefix.toLowerCase().includes(q) ||
                v.checksumAlgo.toLowerCase().includes(q)
        );
    }, [refQuery]);

    const handleCopy = async (key: string, text: string) => {
        if (!text) return;
        const ok = await copyTextWithFallback(text);
        if (!ok) {
            announce('Clipboard permission blocked — copy manually or download CSV/Excel.', 'warning');
            return;
        }
        setCopiedKey(key);
        announce(`Copied ${key} to clipboard.`, 'success');
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedKey(''), 1600);
    };

    const applyParsedTable = (
        headers: string[],
        matrix: string[][],
        sourceLabel: string,
        xmlMeta: Omit<SepaPain001ParseResult, 'rows'> | null = null
    ) => {
        const wasTruncated = matrix.length > MAX_BATCH_ROWS;
        const boundedMatrix = wasTruncated ? matrix.slice(0, MAX_BATCH_ROWS) : matrix;

        setBatchHeaders(headers);
        setBatchMatrix(boundedMatrix);
        setSepaMeta(xmlMeta);
        setPage(1);
        setBatchFilter('all');

        const idCol = headers.findIndex((h) => /iban|identifier|vat|tax|routing|account|code/i.test(h));
        const swiftCol = headers.findIndex((h, i) => i !== idCol && /swift|bic|secondary/i.test(h));
        const lblCol = headers.findIndex((h, i) => i !== idCol && i !== swiftCol && /vendor|name|company|payee|creditor|label/i.test(h));
        const amtCol = headers.findIndex((h, i) => i !== idCol && i !== swiftCol && i !== lblCol && /amount|amt|sum|value/i.test(h));

        setPrimaryColIdx(idCol >= 0 ? idCol : 0);
        setSecondaryColIdx(swiftCol >= 0 ? swiftCol : -1);
        setLabelColIdx(lblCol >= 0 ? lblCol : -1);
        setAmountColIdx(amtCol >= 0 ? amtCol : -1);

        if (wasTruncated) {
            announce(
                `Loaded first ${MAX_BATCH_ROWS.toLocaleString()} of ${matrix.length.toLocaleString()} rows from ${sourceLabel} (browser memory cap).`,
                'warning'
            );
        } else {
            announce(`Loaded ${boundedMatrix.length.toLocaleString()} rows from ${sourceLabel}.`, 'success');
        }
    };

    const handleClearBatch = () => {
        setBatchRawText('');
        setBatchHeaders([]);
        setBatchMatrix([]);
        setSepaMeta(null);
        setBatchSummary(null);
        setBatchFilter('all');
        setPage(1);
        announce('Cleared batch workspace.', 'info');
    };

    const handleLoadSampleBatch = () => {
        setBatchRawText(SAMPLE_BATCH_CSV);
        const parsed = parseDelimitedText(SAMPLE_BATCH_CSV);
        applyParsedTable(parsed.headers, parsed.matrix, 'sample vendor batch');
    };

    const handleLoadSepaXmlSample = () => {
        setBatchRawText(SAMPLE_SEPA_PAIN001_XML);
        const parsed = parseSepaPain001Xml(SAMPLE_SEPA_PAIN001_XML);
        const headers = ['Creditor_Name', 'IBAN', 'BIC', 'Amount'];
        const matrix = parsed.rows.map((r) => [r.label || '', r.rawValue, r.secondarySwiftOrIban || '', r.amount || '']);
        applyParsedTable(headers, matrix, 'SEPA pain.001 XML sample', {
            messageId: parsed.messageId,
            creationDateTime: parsed.creationDateTime,
            initiatingParty: parsed.initiatingParty,
            controlSum: parsed.controlSum,
            declaredTransactionCount: parsed.declaredTransactionCount,
            computedControlSum: parsed.computedControlSum,
            controlSumStatus: parsed.controlSumStatus,
            transactionCountMatches: parsed.transactionCountMatches,
            transactionCount: parsed.transactionCount,
        });
    };

    const MAX_PASTE_CHARS = 10 * 1024 * 1024; // 10M-character pre-parse paste guard

    const handleParsePastedBatch = (text: string) => {
        if (text.length > MAX_PASTE_CHARS) {
            announce(
                `Pasted text is too large (${(text.length / (1024 * 1024)).toFixed(1)}M chars). Use file upload (up to 25 MB) for very large batches.`,
                'warning'
            );
            return;
        }
        setBatchRawText(text);
        const trimmed = text.trim();
        if (trimmed.startsWith('<') && /<CdtTrfTxInf\b/i.test(trimmed)) {
            const parsed = parseSepaPain001Xml(trimmed);
            if (parsed.rows.length > 0) {
                const headers = ['Creditor_Name', 'IBAN', 'BIC', 'Amount'];
                const matrix = parsed.rows.map((r) => [r.label || '', r.rawValue, r.secondarySwiftOrIban || '', r.amount || '']);
                applyParsedTable(headers, matrix, 'pasted SEPA pain.001 XML', {
                    messageId: parsed.messageId,
                    creationDateTime: parsed.creationDateTime,
                    initiatingParty: parsed.initiatingParty,
                    controlSum: parsed.controlSum,
                    declaredTransactionCount: parsed.declaredTransactionCount,
                    computedControlSum: parsed.computedControlSum,
                    controlSumStatus: parsed.controlSumStatus,
                    transactionCountMatches: parsed.transactionCountMatches,
                    transactionCount: parsed.transactionCount,
                });
                return;
            }
        }
        const parsed = parseDelimitedText(text);
        if (parsed.matrix.length > 0) {
            applyParsedTable(parsed.headers, parsed.matrix, 'pasted text');
        } else {
            setBatchHeaders([]);
            setBatchMatrix([]);
            setSepaMeta(null);
        }
    };

    const handleFileUpload = async (file: File) => {
        if (file.size > MAX_BATCH_FILE_BYTES) {
            announce(
                `File "${file.name}" is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum supported file size is 25 MB.`,
                'warning'
            );
            return;
        }
        try {
            const ext = file.name.toLowerCase();
            if (ext.endsWith('.xml')) {
                const text = await file.text();
                setBatchRawText(text.slice(0, 12000));
                const parsed = parseSepaPain001Xml(text);
                if (parsed.rows.length === 0) {
                    announce('No <CdtTrfTxInf> SEPA payment transactions found in XML file.', 'warning');
                    return;
                }
                const headers = ['Creditor_Name', 'IBAN', 'BIC', 'Amount'];
                const matrix = parsed.rows.map((r) => [r.label || '', r.rawValue, r.secondarySwiftOrIban || '', r.amount || '']);
                applyParsedTable(headers, matrix, file.name, {
                    messageId: parsed.messageId,
                    creationDateTime: parsed.creationDateTime,
                    initiatingParty: parsed.initiatingParty,
                    controlSum: parsed.controlSum,
                    declaredTransactionCount: parsed.declaredTransactionCount,
                    computedControlSum: parsed.computedControlSum,
                    controlSumStatus: parsed.controlSumStatus,
                    transactionCountMatches: parsed.transactionCountMatches,
                    transactionCount: parsed.transactionCount,
                });
            } else if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
                const [XLSX, buf] = await Promise.all([import('xlsx'), file.arrayBuffer()]);
                const wb = XLSX.read(buf, { type: 'array' });
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const aoa = XLSX.utils.sheet_to_json<Array<string | number | null>>(sheet, { header: 1, defval: '' });
                const cleanRows = aoa
                    .map((r) => r.map((c) => String(c ?? '').trim()))
                    .filter((r) => r.some((c) => c.length > 0));
                if (cleanRows.length === 0) {
                    announce('Spreadsheet appears to be empty.', 'warning');
                    return;
                }
                if (looksLikeHeaderRow(cleanRows[0], cleanRows.length)) {
                    applyParsedTable(cleanRows[0], cleanRows.slice(1), file.name);
                } else {
                    const colCount = cleanRows.reduce((max, r) => (r.length > max ? r.length : max), 0);
                    const headers = Array.from({ length: colCount }, (_, i) => `Column ${i + 1}`);
                    applyParsedTable(headers, cleanRows, file.name);
                }
            } else {
                const text = await file.text();
                setBatchRawText(text.slice(0, 12000));
                const parsed = parseDelimitedText(text);
                if (parsed.matrix.length === 0) {
                    announce('No rows detected in uploaded file.', 'warning');
                    return;
                }
                applyParsedTable(parsed.headers, parsed.matrix, file.name);
            }
        } catch {
            announce('Could not parse file. Please upload a valid CSV, Excel (.xlsx/.xls), or SEPA pain.001 XML file.', 'warning');
        }
    };

    // Feature 3 (P1-04): One-click Auto-Repair Check Digits for invalid IBAN rows in batch
    const handleAutoRepairBatch = () => {
        if (!batchSummary || repairableCount === 0) return;
        const repairMap = new Map<number, string>();
        for (const r of batchSummary.rows) {
            if (!r.isValid && r.repairSuggestion) {
                repairMap.set(r.rowNumber, r.repairSuggestion);
            }
        }
        if (repairMap.size === 0) return;

        setBatchMatrix((prev) =>
            prev.map((row, idx) => {
                const suggested = repairMap.get(idx + 1);
                if (!suggested) return row;
                const copy = [...row];
                copy[primaryColIdx] = suggested;
                return copy;
            })
        );
        announce(`Applied suggested IBAN check-digit repairs to ${repairMap.size} row${repairMap.size === 1 ? '' : 's'}.`, 'success');
    };

    const handleCopyCleanList = async () => {
        if (!batchSummary) return;
        const cleanIds = batchSummary.rows
            .filter((r) => r.isValid && !r.isDuplicate && r.cleaned)
            .map((r) => r.cleaned)
            .join('\n');
        if (!cleanIds) {
            announce('No clean valid identifiers available to copy.', 'warning');
            return;
        }
        await handleCopy('clean electronic list', cleanIds);
    };

    const handleExport = async (format: 'xlsx' | 'clean_csv' | 'audit_csv' | 'json') => {
        if (!batchSummary || exportingFormat) return;
        setExportingFormat(format);
        try {
            const out = await exportBatchValidation(batchSummary, format);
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
            const timer = window.setTimeout(() => URL.revokeObjectURL(url), 1500);
            timersRef.current.push(timer);
            announce(`Exported ${out.fileName} locally.`, 'success');
        } catch {
            announce('Export failed. Please retry or use CSV/JSON export.', 'warning');
        } finally {
            setExportingFormat(null);
        }
    };

    const handleMainTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
        let nextIdx = currentIdx;
        if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % MAIN_TABS.length;
        else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + MAIN_TABS.length) % MAIN_TABS.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = MAIN_TABS.length - 1;
        else return;
        e.preventDefault();
        const nextTab = MAIN_TABS[nextIdx].id;
        setActiveTab(nextTab);
        document.getElementById(`${idPrefix}-tab-${nextTab}`)?.focus();
    };

    const handleRefSubTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
        let nextIdx = currentIdx;
        if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % REF_SUB_TABS.length;
        else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + REF_SUB_TABS.length) % REF_SUB_TABS.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = REF_SUB_TABS.length - 1;
        else return;
        e.preventDefault();
        const nextSub = REF_SUB_TABS[nextIdx].id;
        setRefSubTab(nextSub);
        setRefQuery('');
        document.getElementById(`${idPrefix}-reftab-${nextSub}`)?.focus();
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            {/* Single Accessible Live Status Region / Visible Toast */}
            <div role="status" aria-live="polite" className={notice ? '' : 'sr-only'}>
                {notice && (
                    <div
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold ${notice.tone === 'warning'
                                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                                : notice.tone === 'success'
                                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                    : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                            }`}
                    >
                        <span>{notice.text}</span>
                        <button
                            type="button"
                            onClick={() => setNotice(null)}
                            aria-label="Dismiss notification"
                            className={`inline-flex items-center justify-center rounded-lg min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] opacity-80 hover:opacity-100 transition motion-reduce:transition-none ${FOCUS_RING}`}
                        >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>

            {/* Zero-Upload Privacy Banner & Mode Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                        <strong>100% Browser-Local Payment Hygiene:</strong> Vendor IBANs, SWIFT/BICs, VAT/Tax IDs, SEPA XML files, and payroll spreadsheets never leave your device.
                    </span>
                </div>
                <select
                    aria-label="Validation Rail Mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as IdentifierKind)}
                    className={`rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-bold text-slate-800 dark:text-slate-200 ${FOCUS_RING}`}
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
                    <div role="tablist" aria-label="Payment Validator Workbench Views" className="flex flex-wrap items-center gap-2">
                        {MAIN_TABS.map(({ id, label, Icon }, idx) => {
                            const selected = activeTab === id;
                            return (
                                <button
                                    key={id}
                                    id={`${idPrefix}-tab-${id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    aria-controls={`${idPrefix}-panel-${id}`}
                                    tabIndex={selected ? 0 : -1}
                                    onClick={() => setActiveTab(id)}
                                    onKeyDown={(e) => handleMainTabKeyDown(e, idx)}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${selected
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Offline ISO 13616 / BBAN / ISO 9362 / VAT engine
                    </span>
                </div>

                {/* TAB 1: INSTANT VALIDATOR & ANATOMY BREAKDOWN */}
                {activeTab === 'instant' && (
                    <div
                        id={`${idPrefix}-panel-instant`}
                        role="tabpanel"
                        aria-labelledby={`${idPrefix}-tab-instant`}
                        className="p-5 sm:p-6 space-y-6"
                    >
                        <div className="space-y-2.5">
                            <label htmlFor="global-id-input" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                Paste Any IBAN, SWIFT/BIC, VAT/GST/ABN/EIN, or Domestic Bank Routing Number
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                                <input
                                    id="global-id-input"
                                    type="text"
                                    value={singleInput}
                                    onChange={(e) => setSingleInput(e.target.value)}
                                    placeholder="e.g. DE89 3704 0044 0532 0130 00, FR76..., DEUTDEFF500, 27AAPFU0939F1ZV, 021000021..."
                                    className={`flex-1 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 min-h-[44px] font-mono text-base font-semibold text-slate-900 dark:text-white ${FOCUS_RING}`}
                                />
                                {singleInput && (
                                    <button
                                        type="button"
                                        onClick={() => setSingleInput('')}
                                        className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 min-h-[44px] text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        Clear
                                    </button>
                                )}
                            </div>

                            {/* 1-Click Global Sample Chips */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mr-1">Try Global Samples:</span>
                                {GLOBAL_VALIDATOR_SAMPLES.map((s) => (
                                    <button
                                        key={s.label}
                                        type="button"
                                        onClick={() => {
                                            setMode('auto');
                                            setSingleInput(s.value);
                                        }}
                                        title={s.note}
                                        className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {singleInput.trim().length === 0 && (
                            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-6 text-center text-xs text-slate-600 dark:text-slate-400">
                                Paste an IBAN, SWIFT/BIC, VAT/Tax ID, or domestic routing code above—or click any sample chip to inspect its checksum and anatomy instantly.
                            </div>
                        )}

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
                                            <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                                        ) : (
                                            <XCircle className="w-7 h-7 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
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
                                                {singleResult.bbanChecksumStatus === 'verified' && (
                                                    <span className="rounded-full bg-teal-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                                                        {singleResult.bbanChecksumDetail}
                                                    </span>
                                                )}
                                                {singleResult.sepaMember && (
                                                    <span className="rounded-full bg-blue-600 text-white px-2.5 py-0.5 text-[10px] font-bold">
                                                        SEPA Eligible
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">
                                                Print: <strong>{singleResult.formatted}</strong> &nbsp;|&nbsp; Electronic: <strong>{singleResult.cleaned}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('electronic format', singleResult.cleaned)}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            {copiedKey === 'electronic format' ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                            Copy Electronic
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy('print format', singleResult.formatted)}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            {copiedKey === 'print format' ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                            Copy Print
                                        </button>
                                        {singleResult.kind === 'iban' && singleResult.metadata.xmlTag && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopy('SEPA XML tag', singleResult.metadata.xmlTag)}
                                                className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                            >
                                                {copiedKey === 'SEPA XML tag' ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Code2 className="w-3.5 h-3.5" aria-hidden="true" />}
                                                SEPA XML
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Errors, Warnings & Auto-Repair Hint */}
                                {singleResult.errors.length > 0 && (
                                    <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 space-y-1.5">
                                        {singleResult.errors.map((err, i) => (
                                            <div key={i} className="flex items-start gap-2 text-xs font-medium text-rose-900 dark:text-rose-200">
                                                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span>{err}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {singleResult.warnings.length > 0 && (
                                    <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-2">
                                        {singleResult.warnings.map((w, i) => (
                                            <div key={i} className="flex items-start gap-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                                                <span>{w}</span>
                                            </div>
                                        ))}
                                        {singleResult.repairSuggestion && (
                                            <button
                                                type="button"
                                                onClick={() => setSingleInput(singleResult.repairSuggestion!)}
                                                className={`inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING}`}
                                            >
                                                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                                                Apply Suggested Check-Digit Repair ({singleResult.repairSuggestion})
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Visual Anatomy Breakdown (Frozen Heading Preserved Verbatim) */}
                                <div className="space-y-2">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                        Structural Anatomy Breakdown
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        {singleResult.anatomy.map((seg, i) => (
                                            <div
                                                key={i}
                                                className={`rounded-2xl border p-3.5 space-y-1 ${TONE_CLASSES[seg.tone || 'neutral']}`}
                                            >
                                                <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">{seg.label}</div>
                                                <div className="font-mono text-base font-black break-all">{seg.value}</div>
                                                <div className="text-[11px] opacity-90">{seg.detail}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Feature 2 (P1-03): Collapsible Step-by-Step ISO 7064 Mod-97-10 Math Proof */}
                                {mod97Trace && (
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 overflow-hidden">
                                        <button
                                            type="button"
                                            aria-expanded={showMod97Proof}
                                            onClick={() => setShowMod97Proof((prev) => !prev)}
                                            className={`w-full flex items-center justify-between gap-2 px-4 py-3 min-h-[44px] text-left text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <span>
                                                ISO 7064 Mod-97-10 Step-by-Step Math Proof (Remainder = {mod97Trace.remainder})
                                            </span>
                                            {showMod97Proof ? (
                                                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                                            )}
                                        </button>
                                        {showMod97Proof && (
                                            <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                                                <div>
                                                    <span className="font-semibold text-slate-600 dark:text-slate-400">1. Move first 4 chars to end: </span>
                                                    <code className="font-mono break-all text-slate-900 dark:text-white">{mod97Trace.rearranged}</code>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-slate-600 dark:text-slate-400">2. Convert letters (A=10 … Z=35): </span>
                                                    <code className="font-mono break-all text-slate-900 dark:text-white">{mod97Trace.numericExpanded}</code>
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-slate-600 dark:text-slate-400">3. Compute Mod 97: </span>
                                                    <strong className={mod97Trace.isValid ? 'text-emerald-700 dark:text-emerald-400 font-mono' : 'text-rose-700 dark:text-rose-400 font-mono'}>
                                                        remainder = {mod97Trace.remainder} ({mod97Trace.isValid ? 'PASS — equals 1' : 'FAIL — must equal 1'})
                                                    </strong>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: ENTERPRISE BATCH CSV / EXCEL / SEPA XML VALIDATOR & CLEANER */}
                {activeTab === 'batch' && (
                    <div
                        id={`${idPrefix}-panel-batch`}
                        role="tabpanel"
                        aria-labelledby={`${idPrefix}-tab-batch`}
                        className="p-5 sm:p-6 space-y-5"
                    >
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
                                <Upload className="w-8 h-8 text-blue-600" aria-hidden="true" />
                                <div className="space-y-1">
                                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                                        Upload CSV, Excel (.xlsx/.xls), or SEPA pain.001 XML
                                    </div>
                                    <div className="text-xs text-slate-600 dark:text-slate-400">
                                        Non-blocking local engine (up to 25 MB / 50,000 rows) — auto-detects headerless sheets, flags duplicates &amp; catches BEC IBAN/SWIFT mismatches.
                                    </div>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv,.txt,.xlsx,.xls,.xml"
                                    aria-label="Upload CSV, Excel, or SEPA pain.001 XML file"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleFileUpload(f);
                                        e.target.value = '';
                                    }}
                                    className="hidden"
                                />
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                        Choose CSV / Excel / XML
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLoadSampleBatch}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                                        Load CSV Sample
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLoadSepaXmlSample}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:border-indigo-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                    >
                                        <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        Load SEPA XML Sample
                                    </button>
                                </div>
                            </div>

                            {/* Raw Multi-Line Paste Box */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="batch-paste-box" className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                        Or Paste Multi-Line Codes, CSV, or SEPA pain.001 XML Directly
                                    </label>
                                    {(batchRawText || batchMatrix.length > 0) && (
                                        <button
                                            type="button"
                                            onClick={handleClearBatch}
                                            className={`inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 min-h-[44px] sm:min-h-0 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                                            Clear Batch
                                        </button>
                                    )}
                                </div>
                                <textarea
                                    id="batch-paste-box"
                                    rows={6}
                                    value={batchRawText}
                                    onChange={(e) => handleParsePastedBatch(e.target.value)}
                                    placeholder="Paste one IBAN/SWIFT/VAT/Routing per line, CSV columns, or SEPA pain.001 XML..."
                                    className={`w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-base sm:text-xs text-slate-900 dark:text-white ${FOCUS_RING}`}
                                />
                            </div>
                        </div>

                        {/* SEPA pain.001 XML Header & Control-Sum Reconciliation Banner (Feature 1 / P1-02) */}
                        {sepaMeta && (
                            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
                                    <FileCode2 className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                                    <span>ISO 20022 SEPA pain.001 Payment File Audited</span>
                                    {sepaMeta.controlSumStatus === 'match' && (
                                        <span className="rounded-full bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                            CtrlSum Verified
                                        </span>
                                    )}
                                    {sepaMeta.controlSumStatus === 'mismatch' && (
                                        <span className="rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                            CtrlSum Mismatch (Computed {sepaMeta.computedControlSum?.toFixed(2)})
                                        </span>
                                    )}
                                    {sepaMeta.transactionCountMatches === false && (
                                        <span className="rounded-full bg-amber-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                            NbOfTxs Mismatch (Header {sepaMeta.declaredTransactionCount} vs {sepaMeta.transactionCount})
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-indigo-800 dark:text-indigo-300">
                                    {sepaMeta.messageId && <span>MsgId: <strong>{sepaMeta.messageId}</strong></span>}
                                    {sepaMeta.initiatingParty && <span>Debtor: <strong>{sepaMeta.initiatingParty}</strong></span>}
                                    {sepaMeta.controlSum && <span>CtrlSum: <strong>{sepaMeta.controlSum}</strong></span>}
                                    <span>Txs: <strong>{sepaMeta.transactionCount}</strong></span>
                                </div>
                            </div>
                        )}

                        {/* Column Mapping Controls */}
                        {batchHeaders.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 text-xs">
                                <label className="space-y-1">
                                    <span className="font-bold text-slate-700 dark:text-slate-300 block">Primary Identifier Column</span>
                                    <select
                                        value={primaryColIdx}
                                        onChange={(e) => setPrimaryColIdx(Number(e.target.value))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs ${FOCUS_RING}`}
                                    >
                                        {batchHeaders.map((h, i) => (
                                            <option key={i} value={i}>
                                                {h || `Column ${i + 1}`}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="space-y-1">
                                    <span className="font-bold text-slate-700 dark:text-slate-300 block">Optional Cross-Check Column (SWIFT/IBAN)</span>
                                    <select
                                        value={secondaryColIdx}
                                        onChange={(e) => setSecondaryColIdx(Number(e.target.value))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs ${FOCUS_RING}`}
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
                                    <span className="font-bold text-slate-700 dark:text-slate-300 block">Optional Vendor / Label Column</span>
                                    <select
                                        value={labelColIdx}
                                        onChange={(e) => setLabelColIdx(Number(e.target.value))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs ${FOCUS_RING}`}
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
                                    <span className="font-bold text-slate-700 dark:text-slate-300 block">Optional Amount Column</span>
                                    <select
                                        value={amountColIdx}
                                        onChange={(e) => setAmountColIdx(Number(e.target.value))}
                                        className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs ${FOCUS_RING}`}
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

                        {/* Live Chunked Progress Bar */}
                        {isProcessingBatch && (
                            <div className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-2">
                                <div className="flex items-center justify-between text-xs font-bold text-blue-900 dark:text-blue-200">
                                    <span className="inline-flex items-center gap-2">
                                        <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                        Validating batch locally in non-blocking chunks...
                                    </span>
                                    <span className="font-mono">
                                        {batchProgress.processed.toLocaleString()} / {batchProgress.total.toLocaleString()} rows
                                    </span>
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label="Batch validation progress"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={
                                        batchProgress.total > 0
                                            ? Math.round((batchProgress.processed / batchProgress.total) * 100)
                                            : 0
                                    }
                                    className="h-2 w-full rounded-full bg-blue-200 dark:bg-blue-900 overflow-hidden"
                                >
                                    <div
                                        className="h-full bg-blue-600 transition-all duration-150 motion-reduce:transition-none"
                                        style={{
                                            width: `${batchProgress.total > 0 ? Math.round((batchProgress.processed / batchProgress.total) * 100) : 0}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Batch KPI Bar + 4 Enterprise Exports + Quick Actions */}
                        {batchSummary && !isProcessingBatch && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
                                        <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">Total Processed</div>
                                        <div className="text-lg font-black tabular-nums">{batchSummary.totalRows.toLocaleString()}</div>
                                        <div className="text-[10px] text-slate-600 dark:text-slate-400">{batchSummary.elapsedMs} ms</div>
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

                                {/* Filter Pills + Quick Actions + Export Toolbar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter batch rows">
                                        {(
                                            [
                                                ['all', `All (${batchSummary.totalRows})`],
                                                ['valid', `Clean Valid (${cleanValidCount})`],
                                                ['invalid', `Invalid (${batchSummary.invalidCount})`],
                                                ['warnings', `Warnings (${batchSummary.warningCount})`],
                                                ['duplicates', `Duplicates (${batchSummary.duplicateCount})`],
                                            ] as const
                                        ).map(([f, lbl]) => (
                                            <button
                                                key={f}
                                                type="button"
                                                aria-pressed={batchFilter === f}
                                                onClick={() => {
                                                    setBatchFilter(f);
                                                    setPage(1);
                                                }}
                                                className={`rounded-xl px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${batchFilter === f
                                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                                        : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                    }`}
                                            >
                                                {lbl}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {repairableCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleAutoRepairBatch}
                                                className={`inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-white transition motion-reduce:transition-none ${FOCUS_RING}`}
                                            >
                                                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                                                Auto-Repair Check Digits ({repairableCount})
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleCopyCleanList}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            {copiedKey === 'clean electronic list' ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                            Copy Clean List
                                        </button>
                                        <button
                                            type="button"
                                            disabled={exportingFormat !== null}
                                            onClick={() => handleExport('xlsx')}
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
                                            onClick={() => handleExport('clean_csv')}
                                            className={`inline-flex items-center gap-1 rounded-xl border border-emerald-300 dark:border-emerald-800 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-emerald-700 dark:text-emerald-300 disabled:opacity-60 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                            Clean Valid CSV
                                        </button>
                                        <button
                                            type="button"
                                            disabled={exportingFormat !== null}
                                            onClick={() => handleExport('audit_csv')}
                                            className={`inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-60 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                            Full Audit CSV
                                        </button>
                                        <button
                                            type="button"
                                            disabled={exportingFormat !== null}
                                            onClick={() => handleExport('json')}
                                            className={`inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-60 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                        >
                                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                                            JSON
                                        </button>
                                    </div>
                                </div>

                                {/* Paginated Audit Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                                                <th scope="col" className="py-2.5 px-3 font-semibold">#</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Status</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Label</th>
                                                {hasAmountColumn && <th scope="col" className="py-2.5 px-3 font-semibold">Amount</th>}
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Cleaned (Electronic)</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Type / Country</th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">Errors, Warnings &amp; Repair</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {pageRows.map((r) => {
                                                const isSecInvalid =
                                                    r.crossCheckStatus === 'mismatch' &&
                                                    Boolean(r.crossCheckNote?.startsWith('Secondary code'));
                                                return (
                                                    <tr key={r.rowNumber} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                                                        <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{r.rowNumber}</td>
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
                                                                {r.bbanChecksumStatus === 'verified' && (
                                                                    <span className="rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 px-2 py-0.5 text-[10px] font-bold">
                                                                        BBAN OK
                                                                    </span>
                                                                )}
                                                                {r.isDuplicate && (
                                                                    <span className="rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 px-2 py-0.5 text-[10px] font-bold">
                                                                        DUP #{r.duplicateOfRow}
                                                                    </span>
                                                                )}
                                                                {r.crossCheckStatus === 'mismatch' && (
                                                                    <span
                                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${isSecInvalid ? 'bg-amber-600' : 'bg-rose-600'
                                                                            }`}
                                                                    >
                                                                        {isSecInvalid ? 'SEC INVALID' : 'MISMATCH'}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300">{r.label || '—'}</td>
                                                        {hasAmountColumn && (
                                                            <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{r.amount || '—'}</td>
                                                        )}
                                                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 dark:text-white">{r.cleaned || r.raw}</td>
                                                        <td className="py-2.5 px-3">
                                                            <div className="font-semibold">{r.kindLabel}</div>
                                                            <div className="text-[10px] text-slate-600 dark:text-slate-400">
                                                                {r.countryCode ? `${r.countryCode} · ${r.countryName}` : '—'}
                                                                {r.sepaMember ? ' · SEPA' : ''}
                                                            </div>
                                                        </td>
                                                        <td className="py-2.5 px-3 space-y-0.5 max-w-xs">
                                                            {r.errors.map((e, i) => (
                                                                <div key={i} className="text-rose-700 dark:text-rose-400">{e}</div>
                                                            ))}
                                                            {r.warnings.map((w, i) => (
                                                                <div key={i} className="text-amber-700 dark:text-amber-300">{w}</div>
                                                            ))}
                                                            {r.errors.length === 0 && r.warnings.length === 0 && (
                                                                <span className="text-emerald-700 dark:text-emerald-400">Clean &amp; payment-ready</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                                        <span>
                                            Showing page {safePage} of {totalPages} ({filteredBatchRows.length.toLocaleString()} matching rows)
                                        </span>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                disabled={safePage <= 1}
                                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                                className={`rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 min-h-[44px] sm:min-h-0 font-bold disabled:opacity-40 transition motion-reduce:transition-none ${FOCUS_RING}`}
                                            >
                                                Prev
                                            </button>
                                            <button
                                                type="button"
                                                disabled={safePage >= totalPages}
                                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                                className={`rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 min-h-[44px] sm:min-h-0 font-bold disabled:opacity-40 transition motion-reduce:transition-none ${FOCUS_RING}`}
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

                {/* TAB 3: COMPLETE GLOBAL REFERENCE (IBAN + VAT/TAX + 6 DOMESTIC ROUTING RAILS) */}
                {activeTab === 'reference' && (
                    <div
                        id={`${idPrefix}-panel-reference`}
                        role="tabpanel"
                        aria-labelledby={`${idPrefix}-tab-reference`}
                        className="p-5 sm:p-6 space-y-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div role="tablist" aria-label="Reference Directory Views" className="flex flex-wrap items-center gap-1.5">
                                {REF_SUB_TABS.map(({ id: sub, label: lbl }, idx) => {
                                    const selected = refSubTab === sub;
                                    return (
                                        <button
                                            key={sub}
                                            id={`${idPrefix}-reftab-${sub}`}
                                            type="button"
                                            role="tab"
                                            aria-selected={selected}
                                            aria-controls={`${idPrefix}-refpanel-${sub}`}
                                            tabIndex={selected ? 0 : -1}
                                            onClick={() => {
                                                setRefSubTab(sub);
                                                setRefQuery('');
                                            }}
                                            onKeyDown={(e) => handleRefSubTabKeyDown(e, idx)}
                                            className={`rounded-xl px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-bold transition motion-reduce:transition-none ${FOCUS_RING} ${selected
                                                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                }`}
                                        >
                                            {lbl}
                                        </button>
                                    );
                                })}
                            </div>

                            {refSubTab !== 'routing' && (
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 min-w-[220px]">
                                        <Search className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" aria-hidden="true" />
                                        <input
                                            type="text"
                                            value={refQuery}
                                            aria-label={refSubTab === 'iban' ? 'Search 89 IBAN countries' : 'Search VAT and GST countries'}
                                            onChange={(e) => setRefQuery(e.target.value)}
                                            placeholder={refSubTab === 'iban' ? 'Search 89 IBAN countries...' : 'Search VAT/GST countries...'}
                                            className={`w-full bg-transparent py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-slate-900 dark:text-white ${FOCUS_RING}`}
                                        />
                                    </div>
                                    {refSubTab === 'iban' && (
                                        <label className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 text-xs font-semibold cursor-pointer text-slate-700 dark:text-slate-300">
                                            <input
                                                type="checkbox"
                                                checked={sepaOnly}
                                                onChange={(e) => setSepaOnly(e.target.checked)}
                                                className={`w-4 h-4 rounded accent-blue-600 ${FOCUS_RING}`}
                                            />
                                            SEPA Only
                                        </label>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Sub-Tab 3A: 89 IBAN Countries */}
                        {refSubTab === 'iban' && (
                            <div
                                id={`${idPrefix}-refpanel-iban`}
                                role="tabpanel"
                                aria-labelledby={`${idPrefix}-reftab-iban`}
                                className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[420px]"
                            >
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                        <tr>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Code</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Country</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-center">Length</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold text-center">SEPA</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Verified Example (Click to Test)</th>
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
                                                        <span className="text-slate-600 dark:text-slate-400">—</span>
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
                                                        className={`font-mono text-[11px] min-h-[44px] sm:min-h-0 px-1 text-slate-700 dark:text-slate-300 hover:text-blue-600 underline decoration-dotted ${FOCUS_RING}`}
                                                    >
                                                        {c.example}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Sub-Tab 3B: Global VAT / GST / Tax ID Reference (37 Jurisdictions) */}
                        {refSubTab === 'vat' && (
                            <div
                                id={`${idPrefix}-refpanel-vat`}
                                role="tabpanel"
                                aria-labelledby={`${idPrefix}-reftab-vat`}
                                className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[420px]"
                            >
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                        <tr>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Code</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Jurisdiction</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Official Structure</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Algorithm</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Example (Click to Test)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {filteredVatRef.map((v) => (
                                            <tr key={v.prefix} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                                                <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">{v.prefix}</td>
                                                <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{v.country}</td>
                                                <td className="py-2 px-3 text-slate-700 dark:text-slate-300">{v.pattern}</td>
                                                <td className="py-2 px-3">
                                                    <span className="rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                                                        {v.checksumAlgo}
                                                    </span>
                                                </td>
                                                <td className="py-2 px-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setMode('vat_tax_id');
                                                            setSingleInput(v.example);
                                                            setActiveTab('instant');
                                                        }}
                                                        className={`font-mono text-[11px] min-h-[44px] sm:min-h-0 px-1 text-slate-700 dark:text-slate-300 hover:text-blue-600 underline decoration-dotted ${FOCUS_RING}`}
                                                    >
                                                        {v.example}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Sub-Tab 3C: 6 Domestic Routing Rails */}
                        {refSubTab === 'routing' && (
                            <div
                                id={`${idPrefix}-refpanel-routing`}
                                role="tabpanel"
                                aria-labelledby={`${idPrefix}-reftab-routing`}
                                className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800"
                            >
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                                        <tr>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Country</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Payment Rail</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Format</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Verification</th>
                                            <th scope="col" className="py-2.5 px-3 font-semibold">Example (Click to Test)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                        {DOMESTIC_ROUTING_REFERENCE.map((r) => (
                                            <tr key={r.kind} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                                                <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{r.country}</td>
                                                <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{r.railName}</td>
                                                <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400">{r.format}</td>
                                                <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{r.checksum}</td>
                                                <td className="py-2.5 px-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setMode(r.kind);
                                                            setSingleInput(r.example);
                                                            setActiveTab('instant');
                                                        }}
                                                        className={`font-mono text-[11px] min-h-[44px] sm:min-h-0 px-1 text-blue-600 dark:text-blue-400 hover:underline ${FOCUS_RING}`}
                                                    >
                                                        {r.example}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// END OF FILE: components/tools/GlobalPaymentValidator.tsx