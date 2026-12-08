'use client';

import React, { useState, useRef, useMemo, useId } from 'react';
import {
    UploadCloud,
    FileSpreadsheet,
    Download,
    ShieldCheck,
    CheckCircle2,
    AlertTriangle,
    AlertCircle,
    Loader2,
    Trash2,
    Sparkles,
    Copy,
    Check,
    Lock,
    ArrowUpDown,
    EyeOff,
    BarChart3,
    Table2,
    Search,
    Plus,
    X,
    FileCode2,
    Layers,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend,
} from 'recharts';
import {
    buildCategorySummary,
    buildMonthlySummary,
    buildSampleStatementPages,
    categorizeTransaction,
    convertBankStatementPdf,
    exportBankStatement,
    extractPayeeFromDescription,
    MAX_BATCH_FILES,
    MAX_PDF_FILE_BYTES,
    mergeParsedStatements,
    parseBankStatementPages,
    PdfPasswordRequiredError,
    reconcileTransactions,
    type BankStatementParseResult,
    type BankTransaction,
    type CustomCategoryRule,
    type DateFormatPreference,
    type ExportPresetId,
    type NumberLocalePreference,
    type SampleStatementId,
    type TransactionCategory,
} from '@/lib/bankStatementConverterEngine';

const ALL_CATEGORIES: TransactionCategory[] = [
    'Income & Payroll',
    'Software & SaaS',
    'Utilities & Telecom',
    'Travel & Transport',
    'Dining & Groceries',
    'Rent & Facilities',
    'Bank Fees & Interest',
    'Taxes & Government',
    'Transfers & Wires',
    'Marketing & Ads',
    'Healthcare',
    'Insurance',
    'Shopping & Supplies',
    'Uncategorized',
];

const EXPORT_PRESETS: Array<{
    id: ExportPresetId;
    label: string;
    badge: string;
    desc: string;
}> = [
        {
            id: 'xlsx_enterprise',
            label: 'Enterprise Excel (.xlsx)',
            badge: '3 Sheets',
            desc: 'Transactions + Monthly Summary + SHA-256 Audit Proof',
        },
        {
            id: 'csv_standard',
            label: 'Clean Standard CSV',
            badge: 'RFC-4180',
            desc: 'UTF-8 BOM, CWE-1236 formula-safe, all columns',
        },
        {
            id: 'csv_qbo_3col',
            label: 'QuickBooks Online (3-Col)',
            badge: 'QBO CSV',
            desc: 'Date, Description, Signed Amount',
        },
        {
            id: 'csv_qbo_4col',
            label: 'QuickBooks Online (4-Col)',
            badge: 'QBO CSV',
            desc: 'Date, Description, Credit, Debit',
        },
        {
            id: 'csv_xero',
            label: 'Xero Bank Statement',
            badge: 'Xero CSV',
            desc: '*Date, *Amount, Payee, Description, Reference',
        },
        {
            id: 'csv_wave',
            label: 'Wave / Zoho Books',
            badge: 'Accounting',
            desc: 'Date, Description, Amount, Category',
        },
        {
            id: 'ofx_qbo',
            label: 'OFX 2.1.1 / .QBO XML',
            badge: 'Direct Import',
            desc: 'Deterministic FITIDs for QuickBooks, Quicken & Sage',
        },
        {
            id: 'json_structured',
            label: 'Structured JSON',
            badge: 'API / Dev',
            desc: 'Typed transactions + full reconciliation metadata',
        },
    ];

function formatMoney(val: number | null, symbol: string): string {
    if (val === null || !Number.isFinite(val)) return '—';
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `${sign}${symbol}${abs}`;
}

export default function BankStatementConverter() {
    const formId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Uploaded files & parsing controls
    const [files, setFiles] = useState<File[]>([]);
    const [dateFormat, setDateFormat] = useState<DateFormatPreference>('auto');
    const [numberLocale, setNumberLocale] = useState<NumberLocalePreference>('auto');
    const [flipSigns, setFlipSigns] = useState<boolean>(false);
    const [maskPii, setMaskPii] = useState<boolean>(false);
    const [sanitizeFormulas, setSanitizeFormulas] = useState<boolean>(true);
    const [dateFormatOutput, setDateFormatOutput] = useState<'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY'>('YYYY-MM-DD');

    // Password unlock state
    const [passwordPromptFile, setPasswordPromptFile] = useState<File | null>(null);
    const [pdfPassword, setPdfPassword] = useState<string>('');
    const [passwordError, setPasswordError] = useState<string | null>(null);

    // Parsed result & interactive workbench state
    const [result, setResult] = useState<BankStatementParseResult | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [activeTab, setActiveTab] = useState<'ledger' | 'analytics' | 'rules'>('ledger');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [filterMode, setFilterMode] = useState<'all' | 'mismatches' | 'duplicates' | 'debits' | 'credits'>('all');
    const [pageIndex, setPageIndex] = useState<number>(0);
    const [copiedCsv, setCopiedCsv] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [enableOcrFallback, setEnableOcrFallback] = useState<boolean>(true);
    const [ocrProgress, setOcrProgress] = useState<{ page: number; totalPages: number; status: string; progress: number } | null>(null);

    // Custom auto-categorization rules
    const [customRules, setCustomRules] = useState<CustomCategoryRule[]>([]);
    const [newRuleKeyword, setNewRuleKeyword] = useState<string>('');
    const [newRuleCategory, setNewRuleCategory] = useState<TransactionCategory>('Software & SaaS');

    const PAGE_SIZE = 50;

    const recalculateResult = (
        base: BankStatementParseResult,
        updatedTransactions: BankTransaction[],
        allowSignAutoCorrection = false
    ): BankStatementParseResult => {
        const { transactions, statementOrder, reconciliation } = reconcileTransactions(
            updatedTransactions,
            base.metadata.detectedOpeningBalance,
            base.metadata.detectedClosingBalance,
            allowSignAutoCorrection
        );
        return {
            ...base,
            metadata: { ...base.metadata, statementOrder },
            transactions,
            reconciliation,
            monthlySummary: buildMonthlySummary(transactions),
            categorySummary: buildCategorySummary(transactions),
        };
    };

    const processFiles = async (
        targetFiles: File[],
        overrides: {
            password?: string;
            dateFormat?: DateFormatPreference;
            numberLocale?: NumberLocalePreference;
        } = {}
    ) => {
        if (targetFiles.length === 0) return;
        setIsProcessing(true);
        setError(null);
        setPasswordError(null);

        try {
            const parsedBatch: BankStatementParseResult[] = [];
            for (const f of targetFiles) {
                if (f.size > MAX_PDF_FILE_BYTES) {
                    throw new Error(`${f.name} exceeds the 100 MB per-file local processing limit.`);
                }
                const ab = await f.arrayBuffer();
                try {
                    const parsed = await convertBankStatementPdf(new Uint8Array(ab), f.name, {
                        dateFormat: overrides.dateFormat ?? dateFormat,
                        numberLocale: overrides.numberLocale ?? numberLocale,
                        flipSigns,
                        maskPii,
                        customRules,
                        password: overrides.password || pdfPassword || undefined,
                        enableOcrFallback,
                        onOcrProgress: (info) => setOcrProgress(info),
                    });
                    parsedBatch.push(parsed);
                } catch (err) {
                    if (err instanceof PdfPasswordRequiredError) {
                        setPasswordPromptFile(f);
                        setPasswordError(err.message);
                        setIsProcessing(false);
                        return;
                    }
                    throw err;
                }
            }

            setPasswordPromptFile(null);
            setPasswordError(null);
            const merged = mergeParsedStatements(parsedBatch);
            setResult(merged);
            setPageIndex(0);
            setStatusMessage(
                `Extracted ${merged.transactions.length} transactions from ${targetFiles.length} PDF statement(s).`
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to parse PDF bank statement.');
        } finally {
            setIsProcessing(false);
            setOcrProgress(null);
        }
    };

    const handleFileDropOrSelect = (incoming: FileList | File[]) => {
        const valid = Array.from(incoming).filter(
            (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
        );
        if (valid.length === 0) {
            setError('Please select valid PDF bank statement file(s) (.pdf).');
            return;
        }
        const capped = valid.slice(0, MAX_BATCH_FILES);
        setFiles(capped);
        void processFiles(capped);
    };

    const handleLoadSample = (sampleId: SampleStatementId) => {
        setError(null);
        setPasswordPromptFile(null);
        setFiles([]);
        const sample = buildSampleStatementPages(sampleId);
        const parsed = parseBankStatementPages(
            sample.pages,
            sample.fileName,
            'sample_demo_sha256_zero_upload_verified_000000000000000000000000',
            {
                dateFormat,
                numberLocale,
                flipSigns,
                maskPii,
                customRules,
            }
        );
        setResult(parsed);
        setPageIndex(0);
        setActiveTab('ledger');
        setStatusMessage(`Loaded sample statement: ${sample.fileName} (${parsed.transactions.length} transactions).`);
    };

    const handleReset = () => {
        setFiles([]);
        setResult(null);
        setError(null);
        setPasswordPromptFile(null);
        setPdfPassword('');
        setPasswordError(null);
        setSearchQuery('');
        setFilterMode('all');
        setPageIndex(0);
        setStatusMessage('Workspace cleared.');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleFlipSignsLive = () => {
        const nextFlip = !flipSigns;
        setFlipSigns(nextFlip);
        if (!result) return;
        const flipped = result.transactions.map((tx) => {
            const nextDebit = tx.credit;
            const nextCredit = tx.debit;
            const nextAmount = Number(((nextCredit ?? 0) - (nextDebit ?? 0)).toFixed(2));
            return {
                ...tx,
                debit: nextDebit,
                credit: nextCredit,
                amount: nextAmount,
            };
        });
        setResult(recalculateResult(result, flipped));
    };

    const handleUpdateTransaction = (
        txId: string,
        patch: Partial<Pick<BankTransaction, 'date' | 'description' | 'category' | 'debit' | 'credit' | 'excluded'>>
    ) => {
        if (!result) return;
        const updated = result.transactions.map((tx) => {
            if (tx.id !== txId) return tx;
            const mergedTx = { ...tx, ...patch };
            if ('debit' in patch || 'credit' in patch) {
                mergedTx.amount = Number(((mergedTx.credit ?? 0) - (mergedTx.debit ?? 0)).toFixed(2));
            }
            if ('description' in patch && typeof patch.description === 'string') {
                mergedTx.payee = extractPayeeFromDescription(patch.description);
            }
            return mergedTx;
        });
        setResult(recalculateResult(result, updated));
    };

    const handleMergeWithPrevious = (txId: string) => {
        if (!result) return;
        const idx = result.transactions.findIndex((t) => t.id === txId);
        if (idx <= 0) return;
        const updated = [...result.transactions];
        const prev = { ...updated[idx - 1] };
        const cur = updated[idx];
        prev.description = `${prev.description} ${cur.description}`.replace(/\s+/g, ' ').trim();
        prev.wrappedLineCount += 1;
        updated[idx - 1] = prev;
        updated.splice(idx, 1);
        setResult(recalculateResult(result, updated));
    };

    const handleAddCustomRule = () => {
        if (!newRuleKeyword.trim()) return;
        const nextRules: CustomCategoryRule[] = [
            ...customRules,
            {
                id: `rule_${Date.now()}`,
                keyword: newRuleKeyword.trim(),
                category: newRuleCategory,
            },
        ];
        setCustomRules(nextRules);
        setNewRuleKeyword('');
        if (result) {
            const recategorized = result.transactions.map((tx) => ({
                ...tx,
                category: categorizeTransaction(tx.description, tx.amount, nextRules),
            }));
            setResult(recalculateResult(result, recategorized));
        }
    };

    const handleRemoveCustomRule = (ruleId: string) => {
        const nextRules = customRules.filter((r) => r.id !== ruleId);
        setCustomRules(nextRules);
        if (result) {
            const recategorized = result.transactions.map((tx) => ({
                ...tx,
                category: categorizeTransaction(tx.description, tx.amount, nextRules),
            }));
            setResult(recalculateResult(result, recategorized));
        }
    };

    const handleDownloadPreset = (preset: ExportPresetId) => {
        if (!result) return;
        const exported = exportBankStatement(result, {
            preset,
            maskPii,
            sanitizeFormulas,
            dateFormatOutput,
            includeExcluded: false,
            includeDuplicates: false,
        });

        const blob = exported.binaryContent
            ? new Blob([exported.binaryContent as unknown as BlobPart], { type: exported.mimeType })
            : new Blob([exported.textContent || ''], { type: exported.mimeType });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exported.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setStatusMessage(`Downloaded ${exported.fileName} locally.`);
    };

    const handleCopyCsv = async () => {
        if (!result) return;
        const exported = exportBankStatement(result, {
            preset: 'csv_standard',
            maskPii,
            sanitizeFormulas,
            dateFormatOutput,
        });
        if (exported.textContent) {
            try {
                await navigator.clipboard.writeText(exported.textContent.replace(/^\uFEFF/, ''));
                setCopiedCsv(true);
                setStatusMessage('Copied clean CSV to clipboard.');
                setTimeout(() => setCopiedCsv(false), 2000);
            } catch {
                setStatusMessage('Clipboard access blocked by browser. Use Download CSV instead.');
            }
        }
    };

    const filteredTransactions = useMemo(() => {
        if (!result) return [];
        const q = searchQuery.trim().toLowerCase();
        return result.transactions.filter((tx) => {
            if (filterMode === 'mismatches' && tx.reconciliationStatus !== 'mismatch') return false;
            if (filterMode === 'duplicates' && !tx.isDuplicate) return false;
            if (filterMode === 'debits' && !(tx.debit && tx.debit > 0)) return false;
            if (filterMode === 'credits' && !(tx.credit && tx.credit > 0)) return false;
            if (q) {
                const hay = `${tx.date} ${tx.description} ${tx.payee} ${tx.category} ${tx.reference}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [result, searchQuery, filterMode]);

    const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
    const pagedTransactions = filteredTransactions.slice(
        pageIndex * PAGE_SIZE,
        (pageIndex + 1) * PAGE_SIZE
    );

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            {/* Screen-reader live status region */}
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy & Architecture Trust Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local Execution:</strong> Your bank statements never leave your device. Zero server uploads, unlimited pages, instant math reconciliation.
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {result && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Reset Workspace
                        </button>
                    )}
                </div>
            </div>

            {/* Upload Dropzone & Global Sample Presets */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-5">
                <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload PDF bank statement files"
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
                        if (e.dataTransfer.files?.length) {
                            handleFileDropOrSelect(e.dataTransfer.files);
                        }
                    }}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 sm:px-6 py-8 text-center transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDragging
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0a0f1a]/60 hover:border-blue-500 dark:hover:border-blue-500'
                        }`}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        id={`${formId}-file-input`}
                        type="file"
                        accept=".pdf,application/pdf"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                            if (e.target.files?.length) handleFileDropOrSelect(e.target.files);
                            e.target.value = '';
                        }}
                    />
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 mb-3">
                        {isProcessing ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                            <UploadCloud className="w-6 h-6" />
                        )}
                    </div>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                        Drop up to {MAX_BATCH_FILES} Bank Statement PDFs here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                        Supports digital statements from any bank worldwide (Chase, HSBC, Barclays, Wise, HBL, Meezan, HDFC, Emirates NBD, FNB). Multi-month PDFs are automatically merged & deduplicated.
                    </p>
                    {files.length > 0 && (
                        <div className="mt-3 flex flex-wrap justify-center gap-2">
                            {files.map((f) => (
                                <span
                                    key={f.name}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300"
                                >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    {f.name} ({(f.size / 1024).toFixed(0)} KB)
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Instant 1-Click Global Samples */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            Try Instant Sample:
                        </span>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('us_chase_business')}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                        >
                            US Chase Business (USD)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('uk_hsbc_business')}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                        >
                            UK HSBC Commercial (GBP)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('pk_meezan_commercial')}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                        >
                            Pakistan Meezan Bank (PKR)
                        </button>
                    </div>

                    {/* Parsing Controls */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <select
                            aria-label="Date format parsing"
                            value={dateFormat}
                            onChange={(e) => {
                                const v = e.target.value as DateFormatPreference;
                                setDateFormat(v);
                                if (files.length > 0) void processFiles(files, { dateFormat: v });
                            }}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200"
                        >
                            <option value="auto">Date: Auto-Detect</option>
                            <option value="DMY">Date: DD/MM/YYYY</option>
                            <option value="MDY">Date: MM/DD/YYYY</option>
                            <option value="ISO">Date: YYYY-MM-DD</option>
                        </select>
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={enableOcrFallback}
                                onChange={(e) => setEnableOcrFallback(e.target.checked)}
                                className="rounded text-blue-600"
                            />
                            <span>Auto WASM OCR (Scans)</span>
                        </label>
                        <select
                            aria-label="Number locale"
                            value={numberLocale}
                            onChange={(e) => {
                                const v = e.target.value as NumberLocalePreference;
                                setNumberLocale(v);
                                if (files.length > 0) void processFiles(files, { numberLocale: v });
                            }}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200"
                        >
                            <option value="auto">Numbers: Auto</option>
                            <option value="US_UK">1,234.56 (US/UK/PK/IN)</option>
                            <option value="EU_DOT_THOUSANDS">1.234,56 (Europe)</option>
                        </select>
                    </div>
                </div>

                {/* Live Local WebAssembly OCR Progress */}
                {ocrProgress && (
                    <div className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-900 dark:text-blue-200">
                            <span className="flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                                Running 100% Local WebAssembly OCR — Scanned Page {ocrProgress.page} of {ocrProgress.totalPages} ({ocrProgress.status})
                            </span>
                            <span className="font-mono">{ocrProgress.progress}%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-blue-200/70 dark:bg-blue-900/60 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-blue-600 transition-all duration-200"
                                style={{ width: `${Math.min(100, Math.max(4, ocrProgress.progress))}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Password-Protected PDF Unlock Bar */}
                {passwordPromptFile && (
                    <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <div className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200 flex-1">
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>
                                <strong>{passwordPromptFile.name}</strong> is encrypted. {passwordError}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <input
                                type="password"
                                value={pdfPassword}
                                onChange={(e) => setPdfPassword(e.target.value)}
                                placeholder="Enter PDF password"
                                className="flex-1 sm:w-48 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => void processFiles(files, { password: pdfPassword })}
                                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-sm font-semibold text-white transition"
                            >
                                Unlock Locally
                            </button>
                        </div>
                    </div>
                )}

                {/* Error Alert */}
                {error && (
                    <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}
            </div>

            {/* Main Parsed Workbench */}
            {result && (
                <div className="space-y-6">
                    {/* Warnings Banner (e.g., Scanned PDF) */}
                    {result.warnings.length > 0 && (
                        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-1">
                            {result.warnings.map((w, idx) => (
                                <div key={idx} className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{w}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Mathematical Reconciliation & KPI Dashboard */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Opening Balance</div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatMoney(result.reconciliation.openingBalance, result.metadata.currencySymbol)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {result.metadata.bankNameGuess}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Credits (+)</div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatMoney(result.reconciliation.totalCredits, result.metadata.currencySymbol)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {result.transactions.filter((t) => !t.excluded && !t.isDuplicate && (t.credit ?? 0) > 0).length} deposits
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Debits (−)</div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                                {formatMoney(result.reconciliation.totalDebits, result.metadata.currencySymbol)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {result.transactions.filter((t) => !t.excluded && !t.isDuplicate && (t.debit ?? 0) > 0).length} withdrawals
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Closing Balance</div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatMoney(result.reconciliation.closingBalance, result.metadata.currencySymbol)}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                Net: {formatMoney(result.reconciliation.netCashFlow, result.metadata.currencySymbol)}
                            </div>
                        </div>

                        <div
                            className={`col-span-2 lg:col-span-1 rounded-2xl border p-4 ${result.reconciliation.isFullyReconciled
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40'
                                : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40'
                                }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                                    Math Audit
                                </span>
                                {result.reconciliation.isFullyReconciled ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                )}
                            </div>
                            <div
                                className={`mt-1 text-base font-bold ${result.reconciliation.isFullyReconciled
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-amber-700 dark:text-amber-300'
                                    }`}
                            >
                                {result.reconciliation.isFullyReconciled
                                    ? '100% Reconciled'
                                    : `${result.reconciliation.mismatchRowCount} Mismatch(es)`}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                                Confidence: {result.reconciliation.overallConfidence}% · {result.strippedNoiseLineCount} noise lines stripped
                            </div>
                        </div>
                    </div>

                    {/* 8-Format Enterprise Export Studio */}
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <Download className="w-4 h-4 text-blue-600" />
                                    Enterprise Export Studio (8 Formats)
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    All exports run locally in RAM with CWE-1236 formula-injection protection.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={maskPii}
                                        onChange={(e) => setMaskPii(e.target.checked)}
                                        className="rounded text-blue-600"
                                    />
                                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-slate-700 dark:text-slate-200">Mask IBAN/Card PII</span>
                                </label>
                                <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={sanitizeFormulas}
                                        onChange={(e) => setSanitizeFormulas(e.target.checked)}
                                        className="rounded text-blue-600"
                                    />
                                    <span className="font-medium text-slate-700 dark:text-slate-200">CWE-1236 Safe</span>
                                </label>
                                <select
                                    aria-label="Export date format"
                                    value={dateFormatOutput}
                                    onChange={(e) =>
                                        setDateFormatOutput(e.target.value as 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY')
                                    }
                                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200"
                                >
                                    <option value="YYYY-MM-DD">Export Date: YYYY-MM-DD</option>
                                    <option value="MM/DD/YYYY">Export Date: MM/DD/YYYY</option>
                                    <option value="DD/MM/YYYY">Export Date: DD/MM/YYYY</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={() => void handleCopyCsv()}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                                >
                                    {copiedCsv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copiedCsv ? 'Copied CSV' : 'Copy CSV'}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {EXPORT_PRESETS.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => handleDownloadPreset(p.id)}
                                    className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0a0f1a]/60 p-3.5 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                            {p.label}
                                        </span>
                                        <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
                                            {p.badge}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                        {p.desc}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Interactive Ledger / Analytics / Rules Tabs */}
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('ledger')}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === 'ledger'
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <Table2 className="w-3.5 h-3.5" />
                                    Editable Ledger ({result.transactions.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('analytics')}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === 'analytics'
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <BarChart3 className="w-3.5 h-3.5" />
                                    Cash-Flow Analytics
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('rules')}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === 'rules'
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <Layers className="w-3.5 h-3.5" />
                                    Auto-Category Rules ({customRules.length})
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleFlipSignsLive}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                                title="Flip Debit and Credit columns (useful for Credit Card statements)"
                            >
                                <ArrowUpDown className="w-3.5 h-3.5 text-blue-600" />
                                Flip Debit / Credit Signs
                            </button>
                        </div>

                        {activeTab === 'ledger' && (
                            <div className="p-4 sm:p-5 space-y-4">
                                {/* Search & Filter Toolbar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[220px] max-w-md">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setPageIndex(0);
                                            }}
                                            placeholder="Search description, payee, reference, or category..."
                                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white"
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                        {(
                                            [
                                                ['all', `All (${result.transactions.length})`],
                                                ['mismatches', `Mismatches (${result.reconciliation.mismatchRowCount})`],
                                                ['duplicates', `Duplicates (${result.reconciliation.duplicateRowCount})`],
                                                ['debits', 'Debits'],
                                                ['credits', 'Credits'],
                                            ] as const
                                        ).map(([key, label]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => {
                                                    setFilterMode(key);
                                                    setPageIndex(0);
                                                }}
                                                className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${filterMode === key
                                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Responsive Ledger Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                                                <th className="py-2.5 px-3 font-semibold">Date</th>
                                                <th className="py-2.5 px-3 font-semibold min-w-[240px]">Description (Editable)</th>
                                                <th className="py-2.5 px-3 font-semibold">Category</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Debit (−)</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Credit (+)</th>
                                                <th className="py-2.5 px-3 font-semibold text-right">Balance</th>
                                                <th className="py-2.5 px-3 font-semibold text-center">Audit</th>
                                                <th className="py-2.5 px-3 font-semibold text-center">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                            {pagedTransactions.map((tx) => (
                                                <tr
                                                    key={tx.id}
                                                    className={`${tx.excluded || tx.isDuplicate
                                                        ? 'opacity-45 bg-slate-50/70 dark:bg-slate-900/40'
                                                        : tx.reconciliationStatus === 'mismatch'
                                                            ? 'bg-rose-50/60 dark:bg-rose-950/30'
                                                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                                                        }`}
                                                >
                                                    <td className="py-2 px-3 font-mono whitespace-nowrap text-slate-700 dark:text-slate-300">
                                                        {tx.date}
                                                    </td>
                                                    <td className="py-2 px-3">
                                                        <input
                                                            type="text"
                                                            value={tx.description}
                                                            onChange={(e) =>
                                                                handleUpdateTransaction(tx.id, { description: e.target.value })
                                                            }
                                                            aria-label={`Edit description for ${tx.date}`}
                                                            className="w-full bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-0.5 text-slate-900 dark:text-slate-100"
                                                        />
                                                        <div className="flex items-center gap-2 mt-0.5 px-1.5 text-[10px] text-slate-400">
                                                            <span>P.{tx.pageNumber}</span>
                                                            {tx.wrappedLineCount > 0 && (
                                                                <span className="text-blue-600 dark:text-blue-400">
                                                                    +{tx.wrappedLineCount} stitched line(s)
                                                                </span>
                                                            )}
                                                            {tx.isDuplicate && (
                                                                <span className="text-amber-600 font-semibold">DUPLICATE</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-2 px-3">
                                                        <select
                                                            value={tx.category}
                                                            onChange={(e) =>
                                                                handleUpdateTransaction(tx.id, {
                                                                    category: e.target.value as TransactionCategory,
                                                                })
                                                            }
                                                            aria-label="Transaction category"
                                                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-200"
                                                        >
                                                            {ALL_CATEGORIES.map((c) => (
                                                                <option key={c} value={c}>
                                                                    {c}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            aria-label={`Debit amount for ${tx.date}`}
                                                            value={tx.debit ?? ''}
                                                            placeholder="—"
                                                            onChange={(e) => {
                                                                const raw = e.target.value.trim();
                                                                const num = raw === '' ? null : Number(raw);
                                                                if (num === null || Number.isFinite(num)) {
                                                                    handleUpdateTransaction(tx.id, { debit: num });
                                                                }
                                                            }}
                                                            className="w-24 text-right bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-0.5 text-rose-600 dark:text-rose-400"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            aria-label={`Credit amount for ${tx.date}`}
                                                            value={tx.credit ?? ''}
                                                            placeholder="—"
                                                            onChange={(e) => {
                                                                const raw = e.target.value.trim();
                                                                const num = raw === '' ? null : Number(raw);
                                                                if (num === null || Number.isFinite(num)) {
                                                                    handleUpdateTransaction(tx.id, { credit: num });
                                                                }
                                                            }}
                                                            className="w-24 text-right bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                                                        {formatMoney(tx.balance, result.metadata.currencySymbol)}
                                                    </td>
                                                    <td className="py-2 px-3 text-center whitespace-nowrap">
                                                        {tx.reconciliationStatus === 'verified' ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                                                <CheckCircle2 className="w-3 h-3" /> OK
                                                            </span>
                                                        ) : tx.reconciliationStatus === 'mismatch' ? (
                                                            <span
                                                                title={`Expected ${formatMoney(tx.expectedBalance, result.metadata.currencySymbol)} (Δ ${formatMoney(tx.balanceDelta, result.metadata.currencySymbol)})`}
                                                                className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950/70 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 cursor-help"
                                                            >
                                                                <AlertTriangle className="w-3 h-3" /> Δ {tx.balanceDelta?.toFixed(2)}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                                                N/A
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-2 px-3 text-center whitespace-nowrap space-x-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMergeWithPrevious(tx.id)}
                                                            title="Merge this row into previous transaction description"
                                                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500"
                                                        >
                                                            Merge ↑
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleUpdateTransaction(tx.id, { excluded: !tx.excluded })
                                                            }
                                                            title={tx.excluded ? 'Include row in export' : 'Exclude row from export'}
                                                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-500"
                                                        >
                                                            {tx.excluded ? 'Restore' : 'Exclude'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {pagedTransactions.length === 0 && (
                                                <tr>
                                                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                                                        No transactions match the current filter.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                                        <span>
                                            Showing {pageIndex * PAGE_SIZE + 1}–
                                            {Math.min((pageIndex + 1) * PAGE_SIZE, filteredTransactions.length)} of{' '}
                                            {filteredTransactions.length} rows
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={pageIndex === 0}
                                                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                                                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold disabled:opacity-40"
                                            >
                                                Previous
                                            </button>
                                            <span>
                                                Page {pageIndex + 1} / {totalPages}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={pageIndex >= totalPages - 1}
                                                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                                                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold disabled:opacity-40"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'analytics' && (
                            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Monthly Inflow vs. Outflow ({result.metadata.currencyCode})
                                    </h3>
                                    <div className="h-64 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={result.monthlySummary}>
                                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                                <YAxis tick={{ fontSize: 11 }} />
                                                <Tooltip />
                                                <Legend />
                                                <Bar dataKey="inflow" name="Inflow (+)" fill="#10b981" radius={[6, 6, 0, 0]} />
                                                <Bar dataKey="outflow" name="Outflow (−)" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Spend Breakdown by Category
                                    </h3>
                                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                                        {result.categorySummary.map((cat) => (
                                            <div key={cat.category} className="space-y-1">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                        {cat.category} ({cat.txCount})
                                                    </span>
                                                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                                        {formatMoney(cat.totalOutflow, result.metadata.currencySymbol)} ({cat.sharePercent}%)
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full bg-blue-600"
                                                        style={{ width: `${Math.min(100, cat.sharePercent)}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'rules' && (
                            <div className="p-5 sm:p-6 space-y-4">
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Add custom merchant keywords to automatically categorize recurring transactions before exporting to Excel, QuickBooks, or Xero.
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="text"
                                        value={newRuleKeyword}
                                        onChange={(e) => setNewRuleKeyword(e.target.value)}
                                        placeholder="Keyword (e.g. CLOUDFLARE, MEPCO, ACME)"
                                        className="flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                                    />
                                    <select
                                        value={newRuleCategory}
                                        onChange={(e) => setNewRuleCategory(e.target.value as TransactionCategory)}
                                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
                                    >
                                        {ALL_CATEGORIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={handleAddCustomRule}
                                        className="inline-flex items-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Add Rule
                                    </button>
                                </div>

                                {customRules.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {customRules.map((rule) => (
                                            <span
                                                key={rule.id}
                                                className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-medium text-blue-800 dark:text-blue-200"
                                            >
                                                <span>
                                                    &ldquo;{rule.keyword}&rdquo; → <strong>{rule.category}</strong>
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveCustomRule(rule.id)}
                                                    aria-label={`Remove rule ${rule.keyword}`}
                                                    className="hover:text-rose-600"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Audit Fingerprint Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-4 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                            <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                                Detected: <strong>{result.metadata.detectedDateOrder}</strong> dates ·{' '}
                                <strong>{result.metadata.detectedNumberLocale === 'EU_DOT_THOUSANDS' ? 'European (1.234,56)' : 'Standard (1,234.56)'}</strong> ·{' '}
                                <strong>{result.metadata.statementOrder}</strong> order · Account <strong>{result.metadata.accountNumberMasked}</strong>{result.metadata.ocrUsed ? ` · Local WASM OCR (${result.metadata.ocrPageCount}p)` : ''}
                            </span>
                        </div>
                        <div className="font-mono truncate max-w-xs" title={result.metadata.sha256Fingerprint}>
                            SHA-256: {result.metadata.sha256Fingerprint.slice(0, 16)}…
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}