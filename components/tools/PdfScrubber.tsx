"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
    Shield,
    ShieldCheck,
    Upload,
    FileText,
    Download,
    Lock,
    Unlock,
    Eye,
    EyeOff,
    Copy,
    Undo2,
    Redo2,
    Square,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Search,
    Layers,
    Calculator,
    QrCode,
    FileSpreadsheet,
    FileCode,
    Sparkles,
    Plus,
    Trash2,
    Sliders,
    Info,
    Check,
    FileCheck,
    KeyRound,
    Table,
    Terminal,
    ArrowRight,
    Loader2,
    RotateCcw,
    X
} from 'lucide-react';

import {
    PDF_SCRUBBER_ENGINE_VERSION,
    MAX_SAFE_PDF_BYTES,
    parseFinancialPdfFile,
    applyPresetToEntitiesAndTransactions,
    detectFinancialMathLeaks,
    applyPdfRedactionsAndSanitize,
    verifyBurnInFlattenedPdfForensics,
    generateComplianceCertificateJson,
    exportPrivilegeLogCsv,
    exportPrivilegeLogXlsx,
    encryptRedactionVault,
    decryptRedactionVault,
    generateSampleFinancialPdf,
    createPdfScrubberWorkerDispatcher,
    isPdfScrubberCancelledError,
    formatRedactedReplacement,
    type FinancialPresetId,
    type RedactionStyle,
    type RedactionOutputMode,
    type ExemptionReasonCode,
    type DetectedPiiEntity,
    type FinancialTransactionRow,
    type PdfScrubberParseResult,
    type PageRedactionBoxSpec,
    type ForensicVerificationReport,
    type RedactionExecutionOutcome,
    type PdfScrubberWorkerDispatcher
} from '@/lib/pdfFinancialScrubberEngine';
import { loadBrowserPdfJs, type PdfJsDocument } from '@/lib/pdfClientEngine';

type WorkbenchTab =
    | 'redaction_studio'
    | 'math_guard'
    | 'deep_cdr_xray'
    | 'forensic_proof'
    | 'vault_and_logs';

interface CustomRectItem {
    id: string;
    pageIndex: number;
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    repeatAllPages: boolean;
}

const WORKFLOW_PRESETS: {
    id: FinancialPresetId;
    name: string;
    shortLabel: string;
    shortBadge: string;
    description: string;
}[] = [
        {
            id: 'mortgage_underwriter',
            name: 'Mortgage & Loan Underwriter',
            shortLabel: 'Mortgage & Loan',
            shortBadge: 'Keep Last-4 • Keep Balances',
            description:
                'Keeps Account Holder Name, Billing Address, Running Balances, and Deposit rows visible for underwriting while masking Account, IBAN, Card PAN, and Tax IDs to Last-4 and blacking out Routing/MICR/QR codes.'
        },
        {
            id: 'landlord_income_proof',
            name: 'Landlord / Rental Proof-of-Income',
            shortLabel: 'Landlord Income',
            shortBadge: 'Keep Salary • Hide Spend',
            description:
                'Keeps Applicant Name, Address, and Payroll/Income Inflows visible while redacting Personal Spend rows and flagging coupled Running Balances via the Financial Math Leak Guard.'
        },
        {
            id: 'freelancer_portfolio_invoice',
            name: 'Freelancer / Agency Sample Invoice',
            shortLabel: 'Freelancer Invoice',
            shortBadge: 'Hide Client & Pricing',
            description:
                'Redacts Client Name, Contact Info, Invoice/PO Numbers, Unit Prices, Subtotals, VAT/Tax, Grand Totals, Bank Wire Details, and ZATCA/Factur-X payloads so you can showcase invoice layout safely.'
        },
        {
            id: 'external_tax_audit',
            name: 'External Bookkeeper / Tax Audit',
            shortLabel: 'Tax & Bookkeeper',
            shortBadge: 'Hide Raw Bank & SSN/CNIC',
            description:
                'Redacts raw Bank Account numbers, IBANs, ABA Routing/Sort Codes, Check MICR lines, and personal SSN/CNIC/Aadhaar numbers while preserving Business Tax IDs, Invoice Numbers, and Totals.'
        },
        {
            id: 'ai_llm_pseudonymizer',
            name: 'AI / LLM Safe-Upload Pseudonymizer',
            shortLabel: 'AI Pseudonymizer',
            shortBadge: 'Consistent [TOKEN_01] Map',
            description:
                'Replaces all PII and financial identifiers with deterministic tokens ([IBAN_01], [PARTY_01], [ACCT_01]) while keeping numeric amounts and running balances intact for AI financial analysis.'
        },
        {
            id: 'strict_zero_pii_foia',
            name: 'Strict Zero-PII Legal / FOIA Discovery',
            shortLabel: 'Strict Zero-PII',
            shortBadge: 'Full Blackout • FOIA (b)(6)',
            description:
                'Maximum security preset: blackouts every detected identifier, counterparty name, address, tax ID, card PAN, account number, and currency figure with FOIA/Privacy exemption reason codes.'
        }
    ];

const SAMPLE_FILES: {
    id: 'enterprise_bank_statement' | 'hybrid_b2b_tax_invoice' | 'payroll_w2_remittance';
    title: string;
    shortTitle: string;
    subtitle: string;
    badge: string;
}[] = [
        {
            id: 'enterprise_bank_statement',
            title: 'Commercial Bank Statement',
            shortTitle: 'Bank Statement',
            subtitle: 'PK/GB IBANs, US ABA, Luhn Visa PAN, Check MICR, 5 Tx Rows & Coupled Balances',
            badge: '12-Surface CDR • Luhn/IBAN'
        },
        {
            id: 'hybrid_b2b_tax_invoice',
            title: 'Hybrid B2B Tax Invoice',
            shortTitle: 'B2B Tax Invoice',
            subtitle: 'ZATCA TLV Base64 QR, Embedded Factur-X XML (/AF), GSTIN, NTN, DE IBAN & Totals',
            badge: 'ZATCA TLV • Factur-X XML'
        },
        {
            id: 'payroll_w2_remittance',
            title: 'Payroll & W-2 Tax Packet',
            shortTitle: 'Payroll & W-2',
            subtitle: 'US SSN, Pakistan CNIC, Australian ABN, Fillable /AcroForm /V & /ActualText Leaks',
            badge: 'AcroForm /V • SSN/CNIC'
        }
    ];

const REASON_CODE_LABELS: { code: ExemptionReasonCode; label: string }[] = [
    { code: 'PRIVACY_REDACTED', label: 'PRIVACY_REDACTED (General PII)' },
    { code: 'PCI_DSS_REQ_3_4', label: 'PCI-DSS v4.0 Req 3.4 (Card PAN)' },
    { code: 'GDPR_ART_6_PII', label: 'GDPR Art. 6 / Art. 17 (Personal Data)' },
    { code: 'HIPAA_SAFE_HARBOR', label: 'HIPAA 45 CFR §164.514 (Safe Harbor)' },
    { code: 'FOIA_B4_TRADE_SECRET', label: 'FOIA Exemption (b)(4) (Trade Secret)' },
    { code: 'FOIA_B6_PERSONAL_PRIVACY', label: 'FOIA Exemption (b)(6) (Personal Privacy)' },
    { code: 'IRS_TAX_CONFIDENTIAL', label: 'IRC §6103 (Tax Return Confidential)' },
    { code: 'NONE', label: 'No Overlay Badge (Solid Bar Only)' }
];

const STYLE_LABELS: { style: RedactionStyle; label: string }[] = [
    { style: 'blackout', label: 'Solid Blackout Bar' },
    { style: 'whiteout', label: 'Clean Whiteout Bar' },
    { style: 'keep_last_4', label: 'Mask Keep Last-4 (****1234)' },
    { style: 'tokenize', label: 'Consistent Token ([IBAN_01])' }
];

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCurrencyValue(amount: number, currencySymbol = '$'): string {
    const formatted = Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    const sym = currencySymbol || '$';
    return sym.length > 1 ? `${sym} ${formatted}` : `${sym}${formatted}`;
}

interface RedactionHistorySnapshot {
    entities: DetectedPiiEntity[];
    transactions: FinancialTransactionRow[];
    customRects: CustomRectItem[];
}

const WORKBENCH_TAB_ORDER: WorkbenchTab[] = [
    'redaction_studio',
    'math_guard',
    'deep_cdr_xray',
    'forensic_proof',
    'vault_and_logs',
];

/**
 * Mode A True Visual Pixel-Burn-In Rasterizer:
 * Renders each original PDF page onto a 2x Canvas (preserving 100% of bank logos, tables,
 * stamps & layout), burns opaque redaction boxes directly into the pixels, and assembles
 * a clean zero-metadata, zero-text-layer flat PDF via pdf-lib.
 */
async function renderVisualBurnInFlattenedPdf(
    originalPdfBytes: Uint8Array,
    boxes: PageRedactionBoxSpec[]
): Promise<Uint8Array | null> {
    try {
        const [pdfjsLib, pdfLibMod] = await Promise.all([
            loadBrowserPdfJs(),
            import('pdf-lib'),
        ]);
        if (!pdfjsLib || !pdfLibMod?.PDFDocument) return null;

        const srcPdf = await pdfjsLib.getDocument({
            data: new Uint8Array(originalPdfBytes),
            useSystemFonts: true,
            isEvalSupported: false,
        }).promise;

        try {
            const outDoc = await pdfLibMod.PDFDocument.create();
            const scale = 2.0;

            for (let p = 1; p <= srcPdf.numPages; p++) {
                const page = await srcPdf.getPage(p);
                const baseViewport = page.getViewport({ scale: 1.0 });
                const viewport = page.getViewport({ scale });
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(viewport.width);
                canvas.height = Math.round(viewport.height);
                const ctx = canvas.getContext('2d');
                if (!ctx) continue;

                await page.render({ canvasContext: ctx, viewport }).promise;

                // Paint opaque redaction boxes directly into the rasterized pixels
                const pageBoxes = boxes.filter((b) => b.pageIndex === p - 1);
                for (const box of pageBoxes) {
                    const sx = canvas.width / Math.max(1, box.pageWidth || baseViewport.width);
                    const sy = canvas.height / Math.max(1, box.pageHeight || baseViewport.height);
                    const isTopLeft = box.anchor === 'top-left';
                    const rectX = Math.max(0, box.x * sx - (isTopLeft ? 0 : 2));
                    const rectW = Math.max(isTopLeft ? 10 : 16, box.width * sx + (isTopLeft ? 0 : 4));
                    const rectH = Math.max(isTopLeft ? 10 : 14, box.height * sy + (isTopLeft ? 0 : 4));
                    // Engine stores box.y in top-down PDF points (0 at top).
                    // Text-derived boxes are baseline-anchored; custom rectangles are top-left anchored.
                    const rectY = isTopLeft
                        ? Math.max(0, box.y * sy)
                        : Math.max(0, (box.y - box.height * 0.78) * sy - 2);

                    const r = Math.round(box.fillRgb[0] * 255);
                    const g = Math.round(box.fillRgb[1] * 255);
                    const b = Math.round(box.fillRgb[2] * 255);
                    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                    ctx.fillRect(rectX, rectY, rectW, rectH);

                    if (box.labelText) {
                        const isLight = (r + g + b) / 3 > 160;
                        ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
                        ctx.font = `bold ${Math.max(10, Math.round(rectH * 0.52))}px monospace`;
                        ctx.textBaseline = 'middle';
                        ctx.fillText(box.labelText.slice(0, 28), rectX + 4, rectY + rectH / 2, Math.max(8, rectW - 8));
                    }
                }

                const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
                const b64 = dataUrl.split(',')[1] || '';
                const binStr = atob(b64);
                const jpgBytes = new Uint8Array(binStr.length);
                for (let i = 0; i < binStr.length; i++) jpgBytes[i] = binStr.charCodeAt(i);

                const embeddedImg = await outDoc.embedJpg(jpgBytes);
                const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
                outPage.drawImage(embeddedImg, {
                    x: 0,
                    y: 0,
                    width: baseViewport.width,
                    height: baseViewport.height,
                });
            }

            // Explicitly zero out metadata
            outDoc.setTitle('');
            outDoc.setAuthor('');
            outDoc.setSubject('');
            outDoc.setCreator('');
            outDoc.setProducer('');
            outDoc.setKeywords([]);

            return await outDoc.save();
        } finally {
            srcPdf.destroy?.();
        }
    } catch {
        return null;
    }
}

export default function PdfScrubber() {
    const [parsed, setParsed] = useState<PdfScrubberParseResult | null>(null);
    const [activePreset, setActivePreset] = useState<FinancialPresetId>('landlord_income_proof');
    const [activeTab, setActiveTab] = useState<WorkbenchTab>('redaction_studio');
    const [selectedPageIdx, setSelectedPageIdx] = useState<number>(0);
    const [executionMode, setExecutionMode] = useState<'worker' | 'main-thread-fallback'>('worker');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [statusBanner, setStatusBanner] = useState<string | null>(null);
    const [activeSampleId, setActiveSampleId] = useState<
        'enterprise_bank_statement' | 'hybrid_b2b_tax_invoice' | 'payroll_w2_remittance' | null
    >(null);
    const [isDragging, setIsDragging] = useState<boolean>(false);

    // Redaction execution options
    const [outputMode, setOutputMode] = useState<RedactionOutputMode>('surgical_cdr');
    const [defaultStyle, setDefaultStyle] = useState<RedactionStyle>('blackout');
    const [defaultReasonCode, setDefaultReasonCode] = useState<ExemptionReasonCode>('PRIVACY_REDACTED');
    const [antiInferencePadding, setAntiInferencePadding] = useState<boolean>(true);
    const [autoMaskCoupledMath, setAutoMaskCoupledMath] = useState<boolean>(true);
    const [underwriterAttestationBadge, setUnderwriterAttestationBadge] = useState<boolean>(true);

    // Filter & search state for entity queue
    const [entitySearch, setEntitySearch] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
    const [customPatternInput, setCustomPatternInput] = useState<string>('');
    const [customPatternIsRegex, setCustomPatternIsRegex] = useState<boolean>(false);
    const [customPatternCaseSensitive, setCustomPatternCaseSensitive] = useState<boolean>(false);

    // Visual PDF Canvas vs Structured Text Inspector state
    const [previewMode, setPreviewMode] = useState<'visual_canvas' | 'text_inspector'>('visual_canvas');
    const [isRenderingPageCanvas, setIsRenderingPageCanvas] = useState<boolean>(false);
    const [canvasRenderFailed, setCanvasRenderFailed] = useState<boolean>(false);
    const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({ width: 612, height: 792 });
    const [dragStartPt, setDragStartPt] = useState<{ x: number; y: number } | null>(null);
    const [dragCurrentPt, setDragCurrentPt] = useState<{ x: number; y: number } | null>(null);

    // Undo / Redo history stack
    const [historyPast, setHistoryPast] = useState<RedactionHistorySnapshot[]>([]);
    const [historyFuture, setHistoryFuture] = useState<RedactionHistorySnapshot[]>([]);

    // Custom rectangular zones (e.g., bank stamps, signatures, logos)
    const [customRects, setCustomRects] = useState<CustomRectItem[]>([]);
    const [newRectLabel, setNewRectLabel] = useState<string>('Bank Stamp / Signature Zone');
    const [newRectX, setNewRectX] = useState<number>(40);
    const [newRectY, setNewRectY] = useState<number>(48);
    const [newRectW, setNewRectW] = useState<number>(240);
    const [newRectH, setNewRectH] = useState<number>(28);
    const [newRectAllPages, setNewRectAllPages] = useState<boolean>(true);

    // Live redaction outcome & forensic report (including Mode A Burn-In verification)
    const [redactionOutcome, setRedactionOutcome] = useState<RedactionExecutionOutcome | null>(null);
    const [modeAForensicReport, setModeAForensicReport] = useState<ForensicVerificationReport | null>(null);
    const [isVerifyingModeA, setIsVerifyingModeA] = useState<boolean>(false);

    // Encrypted .kivaro-vault state
    const [vaultPassphrase, setVaultPassphrase] = useState<string>('');
    const [showVaultPassphrase, setShowVaultPassphrase] = useState<boolean>(false);
    const [generatedVaultText, setGeneratedVaultText] = useState<string>('');
    const [vaultRestoreInput, setVaultRestoreInput] = useState<string>('');
    const [vaultStatusMsg, setVaultStatusMsg] = useState<string | null>(null);
    const [copiedHashKind, setCopiedHashKind] = useState<'input' | 'output' | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const vaultFileInputRef = useRef<HTMLInputElement | null>(null);
    const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const tabButtonRefs = useRef<Record<WorkbenchTab, HTMLButtonElement | null>>({
        redaction_studio: null,
        math_guard: null,
        deep_cdr_xray: null,
        forensic_proof: null,
        vault_and_logs: null,
    });
    const dispatcherRef = useRef<PdfScrubberWorkerDispatcher | null>(null);
    const originalPdfBytesRef = useRef<Uint8Array | null>(null);
    const copyTimerRef = useRef<number | null>(null);
    const [isBurningFlattenedPdf, setIsBurningFlattenedPdf] = useState<boolean>(false);

    useEffect(() => {
        dispatcherRef.current = createPdfScrubberWorkerDispatcher();
        return () => {
            dispatcherRef.current?.dispose();
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    // Recompute live math warnings whenever entities or transactions change
    const liveMathWarnings = useMemo(() => {
        if (!parsed) return [];
        return detectFinancialMathLeaks(parsed.transactions, parsed.entities);
    }, [parsed]);

    const currentPageModel = useMemo(() => {
        if (!parsed || parsed.pages.length === 0) return null;
        return parsed.pages[Math.min(selectedPageIdx, parsed.pages.length - 1)];
    }, [parsed, selectedPageIdx]);

    // Debounced redaction & forensic verification so rapid toggling stays responsive
    useEffect(() => {
        setModeAForensicReport(null);
        if (!parsed) {
            setRedactionOutcome(null);
            return;
        }
        const timerId = window.setTimeout(() => {
            try {
                const outcome = applyPdfRedactionsAndSanitize(parsed, {
                    outputMode,
                    defaultStyle,
                    defaultReasonCode,
                    antiInferencePadding,
                    scrubAll12Surfaces: true,
                    autoMaskCoupledMath,
                    underwriterAttestationBadge,
                    customRectangles: customRects
                });
                setRedactionOutcome(outcome);
            } catch (err: unknown) {
                setErrorMessage(err instanceof Error ? err.message : String(err));
            }
        }, 120);
        return () => window.clearTimeout(timerId);
    }, [
        parsed,
        outputMode,
        defaultStyle,
        defaultReasonCode,
        antiInferencePadding,
        autoMaskCoupledMath,
        underwriterAttestationBadge,
        customRects
    ]);

    const pushHistorySnapshot = useCallback(() => {
        if (!parsed) return;
        const snap: RedactionHistorySnapshot = {
            entities: parsed.entities.map((e) => ({ ...e })),
            transactions: parsed.transactions.map((t) => ({ ...t })),
            customRects: customRects.map((r) => ({ ...r })),
        };
        setHistoryPast((prev) => [...prev.slice(-24), snap]);
        setHistoryFuture([]);
    }, [parsed, customRects]);

    const handleUndo = useCallback(() => {
        if (!parsed || historyPast.length === 0) return;
        const prevSnap = historyPast[historyPast.length - 1];
        const currentSnap: RedactionHistorySnapshot = {
            entities: parsed.entities.map((e) => ({ ...e })),
            transactions: parsed.transactions.map((t) => ({ ...t })),
            customRects: customRects.map((r) => ({ ...r })),
        };
        setHistoryPast((prev) => prev.slice(0, -1));
        setHistoryFuture((prev) => [currentSnap, ...prev.slice(0, 24)]);
        setParsed({
            ...parsed,
            entities: prevSnap.entities,
            transactions: prevSnap.transactions,
            mathWarnings: detectFinancialMathLeaks(prevSnap.transactions, prevSnap.entities),
        });
        setCustomRects(prevSnap.customRects);
        setStatusBanner('Undid last redaction change.');
    }, [parsed, historyPast, customRects]);

    const handleRedo = useCallback(() => {
        if (!parsed || historyFuture.length === 0) return;
        const nextSnap = historyFuture[0];
        const currentSnap: RedactionHistorySnapshot = {
            entities: parsed.entities.map((e) => ({ ...e })),
            transactions: parsed.transactions.map((t) => ({ ...t })),
            customRects: customRects.map((r) => ({ ...r })),
        };
        setHistoryFuture((prev) => prev.slice(1));
        setHistoryPast((prev) => [...prev.slice(-24), currentSnap]);
        setParsed({
            ...parsed,
            entities: nextSnap.entities,
            transactions: nextSnap.transactions,
            mathWarnings: detectFinancialMathLeaks(nextSnap.transactions, nextSnap.entities),
        });
        setCustomRects(nextSnap.customRects);
        setStatusBanner('Redid redaction change.');
    }, [parsed, historyFuture, customRects]);

    useEffect(() => {
        if (!parsed) return;
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) handleRedo();
                else handleUndo();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [parsed, handleUndo, handleRedo]);

    // Render real PDF page + live redaction overlays on the interactive HTML5 canvas
    useEffect(() => {
        if (!parsed || activeTab !== 'redaction_studio' || previewMode !== 'visual_canvas') return;
        const rawBytes = originalPdfBytesRef.current;
        const canvas = pdfCanvasRef.current;
        if (!rawBytes || !canvas) return;

        let cancelled = false;
        setIsRenderingPageCanvas(true);
        setCanvasRenderFailed(false);

        (async () => {
            let srcPdf: PdfJsDocument | null = null;
            try {
                const pdfjsLib = await loadBrowserPdfJs();
                if (!pdfjsLib || cancelled) {
                    if (!cancelled) setCanvasRenderFailed(true);
                    return;
                }
                srcPdf = await pdfjsLib.getDocument({
                    data: new Uint8Array(rawBytes),
                    useSystemFonts: true,
                    isEvalSupported: false,
                }).promise;
                if (cancelled || !srcPdf) return;
                const pageNum = Math.min(Math.max(1, selectedPageIdx + 1), srcPdf.numPages);
                const page = await srcPdf.getPage(pageNum);
                const baseVp = page.getViewport({ scale: 1.0 });
                const renderScale = 1.5;
                const vp = page.getViewport({ scale: renderScale });
                if (cancelled) return;

                canvas.width = Math.round(vp.width);
                canvas.height = Math.round(vp.height);
                setCanvasDims({ width: baseVp.width, height: baseVp.height });
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                await page.render({ canvasContext: ctx, viewport: vp }).promise;
                if (cancelled) return;

                // Paint live preview of active redaction boxes directly onto the rendered PDF page
                const boxes = (redactionOutcome?.redactionBoxes || []).filter(
                    (b) => b.pageIndex === selectedPageIdx
                );
                for (const box of boxes) {
                    const sx = canvas.width / Math.max(1, box.pageWidth || baseVp.width);
                    const sy = canvas.height / Math.max(1, box.pageHeight || baseVp.height);
                    const isTopLeft = box.anchor === 'top-left';
                    const rx = Math.max(0, box.x * sx - (isTopLeft ? 0 : 2));
                    const rw = Math.max(isTopLeft ? 10 : 16, box.width * sx + (isTopLeft ? 0 : 4));
                    const rh = Math.max(isTopLeft ? 10 : 14, box.height * sy + (isTopLeft ? 0 : 4));
                    const ry = isTopLeft
                        ? Math.max(0, box.y * sy)
                        : Math.max(0, (box.y - box.height * 0.78) * sy - 2);

                    const r = Math.round(box.fillRgb[0] * 255);
                    const g = Math.round(box.fillRgb[1] * 255);
                    const b = Math.round(box.fillRgb[2] * 255);
                    ctx.save();
                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.92)`;
                    ctx.fillRect(rx, ry, rw, rh);
                    ctx.strokeStyle = isTopLeft ? '#10b981' : '#f43f5e';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(rx, ry, rw, rh);
                    if (box.labelText) {
                        const isLight = (r + g + b) / 3 > 160;
                        ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
                        ctx.font = `bold ${Math.max(9, Math.round(rh * 0.5))}px monospace`;
                        ctx.textBaseline = 'middle';
                        ctx.fillText(box.labelText.slice(0, 28), rx + 4, ry + rh / 2, Math.max(8, rw - 8));
                    }
                    ctx.restore();
                }
            } catch {
                if (!cancelled) {
                    setCanvasRenderFailed(true);
                }
            } finally {
                srcPdf?.destroy?.();
                if (!cancelled) setIsRenderingPageCanvas(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [parsed, activeTab, previewMode, selectedPageIdx, redactionOutcome]);

    const handleLoadBytes = useCallback(
        async (bytes: Uint8Array, fileName: string, presetToApply: FinancialPresetId): Promise<boolean> => {
            originalPdfBytesRef.current = bytes;
            setIsLoading(true);
            setErrorMessage(null);
            setStatusBanner(null);
            setSelectedPageIdx(0);
            setGeneratedVaultText('');
            setVaultStatusMsg(null);
            setModeAForensicReport(null);
            setHistoryPast([]);
            setHistoryFuture([]);

            try {
                if (dispatcherRef.current) {
                    const outcome = await dispatcherRef.current.parse(bytes, fileName, presetToApply);
                    setParsed(outcome.result);
                    setExecutionMode(outcome.executionMode);
                    setActivePreset(presetToApply);
                } else {
                    const res = parseFinancialPdfFile(bytes, fileName, presetToApply);
                    setParsed(res);
                    setExecutionMode('main-thread-fallback');
                    setActivePreset(presetToApply);
                }
                return true;
            } catch (err: unknown) {
                if (isPdfScrubberCancelledError(err)) return false;
                setErrorMessage(err instanceof Error ? err.message : 'Unable to parse PDF file.');
                return false;
            } finally {
                setIsLoading(false);
            }
        },
        []
    );

    const handleResetWorkspace = useCallback(() => {
        dispatcherRef.current?.cancelCurrent('Workspace reset by user.');
        originalPdfBytesRef.current = null;
        setParsed(null);
        setRedactionOutcome(null);
        setActiveSampleId(null);
        setCustomRects([]);
        setSelectedPageIdx(0);
        setActiveTab('redaction_studio');
        setErrorMessage(null);
        setStatusBanner(null);
        setEntitySearch('');
        setCategoryFilter('ALL');
        setCustomPatternInput('');
        setGeneratedVaultText('');
        setVaultRestoreInput('');
        setVaultStatusMsg(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }, []);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        setActiveSampleId(null);
        setCustomRects([]);
        await handleLoadBytes(new Uint8Array(buf), file.name, activePreset);
        e.target.value = '';
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        setActiveSampleId(null);
        setCustomRects([]);
        await handleLoadBytes(new Uint8Array(buf), file.name, activePreset);
    };

    const handleSelectSample = async (
        sampleId: 'enterprise_bank_statement' | 'hybrid_b2b_tax_invoice' | 'payroll_w2_remittance'
    ) => {
        try {
            const sample = generateSampleFinancialPdf(sampleId);
            setCustomRects([]);
            const ok = await handleLoadBytes(sample.bytes, sample.fileName, sample.recommendedPreset);
            if (ok) {
                setActiveSampleId(sampleId);
                const presetLabel =
                    WORKFLOW_PRESETS.find((p) => p.id === sample.recommendedPreset)?.name ??
                    sample.recommendedPreset;
                setStatusBanner(`Loaded sample "${sample.fileName}" with ${presetLabel} preset.`);
            }
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : 'Unable to generate sample PDF.');
        }
    };

    const handlePresetChange = (presetId: FinancialPresetId) => {
        setActivePreset(presetId);
        if (!parsed) return;
        pushHistorySnapshot();
        const clonedEntities = parsed.entities.map((e) => ({ ...e }));
        const clonedTx = parsed.transactions.map((t) => ({ ...t }));
        applyPresetToEntitiesAndTransactions(presetId, clonedEntities, clonedTx);
        const mathWarnings = detectFinancialMathLeaks(clonedTx, clonedEntities);
        setParsed({
            ...parsed,
            entities: clonedEntities,
            transactions: clonedTx,
            mathWarnings
        });
    };

    const handleToggleEntity = (entityId: string) => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) =>
            e.id === entityId ? { ...e, selected: !e.selected } : e
        );
        setParsed({
            ...parsed,
            entities: updatedEntities,
            mathWarnings: detectFinancialMathLeaks(parsed.transactions, updatedEntities)
        });
    };

    const handleUpdateEntityStyle = (entityId: string, style: RedactionStyle) => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => {
            if (e.id !== entityId) return e;
            const next = { ...e, style };
            next.maskedPreview = formatRedactedReplacement(next, {
                antiInferencePadding,
                underwriterAttestationBadge
            });
            return next;
        });
        setParsed({ ...parsed, entities: updatedEntities });
    };

    const handleUpdateEntityReason = (entityId: string, reasonCode: ExemptionReasonCode) => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => {
            if (e.id !== entityId) return e;
            const next = { ...e, reasonCode };
            next.maskedPreview = formatRedactedReplacement(next, {
                antiInferencePadding,
                underwriterAttestationBadge
            });
            return next;
        });
        setParsed({ ...parsed, entities: updatedEntities });
    };

    const handleBulkSelectEntities = (selectAll: boolean) => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => ({ ...e, selected: selectAll }));
        setParsed({
            ...parsed,
            entities: updatedEntities,
            mathWarnings: detectFinancialMathLeaks(parsed.transactions, updatedEntities)
        });
    };

    const handleAddCustomPatternMatch = () => {
        if (!parsed || !customPatternInput.trim()) return;
        const term = customPatternInput.trim();
        if (term.length > 200) {
            setErrorMessage('Custom pattern is too long (maximum 200 characters).');
            return;
        }
        let matcher: RegExp;
        try {
            const flags = customPatternCaseSensitive ? 'g' : 'gi';
            if (customPatternIsRegex) {
                // ReDoS guard: reject nested quantifiers, repeated quantified groups, and quantified backreferences
                const hasNestedQuantifier =
                    /\([^)]*(?:[+*]|\{\d+,\d*\})[^)]*\)\s*(?:[+*?]|\{\d+)/.test(term) ||
                    /(?:[+*]|\{\d+,\d*\})\s*(?:[+*]|\{\d+)/.test(term) ||
                    /\\[1-9]\s*(?:[+*]|\{\d+)/.test(term);
                if (hasNestedQuantifier) {
                    setErrorMessage(
                        'Rejected unsafe regex pattern (nested or catastrophic quantifiers are blocked to prevent browser freezes).'
                    );
                    return;
                }
                matcher = new RegExp(term, flags);
            } else {
                const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                matcher = new RegExp(escaped, flags);
            }
        } catch (err: unknown) {
            setErrorMessage(
                `Invalid regex pattern "${term}": ${err instanceof Error ? err.message : String(err)}`
            );
            return;
        }

        pushHistorySnapshot();
        setErrorMessage(null);
        const newEntities: DetectedPiiEntity[] = [...parsed.entities];
        let added = 0;

        for (const page of parsed.pages) {
            for (const line of page.lines) {
                matcher.lastIndex = 0;
                let m: RegExpExecArray | null;
                let guard = 0;
                while ((m = matcher.exec(line.text)) !== null && guard < 100) {
                    guard++;
                    const exactRaw = m[0];
                    if (!exactRaw) {
                        matcher.lastIndex++;
                        continue;
                    }
                    const idx = m.index;
                    const charW = Math.max(5.5, line.fontSize * 0.54);
                    const estX = Number((line.x + idx * charW).toFixed(1));
                    const duplicate = newEntities.some(
                        (e) =>
                            e.pageIndex === page.pageIndex &&
                            e.lineIndex === line.lineIndex &&
                            e.rawValue === exactRaw &&
                            Math.abs(e.bbox.x - estX) < 4
                    );
                    if (duplicate) continue;

                    added++;
                    const id = `pii_custom_${Date.now()}_${added}`;
                    const ent: DetectedPiiEntity = {
                        id,
                        category: 'CUSTOM_PATTERN',
                        label: `Custom ${customPatternIsRegex ? 'Regex' : 'Match'} ("${exactRaw.slice(0, 28)}")`,
                        rawValue: exactRaw,
                        maskedPreview: '[REDACTED: CUSTOM PATTERN]',
                        tokenizedValue: `[CUSTOM_${String(added).padStart(2, '0')}]`,
                        confidence: 'MANUAL',
                        validatorName: customPatternIsRegex
                            ? 'User Custom Regex Rule'
                            : 'User Custom Keyword Rule',
                        jurisdiction: 'CUSTOM',
                        pageIndex: page.pageIndex,
                        lineIndex: line.lineIndex,
                        bbox: {
                            pageIndex: page.pageIndex,
                            x: estX,
                            y: Number(line.y.toFixed(1)),
                            width: Number(Math.max(28, exactRaw.length * charW + 6).toFixed(1)),
                            height: Number(line.height.toFixed(1))
                        },
                        selected: true,
                        style: defaultStyle,
                        reasonCode: defaultReasonCode
                    };
                    ent.maskedPreview = formatRedactedReplacement(ent, {
                        antiInferencePadding,
                        underwriterAttestationBadge,
                    });
                    newEntities.push(ent);
                }
            }
        }
        setParsed({ ...parsed, entities: newEntities });
        setCustomPatternInput('');
        setStatusBanner(
            added > 0
                ? `Added ${added} custom redaction target(s) matching ${customPatternIsRegex ? `/${term}/` : `"${term}"`}.`
                : `No text lines matched ${customPatternIsRegex ? `/${term}/` : `"${term}"`} in the current PDF.`
        );
    };

    const handleAddCustomRect = () => {
        pushHistorySnapshot();
        const item: CustomRectItem = {
            id: `rect_${Date.now()}`,
            pageIndex: selectedPageIdx,
            x: Number(newRectX) || 40,
            y: Number(newRectY) || 48,
            width: Math.max(12, Number(newRectW) || 200),
            height: Math.max(10, Number(newRectH) || 28),
            label: newRectLabel.trim() || '[CUSTOM ZONE REDACTED]',
            repeatAllPages: newRectAllPages
        };
        setCustomRects((prev) => [...prev, item]);
    };

    const handleRemoveCustomRect = (id: string) => {
        pushHistorySnapshot();
        setCustomRects((prev) => prev.filter((r) => r.id !== id));
    };

    const getCanvasPdfPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
        const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
        const pageW = currentPageModel?.width || canvasDims.width || 612;
        const pageH = currentPageModel?.height || canvasDims.height || 792;
        return {
            x: Number((relX * pageW).toFixed(1)),
            y: Number((relY * pageH).toFixed(1)),
        };
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const pt = getCanvasPdfPoint(e);
        setDragStartPt(pt);
        setDragCurrentPt(pt);
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!dragStartPt) return;
        setDragCurrentPt(getCanvasPdfPoint(e));
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!dragStartPt) return;
        const endPt = getCanvasPdfPoint(e);
        const rx = Math.min(dragStartPt.x, endPt.x);
        const ry = Math.min(dragStartPt.y, endPt.y);
        const rw = Math.abs(endPt.x - dragStartPt.x);
        const rh = Math.abs(endPt.y - dragStartPt.y);
        setDragStartPt(null);
        setDragCurrentPt(null);
        if (rw >= 10 && rh >= 8) {
            pushHistorySnapshot();
            const item: CustomRectItem = {
                id: `rect_${Date.now()}`,
                pageIndex: selectedPageIdx,
                x: Number(rx.toFixed(1)),
                y: Number(ry.toFixed(1)),
                width: Number(rw.toFixed(1)),
                height: Number(rh.toFixed(1)),
                label: newRectLabel.trim() || '[CUSTOM ZONE]',
                repeatAllPages: newRectAllPages,
            };
            setCustomRects((prev) => [...prev, item]);
            setStatusBanner(
                `Added visual redaction zone "${item.label}" (${item.width}×${item.height} pt) on ${item.repeatAllPages ? 'all pages' : `Page ${selectedPageIdx + 1}`}.`
            );
        }
    };

    const handleToggleTransactionFlag = (
        rowIndex: number,
        field: 'redactRow' | 'redactAmount' | 'redactBalance'
    ) => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => ({ ...e }));
        const entMap = new Map<string, DetectedPiiEntity>();
        for (const e of updatedEntities) entMap.set(e.id, e);

        const updatedTx = parsed.transactions.map((tx) => {
            if (tx.rowIndex !== rowIndex) return tx;
            const nextVal = !tx[field];
            const nextTx = { ...tx, [field]: nextVal };
            if (field === 'redactRow' && nextVal) {
                nextTx.redactAmount = true;
            }
            for (const id of nextTx.linkedEntityIds) {
                const ent = entMap.get(id);
                if (!ent) continue;
                if (nextTx.redactRow) ent.selected = true;
                else if (ent.category === 'CURRENCY_AMOUNT') ent.selected = nextTx.redactAmount;
                else if (ent.category === 'RUNNING_BALANCE') ent.selected = nextTx.redactBalance;
            }
            return nextTx;
        });

        setParsed({
            ...parsed,
            entities: updatedEntities,
            transactions: updatedTx,
            mathWarnings: detectFinancialMathLeaks(updatedTx, updatedEntities)
        });
    };

    const handleLockAllMathLeaks = () => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => ({ ...e }));
        const entMap = new Map<string, DetectedPiiEntity>();
        for (const e of updatedEntities) entMap.set(e.id, e);

        for (const w of liveMathWarnings) {
            for (const cId of w.coupledEntityIds) {
                const ent = entMap.get(cId);
                if (ent) ent.selected = true;
            }
        }
        const updatedTx = parsed.transactions.map((tx) => ({
            ...tx,
            redactBalance: true
        }));
        for (const e of updatedEntities) {
            if (e.category === 'RUNNING_BALANCE') e.selected = true;
        }
        setParsed({
            ...parsed,
            entities: updatedEntities,
            transactions: updatedTx,
            mathWarnings: detectFinancialMathLeaks(updatedTx, updatedEntities)
        });
        setStatusBanner('Locked all coupled running balances and summary equations. Zero math reverse-engineering leaks remain.');
    };

    const handleRedactPersonalSpendOnly = () => {
        if (!parsed) return;
        pushHistorySnapshot();
        const updatedEntities = parsed.entities.map((e) => ({ ...e }));
        const entMap = new Map<string, DetectedPiiEntity>();
        for (const e of updatedEntities) entMap.set(e.id, e);

        const updatedTx = parsed.transactions.map((tx) => {
            const isSpend = tx.category === 'PERSONAL_SPEND' || tx.category === 'WIRE_TRANSFER';
            for (const id of tx.linkedEntityIds) {
                const ent = entMap.get(id);
                if (!ent) continue;
                if (ent.category === 'CURRENCY_AMOUNT') ent.selected = isSpend;
                if (ent.category === 'RUNNING_BALANCE') ent.selected = true;
            }
            return {
                ...tx,
                redactRow: isSpend,
                redactAmount: isSpend,
                redactBalance: true
            };
        });

        setParsed({
            ...parsed,
            entities: updatedEntities,
            transactions: updatedTx,
            mathWarnings: detectFinancialMathLeaks(updatedTx, updatedEntities)
        });
        setStatusBanner('Masked all Personal Spend rows and locked Running Balances while keeping Payroll/Deposit rows visible.');
    };

    // File download helpers (Safari/iOS-safe delayed Blob URL revocation)
    const triggerBlobDownload = (bytesOrText: Uint8Array | string, fileName: string, mimeType: string) => {
        const blob =
            typeof bytesOrText === 'string'
                ? new Blob([bytesOrText], { type: mimeType })
                : new Blob([bytesOrText as unknown as BlobPart], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 10_000);
    };

    const handleVerifyModeABytes = async (): Promise<Uint8Array | null> => {
        if (!parsed || !redactionOutcome || !originalPdfBytesRef.current) return null;
        setIsVerifyingModeA(true);
        try {
            const burnedBytes = await renderVisualBurnInFlattenedPdf(
                originalPdfBytesRef.current,
                redactionOutcome.redactionBoxes
            );
            if (burnedBytes && burnedBytes.length > 0) {
                const selectedEntities = parsed.entities.filter((e) => e.selected);
                const report = verifyBurnInFlattenedPdfForensics(parsed, burnedBytes, selectedEntities);
                setModeAForensicReport(report);
                return burnedBytes;
            }
            return null;
        } finally {
            setIsVerifyingModeA(false);
        }
    };

    const handleDownloadScrubbedPdf = async () => {
        if (!redactionOutcome) return;
        if (outputMode === 'burn_in_flattened' && originalPdfBytesRef.current) {
            setIsBurningFlattenedPdf(true);
            try {
                const burnedBytes = await handleVerifyModeABytes();
                if (burnedBytes && burnedBytes.length > 0) {
                    const flattenedName = redactionOutcome.redactedFileName.replace(
                        /_scrubbed_verified\.pdf$/i,
                        '_burned_flattened.pdf'
                    );
                    triggerBlobDownload(burnedBytes, flattenedName, 'application/pdf');
                    setStatusBanner('Downloaded & verified True Pixel-Flattened PDF (logos & layout preserved, zero selectable text under redactions, SHA-256 synced).');
                    return;
                }
                setErrorMessage(
                    'Mode A pixel burn-in rasterization could not complete (PDF.js renderer unavailable for this file). Download aborted so an unflattened vector PDF is not silently exported; switch to Mode B (Surgical Vector CDR) if you want a clean vector export.'
                );
                return;
            } finally {
                setIsBurningFlattenedPdf(false);
            }
        }
        triggerBlobDownload(
            redactionOutcome.redactedPdfBytes,
            redactionOutcome.redactedFileName,
            'application/pdf'
        );
    };

    const handleDownloadCertificateJson = async () => {
        if (!parsed || !redactionOutcome) return;
        let effectiveReport = redactionOutcome.forensicReport;
        if (outputMode === 'burn_in_flattened') {
            if (modeAForensicReport) {
                effectiveReport = modeAForensicReport;
            } else {
                const burnedBytes = await handleVerifyModeABytes();
                if (burnedBytes && burnedBytes.length > 0) {
                    effectiveReport = verifyBurnInFlattenedPdfForensics(
                        parsed,
                        burnedBytes,
                        parsed.entities.filter((e) => e.selected)
                    );
                }
            }
        }
        const certJson = generateComplianceCertificateJson(parsed, redactionOutcome, activePreset, {
            forensicReport: effectiveReport,
            outputMode,
        });
        const base = parsed.metadata.fileName.replace(/\.pdf$/i, '');
        triggerBlobDownload(certJson, `${base}_redaction_certificate.json`, 'application/json');
    };

    const handleCopySha256 = async (value: string, kind: 'input' | 'output') => {
        let copied = false;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(value);
                copied = true;
            }
        } catch {
            copied = false;
        }
        if (!copied) {
            try {
                const ta = document.createElement('textarea');
                ta.value = value;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                copied = document.execCommand('copy');
                document.body.removeChild(ta);
            } catch {
                copied = false;
            }
        }
        if (copied) {
            setCopiedHashKind(kind);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedHashKind((prev) => (prev === kind ? null : prev));
                copyTimerRef.current = null;
            }, 2000);
        }
    };

    const handleDownloadPrivilegeLogCsv = () => {
        if (!parsed) return;
        const csv = exportPrivilegeLogCsv(parsed, true);
        const base = parsed.metadata.fileName.replace(/\.pdf$/i, '');
        triggerBlobDownload(csv, `${base}_privilege_log.csv`, 'text/csv;charset=utf-8');
    };

    const handleDownloadPrivilegeLogXlsx = () => {
        if (!parsed) return;
        const xlsx = exportPrivilegeLogXlsx(parsed);
        const base = parsed.metadata.fileName.replace(/\.pdf$/i, '');
        triggerBlobDownload(
            xlsx,
            `${base}_privilege_log.xlsx`,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
    };

    const handleCreateEncryptedVault = () => {
        if (!parsed) return;
        setVaultStatusMsg(null);
        try {
            const vaultStr = encryptRedactionVault(parsed, vaultPassphrase, {
                customRectangles: customRects,
            });
            setGeneratedVaultText(vaultStr);
            const base = parsed.metadata.fileName.replace(/\.pdf$/i, '');
            triggerBlobDownload(vaultStr, `${base}.kivaro-vault`, 'application/json');
            setVaultStatusMsg('Encrypted .kivaro-vault generated and downloaded locally (PBKDF2-HMAC-SHA256 + CTR-HMAC).');
        } catch (err: unknown) {
            setVaultStatusMsg(err instanceof Error ? err.message : String(err));
        }
    };

    const handleVaultFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            setVaultRestoreInput(text);
            setVaultStatusMsg(`Loaded vault file "${file.name}". Enter passphrase above and click Decrypt & Restore.`);
        } catch (err: unknown) {
            setVaultStatusMsg(err instanceof Error ? err.message : 'Unable to read vault file.');
        } finally {
            e.target.value = '';
        }
    };

    const handleRestoreFromVault = () => {
        if (!parsed || !vaultRestoreInput.trim()) return;
        setVaultStatusMsg(null);
        try {
            pushHistorySnapshot();
            const unlocked = decryptRedactionVault(vaultRestoreInput.trim(), vaultPassphrase);
            const restoredMap = new Map(unlocked.entities.map((e) => [e.id, e]));
            const updatedEntities = parsed.entities.map((e) => {
                const match = restoredMap.get(e.id);
                if (!match) return e;
                const next = {
                    ...e,
                    selected: match.selected,
                    style: match.style,
                    reasonCode: match.reasonCode
                };
                next.maskedPreview = formatRedactedReplacement(next, {
                    antiInferencePadding,
                    underwriterAttestationBadge
                });
                return next;
            });
            const txFlagMap = new Map(
                (unlocked.transactionFlags || []).map((tf) => [tf.rowIndex, tf])
            );
            const updatedTransactions = parsed.transactions.map((t) => {
                const tf = txFlagMap.get(t.rowIndex);
                return tf
                    ? {
                        ...t,
                        redactRow: tf.redactRow,
                        redactAmount: tf.redactAmount,
                        redactBalance: tf.redactBalance,
                    }
                    : t;
            });
            if (Array.isArray(unlocked.customRectangles)) {
                setCustomRects(unlocked.customRectangles);
            }
            setParsed({
                ...parsed,
                entities: updatedEntities,
                transactions: updatedTransactions,
                mathWarnings: detectFinancialMathLeaks(updatedTransactions, updatedEntities)
            });
            setVaultStatusMsg(
                `Restored ${unlocked.entities.length} entity states${unlocked.customRectangles?.length ? `, ${unlocked.customRectangles.length} custom zone(s)` : ''} from encrypted vault (${unlocked.fileName}).`
            );
        } catch (err: unknown) {
            setVaultStatusMsg(err instanceof Error ? err.message : String(err));
        }
    };

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, tabId: WorkbenchTab) => {
        const idx = WORKBENCH_TAB_ORDER.indexOf(tabId);
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % WORKBENCH_TAB_ORDER.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + WORKBENCH_TAB_ORDER.length) % WORKBENCH_TAB_ORDER.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = WORKBENCH_TAB_ORDER.length - 1;
        else return;
        e.preventDefault();
        const nextTab = WORKBENCH_TAB_ORDER[nextIdx];
        setActiveTab(nextTab);
        tabButtonRefs.current[nextTab]?.focus();
    };

    const filteredEntities = useMemo(() => {
        if (!parsed) return [];
        return parsed.entities.filter((e) => {
            if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
            if (entitySearch.trim()) {
                const q = entitySearch.toLowerCase();
                return (
                    e.label.toLowerCase().includes(q) ||
                    e.rawValue.toLowerCase().includes(q) ||
                    e.category.toLowerCase().includes(q) ||
                    e.jurisdiction.toLowerCase().includes(q) ||
                    e.validatorName.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [parsed, categoryFilter, entitySearch]);

    const selectedEntitiesCount = useMemo(
        () => (parsed ? parsed.entities.filter((e) => e.selected).length : 0),
        [parsed]
    );

    const exposedSurfacesCount = useMemo(
        () =>
            parsed
                ? parsed.metadata.surfaces.filter((s) => s.statusInOriginal === 'EXPOSED').length
                : 0,
        [parsed]
    );

    const activePresetMeta =
        WORKFLOW_PRESETS.find((p) => p.id === activePreset) ?? WORKFLOW_PRESETS[0];

    return (
        <div className="space-y-5 w-full min-w-0 max-w-full overflow-x-hidden text-slate-900 dark:text-slate-100">
            {/* Shared Hidden File Inputs */}
            <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                aria-label="Upload PDF bank statement, invoice, or tax document"
                onChange={handleFileUpload}
                className="hidden"
            />
            <input
                ref={vaultFileInputRef}
                type="file"
                accept=".kivaro-vault,.json,application/json"
                aria-label="Upload encrypted .kivaro-vault sidecar file"
                onChange={handleVaultFileUpload}
                className="hidden"
            />

            {/* =====================================================================
                STATE 1: CLEAN ENTERPRISE DROPZONE & ON-DEMAND SAMPLE LAUNCHER
               ===================================================================== */}
            {!parsed ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    {/* Minimal Header */}
                    <div className="px-4 py-5 sm:px-6 sm:pt-6 sm:pb-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
                                <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                                <span>100% Local Browser Processing • Zero Upload • v{PDF_SCRUBBER_ENGINE_VERSION}</span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                                PDF Bank Statement &amp; Invoice Data Scrubber
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
                                Permanently excise IBANs, Card PANs, Routing/MICR, SSN/CNIC/GSTIN, ZATCA QR payloads, coupled running balances, and all 12 hidden PDF metadata surfaces.
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-60 cursor-pointer"
                        >
                            {isLoading ? <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin motion-reduce:animate-none" /> : <Upload aria-hidden="true" className="w-4 h-4" />}
                            <span>{isLoading ? 'Analyzing PDF...' : 'Select Financial PDF'}</span>
                        </button>
                    </div>

                    {/* Focused Drag & Drop Canvas */}
                    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label="Drop a PDF bank statement, invoice, or payroll document here, or press Enter to browse your device"
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            className={`cursor-pointer rounded-2xl border-2 border-dashed px-4 py-8 sm:px-6 sm:py-10 flex flex-col items-center justify-center text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isDragging
                                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 scale-[1.005]'
                                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/60 dark:bg-slate-800/30'
                                }`}
                        >
                            <div className="w-12 h-12 rounded-2xl bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3.5 shadow-2xs">
                                {isLoading ? <Loader2 aria-hidden="true" className="w-6 h-6 animate-spin motion-reduce:animate-none" /> : <Upload aria-hidden="true" className="w-6 h-6" />}
                            </div>
                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                Drop your Bank Statement, Tax Invoice, or Payroll PDF here
                            </p>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                or <span className="font-semibold text-emerald-600 dark:text-emerald-400 underline underline-offset-2">browse from your device</span> • Up to {MAX_SAFE_PDF_BYTES / (1024 * 1024)} MB • Processed strictly in local browser RAM
                            </p>
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                    True Stream Excision
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                    12-Surface Deep CDR
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                    Math Leak Guard
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                    SHA-256 Audit Proof
                                </span>
                            </div>
                        </div>

                        {/* On-Demand 1-Click Sample Financial Documents */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                                    <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Or try a 1-click sample document</span>
                                </div>
                                <span className="text-[11px] text-slate-600 dark:text-slate-400 hidden sm:inline">
                                    Loads only when clicked
                                </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {SAMPLE_FILES.map((s) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        disabled={isLoading}
                                        onClick={() => handleSelectSample(s.id)}
                                        className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 bg-white dark:bg-slate-900/80 transition-all group cursor-pointer disabled:opacity-60"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                            <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                                {s.title}
                                            </span>
                                            <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                                        </div>
                                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mb-2">
                                            {s.badge}
                                        </span>
                                        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                                            {s.subtitle}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Collapsible Technical & Privacy Disclosure */}
                        <details className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                            <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between select-none">
                                <span className="flex items-center gap-2">
                                    <Info aria-hidden="true" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>Technical Scope, 12-Surface Deep CDR &amp; Local Privacy Disclosure</span>
                                </span>
                                <span className="text-[11px] text-slate-600 dark:text-slate-400">Details</span>
                            </summary>
                            <div className="mt-2.5 space-y-1.5 leading-relaxed border-t border-slate-200/80 dark:border-slate-700/80 pt-2.5 text-[11px]">
                                <p>
                                    <strong>Privacy &amp; Local Execution:</strong> Your selected file contents are processed locally in your browser and are not uploaded to KivaroTools servers. The website may still load general analytics or other third-party website resources.
                                </p>
                                <p>
                                    <strong>True Content-Stream Excision vs. Cosmetic Overlays:</strong> Drawing black rectangles in standard PDF editors leaves underlying <code>Tj</code>/<code>TJ</code> string tokens intact in the content stream and retains prior revisions in incremental <code>%%EOF</code> save trailers. This engine parses PDF 1.7 streams (including RFC 1950/1951 <code>/FlateDecode</code> streams), excises selected substrings before compiling a fresh single-generation <code>xref</code> PDF (<code>%%EOF count = 1</code>), and strips all 12 internal metadata/annotation/attachment surfaces.
                                </p>
                                <p>
                                    <strong>Document Boundaries:</strong> Password-encrypted PDFs (<code>/Encrypt</code> dictionary) are rejected until unlocked so all internal streams can be inspected. Image-only scanned PDFs without an extractable text or OCR layer do not expose text operators to regex/checksum scanners; use custom rectangular zone redaction or Burn-In Flattened Mode for visual regions.
                                </p>
                            </div>
                        </details>
                    </div>
                </div>
            ) : null}

            {/* Error Alert */}
            {errorMessage && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 flex items-start justify-between gap-3 text-rose-800 dark:text-rose-200 text-sm"
                >
                    <div className="flex items-start gap-2.5 min-w-0">
                        <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                        <div className="min-w-0">
                            <p className="font-semibold text-xs sm:text-sm">PDF Processing Alert</p>
                            <p className="text-xs mt-0.5 break-words">{errorMessage}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setErrorMessage(null)}
                        aria-label="Dismiss error"
                        className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                        <X aria-hidden="true" className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Status Toast Banner */}
            {statusBanner && (
                <div role="status" aria-live="polite" className="rounded-xl border border-emerald-200 dark:border-emerald-900/80 bg-emerald-50/90 dark:bg-emerald-950/40 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200">
                    <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">{statusBanner}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setStatusBanner(null)}
                        className="min-h-[44px] sm:min-h-[32px] px-2 rounded-lg text-emerald-700 dark:text-emerald-300 hover:underline font-semibold shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* =====================================================================
                STATE 2: FOCUSED ENTERPRISE REDACTION WORKBENCH
               ===================================================================== */}
            {parsed && (
                <div className="space-y-4">
                    {/* Compact 2-Row Unified Document Command Bar */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                        {/* Row 1: Document Identity (Left) + Primary Actions (Right) */}
                        <div className="px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800">
                            {/* Active Document Identity */}
                            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
                                    <FileText aria-hidden="true" className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2
                                            className="text-sm sm:text-base font-bold text-slate-900 dark:text-white break-all sm:break-normal sm:truncate max-w-full"
                                            title={parsed.metadata.fileName}
                                        >
                                            {parsed.metadata.fileName}
                                        </h2>
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                            {parsed.metadata.detectedDocType.replace(/_/g, ' ')}
                                        </span>
                                        {redactionOutcome?.forensicReport.passedAllChecks && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 shrink-0">
                                                <ShieldCheck aria-hidden="true" className="w-3 h-3" />
                                                0 Leaks Verified
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        PDF {parsed.metadata.pdfVersion} • {parsed.metadata.pageCount} page(s) • {formatBytes(parsed.metadata.fileSizeBytes)} • Parsed in {parsed.metadata.parseTimeMs.toFixed(1)} ms ({executionMode === 'worker' ? 'Worker' : 'Local Engine'})
                                    </p>
                                </div>
                            </div>

                            {/* Primary Document Actions */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-500 text-slate-700 dark:text-slate-200 transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    >
                                        <Upload aria-hidden="true" className="w-3.5 h-3.5" />
                                        <span>Open PDF</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleResetWorkspace}
                                        title="Close current PDF and return to upload screen"
                                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-300 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    >
                                        <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                                        <span>Close</span>
                                    </button>
                                </div>

                                {redactionOutcome && (
                                    <button
                                        type="button"
                                        disabled={isBurningFlattenedPdf}
                                        onClick={() => void handleDownloadScrubbedPdf()}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-60 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    >
                                        {isBurningFlattenedPdf ? (
                                            <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin motion-reduce:animate-none" />
                                        ) : (
                                            <Download aria-hidden="true" className="w-4 h-4" />
                                        )}
                                        <span>
                                            {isBurningFlattenedPdf
                                                ? 'Burning Pixels...'
                                                : `Download Scrubbed PDF (${formatBytes(redactionOutcome.redactedPdfBytes.length)})`}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Row 2: Dedicated Sample Switcher + 6-Preset Workflow Bar */}
                        <div className="px-4 sm:px-5 py-3 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 space-y-3">
                            {/* Sample Switcher */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                    <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-amber-500" />
                                    Sample Documents:
                                </span>
                                <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 p-1 w-full sm:w-auto">
                                    {SAMPLE_FILES.map((s) => {
                                        const isCurrent = activeSampleId === s.id;
                                        return (
                                            <button
                                                key={s.id}
                                                type="button"
                                                disabled={isLoading}
                                                onClick={() => handleSelectSample(s.id)}
                                                title={s.subtitle}
                                                className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold text-center truncate transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isCurrent
                                                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-2xs'
                                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                                    }`}
                                            >
                                                {s.shortTitle}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Workflow Presets */}
                            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-1.5">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:mr-1 shrink-0">
                                    <Sliders aria-hidden="true" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    Workflow Preset:
                                </span>
                                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                                    {WORKFLOW_PRESETS.map((preset) => {
                                        const isActive = activePreset === preset.id;
                                        return (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() => handlePresetChange(preset.id)}
                                                title={preset.description}
                                                className={`min-h-[44px] sm:min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-center truncate transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isActive
                                                    ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400 dark:hover:border-emerald-600'
                                                    }`}
                                            >
                                                {preset.shortLabel}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Active Preset Description */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                                <span className="px-2 py-0.5 rounded-md font-semibold bg-emerald-100/80 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 shrink-0">
                                    {activePresetMeta.shortBadge}
                                </span>
                                <span className="leading-snug">{activePresetMeta.description}</span>
                            </div>
                        </div>

                        {/* Unified 6-Column KPI Telemetry Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-100 dark:bg-slate-800 text-xs">
                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">PII &amp; PCI Queue</div>
                                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                                    {selectedEntitiesCount} / {parsed.entities.length} Selected
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                    {parsed.entities.filter((e) => e.confidence === 'CRITICAL_CHECKSUM').length} checksum-verified
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Math Leak Guard</div>
                                <div
                                    className={`text-sm font-bold mt-0.5 tabular-nums ${liveMathWarnings.length > 0
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                >
                                    {liveMathWarnings.length > 0
                                        ? `${liveMathWarnings.length} Coupled Leak(s)`
                                        : '0 Math Leaks'}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                    {autoMaskCoupledMath ? 'Auto-lock on export' : 'Manual review'}
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">12-Surface CDR</div>
                                <div className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
                                    {exposedSurfacesCount} / 12 Exposed
                                </div>
                                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                                    12 / 12 purged on export
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">QR &amp; Hybrid XML</div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                                    {parsed.metadata.decodedPayloads.length} Payload(s)
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                    ZATCA TLV &amp; Factur-X
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Transactions</div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                                    {parsed.transactions.length} Row(s)
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                    {parsed.transactions.filter((t) => t.redactRow || t.redactAmount || t.redactBalance).length} marked to scrub
                                </div>
                            </div>

                            <div className="bg-white dark:bg-slate-900 p-3 sm:p-3.5 min-w-0">
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Forensic Self-Test</div>
                                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                                    <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                        {redactionOutcome?.forensicReport.passedAllChecks ? 'PASSED' : 'Pending'}
                                    </span>
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                    %%EOF = 1 single-gen
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Safe-to-Share Readiness Strip + Undo / Redo Controls */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-700 dark:text-slate-200">Readiness:</span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${selectedEntitiesCount + customRects.length > 0 ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                                <Check aria-hidden="true" className="w-3 h-3" />
                                <span>{selectedEntitiesCount + customRects.length} Target(s) Masked</span>
                            </span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${liveMathWarnings.length === 0 || autoMaskCoupledMath ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'}`}>
                                {liveMathWarnings.length === 0 || autoMaskCoupledMath ? <Check aria-hidden="true" className="w-3 h-3" /> : <AlertTriangle aria-hidden="true" className="w-3 h-3" />}
                                <span>
                                    {liveMathWarnings.length === 0
                                        ? '0 Math Leaks'
                                        : autoMaskCoupledMath
                                            ? `${liveMathWarnings.length} Leak(s) Auto-Masked`
                                            : `${liveMathWarnings.length} Math Leak(s) Open`}
                                </span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                <Check aria-hidden="true" className="w-3 h-3" />
                                <span>12 CDR Surfaces Armed</span>
                            </span>
                            {redactionOutcome?.forensicReport.passedAllChecks && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                    <ShieldCheck aria-hidden="true" className="w-3 h-3" />
                                    <span>Safe to Share</span>
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handleUndo}
                                disabled={historyPast.length === 0}
                                aria-label="Undo last redaction change"
                                title="Undo (Ctrl+Z)"
                                className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                                <Undo2 aria-hidden="true" className="w-3.5 h-3.5" />
                                <span>Undo</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleRedo}
                                disabled={historyFuture.length === 0}
                                aria-label="Redo last redaction change"
                                title="Redo (Ctrl+Shift+Z)"
                                className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                                <Redo2 aria-hidden="true" className="w-3.5 h-3.5" />
                                <span>Redo</span>
                            </button>
                        </div>
                    </div>

                    {/* Clean Segmented 5-Tab Workbench Navigation (WCAG ARIA Tablist) */}
                    <div
                        role="tablist"
                        aria-label="PDF Scrubber Workbench Sections"
                        className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-200 dark:border-slate-800"
                    >
                        <button
                            ref={(el) => { tabButtonRefs.current.redaction_studio = el; }}
                            id="tab-redaction_studio"
                            role="tab"
                            type="button"
                            aria-selected={activeTab === 'redaction_studio'}
                            aria-controls="panel-redaction_studio"
                            tabIndex={activeTab === 'redaction_studio' ? 0 : -1}
                            onClick={() => setActiveTab('redaction_studio')}
                            onKeyDown={(e) => handleTabKeyDown(e, 'redaction_studio')}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${activeTab === 'redaction_studio'
                                ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                        >
                            <EyeOff aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>Redaction Studio</span>
                            <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${activeTab === 'redaction_studio'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}
                            >
                                {selectedEntitiesCount}/{parsed.entities.length}
                            </span>
                        </button>

                        <button
                            ref={(el) => { tabButtonRefs.current.math_guard = el; }}
                            id="tab-math_guard"
                            role="tab"
                            type="button"
                            aria-selected={activeTab === 'math_guard'}
                            aria-controls="panel-math_guard"
                            tabIndex={activeTab === 'math_guard' ? 0 : -1}
                            onClick={() => setActiveTab('math_guard')}
                            onKeyDown={(e) => handleTabKeyDown(e, 'math_guard')}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${activeTab === 'math_guard'
                                ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                        >
                            <Calculator aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>Transactions &amp; Math Guard</span>
                            <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${activeTab === 'math_guard'
                                    ? 'bg-white/20 text-white'
                                    : liveMathWarnings.length > 0
                                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}
                            >
                                {liveMathWarnings.length}
                            </span>
                        </button>

                        <button
                            ref={(el) => { tabButtonRefs.current.deep_cdr_xray = el; }}
                            id="tab-deep_cdr_xray"
                            role="tab"
                            type="button"
                            aria-selected={activeTab === 'deep_cdr_xray'}
                            aria-controls="panel-deep_cdr_xray"
                            tabIndex={activeTab === 'deep_cdr_xray' ? 0 : -1}
                            onClick={() => setActiveTab('deep_cdr_xray')}
                            onKeyDown={(e) => handleTabKeyDown(e, 'deep_cdr_xray')}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${activeTab === 'deep_cdr_xray'
                                ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                        >
                            <Layers aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>12-Surface Deep CDR</span>
                            <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${activeTab === 'deep_cdr_xray'
                                    ? 'bg-white/20 text-white'
                                    : exposedSurfacesCount > 0
                                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    }`}
                            >
                                {exposedSurfacesCount}/12
                            </span>
                        </button>

                        <button
                            ref={(el) => { tabButtonRefs.current.forensic_proof = el; }}
                            id="tab-forensic_proof"
                            role="tab"
                            type="button"
                            aria-selected={activeTab === 'forensic_proof'}
                            aria-controls="panel-forensic_proof"
                            tabIndex={activeTab === 'forensic_proof' ? 0 : -1}
                            onClick={() => setActiveTab('forensic_proof')}
                            onKeyDown={(e) => handleTabKeyDown(e, 'forensic_proof')}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${activeTab === 'forensic_proof'
                                ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                        >
                            <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>Forensic Proof &amp; SHA-256</span>
                        </button>

                        <button
                            ref={(el) => { tabButtonRefs.current.vault_and_logs = el; }}
                            id="tab-vault_and_logs"
                            role="tab"
                            type="button"
                            aria-selected={activeTab === 'vault_and_logs'}
                            aria-controls="panel-vault_and_logs"
                            tabIndex={activeTab === 'vault_and_logs' ? 0 : -1}
                            onClick={() => setActiveTab('vault_and_logs')}
                            onKeyDown={(e) => handleTabKeyDown(e, 'vault_and_logs')}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${activeTab === 'vault_and_logs'
                                ? 'bg-slate-900 text-white dark:bg-emerald-600 shadow-2xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                                }`}
                        >
                            <KeyRound aria-hidden="true" className="w-3.5 h-3.5" />
                            <span>Vault &amp; Privilege Logs</span>
                        </button>
                    </div>

                    {/* TAB 1: VISUAL CANVAS & ENTITY REDACTION QUEUE */}
                    {activeTab === 'redaction_studio' && (
                        <div
                            id="panel-redaction_studio"
                            role="tabpanel"
                            tabIndex={0}
                            aria-labelledby="tab-redaction_studio"
                            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
                        >
                            {/* Left Column: Interactive Document Page Canvas & Custom Box Drawer */}
                            <div className="min-w-0 lg:col-span-6 space-y-4">
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-2">
                                            <FileText aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                            <h3 className="text-sm font-bold">
                                                Interactive Statement / Invoice Page Preview
                                            </h3>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
                                                <button
                                                    type="button"
                                                    aria-pressed={previewMode === 'visual_canvas'}
                                                    onClick={() => setPreviewMode('visual_canvas')}
                                                    className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${previewMode === 'visual_canvas' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300'}`}
                                                >
                                                    Visual PDF Canvas
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-pressed={previewMode === 'text_inspector'}
                                                    onClick={() => setPreviewMode('text_inspector')}
                                                    className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${previewMode === 'text_inspector' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300'}`}
                                                >
                                                    Text &amp; Token Inspector
                                                </button>
                                            </div>
                                            <label className="inline-flex items-center gap-1.5">
                                                <span className="text-slate-600 dark:text-slate-400">Page:</span>
                                                <select
                                                    aria-label="Select PDF page to inspect"
                                                    value={selectedPageIdx}
                                                    onChange={(e) => setSelectedPageIdx(Number(e.target.value))}
                                                    className="min-h-[44px] sm:min-h-[30px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                                >
                                                    {parsed.pages.map((p) => (
                                                        <option key={p.pageIndex} value={p.pageIndex}>
                                                            Page {p.pageIndex + 1} of {parsed.pages.length} ({Math.round(p.width)}×{Math.round(p.height)} pt)
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        </div>
                                    </div>

                                    {previewMode === 'visual_canvas' && !canvasRenderFailed ? (
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                                <span className="inline-flex items-center gap-1.5 font-medium">
                                                    <Square aria-hidden="true" className="w-3.5 h-3.5 text-emerald-600" />
                                                    <span>Click &amp; drag directly on the PDF page to draw a permanent redaction box over logos, signatures, or QR codes.</span>
                                                </span>
                                                {isRenderingPageCanvas && (
                                                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                                        <Loader2 aria-hidden="true" className="w-3 h-3 animate-spin motion-reduce:animate-none" />
                                                        <span>Rendering...</span>
                                                    </span>
                                                )}
                                            </div>
                                            <div className="relative rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-2 overflow-auto max-h-[600px]">
                                                <div className="relative inline-block w-full">
                                                    <canvas
                                                        ref={pdfCanvasRef}
                                                        onPointerDown={handleCanvasPointerDown}
                                                        onPointerMove={handleCanvasPointerMove}
                                                        onPointerUp={handleCanvasPointerUp}
                                                        aria-label={`Interactive visual preview of PDF page ${selectedPageIdx + 1}. Click and drag to add a custom redaction zone.`}
                                                        className="w-full h-auto block rounded-lg shadow-xs bg-white cursor-crosshair touch-none"
                                                    />
                                                    {dragStartPt && dragCurrentPt && (
                                                        <div
                                                            style={{
                                                                left: `${(Math.min(dragStartPt.x, dragCurrentPt.x) / Math.max(1, currentPageModel?.width || canvasDims.width)) * 100}%`,
                                                                top: `${(Math.min(dragStartPt.y, dragCurrentPt.y) / Math.max(1, currentPageModel?.height || canvasDims.height)) * 100}%`,
                                                                width: `${(Math.abs(dragCurrentPt.x - dragStartPt.x) / Math.max(1, currentPageModel?.width || canvasDims.width)) * 100}%`,
                                                                height: `${(Math.abs(dragCurrentPt.y - dragStartPt.y) / Math.max(1, currentPageModel?.height || canvasDims.height)) * 100}%`,
                                                            }}
                                                            className="absolute pointer-events-none border-2 border-emerald-500 bg-emerald-500/25 rounded-xs"
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Structured Text & Token Inspector Surface */
                                        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs space-y-2 max-h-[700px] overflow-y-auto overflow-x-auto overscroll-contain">
                                            {currentPageModel?.lines.map((line) => {
                                                const lineEntities = parsed.entities.filter(
                                                    (e) =>
                                                        e.pageIndex === currentPageModel.pageIndex &&
                                                        (e.lineIndex === line.lineIndex || line.text.includes(e.rawValue))
                                                );
                                                const txRow = parsed.transactions.find(
                                                    (t) =>
                                                        t.pageIndex === currentPageModel.pageIndex &&
                                                        line.text.includes(t.description)
                                                );
                                                const isFullRowRedacted = txRow?.redactRow;

                                                return (
                                                    <div
                                                        key={line.lineIndex}
                                                        className={`p-2 rounded-lg border transition ${line.isInvisibleOcr
                                                            ? 'border-rose-400/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                                                            : isFullRowRedacted
                                                                ? 'border-slate-800 bg-slate-900 text-white'
                                                                : lineEntities.some((e) => e.selected)
                                                                    ? 'border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900'
                                                                    : 'border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50'
                                                            }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-400 mb-1">
                                                            <span>
                                                                Line #{line.lineIndex + 1} (X:{line.x}, Y:{line.y})
                                                                {line.isInvisibleOcr ? ' • [HIDDEN 3 Tr OCR LAYER — PURGED ON EXPORT]' : ''}
                                                            </span>
                                                            {lineEntities.length > 0 && (
                                                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                                                    {lineEntities.filter((e) => e.selected).length}/{lineEntities.length} Masked
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="text-[11px] leading-relaxed break-all">
                                                            {isFullRowRedacted
                                                                ? `${txRow?.date} | [TRANSACTION ROW REDACTED — ${defaultReasonCode}]`
                                                                : line.text}
                                                        </div>

                                                        {lineEntities.length > 0 && (
                                                            <div className="flex flex-wrap gap-1.5 mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                                                                {lineEntities.map((ent) => (
                                                                    <button
                                                                        key={ent.id}
                                                                        type="button"
                                                                        onClick={() => handleToggleEntity(ent.id)}
                                                                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold transition ${ent.selected
                                                                            ? 'bg-slate-900 text-white dark:bg-emerald-700'
                                                                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                                                            }`}
                                                                        title={`Click to toggle redaction (${ent.validatorName})`}
                                                                    >
                                                                        {ent.selected ? (
                                                                            <Lock aria-hidden="true" className="w-2.5 h-2.5 text-emerald-400" />
                                                                        ) : (
                                                                            <Unlock aria-hidden="true" className="w-2.5 h-2.5 text-amber-500" />
                                                                        )}
                                                                        <span>{ent.label}:</span>
                                                                        <span className="underline">
                                                                            {ent.selected ? ent.maskedPreview : ent.rawValue}
                                                                        </span>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Custom Rectangular Redaction Box & Multi-Page Stamp Tool */}
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                            Custom Coordinate Zone Redactor (Signatures, Stamps & Bank Logos)
                                        </h4>
                                        <span className="text-[11px] text-slate-600 dark:text-slate-400">
                                            {customRects.length} Active Zone(s)
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                                        <div className="col-span-2">
                                            <label htmlFor="custom-zone-label" className="block text-[10px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Zone Label</label>
                                            <input
                                                id="custom-zone-label"
                                                type="text"
                                                value={newRectLabel}
                                                onChange={(e) => setNewRectLabel(e.target.value)}
                                                className="w-full min-h-[44px] sm:min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="custom-zone-x" className="block text-[10px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">X (pt)</label>
                                            <input
                                                id="custom-zone-x"
                                                type="number"
                                                value={newRectX}
                                                onChange={(e) => setNewRectX(Number(e.target.value))}
                                                className="w-full min-h-[44px] sm:min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="custom-zone-y" className="block text-[10px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Y (pt)</label>
                                            <input
                                                id="custom-zone-y"
                                                type="number"
                                                value={newRectY}
                                                onChange={(e) => setNewRectY(Number(e.target.value))}
                                                className="w-full min-h-[44px] sm:min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="custom-zone-w" className="block text-[10px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Width (pt)</label>
                                            <input
                                                id="custom-zone-w"
                                                type="number"
                                                min={10}
                                                value={newRectW}
                                                onChange={(e) => setNewRectW(Number(e.target.value))}
                                                className="w-full min-h-[44px] sm:min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="custom-zone-h" className="block text-[10px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Height (pt)</label>
                                            <input
                                                id="custom-zone-h"
                                                type="number"
                                                min={8}
                                                value={newRectH}
                                                onChange={(e) => setNewRectH(Number(e.target.value))}
                                                className="w-full min-h-[44px] sm:min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={newRectAllPages}
                                                onChange={(e) => setNewRectAllPages(e.target.checked)}
                                                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                            />
                                            <span>Propagate across all pages (Header/Footer Stamp Mode)</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleAddCustomRect}
                                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-emerald-600 hover:opacity-95 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        >
                                            <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                                            <span>Add Zone Redaction</span>
                                        </button>
                                    </div>
                                    {customRects.length > 0 && (
                                        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                                            {customRects.map((r) => (
                                                <div
                                                    key={r.id}
                                                    className="flex items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg"
                                                >
                                                    <span>
                                                        <strong>{r.label}</strong> — ({r.x}, {r.y}, {r.width}×{r.height} pt) •{' '}
                                                        {r.repeatAllPages ? 'All Pages' : `Page ${r.pageIndex + 1}`}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Remove custom redaction zone ${r.label}`}
                                                        onClick={() => handleRemoveCustomRect(r.id)}
                                                        className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:text-rose-500 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                                    >
                                                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Column: Entity Queue, Custom Pattern Matcher & Execution Options */}
                            <div className="min-w-0 lg:col-span-6 space-y-4">
                                {/* Execution Mode & Anti-Inference Controls */}
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
                                    <h3 className="text-sm font-bold flex items-center gap-2">
                                        <Shield aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                        <span>Permanent Redaction Engine & Output Controls</span>
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        <div>
                                            <label htmlFor="pdf-reconstruction-mode" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                PDF Reconstruction Mode
                                            </label>
                                            <select
                                                id="pdf-reconstruction-mode"
                                                value={outputMode}
                                                onChange={(e) => setOutputMode(e.target.value as RedactionOutputMode)}
                                                className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-base sm:text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            >
                                                <option value="surgical_cdr">
                                                    Mode B: Surgical Vector CDR Rebuild (Searchable Unredacted Text)
                                                </option>
                                                <option value="burn_in_flattened">
                                                    Mode A: True Pixel-Burn-In Flattened PDF (Preserves Logos/Layout, Zero Text Layer)
                                                </option>
                                            </select>
                                        </div>
                                        <div>
                                            <label htmlFor="default-exemption-code" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                                Default Exemption / Overlay Code
                                            </label>
                                            <select
                                                id="default-exemption-code"
                                                value={defaultReasonCode}
                                                onChange={(e) => setDefaultReasonCode(e.target.value as ExemptionReasonCode)}
                                                className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-base sm:text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            >
                                                {REASON_CODE_LABELS.map((rc) => (
                                                    <option key={rc.code} value={rc.code}>
                                                        {rc.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                                        <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={antiInferencePadding}
                                                onChange={(e) => setAntiInferencePadding(e.target.checked)}
                                                className="rounded text-emerald-600"
                                            />
                                            <span>Anti-Inference Width Jitter</span>
                                        </label>
                                        <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={autoMaskCoupledMath}
                                                onChange={(e) => setAutoMaskCoupledMath(e.target.checked)}
                                                className="rounded text-emerald-600"
                                            />
                                            <span>Auto-Mask Coupled Math</span>
                                        </label>
                                        <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={underwriterAttestationBadge}
                                                onChange={(e) => setUnderwriterAttestationBadge(e.target.checked)}
                                                className="rounded text-emerald-600"
                                            />
                                            <span>Statutory Overlay Badges</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Entity Queue Table */}
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-sm font-bold">
                                            Detected PII / PCI Entities ({filteredEntities.length})
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleBulkSelectEntities(true)}
                                                className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            >
                                                Select All
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleBulkSelectEntities(false)}
                                                className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            >
                                                Clear All
                                            </button>
                                        </div>
                                    </div>

                                    {/* Search, Category Filter & Custom Keyword / Regex Rule */}
                                    <div className="space-y-2">
                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                            <div className="sm:col-span-7 relative">
                                                <Search aria-hidden="true" className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    aria-label="Filter detected entities by IBAN, card number, SSN, or label"
                                                    value={entitySearch}
                                                    onChange={(e) => setEntitySearch(e.target.value)}
                                                    placeholder="Filter by IBAN, PAN, SSN, amount..."
                                                    className="w-full min-h-[44px] sm:min-h-[36px] pl-8 pr-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                                />
                                            </div>
                                            <div className="sm:col-span-5">
                                                <select
                                                    aria-label="Filter entities by PII category"
                                                    value={categoryFilter}
                                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                                    className="w-full min-h-[44px] sm:min-h-[36px] py-2 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                                >
                                                    <option value="ALL">All Categories ({parsed.entities.length})</option>
                                                    <option value="CARD_PAN">Card PAN (Luhn)</option>
                                                    <option value="IBAN">IBAN (Mod-97)</option>
                                                    <option value="ROUTING_ABA_BSB_SORT">Routing / Sort / BSB</option>
                                                    <option value="BANK_ACCOUNT">Bank Account No</option>
                                                    <option value="CHECK_MICR">Check MICR Line</option>
                                                    <option value="TAX_ID_SSN_CNIC_VAT_GSTIN">Tax ID / SSN / CNIC / GSTIN</option>
                                                    <option value="PERSON_OR_PARTY_NAME">Party / Holder Name</option>
                                                    <option value="BILLING_ADDRESS">Billing Address</option>
                                                    <option value="CURRENCY_AMOUNT">Currency Amounts</option>
                                                    <option value="RUNNING_BALANCE">Running Balances</option>
                                                    <option value="QR_OR_BARCODE_PAYLOAD">QR / Barcode Payload</option>
                                                    <option value="CUSTOM_PATTERN">Custom Rules</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                                            <input
                                                type="text"
                                                aria-label="Custom keyword or regular expression to redact across all pages"
                                                value={customPatternInput}
                                                onChange={(e) => setCustomPatternInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleAddCustomPatternMatch();
                                                    }
                                                }}
                                                placeholder={customPatternIsRegex ? 'Regex e.g. INV-\d{4}-\d+' : '+ Add custom word or phrase (matches all occurrences)'}
                                                className="flex-1 min-w-[180px] min-h-[44px] sm:min-h-[36px] px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            />
                                            <button
                                                type="button"
                                                aria-pressed={customPatternIsRegex}
                                                onClick={() => setCustomPatternIsRegex((v) => !v)}
                                                title="Toggle Regular Expression mode"
                                                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] px-2.5 py-2 rounded-lg text-xs font-mono font-bold border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${customPatternIsRegex ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}
                                            >
                                                .*
                                            </button>
                                            <button
                                                type="button"
                                                aria-pressed={customPatternCaseSensitive}
                                                onClick={() => setCustomPatternCaseSensitive((v) => !v)}
                                                title="Toggle Case-Sensitive matching"
                                                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] px-2.5 py-2 rounded-lg text-xs font-mono font-bold border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${customPatternCaseSensitive ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}
                                            >
                                                Aa
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleAddCustomPatternMatch}
                                                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                            >
                                                Add Rule
                                            </button>
                                        </div>
                                    </div>

                                    {/* Scrollable Entity List */}
                                    <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
                                        {filteredEntities.length === 0 ? (
                                            <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                                                <p>No detected entities match your current search or category filter.</p>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEntitySearch('');
                                                        setCategoryFilter('ALL');
                                                    }}
                                                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white font-semibold cursor-pointer"
                                                >
                                                    Reset Filters
                                                </button>
                                            </div>
                                        ) : filteredEntities.map((ent) => (
                                            <div
                                                key={ent.id}
                                                className={`p-3 rounded-xl border text-xs transition ${ent.selected
                                                    ? 'border-emerald-300 dark:border-emerald-800/90 bg-emerald-50/30 dark:bg-emerald-950/20'
                                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 opacity-75'
                                                    }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <label className="flex items-start gap-2.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={ent.selected}
                                                            onChange={() => handleToggleEntity(ent.id)}
                                                            className="mt-0.5 rounded text-emerald-600"
                                                        />
                                                        <div>
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                <span className="font-bold text-slate-900 dark:text-white">
                                                                    {ent.label}
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                                                                    {ent.jurisdiction}
                                                                </span>
                                                                <span
                                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${ent.confidence === 'CRITICAL_CHECKSUM'
                                                                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                                                        : ent.confidence === 'MATH_COUPLED'
                                                                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                                                            : 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300'
                                                                        }`}
                                                                >
                                                                    {ent.validatorName}
                                                                </span>
                                                            </div>
                                                            <div className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                                                                Raw: <span className="line-through text-rose-600 dark:text-rose-400">{ent.rawValue}</span>{' '}
                                                                → Scrubbed: <strong className="text-emerald-700 dark:text-emerald-300">{ent.maskedPreview}</strong>
                                                            </div>
                                                        </div>
                                                    </label>
                                                    <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 shrink-0">
                                                        P.{ent.pageIndex + 1} L.{ent.lineIndex + 1}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                                                    <select
                                                        aria-label={`Redaction style for ${ent.label}`}
                                                        value={ent.style}
                                                        onChange={(e) =>
                                                            handleUpdateEntityStyle(ent.id, e.target.value as RedactionStyle)
                                                        }
                                                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-[11px]"
                                                    >
                                                        {STYLE_LABELS.map((st) => (
                                                            <option key={st.style} value={st.style}>
                                                                {st.label}
                                                            </option>
                                                        ))}
                                                    </select>

                                                    <select
                                                        aria-label={`Statutory exemption code for ${ent.label}`}
                                                        value={ent.reasonCode}
                                                        onChange={(e) =>
                                                            handleUpdateEntityReason(
                                                                ent.id,
                                                                e.target.value as ExemptionReasonCode
                                                            )
                                                        }
                                                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-[11px]"
                                                    >
                                                        {REASON_CODE_LABELS.map((rc) => (
                                                            <option key={rc.code} value={rc.code}>
                                                                {rc.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: TRANSACTION TABLE SCRUBBER & FINANCIAL MATH LEAK GUARD */}
                    {activeTab === 'math_guard' && (
                        <div
                            id="panel-math_guard"
                            role="tabpanel"
                            tabIndex={0}
                            aria-labelledby="tab-math_guard"
                            className="space-y-5"
                        >
                            {/* Math Leak Warnings Panel */}
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                                    <div>
                                        <h3 className="text-base font-bold flex items-center gap-2">
                                            <Calculator aria-hidden="true" className="w-5 h-5 text-amber-500" />
                                            <span>Financial Math Dependency & Reverse-Engineering Leak Guard</span>
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            Checks whether any redacted transaction debit/credit, invoice line item, or subtotal can be mathematically solved from unredacted adjacent running balances, VAT percentages, or grand totals.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {liveMathWarnings.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleLockAllMathLeaks}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-sm"
                                            >
                                                <Lock aria-hidden="true" className="w-3.5 h-3.5" />
                                                <span>Lock All Coupled Balances & Totals ({liveMathWarnings.length})</span>
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleRedactPersonalSpendOnly}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-emerald-600 text-white"
                                        >
                                            <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                                            <span>Redact All Personal Spend Rows + Lock Running Balances</span>
                                        </button>
                                    </div>
                                </div>

                                {liveMathWarnings.length === 0 ? (
                                    <div className="mt-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-xs text-emerald-900 dark:text-emerald-200">
                                        <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-emerald-600 shrink-0" />
                                        <div>
                                            <p className="font-bold">Zero Arithmetic Reverse-Engineering Leaks Detected</p>
                                            <p className="mt-0.5">
                                                All redacted transaction amounts and invoice totals are protected against running-balance subtraction and tax-rate back-calculation.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-4 space-y-2.5">
                                        {liveMathWarnings.map((w) => (
                                            <div
                                                key={w.id}
                                                className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs space-y-1"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                                                        <AlertTriangle aria-hidden="true" className="w-4 h-4 text-amber-600 shrink-0" />
                                                        <span>{w.title}</span>
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
                                                        {w.type}
                                                    </span>
                                                </div>
                                                <p className="text-slate-700 dark:text-slate-300">{w.explanation}</p>
                                                <div className="font-mono text-[11px] text-rose-700 dark:text-rose-300 bg-white/80 dark:bg-slate-900/80 px-2.5 py-1 rounded border border-amber-200 dark:border-amber-800">
                                                    Proof: {w.formulaProof}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Transaction & Invoice Line-Item Table */}
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                                    <Table aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                    <span>Extracted Statement Transactions & Invoice Line Items ({parsed.transactions.length})</span>
                                </h3>
                                {parsed.transactions.length === 0 ? (
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        No structured tabular transaction or line-item rows detected in this document (see Entity Queue for standalone financial figures).
                                    </p>
                                ) : (
                                    <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                                        <table className="w-full text-left border-collapse text-xs">
                                            <thead>
                                                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 uppercase">
                                                    <th className="py-2 px-2.5">Row / Date</th>
                                                    <th className="py-2 px-2.5">Description</th>
                                                    <th className="py-2 px-2.5">Classification</th>
                                                    <th className="py-2 px-2.5">Amount / Price</th>
                                                    <th className="py-2 px-2.5">Running Balance</th>
                                                    <th className="py-2 px-2.5 text-center">Redact Full Row</th>
                                                    <th className="py-2 px-2.5 text-center">Redact Amount</th>
                                                    <th className="py-2 px-2.5 text-center">Redact Balance</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                                {parsed.transactions.map((tx) => (
                                                    <tr
                                                        key={tx.rowIndex}
                                                        className={
                                                            tx.redactRow
                                                                ? 'bg-slate-100 dark:bg-slate-800/60'
                                                                : ''
                                                        }
                                                    >
                                                        <td className="py-2.5 px-2.5 font-mono text-[11px]">
                                                            #{tx.rowIndex + 1} • {tx.date}
                                                        </td>
                                                        <td className="py-2.5 px-2.5 font-medium">
                                                            {tx.redactRow ? (
                                                                <span className="line-through text-rose-500">
                                                                    {tx.description}
                                                                </span>
                                                            ) : (
                                                                tx.description
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-2.5">
                                                            <span
                                                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${tx.category === 'PAYROLL_DEPOSIT' ||
                                                                    tx.category === 'CLIENT_INFLOW'
                                                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                                                    }`}
                                                            >
                                                                {tx.category}
                                                            </span>
                                                        </td>
                                                        <td className="py-2.5 px-2.5 font-mono">
                                                            {tx.redactRow || tx.redactAmount ? (
                                                                <span className="text-rose-600 font-bold">
                                                                    [REDACTED]
                                                                </span>
                                                            ) : (
                                                                formatCurrencyValue(tx.amount, tx.currencySymbol || parsed.metadata.detectedCurrency || '$')
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-2.5 font-mono">
                                                            {tx.runningBalance === null ? (
                                                                '—'
                                                            ) : tx.redactBalance || tx.redactRow ? (
                                                                <span className="text-emerald-600 font-bold">
                                                                    [LOCKED]
                                                                </span>
                                                            ) : (
                                                                formatCurrencyValue(tx.runningBalance, tx.currencySymbol || parsed.metadata.detectedCurrency || '$')
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-2.5 text-center">
                                                            <input
                                                                type="checkbox"
                                                                aria-label={`Redact full transaction row #${tx.rowIndex + 1} (${tx.description})`}
                                                                checked={tx.redactRow}
                                                                onChange={() =>
                                                                    handleToggleTransactionFlag(tx.rowIndex, 'redactRow')
                                                                }
                                                                className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-2.5 text-center">
                                                            <input
                                                                type="checkbox"
                                                                aria-label={`Redact amount on row #${tx.rowIndex + 1} (${tx.description})`}
                                                                checked={tx.redactAmount}
                                                                onChange={() =>
                                                                    handleToggleTransactionFlag(
                                                                        tx.rowIndex,
                                                                        'redactAmount'
                                                                    )
                                                                }
                                                                className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-2.5 text-center">
                                                            <input
                                                                type="checkbox"
                                                                aria-label={`Redact running balance on row #${tx.rowIndex + 1} (${tx.description})`}
                                                                checked={tx.redactBalance}
                                                                disabled={tx.runningBalance === null}
                                                                onChange={() =>
                                                                    handleToggleTransactionFlag(
                                                                        tx.rowIndex,
                                                                        'redactBalance'
                                                                    )
                                                                }
                                                                className="w-4 h-4 rounded text-emerald-600 cursor-pointer disabled:opacity-40"
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 3: 12-SURFACE DEEP CDR X-RAY & QR/XML INSPECTOR */}
                    {activeTab === 'deep_cdr_xray' && (
                        <div
                            id="panel-deep_cdr_xray"
                            role="tabpanel"
                            tabIndex={0}
                            aria-labelledby="tab-deep_cdr_xray"
                            className="space-y-5"
                        >
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                                <h3 className="text-base font-bold mb-1 flex items-center gap-2">
                                    <Layers aria-hidden="true" className="w-5 h-5 text-emerald-600" />
                                    <span>12-Surface PDF Deep Content Disarm & Reconstruction (CDR) X-Ray Matrix</span>
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                                    Inspects all 12 internal PDF object trees where hidden financial PII, account numbers, and revision histories survive standard black-box annotations.
                                </p>

                                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 uppercase">
                                                <th className="py-2 px-2.5">#</th>
                                                <th className="py-2 px-2.5">Internal PDF Surface</th>
                                                <th className="py-2 px-2.5">Status in Source PDF</th>
                                                <th className="py-2 px-2.5">Detected Findings & Sample Leak Preview</th>
                                                <th className="py-2 px-2.5">Deep CDR Sanitization Action</th>
                                                <th className="py-2 px-2.5">Status in Export</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                            {parsed.metadata.surfaces.map((s) => (
                                                <tr key={s.surfaceNumber}>
                                                    <td className="py-2.5 px-2.5 font-mono font-bold">
                                                        #{s.surfaceNumber}
                                                    </td>
                                                    <td className="py-2.5 px-2.5 font-semibold text-slate-900 dark:text-white">
                                                        {s.surfaceName}
                                                    </td>
                                                    <td className="py-2.5 px-2.5">
                                                        <span
                                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.statusInOriginal === 'EXPOSED'
                                                                ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                                                }`}
                                                        >
                                                            {s.statusInOriginal} ({s.findingsCount})
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-2.5">
                                                        <div>{s.details}</div>
                                                        {s.sampleLeakPreview && (
                                                            <div className="font-mono text-[10px] text-rose-600 dark:text-rose-400 mt-0.5 truncate max-w-xs">
                                                                Leak: {s.sampleLeakPreview}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 px-2.5 text-slate-600 dark:text-slate-400">
                                                        {s.scrubAction}
                                                    </td>
                                                    <td className="py-2.5 px-2.5">
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                                            <Check aria-hidden="true" className="w-3 h-3" />
                                                            <span>{s.statusAfterScrub}</span>
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Decoded QR & Hybrid XML Payloads */}
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
                                <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
                                    <QrCode aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                    <span>Decoded ZATCA TLV Base64 QR & Factur-X / ZUGFeRD Hybrid E-Invoice XML Payloads</span>
                                </h3>
                                {parsed.metadata.decodedPayloads.length === 0 ? (
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        No ZATCA TLV QR codes or Factur-X / ZUGFeRD XML attachments detected in this PDF (load the &quot;Hybrid B2B Tax Invoice&quot; sample to inspect live TLV &amp; XML decoding).
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {parsed.metadata.decodedPayloads.map((pl) => (
                                            <div
                                                key={pl.id}
                                                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs space-y-2"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-slate-900 dark:text-white">
                                                        {pl.sourceType}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                                        Scrubbed on Export
                                                    </span>
                                                </div>
                                                <div className="font-mono text-[10px] text-slate-600 dark:text-slate-400 break-all">
                                                    Raw: {pl.rawPayloadPreview}
                                                </div>
                                                <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                                                    {Object.entries(pl.decodedFields).map(([k, v]) => (
                                                        <div key={k} className="flex justify-between gap-2 font-mono text-[11px]">
                                                            <span className="text-slate-600 dark:text-slate-400">{k}:</span>
                                                            <span className="font-bold text-rose-600 dark:text-rose-400">
                                                                {v}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: FORENSIC UNREDACT SELF-TEST & SHA-256 AUDIT CERTIFICATE */}
                    {activeTab === 'forensic_proof' && redactionOutcome && (() => {
                        const activeForensic =
                            outputMode === 'burn_in_flattened' && modeAForensicReport
                                ? modeAForensicReport
                                : redactionOutcome.forensicReport;
                        return (
                            <div
                                id="panel-forensic_proof"
                                role="tabpanel"
                                tabIndex={0}
                                aria-labelledby="tab-forensic_proof"
                                className="space-y-5"
                            >
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                                        <div>
                                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 mb-1">
                                                <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5" />
                                                <span>
                                                    Forensic Self-Test ({outputMode === 'burn_in_flattened' ? (modeAForensicReport ? 'Mode A Verified' : 'Mode B Baseline') : 'Mode B Vector CDR'}):{' '}
                                                    {activeForensic.passedAllChecks
                                                        ? '100% PASSED — 0 RECOVERABLE SECRET TOKENS'
                                                        : 'ATTENTION REQUIRED'}
                                                </span>
                                            </div>
                                            <h3 className="text-base font-bold">
                                                Automated &quot;Unredact Attack&quot; Self-Test &amp; Cryptographic Audit Proof
                                            </h3>
                                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                                Re-parses the output PDF bytes from scratch and verifies that every redacted string is absent from page content streams, incremental xref trailers, and all 12 internal PDF surfaces.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {outputMode === 'burn_in_flattened' && !modeAForensicReport && (
                                                <button
                                                    type="button"
                                                    disabled={isVerifyingModeA}
                                                    onClick={() => void handleVerifyModeABytes()}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white cursor-pointer disabled:opacity-60"
                                                >
                                                    {isVerifyingModeA ? <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin motion-reduce:animate-none" /> : <ShieldCheck aria-hidden="true" className="w-4 h-4" />}
                                                    <span>{isVerifyingModeA ? 'Verifying Mode A...' : 'Verify Mode A Burn-In Hash'}</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => void handleDownloadCertificateJson()}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-emerald-600 text-white cursor-pointer"
                                            >
                                                <FileCheck aria-hidden="true" className="w-4 h-4" />
                                                <span>Download SHA-256 Audit Certificate (.json)</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleDownloadScrubbedPdf()}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                            >
                                                <Download aria-hidden="true" className="w-4 h-4" />
                                                <span>Download Verified PDF</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Hash & Structural Proof Bar */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] uppercase text-slate-600 dark:text-slate-400 font-semibold">
                                                    Original Input SHA-256
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => void handleCopySha256(activeForensic.inputSha256, 'input')}
                                                    aria-label="Copy original input SHA-256 hash"
                                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
                                                >
                                                    {copiedHashKind === 'input' ? <Check aria-hidden="true" className="w-3 h-3 text-emerald-600" /> : <Copy aria-hidden="true" className="w-3 h-3" />}
                                                    <span>{copiedHashKind === 'input' ? 'Copied' : 'Copy'}</span>
                                                </button>
                                            </div>
                                            <div className="font-mono text-[11px] break-all mt-1">
                                                {activeForensic.inputSha256}
                                            </div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] uppercase text-slate-600 dark:text-slate-400 font-semibold">
                                                    Sanitized Output SHA-256
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => void handleCopySha256(activeForensic.outputSha256, 'output')}
                                                    aria-label="Copy sanitized output SHA-256 hash"
                                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 cursor-pointer"
                                                >
                                                    {copiedHashKind === 'output' ? <Check aria-hidden="true" className="w-3 h-3 text-emerald-600" /> : <Copy aria-hidden="true" className="w-3 h-3" />}
                                                    <span>{copiedHashKind === 'output' ? 'Copied' : 'Copy'}</span>
                                                </button>
                                            </div>
                                            <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 break-all mt-1">
                                                {activeForensic.outputSha256}
                                            </div>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                                            <div className="text-[10px] uppercase text-slate-600 dark:text-slate-400 font-semibold">
                                                Ctrl+A / pdftotext Extraction Proof
                                            </div>
                                            <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                                                {activeForensic.leakedTokensCount} /{' '}
                                                {activeForensic.totalRedactedTargetsChecked} Secret Tokens Recoverable • %%EOF Count ={' '}
                                                {activeForensic.outputEofCount}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Side-by-Side Before vs. After Raw Text Stream Extraction */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20 p-3.5">
                                            <div className="text-xs font-bold text-rose-800 dark:text-rose-300 mb-2 flex items-center gap-1.5">
                                                <Terminal aria-hidden="true" className="w-3.5 h-3.5" />
                                                <span>BEFORE: Raw Text Stream Extracted from Original PDF</span>
                                            </div>
                                            <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300 max-h-64 overflow-y-auto">
                                                {activeForensic.extractedBeforeTextPreview}
                                            </pre>
                                        </div>

                                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20 p-3.5">
                                            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-2 flex items-center gap-1.5">
                                                <Terminal aria-hidden="true" className="w-3.5 h-3.5" />
                                                <span>AFTER: Raw Text Stream Extracted from Scrubbed Output PDF</span>
                                            </div>
                                            <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300 max-h-64 overflow-y-auto">
                                                {activeForensic.extractedAfterTextPreview ||
                                                    '[All text operators flattened — 0 extractable strings in output PDF]'}
                                            </pre>
                                        </div>
                                    </div>

                                    {/* 12-Surface Forensic Check Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                                        {activeForensic.surfaceChecks.map((chk) => (
                                            <div
                                                key={chk.surfaceNumber}
                                                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs flex items-start gap-2.5"
                                            >
                                                {chk.passed ? (
                                                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                                ) : (
                                                    <XCircle aria-hidden="true" className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                                )}
                                                <div>
                                                    <div className="font-bold text-slate-900 dark:text-white">
                                                        #{chk.surfaceNumber}. {chk.name}
                                                    </div>
                                                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                                        {chk.detail}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}

                    {/* TAB 5: ENCRYPTED .KIVARO-VAULT & PRIVILEGE LOG STUDIO */}
                    {activeTab === 'vault_and_logs' && (
                        <div
                            id="panel-vault_and_logs"
                            role="tabpanel"
                            tabIndex={0}
                            aria-labelledby="tab-vault_and_logs"
                            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
                        >
                            {/* Left: eDiscovery Redaction Privilege Log (.xlsx / .csv) */}
                            <div className="min-w-0 lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                                    <div>
                                        <h3 className="text-sm font-bold flex items-center gap-2">
                                            <FileSpreadsheet aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                            <span>eDiscovery Redaction Privilege Log (.xlsx & .csv)</span>
                                        </h3>
                                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                            Lists every applied redaction ID, page number, category, masked replacement, and statutory exemption code without exposing raw secret PII values (CWE-1236 formula-safe).
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleDownloadPrivilegeLogXlsx}
                                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        >
                                            <FileSpreadsheet aria-hidden="true" className="w-3.5 h-3.5" />
                                            <span>Export Excel (.xlsx)</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDownloadPrivilegeLogCsv}
                                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        >
                                            <FileCode aria-hidden="true" className="w-3.5 h-3.5" />
                                            <span>Export CSV (.csv)</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="w-full max-h-80 overflow-x-auto overflow-y-auto overscroll-contain">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-600 dark:text-slate-400 uppercase">
                                                <th className="py-1.5 px-1.5">ID</th>
                                                <th className="py-1.5 px-1.5">Pg</th>
                                                <th className="py-1.5 px-1.5">Category</th>
                                                <th className="py-1.5 px-1.5">Replacement Mask</th>
                                                <th className="py-1.5 px-1.5">Reason Code</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                            {parsed.entities
                                                .filter((e) => e.selected)
                                                .map((e) => (
                                                    <tr key={e.id}>
                                                        <td className="py-1.5 px-1.5 font-mono text-[11px] whitespace-nowrap">{e.id}</td>
                                                        <td className="py-1.5 px-1.5 whitespace-nowrap">{e.pageIndex + 1}</td>
                                                        <td className="py-1.5 px-1.5 font-semibold break-words">{e.category}</td>
                                                        <td className="py-1.5 px-1.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 break-all">
                                                            {e.maskedPreview}
                                                        </td>
                                                        <td className="py-1.5 px-1.5 font-mono text-[11px] break-all">
                                                            {e.reasonCode}
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Right: Encrypted .kivaro-vault Sidecar */}
                            <div className="min-w-0 lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                                <h3 className="text-sm font-bold flex items-center gap-2">
                                    <KeyRound aria-hidden="true" className="w-4 h-4 text-emerald-600" />
                                    <span>Reversible Encrypted Sidecar (.kivaro-vault)</span>
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    The scrubbed PDF you share externally contains <strong>0 bytes</strong> of recoverable PII. If your team needs to restore or audit redaction selections later, save a passphrase-encrypted <code>.kivaro-vault</code> sidecar file locally.
                                </p>

                                <div>
                                    <label htmlFor="vault-passphrase-input" className="block text-xs font-semibold mb-1">
                                        Vault Passphrase (min 8 characters)
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="vault-passphrase-input"
                                            type={showVaultPassphrase ? 'text' : 'password'}
                                            value={vaultPassphrase}
                                            onChange={(e) => setVaultPassphrase(e.target.value)}
                                            placeholder="Enter secret passphrase..."
                                            className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3 pr-12 sm:pr-10 py-2 text-base sm:text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowVaultPassphrase((v) => !v)}
                                            aria-label={showVaultPassphrase ? 'Hide vault passphrase' : 'Show vault passphrase'}
                                            className="absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        >
                                            {showVaultPassphrase ? <EyeOff aria-hidden="true" className="w-4 h-4" /> : <Eye aria-hidden="true" className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleCreateEncryptedVault}
                                    className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-emerald-600 hover:opacity-95 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                >
                                    <Lock aria-hidden="true" className="w-3.5 h-3.5" />
                                    <span>Encrypt & Download .kivaro-vault Sidecar</span>
                                </button>

                                {generatedVaultText && (
                                    <div>
                                        <label htmlFor="generated-vault-preview" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                            Generated Encrypted Vault Envelope (Preview):
                                        </label>
                                        <textarea
                                            id="generated-vault-preview"
                                            readOnly
                                            rows={3}
                                            value={generatedVaultText}
                                            className="w-full font-mono text-base sm:text-[10px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        />
                                    </div>
                                )}

                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <label htmlFor="vault-restore-textarea" className="block text-xs font-semibold">
                                            Restore Redaction State from .kivaro-vault
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => vaultFileInputRef.current?.click()}
                                            className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                        >
                                            <Upload aria-hidden="true" className="w-3 h-3" />
                                            <span>Load .kivaro-vault File</span>
                                        </button>
                                    </div>
                                    <textarea
                                        id="vault-restore-textarea"
                                        rows={3}
                                        value={vaultRestoreInput}
                                        onChange={(e) => setVaultRestoreInput(e.target.value)}
                                        placeholder="Load a .kivaro-vault file above or paste JSON content here..."
                                        className="w-full font-mono text-base sm:text-[10px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleRestoreFromVault}
                                        className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                                    >
                                        <Unlock aria-hidden="true" className="w-3.5 h-3.5" />
                                        <span>Decrypt & Restore Selections</span>
                                    </button>
                                </div>

                                {vaultStatusMsg && (
                                    <div role="status" aria-live="polite" className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200">
                                        {vaultStatusMsg}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {/* Compact Technical & Privacy Footer Bar */}
                    <details className="rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-200 flex items-center justify-between select-none">
                            <span className="flex items-center gap-2">
                                <Info aria-hidden="true" className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Technical Scope, 12-Surface Deep CDR &amp; Local Privacy Disclosure</span>
                            </span>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400">Details</span>
                        </summary>
                        <div className="mt-2.5 space-y-1.5 leading-relaxed border-t border-slate-200/80 dark:border-slate-800 pt-2.5 text-[11px]">
                            <p>
                                <strong>Privacy &amp; Local Execution:</strong> Your selected file contents are processed locally in your browser and are not uploaded to KivaroTools servers. The website may still load general analytics or other third-party website resources.
                            </p>
                            <p>
                                <strong>True Content-Stream Excision vs. Cosmetic Overlays:</strong> Drawing black rectangles in standard PDF editors leaves underlying <code>Tj</code>/<code>TJ</code> string tokens intact in the content stream and retains prior revisions in incremental <code>%%EOF</code> save trailers. This engine parses PDF 1.7 streams (including RFC 1950/1951 <code>/FlateDecode</code> streams), excises selected substrings before compiling a fresh single-generation <code>xref</code> PDF (<code>%%EOF count = 1</code>), and strips all 12 internal metadata/annotation/attachment surfaces.
                            </p>
                            <p>
                                <strong>Document Boundaries:</strong> Password-encrypted PDFs (<code>/Encrypt</code> dictionary) are rejected until unlocked so all internal streams can be inspected. Image-only scanned PDFs without an extractable text or OCR layer do not expose text operators to regex/checksum scanners; use custom rectangular zone redaction or Burn-In Flattened Mode for visual regions.
                            </p>
                        </div>
                    </details>
                </div>
            )}
        </div>
    );
}

// END OF FILE: components/tools/PdfScrubber.tsx