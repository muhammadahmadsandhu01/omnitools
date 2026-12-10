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
    Cpu,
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
} from 'lucide-react';

import {
    PDF_SIGNER_BATES_ENGINE_VERSION,
    parseSinglePdfBytes,
    analyzeAndCompilePdfStudio,
    autoFixPdfSigningIssues,
    verifySignedPdfIntegrity,
    exportBatesProductionCsv,
    exportBatesProductionXlsx,
    exportBatesProductionConcordanceDat,
    appendIncrementalSigSealToPdf,
    computeSha256Hex,
    expandForensicMacros,
    exportBatchSignedZipArchive,
    getRgbTuple0to1,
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
    type StampedPageBatesRecord,
    type StampedPdfOutputItem,
    type SignatureVerificationResult,
    type PdfStudioConfig,
} from '@/lib/pdfSignerBatesEngine';

type PdfStudioDeepTab =
    | 'signature_pad_seal'
    | 'bates_batch_index'
    | 'compliance_linter_12'
    | 'byterange_sha256_verifier'
    | 'ediscovery_audit_exports';

const QUICK_PDF_PRESETS: {
    id: PdfPresetScenarioId;
    title: string;
    subtitle: string;
    badge: string;
    pipelineTag: string;
}[] = [
        {
            id: 'all_in_one_board_resolution',
            title: '1. All-in-One Board Resolution (Sign + Watermark + Bates + Exhibit A)',
            subtitle: 'Applies 6-digit Bates (94% Shrink-to-Fit), Page 1 EXHIBIT A sticker, Tiled Watermark, Initials & Signature.',
            badge: '100/100 Grade A+',
            pipelineTag: '3-in-1 Full Pipeline',
        },
        {
            id: 'compliance_defect_linter_demo',
            title: '2. Compliance & eDiscovery Defect Demo (10 Alerts + 1-Click Auto-Fix)',
            subtitle: 'Triggers Bates footnote collision, 2-digit padding, 78% opaque overlay watermark, unflattened form & missing location.',
            badge: 'Test 1-Click Auto-Fix',
            pipelineTag: '12-Rule Audit',
        },
        {
            id: 'executive_nda_signature_audit',
            title: '3. Executive Mutual NDA (Digital Signature + Page Initials + Audit Page)',
            subtitle: 'Stamps initials ("EV") on pages 1–2, handwritten signature on page 3, /Sig /ByteRange & SHA-256 Certificate page.',
            badge: '/ByteRange Sealed',
            pipelineTag: 'Digital Signer',
        },
        {
            id: 'ediscovery_bates_shrink_exhibit',
            title: '4. Litigation eDiscovery Bates Production (PLAINTIFF-2026-000001 + EXHIBIT A)',
            subtitle: 'Stamps 6-digit zero-padded Bates numbers with 94% Shrink-to-Fit margin protection & Page 1 Court Exhibit sticker.',
            badge: '94% Shrink-to-Fit',
            pipelineTag: 'Bates & Exhibit',
        },
        {
            id: 'dataroom_tiled_dynamic_watermark',
            title: '5. M&A Data-Room Tiled Watermark ({{RECIPIENT}} • {{BATES}} • {{SHA256_8}})',
            subtitle: 'Renders a 3x4 diagonal tiled watermark behind text (Underlay 22%) with dynamic recipient, Bates & SHA-256 macros.',
            badge: 'Anti-Crop Underlay',
            pipelineTag: 'Dynamic Watermark',
        },
        {
            id: 'multi_pdf_continuous_bates_batch',
            title: '6. Multi-PDF Continuous Batch (3 Files • Bates 000101–000109)',
            subtitle: 'Numbers 3 separate discovery PDFs continuously (000101–000103 → 000104–000106 → 000107–000109) + .XLSX log.',
            badge: 'Cross-File Batch',
            pipelineTag: 'Batch Production',
        },
    ];

const BATES_POSITIONS: { id: BatesStampPosition; label: string }[] = [
    { id: 'BOTTOM_RIGHT', label: 'Bottom Right (Standard)' },
    { id: 'BOTTOM_CENTER', label: 'Bottom Center' },
    { id: 'BOTTOM_LEFT', label: 'Bottom Left' },
    { id: 'TOP_RIGHT', label: 'Top Right' },
    { id: 'TOP_CENTER', label: 'Top Center' },
    { id: 'TOP_LEFT', label: 'Top Left' },
];

const STAMP_COLORS: { id: StampColorPreset; label: string }[] = [
    { id: 'NAVY_BLUE', label: 'Legal Navy Blue' },
    { id: 'CRIMSON_RED', label: 'Exhibit Crimson Red' },
    { id: 'SLATE_GRAY', label: 'Subtle Slate Gray' },
    { id: 'EMERALD_GREEN', label: 'Verified Emerald' },
    { id: 'JET_BLACK', label: 'Archival Jet Black' },
];

/**
 * V2 Layout-Preserving PDF Overlay Engine (pdf-lib):
 * Loads the user's actual PDF bytes (preserving 100% of original logos, tables, scans & fonts),
 * overlays Bates stamps, confidentiality footers, Exhibit stickers, diagonal watermarks,
 * uploaded PNG/JPEG or drawn signatures, per-page initials, and an Audit Certificate page.
 */
/** Replaces characters outside PDF WinAnsi (Latin-1 + bullet/em-dash) so StandardFonts.Helvetica never throws. */
function toWinAnsiSafe(text: string): string {
    return String(text || '')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2022/g, '*')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

async function stampOriginalPdfPreservingLayout(
    inputFile: PdfInputFileItem,
    stampedMeta: StampedPdfOutputItem,
    pageRecords: StampedPageBatesRecord[],
    config: PdfStudioConfig
): Promise<Uint8Array | null> {
    try {
        const pdfLib = await import('pdf-lib');
        const { PDFDocument, StandardFonts, rgb, degrees } = pdfLib;
        const pdfDoc = await PDFDocument.load(new Uint8Array(inputFile.rawBytes), {
            ignoreEncryption: true,
            updateMetadata: false,
        });

        if (config.flattenFormFieldsAndAnnotations) {
            try {
                pdfDoc.getForm().flatten();
            } catch {
                // Document may have no AcroForm
            }
        }

        const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const fontItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

        // Optional uploaded signature PNG/JPEG image
        let uploadedSigImg: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
        if (config.enableDigitalSignature && config.uploadedSignatureDataUri) {
            try {
                const uri = config.uploadedSignatureDataUri;
                const b64 = uri.split(',')[1] || '';
                const bin = atob(b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                uploadedSigImg = uri.startsWith('data:image/jpeg') || uri.startsWith('data:image/jpg')
                    ? await pdfDoc.embedJpg(bytes)
                    : await pdfDoc.embedPng(bytes);
            } catch {
                uploadedSigImg = null;
            }
        }

        const [bR, bG, bB] = getRgbTuple0to1(config.batesColor);
        const [wR, wG, wB] = getRgbTuple0to1(config.watermarkColor);
        const [sR, sG, sB] = getRgbTuple0to1(config.signatureColor);
        const pages = pdfDoc.getPages();
        const filePageRecs = pageRecords.filter((r) =>
            r.fileId ? r.fileId === inputFile.id : r.fileName === inputFile.fileName
        );

        for (let idx = 0; idx < pages.length; idx++) {
            const page = pages[idx];
            const { width, height } = page.getSize();
            if (config.shrinkPageToFitSafeMargins) {
                try {
                    page.scaleContent(0.94, 0.94);
                    page.translateContent(width * 0.03, height * 0.03);
                } catch {
                    // Preserve original content stream if scaling is unsupported on an exotic page
                }
            }
            const rec = filePageRecs[idx];
            const batesLabel = rec?.assignedBatesId || '';
            const isFirst = idx === 0;
            const isLast = idx === pages.length - 1;

            // 1. Watermark overlay
            if (config.enableWatermark && config.watermarkText.trim()) {
                const wmText = toWinAnsiSafe(
                    expandForensicMacros(config.watermarkText, {
                        pageNumber: idx + 1,
                        totalPages: pages.length,
                        batesId: batesLabel || 'UNSTAMPED',
                        fileName: inputFile.fileName,
                        signerName: config.signerFullName,
                        recipientName: config.watermarkRecipientName,
                        sha256Short: inputFile.originalSha256Hex.slice(0, 8).toUpperCase(),
                        dateStr: stampedMeta.signingTimestampIso.slice(0, 10),
                        timeStr: `${stampedMeta.signingTimestampIso.slice(11, 19)} UTC`,
                    })
                );
                const baseOpacity = Math.max(0.05, Math.min(0.85, config.watermarkOpacityPercent / 100));
                const opacity =
                    config.watermarkLayer === 'UNDERLAY_BEHIND_TEXT'
                        ? Math.max(0.05, Number((baseOpacity * 0.72).toFixed(2)))
                        : baseOpacity;
                const wmSize = Math.max(10, Math.min(48, config.watermarkFontSizePt));

                if (config.watermarkLayout === 'SINGLE_TOP_BANNER') {
                    page.drawText(wmText.slice(0, 96), {
                        x: 28,
                        y: height - 22,
                        size: Math.min(12, wmSize),
                        font: fontBold,
                        color: rgb(wR, wG, wB),
                        opacity,
                    });
                } else if (config.watermarkLayout === 'SINGLE_CENTER') {
                    page.drawText(wmText.slice(0, 72), {
                        x: Math.max(32, width * 0.14),
                        y: height * 0.48,
                        size: wmSize,
                        font: fontBold,
                        color: rgb(wR, wG, wB),
                        opacity,
                        rotate: degrees(config.watermarkRotationDeg),
                    });
                } else {
                    // TILED_DIAGONAL_GRID
                    for (let gy = 140; gy < height - 60; gy += 220) {
                        for (let gx = 40; gx < width - 80; gx += 280) {
                            page.drawText(wmText.slice(0, 48), {
                                x: gx,
                                y: gy,
                                size: Math.min(18, wmSize),
                                font: fontBold,
                                color: rgb(wR, wG, wB),
                                opacity,
                                rotate: degrees(config.watermarkRotationDeg),
                            });
                        }
                    }
                }
            }

            // 2. Sequential Bates Stamp + Confidentiality Footer
            if (config.enableBatesStamping && batesLabel && !(config.skipFirstCoverPageForBates && isFirst)) {
                const sz = Math.max(7, Math.min(16, config.batesFontSizePt));
                const txtW = fontBold.widthOfTextAtSize(batesLabel, sz);
                let bx = width - txtW - 24;
                let by = 18;
                if (config.batesPosition.startsWith('TOP_')) by = height - 24;
                if (config.batesPosition.endsWith('_LEFT')) bx = 24;
                else if (config.batesPosition.endsWith('_CENTER')) bx = (width - txtW) / 2;

                page.drawRectangle({
                    x: bx - 4,
                    y: by - 3,
                    width: txtW + 8,
                    height: sz + 6,
                    color: rgb(1, 1, 1),
                    opacity: 0.88,
                });
                page.drawText(batesLabel, {
                    x: bx,
                    y: by,
                    size: sz,
                    font: fontBold,
                    color: rgb(bR, bG, bB),
                });
            }

            if (config.enableBatesStamping && config.confidentialityFooterText.trim()) {
                const confX = config.batesPosition === 'BOTTOM_LEFT' ? Math.min(width - 140, 210) : 24;
                page.drawText(toWinAnsiSafe(config.confidentialityFooterText).slice(0, 90), {
                    x: Math.max(24, confX),
                    y: 10,
                    size: 7,
                    font: fontReg,
                    color: rgb(0.35, 0.38, 0.45),
                });
            }

            // 3. Page-1 Exhibit Sticker
            if (config.enableExhibitStickerPage1 && isFirst) {
                const boxW = 148;
                const boxH = 40;
                const ex = width - boxW - 22;
                const ey = height - boxH - 28;
                page.drawRectangle({
                    x: ex,
                    y: ey,
                    width: boxW,
                    height: boxH,
                    color: rgb(1, 0.98, 0.86),
                    borderColor: rgb(0.75, 0.15, 0.15),
                    borderWidth: 1.5,
                });
                page.drawText(toWinAnsiSafe(config.exhibitStickerLabel || 'EXHIBIT A').slice(0, 22), {
                    x: ex + 8,
                    y: ey + 23,
                    size: 10,
                    font: fontBold,
                    color: rgb(0.75, 0.12, 0.12),
                });
                page.drawText(toWinAnsiSafe(config.exhibitCaseNumber || '').slice(0, 28), {
                    x: ex + 8,
                    y: ey + 9,
                    size: 7.5,
                    font: fontReg,
                    color: rgb(0.2, 0.22, 0.26),
                });
            }

            // 4. Signature Block (Uploaded PNG/JPEG OR Drawn/Cursive) & Per-Page Initials
            const placeSig =
                config.enableDigitalSignature &&
                (config.signaturePlacement === 'ALL_PAGES' ||
                    (config.signaturePlacement === 'FIRST_PAGE_ONLY' && isFirst) ||
                    (config.signaturePlacement === 'LAST_PAGE_ONLY' && isLast));

            if (placeSig) {
                const sigX = Math.max(24, width - 252);
                const sigY = 38;
                const sigW = 228;
                const sigH = 78;
                page.drawRectangle({
                    x: sigX,
                    y: sigY,
                    width: sigW,
                    height: sigH,
                    color: rgb(0.98, 0.99, 1),
                    borderColor: rgb(sR, sG, sB),
                    borderWidth: 1,
                    opacity: 0.95,
                });

                if (uploadedSigImg) {
                    const scaled = uploadedSigImg.scaleToFit(sigW - 20, 32);
                    page.drawImage(uploadedSigImg, {
                        x: sigX + 10,
                        y: sigY + 38,
                        width: scaled.width,
                        height: scaled.height,
                    });
                } else if (config.drawnSignaturePoints && config.drawnSignaturePoints.length > 0) {
                    for (const stroke of config.drawnSignaturePoints) {
                        for (let k = 1; k < stroke.length; k++) {
                            const p0 = stroke[k - 1];
                            const p1 = stroke[k];
                            page.drawLine({
                                start: { x: sigX + 10 + (p0.x / 340) * 140, y: sigY + 70 - (p0.y / 110) * 32 },
                                end: { x: sigX + 10 + (p1.x / 340) * 140, y: sigY + 70 - (p1.y / 110) * 32 },
                                thickness: 1.5,
                                color: rgb(sR, sG, sB),
                            });
                        }
                    }
                } else if (config.signatureStyle === 'CORPORATE_ROUND_SEAL') {
                    const cx = sigX + 34;
                    const cy = sigY + 54;
                    page.drawCircle({
                        x: cx,
                        y: cy,
                        size: 20,
                        borderColor: rgb(sR, sG, sB),
                        borderWidth: 1.8,
                    });
                    page.drawCircle({
                        x: cx,
                        y: cy,
                        size: 15,
                        borderColor: rgb(sR, sG, sB),
                        borderWidth: 0.8,
                    });
                    const sealInitials = toWinAnsiSafe(
                        (config.signerInitials || config.signerFullName.slice(0, 2) || 'OK').toUpperCase().slice(0, 4)
                    );
                    page.drawText(sealInitials, {
                        x: cx - Math.min(12, sealInitials.length * 3.2),
                        y: cy - 3.5,
                        size: 9,
                        font: fontBold,
                        color: rgb(sR, sG, sB),
                    });
                    page.drawText(toWinAnsiSafe(config.signerFullName || 'OFFICIAL SEAL').slice(0, 24), {
                        x: sigX + 60,
                        y: sigY + 50,
                        size: 10.5,
                        font: fontBold,
                        color: rgb(sR, sG, sB),
                    });
                } else {
                    page.drawText(toWinAnsiSafe(config.signerFullName).slice(0, 34), {
                        x: sigX + 10,
                        y: sigY + 46,
                        size: 14,
                        font: fontItalic,
                        color: rgb(sR, sG, sB),
                    });
                }

                page.drawText(toWinAnsiSafe(`Signed by: ${config.signerFullName}`).slice(0, 46), {
                    x: sigX + 10,
                    y: sigY + 26,
                    size: 7.5,
                    font: fontBold,
                    color: rgb(0.15, 0.18, 0.24),
                });
                page.drawText(toWinAnsiSafe(`UTC: ${stampedMeta.signingTimestampIso} | ${config.signingLocation}`).slice(0, 52), {
                    x: sigX + 10,
                    y: sigY + 15,
                    size: 6.5,
                    font: fontReg,
                    color: rgb(0.35, 0.4, 0.48),
                });
                page.drawText(`SHA-256: ${inputFile.originalSha256Hex.slice(0, 24)}...`, {
                    x: sigX + 10,
                    y: sigY + 6,
                    size: 6.5,
                    font: fontReg,
                    color: rgb(0.35, 0.4, 0.48),
                });
            } else if (config.enableDigitalSignature && config.initialAllPages && config.signerInitials.trim()) {
                page.drawText(`Initials: ${config.signerInitials.trim().slice(0, 6)}`, {
                    x: 24,
                    y: 28,
                    size: 8.5,
                    font: fontBold,
                    color: rgb(sR, sG, sB),
                });
            }
        }

        // 5. Append Execution & Integrity Certificate Page
        if (config.enableDigitalSignature && config.appendAuditCertificatePage) {
            const certPage = pdfDoc.addPage([612, 792]);
            const rows = [
                'KIVAROTOOLS EXECUTION & INTEGRITY AUDIT CERTIFICATE',
                `Source Document: ${inputFile.fileName}`,
                `Original Pages: ${inputFile.pageCount} | Bates Range: ${stampedMeta.firstBatesNumber} to ${stampedMeta.lastBatesNumber}`,
                `Original Input SHA-256: ${inputFile.originalSha256Hex}`,
                `Signer Identity: ${config.signerFullName} <${config.signerEmail}>`,
                `Signer Role: ${config.signerTitleRole}`,
                `Signing Reason: ${config.signingReason}`,
                `Signing Location: ${config.signingLocation}`,
                `Execution Timestamp (UTC): ${stampedMeta.signingTimestampIso}`,
                'Processing Mode: 100% Browser-Local (Layout-Preserving PDF Overlay)',
                'Note: Local client-side visual signature & SHA-256 integrity seal (not a CA-issued PKCS#7 certificate).',
            ];
            let cy = 730;
            rows.forEach((line, i) => {
                certPage.drawText(toWinAnsiSafe(line), {
                    x: 42,
                    y: cy,
                    size: i === 0 ? 13 : 9.5,
                    font: i === 0 ? fontBold : fontReg,
                    color: i === 0 ? rgb(0.08, 0.22, 0.48) : rgb(0.15, 0.18, 0.24),
                });
                cy -= i === 0 ? 28 : 20;
            });
        }

        if (config.scrubDocumentInfoMetadata) {
            pdfDoc.setTitle('');
            pdfDoc.setAuthor('');
            pdfDoc.setSubject('');
            pdfDoc.setCreator('');
            pdfDoc.setKeywords([]);
            pdfDoc.setProducer('KivaroTools Client-Side PDF Signer & Bates Studio');
        }

        const rawSaved = await pdfDoc.save({ useObjectStreams: false });
        const sealed = appendIncrementalSigSealToPdf(rawSaved, config);
        return sealed.sealedBytes;
    } catch {
        return null;
    }
}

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
    const [padInkColor, setPadInkColor] = useState<'#1e3a8a' | '#0f172a' | '#991b1b'>('#1e3a8a');
    const [undoStack, setUndoStack] = useState<PdfStudioConfig[]>([]);
    const [redoStack, setRedoStack] = useState<PdfStudioConfig[]>([]);
    const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(false);
    const [externalVerifyFileName, setExternalVerifyFileName] = useState<string | null>(null);
    const [externalVerifyResult, setExternalVerifyResult] = useState<SignatureVerificationResult | null>(null);

    const pdfInputRef = useRef<HTMLInputElement | null>(null);
    const verifyPdfInputRef = useRef<HTMLInputElement | null>(null);
    const sigImgInputRef = useRef<HTMLInputElement | null>(null);
    const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
        } catch {
            // Storage unavailable
        }
    }, []);

    const updateConfigWithHistory = useCallback(
        (updater: (prev: PdfStudioConfig) => PdfStudioConfig) => {
            setConfig((prev) => {
                const next = updater(prev);
                setUndoStack((hist) => [...hist.slice(-19), prev]);
                setRedoStack([]);
                return next;
            });
        },
        []
    );

    const handleUndoConfig = () => {
        if (undoStack.length === 0) return;
        const previous = undoStack[undoStack.length - 1];
        setUndoStack((hist) => hist.slice(0, -1));
        setRedoStack((hist) => [...hist.slice(-19), config]);
        setConfig(previous);
        setStatusNotice('Undid last configuration change.');
    };

    const handleRedoConfig = () => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setRedoStack((hist) => hist.slice(0, -1));
        setUndoStack((hist) => [...hist.slice(-19), config]);
        setConfig(next);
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
        try {
            const ab = await f.arrayBuffer();
            const res = verifySignedPdfIntegrity(new Uint8Array(ab));
            setExternalVerifyFileName(f.name);
            setExternalVerifyResult(res);
            setStatusNotice(`Verified external PDF "${f.name}" locally in browser memory.`);
        } catch {
            setErrorNotice(`Could not inspect "${f.name}" for /Type /Sig integrity.`);
        }
    };

    const report = useMemo(() => analyzeAndCompilePdfStudio(files, debouncedConfig), [files, debouncedConfig]);

    const activeVerification = useMemo(() => {
        if (!simulateTamperTest || report.stampedFiles.length === 0) {
            return report.signatureVerification;
        }
        const tampered = new Uint8Array(report.stampedFiles[0].stampedPdfBytes);
        if (tampered.length > 120) {
            tampered[100] = (tampered[100] + 1) & 0xff;
        }
        return verifySignedPdfIntegrity(tampered);
    }, [simulateTamperTest, report]);

    const copyText = (text: string, id: string) => {
        if (!text) return;
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(text);
        }
        setCopiedId(id);
        setTimeout(() => {
            setCopiedId((prev) => (prev === id ? null : prev));
        }, 1800);
    };

    const handleSelectPreset = (presetId: PdfPresetScenarioId) => {
        const scenario = getPresetPdfStudioScenario(presetId);
        setActivePresetId(presetId);
        setErrorNotice(null);
        setFiles(scenario.files);
        updateConfigWithHistory(() => scenario.config);
        if (presetId === 'compliance_defect_linter_demo') {
            setActiveDeepTab('compliance_linter_12');
        } else if (presetId === 'multi_pdf_continuous_bates_batch') {
            setActiveDeepTab('bates_batch_index');
        } else if (presetId === 'executive_nda_signature_audit') {
            setActiveDeepTab('byterange_sha256_verifier');
        }
        setStatusNotice(scenario.description);
    };

    const handleResetToZero = () => {
        setActivePresetId(null);
        setErrorNotice(null);
        setFiles([]);
        setConfig(getDefaultPdfStudioConfig());
        setWetInkRemovedPixels(0);
        setStatusNotice(
            'Workspace reset to clean 0 state. Click any of the 6 Legal & Enterprise Scenario Presets above or upload your own PDF files.'
        );
    };

    const handlePdfFilesSelected = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const loaded: PdfInputFileItem[] = [];
        const errors: string[] = [];
        for (let i = 0; i < fileList.length; i++) {
            const f = fileList[i];
            try {
                const ab = await f.arrayBuffer();
                const parsed = parseSinglePdfBytes(new Uint8Array(ab), f.name, `${Date.now()}_${i}`);
                loaded.push(parsed);
            } catch (err) {
                errors.push(err instanceof Error ? err.message : `Could not parse "${f.name}" as a valid PDF.`);
            }
        }
        if (errors.length > 0) {
            setErrorNotice(errors.join(' • '));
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
                    setConfig((prev) => ({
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

    const buildUnifiedStampedFile = async (sf: StampedPdfOutputItem): Promise<StampedPdfOutputItem> => {
        const origFile = files.find((f) => f.id === sf.id);
        if (!origFile) return sf;
        const preservedBytes = await stampOriginalPdfPreservingLayout(
            origFile,
            sf,
            report.pageBatesIndex,
            config
        );
        if (preservedBytes && preservedBytes.length > 0) {
            const verified = verifySignedPdfIntegrity(preservedBytes);
            return {
                ...sf,
                stampedPdfBytes: preservedBytes,
                stampedByteLength: preservedBytes.length,
                stampedSha256Hex: computeSha256Hex(preservedBytes),
                byteRangeArray: verified.byteRange || sf.byteRangeArray,
            };
        }
        return sf;
    };

    const handleDownloadPrimaryPdf = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        setIsExporting(true);
        try {
            const unified = await buildUnifiedStampedFile(report.stampedFiles[0]);
            triggerBinaryDownload(unified.stampedPdfBytes, unified.outputFileName, 'application/pdf');
            setStatusNotice(`Downloaded "${unified.outputFileName}" (SHA-256: ${unified.stampedSha256Hex.slice(0, 16)}…).`);
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadBatchZip = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        setIsExporting(true);
        try {
            const upgradedFiles = await Promise.all(
                report.stampedFiles.map((sf) => buildUnifiedStampedFile(sf))
            );
            const primaryVerification =
                upgradedFiles.length > 0
                    ? verifySignedPdfIntegrity(upgradedFiles[0].stampedPdfBytes)
                    : report.signatureVerification;
            const zipBytes = exportBatchSignedZipArchive({
                ...report,
                stampedFiles: upgradedFiles,
                signatureVerification: primaryVerification,
            });
            triggerBinaryDownload(zipBytes, 'kivarotools-signed-bates-production-batch.zip', 'application/zip');
            setStatusNotice(`Downloaded batch ZIP (${upgradedFiles.length} PDFs + synchronized CSV & JSON audit hashes).`);
        } finally {
            setIsExporting(false);
        }
    };

    const handleDownloadXlsx = () => {
        const xlsxBytes = exportBatesProductionXlsx(report);
        triggerBinaryDownload(
            xlsxBytes,
            'kivarotools-ediscovery-bates-production-log.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
    };

    const handleDownloadCsv = () => {
        const csv = exportBatesProductionCsv(report);
        triggerBinaryDownload(
            new TextEncoder().encode(csv),
            'kivarotools-ediscovery-bates-production-log.csv',
            'text/csv;charset=utf-8'
        );
    };

    const handleDownloadConcordanceDat = () => {
        const dat = exportBatesProductionConcordanceDat(report);
        triggerBinaryDownload(
            new TextEncoder().encode(dat),
            'kivarotools-relativity-concordance-bates.dat',
            'text/plain;charset=utf-8'
        );
    };

    const handleDownloadAuditJson = async () => {
        if (report.stampedFiles.length === 0 || isExporting) return;
        setIsExporting(true);
        try {
            const unifiedPrimary = await buildUnifiedStampedFile(report.stampedFiles[0]);
            const syncedVerification = verifySignedPdfIntegrity(unifiedPrimary.stampedPdfBytes);
            const json = JSON.stringify(
                {
                    engineVersion: report.engineVersion,
                    globalBatesRange: `${report.globalFirstBatesId} .. ${report.globalLastBatesId}`,
                    complianceScore: report.complianceScore,
                    complianceGrade: report.complianceGrade,
                    primaryOutputFileName: unifiedPrimary.outputFileName,
                    primaryOutputSha256Hex: unifiedPrimary.stampedSha256Hex,
                    signatureVerification: syncedVerification,
                    pageBatesIndex: report.pageBatesIndex,
                },
                null,
                2
            );
            triggerBinaryDownload(
                new TextEncoder().encode(json),
                'kivarotools-pdf-cryptographic-audit-certificate.json',
                'application/json;charset=utf-8'
            );
        } finally {
            setIsExporting(false);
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

    const redrawSignaturePad = (strokes: { x: number; y: number }[][], strokeColor = padInkColor) => {
        const canvas = sigCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const stroke of strokes) {
            if (stroke.length === 0) continue;
            ctx.beginPath();
            ctx.moveTo(stroke[0].x, stroke[0].y);
            for (let i = 1; i < stroke.length; i++) {
                ctx.lineTo(stroke[i].x, stroke[i].y);
            }
            ctx.stroke();
        }
    };

    const handleUndoLastStroke = () => {
        setConfig((prev) => {
            const nextStrokes = prev.drawnSignaturePoints.slice(0, -1);
            redrawSignaturePad(nextStrokes, padInkColor);
            return { ...prev, drawnSignaturePoints: nextStrokes };
        });
    };

    const handlePadPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = sigCanvasRef.current;
        if (!canvas) return;
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Pointer capture unavailable
        }
        const pt = getScaledCanvasCoords(e, canvas);
        activeStrokeRef.current = [pt];
        setIsDrawingPad(true);
        setConfig((prev) => ({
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
        const canvas = sigCanvasRef.current;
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
            setConfig((prev) => {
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
        const canvas = sigCanvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
        activeStrokeRef.current = [];
        setConfig((prev) => ({ ...prev, drawnSignaturePoints: [] }));
    };

    const activePreviewPageRec =
        report.pageBatesIndex[
        Math.max(0, Math.min(report.pageBatesIndex.length - 1, config.previewPageIndex || 0))
        ] || report.pageBatesIndex[0];

    const isLoaded = !report.isIdleEmpty;

    return (
        <div className="space-y-6 w-full min-w-0 max-w-full overflow-x-hidden text-slate-900 dark:text-slate-100">
            {/* ============================================================================
          SECTION 1: TOP STUDIO HEADER, MULTI-PDF LOADER & 6 INSTANT 1-CLICK PRESETS
          ============================================================================ */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>100% Client-Side PDF 1.7 Binary Studio (0 Server Uploads)</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                <Cpu className="w-3.5 h-3.5 shrink-0" />
                                <span>v{PDF_SIGNER_BATES_ENGINE_VERSION}</span>
                            </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                            PDF Digital Signer (<code>/ByteRange</code> &amp; SHA-256 Seal), Multi-Layer Watermark &amp; Legal Bates Stamper
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Execute PDF agreements with handwritten signatures, page initials, corporate seals, and ISO 32000-1{' '}
                            <code>/Sig /ByteRange</code> dictionaries; apply diagonal tiled <code>Underlay</code> or{' '}
                            <code>Overlay</code> watermarks with dynamic macros; and stamp sequential multi-PDF legal Bates numbers
                            with <code>94% Shrink-to-Fit</code> margin protection and Page 1 <code>EXHIBIT A</code> court stickers.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                        <button
                            type="button"
                            onClick={() => pdfInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-xs transition cursor-pointer"
                        >
                            <Upload className="w-4 h-4 shrink-0" />
                            <span>Upload PDF(s)</span>
                        </button>
                        {isLoaded && (
                            <button
                                type="button"
                                onClick={() => void handleDownloadPrimaryPdf()}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition cursor-pointer"
                            >
                                <Download className="w-4 h-4 shrink-0" />
                                <span>Download Stamped .PDF</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleUndoConfig}
                            disabled={undoStack.length === 0}
                            aria-label="Undo last configuration change"
                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <Undo2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">Undo</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleRedoConfig}
                            disabled={redoStack.length === 0}
                            aria-label="Redo configuration change"
                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <Redo2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">Redo</span>
                        </button>
                        <button
                            type="button"
                            onClick={hasSavedProfile ? handleLoadSignerProfile : handleSaveSignerProfile}
                            title="Save or load your signer identity locally in browser storage"
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <Save className="w-3.5 h-3.5 shrink-0" />
                            <span>{hasSavedProfile ? 'Load Profile' : 'Save Profile'}</span>
                        </button>
                        {hasSavedProfile && (
                            <button
                                type="button"
                                onClick={handleClearSignerProfile}
                                aria-label="Clear saved signer profile"
                                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 py-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            >
                                <span>Clear Profile</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleResetToZero}
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            title="Reset workspace and all counters to 0"
                        >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Reset (0)</span>
                        </button>
                    </div>
                </div>

                {/* 6 Instant 1-Click Legal & Enterprise Scenario Cards (2-Column Responsive Grid) */}
                <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>
                                Instant 1-Click Legal &amp; Enterprise PDF Scenarios (Click Any Preset to Load Sample PDFs &amp; Live Preview):
                            </span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">6 Real Binary PDF Samples</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {QUICK_PDF_PRESETS.map((preset) => {
                            const isSelected = activePresetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleSelectPreset(preset.id)}
                                    className={`min-w-0 text-left p-3.5 rounded-xl border transition group cursor-pointer ${isSelected
                                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/90 dark:bg-indigo-950/60 ring-2 ring-indigo-500/25 shadow-xs'
                                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/60 dark:bg-slate-800/40'
                                        }`}
                                >
                                    <div className="flex items-start justify-between gap-2 mb-1">
                                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 break-words">
                                            {preset.title}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${isSelected
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                                }`}
                                        >
                                            {isSelected ? '✓ Active' : 'Load'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                                            {preset.pipelineTag}
                                        </span>
                                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                                            {preset.badge}
                                        </span>
                                    </div>
                                    <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400 break-words">
                                        {preset.subtitle}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {errorNotice && (
                    <div aria-live="assertive"
                        role="alert"
                        className="rounded-xl border border-rose-300 dark:border-rose-900/80 bg-rose-50/90 dark:bg-rose-950/40 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-rose-950 dark:text-rose-200"
                    >
                        <div className="flex items-start sm:items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
                            <span className="font-semibold break-words">{errorNotice}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setErrorNotice(null)}
                            className="text-rose-700 dark:text-rose-300 hover:underline font-bold shrink-0 cursor-pointer"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {statusNotice && (
                    <div role="status" aria-live="polite" className="rounded-xl border border-indigo-200 dark:border-indigo-900/80 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-indigo-950 dark:text-indigo-200">
                        <div className="flex items-start sm:items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                            <span className="break-words">{statusNotice}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setStatusNotice(null)}
                            className="text-indigo-700 dark:text-indigo-300 hover:underline font-bold shrink-0 cursor-pointer"
                        >
                            Dismiss
                        </button>
                    </div>
                )}
            </div>

            {/* ============================================================================
          SECTION 2: LIVE CRYPTOGRAPHIC SEAL, BATES RANGE & 12-RULE COMPLIANCE HERO BAR
          ============================================================================ */}
            <div
                className={`rounded-2xl border p-4 sm:p-5 shadow-sm transition ${!isLoaded
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-900 text-white'
                    : report.criticalFindingsCount > 0
                        ? 'border-rose-500/40 bg-gradient-to-r from-rose-950 via-slate-900 to-rose-950 text-white'
                        : report.warningFindingsCount > 0
                            ? 'border-amber-500/40 bg-gradient-to-r from-amber-950 via-slate-900 to-slate-900 text-white'
                            : 'border-emerald-500/40 bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950 text-white'
                    }`}
            >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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
                                        : report.signatureVerification.hasEmbeddedSigDictionary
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
                                ? '0 Active PDF Documents — Select a Scenario Preset Above or Drop PDF Files Below'
                                : `${report.totalFilesCount} PDF File(s) • ${report.totalInputPagesCount} Input Pages → ${report.totalOutputPagesCount} Output Pages (${config.appendAuditCertificatePage && config.enableDigitalSignature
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
                                12-Rule Readiness Score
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
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm transition cursor-pointer"
                            >
                                <Wrench className="w-4 h-4 shrink-0" />
                                <span>1-Click Auto-Fix ({report.lintFindings.length} Alerts)</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ============================================================================
          SECTION 3: LIVE PAGE PREVIEW CANVAS & 3-PIPELINE CONFIGURATION WORKBENCH
          ============================================================================ */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-5">
                {/* Pipeline Toggle Strip (Flex-Wrap so buttons never clip!) */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Active Document Execution &amp; Stamping Pipelines (Combine Any or All 4)
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setConfig((p) => ({ ...p, enableDigitalSignature: !p.enableDigitalSignature }))
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${config.enableDigitalSignature
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                    }`}
                            >
                                {config.enableDigitalSignature ? '✓ ' : ''}1. Digital Signature &amp; /ByteRange Seal
                            </button>

                            <button
                                type="button"
                                onClick={() => setConfig((p) => ({ ...p, enableWatermark: !p.enableWatermark }))}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${config.enableWatermark
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                    }`}
                            >
                                {config.enableWatermark ? '✓ ' : ''}2. Diagonal / Tiled Watermark
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setConfig((p) => ({ ...p, enableBatesStamping: !p.enableBatesStamping }))
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${config.enableBatesStamping
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                    }`}
                            >
                                {config.enableBatesStamping ? '✓ ' : ''}3. Sequential Bates Numbering
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setConfig((p) => ({
                                        ...p,
                                        enableExhibitStickerPage1: !p.enableExhibitStickerPage1,
                                    }))
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${config.enableExhibitStickerPage1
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
                            onClick={() => void handleDownloadBatchZip()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition shrink-0 cursor-pointer"
                        >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Download Batch .ZIP ({report.stampedFiles.length} PDFs)</span>
                        </button>
                    )}
                </div>

                {/* Live Visual Page Preview Card + 3-Pipeline Parameter Controls */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    {/* Left 5 cols on md+: Live High-DPI Page Preview & Overlay Legend */}
                    <div className="min-w-0 md:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <Eye className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>Live Page Stream Preview</span>
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                                {isLoaded
                                    ? `${activePreviewPageRec?.fileName || files[0].fileName} (${Math.round(
                                        activePreviewPageRec?.pageWidthPt || files[0].pageWidthPt || 612
                                    )}×${Math.round(
                                        activePreviewPageRec?.pageHeightPt || files[0].pageHeightPt || 792
                                    )} pt)`
                                    : '0 Pages'}
                            </span>
                        </div>

                        {!isLoaded ? (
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
                                className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition motion-reduce:transition-none space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${isDragActive
                                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500'
                                    }`}
                            >
                                <Upload className="w-7 h-7 text-indigo-600 mx-auto" />
                                <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                                    Drop .PDF Files Here or Click a Scenario Preset Above
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    Supports Single or Multi-PDF Batch Continuous Bates Stamping, Watermarking &amp; Signing (Max 50 MB / 500 pages per file)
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
                                {/* Multi-PDF Batch Queue Manager */}
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                        <span>Batch Queue ({files.length} {files.length === 1 ? 'File' : 'Files'})</span>
                                        <span className="font-mono text-[10px] text-slate-400">Reorder to adjust Bates sequence</span>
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
                                                            className="min-h-[36px] min-w-[36px] sm:min-h-[26px] sm:min-w-[26px] inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        >
                                                            <ArrowUp className="w-3 h-3" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMoveFile(fIdx, 1)}
                                                            disabled={fIdx === files.length - 1}
                                                            aria-label={`Move ${f.fileName} down in batch order`}
                                                            className="min-h-[36px] min-w-[36px] sm:min-h-[26px] sm:min-w-[26px] inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                                        >
                                                            <ArrowDown className="w-3 h-3" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveFile(f.id)}
                                                            aria-label={`Remove ${f.fileName} from batch`}
                                                            className="min-h-[36px] min-w-[36px] sm:min-h-[26px] sm:min-w-[26px] inline-flex items-center justify-center rounded border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                {report.pageBatesIndex.length > 1 && (
                                    <div className="flex items-center justify-between gap-2">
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
                                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            <ChevronLeft className="w-3.5 h-3.5" />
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
                                            className="min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-base sm:text-xs font-mono font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            {report.pageBatesIndex.map((pgRec, idx) => (
                                                <option key={pgRec.globalPageNumber} value={idx}>
                                                    Page {pgRec.globalPageNumber} / {report.pageBatesIndex.length} ({pgRec.assignedBatesId})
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
                                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            <span>Next</span>
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}

                                <div className="flex justify-center bg-slate-200/70 dark:bg-slate-900 rounded-xl p-3 border border-slate-300/80 dark:border-slate-800">
                                    <img
                                        src={report.activePreviewPngDataUri}
                                        alt="Live Stamped PDF Page Preview"
                                        className="w-48 sm:w-52 h-auto rounded shadow-md border border-slate-300 dark:border-slate-700"
                                    />
                                </div>

                                {/* Live Stamp Telemetry Badges on Preview (Reflects Selected Page) */}
                                <div className="space-y-1.5 text-[11px]">
                                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-500">
                                            Page #{activePreviewPageRec?.globalPageNumber || 1} Bates ID:
                                        </span>
                                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 break-all">
                                            {activePreviewPageRec?.assignedBatesId || '—'} ({config.batesPosition})
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-500">Exhibit &amp; Execution:</span>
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
                                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                                        <span className="font-semibold text-slate-500">Watermark Layer:</span>
                                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                            {config.enableWatermark
                                                ? `${config.watermarkOpacityPercent}% • ${config.watermarkRotationDeg}° (${config.watermarkLayer === 'UNDERLAY_BEHIND_TEXT' ? 'Underlay' : 'Overlay'
                                                })`
                                                : 'Disabled'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right 7 cols on md+: Bates, Watermark & Digital Signature Parameter Cards */}
                    <div className="min-w-0 md:col-span-7 space-y-4">
                        {/* CARD A: LEGAL BATES NUMBERING & COURT EXHIBIT STICKER CONTROLS */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                                <span className="font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                                    <Stamp className="w-3.5 h-3.5 shrink-0" />
                                    <span>A. Legal Bates Numbering, Shrink-to-Fit &amp; Court Exhibit Sticker</span>
                                </span>
                                <div className="flex flex-wrap items-center gap-3">
                                    <label className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.shrinkPageToFitSafeMargins}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, shrinkPageToFitSafeMargins: e.target.checked }))
                                            }
                                            className="rounded accent-emerald-600"
                                        />
                                        <span>Shrink Page 94% (Margin Safe)</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.skipFirstCoverPageForBates}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, skipFirstCoverPageForBates: e.target.checked }))
                                            }
                                            className="rounded accent-indigo-600"
                                        />
                                        <span>Skip Cover Page 1</span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Bates Prefix &amp; Suffix
                                    </label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="text"
                                            value={config.batesPrefix}
                                            onChange={(e) => setConfig((p) => ({ ...p, batesPrefix: e.target.value }))}
                                            placeholder="Prefix (ACME-)"
                                            className="w-2/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono"
                                        />
                                        <input
                                            type="text"
                                            value={config.batesSuffix}
                                            onChange={(e) => setConfig((p) => ({ ...p, batesSuffix: e.target.value }))}
                                            placeholder="Suffix"
                                            title="Optional Bates suffix (e.g. -CONF)"
                                            className="w-1/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Start # &amp; Zero-Pad Digits
                                    </label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="number"
                                            min={1}
                                            value={config.batesStartNumber}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    batesStartNumber: Math.max(1, Number(e.target.value) || 1),
                                                }))
                                            }
                                            className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono"
                                        />
                                        <input
                                            type="number"
                                            min={1}
                                            max={12}
                                            value={config.batesZeroPadDigits}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    batesZeroPadDigits: Math.max(1, Math.min(12, Number(e.target.value) || 6)),
                                                }))
                                            }
                                            title="Zero-padding digits (e.g. 6 -> 000001)"
                                            className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Stamp Position (6-Zone)
                                    </label>
                                    <select
                                        value={config.batesPosition}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                batesPosition: e.target.value as BatesStampPosition,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5"
                                    >
                                        {BATES_POSITIONS.map((pos) => (
                                            <option key={pos.id} value={pos.id}>
                                                {pos.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Page 1 Court Exhibit Sticker &amp; Case No.
                                    </label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="text"
                                            value={config.exhibitStickerLabel}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, exhibitStickerLabel: e.target.value }))
                                            }
                                            placeholder="EXHIBIT A"
                                            className="w-2/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono font-bold"
                                        />
                                        <input
                                            type="text"
                                            value={config.exhibitCaseNumber}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, exhibitCaseNumber: e.target.value }))
                                            }
                                            placeholder="Case No. 2026-CV-04918"
                                            className="w-3/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Protective Order / Confidentiality Footer
                                    </label>
                                    <input
                                        type="text"
                                        value={config.confidentialityFooterText}
                                        onChange={(e) =>
                                            setConfig((p) => ({ ...p, confidentialityFooterText: e.target.value }))
                                        }
                                        placeholder="CONFIDENTIAL — SUBJECT TO PROTECTIVE ORDER"
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* CARD B: MULTI-LAYER DIAGONAL / TILED WATERMARK & DYNAMIC MACROS */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                                <span className="font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 shrink-0" />
                                    <span>B. Multi-Layer Watermark (Underlay vs. Overlay &amp; Dynamic Macros)</span>
                                </span>
                                <div className="flex flex-wrap gap-1">
                                    {(['{{RECIPIENT}}', '{{BATES}}', '{{DATE}}', '{{PAGE}}', '{{SHA256_8}}'] as const).map(
                                        (macro) => (
                                            <button
                                                key={macro}
                                                type="button"
                                                onClick={() =>
                                                    setConfig((p) => ({
                                                        ...p,
                                                        watermarkText: `${p.watermarkText} • ${macro}`,
                                                    }))
                                                }
                                                className="px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300 font-mono text-[10px] cursor-pointer"
                                            >
                                                +{macro}
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Watermark Template (Supports Dynamic Macros)
                                    </label>
                                    <input
                                        type="text"
                                        value={config.watermarkText}
                                        onChange={(e) => setConfig((p) => ({ ...p, watermarkText: e.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Data-Room Recipient (<code>{'{{RECIPIENT}}'}</code>)
                                    </label>
                                    <input
                                        type="text"
                                        value={config.watermarkRecipientName}
                                        onChange={(e) =>
                                            setConfig((p) => ({ ...p, watermarkRecipientName: e.target.value }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Grid Layout Mode
                                    </label>
                                    <select
                                        value={config.watermarkLayout}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                watermarkLayout: e.target.value as WatermarkLayoutMode,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5"
                                    >
                                        <option value="TILED_DIAGONAL_GRID">Tiled 3x4 Grid (Anti-Crop)</option>
                                        <option value="SINGLE_CENTER">Single Diagonal Center</option>
                                        <option value="SINGLE_TOP_BANNER">Single Top Header Banner</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Z-Order Layer (PDF Stream)
                                    </label>
                                    <select
                                        value={config.watermarkLayer}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                watermarkLayer: e.target.value as WatermarkLayerPosition,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5"
                                    >
                                        <option value="UNDERLAY_BEHIND_TEXT">Underlay (Behind Text)</option>
                                        <option value="OVERLAY_OVER_TEXT">Overlay (Over Text)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Opacity ({config.watermarkOpacityPercent}%) &amp; Angle ({config.watermarkRotationDeg}°)
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <input
                                            type="range"
                                            min={5}
                                            max={95}
                                            value={config.watermarkOpacityPercent}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    watermarkOpacityPercent: Number(e.target.value) || 22,
                                                }))
                                            }
                                            title="Watermark opacity (%)"
                                            className="w-3/5 accent-violet-600 cursor-pointer"
                                        />
                                        <input
                                            type="number"
                                            min={-90}
                                            max={90}
                                            value={config.watermarkRotationDeg}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    watermarkRotationDeg: Math.max(-90, Math.min(90, Number(e.target.value) || 0)),
                                                }))
                                            }
                                            title="Watermark rotation angle (-90° to +90°)"
                                            className="w-2/5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 font-mono text-center"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* CARD C: DIGITAL SIGNATURE, PAGE INITIALS & /BYTERANGE SEAL */}
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                                <span className="font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                                    <FileSignature className="w-3.5 h-3.5 shrink-0" />
                                    <span>C. Digital Signature, Page Initials &amp; SHA-256 Audit Certificate</span>
                                </span>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.initialAllPages}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, initialAllPages: e.target.checked }))
                                            }
                                            className="rounded accent-emerald-600"
                                        />
                                        <span>Initial Pages ({config.signerInitials})</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.appendAuditCertificatePage}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    appendAuditCertificatePage: e.target.checked,
                                                }))
                                            }
                                            className="rounded accent-emerald-600"
                                        />
                                        <span>Audit Cert Page</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.flattenFormFieldsAndAnnotations}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    flattenFormFieldsAndAnnotations: e.target.checked,
                                                }))
                                            }
                                            className="rounded accent-emerald-600"
                                        />
                                        <span>Flatten AcroForm</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={config.scrubDocumentInfoMetadata}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    scrubDocumentInfoMetadata: e.target.checked,
                                                }))
                                            }
                                            className="rounded accent-emerald-600"
                                        />
                                        <span>Scrub /Info</span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Signer Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={config.signerFullName}
                                        onChange={(e) => setConfig((p) => ({ ...p, signerFullName: e.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Signing Reason (<code>/Reason</code>)
                                    </label>
                                    <input
                                        type="text"
                                        value={config.signingReason}
                                        onChange={(e) => setConfig((p) => ({ ...p, signingReason: e.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Jurisdiction / Location (<code>/Location</code>)
                                    </label>
                                    <input
                                        type="text"
                                        value={config.signingLocation}
                                        onChange={(e) => setConfig((p) => ({ ...p, signingLocation: e.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Visual Signature &amp; Seal Style
                                    </label>
                                    <select
                                        value={config.signatureStyle}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                signatureStyle: e.target.value as SignatureVisualStyle,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    >
                                        <option value="DRAWN_CURSIVE_VECTOR">Handwritten Cursive Vector</option>
                                        <option value="CORPORATE_ROUND_SEAL">Official Corporate Round Seal</option>
                                        <option value="TYPOGRAPHIC_EXECUTIVE">Typographic Executive Script</option>
                                        <option value="UPLOADED_WET_INK_PNG">Uploaded Wet-Ink PNG (Auto-Alpha)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Full Signature Page Placement
                                    </label>
                                    <select
                                        value={config.signaturePlacement}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                signaturePlacement: e.target.value as SignaturePagePlacement,
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5"
                                    >
                                        <option value="LAST_PAGE_ONLY">Final Execution Page Only (+ Initials)</option>
                                        <option value="FIRST_PAGE_ONLY">First Cover Page Only</option>
                                        <option value="ALL_PAGES">Full Signature Block on Every Page</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                        Stamp Ink Color &amp; Initials
                                    </label>
                                    <div className="flex gap-1.5">
                                        <select
                                            value={config.signatureColor}
                                            onChange={(e) => {
                                                const col = e.target.value as StampColorPreset;
                                                setConfig((p) => ({
                                                    ...p,
                                                    signatureColor: col,
                                                    batesColor: col,
                                                }));
                                            }}
                                            className="w-2/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5"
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
                                            value={config.signerInitials}
                                            onChange={(e) =>
                                                setConfig((p) => ({ ...p, signerInitials: e.target.value }))
                                            }
                                            placeholder="EV"
                                            title="Signer Initials for Intermediate Pages"
                                            className="w-1/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-center"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ============================================================================
          SECTION 4: 4 FULL-WIDTH HORIZONTAL SUMMARY ROWS (100% Overflow-Proof grid-cols-1)
          ============================================================================ */}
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
                    <div className="text-sm font-extrabold font-mono text-slate-900 dark:text-white break-all sm:text-right">
                        {isLoaded && config.enableBatesStamping
                            ? `${report.globalFirstBatesId} → ${report.globalLastBatesId}`
                            : '0'}
                    </div>
                </div>

                {/* Row 3: Cryptographic Signature Seal (/Sig /ByteRange) & SHA-256 Digest */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            3. ISO 32000-1 Cryptographic Signature (<code>/Sig /ByteRange</code>) &amp; SHA-256 Seal
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                            {isLoaded && report.stampedFiles[0]
                                ? `SHA-256: ${report.stampedFiles[0].stampedSha256Hex} • SubFilter: ${report.signatureVerification.subFilter}`
                                : '0 cryptographic signatures embedded'}
                        </div>
                    </div>
                    <div className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                        {isLoaded
                            ? report.signatureVerification.hasEmbeddedSigDictionary
                                ? '✓ /ByteRange Sealed'
                                : 'Unsigned Stamp'
                            : '0'}
                    </div>
                </div>

                {/* Row 4: 12-Rule Legal, eDiscovery & Cryptographic Readiness Linter */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0 shadow-2xs">
                    <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                            4. 12-Rule Legal, eDiscovery &amp; Cryptographic Readiness Audit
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
                    className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-2 flex flex-wrap gap-1.5"
                >
                    <button
                        type="button"
                        role="tab"
                        id="tab-signature_pad_seal"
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
                        aria-selected={activeDeepTab === 'compliance_linter_12'}
                        aria-controls="panel-compliance_linter_12"
                        onClick={() => setActiveDeepTab('compliance_linter_12')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'compliance_linter_12'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>3. 12-Rule Legal &amp; eDiscovery Linter ({report.lintFindings.length})</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-byterange_sha256_verifier"
                        aria-selected={activeDeepTab === 'byterange_sha256_verifier'}
                        aria-controls="panel-byterange_sha256_verifier"
                        onClick={() => setActiveDeepTab('byterange_sha256_verifier')}
                        className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 rounded-xl text-xs font-bold transition motion-reduce:transition-none flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeDeepTab === 'byterange_sha256_verifier'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                    >
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>4. Cryptographic /Sig &amp; /ByteRange Verifier</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        id="tab-ediscovery_audit_exports"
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

                <div role="tabpanel" id={`panel-${activeDeepTab}`} aria-labelledby={`tab-${activeDeepTab}`} className="p-4 sm:p-6 space-y-5">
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
                                                    { hex: '#1e3a8a', label: 'Navy' },
                                                    { hex: '#0f172a', label: 'Black' },
                                                    { hex: '#991b1b', label: 'Crimson' },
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
                                                    }}
                                                    style={{ backgroundColor: ink.hex }}
                                                    className={`w-5 h-5 rounded-full border-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${padInkColor === ink.hex
                                                            ? 'border-indigo-500 scale-110'
                                                            : 'border-white dark:border-slate-700'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleUndoLastStroke}
                                            disabled={config.drawnSignaturePoints.length === 0}
                                            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:underline font-semibold disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                                        >
                                            <Undo2 className="w-3.5 h-3.5" />
                                            <span>Undo Stroke</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleClearSignaturePad}
                                            className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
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
                                    className="w-full h-28 rounded-xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-white cursor-crosshair touch-none"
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
                                <input
                                    ref={sigImgInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleWetInkSignatureUpload}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    onClick={() => sigImgInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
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
                                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer"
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
                                                                Initialed ({config.signerInitials})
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
              TAB 3: 12-RULE LEGAL, EDISCOVERY & CRYPTOGRAPHIC LINTER
              ==================================================================== */}
                    {activeDeepTab === 'compliance_linter_12' && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                        12-Rule Legal Discovery, Watermark Legibility &amp; Cryptographic Signature Audit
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
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xs transition cursor-pointer"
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
                                                ? 'Ready to Audit — Click "2. Compliance & eDiscovery Defect Demo" Above to Test the 12-Rule Linter'
                                                : 'All 12 Legal, eDiscovery & Cryptographic Rules Passed (Score: 100/100 Grade A+)'}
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
                                    {isLoaded && config.enableDigitalSignature && (
                                        <button
                                            type="button"
                                            onClick={() => setSimulateTamperTest((prev) => !prev)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${simulateTamperTest
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                                                }`}
                                        >
                                            {simulateTamperTest
                                                ? '✓ Restore Intact Signed PDF'
                                                : 'Simulate 1-Byte Post-Signing Tamper Test'}
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-500 block">ByteRange Digest Verification Status</span>
                                        <span
                                            className={`font-mono font-bold break-words ${activeVerification.isByteRangeIntactAndTamperFree
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                        >
                                            {activeVerification.verificationSummary}
                                        </span>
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
                                            {activeVerification.signerName} ({activeVerification.signingLocation})
                                        </span>
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-500 block">Computed /ByteRange SHA-256 Digest</span>
                                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 break-all">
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
                                {externalVerifyResult ? (
                                    <div className="rounded-lg bg-white dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-800 space-y-1">
                                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                                            File: <span className="font-mono">{externalVerifyFileName}</span>
                                        </div>
                                        <div
                                            className={`font-mono font-bold ${externalVerifyResult.isByteRangeIntactAndTamperFree
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-rose-600 dark:text-rose-400'
                                                }`}
                                        >
                                            {externalVerifyResult.verificationSummary}
                                        </div>
                                        <div className="font-mono text-[11px] text-slate-500 break-all">
                                            Signer: {externalVerifyResult.signerName} • SHA-256: {externalVerifyResult.computedByteRangeSha256Hex}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-slate-500">
                                        Upload any previously sealed PDF to independently verify its ISO 32000-1 /Type /Sig dictionary and /ByteRange SHA-256 digest without uploading to any server.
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
                                disabled={!isLoaded}
                                className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 text-left hover:border-indigo-500 disabled:opacity-40 transition cursor-pointer space-y-1"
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
                                disabled={!isLoaded}
                                className="rounded-xl border border-purple-200 dark:border-purple-900 bg-purple-50/70 dark:bg-purple-950/40 p-4 text-left hover:border-purple-500 disabled:opacity-40 transition cursor-pointer space-y-1"
                            >
                                <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-200">
                                    <Archive className="w-4 h-4 text-purple-600 shrink-0" />
                                    <span>Download Batch .ZIP</span>
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    All stamped PDFs + CSV Bates index + JSON cryptographic certificate.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={handleDownloadXlsx}
                                disabled={!isLoaded}
                                className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 text-left hover:border-emerald-500 disabled:opacity-40 transition cursor-pointer space-y-1"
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
                                onClick={handleDownloadCsv}
                                disabled={!isLoaded}
                                className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/40 p-4 text-left hover:border-sky-500 disabled:opacity-40 transition cursor-pointer space-y-1"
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
                                onClick={handleDownloadConcordanceDat}
                                disabled={!isLoaded}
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
                                disabled={!isLoaded || isExporting}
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

            {/* ============================================================================
          SECTION 6: TECHNICAL SPECIFICATION & ZERO-UPLOAD PRIVACY DISCLOSURE
          ============================================================================ */}
            <details className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-600 dark:text-slate-400">
                <summary className="font-bold text-slate-800 dark:text-slate-200 cursor-pointer flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                        <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>
                            ISO 32000-1 /ByteRange Digital Sealing, Shrink-to-Fit Bates MarginBox &amp; Zero-Upload Privacy Disclosure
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
                        <strong>Cryptographic Sealing &amp; eDiscovery Scope:</strong> The engine embeds an ISO 32000-1{' '}
                        <code>/Type /Sig</code> dictionary with <code>/SubFilter /adbe.pkcs7.detached</code>,{' '}
                        <code>/ByteRange</code> coverage, and SHA-256 document digests for tamper-evidence. For regulated statutory
                        notarization requiring a hardware USB token or cloud HSM (Qualified Trust Service Provider), verify your
                        jurisdiction&apos;s certificate authority rules.
                    </p>
                </div>
            </details>
        </div>
    );
}
