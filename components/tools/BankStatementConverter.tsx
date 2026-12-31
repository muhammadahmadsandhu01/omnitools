'use client';

import React, {
    Suspense,
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowUpDown,
    BarChart3,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Copy,
    Download,
    EyeOff,
    FileCode2,
    FileSpreadsheet,
    FileUp,
    Layers,
    Loader2,
    Lock,
    Plus,
    RotateCcw,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
    Table2,
    Trash2,
    Undo2,
    UploadCloud,
    Wand2,
    X,
} from 'lucide-react';
import {
    buildCategorySummary,
    buildMonthlySummary,
    buildSampleStatementPages,
    categorizeTransaction,
    convertBankStatementPdf,
    createManualBankTransaction,
    exportBankStatement,
    exportBankStatementAsync,
    extractPayeeFromDescription,
    MAX_BATCH_FILES,
    MAX_PDF_FILE_BYTES,
    mergeParsedStatements,
    parseBankStatementPages,
    parseImportedBankStatementJson,
    PdfPasswordRequiredError,
    reconcileTransactions,
    type BankStatementParseResult,
    type BankTransaction,
    type CustomCategoryRule,
    type DateFormatPreference,
    type ExportPresetId,
    type MonthlyCashFlowBucket,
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

const WORKBENCH_TABS: Array<'ledger' | 'analytics' | 'rules'> = [
    'ledger',
    'analytics',
    'rules',
];

const MAX_UNDO_STEPS = 25;
const MAX_JSON_IMPORT_BYTES = 5 * 1024 * 1024;
const PAGE_SIZE = 50;

type ToastKind = 'info' | 'success' | 'warning' | 'error';

interface ToastState {
    id: number;
    kind: ToastKind;
    message: string;
}

// Lazy-load Recharts only when the user opens the Cash-Flow Analytics tab
const LazyCashFlowChart = React.lazy(async () => {
    const Recharts = await import('recharts');
    const CashFlowChartInner: React.FC<{ data: MonthlyCashFlowBucket[] }> = ({ data }) => (
        <Recharts.ResponsiveContainer width="100%" height="100%">
            <Recharts.BarChart data={data}>
                <Recharts.CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <Recharts.XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <Recharts.YAxis tick={{ fontSize: 11 }} />
                <Recharts.Tooltip />
                <Recharts.Legend />
                <Recharts.Bar
                    dataKey="inflow"
                    name="Inflow (+)"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                />
                <Recharts.Bar
                    dataKey="outflow"
                    name="Outflow (−)"
                    fill="#f43f5e"
                    radius={[6, 6, 0, 0]}
                />
            </Recharts.BarChart>
        </Recharts.ResponsiveContainer>
    );
    return { default: CashFlowChartInner };
});

function formatMoney(val: number | null, symbol: string): string {
    if (val === null || !Number.isFinite(val)) return '—';
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `${sign}${symbol}${abs}`;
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
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
    } catch {
        ok = false;
    } finally {
        document.body.removeChild(textarea);
    }
    return ok;
}

interface SmoothNumberInputProps {
    value: number | null;
    ariaLabel: string;
    allowNegative?: boolean;
    placeholder?: string;
    className?: string;
    onBeforeFirstChange?: () => void;
    onCommit: (next: number | null) => void;
}

function SmoothNumberInput({
    value,
    ariaLabel,
    allowNegative = false,
    placeholder = '—',
    className = '',
    onBeforeFirstChange,
    onCommit,
}: SmoothNumberInputProps) {
    const [focused, setFocused] = useState(false);
    const [draft, setDraft] = useState<string>(value === null ? '' : String(value));
    const snapshotTakenRef = useRef(false);

    useEffect(() => {
        if (!focused) {
            setDraft(value === null ? '' : String(value));
        }
    }, [value, focused]);

    return (
        <input
            type="text"
            inputMode={allowNegative ? 'text' : 'decimal'}
            aria-label={ariaLabel}
            value={focused ? draft : value === null ? '' : value.toFixed(2)}
            placeholder={placeholder}
            onFocus={(e) => {
                setFocused(true);
                snapshotTakenRef.current = false;
                setDraft(value === null ? '' : String(value));
                e.currentTarget.select();
            }}
            onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                const trimmed = raw.trim().replace(/,/g, '');
                if (trimmed === '') {
                    if (!snapshotTakenRef.current) {
                        onBeforeFirstChange?.();
                        snapshotTakenRef.current = true;
                    }
                    onCommit(null);
                    return;
                }
                const pattern = allowNegative ? /^-?\d*(\.\d*)?$/ : /^\d*(\.\d*)?$/;
                if (!pattern.test(trimmed)) return;
                if (trimmed === '-' || trimmed === '.' || trimmed === '-.') return;
                const parsed = Number(trimmed);
                if (Number.isFinite(parsed)) {
                    if (!snapshotTakenRef.current) {
                        onBeforeFirstChange?.();
                        snapshotTakenRef.current = true;
                    }
                    onCommit(Number(parsed.toFixed(2)));
                }
            }}
            onBlur={() => {
                setFocused(false);
                snapshotTakenRef.current = false;
                const trimmed = draft.trim().replace(/,/g, '');
                if (trimmed === '') {
                    setDraft('');
                    return;
                }
                const parsed = Number(trimmed);
                if (Number.isFinite(parsed) && (allowNegative || parsed >= 0)) {
                    setDraft(String(Number(parsed.toFixed(2))));
                } else {
                    setDraft(value === null ? '' : String(value));
                }
            }}
            className={className}
        />
    );
}

interface SmoothTextInputProps {
    value: string;
    ariaLabel: string;
    placeholder?: string;
    className?: string;
    onBeforeFirstChange?: () => void;
    onCommit: (next: string) => void;
}

function SmoothTextInput({
    value,
    ariaLabel,
    placeholder,
    className = '',
    onBeforeFirstChange,
    onCommit,
}: SmoothTextInputProps) {
    const snapshotTakenRef = useRef(false);

    return (
        <input
            type="text"
            value={value}
            placeholder={placeholder}
            aria-label={ariaLabel}
            onFocus={() => {
                snapshotTakenRef.current = false;
            }}
            onChange={(e) => {
                if (!snapshotTakenRef.current) {
                    onBeforeFirstChange?.();
                    snapshotTakenRef.current = true;
                }
                onCommit(e.target.value);
            }}
            onBlur={() => {
                snapshotTakenRef.current = false;
            }}
            className={className}
        />
    );
}

function canFixRowBySignFlip(tx: BankTransaction): boolean {
    if (tx.reconciliationStatus !== 'mismatch') return false;
    if (tx.balanceDelta === null || !Number.isFinite(tx.balanceDelta)) return false;
    if (!Number.isFinite(tx.amount) || Math.abs(tx.amount) < 0.005) return false;
    const doubleAmount = 2 * tx.amount;
    return Math.abs(tx.balanceDelta + doubleAmount) < 0.02;
}

export default function BankStatementConverter() {
    const formId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const jsonImportInputRef = useRef<HTMLInputElement>(null);
    const dragDepthRef = useRef<number>(0);
    const runIdRef = useRef<number>(0);
    const timersRef = useRef<number[]>([]);
    const tabButtonRefs = useRef<Record<'ledger' | 'analytics' | 'rules', HTMLButtonElement | null>>({
        ledger: null,
        analytics: null,
        rules: null,
    });

    // StrictMode-safe Undo refs (synced only inside useEffect, never during render)
    const undoStackRef = useRef<Array<{ result: BankStatementParseResult; flipSigns: boolean }>>([]);
    const resultRef = useRef<BankStatementParseResult | null>(null);
    const flipSignsRef = useRef<boolean>(false);
    const [undoCount, setUndoCount] = useState<number>(0);

    // Uploaded files & parsing controls
    const [files, setFiles] = useState<File[]>([]);
    const [activeSampleId, setActiveSampleId] = useState<SampleStatementId | null>(null);
    const [dateFormat, setDateFormat] = useState<DateFormatPreference>('auto');
    const [numberLocale, setNumberLocale] = useState<NumberLocalePreference>('auto');
    const [flipSigns, setFlipSigns] = useState<boolean>(false);
    const [maskPii, setMaskPii] = useState<boolean>(false);
    const [sanitizeFormulas, setSanitizeFormulas] = useState<boolean>(true);
    const [dateFormatOutput, setDateFormatOutput] = useState<
        'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY'
    >('YYYY-MM-DD');
    const [showParsingOptions, setShowParsingOptions] = useState<boolean>(false);

    // Password unlock state
    const [passwordPromptFile, setPasswordPromptFile] = useState<File | null>(null);
    const [pdfPassword, setPdfPassword] = useState<string>('');
    const [passwordError, setPasswordError] = useState<string | null>(null);

    // Parsed result & interactive workbench state
    const [result, setResult] = useState<BankStatementParseResult | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [processingLabel, setProcessingLabel] = useState<string>('');
    const [isExportingXlsx, setIsExportingXlsx] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [toast, setToast] = useState<ToastState | null>(null);
    const [activeTab, setActiveTab] = useState<'ledger' | 'analytics' | 'rules'>('ledger');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [filterMode, setFilterMode] = useState<
        'all' | 'mismatches' | 'duplicates' | 'debits' | 'credits'
    >('all');
    const [pageIndex, setPageIndex] = useState<number>(0);
    const [copiedCsv, setCopiedCsv] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [enableOcrFallback, setEnableOcrFallback] = useState<boolean>(true);
    const [ocrProgress, setOcrProgress] = useState<{
        page: number;
        totalPages: number;
        status: string;
        progress: number;
    } | null>(null);

    // Bulk action state
    const [bulkCategory, setBulkCategory] = useState<TransactionCategory>('Software & SaaS');

    // Custom auto-categorization rules
    const [customRules, setCustomRules] = useState<CustomCategoryRule[]>([]);
    const [newRuleKeyword, setNewRuleKeyword] = useState<string>('');
    const [newRuleCategory, setNewRuleCategory] = useState<TransactionCategory>('Software & SaaS');

    // Sync resultRef and flipSignsRef cleanly inside useEffect
    useEffect(() => {
        resultRef.current = result;
    }, [result]);

    useEffect(() => {
        flipSignsRef.current = flipSigns;
    }, [flipSigns]);

    // Cleanup all timers and cancel any in-flight run on unmount
    useEffect(() => {
        return () => {
            runIdRef.current += 1;
            for (const tid of timersRef.current) {
                window.clearTimeout(tid);
            }
            timersRef.current = [];
        };
    }, []);

    const scheduleTimer = useCallback((fn: () => void, ms: number) => {
        const tid = window.setTimeout(() => {
            timersRef.current = timersRef.current.filter((id) => id !== tid);
            fn();
        }, ms);
        timersRef.current.push(tid);
        return tid;
    }, []);

    const notify = useCallback(
        (message: string, kind: ToastKind = 'info') => {
            if (kind !== 'error') {
                setStatusMessage(message);
            }
            const id = Date.now() + Math.floor(Math.random() * 1000);
            setToast({ id, kind, message });
            if (kind !== 'error') {
                scheduleTimer(() => {
                    setToast((cur) => (cur && cur.id === id ? null : cur));
                }, 4500);
            }
        },
        [scheduleTimer]
    );

    const pushUndoSnapshot = useCallback(
        (snapshotOverride?: BankStatementParseResult | null, flipSignsOverride?: boolean) => {
            const source = snapshotOverride ?? resultRef.current;
            if (!source) return;
            const cloned: BankStatementParseResult = {
                ...source,
                metadata: { ...source.metadata },
                reconciliation: { ...source.reconciliation },
                transactions: source.transactions.map((t) => ({ ...t })),
                monthlySummary: source.monthlySummary.map((m) => ({ ...m })),
                categorySummary: source.categorySummary.map((c) => ({ ...c })),
                warnings: [...source.warnings],
            };
            const nextStack = [
                ...undoStackRef.current,
                { result: cloned, flipSigns: flipSignsOverride ?? flipSignsRef.current },
            ];
            if (nextStack.length > MAX_UNDO_STEPS) {
                nextStack.shift();
            }
            undoStackRef.current = nextStack;
            setUndoCount(nextStack.length);
        },
        []
    );

    const clearUndoHistory = useCallback(() => {
        undoStackRef.current = [];
        setUndoCount(0);
    }, []);

    const handleUndo = useCallback(() => {
        if (undoStackRef.current.length === 0) return;
        const nextStack = [...undoStackRef.current];
        const previous = nextStack.pop();
        if (!previous) return;
        undoStackRef.current = nextStack;
        setUndoCount(nextStack.length);
        setResult(previous.result);
        setFlipSigns(previous.flipSigns);
        notify('Undid last ledger change.', 'info');
    }, [notify]);

    const recalculateResult = useCallback(
        (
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
        },
        []
    );

    const handleCancelProcessing = useCallback(() => {
        runIdRef.current += 1;
        setIsProcessing(false);
        setProcessingLabel('');
        setOcrProgress(null);
        notify('PDF / OCR processing cancelled.', 'warning');
    }, [notify]);

    const processFiles = useCallback(
        async (
            targetFiles: File[],
            overrides: {
                password?: string;
                dateFormat?: DateFormatPreference;
                numberLocale?: NumberLocalePreference;
            } = {}
        ) => {
            if (targetFiles.length === 0) return;
            const myRunId = ++runIdRef.current;
            setIsProcessing(true);
            setProcessingLabel(`Parsing 1 of ${targetFiles.length} PDF statement(s)...`);
            setError(null);
            setPasswordError(null);

            try {
                const parsedBatch: BankStatementParseResult[] = [];
                for (let idx = 0; idx < targetFiles.length; idx++) {
                    if (runIdRef.current !== myRunId) return;
                    const f = targetFiles[idx];
                    setProcessingLabel(
                        `Parsing ${idx + 1} of ${targetFiles.length}: ${f.name}`
                    );
                    if (f.size > MAX_PDF_FILE_BYTES) {
                        throw new Error(
                            `${f.name} exceeds the 100 MB per-file local processing limit.`
                        );
                    }
                    const ab = await f.arrayBuffer();
                    if (runIdRef.current !== myRunId) return;
                    try {
                        const parsed = await convertBankStatementPdf(new Uint8Array(ab), f.name, {
                            dateFormat: overrides.dateFormat ?? dateFormat,
                            numberLocale: overrides.numberLocale ?? numberLocale,
                            flipSigns,
                            maskPii,
                            customRules,
                            password: overrides.password || pdfPassword || undefined,
                            enableOcrFallback,
                            onOcrProgress: (info) => {
                                if (runIdRef.current === myRunId) setOcrProgress(info);
                            },
                            shouldAbort: () => runIdRef.current !== myRunId,
                        });
                        if (runIdRef.current !== myRunId) return;
                        parsedBatch.push(parsed);
                    } catch (err) {
                        if (runIdRef.current !== myRunId) return;
                        if (err instanceof PdfPasswordRequiredError) {
                            setPasswordPromptFile(f);
                            setPasswordError(err.message);
                            setIsProcessing(false);
                            setProcessingLabel('');
                            return;
                        }
                        throw err;
                    }
                }

                if (runIdRef.current !== myRunId) return;
                setPasswordPromptFile(null);
                setPasswordError(null);
                setActiveSampleId(null);
                clearUndoHistory();
                const merged = mergeParsedStatements(parsedBatch);
                setResult(merged);
                setPageIndex(0);
                notify(
                    `Extracted ${merged.transactions.length} transactions from ${targetFiles.length} PDF statement(s).`,
                    'success'
                );
            } catch (err) {
                if (runIdRef.current !== myRunId) return;
                const msg =
                    err instanceof Error ? err.message : 'Failed to parse PDF bank statement.';
                setError(msg);
            } finally {
                if (runIdRef.current === myRunId) {
                    setIsProcessing(false);
                    setProcessingLabel('');
                    setOcrProgress(null);
                }
            }
        },
        [
            clearUndoHistory,
            customRules,
            dateFormat,
            enableOcrFallback,
            flipSigns,
            maskPii,
            notify,
            numberLocale,
            pdfPassword,
        ]
    );

    const handleFileDropOrSelect = (incoming: FileList | File[]) => {
        const valid = Array.from(incoming).filter(
            (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
        );
        if (valid.length === 0) {
            setError('Please select valid PDF bank statement file(s) (.pdf).');
            return;
        }
        if (valid.length > MAX_BATCH_FILES) {
            notify(
                `Loaded the first ${MAX_BATCH_FILES} of ${valid.length} PDFs (${MAX_BATCH_FILES}-file batch limit).`,
                'warning'
            );
        }
        const capped = valid.slice(0, MAX_BATCH_FILES);
        setFiles(capped);
        void processFiles(capped);
    };

    const loadSampleWithOptions = useCallback(
        (
            sampleId: SampleStatementId,
            overrides: {
                dateFormat?: DateFormatPreference;
                numberLocale?: NumberLocalePreference;
            } = {}
        ) => {
            setError(null);
            setPasswordPromptFile(null);
            setFiles([]);
            setActiveSampleId(sampleId);
            clearUndoHistory();
            const sample = buildSampleStatementPages(sampleId);
            const parsed = parseBankStatementPages(
                sample.pages,
                sample.fileName,
                'sample_demo_sha256_zero_upload_verified_000000000000000000000000',
                {
                    dateFormat: overrides.dateFormat ?? dateFormat,
                    numberLocale: overrides.numberLocale ?? numberLocale,
                    flipSigns,
                    maskPii,
                    customRules,
                }
            );
            setResult(parsed);
            setPageIndex(0);
            setActiveTab('ledger');
            notify(
                `Loaded sample statement: ${sample.fileName} (${parsed.transactions.length} transactions).`,
                'success'
            );
        },
        [clearUndoHistory, customRules, dateFormat, flipSigns, maskPii, notify, numberLocale]
    );

    const handleLoadSample = (sampleId: SampleStatementId) => {
        loadSampleWithOptions(sampleId);
    };

    const handleImportJsonFile = async (file: File) => {
        setError(null);
        if (file.size > MAX_JSON_IMPORT_BYTES) {
            setError(`${file.name} exceeds the 5 MB JSON import limit.`);
            return;
        }
        try {
            const rawText = await file.text();
            const imported = parseImportedBankStatementJson(rawText);
            if (!imported.result) {
                setError(imported.error || 'Could not parse the selected JSON file.');
                return;
            }
            if (resultRef.current) {
                pushUndoSnapshot(resultRef.current);
            }
            setFiles([]);
            setActiveSampleId(null);
            setPasswordPromptFile(null);
            setResult(imported.result);
            setPageIndex(0);
            setFilterMode('all');
            setActiveTab('ledger');
            notify(
                `Imported ${imported.result.transactions.length} transactions from ${file.name}.`,
                'success'
            );
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Failed to read the selected JSON file.'
            );
        }
    };

    const handleReset = () => {
        runIdRef.current += 1;
        setIsProcessing(false);
        setProcessingLabel('');
        setOcrProgress(null);
        setFiles([]);
        setActiveSampleId(null);
        setResult(null);
        clearUndoHistory();
        setError(null);
        setPasswordPromptFile(null);
        setPdfPassword('');
        setPasswordError(null);
        setSearchQuery('');
        setFilterMode('all');
        setPageIndex(0);
        notify('Workspace cleared.', 'info');
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (jsonImportInputRef.current) jsonImportInputRef.current.value = '';
    };

    const handleFlipSignsLive = () => {
        const prevFlip = flipSigns;
        const nextFlip = !prevFlip;
        setFlipSigns(nextFlip);
        if (!result) return;
        pushUndoSnapshot(result, prevFlip);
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
        notify('Flipped Debit and Credit columns across all rows.', 'info');
    };

    const handleUpdateTransaction = (
        txId: string,
        patch: Partial<
            Pick<
                BankTransaction,
                'date' | 'description' | 'category' | 'debit' | 'credit' | 'balance' | 'excluded'
            >
        >,
        captureUndo = true
    ) => {
        if (!result) return;
        if (captureUndo) pushUndoSnapshot(result);
        const updated = result.transactions.map((tx) => {
            if (tx.id !== txId) return tx;
            const mergedTx = { ...tx, ...patch };
            if ('debit' in patch || 'credit' in patch) {
                mergedTx.amount = Number(
                    ((mergedTx.credit ?? 0) - (mergedTx.debit ?? 0)).toFixed(2)
                );
            }
            if ('description' in patch && typeof patch.description === 'string') {
                mergedTx.payee = extractPayeeFromDescription(patch.description);
            }
            return mergedTx;
        });
        setResult(recalculateResult(result, updated));
    };

    const handleQuickFixMismatch = (tx: BankTransaction) => {
        if (!result) return;
        pushUndoSnapshot(result);
        if (canFixRowBySignFlip(tx)) {
            const nextDebit = tx.credit;
            const nextCredit = tx.debit;
            handleUpdateTransaction(
                tx.id,
                { debit: nextDebit, credit: nextCredit },
                false
            );
            notify(`Flipped debit/credit sign on ${tx.date} row.`, 'success');
            return;
        }
        if (tx.expectedBalance !== null && Number.isFinite(tx.expectedBalance)) {
            handleUpdateTransaction(
                tx.id,
                { balance: Number(tx.expectedBalance.toFixed(2)) },
                false
            );
            notify(
                `Matched running balance on ${tx.date} row to ${formatMoney(
                    tx.expectedBalance,
                    result.metadata.currencySymbol
                )}.`,
                'success'
            );
        }
    };

    const handleMergeWithPrevious = (txId: string) => {
        if (!result) return;
        const idx = result.transactions.findIndex((t) => t.id === txId);
        if (idx <= 0) return;
        pushUndoSnapshot(result);
        const updated = [...result.transactions];
        const prev = { ...updated[idx - 1] };
        const cur = updated[idx];
        prev.description = `${prev.description} ${cur.description}`.replace(/\s+/g, ' ').trim();
        prev.payee = extractPayeeFromDescription(prev.description);
        prev.wrappedLineCount += 1;
        // B-04 fix: preserve monetary values if previous row was a description-only header/stub
        if (
            prev.debit === null &&
            prev.credit === null &&
            (cur.debit !== null || cur.credit !== null)
        ) {
            prev.debit = cur.debit;
            prev.credit = cur.credit;
            prev.amount = cur.amount;
        }
        if (prev.balance === null && cur.balance !== null) {
            prev.balance = cur.balance;
        }
        updated[idx - 1] = prev;
        updated.splice(idx, 1);
        setResult(recalculateResult(result, updated));
        notify('Merged row into previous transaction.', 'info');
    };

    const handleAddManualRow = () => {
        if (!result) return;
        pushUndoSnapshot(result);
        const sourceFile = result.metadata.fileName || 'Manual_Entry.pdf';
        const manualTx = createManualBankTransaction(sourceFile);
        const updated = [manualTx, ...result.transactions];
        setResult(recalculateResult(result, updated));
        setFilterMode('all');
        setSearchQuery('');
        setPageIndex(0);
        notify('Added new manual transaction row at top of ledger.', 'success');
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
            pushUndoSnapshot(result);
            const recategorized = result.transactions.map((tx) => ({
                ...tx,
                category: categorizeTransaction(tx.description, tx.amount, nextRules),
            }));
            setResult(recalculateResult(result, recategorized));
        }
        notify(`Added auto-category rule for "${newRuleKeyword.trim()}".`, 'success');
    };

    const handleRemoveCustomRule = (ruleId: string) => {
        const nextRules = customRules.filter((r) => r.id !== ruleId);
        setCustomRules(nextRules);
        if (result) {
            pushUndoSnapshot(result);
            const recategorized = result.transactions.map((tx) => ({
                ...tx,
                category: categorizeTransaction(tx.description, tx.amount, nextRules),
            }));
            setResult(recalculateResult(result, recategorized));
        }
        notify('Removed custom categorization rule.', 'info');
    };

    const handleDownloadPreset = async (preset: ExportPresetId) => {
        if (!result) return;
        if (preset === 'xlsx_enterprise') {
            setIsExportingXlsx(true);
        }
        try {
            const exported = await exportBankStatementAsync(result, {
                preset,
                maskPii,
                sanitizeFormulas,
                dateFormatOutput,
                includeExcluded: false,
                includeDuplicates: false,
            });

            const blob = exported.binaryContent
                ? new Blob([exported.binaryContent as unknown as BlobPart], {
                    type: exported.mimeType,
                })
                : new Blob([exported.textContent || ''], { type: exported.mimeType });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = exported.fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            scheduleTimer(() => URL.revokeObjectURL(url), 1000);
            notify(`Downloaded ${exported.fileName} locally.`, 'success');
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Failed to generate export file.';
            notify(msg, 'error');
        } finally {
            if (preset === 'xlsx_enterprise') {
                setIsExportingXlsx(false);
            }
        }
    };

    const handleCopyCsv = useCallback(async () => {
        const current = resultRef.current;
        if (!current) return;
        const exported = exportBankStatement(current, {
            preset: 'csv_standard',
            maskPii,
            sanitizeFormulas,
            dateFormatOutput,
        });
        if (exported.textContent) {
            const ok = await copyTextWithFallback(
                exported.textContent.replace(/^\uFEFF/, '')
            );
            if (ok) {
                setCopiedCsv(true);
                notify('Copied clean CSV to clipboard.', 'success');
                scheduleTimer(() => setCopiedCsv(false), 2000);
            } else {
                notify(
                    'Clipboard access blocked by browser. Use Clean Standard CSV download instead.',
                    'warning'
                );
            }
        }
    }, [dateFormatOutput, maskPii, notify, sanitizeFormulas, scheduleTimer]);

    // Global keyboard shortcuts (Ctrl/Cmd+Z Undo, Ctrl/Cmd+Alt+C Copy CSV, Esc dismiss)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (toast) setToast(null);
                if (passwordPromptFile) setPasswordPromptFile(null);
                return;
            }
            const target = e.target as HTMLElement | null;
            const isEditable =
                !!target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.isContentEditable);

            if (
                (e.ctrlKey || e.metaKey) &&
                !e.shiftKey &&
                !e.altKey &&
                e.key.toLowerCase() === 'z' &&
                !isEditable
            ) {
                if (undoStackRef.current.length > 0) {
                    e.preventDefault();
                    handleUndo();
                }
                return;
            }

            if (
                (e.ctrlKey || e.metaKey) &&
                e.altKey &&
                e.key.toLowerCase() === 'c' &&
                resultRef.current
            ) {
                e.preventDefault();
                void handleCopyCsv();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [handleCopyCsv, handleUndo, passwordPromptFile, toast]);

    const filteredTransactions = useMemo(() => {
        if (!result) return [];
        const q = searchQuery.trim().toLowerCase();
        return result.transactions.filter((tx) => {
            if (filterMode === 'mismatches' && tx.reconciliationStatus !== 'mismatch')
                return false;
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

    const excludedCount = useMemo(
        () => (result ? result.transactions.filter((t) => t.excluded).length : 0),
        [result]
    );

    const unexcludedDuplicateCount = useMemo(
        () => (result ? result.transactions.filter((t) => t.isDuplicate && !t.excluded).length : 0),
        [result]
    );

    const handleBulkApplyCategory = () => {
        if (!result || filteredTransactions.length === 0) return;
        pushUndoSnapshot(result);
        const visibleIds = new Set(filteredTransactions.map((t) => t.id));
        const updated = result.transactions.map((tx) =>
            visibleIds.has(tx.id) ? { ...tx, category: bulkCategory } : tx
        );
        setResult(recalculateResult(result, updated));
        notify(
            `Applied category "${bulkCategory}" to ${visibleIds.size} visible transaction(s).`,
            'success'
        );
    };

    const handleBulkExcludeDuplicates = () => {
        if (!result || unexcludedDuplicateCount === 0) return;
        pushUndoSnapshot(result);
        const updated = result.transactions.map((tx) =>
            tx.isDuplicate ? { ...tx, excluded: true } : tx
        );
        setResult(recalculateResult(result, updated));
        notify(`Excluded ${unexcludedDuplicateCount} duplicate row(s).`, 'info');
    };

    const handleBulkRestoreExcluded = () => {
        if (!result || excludedCount === 0) return;
        pushUndoSnapshot(result);
        const updated = result.transactions.map((tx) =>
            tx.excluded ? { ...tx, excluded: false } : tx
        );
        setResult(recalculateResult(result, updated));
        notify(`Restored ${excludedCount} excluded row(s).`, 'success');
    };

    const handleKpiFilterToggle = (targetMode: 'credits' | 'debits' | 'mismatches') => {
        setActiveTab('ledger');
        setPageIndex(0);
        setFilterMode((cur) => (cur === targetMode ? 'all' : targetMode));
    };

    const handleTabKeyDown = (
        e: React.KeyboardEvent<HTMLButtonElement>,
        currentTab: 'ledger' | 'analytics' | 'rules'
    ) => {
        const idx = WORKBENCH_TABS.indexOf(currentTab);
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % WORKBENCH_TABS.length;
        else if (e.key === 'ArrowLeft')
            nextIdx = (idx - 1 + WORKBENCH_TABS.length) % WORKBENCH_TABS.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = WORKBENCH_TABS.length - 1;
        else return;

        e.preventDefault();
        const nextTab = WORKBENCH_TABS[nextIdx];
        setActiveTab(nextTab);
        tabButtonRefs.current[nextTab]?.focus();
    };

    const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
    const safePageIndex = Math.min(pageIndex, totalPages - 1);
    const pagedTransactions = filteredTransactions.slice(
        safePageIndex * PAGE_SIZE,
        (safePageIndex + 1) * PAGE_SIZE
    );

    const activeParsingBadge =
        dateFormat !== 'auto' || numberLocale !== 'auto' || !enableOcrFallback;

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            {/* Single screen-reader live region */}
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Visible Toast Notification Bar */}
            {toast && (
                <div
                    role={toast.kind === 'error' ? 'alert' : undefined}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-sm ${toast.kind === 'error'
                            ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
                            : toast.kind === 'warning'
                                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                                : toast.kind === 'success'
                                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                    : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                        }`}
                >
                    <div className="flex items-center gap-2 min-w-0">
                        {toast.kind === 'error' ? (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                        ) : toast.kind === 'warning' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span className="break-words">{toast.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setToast(null)}
                        aria-label="Dismiss notification"
                        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Privacy & Architecture Trust Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local Execution:</strong> Your bank statements never
                        leave your device. Zero server uploads, unlimited pages, instant math
                        reconciliation.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        ref={jsonImportInputRef}
                        id={`${formId}-json-import`}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleImportJsonFile(file);
                            e.target.value = '';
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => jsonImportInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                        <FileUp className="w-3.5 h-3.5" />
                        Import JSON
                    </button>
                    {result && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
                        if (dragDepthRef.current === 0) {
                            setIsDragging(false);
                        }
                    }}
                    onDrop={(e) => {
                        e.preventDefault();
                        dragDepthRef.current = 0;
                        setIsDragging(false);
                        if (e.dataTransfer.files?.length) {
                            handleFileDropOrSelect(e.dataTransfer.files);
                        }
                    }}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 sm:px-6 py-8 text-center transition motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${isDragging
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
                            <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none" />
                        ) : (
                            <UploadCloud className="w-6 h-6" />
                        )}
                    </div>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                        Drop up to {MAX_BATCH_FILES} Bank Statement PDFs here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                        Supports digital statements from any bank worldwide (Chase, HSBC, Barclays,
                        Wise, HBL, Meezan, HDFC, Emirates NBD, FNB). Multi-month PDFs are
                        automatically merged &amp; deduplicated.
                    </p>
                    {files.length > 0 && (
                        <div className="mt-3 flex flex-wrap justify-center gap-2">
                            {files.map((f) => (
                                <span
                                    key={`${f.name}-${f.size}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300"
                                >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    {f.name} ({(f.size / 1024).toFixed(0)} KB)
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Instant 1-Click Global Samples & Collapsible Parsing Options */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            Try Instant Sample:
                        </span>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('us_chase_business')}
                            className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            US Chase Business (USD)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('uk_hsbc_business')}
                            className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            UK HSBC Commercial (GBP)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleLoadSample('pk_meezan_commercial')}
                            className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            Pakistan Meezan Bank (PKR)
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowParsingOptions((v) => !v)}
                        aria-expanded={showParsingOptions}
                        aria-controls={`${formId}-parsing-options`}
                        className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${activeParsingBadge
                                ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                            }`}
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Parsing Options
                        {activeParsingBadge && (
                            <span className="rounded-full bg-blue-600 text-white px-1.5 py-0.5 text-[10px]">
                                Custom
                            </span>
                        )}
                        {showParsingOptions ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
                    </button>
                </div>

                {/* Collapsible Advanced Parsing Options */}
                {showParsingOptions && (
                    <div
                        id={`${formId}-parsing-options`}
                        className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5"
                    >
                        <select
                            aria-label="Date format parsing"
                            value={dateFormat}
                            onChange={(e) => {
                                const v = e.target.value as DateFormatPreference;
                                setDateFormat(v);
                                if (files.length > 0) {
                                    void processFiles(files, { dateFormat: v });
                                } else if (activeSampleId) {
                                    loadSampleWithOptions(activeSampleId, { dateFormat: v });
                                }
                            }}
                            className="min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-base sm:text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            <option value="auto">Date: Auto-Detect</option>
                            <option value="DMY">Date: DD/MM/YYYY</option>
                            <option value="MDY">Date: MM/DD/YYYY</option>
                            <option value="ISO">Date: YYYY-MM-DD</option>
                        </select>
                        <label className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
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
                                if (files.length > 0) {
                                    void processFiles(files, { numberLocale: v });
                                } else if (activeSampleId) {
                                    loadSampleWithOptions(activeSampleId, { numberLocale: v });
                                }
                            }}
                            className="min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-base sm:text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            <option value="auto">Numbers: Auto</option>
                            <option value="US_UK">1,234.56 (US/UK/PK/IN)</option>
                            <option value="EU_DOT_THOUSANDS">1.234,56 (Europe)</option>
                        </select>
                    </div>
                )}

                {/* Live Local Processing / WebAssembly OCR Progress Banner with Cancel */}
                {(isProcessing || ocrProgress) && (
                    <div className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-blue-900 dark:text-blue-200">
                            <span className="flex items-center gap-2 min-w-0">
                                <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none text-blue-600 shrink-0" />
                                <span className="truncate">
                                    {ocrProgress
                                        ? `Running 100% Local WebAssembly OCR — Scanned Page ${ocrProgress.page} of ${ocrProgress.totalPages} (${ocrProgress.status})`
                                        : processingLabel || 'Processing PDF bank statement locally...'}
                                </span>
                            </span>
                            <div className="flex items-center gap-3 shrink-0">
                                {ocrProgress && (
                                    <span className="font-mono">{ocrProgress.progress}%</span>
                                )}
                                <button
                                    type="button"
                                    onClick={handleCancelProcessing}
                                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] rounded-xl border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    Cancel
                                </button>
                            </div>
                        </div>
                        {ocrProgress && (
                            <div className="h-2 w-full rounded-full bg-blue-200/70 dark:bg-blue-900/60 overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-blue-600 transition-all duration-200 motion-reduce:transition-none"
                                    style={{
                                        width: `${Math.min(100, Math.max(4, ocrProgress.progress))}%`,
                                    }}
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* Password-Protected PDF Unlock Bar */}
                {passwordPromptFile && (
                    <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <div className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200 flex-1">
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>
                                <strong>{passwordPromptFile.name}</strong> is encrypted.{' '}
                                {passwordError}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <input
                                type="password"
                                value={pdfPassword}
                                onChange={(e) => setPdfPassword(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void processFiles(files, { password: pdfPassword });
                                    }
                                }}
                                aria-label="PDF password"
                                placeholder="Enter PDF password"
                                className="flex-1 sm:w-48 min-h-[44px] sm:min-h-[36px] rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-base sm:text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            />
                            <button
                                type="button"
                                onClick={() => void processFiles(files, { password: pdfPassword })}
                                className="min-h-[44px] sm:min-h-[36px] rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-1.5 text-sm font-semibold text-white transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            >
                                Unlock Locally
                            </button>
                        </div>
                    </div>
                )}

                {/* Error Alert */}
                {error && (
                    <div
                        role="alert"
                        className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 flex items-start justify-between gap-2.5 text-sm text-red-800 dark:text-red-200"
                    >
                        <div className="flex items-start gap-2.5">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setError(null)}
                            aria-label="Dismiss error"
                            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] rounded-xl hover:bg-red-200/50 dark:hover:bg-red-900/50 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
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
                                <div
                                    key={idx}
                                    className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200"
                                >
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{w}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Mathematical Reconciliation & Interactive KPI Dashboard */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Opening Balance
                            </div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatMoney(
                                    result.reconciliation.openingBalance,
                                    result.metadata.currencySymbol
                                )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {result.metadata.bankNameGuess}
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-pressed={filterMode === 'credits'}
                            onClick={() => handleKpiFilterToggle('credits')}
                            className={`text-left min-h-[44px] rounded-2xl border p-4 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filterMode === 'credits'
                                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/30'
                                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-emerald-400'
                                }`}
                        >
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Total Credits (+)
                            </div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatMoney(
                                    result.reconciliation.totalCredits,
                                    result.metadata.currencySymbol
                                )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {
                                    result.transactions.filter(
                                        (t) => !t.excluded && !t.isDuplicate && (t.credit ?? 0) > 0
                                    ).length
                                }{' '}
                                deposits · {filterMode === 'credits' ? 'Filtered' : 'Click to filter'}
                            </div>
                        </button>

                        <button
                            type="button"
                            aria-pressed={filterMode === 'debits'}
                            onClick={() => handleKpiFilterToggle('debits')}
                            className={`text-left min-h-[44px] rounded-2xl border p-4 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filterMode === 'debits'
                                    ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/50 dark:bg-rose-950/30'
                                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-rose-400'
                                }`}
                        >
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Total Debits (−)
                            </div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                                {formatMoney(
                                    result.reconciliation.totalDebits,
                                    result.metadata.currencySymbol
                                )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {
                                    result.transactions.filter(
                                        (t) => !t.excluded && !t.isDuplicate && (t.debit ?? 0) > 0
                                    ).length
                                }{' '}
                                withdrawals · {filterMode === 'debits' ? 'Filtered' : 'Click to filter'}
                            </div>
                        </button>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Closing Balance
                            </div>
                            <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatMoney(
                                    result.reconciliation.closingBalance,
                                    result.metadata.currencySymbol
                                )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                Net:{' '}
                                {formatMoney(
                                    result.reconciliation.netCashFlow,
                                    result.metadata.currencySymbol
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-pressed={filterMode === 'mismatches'}
                            onClick={() => {
                                if (result.reconciliation.mismatchRowCount > 0) {
                                    handleKpiFilterToggle('mismatches');
                                } else {
                                    setActiveTab('ledger');
                                    setFilterMode('all');
                                    setPageIndex(0);
                                }
                            }}
                            className={`col-span-2 lg:col-span-1 text-left min-h-[44px] rounded-2xl border p-4 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${result.reconciliation.isFullyReconciled
                                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40'
                                    : filterMode === 'mismatches'
                                        ? 'border-amber-500 ring-2 ring-amber-500/25 bg-amber-50 dark:bg-amber-950/50'
                                        : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 hover:border-amber-500'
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
                                Confidence: {result.reconciliation.overallConfidence}% ·{' '}
                                {result.strippedNoiseLineCount} noise lines stripped
                            </div>
                        </button>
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
                                    All exports run locally in RAM with CWE-1236 formula-injection
                                    protection.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <label className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={maskPii}
                                        onChange={(e) => setMaskPii(e.target.checked)}
                                        className="rounded text-blue-600"
                                    />
                                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-slate-700 dark:text-slate-200">
                                        Mask IBAN/Card PII
                                    </span>
                                </label>
                                <label className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={sanitizeFormulas}
                                        onChange={(e) => setSanitizeFormulas(e.target.checked)}
                                        className="rounded text-blue-600"
                                    />
                                    <span className="font-medium text-slate-700 dark:text-slate-200">
                                        CWE-1236 Safe
                                    </span>
                                </label>
                                <select
                                    aria-label="Export date format"
                                    value={dateFormatOutput}
                                    onChange={(e) =>
                                        setDateFormatOutput(
                                            e.target.value as
                                            | 'YYYY-MM-DD'
                                            | 'MM/DD/YYYY'
                                            | 'DD/MM/YYYY'
                                        )
                                    }
                                    className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    <option value="YYYY-MM-DD">Export Date: YYYY-MM-DD</option>
                                    <option value="MM/DD/YYYY">Export Date: MM/DD/YYYY</option>
                                    <option value="DD/MM/YYYY">Export Date: DD/MM/YYYY</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={() => void handleCopyCsv()}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    {copiedCsv ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                    )}
                                    {copiedCsv ? 'Copied CSV' : 'Copy CSV'}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {EXPORT_PRESETS.map((p) => {
                                const isBusy = p.id === 'xlsx_enterprise' && isExportingXlsx;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleDownloadPreset(p.id)}
                                        className="group text-left min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0a0f1a]/60 p-3.5 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 disabled:opacity-60 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 flex items-center gap-1.5">
                                                {isBusy && (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                                                )}
                                                {isBusy ? 'Building Excel...' : p.label}
                                            </span>
                                            <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
                                                {p.badge}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                            {p.desc}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Interactive Ledger / Analytics / Rules Tabs */}
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                            <div
                                role="tablist"
                                aria-label="Bank statement workbench views"
                                className="flex flex-wrap items-center gap-2"
                            >
                                <button
                                    ref={(el) => {
                                        tabButtonRefs.current.ledger = el;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`${formId}-tab-ledger`}
                                    aria-selected={activeTab === 'ledger'}
                                    aria-controls={`${formId}-panel-ledger`}
                                    tabIndex={activeTab === 'ledger' ? 0 : -1}
                                    onClick={() => setActiveTab('ledger')}
                                    onKeyDown={(e) => handleTabKeyDown(e, 'ledger')}
                                    className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl px-3.5 py-2 text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${activeTab === 'ledger'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <Table2 className="w-3.5 h-3.5" />
                                    Editable Ledger ({result.transactions.length})
                                </button>
                                <button
                                    ref={(el) => {
                                        tabButtonRefs.current.analytics = el;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`${formId}-tab-analytics`}
                                    aria-selected={activeTab === 'analytics'}
                                    aria-controls={`${formId}-panel-analytics`}
                                    tabIndex={activeTab === 'analytics' ? 0 : -1}
                                    onClick={() => setActiveTab('analytics')}
                                    onKeyDown={(e) => handleTabKeyDown(e, 'analytics')}
                                    className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl px-3.5 py-2 text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${activeTab === 'analytics'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <BarChart3 className="w-3.5 h-3.5" />
                                    Cash-Flow Analytics
                                </button>
                                <button
                                    ref={(el) => {
                                        tabButtonRefs.current.rules = el;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`${formId}-tab-rules`}
                                    aria-selected={activeTab === 'rules'}
                                    aria-controls={`${formId}-panel-rules`}
                                    tabIndex={activeTab === 'rules' ? 0 : -1}
                                    onClick={() => setActiveTab('rules')}
                                    onKeyDown={(e) => handleTabKeyDown(e, 'rules')}
                                    className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl px-3.5 py-2 text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${activeTab === 'rules'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <Layers className="w-3.5 h-3.5" />
                                    Auto-Category Rules ({customRules.length})
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    disabled={undoCount === 0}
                                    onClick={handleUndo}
                                    title="Undo last ledger change (Ctrl/Cmd+Z)"
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    <Undo2 className="w-3.5 h-3.5" />
                                    Undo{undoCount > 0 ? ` (${undoCount})` : ''}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleAddManualRow}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                                    Add Row
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFlipSignsLive}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                    title="Flip Debit and Credit columns (useful for Credit Card statements)"
                                >
                                    <ArrowUpDown className="w-3.5 h-3.5 text-blue-600" />
                                    Flip Debit / Credit Signs
                                </button>
                            </div>
                        </div>

                        {activeTab === 'ledger' && (
                            <div
                                role="tabpanel"
                                id={`${formId}-panel-ledger`}
                                aria-labelledby={`${formId}-tab-ledger`}
                                className="p-4 sm:p-5 space-y-4"
                            >
                                {/* Search & Filter Toolbar */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[220px] max-w-md">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setPageIndex(0);
                                            }}
                                            aria-label="Search transactions"
                                            placeholder="Search description, payee, reference, or category..."
                                            className="w-full min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                        {(
                                            [
                                                ['all', `All (${result.transactions.length})`],
                                                [
                                                    'mismatches',
                                                    `Mismatches (${result.reconciliation.mismatchRowCount})`,
                                                ],
                                                [
                                                    'duplicates',
                                                    `Duplicates (${result.reconciliation.duplicateRowCount})`,
                                                ],
                                                ['debits', 'Debits'],
                                                ['credits', 'Credits'],
                                            ] as const
                                        ).map(([key, label]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                aria-pressed={filterMode === key}
                                                onClick={() => {
                                                    setFilterMode(key);
                                                    setPageIndex(0);
                                                }}
                                                className={`min-h-[44px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 font-semibold transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filterMode === key
                                                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                    }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Bulk Ledger Actions Strip */}
                                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                            Bulk Action:
                                        </span>
                                        <select
                                            aria-label="Bulk category selection"
                                            value={bulkCategory}
                                            onChange={(e) =>
                                                setBulkCategory(
                                                    e.target.value as TransactionCategory
                                                )
                                            }
                                            className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-base sm:text-xs font-medium text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                        >
                                            {ALL_CATEGORIES.map((c) => (
                                                <option key={c} value={c}>
                                                    {c}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={filteredTransactions.length === 0}
                                            onClick={handleBulkApplyCategory}
                                            className="min-h-[44px] sm:min-h-[34px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                        >
                                            Apply to Visible ({filteredTransactions.length})
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {unexcludedDuplicateCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleBulkExcludeDuplicates}
                                                className="min-h-[44px] sm:min-h-[34px] rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                            >
                                                Exclude All Duplicates ({unexcludedDuplicateCount})
                                            </button>
                                        )}
                                        {excludedCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleBulkRestoreExcluded}
                                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                                Restore All Excluded ({excludedCount})
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Responsive Ledger Table */}
                                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                                                <th scope="col" className="py-2.5 px-3 font-semibold">
                                                    Date
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold min-w-[240px]"
                                                >
                                                    Description (Editable)
                                                </th>
                                                <th scope="col" className="py-2.5 px-3 font-semibold">
                                                    Category
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold text-right"
                                                >
                                                    Debit (−)
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold text-right"
                                                >
                                                    Credit (+)
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold text-right"
                                                >
                                                    Balance
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold text-center"
                                                >
                                                    Audit
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="py-2.5 px-3 font-semibold text-center"
                                                >
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                            {pagedTransactions.map((tx) => {
                                                const signFixable = canFixRowBySignFlip(tx);
                                                return (
                                                    <tr
                                                        key={tx.id}
                                                        className={`${tx.excluded || tx.isDuplicate
                                                                ? 'opacity-45 bg-slate-50/70 dark:bg-slate-900/40'
                                                                : tx.reconciliationStatus ===
                                                                    'mismatch'
                                                                    ? 'bg-rose-50/60 dark:bg-rose-950/30'
                                                                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                                                            }`}
                                                    >
                                                        <td className="py-2 px-2 font-mono whitespace-nowrap">
                                                            <SmoothTextInput
                                                                value={tx.date}
                                                                ariaLabel={`Edit date for ${tx.description.slice(0, 30)}`}
                                                                onBeforeFirstChange={() =>
                                                                    pushUndoSnapshot(result)
                                                                }
                                                                onCommit={(val) =>
                                                                    handleUpdateTransaction(
                                                                        tx.id,
                                                                        { date: val },
                                                                        false
                                                                    )
                                                                }
                                                                className="w-28 min-h-[44px] sm:min-h-0 bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-1 text-base sm:text-xs font-mono text-slate-700 dark:text-slate-300"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-3">
                                                            <SmoothTextInput
                                                                value={tx.description}
                                                                ariaLabel={`Edit description for ${tx.date}`}
                                                                onBeforeFirstChange={() =>
                                                                    pushUndoSnapshot(result)
                                                                }
                                                                onCommit={(val) =>
                                                                    handleUpdateTransaction(
                                                                        tx.id,
                                                                        { description: val },
                                                                        false
                                                                    )
                                                                }
                                                                className="w-full min-h-[44px] sm:min-h-0 bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-1 text-base sm:text-xs text-slate-900 dark:text-slate-100"
                                                            />
                                                            <div className="flex items-center gap-2 mt-0.5 px-1.5 text-[10px] text-slate-600 dark:text-slate-400">
                                                                <span>P.{tx.pageNumber}</span>
                                                                {tx.wrappedLineCount > 0 && (
                                                                    <span className="text-blue-600 dark:text-blue-400">
                                                                        +{tx.wrappedLineCount}{' '}
                                                                        stitched line(s)
                                                                    </span>
                                                                )}
                                                                {tx.isDuplicate && (
                                                                    <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                                                        DUPLICATE
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="py-2 px-3">
                                                            <select
                                                                value={tx.category}
                                                                onChange={(e) =>
                                                                    handleUpdateTransaction(tx.id, {
                                                                        category: e.target
                                                                            .value as TransactionCategory,
                                                                    })
                                                                }
                                                                aria-label={`Category for ${tx.date}`}
                                                                className="min-h-[44px] sm:min-h-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-base sm:text-[11px] text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                                            >
                                                                {ALL_CATEGORIES.map((c) => (
                                                                    <option key={c} value={c}>
                                                                        {c}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                        <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                                                            <SmoothNumberInput
                                                                value={tx.debit}
                                                                ariaLabel={`Debit amount for ${tx.date}`}
                                                                onBeforeFirstChange={() =>
                                                                    pushUndoSnapshot(result)
                                                                }
                                                                onCommit={(num) =>
                                                                    handleUpdateTransaction(
                                                                        tx.id,
                                                                        { debit: num },
                                                                        false
                                                                    )
                                                                }
                                                                className="w-24 min-h-[44px] sm:min-h-0 text-right bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-1 text-base sm:text-xs text-rose-600 dark:text-rose-400"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                                                            <SmoothNumberInput
                                                                value={tx.credit}
                                                                ariaLabel={`Credit amount for ${tx.date}`}
                                                                onBeforeFirstChange={() =>
                                                                    pushUndoSnapshot(result)
                                                                }
                                                                onCommit={(num) =>
                                                                    handleUpdateTransaction(
                                                                        tx.id,
                                                                        { credit: num },
                                                                        false
                                                                    )
                                                                }
                                                                className="w-24 min-h-[44px] sm:min-h-0 text-right bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-1 text-base sm:text-xs text-emerald-600 dark:text-emerald-400"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                                            <SmoothNumberInput
                                                                value={tx.balance}
                                                                allowNegative
                                                                ariaLabel={`Running balance for ${tx.date}`}
                                                                onBeforeFirstChange={() =>
                                                                    pushUndoSnapshot(result)
                                                                }
                                                                onCommit={(num) =>
                                                                    handleUpdateTransaction(
                                                                        tx.id,
                                                                        { balance: num },
                                                                        false
                                                                    )
                                                                }
                                                                className="w-28 min-h-[44px] sm:min-h-0 text-right bg-transparent border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded px-1.5 py-1 text-base sm:text-xs font-semibold text-slate-900 dark:text-white"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-3 text-center whitespace-nowrap">
                                                            {tx.reconciliationStatus ===
                                                                'verified' ? (
                                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                                                    <CheckCircle2 className="w-3 h-3" />{' '}
                                                                    OK
                                                                </span>
                                                            ) : tx.reconciliationStatus ===
                                                                'mismatch' ? (
                                                                <div className="inline-flex flex-col items-center gap-1">
                                                                    <span
                                                                        title={`Expected ${formatMoney(
                                                                            tx.expectedBalance,
                                                                            result.metadata
                                                                                .currencySymbol
                                                                        )} (Δ ${formatMoney(
                                                                            tx.balanceDelta,
                                                                            result.metadata
                                                                                .currencySymbol
                                                                        )})`}
                                                                        className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950/70 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 cursor-help"
                                                                    >
                                                                        <AlertTriangle className="w-3 h-3" />{' '}
                                                                        Δ{' '}
                                                                        {tx.balanceDelta?.toFixed(
                                                                            2
                                                                        )}
                                                                    </span>
                                                                    {(signFixable ||
                                                                        tx.expectedBalance !==
                                                                        null) && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    handleQuickFixMismatch(
                                                                                        tx
                                                                                    )
                                                                                }
                                                                                title={
                                                                                    signFixable
                                                                                        ? 'Flip Debit and Credit on this row to match balance'
                                                                                        : `Set balance to expected ${formatMoney(
                                                                                            tx.expectedBalance,
                                                                                            result
                                                                                                .metadata
                                                                                                .currencySymbol
                                                                                        )}`
                                                                                }
                                                                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[26px] rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                                                            >
                                                                                <Wand2 className="w-3 h-3" />
                                                                                {signFixable
                                                                                    ? 'Fix Sign'
                                                                                    : 'Match Bal'}
                                                                            </button>
                                                                        )}
                                                                </div>
                                                            ) : (
                                                                <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                                                    N/A
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-2 px-3 text-center whitespace-nowrap">
                                                            <div className="inline-flex items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleMergeWithPrevious(
                                                                            tx.id
                                                                        )
                                                                    }
                                                                    title="Merge this row into previous transaction"
                                                                    className="min-h-[44px] sm:min-h-[28px] rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] sm:text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                                                >
                                                                    Merge ↑
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleUpdateTransaction(
                                                                            tx.id,
                                                                            {
                                                                                excluded:
                                                                                    !tx.excluded,
                                                                            }
                                                                        )
                                                                    }
                                                                    title={
                                                                        tx.excluded
                                                                            ? 'Include row in export'
                                                                            : 'Exclude row from export'
                                                                    }
                                                                    className="min-h-[44px] sm:min-h-[28px] rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] sm:text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-500 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                                                >
                                                                    {tx.excluded
                                                                        ? 'Restore'
                                                                        : 'Exclude'}
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            {pagedTransactions.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={8}
                                                        className="py-8 text-center text-slate-500 dark:text-slate-400"
                                                    >
                                                        No transactions match the current filter.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                        <span>
                                            Showing {safePageIndex * PAGE_SIZE + 1}–
                                            {Math.min(
                                                (safePageIndex + 1) * PAGE_SIZE,
                                                filteredTransactions.length
                                            )}{' '}
                                            of {filteredTransactions.length} rows
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={safePageIndex === 0}
                                                onClick={() =>
                                                    setPageIndex((p) => Math.max(0, p - 1))
                                                }
                                                className="min-h-[44px] sm:min-h-[32px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                            >
                                                Previous
                                            </button>
                                            <span>
                                                Page {safePageIndex + 1} / {totalPages}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={safePageIndex >= totalPages - 1}
                                                onClick={() =>
                                                    setPageIndex((p) =>
                                                        Math.min(totalPages - 1, p + 1)
                                                    )
                                                }
                                                className="min-h-[44px] sm:min-h-[32px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-semibold disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'analytics' && (
                            <div
                                role="tabpanel"
                                id={`${formId}-panel-analytics`}
                                aria-labelledby={`${formId}-tab-analytics`}
                                className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
                            >
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Monthly Inflow vs. Outflow ({result.metadata.currencyCode})
                                    </h3>
                                    <div className="h-64 w-full">
                                        <Suspense
                                            fallback={
                                                <div className="h-full w-full flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs text-slate-500 dark:text-slate-400 gap-2">
                                                    <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />
                                                    Loading cash-flow chart...
                                                </div>
                                            }
                                        >
                                            <LazyCashFlowChart data={result.monthlySummary} />
                                        </Suspense>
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
                                                        {formatMoney(
                                                            cat.totalOutflow,
                                                            result.metadata.currencySymbol
                                                        )}{' '}
                                                        ({cat.sharePercent}%)
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full bg-blue-600"
                                                        style={{
                                                            width: `${Math.min(100, cat.sharePercent)}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'rules' && (
                            <div
                                role="tabpanel"
                                id={`${formId}-panel-rules`}
                                aria-labelledby={`${formId}-tab-rules`}
                                className="p-5 sm:p-6 space-y-4"
                            >
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Add custom merchant keywords to automatically categorize
                                    recurring transactions before exporting to Excel, QuickBooks, or
                                    Xero.
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="text"
                                        value={newRuleKeyword}
                                        onChange={(e) => setNewRuleKeyword(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddCustomRule();
                                            }
                                        }}
                                        aria-label="Custom rule merchant keyword"
                                        placeholder="Keyword (e.g. CLOUDFLARE, MEPCO, ACME)"
                                        className="flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px] min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                    />
                                    <select
                                        aria-label="Custom rule target category"
                                        value={newRuleCategory}
                                        onChange={(e) =>
                                            setNewRuleCategory(
                                                e.target.value as TransactionCategory
                                            )
                                        }
                                        className="min-h-[44px] sm:min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-base sm:text-xs text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
                                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
                                                className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 pl-3 pr-1.5 py-1 text-xs font-medium text-blue-800 dark:text-blue-200"
                                            >
                                                <span>
                                                    &ldquo;{rule.keyword}&rdquo; →{' '}
                                                    <strong>{rule.category}</strong>
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveCustomRule(rule.id)}
                                                    aria-label={`Remove rule ${rule.keyword}`}
                                                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[24px] sm:min-w-[24px] rounded-full hover:text-rose-600 transition motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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

                    {/* Audit Fingerprint & Keyboard Shortcuts Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-4 py-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                            <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                                Detected: <strong>{result.metadata.detectedDateOrder}</strong> dates
                                ·{' '}
                                <strong>
                                    {result.metadata.detectedNumberLocale === 'EU_DOT_THOUSANDS'
                                        ? 'European (1.234,56)'
                                        : 'Standard (1,234.56)'}
                                </strong>{' '}
                                · <strong>{result.metadata.statementOrder}</strong> order · Account{' '}
                                <strong>{result.metadata.accountNumberMasked}</strong>
                                {result.metadata.ocrUsed
                                    ? ` · Local WASM OCR (${result.metadata.ocrPageCount}p)`
                                    : ''}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="hidden sm:inline text-slate-600 dark:text-slate-400">
                                Shortcuts: Ctrl/⌘+Z Undo · Ctrl/⌘+Alt+C Copy CSV · Esc Dismiss
                            </span>
                            <div
                                className="font-mono truncate max-w-xs"
                                title={result.metadata.sha256Fingerprint}
                            >
                                SHA-256: {result.metadata.sha256Fingerprint.slice(0, 16)}…
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
// END OF FILE: BankStatementConverter.tsx