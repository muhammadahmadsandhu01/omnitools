"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
    FileSignature,
    Stamp,
    Layers,
    ShieldCheck,
    ShieldAlert,
    Sparkles,
    RotateCcw,
    Upload,
    Download,
    CheckCircle2,
    FileSpreadsheet,
    FileCode,
    FileText,
    Lock,
    Wrench,
    Info,
    PenTool,
    Eye,
    Trash2,
    Archive,
    AlertTriangle,
    ArrowUp,
    ArrowDown,
    Undo2,
    Redo2,
    Save,
    Database,
    ChevronLeft,
    ChevronRight,
    FileSearch,
    Copy,
    ChevronDown,
    ChevronUp,
    SlidersHorizontal,
    HelpCircle,
    X,
    Check,
} from 'lucide-react';

import {
    PDF_SIGNER_BATES_ENGINE_VERSION,
    PDF_LINT_RULE_COUNT,
    isWebCryptoSealAvailable,
    MAX_SINGLE_PDF_BYTES,
    MAX_PDF_PAGES_PER_FILE,
    parseSinglePdfBytesWithPdfLib,
    stampOriginalPdfPreservingLayout,
    validateConfigWinAnsi,
    computeSignatureBlockLayout,
    computeWatermarkPlacements,
    analyzeAndCompilePdfStudio,
    autoFixPdfSigningIssues,
    verifySignedPdfIntegrity,
    exportBatesProductionCsv,
    exportBatesProductionXlsx,
    exportBatesProductionConcordanceDat,
    exportBatchSignedZipArchive,
    removeWhiteBackgroundFromRgba,
    getDefaultPdfStudioConfig,
    getPresetPdfStudioScenario,
    type PdfPresetScenarioId,
    type BatesStampPosition,
    type WatermarkLayoutMode,
    type WatermarkLayerPosition,
    type SignatureVisualStyle,
    type SignaturePagePlacement,
    type StampColorPreset,
    type PdfInputFileItem,
    type StampedPdfOutputItem,
    type ComprehensivePdfStudioReport,
    type SignatureVerificationResult,
    type PdfStudioConfig,
} from '@/lib/pdfSignerBatesEngine';

type PdfStudioDeepTab =
    | 'signature_pad_seal'
    | 'bates_batch_index'
    | 'compliance_linter_12'
    | 'byterange_sha256_verifier'
    | 'ediscovery_audit_exports';

type PdfStudioUiMode = 'simple' | 'pro';
type PdfQuickGoalId = 'sign' | 'watermark' | 'bates' | 'exhibit_package';
type SignaturePadInputMode = 'draw' | 'type' | 'upload';

const UI_MODE_STORAGE_KEY = 'kivaro_pdf_signer_ui_mode_v1';
const FIRST_RUN_HINT_STORAGE_KEY = 'kivaro_pdf_signer_hint_dismissed_v1';

const QUICK_GOALS: {
    id: PdfQuickGoalId;
    title: string;
    subtitle: string;
    step2Label: string;
    downloadLabel: string;
}[] = [
    {
        id: 'sign',
        title: 'Sign a PDF',
        subtitle: 'Draw, type, or upload your signature',
        step2Label: 'Sign',
        downloadLabel: 'Download Signed PDF',
    },
    {
        id: 'watermark',
        title: 'Add Watermark',
        subtitle: 'Stamp confidential text behind or over pages',
        step2Label: 'Watermark',
        downloadLabel: 'Download Watermarked PDF',
    },
    {
        id: 'bates',
        title: 'Number Pages (Bates)',
        subtitle: 'Sequential legal page numbering with safe margins',
        step2Label: 'Number Pages',
        downloadLabel: 'Download Bates-Stamped PDF',
    },
    {
        id: 'exhibit_package',
        title: 'Legal Exhibit Package',
        subtitle: 'Sign + Watermark + Bates + Exhibit A + Audit Page',
        step2Label: 'Configure Package',
        downloadLabel: 'Download PDF Package',
    },
];

function InfoTooltip({
    label,
    term,
    description,
    align = 'center',
}: {
    label: string;
    term: string;
    description: string;
    align?: 'center' | 'right' | 'left';
}) {
    const [open, setOpen] = useState(false);
    const desktopPosClass =
        align === 'right'
            ? 'sm:right-0 sm:left-auto sm:translate-x-0'
            : align === 'left'
                ? 'sm:left-0 sm:right-auto sm:translate-x-0'
                : 'sm:left-1/2 sm:right-auto sm:-translate-x-1/2';
    return (
        <span className="relative inline-flex items-center">
            <button
                type="button"
                aria-label={`What is ${label}?`}
                aria-expanded={open}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen((prev) => !prev);
                }}
                onBlur={() => setOpen(false)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpen(false);
                }}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[24px] sm:min-w-[24px] ml-0.5 rounded-full text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            </button>
            {open && (
                <span
                    role="tooltip"
                    className={`fixed bottom-20 left-4 right-4 sm:absolute sm:bottom-full ${desktopPosClass} sm:w-60 sm:mb-1.5 z-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white p-2.5 text-[11px] font-normal leading-snug shadow-lg text-left pointer-events-none`}
                >
                    <span className="block font-bold text-indigo-300 mb-0.5">{term}</span>
                    <span>{description}</span>
                </span>
            )}
        </span>
    );
}

const QUICK_PDF_PRESETS: {
    id: PdfPresetScenarioId;
    shortLabel: string;
    title: string;
    plainTitle: string;
    subtitle: string;
    plainSubtitle: string;
    badge: string;
    plainBadge: string;
    pipelineTag: string;
}[] = [
        {
            id: 'all_in_one_board_resolution',
            shortLabel: 'Board Resolution',
            title: '1. All-in-One Board Resolution (Sign + Watermark + Bates + Exhibit A)',
            plainTitle: '1. Board Resolution (Full Legal Package)',
            subtitle: 'Applies 6-digit Bates (94% Shrink-to-Fit), Page 1 EXHIBIT A sticker, Tiled Watermark, Initials & Signature.',
            plainSubtitle: 'Adds sequential page numbers, a Page 1 Exhibit A sticker, a light background watermark, initials, and your signature.',
            badge: '100/100 Grade A+',
            plainBadge: 'All-in-One',
            pipelineTag: '3-in-1 Full Pipeline',
        },
        {
            id: 'compliance_defect_linter_demo',
            shortLabel: 'Auto-Fix Demo',
            title: '2. Compliance & eDiscovery Defect Demo (10 Alerts + 1-Click Auto-Fix)',
            plainTitle: '2. Auto-Fix Demo (Fix 10 Common PDF Mistakes)',
            subtitle: 'Triggers Bates footnote collision, 2-digit padding, 78% opaque overlay watermark, unflattened form & missing location.',
            plainSubtitle: 'Loads a sample with common formatting issues so you can test 1-Click Auto-Fix.',
            badge: 'Test 1-Click Auto-Fix',
            plainBadge: '1-Click Fix Demo',
            pipelineTag: `${PDF_LINT_RULE_COUNT}-Rule Audit`,
        },
        {
            id: 'executive_nda_signature_audit',
            shortLabel: 'Signed NDA',
            title: '3. Executive Mutual NDA (Digital Signature + Page Initials + Audit Page)',
            plainTitle: '3. Signed NDA with Page Initials & Verification Page',
            subtitle: 'Stamps initials ("EV") on pages 1–2, handwritten signature on page 3, /Sig /ByteRange & SHA-256 Certificate page.',
            plainSubtitle: 'Adds initials on pages 1–2, a signature on page 3, an edit-detection digest seal, and a verification summary page.',
            badge: '/ByteRange Sealed',
            plainBadge: 'Edit-Detection Seal',
            pipelineTag: 'Signer',
        },
        {
            id: 'ediscovery_bates_shrink_exhibit',
            shortLabel: 'Court Exhibit',
            title: '4. Litigation eDiscovery Bates Production (PLAINTIFF-2026-000001 + EXHIBIT A)',
            plainTitle: '4. Court Exhibit & Sequential Page Numbers',
            subtitle: 'Stamps 6-digit zero-padded Bates numbers with 94% Shrink-to-Fit margin protection & Page 1 Court Exhibit sticker.',
            plainSubtitle: 'Adds sequential page numbers that stay clear of text, plus an EXHIBIT A sticker on Page 1.',
            badge: '94% Shrink-to-Fit',
            plainBadge: 'Safe Margins',
            pipelineTag: 'Bates & Exhibit',
        },
        {
            id: 'dataroom_tiled_dynamic_watermark',
            shortLabel: 'Data-Room Watermark',
            title: '5. M&A Data-Room Tiled Watermark ({{RECIPIENT}} • {{BATES}} • {{SHA256_8}})',
            plainTitle: '5. Confidential Data-Room Watermark',
            subtitle: 'Renders a repeating diagonal tiled watermark behind text (Underlay 22%) with dynamic recipient, Bates & SHA-256 macros.',
            plainSubtitle: 'Repeats a light diagonal confidential watermark behind the text with the recipient name and date.',
            badge: 'Anti-Crop Underlay',
            plainBadge: 'Behind Text',
            pipelineTag: 'Dynamic Watermark',
        },
        {
            id: 'multi_pdf_continuous_bates_batch',
            shortLabel: '3-File Batch',
            title: '6. Multi-PDF Continuous Batch (3 Files • Bates 000101–000109)',
            plainTitle: '6. Multi-File Batch Numbering (3 PDFs)',
            subtitle: 'Numbers 3 separate discovery PDFs continuously (000101–000103 → 000104–000106 → 000107–000109) + .XLSX log.',
            plainSubtitle: 'Numbers 3 PDFs continuously from 000101 to 000109 without resetting between files.',
            badge: 'Cross-File Batch',
            plainBadge: '3-File Batch',
            pipelineTag: 'Batch Production',
        },
    ];

const BATES_POSITIONS: { id: BatesStampPosition; label: string }[] = [
    { id: 'BOTTOM_RIGHT', label: 'Bottom Right' },
    { id: 'BOTTOM_CENTER', label: 'Bottom Center' },
    { id: 'BOTTOM_LEFT', label: 'Bottom Left' },
    { id: 'TOP_RIGHT', label: 'Top Right' },
    { id: 'TOP_CENTER', label: 'Top Center' },
    { id: 'TOP_LEFT', label: 'Top Left' },
];

const STAMP_COLORS: { id: StampColorPreset; label: string }[] = [
    { id: 'NAVY_BLUE', label: 'Navy Blue' },
    { id: 'CRIMSON_RED', label: 'Crimson Red' },
    { id: 'SLATE_GRAY', label: 'Slate Gray' },
    { id: 'EMERALD_GREEN', label: 'Emerald' },
    { id: 'JET_BLACK', label: 'Jet Black' },
];

export default function PdfSignerBatesStudio() {
    // Clean 0 initial state on page load / refresh
    const [activePresetId, setActivePresetId] = useState<PdfPresetScenarioId | null>(null);
    const [files, setFiles] = useState<PdfInputFileItem[]>([]);
    const [config, setConfig] = useState<PdfStudioConfig>(() => getDefaultPdfStudioConfig());
    const [activeDeepTab, setActiveDeepTab] = useState<PdfStudioDeepTab>('signature_pad_seal');
    const [isDrawingPad, setIsDrawingPad] = useState<boolean>(false);
    const [wetInkRemovedPixels, setWetInkRemovedPixels] = useState<number>(0);
    const [simulateTamperTest, setSimulateTamperTest] = useState<boolean>(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [statusNotice, setStatusNotice] = useState<string | null>(null);
    const [errorNotice, setErrorNotice] = useState<string | null>(null);
    const [isDragActive, setIsDragActive] = useState<boolean>(false);
    const [isExporting, setIsExporting] = useState<boolean>(false);
    const [isParsingUpload, setIsParsingUpload] = useState<boolean>(false);
    const [exportProgressLabel, setExportProgressLabel] = useState<string | null>(null);
    const [realPreviewDataUri, setRealPreviewDataUri] = useState<string | null>(null);
    const [realPreviewMode, setRealPreviewMode] = useState<'idle' | 'rendering' | 'pdfjs' | 'schematic'>('idle');
    const [padInkColor, setPadInkColor] = useState<'#1e3a8a' | '#0f172a' | '#991b1b'>('#1e3a8a');
    const exportCacheRef = useRef<{
        cacheKey: string;
        syncedReport: ComprehensivePdfStudioReport;
        failedFiles: { fileName: string; errorMessage: string }[];
    } | null>(null);
    const [undoStack, setUndoStack] = useState<PdfStudioConfig[]>([]);
    const [redoStack, setRedoStack] = useState<PdfStudioConfig[]>([]);
    const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(false);
    const [externalVerifyFileName, setExternalVerifyFileName] = useState<string | null>(null);
    const [externalVerifySecret, setExternalVerifySecret] = useState<string>('');
    const [externalVerifyBytes, setExternalVerifyBytes] = useState<Uint8Array | null>(null);
    const [externalVerifyResult, setExternalVerifyResult] = useState<SignatureVerificationResult | null>(null);
    const [uiMode, setUiMode] = useState<PdfStudioUiMode>('simple');
    const [activeGoal, setActiveGoal] = useState<PdfQuickGoalId>('sign');
    const [templatesExpanded, setTemplatesExpanded] = useState<boolean>(false);
    const [sigInputMode, setSigInputMode] = useState<SignaturePadInputMode>('draw');
    const [firstRunHintDismissed, setFirstRunHintDismissed] = useState<boolean>(false);
    const [showNoticeTechDetails, setShowNoticeTechDetails] = useState<boolean>(false);

    const pdfInputRef = useRef<HTMLInputElement | null>(null);
    const verifyPdfInputRef = useRef<HTMLInputElement | null>(null);
    const sigImgInputRef = useRef<HTMLInputElement | null>(null);
    const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const inlineSigCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const activeStrokeRef = useRef<{ x: number; y: number }[]>([]);

    // Debounce config edits (220ms) so typing never blocks the main thread on large PDFs
    const [debouncedConfig, setDebouncedConfig] = useState<PdfStudioConfig>(config);
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedConfig(config), 220);
        return () => clearTimeout(timer);
    }, [config]);

    const SIGNER_PROFILE_STORAGE_KEY = 'kivaro_pdf_signer_profile_v1';
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(SIGNER_PROFILE_STORAGE_KEY);
            if (raw) setHasSavedProfile(true);
            const savedMode = window.localStorage.getItem(UI_MODE_STORAGE_KEY);
            if (savedMode === 'pro' || savedMode === 'simple') {
                setUiMode(savedMode);
            }
            const dismissed = window.localStorage.getItem(FIRST_RUN_HINT_STORAGE_KEY);
            if (dismissed === '1') setFirstRunHintDismissed(true);
        } catch {
            // Storage unavailable
        }
    }, []);

    const handleSetUiMode = (nextMode: PdfStudioUiMode) => {
        setUiMode(nextMode);
        try {
            window.localStorage.setItem(UI_MODE_STORAGE_KEY, nextMode);
        } catch {
            // Storage unavailable
        }
    };

    const handleDismissFirstRunHint = () => {
        setFirstRunHintDismissed(true);
        try {
            window.localStorage.setItem(FIRST_RUN_HINT_STORAGE_KEY, '1');
        } catch {
            // Storage unavailable
        }
    };

    const handleSelectGoal = (goalId: PdfQuickGoalId) => {
        setActiveGoal(goalId);
        setShowNoticeTechDetails(false);
        updateConfigWithHistory((prev) => {
            if (goalId === 'sign') {
                return {
                    ...prev,
                    enableDigitalSignature: true,
                    enableWatermark: false,
                    enableBatesStamping: false,
                    enableExhibitStickerPage1: false,
                    appendAuditCertificatePage: false,
                };
            }
            if (goalId === 'watermark') {
                return {
                    ...prev,
                    enableDigitalSignature: false,
                    enableWatermark: true,
                    enableBatesStamping: false,
                    enableExhibitStickerPage1: false,
                    appendAuditCertificatePage: false,
                };
            }
            if (goalId === 'bates') {
                return {
                    ...prev,
                    enableDigitalSignature: false,
                    enableWatermark: false,
                    enableBatesStamping: true,
                    shrinkPageToFitSafeMargins: true,
                    enableExhibitStickerPage1: false,
                    appendAuditCertificatePage: false,
                };
            }
            return {
                ...prev,
                enableDigitalSignature: true,
                enableWatermark: true,
                enableBatesStamping: true,
                enableExhibitStickerPage1: true,
                appendAuditCertificatePage: true,
                shrinkPageToFitSafeMargins: true,
            };
        });
    };

    const lastHistoryCommitRef = useRef<number>(0);
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, []);

    const configRef = useRef<PdfStudioConfig>(config);
    configRef.current = config;

    const updateConfigWithHistory = useCallback(
        (updater: (prev: PdfStudioConfig) => PdfStudioConfig, coalesceMs = 0) => {
            const prev = configRef.current;
            const next = updater(prev);
            if (next === prev) return;
            const now = Date.now();
            configRef.current = next;
            setConfig(next);
            if (coalesceMs === 0 || now - lastHistoryCommitRef.current > coalesceMs) {
                setUndoStack((hist) => [...hist.slice(-19), prev]);
                setRedoStack([]);
                lastHistoryCommitRef.current = now;
            }
        },
        []
    );

    const deriveGoalFromConfig = (cfg: PdfStudioConfig): PdfQuickGoalId => {
        const enabledCount =
            (cfg.enableDigitalSignature ? 1 : 0) +
            (cfg.enableWatermark ? 1 : 0) +
            (cfg.enableBatesStamping || cfg.enableExhibitStickerPage1 ? 1 : 0);
        if (enabledCount >= 2) return 'exhibit_package';
        if (cfg.enableBatesStamping || cfg.enableExhibitStickerPage1) return 'bates';
        if (cfg.enableWatermark) return 'watermark';
        return 'sign';
    };

    const handleUndoConfig = () => {
        if (undoStack.length === 0) return;
        const previous = undoStack[undoStack.length - 1];
        setUndoStack((hist) => hist.slice(0, -1));
        setRedoStack((hist) => [...hist.slice(-19), config]);
        configRef.current = previous;
        setConfig(previous);
        setActiveGoal(deriveGoalFromConfig(previous));
        setStatusNotice('Undid last configuration change.');
    };

    const handleRedoConfig = () => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setRedoStack((hist) => hist.slice(0, -1));
        setUndoStack((hist) => [...hist.slice(-19), config]);
        configRef.current = next;
        setConfig(next);
        setActiveGoal(deriveGoalFromConfig(next));
        setStatusNotice('Redid configuration change.');
    };

    const handleSaveSignerProfile = () => {
        try {
            const payload = {
                signerFullName: config.signerFullName,
                signerTitleRole: config.signerTitleRole,
                signerEmail: config.signerEmail,
                signerInitials: config.signerInitials,
                signingReason: config.signingReason,
                signingLocation: config.signingLocation,
                batesPrefix: config.batesPrefix,
            };
            window.localStorage.setItem(SIGNER_PROFILE_STORAGE_KEY, JSON.stringify(payload));
            setHasSavedProfile(true);
            setStatusNotice('Saved your signer identity & Bates prefix locally in this browser (no PDF data stored).');
        } catch {
            setErrorNotice('Could not save profile to localStorage in this browser context.');
        }
    };

    const handleLoadSignerProfile = () => {
        try {
            const raw = window.localStorage.getItem(SIGNER_PROFILE_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as Partial<PdfStudioConfig>;
            updateConfigWithHistory((prev) => ({
                ...prev,
                signerFullName: typeof parsed.signerFullName === 'string' ? parsed.signerFullName : prev.signerFullName,
                signerTitleRole: typeof parsed.signerTitleRole === 'string' ? parsed.signerTitleRole : prev.signerTitleRole,
                signerEmail: typeof parsed.signerEmail === 'string' ? parsed.signerEmail : prev.signerEmail,
                signerInitials: typeof parsed.signerInitials === 'string' ? parsed.signerInitials : prev.signerInitials,
                signingReason: typeof parsed.signingReason === 'string' ? parsed.signingReason : prev.signingReason,
                signingLocation: typeof parsed.signingLocation === 'string' ? parsed.signingLocation : prev.signingLocation,
                batesPrefix: typeof parsed.batesPrefix === 'string' ? parsed.batesPrefix : prev.batesPrefix,
            }));
            setStatusNotice('Loaded your saved local signer profile.');
        } catch {
            setErrorNotice('Could not read saved signer profile.');
        }
    };

    const handleClearSignerProfile = () => {
        try {
            window.localStorage.removeItem(SIGNER_PROFILE_STORAGE_KEY);
            setHasSavedProfile(false);
            setStatusNotice('Cleared saved signer profile from local browser storage.');
        } catch {
            // ignore
        }
    };

    const handleMoveFile = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= files.length) return;
        setFiles((prev) => {
            const next = [...prev];
            const [item] = next.splice(index, 1);
            next.splice(target, 0, item);
            return next;
        });
        setStatusNotice('Updated batch PDF order — continuous Bates numbering recalculated.');
    };

    const handleRemoveFile = (fileId: string) => {
        setFiles((prev) => prev.filter((f) => f.id !== fileId));
        setConfig((prev) => ({ ...prev, previewPageIndex: 0 }));
        setStatusNotice('Removed PDF from batch queue.');
    };

    const handleExternalPdfVerify = async (fileList: FileList | null) => {
        const f = fileList?.[0];
        if (!f) return;
        if (f.size > MAX_SINGLE_PDF_BYTES) {
            setErrorNotice(
                `File "${f.name}" is ${(f.size / (1024 * 1024)).toFixed(1)} MB, exceeding the 50 MB local verification limit.`
            );
            return;
        }
        try {
            const ab = await f.arrayBuffer();
            const pdfBytes = new Uint8Array(ab);
            const res = verifySignedPdfIntegrity(pdfBytes, externalVerifySecret);
            setExternalVerifyBytes(pdfBytes);
            setExternalVerifyFileName(f.name);
            setExternalVerifyResult(res);
            setStatusNotice(`Verified external PDF "${f.name}" locally in browser memory.`);
        } catch {
            setErrorNotice(`Could not inspect "${f.name}" for /Type /Sig integrity.`);
        }
    };

    const report = useMemo(() => analyzeAndCompilePdfStudio(files, debouncedConfig), [files, debouncedConfig]);
    const webCryptoSealAvailable = useMemo(() => isWebCryptoSealAvailable(), []);
    const totalExistingSignatures = useMemo(
        () => files.reduce((sum, f) => sum + (f.existingSignatureCount || 0), 0),
        [files]
    );
    const [lastExportedVerificationBytes, setLastExportedVerificationBytes] = useState<Uint8Array | null>(null);

    const activeVerification = useMemo(() => {
        const sealedSource =
            lastExportedVerificationBytes && lastExportedVerificationBytes.length > 0
                ? lastExportedVerificationBytes
                : report.stampedFiles[0]?.stampedPdfBytes && report.stampedFiles[0].stampedPdfBytes.length > 0
                    ? report.stampedFiles[0].stampedPdfBytes
                    : null;

        if (simulateTamperTest && sealedSource && sealedSource.length > 120) {
            const tampered = new Uint8Array(sealedSource);
            tampered[100] = (tampered[100] + 1) & 0xff;
            return verifySignedPdfIntegrity(tampered, debouncedConfig.signingSecretPassphrase);
        }
        if (sealedSource) {
            return verifySignedPdfIntegrity(sealedSource, debouncedConfig.signingSecretPassphrase);
        }
        return report.signatureVerification;
    }, [simulateTamperTest, report, lastExportedVerificationBytes, debouncedConfig.signingSecretPassphrase]);

    const copyText = (text: string, id: string) => {
        if (!text) return;
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(text).catch(() => {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            });
        } else if (typeof document !== 'undefined') {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        setCopiedId(id);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
            setCopiedId((prev) => (prev === id ? null : prev));
        }, 1800);
    };

    const handleSelectPreset = (presetId: PdfPresetScenarioId) => {
        const scenario = getPresetPdfStudioScenario(presetId);
        setActivePresetId(presetId);
        setErrorNotice(null);
        setShowNoticeTechDetails(false);
        setFiles(scenario.files);
        updateConfigWithHistory(() => scenario.config);
        if (presetId === 'executive_nda_signature_audit') {
            setActiveGoal('sign');
            setActiveDeepTab('byterange_sha256_verifier');
        } else if (presetId === 'dataroom_tiled_dynamic_watermark') {
            setActiveGoal('watermark');
        } else if (presetId === 'ediscovery_bates_shrink_exhibit') {
            setActiveGoal('bates');
        } else {
            setActiveGoal('exhibit_package');
            if (presetId === 'compliance_defect_linter_demo') {
                setActiveDeepTab('compliance_linter_12');
            } else if (presetId === 'multi_pdf_continuous_bates_batch') {
                setActiveDeepTab('bates_batch_index');
            }
        }
        setStatusNotice(scenario.description);
    };

    const handleResetToZero = () => {
        setActivePresetId(null);
        setActiveGoal('sign');
        setActivePlacementTool('none');
        setDragTransient(null);
        setErrorNotice(null);
        setShowNoticeTechDetails(false);
        setFiles([]);
        setConfig(getDefaultPdfStudioConfig());
        setWetInkRemovedPixels(0);
        setStatusNotice('Workspace reset. Drop a PDF or pick a sample template to start.');
    };

    const handlePdfFilesSelected = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        setIsParsingUpload(true);
        const loaded: PdfInputFileItem[] = [];
        const errors: string[] = [];
        const warnings: string[] = [];
        let runningPages = files.reduce((sum, item) => sum + item.pageCount, 0);
        try {
            for (let i = 0; i < fileList.length; i++) {
                const f = fileList[i];
                if (f.size > MAX_SINGLE_PDF_BYTES) {
                    errors.push(
                        `File "${f.name}" is ${(f.size / (1024 * 1024)).toFixed(1)} MB, which exceeds the 50 MB client-side browser memory limit.`
                    );
                    continue;
                }
                try {
                    const ab = await f.arrayBuffer();
                    const parsed = await parseSinglePdfBytesWithPdfLib(new Uint8Array(ab), f.name, `${Date.now()}_${i}`);
                    if (runningPages + parsed.pageCount > MAX_PDF_PAGES_PER_FILE) {
                        errors.push(
                            `Skipped "${f.name}" (${parsed.pageCount} pages): total batch would exceed the ${MAX_PDF_PAGES_PER_FILE}-page browser batch safety limit.`
                        );
                        continue;
                    }
                    if (parsed.parserWarning) {
                        warnings.push(parsed.parserWarning);
                    }
                    runningPages += parsed.pageCount;
                    loaded.push(parsed);
                } catch (err) {
                    errors.push(err instanceof Error ? err.message : `Could not parse "${f.name}" as a valid PDF.`);
                }
            }
        } finally {
            setIsParsingUpload(false);
        }
        const combinedErrors = [...errors, ...warnings];
        if (combinedErrors.length > 0) {
            setErrorNotice(combinedErrors.join(' • '));
        } else {
            setErrorNotice(null);
        }
        if (loaded.length > 0) {
            setActivePresetId(null);
            setFiles((prev) => [...prev, ...loaded]);
            setStatusNotice(
                `Loaded ${loaded.length} PDF file(s) (${loaded.reduce((s, x) => s + x.pageCount, 0)} pages) 100% locally in browser memory.`
            );
        }
    };

    const handleWetInkSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
            const bmp = await createImageBitmap(f);
            const scale = Math.min(360 / Math.max(1, bmp.width), 140 / Math.max(1, bmp.height), 1);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bmp.width * scale));
            canvas.height = Math.max(1, Math.round(bmp.height * scale));
            const ctx = canvas.getContext('2d');
            try {
                if (ctx) {
                    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
                    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const { cleanedRgba, transparentPixelsCount } = removeWhiteBackgroundFromRgba(
                        new Uint8Array(imgData.data.buffer),
                        228
                    );
                    const outData = new ImageData(new Uint8ClampedArray(cleanedRgba), canvas.width, canvas.height);
                    ctx.putImageData(outData, 0, 0);
                    const dataUri = canvas.toDataURL('image/png');
                    setWetInkRemovedPixels(transparentPixelsCount);
                    updateConfigWithHistory((prev) => ({
                        ...prev,
                        signatureStyle: 'UPLOADED_WET_INK_PNG',
                        uploadedSignatureDataUri: dataUri,
                    }));
                    setStatusNotice(
                        `Uploaded wet-ink signature "${f.name}" and automatically removed ${transparentPixelsCount.toLocaleString()} white paper background pixels.`
                    );
                }
            } finally {
                bmp.close();
            }
        } catch {
            setErrorNotice('Invalid signature image file — please upload a valid PNG, JPG, or WebP image.');
        }
        e.target.value = '';
    };

    const handleAutoFix = () => {
        setErrorNotice(null);
        const { nextConfig, fixSummary, missingSignerFields } = autoFixPdfSigningIssues(config);
        updateConfigWithHistory(() => nextConfig);
        if (missingSignerFields.length > 0) {
            setErrorNotice(`Please enter your real ${missingSignerFields.join(', ')} to complete signer attestation.`);
        }
        setStatusNotice(fixSummary);
    };

    const triggerBinaryDownload = (bytes: Uint8Array, fileName: string, mime: string) => {
        const ab = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(ab).set(bytes);
        const blob = new Blob([ab], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    // F3: Validate all active PDF text fields against WinAnsi (CP1252) without silent stripping
    const winAnsiIssues = useMemo(() => validateConfigWinAnsi(config), [config]);

    // Sync padInkColor whenever config.signatureColor changes (Undo/Redo/Preset/Pro dropdown)
    useEffect(() => {
        if (config.signatureColor === 'NAVY_BLUE') setPadInkColor('#1e3a8a');
        else if (config.signatureColor === 'JET_BLACK') setPadInkColor('#0f172a');
        else if (config.signatureColor === 'CRIMSON_RED') setPadInkColor('#991b1b');
    }, [config.signatureColor]);

    // V2: Deterministic batch export cache key covering files + config + padInkColor.
    // Any change to file order/content, config, or ink color invalidates the cache immediately.
    const exportCacheKey = useMemo(() => {
        const fileSig = files.map((f) => `${f.id}:${f.originalSha256Hex}:${f.pageCount}`).join('|');
        return `${fileSig}::${padInkColor}::${JSON.stringify(config)}`;
    }, [files, config, padInkColor]);

    // F5: Debounced real single-page preview via pdf-lib + lazy pdfjs-dist (local worker, zero CDN, fallback to schematic)
    useEffect(() => {
        if (files.length === 0 || winAnsiIssues.length > 0) {
            setRealPreviewDataUri(null);
            setRealPreviewMode('idle');
            return;
        }
        const reqIdx = Math.max(0, Math.min(report.pageBatesIndex.length - 1, debouncedConfig.previewPageIndex || 0));
        const pageRec = report.pageBatesIndex[reqIdx];
        const origFile = pageRec ? files.find((f) => f.id === pageRec.fileId) : files[0];
        const stampedMeta = pageRec ? report.stampedFiles.find((sf) => sf.id === pageRec.fileId) : report.stampedFiles[0];
        if (!origFile || !stampedMeta) {
            setRealPreviewDataUri(null);
            setRealPreviewMode('schematic');
            return;
        }

        let cancelled = false;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        let activeLoadingTask: { destroy: () => Promise<void> } | null = null;
        let activePageRenderTask: { cancel: () => void } | null = null;

        const cancelActivePdfjsWork = () => {
            try {
                activePageRenderTask?.cancel();
            } catch {
                // Render task may already be settled
            }
            activePageRenderTask = null;
            if (activeLoadingTask) {
                const taskToDestroy = activeLoadingTask;
                activeLoadingTask = null;
                void taskToDestroy.destroy().catch(() => {});
            }
        };

        // G2: 350ms debounce to avoid re-stamping on every keystroke/drag frame
        const timer = setTimeout(() => {
            setRealPreviewMode('rendering');
            void (async () => {
                try {
                    const targetPageZeroIdx = Math.max(0, (pageRec?.pageNumberInFile || 1) - 1);
                    const stampPromise = stampOriginalPdfPreservingLayout({
                        inputFile: origFile,
                        stampedMeta,
                        pageRecords: report.pageBatesIndex,
                        config: debouncedConfig,
                        padInkHex: padInkColor,
                        onlyPageIndex: targetPageZeroIdx,
                    });

                    const renderTask = async (): Promise<string | null> => {
                        const stampedRes = await stampPromise;
                        if (!stampedRes.ok || cancelled) return null;
                        const pdfjsLib = await import('pdfjs-dist');
                        if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
                            try {
                                pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
                                    'pdfjs-dist/build/pdf.worker.min.mjs',
                                    import.meta.url
                                ).toString();
                            } catch {
                                // Worker bundling unavailable; fall back below if getDocument fails
                            }
                        }
                        // G1: Disable font eval (CVE-2024-4367 defense-in-depth) on user-supplied PDFs
                        const loadingTask = pdfjsLib.getDocument({
                            data: new Uint8Array(stampedRes.sealedBytes),
                            useWorkerFetch: false,
                            isEvalSupported: false,
                        } as Parameters<typeof pdfjsLib.getDocument>[0]);
                        activeLoadingTask = loadingTask;
                        try {
                            const pdf = await loadingTask.promise;
                            if (cancelled) return null;
                            const page = await pdf.getPage(1);
                            if (cancelled) return null;
                            const baseVp = page.getViewport({ scale: 1 });
                            const targetW = 420;
                            const scale = Math.min(2, targetW / Math.max(1, baseVp.width));
                            const vp = page.getViewport({ scale });
                            const canvas = document.createElement('canvas');
                            canvas.width = Math.max(1, Math.round(vp.width));
                            canvas.height = Math.max(1, Math.round(vp.height));
                            const ctx = canvas.getContext('2d');
                            if (!ctx) return null;
                            const pdfRender = page.render({
                                canvasContext: ctx,
                                viewport: vp,
                                canvas,
                            } as Parameters<typeof page.render>[0]);
                            activePageRenderTask = pdfRender;
                            await pdfRender.promise;
                            activePageRenderTask = null;
                            if (cancelled) return null;
                            return canvas.toDataURL('image/png');
                        } finally {
                            activePageRenderTask = null;
                            if (activeLoadingTask === loadingTask) {
                                activeLoadingTask = null;
                            }
                            await loadingTask.destroy().catch(() => {});
                        }
                    };

                    const timeoutPromise = new Promise<null>((resolve) => {
                        timeoutId = setTimeout(() => {
                            // G2: Cancel in-flight pdfjs render task when the 3.5s timeout wins
                            cancelActivePdfjsWork();
                            resolve(null);
                        }, 3500);
                    });
                    const renderedUri = await Promise.race([renderTask(), timeoutPromise]);
                    if (timeoutId !== null) {
                        clearTimeout(timeoutId);
                        timeoutId = null;
                    }
                    if (cancelled) return;
                    if (renderedUri) {
                        setRealPreviewDataUri(renderedUri);
                        setRealPreviewMode('pdfjs');
                    } else {
                        setRealPreviewMode('schematic');
                    }
                } catch {
                    if (!cancelled) {
                        setRealPreviewMode('schematic');
                    }
                }
            })();
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timer);
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
            cancelActivePdfjsWork();
        };
    }, [files, debouncedConfig, report.pageBatesIndex, report.stampedFiles, padInkColor, winAnsiIssues.length]);

    const missingSignatureRequirement = useMemo(() => {
        if (!config.enableDigitalSignature) return null;
        if (config.signatureStyle === 'DRAWN_CURSIVE_VECTOR') {
            if (!activePresetId && config.drawnSignaturePoints.length === 0) {
                return 'Draw your signature in Step 2 (or switch to Type / Upload Photo)';
            }
            return null;
        }
        if (config.signatureStyle === 'UPLOADED_WET_INK_PNG') {
            if (!config.uploadedSignatureDataUri) {
                return 'Upload a signature photo in Step 2 (or switch to Draw / Type)';
            }
            return null;
        }
        // Typed script & Round Seal generate the visual signature from signerFullName
        if (!config.signerFullName.trim()) {
            return 'Enter your name in Step 2 to generate a typed signature';
        }
        return null;
    }, [
        config.enableDigitalSignature,
        config.signerFullName,
        config.signatureStyle,
        config.drawnSignaturePoints.length,
        config.uploadedSignatureDataUri,
        activePresetId,
    ]);

    useEffect(() => {
        setLastExportedVerificationBytes(null);
        setSimulateTamperTest(false);
    }, [exportCacheKey]);

    const exportBlockedReason = useMemo(() => {
        if (config.enableDigitalSignature && !webCryptoSealAvailable) {
            return 'Integrity sealing is unavailable in this browser because crypto.getRandomValues is not supported.';
        }
        if (missingSignatureRequirement) return missingSignatureRequirement;
        if (winAnsiIssues.length > 0) return winAnsiIssues[0].message;
        return null;
    }, [config.enableDigitalSignature, webCryptoSealAvailable, missingSignatureRequirement, winAnsiIssues]);

    /**
     * F2 + V2: Materializes and caches the exact stamped PDF batch once per `(files, config, padInkColor)`.
     * Never silently falls back to synthetic PDFs for real user uploads.
     */
    const getOrBuildExportBatch = async (): Promise<{
        syncedReport: ComprehensivePdfStudioReport;
        failedFiles: { fileName: string; errorMessage: string }[];
    }> => {
        if (exportCacheRef.current && exportCacheRef.current.cacheKey === exportCacheKey) {
            return {
                syncedReport: exportCacheRef.current.syncedReport,
                failedFiles: exportCacheRef.current.failedFiles,
            };
        }

        const batchTimestampIso = config.signingTimestampOverrideIso || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
        const upgradedFiles: StampedPdfOutputItem[] = [];
        const failedFiles: { fileName: string; errorMessage: string }[] = [];

        for (let idx = 0; idx < report.stampedFiles.length; idx++) {
            const sf = report.stampedFiles[idx];
            const origFile = files.find((f) => f.id === sf.id);
            if (!origFile) {
                failedFiles.push({ fileName: sf.originalFileName, errorMessage: 'Source file no longer in workspace.' });
                continue;
            }

            // Built-in synthetic sample documents may use the compiled synthetic PDF directly
            if (origFile.isSyntheticSample && sf.stampedPdfBytes.length > 0) {
                upgradedFiles.push(sf);
                continue;
            }

            setExportProgressLabel(`Stamping ${origFile.fileName} (${idx + 1}/${report.stampedFiles.length})…`);
            const res = await stampOriginalPdfPreservingLayout({
                inputFile: origFile,
                stampedMeta: sf,
                pageRecords: report.pageBatesIndex,
                config,
                signingTimestampIso: batchTimestampIso,
                padInkHex: padInkColor,
                onPageProgress: (done, total) => {
                    setExportProgressLabel(`Stamping ${origFile.fileName}: page ${done}/${total}…`);
                },
            });

            if (!res.ok) {
                failedFiles.push({ fileName: res.fileName, errorMessage: res.errorMessage });
                continue;
            }

            upgradedFiles.push({
                ...sf,
                stampedPdfBytes: res.sealedBytes,
                stampedByteLength: res.stampedByteLength,
                stampedSha256Hex: res.stampedSha256Hex,
                outputPageCount: res.outputPageCount,
                byteRangeArray: res.byteRangeArray,
                pkcs7DetachedSignatureHex: res.pkcs7DetachedSignatureHex,
                signingTimestampIso: res.signingTimestampIso,
            });
        }

        setExportProgressLabel(null);
        if (upgradedFiles.length > 0 && upgradedFiles[0].stampedPdfBytes.length > 0) {
            setLastExportedVerificationBytes(upgradedFiles[0].stampedPdfBytes);
        }
        const primaryVerification =
            upgradedFiles.length > 0
                ? verifySignedPdfIntegrity(upgradedFiles[0].stampedPdfBytes, config.signingSecretPassphrase)
                : report.signatureVerification;

        const syncedReport: ComprehensivePdfStudioReport = {
            ...report,
            stampedFiles: upgradedFiles,
            signatureVerification: primaryVerification,
        };

        if (failedFiles.length === 0) {
            exportCacheRef.current = { cacheKey: exportCacheKey, syncedReport, failedFiles };
        }
        return { syncedReport, failedFiles };
    };

    const handleDownloadPrimaryPdf = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0 || syncedReport.stampedFiles.length === 0) {
                setErrorNotice(
                    `Export aborted — ${failedFiles.map((f) => `${f.fileName}: ${f.errorMessage}`).join(' • ')}`
                );
                return;
            }
            const unified = syncedReport.stampedFiles[0];
            triggerBinaryDownload(unified.stampedPdfBytes, unified.outputFileName, 'application/pdf');
            setErrorNotice(null);
            setStatusNotice(`Downloaded "${unified.outputFileName}" (SHA-256: ${unified.stampedSha256Hex.slice(0, 16)}…).`);
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    const handleDownloadBatchZip = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0) {
                setErrorNotice(
                    `Batch ZIP aborted to prevent Bates sequence gaps — stamping failed for ${failedFiles.length} file(s): ${failedFiles
                        .map((f) => `${f.fileName} (${f.errorMessage})`)
                        .join(' • ')}`
                );
                return;
            }
            if (syncedReport.stampedFiles.length === 0) {
                setErrorNotice('Batch ZIP aborted — no stamped files were produced.');
                return;
            }
            const zipBytes = exportBatchSignedZipArchive(syncedReport);
            triggerBinaryDownload(zipBytes, 'kivarotools-signed-bates-production-batch.zip', 'application/zip');
            setErrorNotice(null);
            setStatusNotice(
                `Downloaded batch ZIP (${syncedReport.stampedFiles.length} PDFs + synchronized CSV & JSON audit hashes).`
            );
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    const handleDownloadXlsx = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0) {
                setErrorNotice(
                    `Log export aborted — stamping failed for: ${failedFiles.map((f) => `${f.fileName} (${f.errorMessage})`).join(' • ')}`
                );
                return;
            }
            const xlsxBytes = exportBatesProductionXlsx(syncedReport);
            triggerBinaryDownload(
                xlsxBytes,
                'kivarotools-ediscovery-bates-production-log.xlsx',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            setErrorNotice(null);
            setStatusNotice('Exported CWE-1236 safe .XLSX Bates log with exact synchronized PDF SHA-256 hashes.');
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    const handleDownloadCsv = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0) {
                setErrorNotice(
                    `CSV export aborted — stamping failed for: ${failedFiles.map((f) => `${f.fileName} (${f.errorMessage})`).join(' • ')}`
                );
                return;
            }
            const csv = exportBatesProductionCsv(syncedReport);
            triggerBinaryDownload(
                new TextEncoder().encode(csv),
                'kivarotools-ediscovery-bates-production-log.csv',
                'text/csv;charset=utf-8'
            );
            setErrorNotice(null);
            setStatusNotice('Exported UTF-8 BOM .CSV Bates log with exact synchronized PDF SHA-256 hashes.');
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    const handleDownloadConcordanceDat = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0) {
                setErrorNotice(
                    `DAT export aborted — stamping failed for: ${failedFiles.map((f) => `${f.fileName} (${f.errorMessage})`).join(' • ')}`
                );
                return;
            }
            const dat = exportBatesProductionConcordanceDat(syncedReport);
            triggerBinaryDownload(
                new TextEncoder().encode(dat),
                'kivarotools-relativity-concordance-bates.dat',
                'text/plain;charset=utf-8'
            );
            setErrorNotice(null);
            setStatusNotice('Exported Relativity/Concordance .DAT load file with exact synchronized PDF SHA-256 hashes.');
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    const handleDownloadAuditJson = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        if (exportBlockedReason) {
            setErrorNotice(exportBlockedReason);
            return;
        }
        setIsExporting(true);
        try {
            const { syncedReport, failedFiles } = await getOrBuildExportBatch();
            if (failedFiles.length > 0 || syncedReport.stampedFiles.length === 0) {
                setErrorNotice(
                    `Audit JSON export aborted — stamping failed for: ${failedFiles.map((f) => `${f.fileName} (${f.errorMessage})`).join(' • ')}`
                );
                return;
            }
            const unifiedPrimary = syncedReport.stampedFiles[0];
            const json = JSON.stringify(
                {
                    engineVersion: syncedReport.engineVersion,
                    globalBatesRange: `${syncedReport.globalFirstBatesId} .. ${syncedReport.globalLastBatesId}`,
                    complianceScore: syncedReport.complianceScore,
                    complianceGrade: syncedReport.complianceGrade,
                    primaryOutputFileName: unifiedPrimary.outputFileName,
                    primaryOutputSha256Hex: unifiedPrimary.stampedSha256Hex,
                    primaryOutputByteLength: unifiedPrimary.stampedByteLength,
                    files: syncedReport.stampedFiles.map((f) => ({
                        originalFileName: f.originalFileName,
                        outputFileName: f.outputFileName,
                        originalPageCount: f.originalPageCount,
                        outputPageCount: f.outputPageCount,
                        firstBatesNumber: f.firstBatesNumber,
                        lastBatesNumber: f.lastBatesNumber,
                        originalSha256Hex: f.originalSha256Hex,
                        stampedSha256Hex: f.stampedSha256Hex,
                        stampedByteLength: f.stampedByteLength,
                        byteRangeArray: f.byteRangeArray,
                        signingTimestampIso: f.signingTimestampIso,
                    })),
                    signatureVerification: syncedReport.signatureVerification,
                    pageBatesIndex: syncedReport.pageBatesIndex,
                },
                null,
                2
            );
            triggerBinaryDownload(
                new TextEncoder().encode(json),
                'kivarotools-pdf-integrity-audit-certificate.json',
                'application/json;charset=utf-8'
            );
            setErrorNotice(null);
            setStatusNotice(`Exported Audit .JSON for all ${syncedReport.stampedFiles.length} file(s) with synchronized SHA-256 hashes.`);
        } finally {
            setIsExporting(false);
            setExportProgressLabel(null);
        }
    };

    // HTML5 Signature Pad Drawing Handlers (with exact CSS-to-Canvas coordinate scaling & full stroke point recording)
    const getScaledCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / Math.max(1, rect.width);
        const scaleY = canvas.height / Math.max(1, rect.height);
        return {
            x: Number(((e.clientX - rect.left) * scaleX).toFixed(1)),
            y: Number(((e.clientY - rect.top) * scaleY).toFixed(1)),
        };
    };

    const redrawSingleCanvas = useCallback(
        (canvas: HTMLCanvasElement | null, strokes: { x: number; y: number }[][], strokeColor: string) => {
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.fillStyle = strokeColor;
            for (const stroke of strokes) {
                if (stroke.length === 0) continue;
                if (stroke.length === 1) {
                    ctx.beginPath();
                    ctx.arc(stroke[0].x, stroke[0].y, 1.4, 0, Math.PI * 2);
                    ctx.fill();
                    continue;
                }
                ctx.beginPath();
                ctx.moveTo(stroke[0].x, stroke[0].y);
                for (let i = 1; i < stroke.length; i++) {
                    ctx.lineTo(stroke[i].x, stroke[i].y);
                }
                ctx.stroke();
            }
        },
        []
    );

    const redrawSignaturePad = useCallback(
        (strokes: { x: number; y: number }[][], strokeColor = padInkColor) => {
            redrawSingleCanvas(inlineSigCanvasRef.current, strokes, strokeColor);
            redrawSingleCanvas(sigCanvasRef.current, strokes, strokeColor);
        },
        [padInkColor, redrawSingleCanvas]
    );

    useEffect(() => {
        redrawSignaturePad(config.drawnSignaturePoints, padInkColor);
    }, [
        config.drawnSignaturePoints,
        padInkColor,
        uiMode,
        activeDeepTab,
        sigInputMode,
        config.enableDigitalSignature,
        activeGoal,
        redrawSignaturePad,
    ]);

    const handleUndoLastStroke = () => {
        updateConfigWithHistory((prev) => {
            const nextStrokes = prev.drawnSignaturePoints.slice(0, -1);
            redrawSignaturePad(nextStrokes, padInkColor);
            return { ...prev, drawnSignaturePoints: nextStrokes };
        });
    };

    const handlePadPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = e.currentTarget;
        if (!canvas) return;
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch {
            // Pointer capture unavailable
        }
        const pt = getScaledCanvasCoords(e, canvas);
        activeStrokeRef.current = [pt];
        setIsDrawingPad(true);
        updateConfigWithHistory((prev) => ({
            ...prev,
            signatureStyle: 'DRAWN_CURSIVE_VECTOR',
            drawnSignaturePoints: [...prev.drawnSignaturePoints, [pt]],
        }));
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.strokeStyle = padInkColor;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
        }
    };

    const handlePadPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingPad) return;
        const canvas = e.currentTarget;
        if (!canvas) return;
        const pt = getScaledCanvasCoords(e, canvas);
        activeStrokeRef.current.push(pt);
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
        }
    };

    const handlePadPointerUp = () => {
        if (!isDrawingPad) return;
        setIsDrawingPad(false);
        const finishedStroke = [...activeStrokeRef.current];
        if (finishedStroke.length > 0) {
            updateConfigWithHistory((prev) => {
                const copy = [...prev.drawnSignaturePoints];
                if (copy.length > 0) {
                    copy[copy.length - 1] = finishedStroke;
                } else {
                    copy.push(finishedStroke);
                }
                return { ...prev, drawnSignaturePoints: copy };
            });
        }
    };

    const handleClearSignaturePad = () => {
        [inlineSigCanvasRef.current, sigCanvasRef.current].forEach((canvas) => {
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx?.clearRect(0, 0, canvas.width, canvas.height);
            }
        });
        activeStrokeRef.current = [];
        updateConfigWithHistory((prev) => ({ ...prev, drawnSignaturePoints: [] }));
    };

    const activePreviewPageRec =
        report.pageBatesIndex[
        Math.max(0, Math.min(report.pageBatesIndex.length - 1, config.previewPageIndex || 0))
        ] || report.pageBatesIndex[0];

    const isLoaded = !report.isIdleEmpty;

    // Interactive Custom Placement Overlay State (transient during drag; commits 1 undo entry on pointer-up)
    const [activePlacementTool, setActivePlacementTool] = useState<'none' | 'signature' | 'watermark'>('none');
    const [showPlacementGuides, setShowPlacementGuides] = useState<boolean>(true);
    const [dragTransient, setDragTransient] = useState<{
        target: 'signature' | 'watermark';
        mode: 'move' | 'resize';
        xRatio: number;
        yRatio: number;
        scale: number;
        fontSizePt: number;
    } | null>(null);
    const previewSurfaceRef = useRef<HTMLDivElement | null>(null);
    const latestTransientRef = useRef<{
        target: 'signature' | 'watermark';
        mode: 'move' | 'resize';
        xRatio: number;
        yRatio: number;
        scale: number;
        fontSizePt: number;
    } | null>(null);
    const lastDragEndAtRef = useRef<number>(0);
    const dragSessionRef = useRef<{
        target: 'signature' | 'watermark';
        mode: 'move' | 'resize';
        pointerId: number;
        startClientX: number;
        startClientY: number;
        startXRatio: number;
        startYRatio: number;
        startScale: number;
        startFontSizePt: number;
        startDistPx: number;
        rectLeft: number;
        rectTop: number;
        rectWidth: number;
        rectHeight: number;
        moved: boolean;
    } | null>(null);

    const activePreviewPageW = Math.max(200, activePreviewPageRec?.pageWidthPt || files[0]?.pageWidthPt || 612);
    const activePreviewPageH = Math.max(200, activePreviewPageRec?.pageHeightPt || files[0]?.pageHeightPt || 792);
    const activeFileMaxPages = useMemo(() => {
        if (files.length === 0) return 1;
        const activeFile = activePreviewPageRec?.fileId
            ? files.find((f) => f.id === activePreviewPageRec.fileId)
            : files[0];
        return Math.max(1, activeFile?.pageCount || files[0]?.pageCount || 1);
    }, [files, activePreviewPageRec]);

    const overlaySigRect = useMemo(() => {
        if (!config.enableDigitalSignature) return null;
        const isDraggingSig = dragTransient?.target === 'signature';
        return computeSignatureBlockLayout({
            visualWidth: activePreviewPageW,
            visualHeight: activePreviewPageH,
            positionMode: isDraggingSig ? 'CUSTOM' : config.signaturePositionMode,
            customXRatio: isDraggingSig ? dragTransient.xRatio : config.signatureCustomXRatio,
            customYRatio: isDraggingSig ? dragTransient.yRatio : config.signatureCustomYRatio,
            customScale: isDraggingSig ? dragTransient.scale : config.signatureCustomScale,
        });
    }, [
        config.enableDigitalSignature,
        config.signaturePositionMode,
        config.signatureCustomXRatio,
        config.signatureCustomYRatio,
        config.signatureCustomScale,
        dragTransient,
        activePreviewPageW,
        activePreviewPageH,
    ]);

    const overlayWmRect = useMemo(() => {
        if (!config.enableWatermark || !config.watermarkText.trim()) return null;
        const isDraggingWm = dragTransient?.target === 'watermark';
        const sampleWmText =
            activePreviewPageRec?.resolvedWatermarkText && activePreviewPageRec.resolvedWatermarkText !== '—'
                ? activePreviewPageRec.resolvedWatermarkText
                : config.watermarkText.trim();
        const wmLayout = computeWatermarkPlacements({
            visualWidth: activePreviewPageW,
            visualHeight: activePreviewPageH,
            text: sampleWmText,
            layout: config.watermarkLayout,
            fontSizePt: isDraggingWm ? dragTransient.fontSizePt : config.watermarkFontSizePt,
            opacityPercent: config.watermarkOpacityPercent,
            rotationDeg: config.watermarkRotationDeg,
            batesAtTop: config.enableBatesStamping && config.batesPosition.startsWith('TOP_'),
            batesFontSizePt: config.batesFontSizePt,
            positionMode: isDraggingWm ? 'CUSTOM' : config.watermarkPositionMode,
            customXRatio: isDraggingWm ? dragTransient.xRatio : config.watermarkCustomXRatio,
            customYRatio: isDraggingWm ? dragTransient.yRatio : config.watermarkCustomYRatio,
        });
        return wmLayout.tiles[0]?.bounds || null;
    }, [
        config.enableWatermark,
        config.watermarkText,
        config.watermarkLayout,
        config.watermarkFontSizePt,
        config.watermarkOpacityPercent,
        config.watermarkRotationDeg,
        config.enableBatesStamping,
        config.batesPosition,
        config.batesFontSizePt,
        config.watermarkPositionMode,
        config.watermarkCustomXRatio,
        config.watermarkCustomYRatio,
        dragTransient,
        activePreviewPageRec,
        activePreviewPageW,
        activePreviewPageH,
    ]);

    const visualRectToCssPct = (rect: { x: number; y: number; width: number; height: number }) => ({
        left: `${Math.max(0, Math.min(100, (rect.x / activePreviewPageW) * 100)).toFixed(3)}%`,
        top: `${Math.max(0, Math.min(100, ((activePreviewPageH - (rect.y + rect.height)) / activePreviewPageH) * 100)).toFixed(3)}%`,
        width: `${Math.max(2, Math.min(100, (rect.width / activePreviewPageW) * 100)).toFixed(3)}%`,
        height: `${Math.max(2, Math.min(100, (rect.height / activePreviewPageH) * 100)).toFixed(3)}%`,
    });

    const handlePreviewSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (dragSessionRef.current?.moved) return;
        if (activePlacementTool === 'none') {
            if (showPlacementGuides) setShowPlacementGuides(false);
            return;
        }
        if (Date.now() - lastDragEndAtRef.current < 180) return;
        const surface = previewSurfaceRef.current;
        if (!surface) return;
        const rect = surface.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const xRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const roundedX = Number(xRatio.toFixed(4));
        const roundedY = Number(yRatio.toFixed(4));

        if (activePlacementTool === 'signature' && config.enableDigitalSignature) {
            const pageIsCurrentlySigned = Boolean(activePreviewPageRec?.hasFullSignatureBox);
            const targetPgNum = Math.max(1, activePreviewPageRec?.pageNumberInFile || 1);
            updateConfigWithHistory((p) => ({
                ...p,
                ...(pageIsCurrentlySigned
                    ? {}
                    : {
                          signaturePlacement: 'SPECIFIC_PAGE' as SignaturePagePlacement,
                          signatureSpecificPageNumber: targetPgNum,
                      }),
                signaturePositionMode: 'CUSTOM',
                signatureCustomXRatio: roundedX,
                signatureCustomYRatio: roundedY,
                signatureCustomScale: p.signatureCustomScale ?? 1.0,
            }));
        } else if (activePlacementTool === 'watermark' && config.enableWatermark) {
            updateConfigWithHistory((p) => ({
                ...p,
                watermarkPositionMode: 'CUSTOM',
                watermarkCustomXRatio: roundedX,
                watermarkCustomYRatio: roundedY,
            }));
        }
    };

    const handleOverlayPointerDown = (
        e: React.PointerEvent<HTMLElement>,
        target: 'signature' | 'watermark',
        mode: 'move' | 'resize'
    ) => {
        e.stopPropagation();
        e.preventDefault();
        const surface = previewSurfaceRef.current;
        if (!surface) return;
        const rect = surface.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const targetRect = target === 'signature' ? overlaySigRect : overlayWmRect;
        if (!targetRect) return;

        const curCenterXRatio = (targetRect.x + targetRect.width / 2) / activePreviewPageW;
        const curCenterYRatio = 1 - (targetRect.y + targetRect.height / 2) / activePreviewPageH;
        const centerClientX = rect.left + curCenterXRatio * rect.width;
        const centerClientY = rect.top + curCenterYRatio * rect.height;
        const startDistPx = Math.max(12, Math.hypot(e.clientX - centerClientX, e.clientY - centerClientY));
        const startScale = config.signatureCustomScale ?? 1.0;
        const startFontSizePt = config.watermarkFontSizePt || 24;

        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Pointer capture may fail on synthetic test events
        }

        dragSessionRef.current = {
            target,
            mode,
            pointerId: e.pointerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startXRatio: curCenterXRatio,
            startYRatio: curCenterYRatio,
            startScale,
            startFontSizePt,
            startDistPx,
            rectLeft: rect.left,
            rectTop: rect.top,
            rectWidth: rect.width,
            rectHeight: rect.height,
            moved: false,
        };
        const initTransient = {
            target,
            mode,
            xRatio: curCenterXRatio,
            yRatio: curCenterYRatio,
            scale: startScale,
            fontSizePt: startFontSizePt,
        };
        latestTransientRef.current = initTransient;
        setActivePlacementTool(target);
        setDragTransient(initTransient);
    };

    const handleOverlayPointerMove = (e: React.PointerEvent<HTMLElement>) => {
        const s = dragSessionRef.current;
        if (!s || e.pointerId !== s.pointerId) return;
        e.stopPropagation();
        e.preventDefault();

        const dxPx = e.clientX - s.startClientX;
        const dyPx = e.clientY - s.startClientY;
        if (Math.hypot(dxPx, dyPx) > 2) s.moved = true;

        if (s.mode === 'move') {
            const nextX = Math.max(0, Math.min(1, s.startXRatio + dxPx / s.rectWidth));
            const nextY = Math.max(0, Math.min(1, s.startYRatio + dyPx / s.rectHeight));
            const nextState = {
                target: s.target,
                mode: 'move' as const,
                xRatio: nextX,
                yRatio: nextY,
                scale: s.startScale,
                fontSizePt: s.startFontSizePt,
            };
            latestTransientRef.current = nextState;
            setDragTransient(nextState);
        } else {
            const centerClientX = s.rectLeft + s.startXRatio * s.rectWidth;
            const centerClientY = s.rectTop + s.startYRatio * s.rectHeight;
            const curDist = Math.max(8, Math.hypot(e.clientX - centerClientX, e.clientY - centerClientY));
            const factor = curDist / s.startDistPx;
            if (s.target === 'signature') {
                const nextScale = Math.max(0.6, Math.min(1.6, Number((s.startScale * factor).toFixed(2))));
                const nextState = {
                    target: 'signature' as const,
                    mode: 'resize' as const,
                    xRatio: s.startXRatio,
                    yRatio: s.startYRatio,
                    scale: nextScale,
                    fontSizePt: s.startFontSizePt,
                };
                latestTransientRef.current = nextState;
                setDragTransient(nextState);
            } else {
                const nextFont = Math.max(10, Math.min(72, Math.round(s.startFontSizePt * factor)));
                const nextState = {
                    target: 'watermark' as const,
                    mode: 'resize' as const,
                    xRatio: s.startXRatio,
                    yRatio: s.startYRatio,
                    scale: s.startScale,
                    fontSizePt: nextFont,
                };
                latestTransientRef.current = nextState;
                setDragTransient(nextState);
            }
        }
    };

    const handleOverlayPointerUp = (e: React.PointerEvent<HTMLElement>) => {
        const s = dragSessionRef.current;
        if (!s || e.pointerId !== s.pointerId) return;
        e.stopPropagation();
        try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
        } catch {
            // Ignore release errors
        }

        const finalTransient = latestTransientRef.current || dragTransient;
        const didMove = s.moved;
        if (didMove) {
            lastDragEndAtRef.current = Date.now();
        }
        dragSessionRef.current = null;
        latestTransientRef.current = null;
        setDragTransient(null);

        if (didMove && finalTransient) {
            const rx = Number(finalTransient.xRatio.toFixed(4));
            const ry = Number(finalTransient.yRatio.toFixed(4));
            if (finalTransient.target === 'signature') {
                updateConfigWithHistory((p) => ({
                    ...p,
                    signaturePositionMode: 'CUSTOM',
                    signatureCustomXRatio: rx,
                    signatureCustomYRatio: ry,
                    signatureCustomScale: Number(finalTransient.scale.toFixed(2)),
                }));
            } else {
                updateConfigWithHistory((p) => ({
                    ...p,
                    watermarkPositionMode: 'CUSTOM',
                    watermarkCustomXRatio: rx,
                    watermarkCustomYRatio: ry,
                    watermarkFontSizePt: finalTransient.fontSizePt,
                }));
            }
        }
    };

    const handleResetSignaturePlacement = () => {
        setActivePlacementTool((cur) => (cur === 'signature' ? 'none' : cur));
        updateConfigWithHistory((p) => ({
            ...p,
            signaturePositionMode: 'AUTO',
            signatureCustomXRatio: undefined,
            signatureCustomYRatio: undefined,
            signatureCustomScale: undefined,
        }));
    };

    const handleResetWatermarkPlacement = () => {
        setActivePlacementTool((cur) => (cur === 'watermark' ? 'none' : cur));
        updateConfigWithHistory((p) => ({
            ...p,
            watermarkPositionMode: 'PRESET',
            watermarkCustomXRatio: undefined,
            watermarkCustomYRatio: undefined,
        }));
    };

    const willAddItems = useMemo(() => {
        const items: string[] = [];
        if (config.enableDigitalSignature) items.push('Signature');
        if (config.enableWatermark) items.push('Watermark');
        if (config.enableBatesStamping) {
            items.push(
                isLoaded && report.globalFirstBatesId && report.globalFirstBatesId !== '—'
                    ? `Bates (${report.globalFirstBatesId} → ${report.globalLastBatesId})`
                    : 'Bates Numbers'
            );
        }
        if (config.enableExhibitStickerPage1) {
            items.push(`Exhibit Sticker (${config.exhibitStickerLabel.trim() || 'EXHIBIT A'})`);
        }
        if (config.enableDigitalSignature && config.appendAuditCertificatePage) {
            items.push('SHA-256 Audit Page');
        }
        return items;
    }, [
        config.enableDigitalSignature,
        config.enableWatermark,
        config.enableBatesStamping,
        config.enableExhibitStickerPage1,
        config.exhibitStickerLabel,
        config.appendAuditCertificatePage,
        isLoaded,
        report.globalFirstBatesId,
        report.globalLastBatesId,
    ]);

    const willAddSummary = willAddItems.length > 0 ? `Will add: ${willAddItems.join(' • ')}` : 'Will add: Nothing selected (enable at least one option)';

    const proDetailSummary = useMemo(() => {
        const details: string[] = [];
        if (config.enableDigitalSignature) {
            details.push(`Signature (${config.signerFullName.trim() || 'Unnamed'})`);
        }
        if (config.enableWatermark) {
            details.push(`Watermark (${config.watermarkOpacityPercent}% ${config.watermarkLayer === 'UNDERLAY_BEHIND_TEXT' ? 'Underlay' : 'Overlay'})`);
        }
        if (config.enableBatesStamping) {
            details.push(
                isLoaded && report.globalFirstBatesId && report.globalFirstBatesId !== '—'
                    ? `Bates ${report.globalFirstBatesId} → ${report.globalLastBatesId}`
                    : `Bates (${config.batesPrefix || 'DOC-'}…)`
            );
        }
        if (config.enableExhibitStickerPage1) {
            details.push(config.exhibitStickerLabel.trim() || 'EXHIBIT A');
        }
        if (config.enableDigitalSignature && config.appendAuditCertificatePage) {
            details.push('SHA-256 Audit Page');
        }
        return details.length > 0 ? `Will add: ${details.join(' • ')}` : 'Will add: Nothing selected (turn on at least one option)';
    }, [config, isLoaded, report.globalFirstBatesId, report.globalLastBatesId]);

    const currentGoalMeta = QUICK_GOALS.find((g) => g.id === activeGoal) || QUICK_GOALS[0];

    const primaryDownloadLabel = useMemo(() => {
        if (isExporting) return 'Generating PDF…';
        if (willAddItems.length > 1) return 'Download PDF Package';
        if (config.enableDigitalSignature && !config.enableWatermark && !config.enableBatesStamping) return 'Download Signed PDF';
        if (config.enableWatermark && !config.enableDigitalSignature && !config.enableBatesStamping) return 'Download Watermarked PDF';
        if (config.enableBatesStamping && !config.enableDigitalSignature && !config.enableWatermark) return 'Download Bates-Stamped PDF';
        return currentGoalMeta.downloadLabel;
    }, [
        isExporting,
        willAddItems.length,
        config.enableDigitalSignature,
        config.enableWatermark,
        config.enableBatesStamping,
        currentGoalMeta.downloadLabel,
    ]);

    const currentStepNumber: 1 | 2 | 3 = !isLoaded
        ? 1
        : config.enableDigitalSignature &&
            config.signatureStyle === 'DRAWN_CURSIVE_VECTOR' &&
            config.drawnSignaturePoints.length === 0 &&
            !config.signerFullName.trim()
            ? 2
            : 3;

    const showCardSignature = uiMode === 'pro' || activeGoal === 'sign' || activeGoal === 'exhibit_package' || config.enableDigitalSignature;
    const showCardWatermark = uiMode === 'pro' || activeGoal === 'watermark' || activeGoal === 'exhibit_package' || config.enableWatermark;
    const showCardBates = uiMode === 'pro' || activeGoal === 'bates' || activeGoal === 'exhibit_package' || config.enableBatesStamping || config.enableExhibitStickerPage1;

    return (
        <div className="space-y-5 pb-16 sm:pb-8 w-full min-w-0 max-w-full overflow-x-clip text-slate-900 dark:text-slate-100">
            {/* Hidden file inputs mounted once so Simple & Pro modes always share them */}
            <input
                ref={pdfInputRef}
                type="file"
                multiple
                accept=".pdf,application/pdf"
                onChange={(e) => {
                    void handlePdfFilesSelected(e.target.files);
                    e.target.value = '';
                }}
                className="hidden"
            />
            <input
                ref={sigImgInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleWetInkSignatureUpload}
                className="hidden"
            />

            {/* ============================================================================
          SECTION 1: HEADER, TRUST STRIP, SIMPLE/PRO TOGGLE, DROP ZONE & 4 GOALS
          ============================================================================ */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
                {/* Header + Trust Strip + Simple/Pro Mode Toggle */}
                <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        {/* Always-visible Trust Strip */}
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                    {uiMode === 'simple'
                                        ? 'Processed locally in your browser'
                                        : '100% Client-Side PDF 1.7 Binary Studio (0 Server Uploads)'}
                                </span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <span>{uiMode === 'simple' ? 'Edit-detection seal' : `v${PDF_SIGNER_BATES_ENGINE_VERSION}`}</span>
                                {uiMode === 'simple' && (
                                    <InfoTooltip
                                        label="Edit-detection seal"
                                        term="Local /ByteRange SHA-256"
                                        description="Embeds a local SHA-256 edit-detection digest to catch accidental or unsealed edits. A deliberate editor can recompute it, and it is not a CA/PKI certificate-based legal e-signature."
                                    />
                                )}
                            </span>
                            {uiMode === 'pro' && isLoaded && (
                                <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${report.complianceScore >= 90
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                        }`}
                                >
                                    <span>Grade {report.complianceGrade} ({report.complianceScore}/100)</span>
                                </span>
                            )}
                        </div>

                        {/* Simple / Pro Segmented Mode Toggle */}
                        <div
                            role="group"
                            aria-label="Workspace mode"
                            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 self-start sm:self-auto shrink-0"
                        >
                            <button
                                type="button"
                                aria-pressed={uiMode === 'simple'}
                                onClick={() => handleSetUiMode('simple')}
                                className={`min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg text-xs font-bold transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${uiMode === 'simple'
                                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                            >
                                Simple
                            </button>
                            <button
                                type="button"
                                aria-pressed={uiMode === 'pro'}
                                onClick={() => handleSetUiMode('pro')}
                                className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg text-xs font-bold transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${uiMode === 'pro'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                            >
                                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                                <span>Pro / Legal</span>
                            </button>
                        </div>
                    </div>

                    <div className="w-full min-w-0 space-y-1.5">
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                            PDF Signer (<code>/ByteRange</code> &amp; SHA-256 Integrity Seal), Multi-Layer Watermark &amp; Legal Bates Stamper
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-4xl">
                            Execute PDF agreements with handwritten signatures, page initials, corporate seals, and ISO 32000-1{' '}
                            <code>/Sig /ByteRange</code> dictionaries; apply diagonal tiled <code>Underlay</code> or{' '}
                            <code>Overlay</code> watermarks with dynamic macros; and stamp sequential multi-PDF legal Bates numbers
                            with <code>94% Shrink-to-Fit</code> margin protection and Page 1 <code>EXHIBIT A</code> court stickers.
                        </p>
                    </div>

                    {/* Utility Toolbar (Undo/Redo, Profile, Reset — no duplicate Upload button when empty) */}
                    {(isLoaded || uiMode === 'pro') && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {isLoaded && (
                                <button
                                    type="button"
                                    onClick={() => pdfInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-xs transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Add Another PDF</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleUndoConfig}
                                disabled={undoStack.length === 0}
                                aria-label="Undo last configuration change"
                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Undo2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="hidden sm:inline">Undo</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleRedoConfig}
                                disabled={redoStack.length === 0}
                                aria-label="Redo configuration change"
                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Redo2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="hidden sm:inline">Redo</span>
                            </button>
                            <button
                                type="button"
                                onClick={hasSavedProfile ? handleLoadSignerProfile : handleSaveSignerProfile}
                                title="Save or load your signer identity locally in browser storage"
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Save className="w-3.5 h-3.5 shrink-0" />
                                <span>{hasSavedProfile ? 'Load Profile' : 'Save Profile'}</span>
                            </button>
                            {hasSavedProfile && (
                                <button
                                    type="button"
                                    onClick={handleClearSignerProfile}
                                    aria-label="Clear saved signer profile"
                                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                >
                                    <span>Clear Profile</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleResetToZero}
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                title="Reset workspace and all counters to 0"
                            >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                <span>Reset</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Dismissible First-Run 3-Step Hint (Simple mode only) */}
                {uiMode === 'simple' && !firstRunHintDismissed && (
                    <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/30 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-indigo-950 dark:text-indigo-200">
                        <div className="flex items-start sm:items-center gap-2 min-w-0">
                            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5 sm:mt-0" />
                            <span className="leading-snug">
                                <strong>Quick start:</strong> 1) Add your PDF below &nbsp;2) Pick what to add &amp; sign &nbsp;3) Click Download. Need compliance audits or law-firm exports? Switch to <strong>Pro / Legal</strong> anytime.
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleDismissFirstRunHint}
                            aria-label="Dismiss quick start hint"
                            className="min-h-[44px] sm:min-h-[28px] px-2 inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 hover:underline font-bold shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Dismiss</span>
                        </button>
                    </div>
                )}

                {/* 3-Step Progress Indicator */}
                <ol
                    aria-label="3-step PDF workflow"
                    className="grid grid-cols-3 gap-2 text-xs"
                >
                    {[
                        { num: 1 as const, label: 'Add PDF' },
                        { num: 2 as const, label: currentGoalMeta.step2Label },
                        { num: 3 as const, label: 'Download' },
                    ].map((step) => {
                        const isDone = (step.num === 1 && isLoaded) || (step.num === 2 && isLoaded && currentStepNumber === 3);
                        const isCurrent = currentStepNumber === step.num;
                        return (
                            <li
                                key={step.num}
                                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition motion-reduce:transition-none ${isDone
                                    ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                                    : isCurrent
                                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-slate-500 dark:text-slate-400'
                                    }`}
                            >
                                <span
                                    className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-extrabold shrink-0 ${isDone
                                        ? 'bg-emerald-600 text-white'
                                        : isCurrent
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                        }`}
                                >
                                    {isDone ? <Check className="w-3 h-3" /> : step.num}
                                </span>
                                <span className="font-bold truncate">{step.label}</span>
                            </li>
                        );
                    })}
                </ol>

                {/* SINGLE PRIMARY ENTRY POINT: Top Drop Zone */}
                <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload or drop PDF files"
                    onClick={() => pdfInputRef.current?.click()}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            pdfInputRef.current?.click();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDragActive(true);
                    }}
                    onDragLeave={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDragActive(false);
                    }}
                    onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDragActive(false);
                        void handlePdfFilesSelected(e.dataTransfer.files);
                    }}
                    className={`rounded-2xl border-2 border-dashed text-center cursor-pointer transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${!isLoaded ? 'p-7 sm:p-9 space-y-2.5' : 'px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-left'
                        } ${isDragActive
                            ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50'
                            : isLoaded
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-indigo-400'
                                : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20'
                        }`}
                >
                    {!isLoaded ? (
                        <>
                            <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                                <Upload className="w-5 h-5" />
                            </div>
                            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                Drop your PDF here, or click to browse
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                                Supports single or multi-PDF batches up to 50 MB per file / 500 pages per batch. Zero uploads — everything runs in your browser.
                            </p>
                        </>
                    ) : (
                        <>
                            <div className="flex items-center gap-2.5 min-w-0">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                        {files.length === 1
                                            ? `${files[0].fileName} (${files[0].pageCount} ${files[0].pageCount === 1 ? 'page' : 'pages'})`
                                            : `${files.length} PDF files loaded (${report.totalInputPagesCount} total pages)`}
                                    </div>
                                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                        Drop more PDFs here or click to add another file to the batch
                                    </div>
                                </div>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0 self-start sm:self-auto">
                                <Upload className="w-3.5 h-3.5" />
                                <span>Add PDF</span>
                            </span>
                        </>
                    )}
                </div>

                {/* 4 GOAL BUTTONS DIRECTLY UNDER DROP ZONE */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            What would you like to do?
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {willAddSummary}
                        </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {QUICK_GOALS.map((goal) => {
                            const isSelected = activeGoal === goal.id;
                            const GoalIcon =
                                goal.id === 'sign'
                                    ? FileSignature
                                    : goal.id === 'watermark'
                                        ? Layers
                                        : goal.id === 'bates'
                                            ? Stamp
                                            : ShieldCheck;
                            return (
                                <button
                                    key={goal.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => handleSelectGoal(goal.id)}
                                    className={`min-h-[44px] min-w-0 text-left p-3 rounded-xl border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isSelected
                                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/90 dark:bg-indigo-950/60 ring-2 ring-indigo-500/20 shadow-xs'
                                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-indigo-400 dark:hover:border-indigo-500'
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                            <GoalIcon
                                                className={`w-4 h-4 shrink-0 ${isSelected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                                                    }`}
                                            />
                                            <span>{goal.title}</span>
                                        </span>
                                        {isSelected && (
                                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white shrink-0">
                                                <Check className="w-3 h-3" />
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                                        {goal.subtitle}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* COMPACT SINGLE-ROW SAMPLE TEMPLATES BAR (Saves ~460px vertical space) */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 px-3 py-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>Try a sample:</span>
                        </span>
                        {QUICK_PDF_PRESETS.map((preset) => {
                            const isSelected = activePresetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    title={uiMode === 'simple' ? preset.plainSubtitle : preset.subtitle}
                                    onClick={() => handleSelectPreset(preset.id)}
                                    className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-[28px] px-2.5 sm:px-2 py-1 rounded-lg text-xs sm:text-[11px] font-semibold border transition motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isSelected
                                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-600 text-white shadow-xs'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300'
                                        }`}
                                >
                                    {isSelected && <Check className="w-3 h-3 shrink-0" />}
                                    <span>{preset.shortLabel}</span>
                                </button>
                            );
                        })}
                        <button
                            type="button"
                            aria-expanded={templatesExpanded}
                            onClick={() => setTemplatesExpanded((prev) => !prev)}
                            className="ml-auto inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
                        >
                            <span>{templatesExpanded ? 'Hide info' : 'Details'}</span>
                            {templatesExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                    </div>

                    {templatesExpanded && (
                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {QUICK_PDF_PRESETS.map((preset) => {
                                const isSelected = activePresetId === preset.id;
                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => handleSelectPreset(preset.id)}
                                        className={`min-h-[44px] min-w-0 text-left p-2.5 rounded-lg border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isSelected
                                            ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/90 dark:bg-indigo-950/60'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-white dark:bg-slate-900'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between gap-1.5 mb-0.5">
                                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                                {uiMode === 'simple' ? preset.plainTitle : preset.title}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100/80 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 shrink-0">
                                                {uiMode === 'simple' ? preset.plainBadge : preset.badge}
                                            </span>
                                        </div>
                                        <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400 line-clamp-2">
                                            {uiMode === 'simple' ? preset.plainSubtitle : preset.subtitle}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Friendly / Expandable Error & Status Notices */}
                {errorNotice && (
                    <div
                        aria-live="assertive"
                        role="alert"
                        className="rounded-xl border border-rose-300 dark:border-rose-900/80 bg-rose-50/90 dark:bg-rose-950/40 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-rose-950 dark:text-rose-200"
                    >
                        <div className="flex items-start gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <div className="min-w-0 space-y-1">
                                <span className="font-semibold break-words block">{errorNotice}</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setErrorNotice(null)}
                            className="min-h-[44px] sm:min-h-[28px] px-2 text-rose-700 dark:text-rose-300 hover:underline font-bold shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {statusNotice && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="rounded-xl border border-indigo-200 dark:border-indigo-900/80 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-indigo-950 dark:text-indigo-200"
                    >
                        <div className="flex items-start gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div className="min-w-0 space-y-1">
                                <span className="break-words block">
                                    {uiMode === 'simple' && statusNotice.length > 120 && !showNoticeTechDetails
                                        ? `${statusNotice.slice(0, 115).trim()}…`
                                        : statusNotice}
                                </span>
                                {uiMode === 'simple' && statusNotice.length > 120 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowNoticeTechDetails((prev) => !prev)}
                                        className="min-h-[44px] sm:min-h-[28px] inline-flex items-center px-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                    >
                                        {showNoticeTechDetails ? 'Hide technical details' : 'Technical details'}
                                    </button>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setStatusNotice(null)}
                            className="min-h-[44px] sm:min-h-[28px] px-2 text-indigo-700 dark:text-indigo-300 hover:underline font-bold shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            Dismiss
                        </button>
                    </div>
                )}
            </div>

            {/* Compact Auto-Fix Alert Bar in Simple Mode only for the Compliance Defect Demo Preset */}
            {uiMode === 'simple' && isLoaded && activePresetId === 'compliance_defect_linter_demo' && report.lintFindings.length > 0 && (
                <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                    <div className="flex items-start sm:items-center gap-2 min-w-0 text-amber-950 dark:text-amber-200">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                        <span>
                            <strong>{report.lintFindings.length} formatting or compliance suggestion(s) found</strong> (Score:{' '}
                            {report.complianceScore}/100). Fix them automatically in one click.
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleAutoFix}
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                        >
                            <Wrench className="w-3.5 h-3.5 shrink-0" />
                            <span>1-Click Auto-Fix ({report.lintFindings.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                handleSetUiMode('pro');
                                setActiveDeepTab('compliance_linter_12');
                            }}
                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                        >
                            <span>View Details in Pro</span>
                        </button>
                    </div>
                </div>
            )}

            {/* ============================================================================
          SECTION 2 (PRO MODE): LIVE INTEGRITY SEAL, BATES RANGE & LINT HERO BAR
          ============================================================================ */}
            {uiMode === 'pro' && (
                <div
                    className={`rounded-2xl border p-4 sm:p-5 shadow-sm transition motion-reduce:transition-none ${!isLoaded
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-900 text-white'
                        : report.criticalFindingsCount > 0
                            ? 'border-rose-500/40 bg-gradient-to-r from-rose-950 via-slate-900 to-rose-950 text-white'
                            : report.warningFindingsCount > 0
                                ? 'border-amber-500/40 bg-gradient-to-r from-amber-950 via-slate-900 to-slate-900 text-white'
                                : 'border-emerald-500/40 bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950 text-white'
                        }`}
                >
                    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                        <div className="min-w-0 space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${!isLoaded
                                        ? 'bg-slate-800 text-slate-300'
                                        : report.criticalFindingsCount === 0
                                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                            : 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                                        }`}
                                >
                                    {isLoaded && report.criticalFindingsCount === 0 ? (
                                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                                    ) : isLoaded ? (
                                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                                    ) : (
                                        <FileSignature className="w-4 h-4 text-indigo-300 shrink-0" />
                                    )}
                                    <span>
                                        {!isLoaded
                                            ? 'READY TO SIGN, WATERMARK OR BATES STAMP (0 FILES)'
                                            : config.enableDigitalSignature && report.signatureVerification.hasEmbeddedSigDictionary
                                                ? '✓ ISO 32000-1 /SIG & /BYTERANGE SEALED'
                                                : '✓ BATES & WATERMARK STREAM COMPILED'}
                                    </span>
                                </span>

                                {config.enableBatesStamping && (
                                    <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-white/10 text-white">
                                        Bates: {isLoaded ? `${report.globalFirstBatesId} → ${report.globalLastBatesId}` : '0'}
                                    </span>
                                )}

                                {config.shrinkPageToFitSafeMargins && (
                                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                                        94% Shrink-to-Fit Margin Safe
                                    </span>
                                )}
                            </div>

                            <div className="text-base sm:text-lg font-extrabold tracking-tight text-white break-words">
                                {!isLoaded
                                    ? '0 Active PDF Documents — Select a Scenario Template Above or Drop PDF Files Above'
                                    : `${report.totalFilesCount} PDF File(s) • ${report.totalInputPagesCount} Input Pages → ${report.totalOutputPagesCount} Output Pages (${report.totalOutputPagesCount > report.totalInputPagesCount
                                        ? 'Includes SHA-256 Audit Certificate Page'
                                        : 'Direct Page Stream'
                                    })`}
                            </div>

                            <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
                                <span>
                                    <strong>Signer:</strong>{' '}
                                    <span className="font-mono break-all">
                                        {isLoaded && config.enableDigitalSignature ? config.signerFullName : '—'}
                                    </span>
                                </span>
                                <span>
                                    <strong>Sealed SHA-256:</strong>{' '}
                                    <span className="font-mono text-emerald-300 break-all">
                                        {report.stampedFiles[0] ? `${report.stampedFiles[0].stampedSha256Hex.slice(0, 24)}…` : '0'}
                                    </span>
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-left">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                                    {PDF_LINT_RULE_COUNT}-Rule Readiness Score
                                </div>
                                <div className="flex items-baseline gap-2 mt-0.5">
                                    <span
                                        className={`text-lg font-black font-mono ${!isLoaded
                                            ? 'text-slate-300'
                                            : report.complianceScore >= 90
                                                ? 'text-emerald-400'
                                                : report.complianceScore >= 70
                                                    ? 'text-amber-300'
                                                    : 'text-rose-400'
                                            }`}
                                    >
                                        {isLoaded ? `${report.complianceScore}/100 (${report.complianceGrade})` : '0 / 100'}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-300">
                                        • {report.criticalFindingsCount} Crit / {report.warningFindingsCount} Warn
                                    </span>
                                </div>
                            </div>

                            {report.lintFindings.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleAutoFix}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                                >
                                    <Wrench className="w-4 h-4 shrink-0" />
                                    <span>1-Click Auto-Fix ({report.lintFindings.length} Alerts)</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================================
          SECTION 3: LIVE PAGE PREVIEW & REORDERED COLLAPSIBLE WORKBENCH CARDS
          ============================================================================ */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-5">
                {/* Pipeline Toggle Strip (Pro mode) */}
                {uiMode === 'pro' && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="space-y-1">
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Active Document Execution &amp; Stamping Pipelines (Combine Any or All 4)
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    aria-pressed={config.enableDigitalSignature}
                                    onClick={() =>
                                        updateConfigWithHistory((p) => ({ ...p, enableDigitalSignature: !p.enableDigitalSignature }))
                                    }
                                    className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.enableDigitalSignature
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    {config.enableDigitalSignature ? '✓ ' : ''}1. Digital Signature &amp; /ByteRange Seal
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={config.enableWatermark}
                                    onClick={() => updateConfigWithHistory((p) => ({ ...p, enableWatermark: !p.enableWatermark }))}
                                    className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.enableWatermark
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    {config.enableWatermark ? '✓ ' : ''}2. Diagonal / Tiled Watermark
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={config.enableBatesStamping}
                                    onClick={() =>
                                        updateConfigWithHistory((p) => {
                                            const nextOn = !p.enableBatesStamping;
                                            return {
                                                ...p,
                                                enableBatesStamping: nextOn,
                                                shrinkPageToFitSafeMargins: nextOn ? true : p.shrinkPageToFitSafeMargins,
                                            };
                                        })
                                    }
                                    className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.enableBatesStamping
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    {config.enableBatesStamping ? '✓ ' : ''}3. Sequential Bates Numbering
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={config.enableExhibitStickerPage1}
                                    onClick={() =>
                                        updateConfigWithHistory((p) => ({
                                            ...p,
                                            enableExhibitStickerPage1: !p.enableExhibitStickerPage1,
                                        }))
                                    }
                                    className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold border transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.enableExhibitStickerPage1
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    {config.enableExhibitStickerPage1 ? '✓ ' : ''}4. Page 1 Court Exhibit Sticker
                                </button>
                            </div>
                        </div>

                        {isLoaded && report.stampedFiles.length > 1 && (
                            <button
                                type="button"
                                disabled={isExporting || Boolean(exportBlockedReason)}
                                onClick={() => void handleDownloadBatchZip()}
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition motion-reduce:transition-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Archive className="w-3.5 h-3.5" />
                                <span>Download Batch .ZIP ({report.stampedFiles.length} PDFs)</span>
                            </button>
                        )}
                    </div>
                )}

                {/* Workbench Grid: Controls (Order 1 on mobile, Right 7 cols on desktop) + Live Page Preview (Order 2 on mobile, Left 5 cols on desktop) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    {/* Live Visual Page Preview Column (Left 5 cols on md+) */}
                    <div className="min-w-0 md:col-span-5 order-2 md:order-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <Eye className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>{uiMode === 'simple' ? 'Live Page Preview' : 'Live Page Stream Preview'}</span>
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 truncate max-w-[60%]">
                                {!isLoaded
                                    ? 'No PDF yet'
                                    : uiMode === 'simple'
                                        ? `${activePreviewPageRec?.fileName || files[0].fileName} (${report.totalInputPagesCount} ${report.totalInputPagesCount === 1 ? 'page' : 'pages'})`
                                        : `${activePreviewPageRec?.fileName || files[0].fileName} (${Math.round(
                                            activePreviewPageRec?.pageWidthPt || files[0].pageWidthPt || 612
                                        )}×${Math.round(
                                            activePreviewPageRec?.pageHeightPt || files[0].pageHeightPt || 792
                                        )} pt)`}
                            </span>
                        </div>

                        {!isLoaded ? (
                            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center space-y-2">
                                <FileText className="w-7 h-7 text-slate-400 mx-auto" />
                                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                    Your live page preview will appear here
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    Drop a PDF in the box above—or open Templates to load a sample document instantly.
                                </p>
                            </div>
                        ) : (
                            <div
                                className="space-y-3"
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setIsDragActive(true);
                                }}
                                onDragLeave={() => setIsDragActive(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDragActive(false);
                                    void handlePdfFilesSelected(e.dataTransfer.files);
                                }}
                            >
                                {/* Multi-PDF Batch Queue Manager (shown when >1 file or in Pro mode) */}
                                {(files.length > 1 || uiMode === 'pro') && (
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                            <span>Batch Queue ({files.length} {files.length === 1 ? 'File' : 'Files'})</span>
                                            <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">
                                                {uiMode === 'simple' ? 'Reorder files' : 'Reorder to adjust Bates sequence'}
                                            </span>
                                        </div>
                                        <ul className="space-y-1 max-h-36 overflow-y-auto">
                                            {files.map((f, fIdx) => {
                                                const sf = report.stampedFiles.find((s) => s.id === f.id);
                                                return (
                                                    <li
                                                        key={f.id}
                                                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-[11px]"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                                                {fIdx + 1}. {f.fileName}
                                                            </div>
                                                            <div className="text-[10px] font-mono text-slate-500">
                                                                {f.pageCount} pg • {Math.round(f.pageWidthPt)}×{Math.round(f.pageHeightPt)} pt
                                                                {sf && sf.firstBatesNumber !== '—'
                                                                    ? ` • ${sf.firstBatesNumber} → ${sf.lastBatesNumber}`
                                                                    : ''}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleMoveFile(fIdx, -1)}
                                                                disabled={fIdx === 0}
                                                                aria-label={`Move ${f.fileName} up in batch order`}
                                                                className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                            >
                                                                <ArrowUp className="w-3 h-3" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleMoveFile(fIdx, 1)}
                                                                disabled={fIdx === files.length - 1}
                                                                aria-label={`Move ${f.fileName} down in batch order`}
                                                                className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                            >
                                                                <ArrowDown className="w-3 h-3" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveFile(f.id)}
                                                                aria-label={`Remove ${f.fileName} from batch`}
                                                                className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] inline-flex items-center justify-center rounded border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                                            >
                                                                <Trash2 className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                )}

                                {report.pageBatesIndex.length > 1 && (
                                    <div className="flex items-center justify-between gap-1.5 w-full min-w-0">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    previewPageIndex: Math.max(0, (p.previewPageIndex || 0) - 1),
                                                }))
                                            }
                                            disabled={(config.previewPageIndex || 0) <= 0}
                                            aria-label="Previous preview page"
                                            className="shrink-0 inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                                            <span>Prev</span>
                                        </button>
                                        <select
                                            aria-label="Select preview page"
                                            value={Math.min(
                                                report.pageBatesIndex.length - 1,
                                                Math.max(0, config.previewPageIndex || 0)
                                            )}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    previewPageIndex: Number(e.target.value),
                                                }))
                                            }
                                            className="min-w-0 flex-1 w-0 max-w-full truncate min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-base sm:text-xs font-mono font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            {report.pageBatesIndex.map((pgRec, idx) => (
                                                <option key={pgRec.globalPageNumber} value={idx}>
                                                    Pg {pgRec.globalPageNumber}/{report.pageBatesIndex.length}
                                                    {config.enableBatesStamping && pgRec.assignedBatesId !== '—' ? ` (${pgRec.assignedBatesId})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    previewPageIndex: Math.min(
                                                        report.pageBatesIndex.length - 1,
                                                        (p.previewPageIndex || 0) + 1
                                                    ),
                                                }))
                                            }
                                            disabled={(config.previewPageIndex || 0) >= report.pageBatesIndex.length - 1}
                                            aria-label="Next preview page"
                                            className="shrink-0 inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            <span>Next</span>
                                            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                                        </button>
                                    </div>
                                )}

                                {(config.enableDigitalSignature || config.enableWatermark) && (
                                    <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
                                        <span className="font-bold text-slate-600 dark:text-slate-300">
                                            Interactive Placement:
                                        </span>
                                        <div className="flex flex-wrap items-center gap-1">
                                            {config.enableDigitalSignature && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActivePlacementTool((cur) => {
                                                            const next = cur === 'signature' ? 'none' : 'signature';
                                                            if (next === 'signature') setShowPlacementGuides(true);
                                                            return next;
                                                        });
                                                    }}
                                                    className={`px-2 py-1 rounded-md font-bold transition cursor-pointer ${
                                                        activePlacementTool === 'signature'
                                                            ? 'bg-emerald-600 text-white shadow-xs'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                                                    }`}
                                                >
                                                    {activePlacementTool === 'signature' ? 'Placing Signature ✓' : 'Place Signature'}
                                                </button>
                                            )}
                                            {config.enableWatermark && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActivePlacementTool((cur) => {
                                                            const next = cur === 'watermark' ? 'none' : 'watermark';
                                                            if (next === 'watermark') setShowPlacementGuides(true);
                                                            return next;
                                                        });
                                                    }}
                                                    className={`px-2 py-1 rounded-md font-bold transition cursor-pointer ${
                                                        activePlacementTool === 'watermark'
                                                            ? 'bg-violet-600 text-white shadow-xs'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-violet-950/50'
                                                    }`}
                                                >
                                                    {activePlacementTool === 'watermark' ? 'Placing Watermark ✓' : 'Place Watermark'}
                                                </button>
                                            )}
                                            {(activePlacementTool !== 'none' ||
                                                config.signaturePositionMode === 'CUSTOM' ||
                                                config.watermarkPositionMode === 'CUSTOM') && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (showPlacementGuides || activePlacementTool !== 'none') {
                                                            setActivePlacementTool('none');
                                                            setShowPlacementGuides(false);
                                                        } else {
                                                            setShowPlacementGuides(true);
                                                        }
                                                    }}
                                                    className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer ${
                                                        showPlacementGuides || activePlacementTool !== 'none'
                                                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600'
                                                            : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900/60'
                                                    }`}
                                                >
                                                    {showPlacementGuides || activePlacementTool !== 'none'
                                                        ? 'Done / Hide Box'
                                                        : 'Edit Position'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {config.enableDigitalSignature &&
                                    activePreviewPageRec &&
                                    !activePreviewPageRec.hasFullSignatureBox && (
                                        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200">
                                            <span className="font-semibold">
                                                Pg {activePreviewPageRec.pageNumberInFile} is not signed (
                                                {config.signaturePlacement === 'LAST_PAGE_ONLY'
                                                    ? 'Last Page Only'
                                                    : config.signaturePlacement === 'FIRST_PAGE_ONLY'
                                                        ? 'First Page Only'
                                                        : `Page ${config.signatureSpecificPageNumber || 1} Only`}
                                                ).
                                            </span>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {(() => {
                                                    const signedIdx = report.pageBatesIndex.findIndex((r) => r.hasFullSignatureBox);
                                                    if (signedIdx < 0) return null;
                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setConfig((p) => ({ ...p, previewPageIndex: signedIdx }))
                                                            }
                                                            className="px-2 py-0.5 rounded bg-amber-600 text-white font-bold hover:bg-amber-700 cursor-pointer"
                                                        >
                                                            Go to Signed Pg {report.pageBatesIndex[signedIdx].pageNumberInFile}
                                                        </button>
                                                    );
                                                })()}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const pgNum = Math.max(1, activePreviewPageRec.pageNumberInFile || 1);
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            signaturePlacement: 'SPECIFIC_PAGE',
                                                            signatureSpecificPageNumber: pgNum,
                                                        }));
                                                    }}
                                                    className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-100 font-bold hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer"
                                                >
                                                    Sign Pg {activePreviewPageRec.pageNumberInFile} Instead
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                <div className="flex flex-col items-center gap-1.5 bg-slate-200/70 dark:bg-slate-900 rounded-xl p-3 border border-slate-300/80 dark:border-slate-800">
                                    <div
                                        ref={previewSurfaceRef}
                                        onClick={handlePreviewSurfaceClick}
                                        className={`relative inline-block select-none ${
                                            activePlacementTool !== 'none' ? 'cursor-crosshair touch-none' : ''
                                        }`}
                                    >
                                        <img
                                            src={realPreviewDataUri || report.activePreviewPngDataUri}
                                            alt="Live Stamped PDF Page Preview"
                                            draggable={false}
                                            className="block w-52 sm:w-56 h-auto rounded shadow-md border border-slate-300 dark:border-slate-700 bg-white pointer-events-none select-none"
                                        />

                                        {/* Draggable & Resizable Signature Selection Overlay (shown only on signed pages) */}
                                        {config.enableDigitalSignature &&
                                            Boolean(activePreviewPageRec?.hasFullSignatureBox) &&
                                            overlaySigRect &&
                                            (activePlacementTool === 'signature' || (config.signaturePositionMode === 'CUSTOM' && showPlacementGuides)) && (
                                                <div
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-label="Drag to reposition signature block"
                                                    style={visualRectToCssPct(overlaySigRect)}
                                                    onPointerDown={(e) => handleOverlayPointerDown(e, 'signature', 'move')}
                                                    onPointerMove={handleOverlayPointerMove}
                                                    onPointerUp={handleOverlayPointerUp}
                                                    onPointerCancel={handleOverlayPointerUp}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={`absolute rounded border-2 transition-colors touch-none cursor-grab active:cursor-grabbing ${
                                                        activePlacementTool === 'signature'
                                                            ? 'border-emerald-600 bg-emerald-500/15 ring-2 ring-emerald-400/50 z-20'
                                                            : 'border-emerald-500/70 border-dashed bg-emerald-500/5 hover:bg-emerald-500/15 z-10'
                                                    }`}
                                                >
                                                    <span className="absolute -top-4 left-0 px-1 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold whitespace-nowrap pointer-events-none shadow-xs">
                                                        Sig {Math.round(((dragTransient?.target === 'signature' ? dragTransient.scale : config.signatureCustomScale) ?? 1) * 100)}%
                                                    </span>
                                                    {dragTransient?.target === 'signature' && (
                                                        <div className="w-full h-full flex items-center justify-center p-1 pointer-events-none overflow-hidden">
                                                            {config.signatureStyle === 'UPLOADED_WET_INK_PNG' && config.uploadedSignatureDataUri ? (
                                                                <img
                                                                    src={config.uploadedSignatureDataUri}
                                                                    alt=""
                                                                    className="max-w-full max-h-full object-contain opacity-90"
                                                                />
                                                            ) : config.signatureStyle === 'DRAWN_CURSIVE_VECTOR' && config.drawnSignaturePoints.length > 0 ? (
                                                                <svg viewBox="0 0 340 110" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
                                                                    {config.drawnSignaturePoints.map((st, sIdx) =>
                                                                        st.length === 1 ? (
                                                                            <circle key={sIdx} cx={st[0].x} cy={st[0].y} r={2.2} fill={padInkColor} />
                                                                        ) : (
                                                                            <polyline
                                                                                key={sIdx}
                                                                                fill="none"
                                                                                stroke={padInkColor}
                                                                                strokeWidth={2.5}
                                                                                strokeLinecap="round"
                                                                                strokeLinejoin="round"
                                                                                points={st.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                                                                            />
                                                                        )
                                                                    )}
                                                                </svg>
                                                            ) : (
                                                                <span className="text-[10px] italic font-serif font-bold text-slate-800 truncate px-1">
                                                                    {config.signerFullName.trim() || 'Signature'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                                                        <span
                                                            key={corner}
                                                            role="slider"
                                                            aria-label={`Resize signature from ${corner} corner`}
                                                            aria-valuemin={60}
                                                            aria-valuemax={160}
                                                            aria-valuenow={Math.round(((dragTransient?.target === 'signature' ? dragTransient.scale : config.signatureCustomScale) ?? 1) * 100)}
                                                            onPointerDown={(e) => handleOverlayPointerDown(e, 'signature', 'resize')}
                                                            onPointerMove={handleOverlayPointerMove}
                                                            onPointerUp={handleOverlayPointerUp}
                                                            onPointerCancel={handleOverlayPointerUp}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className={`absolute w-3 h-3 rounded-full bg-white border-2 border-emerald-600 shadow touch-none ${
                                                                corner === 'nw'
                                                                    ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                                                                    : corner === 'ne'
                                                                        ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                                                                        : corner === 'sw'
                                                                            ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                                                                            : '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                            )}

                                        {/* Draggable & Resizable Watermark Selection Overlay */}
                                        {config.enableWatermark &&
                                            overlayWmRect &&
                                            (activePlacementTool === 'watermark' || (config.watermarkPositionMode === 'CUSTOM' && showPlacementGuides)) && (
                                                <div
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-label="Drag to reposition watermark"
                                                    style={visualRectToCssPct(overlayWmRect)}
                                                    onPointerDown={(e) => handleOverlayPointerDown(e, 'watermark', 'move')}
                                                    onPointerMove={handleOverlayPointerMove}
                                                    onPointerUp={handleOverlayPointerUp}
                                                    onPointerCancel={handleOverlayPointerUp}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={`absolute rounded border-2 transition-colors touch-none cursor-grab active:cursor-grabbing ${
                                                        activePlacementTool === 'watermark'
                                                            ? 'border-violet-600 bg-violet-500/15 ring-2 ring-violet-400/50 z-20'
                                                            : 'border-violet-500/70 border-dashed bg-violet-500/5 hover:bg-violet-500/15 z-10'
                                                    }`}
                                                >
                                                    <span className="absolute -top-4 left-0 px-1 py-0.5 rounded bg-violet-600 text-white text-[9px] font-bold whitespace-nowrap pointer-events-none shadow-xs">
                                                        WM {dragTransient?.target === 'watermark' ? dragTransient.fontSizePt : config.watermarkFontSizePt}pt
                                                    </span>
                                                    {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                                                        <span
                                                            key={corner}
                                                            role="slider"
                                                            aria-label={`Resize watermark from ${corner} corner`}
                                                            aria-valuemin={10}
                                                            aria-valuemax={72}
                                                            aria-valuenow={dragTransient?.target === 'watermark' ? dragTransient.fontSizePt : config.watermarkFontSizePt}
                                                            onPointerDown={(e) => handleOverlayPointerDown(e, 'watermark', 'resize')}
                                                            onPointerMove={handleOverlayPointerMove}
                                                            onPointerUp={handleOverlayPointerUp}
                                                            onPointerCancel={handleOverlayPointerUp}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className={`absolute w-3 h-3 rounded-full bg-white border-2 border-violet-600 shadow touch-none ${
                                                                corner === 'nw'
                                                                    ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                                                                    : corner === 'ne'
                                                                        ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                                                                        : corner === 'sw'
                                                                            ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                                                                            : '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                    </div>
                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 text-center">
                                        {activePlacementTool !== 'none'
                                            ? `Click anywhere on page to place ${activePlacementTool}, drag box to move, or drag corners to resize.`
                                            : realPreviewMode === 'pdfjs'
                                                ? 'Rendered from actual stamped PDF page'
                                                : realPreviewMode === 'rendering'
                                                    ? 'Updating real page preview…'
                                                    : 'Layout-synced schematic preview'}
                                    </span>
                                </div>

                                {/* Live Stamp Telemetry Badges on Preview */}
                                <div className="space-y-1.5 text-[11px]">
                                    {(config.enableBatesStamping || uiMode === 'pro') && (
                                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                            <span className="font-semibold text-slate-500">
                                                Page #{activePreviewPageRec?.globalPageNumber || 1} Bates ID:
                                            </span>
                                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-right break-words">
                                                <span>{activePreviewPageRec?.assignedBatesId || '—'}</span>{' '}
                                                <span className="whitespace-nowrap">
                                                    ({uiMode === 'simple'
                                                        ? (BATES_POSITIONS.find((bp) => bp.id === config.batesPosition)?.label.replace(' (Standard)', '') || config.batesPosition)
                                                        : config.batesPosition})
                                                </span>
                                            </span>
                                        </div>
                                    )}
                                    {(config.enableDigitalSignature || config.enableExhibitStickerPage1 || uiMode === 'pro') && (
                                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                            <span className="font-semibold text-slate-500">
                                                {uiMode === 'simple' ? 'This Page:' : 'Exhibit & Execution:'}
                                            </span>
                                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400 break-all">
                                                {activePreviewPageRec?.exhibitLabelApplied && activePreviewPageRec.exhibitLabelApplied !== '—'
                                                    ? activePreviewPageRec.exhibitLabelApplied
                                                    : activePreviewPageRec?.hasFullSignatureBox
                                                        ? 'Full Signature + Seal'
                                                        : activePreviewPageRec?.hasInitialsStamp
                                                            ? `Initialed (${config.signerInitials.trim() || config.signerFullName.trim().slice(0, 2).toUpperCase() || 'SIGN'})`
                                                            : 'Standard Page'}
                                            </span>
                                        </div>
                                    )}
                                    {(config.enableWatermark || uiMode === 'pro') && (
                                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                            <span className="font-semibold text-slate-500">Watermark:</span>
                                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                                {config.enableWatermark
                                                    ? `${config.watermarkOpacityPercent}% • ${config.watermarkRotationDeg}° (${config.watermarkLayer === 'UNDERLAY_BEHIND_TEXT'
                                                        ? uiMode === 'simple' ? 'Behind text' : 'Underlay'
                                                        : uiMode === 'simple' ? 'On top of text' : 'Overlay'
                                                    })`
                                                    : 'Off'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right 7 cols on md+ (Order 1 on mobile): REORDERED COLLAPSIBLE CARDS (1. Signature -> 2. Watermark -> 3. Bates) */}
                    <div className="min-w-0 md:col-span-7 order-1 md:order-2 space-y-4">
                        {/* ================================================================
                CARD 1: DIGITAL SIGNATURE (FIRST!) WITH INLINE SIGNATURE PAD
                ================================================================ */}
                        {showCardSignature && (
                            <div
                                className={`rounded-xl border transition motion-reduce:transition-none text-xs ${config.enableDigitalSignature
                                    ? 'border-emerald-200 dark:border-emerald-900/70 bg-white dark:bg-slate-900 p-4 space-y-3.5'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 py-3'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <FileSignature className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <div className="min-w-0">
                                            <span className="font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                                                {uiMode === 'simple'
                                                    ? '1. Digital Signature'
                                                    : '1. Digital Signature, Page Initials & SHA-256 Audit Certificate'}
                                            </span>
                                            {!config.enableDigitalSignature && (
                                                <span className="text-[11px] text-slate-500">Off — toggle on to sign this PDF</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={config.enableDigitalSignature}
                                        aria-label="Enable Digital Signature"
                                        onClick={() =>
                                            updateConfigWithHistory((p) => ({
                                                ...p,
                                                enableDigitalSignature: !p.enableDigitalSignature,
                                            }))
                                        }
                                        className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[32px] px-2.5 rounded-full text-xs font-bold border transition motion-reduce:transition-none cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${config.enableDigitalSignature
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                            }`}
                                    >
                                        <span>{config.enableDigitalSignature ? 'ON' : 'OFF'}</span>
                                    </button>
                                </div>

                                {config.enableDigitalSignature && (
                                    <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                                        {/* Signer Full Name (always first!) */}
                                        <div className={`grid grid-cols-1 ${uiMode === 'pro' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5`}>
                                            <div>
                                                <label htmlFor="kivaro-pdf-field-7" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    Your Full Name
                                                </label>
                                                <input
                                                    id="kivaro-pdf-field-7"
                                                    type="text"
                                                    value={config.signerFullName}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, signerFullName: e.target.value }), 600)}
                                                    placeholder="e.g. Elena Vance"
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                />
                                            </div>
                                            {uiMode === 'simple' && (
                                                <div>
                                                    <label htmlFor="kivaro-pdf-field-11" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Where to Place Signature
                                                    </label>
                                                    <select
                                                        id="kivaro-pdf-field-11"
                                                        value={config.signaturePlacement}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                signaturePlacement: e.target.value as SignaturePagePlacement,
                                                                signatureSpecificPageNumber:
                                                                    e.target.value === 'SPECIFIC_PAGE'
                                                                        ? Math.max(1, p.signatureSpecificPageNumber || (activePreviewPageRec?.pageNumberInFile || 1))
                                                                        : p.signatureSpecificPageNumber,
                                                            }))
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        <option value="LAST_PAGE_ONLY">Last Page Only</option>
                                                        <option value="FIRST_PAGE_ONLY">First Page Only</option>
                                                        <option value="ALL_PAGES">Every Page</option>
                                                        <option value="SPECIFIC_PAGE">Specific Page (Per PDF)</option>
                                                    </select>
                                                </div>
                                            )}
                                            {uiMode === 'simple' && activePresetId === 'compliance_defect_linter_demo' && (
                                                <div className="sm:col-span-2">
                                                    <label htmlFor="kivaro-pdf-field-9-simple" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Signing Location {config.signingLocation.trim() ? '' : '(Required for 100/100 Compliance)'}
                                                    </label>
                                                    <input
                                                        id="kivaro-pdf-field-9-simple"
                                                        type="text"
                                                        value={config.signingLocation}
                                                        onChange={(e) => {
                                                            const nextLoc = e.target.value;
                                                            updateConfigWithHistory((p) => ({ ...p, signingLocation: nextLoc }), 600);
                                                            if (nextLoc.trim() && errorNotice?.includes('Signing Location')) {
                                                                setErrorNotice(null);
                                                            }
                                                        }}
                                                        placeholder="e.g. New York, NY"
                                                        className={`w-full rounded-lg border px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${!config.signingLocation.trim()
                                                            ? 'border-amber-400 dark:border-amber-600 bg-amber-50/60 dark:bg-amber-950/30'
                                                            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                                                            }`}
                                                    />
                                                </div>
                                            )}
                                            {uiMode === 'pro' && (
                                                <>
                                                    <div>
                                                        <label htmlFor="kivaro-pdf-field-8" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Signing Reason (<code>/Reason</code>)
                                                        </label>
                                                        <input
                                                            id="kivaro-pdf-field-8"
                                                            type="text"
                                                            value={config.signingReason}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, signingReason: e.target.value }), 600)}
                                                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="kivaro-pdf-field-9" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Jurisdiction / Location (<code>/Location</code>)
                                                        </label>
                                                        <input
                                                            id="kivaro-pdf-field-9"
                                                            type="text"
                                                            value={config.signingLocation}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, signingLocation: e.target.value }), 600)}
                                                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-2">
                                                        <label htmlFor="kivaro-pdf-field-seal-secret" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Seal Secret (Optional HMAC-SHA256)
                                                        </label>
                                                        <input
                                                            id="kivaro-pdf-field-seal-secret"
                                                            type="password"
                                                            autoComplete="off"
                                                            placeholder="Leave blank for standard SHA-256 integrity seal"
                                                            value={config.signingSecretPassphrase}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, signingSecretPassphrase: e.target.value }), 600)}
                                                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                            Optional: appends an HMAC-SHA256 tag over the <code>/ByteRange</code> digest that can only be verified with this secret.
                                                        </p>
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* INLINE SIGNATURE PAD (Draw / Type / Upload Photo) — Directly below Signer Name! */}
                                        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/70 bg-slate-50/80 dark:bg-slate-950/60 p-3 space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div
                                                    role="group"
                                                    aria-label="Signature input method"
                                                    className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5"
                                                >
                                                    {(
                                                        [
                                                            { id: 'draw' as const, label: 'Draw' },
                                                            { id: 'type' as const, label: 'Type' },
                                                            { id: 'upload' as const, label: 'Upload Photo' },
                                                        ] as const
                                                    ).map((mode) => (
                                                        <button
                                                            key={mode.id}
                                                            type="button"
                                                            aria-pressed={sigInputMode === mode.id}
                                                            onClick={() => {
                                                                setSigInputMode(mode.id);
                                                                if (mode.id === 'draw') {
                                                                    updateConfigWithHistory((p) => ({ ...p, signatureStyle: 'DRAWN_CURSIVE_VECTOR' }));
                                                                } else if (mode.id === 'type') {
                                                                    updateConfigWithHistory((p) => ({
                                                                        ...p,
                                                                        signatureStyle:
                                                                            p.signatureStyle === 'CORPORATE_ROUND_SEAL'
                                                                                ? 'CORPORATE_ROUND_SEAL'
                                                                                : 'TYPOGRAPHIC_EXECUTIVE',
                                                                    }));
                                                                } else if (mode.id === 'upload') {
                                                                    updateConfigWithHistory((p) => ({ ...p, signatureStyle: 'UPLOADED_WET_INK_PNG' }));
                                                                }
                                                            }}
                                                            className={`min-h-[44px] sm:min-h-[28px] px-2.5 py-1 rounded-md text-xs font-bold transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${sigInputMode === mode.id
                                                                ? 'bg-indigo-600 text-white'
                                                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                                                }`}
                                                        >
                                                            {mode.label}
                                                        </button>
                                                    ))}
                                                </div>

                                                {sigInputMode === 'draw' && (
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="inline-flex items-center gap-1" role="group" aria-label="Ink color">
                                                            {(
                                                                [
                                                                    { hex: '#1e3a8a', label: 'Navy', preset: 'NAVY_BLUE' as StampColorPreset },
                                                                    { hex: '#0f172a', label: 'Black', preset: 'JET_BLACK' as StampColorPreset },
                                                                    { hex: '#991b1b', label: 'Crimson', preset: 'CRIMSON_RED' as StampColorPreset },
                                                                ] as const
                                                            ).map((ink) => (
                                                                <button
                                                                    key={ink.hex}
                                                                    type="button"
                                                                    aria-label={`${ink.label} ink`}
                                                                    aria-pressed={padInkColor === ink.hex}
                                                                    onClick={() => {
                                                                        setPadInkColor(ink.hex);
                                                                        redrawSignaturePad(config.drawnSignaturePoints, ink.hex);
                                                                        updateConfigWithHistory((prev) => ({ ...prev, signatureColor: ink.preset }));
                                                                    }}
                                                                    className="min-h-[44px] min-w-[44px] sm:min-h-[26px] sm:min-w-[26px] inline-flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                                >
                                                                    <span
                                                                        style={{ backgroundColor: ink.hex }}
                                                                        className={`w-4 h-4 rounded-full border-2 block ${padInkColor === ink.hex
                                                                            ? 'border-indigo-500 scale-110'
                                                                            : 'border-white dark:border-slate-700'
                                                                            }`}
                                                                    />
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={handleUndoLastStroke}
                                                            disabled={config.drawnSignaturePoints.length === 0}
                                                            className="min-h-[44px] sm:min-h-[26px] px-2 text-slate-600 dark:text-slate-300 hover:underline font-semibold disabled:opacity-40 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        >
                                                            Undo
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={handleClearSignaturePad}
                                                            className="min-h-[44px] sm:min-h-[26px] px-2 text-rose-600 hover:underline font-semibold cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                                        >
                                                            Clear
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {sigInputMode === 'draw' && (
                                                <div className="space-y-1.5">
                                                    <canvas
                                                        ref={inlineSigCanvasRef}
                                                        width={340}
                                                        height={110}
                                                        aria-label="Draw your signature here"
                                                        onPointerDown={handlePadPointerDown}
                                                        onPointerMove={handlePadPointerMove}
                                                        onPointerUp={handlePadPointerUp}
                                                        onPointerCancel={handlePadPointerUp}
                                                        className="w-full max-w-[340px] aspect-[340/110] h-auto rounded-xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-white cursor-crosshair touch-none"
                                                    />
                                                    <p className="text-[11px] text-slate-500">
                                                        Sign inside the box with your mouse, trackpad, or finger.
                                                    </p>
                                                </div>
                                            )}

                                            {sigInputMode === 'type' && (
                                                <div className="space-y-2.5">
                                                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-5 text-center">
                                                        <div
                                                            style={{ color: padInkColor }}
                                                            className="text-2xl italic font-serif tracking-wide truncate"
                                                        >
                                                            {config.signerFullName.trim() || 'Your Signature'}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            aria-pressed={config.signatureStyle === 'TYPOGRAPHIC_EXECUTIVE'}
                                                            onClick={() => updateConfigWithHistory((p) => ({ ...p, signatureStyle: 'TYPOGRAPHIC_EXECUTIVE' }))}
                                                            className={`min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.signatureStyle === 'TYPOGRAPHIC_EXECUTIVE'
                                                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                                                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                                                                }`}
                                                        >
                                                            Executive Script
                                                        </button>
                                                        <button
                                                            type="button"
                                                            aria-pressed={config.signatureStyle === 'CORPORATE_ROUND_SEAL'}
                                                            onClick={() => updateConfigWithHistory((p) => ({ ...p, signatureStyle: 'CORPORATE_ROUND_SEAL' }))}
                                                            className={`min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.signatureStyle === 'CORPORATE_ROUND_SEAL'
                                                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                                                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                                                                }`}
                                                        >
                                                            Official Round Seal
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {sigInputMode === 'upload' && (
                                                <div className="space-y-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => sigImgInputRef.current?.click()}
                                                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        <Upload className="w-3.5 h-3.5" />
                                                        <span>Upload Signature Photo (Auto-Removes White Paper)</span>
                                                    </button>
                                                    {config.uploadedSignatureDataUri && (
                                                        <div className="flex items-center gap-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 p-2">
                                                            <img
                                                                src={config.uploadedSignatureDataUri}
                                                                alt="Uploaded signature preview"
                                                                className="h-12 w-auto object-contain rounded bg-slate-50"
                                                            />
                                                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                                                ✓ Signature image ready
                                                                {wetInkRemovedPixels > 0 ? ` (${wetInkRemovedPixels.toLocaleString()} white pixels removed)` : ''}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Signature Options Row (Plain English + Tooltips in Simple mode, Technical in Pro mode) */}
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                <input
                                                    type="checkbox"
                                                    checked={config.initialAllPages}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, initialAllPages: e.target.checked }), 600)}
                                                    className="rounded accent-emerald-600"
                                                />
                                                <span>{config.signerInitials.trim() ? `Initial Pages (${config.signerInitials.trim()})` : 'Initial Every Page'}</span>
                                            </label>
                                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(config.showSignatureBoxAndMetadata)}
                                                    onChange={(e) =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            showSignatureBoxAndMetadata: e.target.checked,
                                                        }))
                                                    }
                                                    className="rounded accent-emerald-600"
                                                />
                                                <span>
                                                    {uiMode === 'simple'
                                                        ? 'Show Box & Timestamp/Hash'
                                                        : 'Stamp Box & UTC/SHA-256'}
                                                </span>
                                            </label>
                                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                <input
                                                    type="checkbox"
                                                    checked={config.appendAuditCertificatePage}
                                                    onChange={(e) =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            appendAuditCertificatePage: e.target.checked,
                                                        }))
                                                    }
                                                    className="rounded accent-emerald-600"
                                                />
                                                <span>{uiMode === 'simple' ? 'Add Verification Page' : 'Audit Cert Page'}</span>
                                            </label>
                                            <span className="inline-flex items-center gap-0.5">
                                                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                    <input
                                                        type="checkbox"
                                                        checked={config.flattenFormFieldsAndAnnotations}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                flattenFormFieldsAndAnnotations: e.target.checked,
                                                            }))
                                                        }
                                                        className="rounded accent-emerald-600"
                                                    />
                                                    <span>{uiMode === 'simple' ? 'Lock form fields' : 'Flatten AcroForm'}</span>
                                                </label>
                                                <InfoTooltip
                                                    label="Lock form fields"
                                                    term="AcroForm flatten"
                                                    align="right"
                                                    description="Locks interactive form inputs and annotations so values cannot be edited after you sign."
                                                />
                                            </span>
                                            <span className="inline-flex items-center gap-0.5">
                                                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                    <input
                                                        type="checkbox"
                                                        checked={config.scrubDocumentInfoMetadata}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                scrubDocumentInfoMetadata: e.target.checked,
                                                            }))
                                                        }
                                                        className="rounded accent-emerald-600"
                                                    />
                                                    <span>{uiMode === 'simple' ? 'Remove hidden document info' : 'Scrub /Info'}</span>
                                                </label>
                                                <InfoTooltip
                                                    label="Remove hidden document info"
                                                    term="Scrub /Info"
                                                    align="right"
                                                    description="Strips hidden PDF author, software, and edit-history metadata before saving."
                                                />
                                            </span>
                                        </div>

                                        {/* Custom Signature Position & Specific Page Controls (Simple + Pro) */}
                                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-2.5 space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                                    Signature Position on Page
                                                </span>
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={handleResetSignaturePlacement}
                                                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                                                            (config.signaturePositionMode || 'AUTO') === 'AUTO'
                                                                ? 'bg-emerald-600 text-white'
                                                                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        Auto (Bottom-Right)
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setActivePlacementTool('signature');
                                                            if (config.signaturePositionMode !== 'CUSTOM') {
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    signaturePositionMode: 'CUSTOM',
                                                                    signatureCustomXRatio: p.signatureCustomXRatio ?? 0.78,
                                                                    signatureCustomYRatio: p.signatureCustomYRatio ?? 0.88,
                                                                    signatureCustomScale: p.signatureCustomScale ?? 1.0,
                                                                }));
                                                            }
                                                        }}
                                                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                                                            config.signaturePositionMode === 'CUSTOM'
                                                                ? 'bg-emerald-600 text-white'
                                                                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        Custom (Click / Drag)
                                                    </button>
                                                    {config.signaturePositionMode === 'CUSTOM' && (
                                                        <button
                                                            type="button"
                                                            onClick={handleResetSignaturePlacement}
                                                            className="px-2 py-1 rounded-md font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                                                        >
                                                            Reset
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {config.signaturePlacement === 'SPECIFIC_PAGE' && (
                                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                    <label htmlFor="kivaro-sig-specific-page" className="font-semibold text-slate-600 dark:text-slate-400">
                                                        Sign Page # (1–{activeFileMaxPages}, per PDF):
                                                    </label>
                                                    <input
                                                        id="kivaro-sig-specific-page"
                                                        type="number"
                                                        min={1}
                                                        max={Math.max(1, activeFileMaxPages)}
                                                        value={config.signatureSpecificPageNumber || 1}
                                                        onChange={(e) => {
                                                            const val = Math.max(1, Math.min(Math.max(1, activeFileMaxPages), Math.round(Number(e.target.value) || 1)));
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                signatureSpecificPageNumber: val,
                                                            }));
                                                        }}
                                                        className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono text-base sm:text-xs min-h-[40px] sm:min-h-[30px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                                    />
                                                </div>
                                            )}

                                            {config.signaturePositionMode === 'CUSTOM' && uiMode === 'pro' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                                                    <div>
                                                        <label htmlFor="kivaro-sig-x" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            X Position ({Math.round((config.signatureCustomXRatio ?? 0.78) * 100)}%)
                                                        </label>
                                                        <input
                                                            id="kivaro-sig-x"
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            value={Math.round((config.signatureCustomXRatio ?? 0.78) * 100)}
                                                            onChange={(e) =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    signaturePositionMode: 'CUSTOM',
                                                                    signatureCustomXRatio: Number((Number(e.target.value) / 100).toFixed(4)),
                                                                }), 400)
                                                            }
                                                            className="w-full accent-emerald-600 cursor-pointer"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="kivaro-sig-y" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Y Position ({Math.round((config.signatureCustomYRatio ?? 0.88) * 100)}%)
                                                        </label>
                                                        <input
                                                            id="kivaro-sig-y"
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            value={Math.round((config.signatureCustomYRatio ?? 0.88) * 100)}
                                                            onChange={(e) =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    signaturePositionMode: 'CUSTOM',
                                                                    signatureCustomYRatio: Number((Number(e.target.value) / 100).toFixed(4)),
                                                                }), 400)
                                                            }
                                                            className="w-full accent-emerald-600 cursor-pointer"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="kivaro-sig-scale" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Size ({Math.round((config.signatureCustomScale ?? 1) * 100)}%)
                                                        </label>
                                                        <input
                                                            id="kivaro-sig-scale"
                                                            type="range"
                                                            min={60}
                                                            max={160}
                                                            value={Math.round((config.signatureCustomScale ?? 1) * 100)}
                                                            onChange={(e) =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    signaturePositionMode: 'CUSTOM',
                                                                    signatureCustomScale: Number((Number(e.target.value) / 100).toFixed(2)),
                                                                }), 400)
                                                            }
                                                            className="w-full accent-emerald-600 cursor-pointer"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Pro-only Signature Fine-Tuning Row */}
                                        {uiMode === 'pro' && (
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                <div>
                                                    <label htmlFor="kivaro-pdf-field-10" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Visual Signature &amp; Seal Style
                                                    </label>
                                                    <select
                                                        id="kivaro-pdf-field-10"
                                                        value={config.signatureStyle}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                signatureStyle: e.target.value as SignatureVisualStyle,
                                                            }))
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        <option value="DRAWN_CURSIVE_VECTOR">Cursive (Drawn)</option>
                                                        <option value="CORPORATE_ROUND_SEAL">Round Seal</option>
                                                        <option value="TYPOGRAPHIC_EXECUTIVE">Executive Script</option>
                                                        <option value="UPLOADED_WET_INK_PNG">Uploaded PNG</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label htmlFor="kivaro-pdf-field-11" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Full Signature Page Placement
                                                    </label>
                                                    <select
                                                        id="kivaro-pdf-field-11"
                                                        value={config.signaturePlacement}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                signaturePlacement: e.target.value as SignaturePagePlacement,
                                                                signatureSpecificPageNumber:
                                                                    e.target.value === 'SPECIFIC_PAGE'
                                                                        ? Math.max(1, p.signatureSpecificPageNumber || (activePreviewPageRec?.pageNumberInFile || 1))
                                                                        : p.signatureSpecificPageNumber,
                                                            }))
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        <option value="LAST_PAGE_ONLY">Last Page Only</option>
                                                        <option value="FIRST_PAGE_ONLY">First Page Only</option>
                                                        <option value="ALL_PAGES">Every Page</option>
                                                        <option value="SPECIFIC_PAGE">Specific Page (Per PDF)</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label htmlFor="kivaro-sig-color" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Stamp Ink Color &amp; Initials
                                                    </label>
                                                    <div className="flex gap-1.5">
                                                        <select
                                                            id="kivaro-sig-color"
                                                            aria-label="Signature stamp ink color"
                                                            value={config.signatureColor}
                                                            onChange={(e) => {
                                                                const col = e.target.value as StampColorPreset;
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    signatureColor: col,
                                                                }));
                                                            }}
                                                            className="w-2/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        >
                                                            {STAMP_COLORS.map((sc) => (
                                                                <option key={sc.id} value={sc.id}>
                                                                    {sc.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <input
                                                            type="text"
                                                            maxLength={5}
                                                            aria-label="Signer initials"
                                                            value={config.signerInitials}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, signerInitials: e.target.value }), 600)}
                                                            placeholder="EV"
                                                            title="Signer Initials for Intermediate Pages"
                                                            className="w-1/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-center text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ================================================================
                CARD 2: WATERMARK (SECOND!) — COLLAPSES WHEN OFF
                ================================================================ */}
                        {showCardWatermark && (
                            <div
                                className={`rounded-xl border transition motion-reduce:transition-none text-xs ${config.enableWatermark
                                    ? 'border-violet-200 dark:border-violet-900/70 bg-white dark:bg-slate-900 p-4 space-y-3'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 py-3'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Layers className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                                        <div className="min-w-0">
                                            <span className="font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
                                                {uiMode === 'simple'
                                                    ? '2. Watermark'
                                                    : '2. Multi-Layer Watermark (Underlay vs. Overlay & Dynamic Macros)'}
                                            </span>
                                            {!config.enableWatermark && (
                                                <span className="text-[11px] text-slate-500">Off — toggle on to stamp a watermark</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={config.enableWatermark}
                                        aria-label="Enable Watermark"
                                        onClick={() => updateConfigWithHistory((p) => ({ ...p, enableWatermark: !p.enableWatermark }))}
                                        className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[32px] px-2.5 rounded-full text-xs font-bold border transition motion-reduce:transition-none cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${config.enableWatermark
                                            ? 'bg-violet-600 text-white border-violet-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                            }`}
                                    >
                                        <span>{config.enableWatermark ? 'ON' : 'OFF'}</span>
                                    </button>
                                </div>

                                {config.enableWatermark && (
                                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                                        {uiMode === 'pro' && (
                                            <div className="flex flex-wrap gap-1">
                                                {(['{{RECIPIENT}}', '{{BATES}}', '{{DATE}}', '{{PAGE}}', '{{SHA256_8}}'] as const).map(
                                                    (macro) => (
                                                        <button
                                                            key={macro}
                                                            type="button"
                                                            onClick={() =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    watermarkText: p.watermarkText.trim()
                                                                        ? `${p.watermarkText.trim()} • ${macro}`
                                                                        : macro,
                                                                }))
                                                            }
                                                            className="min-h-[44px] sm:min-h-[26px] px-2.5 sm:px-1.5 py-1 sm:py-0.5 rounded bg-violet-100 dark:bg-violet-950 hover:bg-violet-200 dark:hover:bg-violet-900 text-violet-800 dark:text-violet-300 font-mono text-[10px] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        >
                                                            +{macro}
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div>
                                                <label htmlFor="kivaro-pdf-field-3" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    {uiMode === 'simple' ? 'Watermark Text' : 'Watermark Template (Supports Dynamic Macros)'}
                                                </label>
                                                <input
                                                    id="kivaro-pdf-field-3"
                                                    type="text"
                                                    value={config.watermarkText}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, watermarkText: e.target.value }), 600)}
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="kivaro-pdf-field-4" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    {uiMode === 'simple' ? (
                                                        'Recipient Name (Optional)'
                                                    ) : (
                                                        <>Data-Room Recipient (<code>{'{{RECIPIENT}}'}</code>)</>
                                                    )}
                                                </label>
                                                <input
                                                    id="kivaro-pdf-field-4"
                                                    type="text"
                                                    value={config.watermarkRecipientName}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, watermarkRecipientName: e.target.value }), 600)}
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                            <div>
                                                <label htmlFor="kivaro-pdf-field-5" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    {uiMode === 'simple' ? 'Pattern' : 'Grid Layout Mode'}
                                                </label>
                                                <select
                                                    id="kivaro-pdf-field-5"
                                                    value={config.watermarkLayout}
                                                    onChange={(e) =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            watermarkLayout: e.target.value as WatermarkLayoutMode,
                                                            watermarkPositionMode: 'PRESET',
                                                        }))
                                                    }
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                >
                                                    <option value="TILED_DIAGONAL_GRID">Repeating Diagonal Grid</option>
                                                    <option value="SINGLE_CENTER">Single Diagonal</option>
                                                    <option value="SINGLE_TOP_BANNER">Top Header Banner</option>
                                                </select>
                                            </div>

                                            <div>
                                                <div className="flex items-center gap-0.5 mb-1">
                                                    <label htmlFor="kivaro-pdf-field-6" className="font-semibold text-slate-600 dark:text-slate-400">
                                                        {uiMode === 'simple' ? 'Layer Position' : 'Z-Order Layer (PDF Stream)'}
                                                    </label>
                                                    <InfoTooltip
                                                        label="Watermark layer"
                                                        term="Z-Order underlay/overlay"
                                                        description="Behind text (Underlay) keeps your document readable; On top of text (Overlay) places the stamp above page content."
                                                    />
                                                </div>
                                                <select
                                                    id="kivaro-pdf-field-6"
                                                    value={config.watermarkLayer}
                                                    onChange={(e) =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            watermarkLayer: e.target.value as WatermarkLayerPosition,
                                                        }))
                                                    }
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                >
                                                    <option value="UNDERLAY_BEHIND_TEXT">
                                                        {uiMode === 'simple' ? 'Behind Text' : 'Underlay (Behind)'}
                                                    </option>
                                                    <option value="OVERLAY_OVER_TEXT">
                                                        {uiMode === 'simple' ? 'Over Text' : 'Overlay (Over)'}
                                                    </option>
                                                </select>
                                            </div>

                                            <div>
                                                <label htmlFor="kivaro-wm-opacity" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    Opacity ({config.watermarkOpacityPercent}%) &amp; Angle ({config.watermarkRotationDeg}°)
                                                </label>
                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="range"
                                                        min={5}
                                                        max={95}
                                                        value={config.watermarkOpacityPercent}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                watermarkOpacityPercent: Number(e.target.value) || 22,
                                                            }))
                                                        }
                                                        id="kivaro-wm-opacity"
                                                        aria-label="Watermark opacity percentage"
                                                        title="Watermark opacity (%)"
                                                        className="w-3/5 accent-violet-600 cursor-pointer"
                                                    />
                                                    <input
                                                        type="number"
                                                        min={-90}
                                                        max={90}
                                                        aria-label="Watermark rotation degrees"
                                                        value={config.watermarkRotationDeg}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                watermarkRotationDeg: Math.max(-90, Math.min(90, Number(e.target.value) || 0)),
                                                            }))
                                                        }
                                                        title="Watermark rotation angle (-90° to +90°)"
                                                        className="w-2/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 font-mono text-center text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Custom Watermark Position (Simple + Pro; preserves all preset layouts) */}
                                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-2.5 space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                                    Watermark Position
                                                </span>
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={handleResetWatermarkPlacement}
                                                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                                                            (config.watermarkPositionMode || 'PRESET') === 'PRESET'
                                                                ? 'bg-violet-600 text-white'
                                                                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        Preset Layout
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setActivePlacementTool('watermark');
                                                            if (config.watermarkPositionMode !== 'CUSTOM') {
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    watermarkPositionMode: 'CUSTOM',
                                                                    watermarkCustomXRatio: p.watermarkCustomXRatio ?? 0.5,
                                                                    watermarkCustomYRatio: p.watermarkCustomYRatio ?? 0.5,
                                                                }));
                                                            }
                                                        }}
                                                        className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                                                            config.watermarkPositionMode === 'CUSTOM'
                                                                ? 'bg-violet-600 text-white'
                                                                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                                        }`}
                                                    >
                                                        Custom Point (Click / Drag)
                                                    </button>
                                                    {config.watermarkPositionMode === 'CUSTOM' && (
                                                        <button
                                                            type="button"
                                                            onClick={handleResetWatermarkPlacement}
                                                            className="px-2 py-1 rounded-md font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                                                        >
                                                            Reset
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            {config.watermarkPositionMode === 'CUSTOM' && uiMode === 'pro' && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                                    <div>
                                                        <label htmlFor="kivaro-wm-x" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Watermark X ({Math.round((config.watermarkCustomXRatio ?? 0.5) * 100)}%)
                                                        </label>
                                                        <input
                                                            id="kivaro-wm-x"
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            value={Math.round((config.watermarkCustomXRatio ?? 0.5) * 100)}
                                                            onChange={(e) =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    watermarkPositionMode: 'CUSTOM',
                                                                    watermarkCustomXRatio: Number((Number(e.target.value) / 100).toFixed(4)),
                                                                }), 400)
                                                            }
                                                            className="w-full accent-violet-600 cursor-pointer"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="kivaro-wm-y" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                            Watermark Y ({Math.round((config.watermarkCustomYRatio ?? 0.5) * 100)}%)
                                                        </label>
                                                        <input
                                                            id="kivaro-wm-y"
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            value={Math.round((config.watermarkCustomYRatio ?? 0.5) * 100)}
                                                            onChange={(e) =>
                                                                updateConfigWithHistory((p) => ({
                                                                    ...p,
                                                                    watermarkPositionMode: 'CUSTOM',
                                                                    watermarkCustomYRatio: Number((Number(e.target.value) / 100).toFixed(4)),
                                                                }), 400)
                                                            }
                                                            className="w-full accent-violet-600 cursor-pointer"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {uiMode === 'pro' && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <div>
                                                    <label htmlFor="kivaro-wm-fontsize" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Watermark Font Size ({config.watermarkFontSizePt} pt)
                                                    </label>
                                                    <input
                                                        id="kivaro-wm-fontsize"
                                                        type="range"
                                                        min={10}
                                                        max={72}
                                                        value={config.watermarkFontSizePt}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                watermarkFontSizePt: Math.max(10, Math.min(72, Number(e.target.value) || 24)),
                                                            }))
                                                        }
                                                        aria-label="Watermark font size in points"
                                                        className="w-full accent-violet-600 cursor-pointer"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="kivaro-wm-color" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Watermark Color
                                                    </label>
                                                    <select
                                                        id="kivaro-wm-color"
                                                        aria-label="Watermark color"
                                                        value={config.watermarkColor}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                watermarkColor: e.target.value as StampColorPreset,
                                                            }))
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        {STAMP_COLORS.map((sc) => (
                                                            <option key={sc.id} value={sc.id}>
                                                                {sc.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ================================================================
                CARD 3: BATES NUMBERING & EXHIBIT STICKER (THIRD!) — COLLAPSES WHEN OFF
                ================================================================ */}
                        {showCardBates && (
                            <div
                                className={`rounded-xl border transition motion-reduce:transition-none text-xs ${config.enableBatesStamping || config.enableExhibitStickerPage1
                                    ? 'border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-slate-900 p-4 space-y-3'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 py-3'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Stamp className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                        <div className="min-w-0">
                                            <span className="font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                                                {uiMode === 'simple'
                                                    ? '3. Page Numbering (Bates) & Exhibit Sticker'
                                                    : '3. Legal Bates Numbering, Shrink-to-Fit & Court Exhibit Sticker'}
                                            </span>
                                            {!config.enableBatesStamping && !config.enableExhibitStickerPage1 && (
                                                <span className="text-[11px] text-slate-500">Off — toggle on to number pages or add an Exhibit sticker</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={config.enableBatesStamping || config.enableExhibitStickerPage1}
                                        aria-label="Enable Bates Page Numbering"
                                        onClick={() =>
                                            updateConfigWithHistory((p) => {
                                                const nextOn = !(p.enableBatesStamping || p.enableExhibitStickerPage1);
                                                return {
                                                    ...p,
                                                    enableBatesStamping: nextOn,
                                                    shrinkPageToFitSafeMargins: nextOn ? true : p.shrinkPageToFitSafeMargins,
                                                    enableExhibitStickerPage1: nextOn ? p.enableExhibitStickerPage1 : false,
                                                };
                                            })
                                        }
                                        className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[32px] px-2.5 rounded-full text-xs font-bold border transition motion-reduce:transition-none cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${config.enableBatesStamping || config.enableExhibitStickerPage1
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                            }`}
                                    >
                                        <span>{config.enableBatesStamping || config.enableExhibitStickerPage1 ? 'ON' : 'OFF'}</span>
                                    </button>
                                </div>

                                {(config.enableBatesStamping || config.enableExhibitStickerPage1) && (
                                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                            <span className="inline-flex items-center gap-0.5">
                                                <label className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                    <input
                                                        type="checkbox"
                                                        checked={config.shrinkPageToFitSafeMargins}
                                                        onChange={(e) => updateConfigWithHistory((p) => ({ ...p, shrinkPageToFitSafeMargins: e.target.checked }), 600)}
                                                        className="rounded accent-emerald-600"
                                                    />
                                                    <span>
                                                        {uiMode === 'simple'
                                                            ? 'Keep stamps from covering text'
                                                            : 'Shrink Page 94% (Margin Safe)'}
                                                    </span>
                                                </label>
                                                <InfoTooltip
                                                    label="Keep stamps from covering text"
                                                    term="Shrink-to-Fit MarginBox (94%)"
                                                    description="Scales page content slightly to 94% so Bates numbers and footers never overlap existing document text."
                                                />
                                            </span>
                                            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                <input
                                                    type="checkbox"
                                                    checked={config.skipFirstCoverPageForBates}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, skipFirstCoverPageForBates: e.target.checked }), 600)}
                                                    className="rounded accent-indigo-600"
                                                />
                                                <span>Skip Cover Page 1</span>
                                            </label>
                                            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer min-h-[44px] sm:min-h-[28px]">
                                                <input
                                                    type="checkbox"
                                                    checked={config.enableExhibitStickerPage1}
                                                    onChange={(e) => updateConfigWithHistory((p) => ({ ...p, enableExhibitStickerPage1: e.target.checked }), 600)}
                                                    className="rounded accent-rose-600"
                                                />
                                                <span>Page 1 Exhibit Sticker</span>
                                            </label>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                            <div>
                                                <label htmlFor="kivaro-bates-prefix" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    Bates Prefix &amp; Suffix
                                                </label>
                                                <div className="flex gap-1.5">
                                                    <input
                                                        type="text"
                                                        id="kivaro-bates-prefix"
                                                        aria-label="Bates prefix"
                                                        value={config.batesPrefix}
                                                        onChange={(e) => updateConfigWithHistory((p) => ({ ...p, batesPrefix: e.target.value }), 600)}
                                                        placeholder="Prefix (ACME-)"
                                                        className="w-2/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                    <input
                                                        type="text"
                                                        aria-label="Bates suffix"
                                                        value={config.batesSuffix}
                                                        onChange={(e) => updateConfigWithHistory((p) => ({ ...p, batesSuffix: e.target.value }), 600)}
                                                        placeholder="Suffix"
                                                        title="Optional Bates suffix (e.g. -CONF)"
                                                        className="w-1/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label htmlFor="kivaro-bates-start" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    Start # &amp; Zero-Pad Digits
                                                </label>
                                                <div className="flex gap-1.5">
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        id="kivaro-bates-start"
                                                        aria-label="Bates start number"
                                                        value={config.batesStartNumber}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                batesStartNumber: Math.max(1, Number(e.target.value) || 1),
                                                            }))
                                                        }
                                                        className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        max={12}
                                                        aria-label="Bates zero-pad digits"
                                                        value={config.batesZeroPadDigits}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                batesZeroPadDigits: Math.max(1, Math.min(12, Number(e.target.value) || 6)),
                                                            }))
                                                        }
                                                        title="Zero-padding digits (e.g. 6 -> 000001)"
                                                        className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label htmlFor="kivaro-pdf-field-1" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                    Stamp Position
                                                </label>
                                                <select
                                                    id="kivaro-pdf-field-1"
                                                    value={config.batesPosition}
                                                    onChange={(e) =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            batesPosition: e.target.value as BatesStampPosition,
                                                        }))
                                                    }
                                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                >
                                                    {BATES_POSITIONS.map((pos) => (
                                                        <option key={pos.id} value={pos.id}>
                                                            {pos.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {(config.enableExhibitStickerPage1 || uiMode === 'pro') && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <div>
                                                    <label htmlFor="kivaro-exhibit-label" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Page 1 Exhibit Sticker &amp; Case No.
                                                    </label>
                                                    <div className="flex gap-1.5">
                                                        <input
                                                            type="text"
                                                            id="kivaro-exhibit-label"
                                                            aria-label="Exhibit sticker label"
                                                            value={config.exhibitStickerLabel}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, exhibitStickerLabel: e.target.value }), 600)}
                                                            placeholder="EXHIBIT A"
                                                            className="w-2/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono font-bold text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                        <input
                                                            type="text"
                                                            aria-label="Exhibit case number"
                                                            value={config.exhibitCaseNumber}
                                                            onChange={(e) => updateConfigWithHistory((p) => ({ ...p, exhibitCaseNumber: e.target.value }), 600)}
                                                            placeholder="Case No. 2026-CV-04918"
                                                            className="w-3/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label htmlFor="kivaro-pdf-field-2" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Confidentiality Footer (Optional)
                                                    </label>
                                                    <input
                                                        id="kivaro-pdf-field-2"
                                                        type="text"
                                                        value={config.confidentialityFooterText}
                                                        onChange={(e) => updateConfigWithHistory((p) => ({ ...p, confidentialityFooterText: e.target.value }), 600)}
                                                        placeholder="CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER"
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {uiMode === 'pro' && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <div>
                                                    <label htmlFor="kivaro-bates-fontsize" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Bates Font Size ({config.batesFontSizePt} pt)
                                                    </label>
                                                    <input
                                                        id="kivaro-bates-fontsize"
                                                        type="range"
                                                        min={7}
                                                        max={16}
                                                        value={config.batesFontSizePt}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                batesFontSizePt: Math.max(7, Math.min(16, Number(e.target.value) || 10)),
                                                            }))
                                                        }
                                                        aria-label="Bates font size in points"
                                                        className="w-full accent-indigo-600 cursor-pointer"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="kivaro-bates-color" className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                        Bates Stamp Color
                                                    </label>
                                                    <select
                                                        id="kivaro-bates-color"
                                                        aria-label="Bates stamp color"
                                                        value={config.batesColor}
                                                        onChange={(e) =>
                                                            updateConfigWithHistory((p) => ({
                                                                ...p,
                                                                batesColor: e.target.value as StampColorPreset,
                                                            }))
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[34px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                    >
                                                        {STAMP_COLORS.map((sc) => (
                                                            <option key={sc.id} value={sc.id}>
                                                                {sc.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* F3: Inline WinAnsi Character Warnings + Explicit Opt-In Transliteration */}
                        {winAnsiIssues.length > 0 && (
                            <div
                                role="alert"
                                className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs space-y-2"
                            >
                                <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                    <span>Unsupported PDF Font Characters Detected — Export Paused</span>
                                </div>
                                <ul className="space-y-1.5 text-[11px] text-amber-900 dark:text-amber-100">
                                    {winAnsiIssues.map((issue) => (
                                        <li key={issue.field} className="flex flex-wrap items-center justify-between gap-2">
                                            <span>{issue.message}</span>
                                            {issue.suggestedTransliteration && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateConfigWithHistory((p) => ({
                                                            ...p,
                                                            [issue.field]: issue.suggestedTransliteration as string,
                                                        }))
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer shrink-0"
                                                >
                                                    Replace &quot;{issue.originalValue}&quot; → &quot;{issue.suggestedTransliteration}&quot;
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Always-visible Advanced Settings affordance in Simple mode */}
                        {uiMode === 'simple' && (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 min-w-0">
                                    <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                    <span className="truncate">
                                        Need {PDF_LINT_RULE_COUNT}-rule audit, integrity seal verifier, or law-firm export file?
                                    </span>
                                    <InfoTooltip
                                        label="Law-firm export file"
                                        term="Relativity .DAT"
                                        description="Concordance thorn-delimited (.DAT) and Excel (.XLSX) eDiscovery load files for legal review platforms."
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSetUiMode('pro')}
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[32px] px-3 py-1.5 rounded-lg text-xs font-bold border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition motion-reduce:transition-none shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    <span>Advanced settings</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ============================================================================
          SECTION 4: 4 FULL-WIDTH HORIZONTAL SUMMARY ROWS (100% Overflow-Proof grid-cols-1)
          ============================================================================ */}
            {uiMode === 'pro' && (
                <>
            <div className="grid grid-cols-1 gap-2.5 text-xs min-w-0">
                {/* Row 1: Active Pipelines, Document Batch & Total Stamped Pages */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            1. Active Execution Pipelines, Document Queue &amp; Output Page Count
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                            {isLoaded
                                ? `Sign: ${config.enableDigitalSignature ? 'ON' : 'OFF'} • Watermark: ${config.enableWatermark ? 'ON (' + config.watermarkLayout + ')' : 'OFF'
                                } • Bates: ${config.enableBatesStamping ? 'ON' : 'OFF'} • Exhibit Sticker: ${config.enableExhibitStickerPage1 ? config.exhibitStickerLabel : 'OFF'
                                }`
                                : '0 active PDF files — click any preset above or drop a PDF'}
                        </div>
                    </div>
                    <div className="text-sm font-extrabold font-mono text-indigo-600 dark:text-indigo-400 shrink-0">
                        {isLoaded
                            ? `${report.totalFilesCount} File(s) • ${report.totalInputPagesCount} → ${report.totalOutputPagesCount} Pages`
                            : '0 Files (0 Pages)'}
                    </div>
                </div>

                {/* Row 2: Sequential Bates Numbering Range & Shrink-to-Fit Margin Protection */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            2. Sequential eDiscovery Bates Range &amp; Shrink-to-Fit Safe MarginBox
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                            {isLoaded && config.enableBatesStamping
                                ? `Position: ${config.batesPosition} • Padding: ${config.batesZeroPadDigits} Digits • Margin Scaling: ${config.shrinkPageToFitSafeMargins ? '94% Safe MarginBox (Zero Collision)' : '100% Unscaled'
                                }`
                                : '0 Bates numbers assigned'}
                        </div>
                    </div>
                    <div className="text-sm font-extrabold font-mono text-slate-900 dark:text-white break-words sm:whitespace-nowrap sm:shrink-0 sm:text-right">
                        {isLoaded && config.enableBatesStamping
                            ? `${report.globalFirstBatesId} → ${report.globalLastBatesId}`
                            : '0'}
                    </div>
                </div>

                {/* Row 3: Integrity Seal (/Sig /ByteRange) & SHA-256 Digest */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            3. ISO 32000-1 Integrity Seal (<code>/Sig /ByteRange</code>) &amp; SHA-256 Digest
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                            {isLoaded && report.stampedFiles[0]
                                ? `SHA-256: ${
                                      activeVerification.isByteRangeIntactAndTamperFree || activeVerification.hasEmbeddedSigDictionary
                                          ? activeVerification.computedByteRangeSha256Hex
                                          : 'Pending export'
                                  } • SubFilter: ${activeVerification.subFilter}`
                                : '0 integrity seals embedded'}
                        </div>
                    </div>
                    <div
                        className={`text-sm font-extrabold font-mono shrink-0 ${
                            !isLoaded
                                ? 'text-slate-500 dark:text-slate-400'
                                : activeVerification.isByteRangeIntactAndTamperFree
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : activeVerification.verificationStatus === 'TAMPERED'
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        {isLoaded
                            ? activeVerification.isByteRangeIntactAndTamperFree
                                ? '✓ /ByteRange Sealed'
                                : activeVerification.verificationStatus === 'TAMPERED'
                                    ? '🚨 Modified'
                                    : activeVerification.verificationStatus === 'PENDING'
                                        ? 'Pending Export'
                                        : 'Unsigned Stamp'
                            : '0'}
                    </div>
                </div>

                {/* Row 4: Legal, eDiscovery & Integrity Seal Readiness Linter */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            4. {PDF_LINT_RULE_COUNT}-Rule Legal, eDiscovery &amp; Integrity Seal Readiness Audit
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                            {isLoaded
                                ? `${report.criticalFindingsCount} Critical • ${report.warningFindingsCount} Warnings • AcroForm Flattened: ${config.flattenFormFieldsAndAnnotations ? 'Yes' : 'No'
                                } • /Info Scrubbed: ${config.scrubDocumentInfoMetadata ? 'Yes' : 'No'}`
                                : '0 compliance checks evaluated'}
                        </div>
                    </div>
                    <div
                        className={`text-sm font-extrabold font-mono shrink-0 ${!isLoaded
                            ? 'text-slate-900 dark:text-white'
                            : report.complianceScore >= 90
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                    >
                        {isLoaded ? `${report.complianceScore}/100 (Grade ${report.complianceGrade})` : '0 / 100'}
                    </div>
                </div>
            </div>

            {/* ============================================================================
          SECTION 5: 5 DEEP-DIVE ENTERPRISE STUDIO TABS
          ============================================================================ */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                <div
                    role="tablist"
                    aria-label="PDF Studio Deep Inspection Tabs"
                    onKeyDown={(e) => {
                        const order: PdfStudioDeepTab[] = [
                            'signature_pad_seal',
                            'bates_batch_index',
                            'compliance_linter_12',
                            'byterange_sha256_verifier',
                            'ediscovery_audit_exports',
                        ];
                        const cur = order.indexOf(activeDeepTab);
                        let nextIdx = cur;
                        if (e.key === 'ArrowRight') nextIdx = (cur + 1) % order.length;
                        else if (e.key === 'ArrowLeft') nextIdx = (cur - 1 + order.length) % order.length;
                        else if (e.key === 'Home') nextIdx = 0;
                        else if (e.key === 'End') nextIdx = order.length - 1;
                        else return;
                        e.preventDefault();
                        const nextTab = order[nextIdx];
                        setActiveDeepTab(nextTab);
                        document.getElementById(`tab-${nextTab}`)?.focus();
                    }}
                    className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-2 flex flex-wrap gap-1.5"
                >
                    <button
                        type="button"
                        role="tab"
                        id="tab-signature_pad_seal"
                        tabIndex={activeDeepTab === 'signature_pad_seal' ? 0 : -1}
                        aria-selected={activeDeepTab === 'signature_pad_seal'}
                        aria-controls="panel-signature_pad_seal"
                        onClick={() => setActiveDeepTab('signature_pad_seal')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'signature_pad_seal'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <PenTool className="w-3.5 h-3.5 shrink-0" />
                        <span>1. Signature Pad &amp; Wet-Ink Auto-Background Remover</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-bates_batch_index"
                        tabIndex={activeDeepTab === 'bates_batch_index' ? 0 : -1}
                        aria-selected={activeDeepTab === 'bates_batch_index'}
                        aria-controls="panel-bates_batch_index"
                        onClick={() => setActiveDeepTab('bates_batch_index')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'bates_batch_index'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <Stamp className="w-3.5 h-3.5 shrink-0" />
                        <span>2. Batch Bates Production Index ({report.pageBatesIndex.length} Pages)</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-compliance_linter_12"
                        tabIndex={activeDeepTab === 'compliance_linter_12' ? 0 : -1}
                        aria-selected={activeDeepTab === 'compliance_linter_12'}
                        aria-controls="panel-compliance_linter_12"
                        onClick={() => setActiveDeepTab('compliance_linter_12')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'compliance_linter_12'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>3. {PDF_LINT_RULE_COUNT}-Rule Legal &amp; eDiscovery Linter ({report.lintFindings.length})</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-byterange_sha256_verifier"
                        tabIndex={activeDeepTab === 'byterange_sha256_verifier' ? 0 : -1}
                        aria-selected={activeDeepTab === 'byterange_sha256_verifier'}
                        aria-controls="panel-byterange_sha256_verifier"
                        onClick={() => setActiveDeepTab('byterange_sha256_verifier')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'byterange_sha256_verifier'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>4. /Sig &amp; /ByteRange Integrity Verifier</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-ediscovery_audit_exports"
                        tabIndex={activeDeepTab === 'ediscovery_audit_exports' ? 0 : -1}
                        aria-selected={activeDeepTab === 'ediscovery_audit_exports'}
                        aria-controls="panel-ediscovery_audit_exports"
                        onClick={() => setActiveDeepTab('ediscovery_audit_exports')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'ediscovery_audit_exports'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                        <span>5. Export .PDF, .ZIP, Bates .XLSX / .CSV &amp; .JSON</span>
                    </button>
                </div>

                <div role="tabpanel" tabIndex={0} id={`panel-${activeDeepTab}`} aria-labelledby={`tab-${activeDeepTab}`} className="p-4 sm:p-6 space-y-5">
                    {/* ====================================================================
              TAB 1: INTERACTIVE SIGNATURE PAD & WET-INK BACKGROUND REMOVER
              ==================================================================== */}
                    {activeDeepTab === 'signature_pad_seal' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                        Draw Handwritten Signature (Touch / Mouse / Stylus Pad)
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <div className="inline-flex items-center gap-1" role="group" aria-label="Signature ink color">
                                            {(
                                                [
                                                    { hex: '#1e3a8a', label: 'Navy', preset: 'NAVY_BLUE' as StampColorPreset },
                                                    { hex: '#0f172a', label: 'Black', preset: 'JET_BLACK' as StampColorPreset },
                                                    { hex: '#991b1b', label: 'Crimson', preset: 'CRIMSON_RED' as StampColorPreset },
                                                ] as const
                                            ).map((ink) => (
                                                <button
                                                    key={ink.hex}
                                                    type="button"
                                                    aria-label={`${ink.label} ink`}
                                                    aria-pressed={padInkColor === ink.hex}
                                                    onClick={() => {
                                                        setPadInkColor(ink.hex);
                                                        redrawSignaturePad(config.drawnSignaturePoints, ink.hex);
                                                        updateConfigWithHistory((prev) => ({ ...prev, signatureColor: ink.preset }));
                                                    }}
                                                    className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] inline-flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                >
                                                    <span
                                                        style={{ backgroundColor: ink.hex }}
                                                        className={`w-5 h-5 rounded-full border-2 block ${padInkColor === ink.hex
                                                                ? 'border-indigo-500 scale-110'
                                                                : 'border-white dark:border-slate-700'
                                                            }`}
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleUndoLastStroke}
                                            disabled={config.drawnSignaturePoints.length === 0}
                                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[28px] px-2 text-slate-600 dark:text-slate-300 hover:underline font-semibold disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                                        >
                                            <Undo2 className="w-3.5 h-3.5" />
                                            <span>Undo Stroke</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleClearSignaturePad}
                                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[28px] px-2 text-rose-600 hover:underline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Clear Pad</span>
                                        </button>
                                    </div>
                                </div>
                                <canvas
                                    ref={sigCanvasRef}
                                    width={340}
                                    height={110}
                                    aria-label="Handwritten signature drawing pad"
                                    onPointerDown={handlePadPointerDown}
                                    onPointerMove={handlePadPointerMove}
                                    onPointerUp={handlePadPointerUp}
                                    onPointerCancel={handlePadPointerUp}
                                    className="w-full max-w-[340px] aspect-[340/110] h-auto rounded-xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-white cursor-crosshair touch-none"
                                />
                                <p className="text-[11px] text-slate-500">
                                    Draw your signature above or choose a typographic executive script / corporate round seal style.
                                </p>
                            </div>

                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                                <div className="font-bold text-slate-900 dark:text-white">
                                    Upload Wet-Ink Signature Photo (Auto-Removes White Paper Background!)
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                    Upload a photo or scan of your handwritten signature on white paper. Our luminance-threshold alpha
                                    filter automatically strips near-white paper pixels (<code>L &ge; 228</code>) so only transparent ink
                                    strokes are stamped onto your PDF.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => sigImgInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>Upload Signature PNG / JPG (Auto-Transparent)</span>
                                </button>
                                {wetInkRemovedPixels > 0 && (
                                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                                        ✓ Stripped {wetInkRemovedPixels.toLocaleString()} white background pixels into transparent alpha!
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ====================================================================
              TAB 2: MULTI-PDF BATCH BATES PRODUCTION INDEX TABLE
              ==================================================================== */}
                    {activeDeepTab === 'bates_batch_index' && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                        Page-by-Page Sequential Bates Production &amp; Forensic Watermark Index
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Tracks continuous Bates numbering across all uploaded PDFs without resetting between files.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectPreset('multi_pdf_continuous_bates_batch')}
                                    className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    Load 3-PDF Batch Demo (000101–000109)
                                </button>
                            </div>

                            {report.pageBatesIndex.length === 0 ? (
                                <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 dark:border-slate-800 rounded-xl">
                                    0 Pages Indexed. Click <strong>Load 3-PDF Batch Demo</strong> above or upload PDFs to inspect
                                    continuous cross-file Bates numbering.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-500">
                                                <th className="py-2.5 px-3">Global Pg</th>
                                                <th className="py-2.5 px-3">Document File Name</th>
                                                <th className="py-2.5 px-3">Pg in File</th>
                                                <th className="py-2.5 px-3">Assigned Bates ID</th>
                                                <th className="py-2.5 px-3">Exhibit Sticker</th>
                                                <th className="py-2.5 px-3">Signature / Initials</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {report.pageBatesIndex.map((row) => (
                                                <tr key={row.globalPageNumber}>
                                                    <td className="py-2 px-3 font-mono font-bold">{row.globalPageNumber}</td>
                                                    <td className="py-2 px-3 font-medium text-slate-900 dark:text-white break-all">
                                                        {row.fileName}
                                                    </td>
                                                    <td className="py-2 px-3 font-mono">{row.pageNumberInFile}</td>
                                                    <td className="py-2 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                                        {row.assignedBatesId}
                                                    </td>
                                                    <td className="py-2 px-3 font-mono text-rose-600 dark:text-rose-400">
                                                        {row.exhibitLabelApplied}
                                                    </td>
                                                    <td className="py-2 px-3">
                                                        {row.hasFullSignatureBox ? (
                                                            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                                                                Signed + /ByteRange Seal
                                                            </span>
                                                        ) : row.hasInitialsStamp ? (
                                                            <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-bold text-[10px]">
                                                                {config.signerInitials.trim() ? `Initialed (${config.signerInitials.trim()})` : 'Initialed'}
                                                            </span>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ====================================================================
              TAB 3: LEGAL, EDISCOVERY & INTEGRITY SEAL LINTER
              ==================================================================== */}
                    {activeDeepTab === 'compliance_linter_12' && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                        {PDF_LINT_RULE_COUNT}-Rule Legal Discovery, Watermark Legibility &amp; Integrity Seal Audit
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Audits Bates bottom-footnote collision risk, eDiscovery zero-padding, unflattened AcroForm fields,
                                        watermark opacity, and ESIGN/eIDAS signer attribution.
                                    </p>
                                </div>
                                {report.lintFindings.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleAutoFix}
                                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                                    >
                                        <Wrench className="w-4 h-4" />
                                        <span>1-Click Auto-Fix All ({report.lintFindings.length})</span>
                                    </button>
                                )}
                            </div>

                            {report.lintFindings.length === 0 ? (
                                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                    <div className="text-xs sm:text-sm">
                                        <div className="font-bold">
                                            {!isLoaded
                                                ? `Ready to Audit — Click "2. Compliance & eDiscovery Defect Demo" Above to Test the ${PDF_LINT_RULE_COUNT}-Rule Linter`
                                                : `All ${PDF_LINT_RULE_COUNT} Legal, eDiscovery & Integrity Seal Rules Passed (Score: 100/100 Grade A+)`}
                                        </div>
                                        <p className="text-xs opacity-85 mt-0.5">
                                            94% Shrink-to-Fit margin protection active, 6-digit sortable Bates padding verified, AcroForm
                                            fields flattened, and SHA-256 Audit Certificate attached.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {report.lintFindings.map((f) => (
                                        <div
                                            key={f.ruleId}
                                            className={`rounded-xl border p-4 space-y-1.5 ${f.severity === 'CRITICAL'
                                                ? 'border-rose-300 dark:border-rose-900/80 bg-rose-50/60 dark:bg-rose-950/25'
                                                : f.severity === 'WARNING'
                                                    ? 'border-amber-300 dark:border-amber-900/80 bg-amber-50/60 dark:bg-amber-950/25'
                                                    : 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20'
                                                }`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${f.severity === 'CRITICAL'
                                                            ? 'bg-rose-600 text-white'
                                                            : f.severity === 'WARNING'
                                                                ? 'bg-amber-500 text-slate-950'
                                                                : 'bg-indigo-600 text-white'
                                                            }`}
                                                    >
                                                        {f.severity}
                                                    </span>
                                                    <span className="font-mono text-xs font-bold">{f.ruleId}</span>
                                                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                                        {f.title}
                                                    </span>
                                                </div>
                                                <span className="text-[11px] font-mono text-slate-500">{f.category}</span>
                                            </div>
                                            <p className="text-xs text-slate-700 dark:text-slate-300 font-mono break-words">
                                                <strong>Evidence:</strong> {f.evidence}
                                            </p>
                                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                                <strong>Remediation:</strong> {f.remediation}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ====================================================================
              TAB 4: CRYPTOGRAPHIC /SIG & /BYTERANGE TAMPER-EVIDENT VERIFIER
              ==================================================================== */}
                    {activeDeepTab === 'byterange_sha256_verifier' && (
                        <div className="space-y-4 text-xs">
                            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                        ISO 32000-1 /Type /Sig Dictionary &amp; Exact /ByteRange Integrity Verification
                                    </div>
                                    {isLoaded && config.enableDigitalSignature && (lastExportedVerificationBytes || (report.stampedFiles[0]?.stampedPdfBytes.length ?? 0) > 0) && (
                                        <button
                                            type="button"
                                            aria-pressed={simulateTamperTest}
                                            onClick={() => setSimulateTamperTest((prev) => !prev)}
                                            className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${simulateTamperTest
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                                                }`}
                                        >
                                            {simulateTamperTest
                                                ? '✓ Restore Unchanged Exported PDF'
                                                : 'Simulate 1-Byte Post-Export Modification'}
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-500 block">ByteRange Digest Verification Status</span>
                                        <span
                                            className={`font-mono font-bold break-words ${activeVerification.isByteRangeIntactAndTamperFree
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : activeVerification.verificationStatus === 'PENDING' || activeVerification.verificationStatus === 'UNSIGNED'
                                                    ? 'text-slate-600 dark:text-slate-300'
                                                    : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeVerification.verificationSummary}
                                        </span>
                                        {activeVerification.hmacTagPresentButUnchecked && (
                                            <p className="mt-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                                Note: This file also carries an HMAC tag that was NOT checked because no secret was entered.
                                            </p>
                                        )}
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-500 block">SubFilter &amp; Exact ByteRange Array</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-white break-all">
                                            {activeVerification.subFilter} •{' '}
                                            {activeVerification.byteRange
                                                ? `[${activeVerification.byteRange.join(', ')}]`
                                                : '—'}
                                        </span>
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-500 block">Signer Identity &amp; Location</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-white break-words">
                                            {activeVerification.signerName}{activeVerification.signingLocation ? ` (${activeVerification.signingLocation.replace(/\)+$/, '')})` : ''}
                                        </span>
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-slate-500 block">Computed /ByteRange SHA-256 Digest</span>
                                            {activeVerification.computedByteRangeSha256Hex && activeVerification.computedByteRangeSha256Hex !== '0' && (
                                                <button
                                                    type="button"
                                                    onClick={() => copyText(activeVerification.computedByteRangeSha256Hex, 'verifier_sha256')}
                                                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[26px] px-2.5 sm:px-2 py-1 sm:py-0.5 rounded border border-slate-200 dark:border-slate-700 text-xs sm:text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                >
                                                    <Copy className="w-3 h-3" />
                                                    <span>{copiedId === 'verifier_sha256' ? 'Copied!' : 'Copy'}</span>
                                                </button>
                                            )}
                                        </div>
                                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 break-all block">
                                            {activeVerification.computedByteRangeSha256Hex}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Standalone External Signed PDF Verifier */}
                            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <FileSearch className="w-4 h-4 text-indigo-600 shrink-0" />
                                        <span>Standalone External Signed PDF Integrity Verifier (100% Local)</span>
                                    </div>
                                    <input
                                        ref={verifyPdfInputRef}
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        onChange={(e) => {
                                            void handleExternalPdfVerify(e.target.files);
                                            e.target.value = '';
                                        }}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => verifyPdfInputRef.current?.click()}
                                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                    >
                                        <Upload className="w-3.5 h-3.5" />
                                        <span>Inspect Any Signed .PDF</span>
                                    </button>
                                </div>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                    <label htmlFor="kivaro-external-verify-secret" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 shrink-0">
                                        Seal secret (optional):
                                    </label>
                                    <input
                                        id="kivaro-external-verify-secret"
                                        type="password"
                                        autoComplete="off"
                                        placeholder="Enter secret only if PDF was sealed with an HMAC secret"
                                        value={externalVerifySecret}
                                        onChange={(e) => {
                                            const nextSecret = e.target.value;
                                            setExternalVerifySecret(nextSecret);
                                            if (externalVerifyBytes) {
                                                setExternalVerifyResult(verifySignedPdfIntegrity(externalVerifyBytes, nextSecret));
                                            }
                                        }}
                                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-base sm:text-xs min-h-[44px] sm:min-h-[32px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                    />
                                </div>
                                {externalVerifyResult ? (
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800 space-y-1">
                                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                                            File: <span className="font-mono">{externalVerifyFileName}</span>
                                        </div>
                                        <div
                                            className={`font-mono font-bold ${externalVerifyResult.isByteRangeIntactAndTamperFree
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : externalVerifyResult.verificationStatus === 'UNSIGNED'
                                                        ? 'text-slate-600 dark:text-slate-300'
                                                        : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                        >
                                            {externalVerifyResult.verificationSummary}
                                        </div>
                                        {externalVerifyResult.hmacTagPresentButUnchecked && (
                                            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                                Note: This file also carries an HMAC tag that was NOT checked because no secret was entered. Enter the seal secret above to check it.
                                            </p>
                                        )}
                                        <div className="font-mono text-[11px] text-slate-500 break-all">
                                            Signer: {externalVerifyResult.signerName} • SHA-256: {externalVerifyResult.computedByteRangeSha256Hex}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-slate-500">
                                        Upload any previously sealed PDF to confirm bytes are unchanged since export by verifying its ISO 32000-1 /Type /Sig dictionary and /ByteRange SHA-256 digest locally. Note: this integrity seal checks byte-level integrity only and does not prove signer identity.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ====================================================================
              TAB 5: EXPORT STAMPED .PDF, BATCH .ZIP, BATES .XLSX/.CSV & .JSON
              ==================================================================== */}
                    {activeDeepTab === 'ediscovery_audit_exports' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                            <button
                                type="button"
                                onClick={() => void handleDownloadPrimaryPdf()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 text-left hover:border-indigo-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
                                    <Download className="w-4 h-4 text-indigo-600 shrink-0" />
                                    <span>Download Signed .PDF</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    Binary PDF 1.7 with Bates, Watermark, Signature &amp; Audit Page.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleDownloadBatchZip()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-purple-200 dark:border-purple-900 bg-purple-50/70 dark:bg-purple-950/40 p-4 text-left hover:border-purple-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-200">
                                    <Archive className="w-4 h-4 text-purple-600 shrink-0" />
                                    <span>Download Batch .ZIP</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    All stamped PDFs + CSV Bates index + JSON integrity audit certificate.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleDownloadXlsx()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 text-left hover:border-emerald-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>Export Bates Log .XLSX</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    CWE-1236 safe Excel workbook for Relativity / eDiscovery production.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleDownloadCsv()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/40 p-4 text-left hover:border-sky-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-sky-900 dark:text-sky-200">
                                    <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                                    <span>Export Bates Log .CSV</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    UTF-8 BOM CSV with page-by-page Bates IDs and SHA-256 digests.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleDownloadConcordanceDat()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 p-4 text-left hover:border-amber-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                                    <Database className="w-4 h-4 text-amber-600 shrink-0" />
                                    <span>Export Relativity .DAT</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    Concordance thorn-delimited (.DAT) eDiscovery Bates production load file.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => void handleDownloadAuditJson()}
                                disabled={!isLoaded || isExporting || Boolean(exportBlockedReason)}
                                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 text-left hover:border-slate-500 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                            >
                                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-200">
                                    <FileCode className="w-4 h-4 text-slate-600 shrink-0" />
                                    <span>Export Audit .JSON</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    Synchronized /ByteRange verification &amp; exact output SHA-256 certificate.
                                </p>
                            </button>
                        </div>
                    )}
                </div>
            </div>

                </>
            )}

            {/* ============================================================================
          F7: ALWAYS-VISIBLE PRE-EXPORT SAFETY SUMMARY & TOGGLES (SIMPLE & PRO MODES)
          ============================================================================ */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/80 px-4 py-2.5 text-[11px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-slate-700 dark:text-slate-300 font-medium">
                    <span className="font-bold text-slate-900 dark:text-white">Pre-export check: </span>
                    {config.flattenFormFieldsAndAnnotations
                        ? 'Forms will be flattened. '
                        : 'Interactive form fields will stay editable. '}
                    {config.scrubDocumentInfoMetadata
                        ? 'Document properties will be cleared.'
                        : 'Document properties will be preserved.'}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={config.flattenFormFieldsAndAnnotations}
                            onChange={(e) =>
                                updateConfigWithHistory((p) => ({
                                    ...p,
                                    flattenFormFieldsAndAnnotations: e.target.checked,
                                }))
                            }
                            className="rounded accent-emerald-600"
                        />
                        <span>Flatten forms</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={config.scrubDocumentInfoMetadata}
                            onChange={(e) =>
                                updateConfigWithHistory((p) => ({
                                    ...p,
                                    scrubDocumentInfoMetadata: e.target.checked,
                                }))
                            }
                            className="rounded accent-emerald-600"
                        />
                        <span>Clear document properties</span>
                    </label>
                </div>
            </div>

            {/* F3: Pre-export warning when input PDF(s) already contain existing signatures */}
            {isLoaded && totalExistingSignatures > 0 && (
                <div
                    role="alert"
                    className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
                >
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <span className="font-bold">
                            Input already contains {totalExistingSignatures} signature(s). Re-saving will invalidate them.
                        </span>{' '}
                        Keep an untouched copy of the originally signed PDF archived before exporting.
                    </div>
                </div>
            )}

            {/* F11: Web Crypto unavailable warning */}
            {!webCryptoSealAvailable && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2.5"
                >
                    <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                        <span className="font-bold">Integrity sealing disabled:</span> This browser environment does not expose{' '}
                        <code>crypto.getRandomValues</code>. Turn off Integrity Seal to stamp watermarks/Bates only, or use a modern browser.
                    </div>
                </div>
            )}

            {/* ============================================================================
          STICKY BOTTOM DOWNLOAD BAR (ALWAYS ACCESSIBLE IN SIMPLE & PRO MODES)
          ============================================================================ */}
            <div
                role="region"
                aria-label="Download signed PDF"
                className="sticky bottom-2 sm:bottom-3 z-10 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
            >
                <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-white break-words">
                        {exportProgressLabel || (isParsingUpload ? 'Inspecting uploaded PDF pages…' : uiMode === 'pro' ? proDetailSummary : willAddSummary)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {isLoaded && exportBlockedReason ? (
                            <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                {exportBlockedReason}
                            </span>
                        ) : (
                            <span>
                                {!isLoaded
                                    ? 'Add a PDF above to enable download'
                                    : `${files.length} ${files.length === 1 ? 'file' : 'files'} • ${report.totalOutputPagesCount} output ${report.totalOutputPagesCount === 1 ? 'page' : 'pages'}`}
                            </span>
                        )}
                        <span aria-hidden="true">•</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">100% local in browser</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                    {isLoaded && report.stampedFiles.length > 1 && (
                        <button
                            type="button"
                            disabled={isExporting || isParsingUpload || Boolean(exportBlockedReason)}
                            onClick={() => void handleDownloadBatchZip()}
                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <Archive className="w-4 h-4 shrink-0" />
                            <span>Batch .ZIP ({report.stampedFiles.length})</span>
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={!isLoaded || isExporting || isParsingUpload || willAddItems.length === 0 || Boolean(exportBlockedReason)}
                        onClick={() => void handleDownloadPrimaryPdf()}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white shadow-sm transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>{primaryDownloadLabel}</span>
                    </button>
                </div>
            </div>

            {/* ============================================================================
          SECTION 6: TECHNICAL SPECIFICATION & ZERO-UPLOAD PRIVACY DISCLOSURE
          ============================================================================ */}
            <details className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-600 dark:text-slate-400">
                <summary className="font-bold text-slate-800 dark:text-slate-200 cursor-pointer flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                        <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>
                            {uiMode === 'simple'
                                ? 'Privacy & Technical Details (100% Local Processing)'
                                : 'ISO 32000-1 /ByteRange Digital Sealing, Shrink-to-Fit Bates MarginBox & Zero-Upload Privacy Disclosure'}
                        </span>
                    </span>
                    <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">
                        Click to expand
                    </span>
                </summary>
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 leading-relaxed">
                    <p>
                        <strong>100% Local Browser Execution:</strong> Your privileged contracts, discovery productions, and
                        signature images are processed strictly inside your browser&apos;s local memory. Zero bytes are ever
                        uploaded to any external server.
                    </p>
                    <p>
                        <strong>Integrity Seal &amp; eDiscovery Scope:</strong> The engine embeds an ISO 32000-1{' '}
                        <code>/Type /Sig</code> dictionary with <code>/SubFilter /Kivaro.SHA256.IntegritySeal</code>,{' '}
                        <code>/ByteRange</code> coverage, and SHA-256 document digests to confirm bytes are unchanged since export.
                        This integrity seal does <em>not</em> prove signer identity and is not a CA-issued X.509 certificate. For
                        regulated statutory notarization requiring a hardware USB token or cloud HSM (Qualified Trust Service
                        Provider), verify your jurisdiction&apos;s certificate authority rules.
                    </p>
                </div>
            </details>
        </div>
    );
}
