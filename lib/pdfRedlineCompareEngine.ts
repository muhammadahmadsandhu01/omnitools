/**
 * @file lib/pdfRedlineCompareEngine.ts
 * @description v2.1.0 Pure client-side PDF Redline Compare & Visual Diff Engine.
 * Supports true PDF.js (pdfjs-dist) ToUnicode CMap / CIDFont text extraction + real pixel rasterization
 * with automatic zero-dependency ISO 32000-1 PDF 1.7 stream fallback.
 * Includes Myers word/sentence diff, moved-clause detection, Needleman-Wunsch smart page alignment,
 * legal/financial high-risk delta classifier, Red/Cyan AEC visual overlay + heatmap + bounding-box clustering,
 * and 4 enterprise exporters (Printable HTML/PDF, CWE-1236 CSV, native PKZIP XLSX, SHA-256 JSON Audit Cert).
 * Zero React dependencies. 100% browser-local execution (zero server uploads).
 */

export const PDF_COMPARE_ENGINE_VERSION = '2.1.0';
export const MAX_PDF_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB safety cap
export const MAX_PDF_PAGES = 500;
const MAX_LINE_DIFF_CELLS = 250_000;
const MAX_CUSTOM_REGEX_LENGTH = 200;

export type DiffSeverity = 'CRITICAL' | 'MODERATE' | 'MINOR';

export type RiskTag =
    | 'CURRENCY_AMOUNT'
    | 'PERCENTAGE_RATE'
    | 'DATE_DEADLINE'
    | 'LEGAL_OBLIGATION'
    | 'NEGATION_FLIP'
    | 'CLAUSE_MOVED';

export type DiffOpType = 'equal' | 'insert' | 'delete' | 'replace' | 'moved';

export type PdfParserMode = 'pdfjs' | 'native-fallback';

export interface CompareIgnoreRules {
    ignoreCase: boolean;
    ignoreWhitespace: boolean;
    ignorePunctuation: boolean;
    ignorePageNumbers: boolean;
    ignoreHeadersFooters: boolean;
    customIgnoreRegex: string;
}

export const DEFAULT_IGNORE_RULES: CompareIgnoreRules = {
    ignoreCase: false,
    ignoreWhitespace: true,
    ignorePunctuation: false,
    ignorePageNumbers: true,
    ignoreHeadersFooters: false,
    customIgnoreRegex: '',
};

export interface PdfMetadataSummary {
    fileName: string;
    fileSizeBytes: number;
    sha256: string;
    pdfVersion: string;
    pageCount: number;
    eofCount: number;
    title: string;
    author: string;
    creator: string;
    producer: string;
    creationDate: string;
    modDate: string;
    hasTextLayer: boolean;
    isEncrypted: boolean;
    parserMode: PdfParserMode;
}

export interface ParsedPdfPage {
    pageNumber: number;
    lines: string[];
    rawText: string;
    wordCount: number;
    widthPt: number;
    heightPt: number;
}

export interface ParsedPdfDocument {
    metadata: PdfMetadataSummary;
    pages: ParsedPdfPage[];
    warnings: string[];
    /** Retained locally in browser RAM for true PDF.js canvas rasterization */
    rawBytes?: Uint8Array;
}

export interface WordDiffToken {
    type: 'equal' | 'insert' | 'delete';
    text: string;
}

export interface DiffChangeItem {
    id: string;
    index: number;
    type: Exclude<DiffOpType, 'equal'>;
    severity: DiffSeverity;
    riskTags: RiskTag[];
    originalPage: number | null;
    revisedPage: number | null;
    originalText: string;
    revisedText: string;
    inlineTokens: WordDiffToken[];
    similarityScore: number;
    movedPairId?: string;
}

export interface AlignedPagePair {
    pairIndex: number;
    originalPage: ParsedPdfPage | null;
    revisedPage: ParsedPdfPage | null;
    alignmentStatus: 'matched' | 'inserted_page' | 'deleted_page';
    pageSimilarity: number;
    changeCount: number;
    criticalCount: number;
    changes: DiffChangeItem[];
}

export interface SplitViewRow {
    rowKey: string;
    op: DiffOpType;
    origLineNum: number | null;
    revLineNum: number | null;
    origText: string;
    revText: string;
    inlineTokens: WordDiffToken[];
    changeId: string | null;
    severity: DiffSeverity | null;
}

export interface MetadataDiffRow {
    field: string;
    originalValue: string;
    revisedValue: string;
    changed: boolean;
}

export interface ComparisonTelemetry {
    overallSimilarityPercent: number;
    totalChanges: number;
    additionsCount: number;
    deletionsCount: number;
    replacementsCount: number;
    movedClausesCount: number;
    criticalRiskCount: number;
    moderateRiskCount: number;
    minorRiskCount: number;
    originalPages: number;
    revisedPages: number;
    alignedPagePairs: number;
    processingTimeMs: number;
}

export interface PdfComparisonResult {
    engineVersion: string;
    timestampIso: string;
    original: PdfMetadataSummary;
    revised: PdfMetadataSummary;
    ignoreRules: CompareIgnoreRules;
    telemetry: ComparisonTelemetry;
    metadataDiff: MetadataDiffRow[];
    alignedPages: AlignedPagePair[];
    allChanges: DiffChangeItem[];
    warnings: string[];
}

export interface PixelDiffBoundingBox {
    x: number;
    y: number;
    width: number;
    height: number;
    changedPixels: number;
}

export interface VisualPixelDiffResult {
    width: number;
    height: number;
    totalPixels: number;
    changedPixels: number;
    diffPercent: number;
    overlayRgba: Uint8ClampedArray;
    heatmapRgba: Uint8ClampedArray;
    regions: PixelDiffBoundingBox[];
}

export type SamplePresetId = 'saas-msa' | 'financial-statement' | 'commercial-lease';

export interface SamplePresetDefinition {
    id: SamplePresetId;
    label: string;
    subtitle: string;
    originalFileName: string;
    revisedFileName: string;
    originalPages: string[][];
    revisedPages: string[][];
    originalMeta: { title: string; author: string; creator: string };
    revisedMeta: { title: string; author: string; creator: string };
}

/** Minimal structural type for pdfjs-dist to keep engine 100% decoupled and Node-safe */
export interface PdfJsTextItem {
    str?: string;
    transform?: number[];
    hasEOL?: boolean;
}

export interface PdfJsPageProxy {
    getViewport: (params: { scale: number }) => { width: number; height: number };
    getTextContent: () => Promise<{ items: PdfJsTextItem[] }>;
}

export interface PdfJsDocumentProxy {
    numPages: number;
    getPage: (pageNum: number) => Promise<PdfJsPageProxy>;
    getMetadata: () => Promise<{ info?: Record<string, unknown> }>;
    destroy?: () => Promise<void>;
}

export interface PdfJsModuleLike {
    getDocument: (src: { data: Uint8Array; useSystemFonts?: boolean; isEvalSupported?: boolean }) => {
        promise: Promise<PdfJsDocumentProxy>;
    };
}

/* =========================================================================
   1. PURE SYNCHRONOUS ZERO-COPY SHA-256 (RFC 6234) — ZERO EXTERNAL DEPENDENCIES
   ========================================================================= */

const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(data: Uint8Array): string {
    const len = data.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);

    const compressBlock = (view: DataView, offset: number) => {
        for (let i = 0; i < 16; i++) {
            w[i] = view.getUint32(offset + i * 4, false);
        }
        for (let i = 16; i < 64; i++) {
            const s0 =
                ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
                ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
                (w[i - 15] >>> 3);
            const s1 =
                ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
                ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
                (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;

        for (let i = 0; i < 64; i++) {
            const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
            const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    };

    // Process full 64-byte blocks directly from the source buffer without cloning
    const fullBlocksEnd = len - (len % 64);
    if (fullBlocksEnd > 0) {
        const dataView = new DataView(data.buffer, data.byteOffset, fullBlocksEnd);
        for (let offset = 0; offset < fullBlocksEnd; offset += 64) {
            compressBlock(dataView, offset);
        }
    }

    // Pad only the final remainder (<= 63 bytes) into a tiny 64- or 128-byte tail buffer
    const remLen = len - fullBlocksEnd;
    const tailBlockLen = remLen + 9 <= 64 ? 64 : 128;
    const tail = new Uint8Array(tailBlockLen);
    if (remLen > 0) {
        tail.set(data.subarray(fullBlocksEnd), 0);
    }
    tail[remLen] = 0x80;
    const tailView = new DataView(tail.buffer);
    tailView.setUint32(tailBlockLen - 8, bitLenHi, false);
    tailView.setUint32(tailBlockLen - 4, bitLenLo, false);

    for (let offset = 0; offset < tailBlockLen; offset += 64) {
        compressBlock(tailView, offset);
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
        .map((n) => n.toString(16).padStart(8, '0'))
        .join('');
}

/* =========================================================================
   2. PDF.JS (ToUnicode CMap) PARSER + NATIVE PDF 1.7 FALLBACK PARSER
   ========================================================================= */

function bytesToLatin1(bytes: Uint8Array): string {
    const chunkSize = 0x8000;
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
        parts.push(String.fromCharCode(...slice));
    }
    return parts.join('');
}

/**
 * Counts occurrences of an ASCII marker (e.g., "%%EOF") directly on raw bytes without
 * allocating a full-file JS string.
 */
function countAsciiOccurrences(bytes: Uint8Array, marker: string): number {
    const mLen = marker.length;
    if (mLen === 0 || bytes.length < mLen) return 0;
    const codes = new Uint8Array(mLen);
    for (let i = 0; i < mLen; i++) codes[i] = marker.charCodeAt(i);

    let count = 0;
    const limit = bytes.length - mLen;
    for (let i = 0; i <= limit; i++) {
        if (bytes[i] !== codes[0]) continue;
        let matched = true;
        for (let j = 1; j < mLen; j++) {
            if (bytes[i + j] !== codes[j]) {
                matched = false;
                break;
            }
        }
        if (matched) {
            count++;
            i += mLen - 1;
        }
    }
    return count;
}

/**
 * Inspects bounded structural regions (first 64 KB + last 128 KB) for a real PDF /Encrypt
 * trailer or cross-reference stream dictionary entry, avoiding 250 MB string allocations
 * and false positives from body text containing the literal characters "/Encrypt".
 */
function extractStructuralWindowsLatin1(bytes: Uint8Array): string {
    const headBytes = Math.min(bytes.length, 65_536);
    const tailStart = Math.max(headBytes, bytes.length - 131_072);
    const head = bytesToLatin1(bytes.subarray(0, headBytes));
    if (tailStart >= bytes.length) return head;
    const tail = bytesToLatin1(bytes.subarray(tailStart));
    return `${head}\n${tail}`;
}

function hasPdfEncryptDictionary(bytes: Uint8Array): boolean {
    const structuralText = extractStructuralWindowsLatin1(bytes);
    return /\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(structuralText);
}

function unescapePdfLiteral(raw: string): string {
    let out = '';
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (ch === '\\' && i + 1 < raw.length) {
            const next = raw[i + 1];
            if (next === 'n') {
                out += '\n';
                i++;
            } else if (next === 'r') {
                out += '\r';
                i++;
            } else if (next === 't') {
                out += '\t';
                i++;
            } else if (next === '(' || next === ')' || next === '\\') {
                out += next;
                i++;
            } else if (/[0-7]/.test(next)) {
                const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] ?? '';
                if (oct) {
                    out += String.fromCharCode(parseInt(oct, 8));
                    i += oct.length;
                }
            } else {
                out += next;
                i++;
            }
        } else {
            out += ch;
        }
    }
    return out;
}

function decodePdfHexString(hexRaw: string): string {
    const clean = hexRaw.replace(/\s+/g, '');
    const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
    const bytes = new Uint8Array(padded.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        let text = '';
        for (let i = 2; i + 1 < bytes.length; i += 2) {
            text += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
        }
        return text;
    }
    return bytesToLatin1(bytes);
}

function extractPdfInfoField(rawLatin1: string, key: string): string {
    const litMatch = rawLatin1.match(new RegExp(`/${key}\\s*\\(((?:\\\\.|[^\\\\)])*)\\)`));
    if (litMatch) return unescapePdfLiteral(litMatch[1]).trim();
    const hexMatch = rawLatin1.match(new RegExp(`/${key}\\s*<([0-9A-Fa-f\\s]+)>`));
    if (hexMatch) return decodePdfHexString(hexMatch[1]).trim();
    return '—';
}

/**
 * Reconstructs clean reading-order lines from PDF.js text items by grouping Y-coordinates.
 */
export function groupPdfJsTextItemsIntoLines(items: PdfJsTextItem[]): string[] {
    interface PositionedRun {
        text: string;
        x: number;
        y: number;
    }
    const runs: PositionedRun[] = [];
    for (const item of items) {
        const str = item.str ?? '';
        if (!str.trim()) continue;
        const x = item.transform?.[4] ?? 0;
        const y = item.transform?.[5] ?? 0;
        runs.push({ text: str, x, y });
    }
    if (runs.length === 0) return [];

    // Sort top-to-bottom (descending Y), then left-to-right (ascending X)
    runs.sort((a, b) => {
        if (Math.abs(a.y - b.y) > 3.5) return b.y - a.y;
        return a.x - b.x;
    });

    const lines: string[] = [];
    let currentY = runs[0].y;
    let currentParts: string[] = [];

    for (const run of runs) {
        if (Math.abs(run.y - currentY) > 3.5) {
            const joined = currentParts.join(' ').replace(/\s+/g, ' ').trim();
            if (joined) lines.push(joined);
            currentParts = [run.text];
            currentY = run.y;
        } else {
            currentParts.push(run.text);
        }
    }
    const last = currentParts.join(' ').replace(/\s+/g, ' ').trim();
    if (last) lines.push(last);

    return lines;
}

/**
 * v2 Primary Browser Parser using pdfjs-dist (handles CIDFont, ToUnicode CMap, Word, Adobe & LaTeX PDFs).
 */
export async function parsePdfWithPdfJs(
    bytes: Uint8Array,
    fileName: string,
    pdfjsLib: PdfJsModuleLike
): Promise<ParsedPdfDocument> {
    if (!bytes || bytes.length < 8) {
        throw new Error(`"${fileName}" is empty or not a valid PDF file.`);
    }
    if (bytes.length > MAX_PDF_FILE_SIZE_BYTES) {
        throw new Error(`"${fileName}" exceeds the 250 MB local browser safety cap.`);
    }

    const headerSlice = bytesToLatin1(bytes.subarray(0, Math.min(32, bytes.length)));
    const versionMatch = headerSlice.match(/%PDF-(\d+\.\d+)/);
    if (!versionMatch) {
        throw new Error(`"${fileName}" does not begin with a valid %PDF-1.x header.`);
    }

    const sha256 = sha256Hex(bytes);
    const eofCount = countAsciiOccurrences(bytes, '%%EOF');

    if (hasPdfEncryptDictionary(bytes)) {
        throw new Error(
            `"${fileName}" is password-encrypted (/Encrypt dictionary detected). Unlock the PDF before comparing so all pages and text streams can be inspected deterministically.`
        );
    }

    // Pass an isolated copy because pdf.js transfers the ArrayBuffer to its worker
    const pdfCopy = new Uint8Array(bytes.byteLength);
    pdfCopy.set(bytes);

    const doc = await pdfjsLib.getDocument({ data: pdfCopy, useSystemFonts: true, isEvalSupported: false }).promise;
    const warnings: string[] = [];
    const totalPages = Math.min(doc.numPages, MAX_PDF_PAGES);
    if (doc.numPages > MAX_PDF_PAGES) {
        warnings.push(
            `"${fileName}" has ${doc.numPages} pages; capped at ${MAX_PDF_PAGES} pages for smooth browser performance.`
        );
    }

    const pages: ParsedPdfPage[] = [];
    for (let p = 1; p <= totalPages; p++) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        const lines = groupPdfJsTextItemsIntoLines(textContent.items);
        const rawText = lines.join('\n');
        const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
        pages.push({
            pageNumber: p,
            lines,
            rawText,
            wordCount,
            widthPt: Math.round(viewport.width),
            heightPt: Math.round(viewport.height),
        });
    }

    let info: Record<string, unknown> = {};
    try {
        const meta = await doc.getMetadata();
        info = (meta?.info ?? {}) as Record<string, unknown>;
    } catch {
        // Fallback to bounded structural window info fields
    }

    if (doc.destroy) {
        await doc.destroy().catch(() => undefined);
    }

    const hasTextLayer = pages.some((p) => p.wordCount > 0);
    if (!hasTextLayer) {
        warnings.push(
            `"${fileName}" appears to be an image-only scan with no selectable text layer. Text redline requires OCR, but Visual Pixel Overlay & Curtain Slider still compare real rendered pages pixel-for-pixel.`
        );
    }

    const structuralWindow = extractStructuralWindowsLatin1(bytes);
    const pickMeta = (key: string): string => {
        const v = info[key];
        if (typeof v === 'string' && v.trim()) return v.trim();
        return extractPdfInfoField(structuralWindow, key);
    };

    return {
        metadata: {
            fileName,
            fileSizeBytes: bytes.length,
            sha256,
            pdfVersion: versionMatch[1],
            pageCount: pages.length,
            eofCount,
            title: pickMeta('Title'),
            author: pickMeta('Author'),
            creator: pickMeta('Creator'),
            producer: pickMeta('Producer'),
            creationDate: pickMeta('CreationDate'),
            modDate: pickMeta('ModDate'),
            hasTextLayer,
            isEncrypted: false,
            parserMode: 'pdfjs',
        },
        pages,
        warnings,
        rawBytes: bytes,
    };
}

async function inflateDeflateBytes(compressed: Uint8Array): Promise<Uint8Array | null> {
    let end = compressed.length;
    while (end > 0 && (compressed[end - 1] === 0x0a || compressed[end - 1] === 0x0d)) {
        end--;
    }
    const slice = compressed.subarray(0, end);

    if (typeof DecompressionStream !== 'undefined') {
        for (const format of ['deflate', 'deflate-raw'] as const) {
            try {
                const ds = new DecompressionStream(format);
                const writer = ds.writable.getWriter();
                const copy = new Uint8Array(slice.byteLength);
                copy.set(slice);
                writer.write(copy);
                writer.close();
                const reader = ds.readable.getReader();
                const chunks: Uint8Array[] = [];
                let total = 0;
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (value) {
                        total += value.byteLength;
                        if (total > MAX_PDF_FILE_SIZE_BYTES) {
                            throw new Error('Decompressed stream exceeded 250 MB safety limit.');
                        }
                        chunks.push(value);
                    }
                }
                const merged = new Uint8Array(total);
                let offset = 0;
                for (const c of chunks) {
                    merged.set(c, offset);
                    offset += c.byteLength;
                }
                return merged;
            } catch {
                // Try next format
            }
        }
    }
    return null;
}

function extractTextLinesFromContentStream(streamText: string): string[] {
    const lines: string[] = [];
    let currentLine = '';

    const flushLine = () => {
        const cleaned = currentLine.replace(/\s+/g, ' ').trim();
        if (cleaned.length > 0) {
            lines.push(cleaned);
        }
        currentLine = '';
    };

    const btBlocks = streamText.match(/BT[\s\S]*?ET/g) ?? [streamText];

    for (const block of btBlocks) {
        const tokenRegex =
            /\[([\s\S]*?)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|")|<([0-9A-Fa-f\s]+)>\s*(?:Tj|'|")|\b(T\*|Td|TD|Tm)\b/g;
        let match: RegExpExecArray | null;
        while ((match = tokenRegex.exec(block)) !== null) {
            if (match[1] !== undefined) {
                const inner = match[1];
                const partRegex = /\(((?:\\.|[^\\)])*)\)|<([0-9A-Fa-f\s]+)>|(-?\d+(?:\.\d+)?)/g;
                let pMatch: RegExpExecArray | null;
                while ((pMatch = partRegex.exec(inner)) !== null) {
                    if (pMatch[1] !== undefined) {
                        currentLine += unescapePdfLiteral(pMatch[1]);
                    } else if (pMatch[2] !== undefined) {
                        currentLine += decodePdfHexString(pMatch[2]);
                    } else if (pMatch[3] !== undefined) {
                        const kern = parseFloat(pMatch[3]);
                        if (kern < -180 && !currentLine.endsWith(' ')) {
                            currentLine += ' ';
                        }
                    }
                }
            } else if (match[2] !== undefined) {
                currentLine += unescapePdfLiteral(match[2]);
            } else if (match[3] !== undefined) {
                currentLine += decodePdfHexString(match[3]);
            } else if (match[4] !== undefined) {
                flushLine();
            }
        }
        flushLine();
    }

    return lines;
}

/**
 * Zero-dependency ISO 32000-1 PDF 1.7 fallback parser (runs identically in Node.js QA & browsers).
 */
export async function parsePdfForCompare(
    bytes: Uint8Array,
    fileName: string
): Promise<ParsedPdfDocument> {
    if (!bytes || bytes.length < 8) {
        throw new Error(`"${fileName}" is empty or not a valid PDF file.`);
    }
    if (bytes.length > MAX_PDF_FILE_SIZE_BYTES) {
        throw new Error(`"${fileName}" exceeds the 250 MB local browser safety cap.`);
    }

    const headerSlice = bytesToLatin1(bytes.subarray(0, Math.min(32, bytes.length)));
    const versionMatch = headerSlice.match(/%PDF-(\d+\.\d+)/);
    if (!versionMatch) {
        throw new Error(`"${fileName}" does not begin with a valid %PDF-1.x header.`);
    }

    const sha256 = sha256Hex(bytes);
    const eofCount = countAsciiOccurrences(bytes, '%%EOF');

    if (hasPdfEncryptDictionary(bytes)) {
        throw new Error(
            `"${fileName}" is password-encrypted (/Encrypt dictionary detected). Unlock the PDF before comparing so all text streams can be inspected deterministically.`
        );
    }

    const rawLatin1 = bytesToLatin1(bytes);
    const warnings: string[] = [];
    const mediaBoxMatch = rawLatin1.match(
        /\/MediaBox\s*\[\s*([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*\]/
    );
    const widthPt = mediaBoxMatch ? Math.abs(parseFloat(mediaBoxMatch[3]) - parseFloat(mediaBoxMatch[1])) : 612;
    const heightPt = mediaBoxMatch ? Math.abs(parseFloat(mediaBoxMatch[4]) - parseFloat(mediaBoxMatch[2])) : 792;

    const objectMap = new Map<number, { dict: string; streamStart: number; streamEnd: number }>();
    const objRegex = /(\d+)\s+\d+\s+obj\b/g;
    let objMatch: RegExpExecArray | null;
    while ((objMatch = objRegex.exec(rawLatin1)) !== null) {
        const objNum = parseInt(objMatch[1], 10);
        const bodyStart = objMatch.index + objMatch[0].length;
        const endObjIdx = rawLatin1.indexOf('endobj', bodyStart);
        if (endObjIdx === -1) continue;

        const streamKeywordIdx = rawLatin1.indexOf('stream', bodyStart);
        if (streamKeywordIdx !== -1 && streamKeywordIdx < endObjIdx) {
            const dict = rawLatin1.slice(bodyStart, streamKeywordIdx);
            let sStart = streamKeywordIdx + 6;
            if (rawLatin1[sStart] === '\r' && rawLatin1[sStart + 1] === '\n') sStart += 2;
            else if (rawLatin1[sStart] === '\n' || rawLatin1[sStart] === '\r') sStart += 1;
            const endStreamIdx = rawLatin1.indexOf('endstream', sStart);
            if (endStreamIdx !== -1 && endStreamIdx <= endObjIdx) {
                objectMap.set(objNum, { dict, streamStart: sStart, streamEnd: endStreamIdx });
            }
        } else {
            const dict = rawLatin1.slice(bodyStart, endObjIdx);
            objectMap.set(objNum, { dict, streamStart: -1, streamEnd: -1 });
        }
    }

    const pageContentRefs: number[][] = [];
    for (const [, obj] of objectMap.entries()) {
        if (/\/Type\s*\/Page\b/.test(obj.dict) && !/\/Type\s*\/Pages\b/.test(obj.dict)) {
            const refs: number[] = [];
            const arrMatch = obj.dict.match(/\/Contents\s*\[([\s\S]*?)\]/);
            if (arrMatch) {
                const refMatches = arrMatch[1].matchAll(/(\d+)\s+\d+\s+R/g);
                for (const r of refMatches) refs.push(parseInt(r[1], 10));
            } else {
                const singleMatch = obj.dict.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
                if (singleMatch) refs.push(parseInt(singleMatch[1], 10));
            }
            pageContentRefs.push(refs);
        }
    }

    const pages: ParsedPdfPage[] = [];

    const extractStreamText = async (objNum: number): Promise<string> => {
        const obj = objectMap.get(objNum);
        if (!obj || obj.streamStart < 0 || obj.streamEnd <= obj.streamStart) return '';
        const slice = bytes.subarray(obj.streamStart, obj.streamEnd);
        if (/\/FlateDecode\b/.test(obj.dict)) {
            const inflated = await inflateDeflateBytes(slice);
            if (inflated) return bytesToLatin1(inflated);
            warnings.push(
                `Could not decompress a /FlateDecode stream in "${fileName}" (obj ${objNum}); install pdfjs-dist for full CMap & stream support.`
            );
            return '';
        }
        return bytesToLatin1(slice);
    };

    if (pageContentRefs.length > 0) {
        const limitedRefs = pageContentRefs.slice(0, MAX_PDF_PAGES);
        for (let pIdx = 0; pIdx < limitedRefs.length; pIdx++) {
            const streams: string[] = [];
            for (const ref of limitedRefs[pIdx]) {
                const txt = await extractStreamText(ref);
                if (txt) streams.push(txt);
            }
            const lines = streams.flatMap((s) => extractTextLinesFromContentStream(s));
            const rawText = lines.join('\n');
            const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
            pages.push({ pageNumber: pIdx + 1, lines, rawText, wordCount, widthPt, heightPt });
        }
    } else {
        const allLines: string[] = [];
        for (const [objNum, obj] of objectMap.entries()) {
            if (obj.streamStart >= 0 && !/\/Subtype\s*\/Image\b/.test(obj.dict)) {
                const txt = await extractStreamText(objNum);
                if (txt.includes('BT') || txt.includes('Tj') || txt.includes('TJ')) {
                    allLines.push(...extractTextLinesFromContentStream(txt));
                }
            }
        }
        const rawText = allLines.join('\n');
        pages.push({
            pageNumber: 1,
            lines: allLines,
            rawText,
            wordCount: rawText.trim() ? rawText.trim().split(/\s+/).length : 0,
            widthPt,
            heightPt,
        });
    }

    const hasTextLayer = pages.some((p) => p.wordCount > 0);
    if (!hasTextLayer) {
        warnings.push(
            `"${fileName}" appears to be an image-only scan with no selectable text layer. Text redline requires OCR; Visual Overlay mode compares rendered pages.`
        );
    }

    return {
        metadata: {
            fileName,
            fileSizeBytes: bytes.length,
            sha256,
            pdfVersion: versionMatch[1],
            pageCount: pages.length,
            eofCount,
            title: extractPdfInfoField(rawLatin1, 'Title'),
            author: extractPdfInfoField(rawLatin1, 'Author'),
            creator: extractPdfInfoField(rawLatin1, 'Creator'),
            producer: extractPdfInfoField(rawLatin1, 'Producer'),
            creationDate: extractPdfInfoField(rawLatin1, 'CreationDate'),
            modDate: extractPdfInfoField(rawLatin1, 'ModDate'),
            hasTextLayer,
            isEncrypted: false,
            parserMode: 'native-fallback',
        },
        pages,
        warnings,
        rawBytes: bytes,
    };
}

/* =========================================================================
   3. NOISE NORMALIZATION, RISK CLASSIFICATION & MYERS WORD/LINE DIFF
   ========================================================================= */

const PAGE_NUMBER_LINE_REGEX =
    /^(?:page\s+\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+|-\s*\d+\s*-|\d{1,4})$/i;

/**
 * Static ReDoS guard rejecting overly long patterns and nested quantifiers
 * (such as `(a+)+`, `(a|aa)+`, `([a-z]+)*`) before compiling user-entered regexes.
 */
function validateSafeRegexPattern(pattern: string): string | null {
    if (pattern.length > MAX_CUSTOM_REGEX_LENGTH) {
        return `Custom ignore regex exceeds ${MAX_CUSTOM_REGEX_LENGTH} characters — ignored safely.`;
    }
    // Detect quantified groups that themselves contain quantifiers or alternations
    const nestedQuantifier = /\((?:[^()\\]|\\.)*(?:[+*]|\{\d+,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[+*?]|\{\d+,?\d*\})/;
    const backreferenceQuantifier = /\\[1-9]\s*(?:[+*]|\{\d+,?\d*\})/;
    if (nestedQuantifier.test(pattern) || backreferenceQuantifier.test(pattern)) {
        return `Custom ignore regex "${pattern}" contains nested quantifiers (ReDoS risk) — ignored safely.`;
    }
    return null;
}

export function filterAndNormalizeLines(
    lines: string[],
    rules: CompareIgnoreRules
): { displayLines: string[]; normalizedLines: string[]; regexWarning: string | null } {
    let working = [...lines];
    let regexWarning: string | null = null;

    if (rules.ignoreHeadersFooters && working.length > 3) {
        working = working.slice(1, working.length - 1);
    }

    if (rules.ignorePageNumbers) {
        working = working.filter((line) => !PAGE_NUMBER_LINE_REGEX.test(line.trim()));
    }

    let customRegex: RegExp | null = null;
    const trimmedPattern = rules.customIgnoreRegex.trim();
    if (trimmedPattern) {
        const safetyWarning = validateSafeRegexPattern(trimmedPattern);
        if (safetyWarning) {
            regexWarning = safetyWarning;
        } else {
            try {
                customRegex = new RegExp(trimmedPattern, 'gi');
            } catch {
                regexWarning = `Invalid custom ignore regex "${rules.customIgnoreRegex}" — ignored safely.`;
            }
        }
    }

    const displayLines: string[] = [];
    const normalizedLines: string[] = [];

    for (const line of working) {
        let norm = line;
        if (customRegex) {
            norm = norm.replace(customRegex, '');
        }
        if (rules.ignorePunctuation) {
            norm = norm.replace(/[.,;:!?'"()[\]{}\-–—]/g, '');
        }
        if (rules.ignoreWhitespace) {
            norm = norm.replace(/\s+/g, ' ').trim();
        }
        if (rules.ignoreCase) {
            norm = norm.toLowerCase();
        }
        if (norm.length === 0 && rules.ignoreWhitespace) continue;
        displayLines.push(line);
        normalizedLines.push(norm);
    }

    return { displayLines, normalizedLines, regexWarning };
}

function tokenizeWords(text: string): string[] {
    return text.match(/\S+|\s+/g) ?? [];
}

export function diffWordsMyers(original: string, revised: string): WordDiffToken[] {
    const a = tokenizeWords(original);
    const b = tokenizeWords(revised);

    if (a.length * b.length > 160000) {
        const out: WordDiffToken[] = [];
        if (original) out.push({ type: 'delete', text: original });
        if (revised) out.push({ type: 'insert', text: revised });
        return out;
    }

    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            if (a[i] === b[j]) {
                dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
                dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
            }
        }
    }

    const rawTokens: WordDiffToken[] = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (a[i] === b[j]) {
            rawTokens.push({ type: 'equal', text: a[i] });
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            rawTokens.push({ type: 'delete', text: a[i] });
            i++;
        } else {
            rawTokens.push({ type: 'insert', text: b[j] });
            j++;
        }
    }
    while (i < m) rawTokens.push({ type: 'delete', text: a[i++] });
    while (j < n) rawTokens.push({ type: 'insert', text: b[j++] });

    const merged: WordDiffToken[] = [];
    for (const tok of rawTokens) {
        const prev = merged[merged.length - 1];
        if (prev && prev.type === tok.type) {
            prev.text += tok.text;
        } else {
            merged.push({ ...tok });
        }
    }
    return merged;
}

/**
 * Unicode-aware Jaccard word similarity (supports Latin, Arabic, Urdu, CJK, Cyrillic, Greek, etc.).
 */
const CJK_SCRIPT_REGEX = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export function jaccardWordSimilarity(a: string, b: string): number {
    const tokenizeUnicode = (str: string): Set<string> => {
        const tokens = new Set<string>();
        const words = str
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s]/gu, ' ')
            .split(/\s+/)
            .filter(Boolean);
        for (const word of words) {
            if (CJK_SCRIPT_REGEX.test(word) && word.length > 1) {
                const chars = Array.from(word);
                for (let i = 0; i < chars.length - 1; i++) {
                    tokens.add(chars[i] + chars[i + 1]);
                }
            } else {
                tokens.add(word);
            }
        }
        return tokens;
    };

    const setA = tokenizeUnicode(a);
    const setB = tokenizeUnicode(b);
    if (setA.size === 0 && setB.size === 0) return 1;
    if (setA.size === 0 || setB.size === 0) return 0;
    let intersection = 0;
    for (const w of setA) {
        if (setB.has(w)) intersection++;
    }
    return intersection / (setA.size + setB.size - intersection);
}

const CURRENCY_REGEX = /(?:[$€£¥₹]|USD|EUR|GBP|CAD|AUD|ZAR|PKR)\s?\d[\d,]*(?:\.\d+)?/gi;
const PERCENT_REGEX = /\b\d+(?:\.\d+)?\s?%/g;
const DATE_REGEX =
    /\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi;
const OBLIGATION_TEST_REGEX =
    /\b(?:shall|must|warrants?|indemnif(?:y|ies|ication)|liab(?:le|ility)|terminat(?:e|ion)|confidential|non-compete|arbitration|governing law|exclusiv(?:e|ity))\b/i;
const NEGATION_REGEX = /\b(?:not|never|no|without|except|unless|excluded|waived)\b/gi;
const NEGATION_TEST_REGEX = /\b(?:not|never|no|without|except|unless|excluded|waived)\b/i;

export function classifyChangeRisk(
    type: Exclude<DiffOpType, 'equal'>,
    originalText: string,
    revisedText: string
): { severity: DiffSeverity; riskTags: RiskTag[] } {
    const riskTags: RiskTag[] = [];
    const combined = `${originalText} ${revisedText}`;

    if (type === 'moved') {
        riskTags.push('CLAUSE_MOVED');
    }

    const origCurrency = (originalText.match(CURRENCY_REGEX) ?? []).join('|');
    const revCurrency = (revisedText.match(CURRENCY_REGEX) ?? []).join('|');
    if (origCurrency !== revCurrency && (origCurrency || revCurrency)) {
        riskTags.push('CURRENCY_AMOUNT');
    }

    const origPct = (originalText.match(PERCENT_REGEX) ?? []).join('|');
    const revPct = (revisedText.match(PERCENT_REGEX) ?? []).join('|');
    if (origPct !== revPct && (origPct || revPct)) {
        riskTags.push('PERCENTAGE_RATE');
    }

    const origDates = (originalText.match(DATE_REGEX) ?? []).join('|');
    const revDates = (revisedText.match(DATE_REGEX) ?? []).join('|');
    if (origDates !== revDates && (origDates || revDates)) {
        riskTags.push('DATE_DEADLINE');
    }

    const origNegMatches = (originalText.match(NEGATION_REGEX) ?? []).map((m) => m.toLowerCase());
    const revNegMatches = (revisedText.match(NEGATION_REGEX) ?? []).map((m) => m.toLowerCase());
    let negationFlipped = origNegMatches.join('|') !== revNegMatches.join('|');
    if (!negationFlipped && origNegMatches.length > 0 && originalText !== revisedText) {
        // Detect equal-count repositioned negations (e.g., "not A, B" -> "A, not B")
        const tokens = diffWordsMyers(originalText, revisedText);
        negationFlipped = tokens.some((tok) => tok.type !== 'equal' && NEGATION_TEST_REGEX.test(tok.text));
    }
    if (negationFlipped) {
        riskTags.push('NEGATION_FLIP');
    }

    if (OBLIGATION_TEST_REGEX.test(combined)) {
        riskTags.push('LEGAL_OBLIGATION');
    }

    let severity: DiffSeverity = 'MINOR';
    if (
        riskTags.includes('CURRENCY_AMOUNT') ||
        riskTags.includes('NEGATION_FLIP') ||
        (riskTags.includes('LEGAL_OBLIGATION') && type !== 'moved')
    ) {
        severity = 'CRITICAL';
    } else if (
        riskTags.includes('PERCENTAGE_RATE') ||
        riskTags.includes('DATE_DEADLINE') ||
        riskTags.includes('CLAUSE_MOVED')
    ) {
        severity = 'MODERATE';
    }

    return { severity, riskTags };
}

/* =========================================================================
   4. SMART PAGE ALIGNMENT & FULL DOCUMENT COMPARISON ENGINE
   ========================================================================= */

export function alignPdfPages(
    origPages: ParsedPdfPage[],
    revPages: ParsedPdfPage[]
): Array<{ original: ParsedPdfPage | null; revised: ParsedPdfPage | null; similarity: number }> {
    const m = origPages.length;
    const n = revPages.length;

    if (m === 1 && n === 1) {
        return [
            {
                original: origPages[0],
                revised: revPages[0],
                similarity: jaccardWordSimilarity(origPages[0].rawText, revPages[0].rawText),
            },
        ];
    }

    const gapPenalty = 0.18;
    const score: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    const simMatrix: number[][] = Array.from({ length: m }, (_, i) =>
        Array.from({ length: n }, (_, j) => jaccardWordSimilarity(origPages[i].rawText, revPages[j].rawText))
    );

    for (let i = 1; i <= m; i++) score[i][0] = -i * gapPenalty;
    for (let j = 1; j <= n; j++) score[0][j] = -j * gapPenalty;

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const matchScore = score[i - 1][j - 1] + simMatrix[i - 1][j - 1];
            const delScore = score[i - 1][j] - gapPenalty;
            const insScore = score[i][j - 1] - gapPenalty;
            score[i][j] = Math.max(matchScore, delScore, insScore);
        }
    }

    const aligned: Array<{ original: ParsedPdfPage | null; revised: ParsedPdfPage | null; similarity: number }> = [];
    let i = m;
    let j = n;
    while (i > 0 || j > 0) {
        if (
            i > 0 &&
            j > 0 &&
            Math.abs(score[i][j] - (score[i - 1][j - 1] + simMatrix[i - 1][j - 1])) < 1e-9
        ) {
            aligned.push({ original: origPages[i - 1], revised: revPages[j - 1], similarity: simMatrix[i - 1][j - 1] });
            i--;
            j--;
        } else if (i > 0 && Math.abs(score[i][j] - (score[i - 1][j] - gapPenalty)) < 1e-9) {
            aligned.push({ original: origPages[i - 1], revised: null, similarity: 0 });
            i--;
        } else {
            aligned.push({ original: null, revised: revPages[j - 1], similarity: 0 });
            j--;
        }
    }

    return aligned.reverse();
}

interface RawLineOp {
    op: 'equal' | 'delete' | 'insert';
    origIndex: number | null;
    revIndex: number | null;
    origText: string;
    revText: string;
}

/**
 * Computes line-level edit operations with a bounded DP guard (`MAX_LINE_DIFF_CELLS`)
 * that falls back to an O(m + n) hash-anchored greedy alignment on huge pages.
 */
function computeLineOps(
    origDisplay: string[],
    origNorm: string[],
    revDisplay: string[],
    revNorm: string[]
): RawLineOp[] {
    const m = origNorm.length;
    const n = revNorm.length;
    const ops: RawLineOp[] = [];

    if (m * n > MAX_LINE_DIFF_CELLS) {
        // O(m + n) hash-anchored greedy lookahead alignment to prevent OOM on massive pages
        const revIndexMap = new Map<string, number[]>();
        for (let j = 0; j < n; j++) {
            const list = revIndexMap.get(revNorm[j]);
            if (list) list.push(j);
            else revIndexMap.set(revNorm[j], [j]);
        }

        let i = 0;
        let j = 0;
        const lookahead = 64;
        while (i < m && j < n) {
            if (origNorm[i] === revNorm[j]) {
                ops.push({ op: 'equal', origIndex: i, revIndex: j, origText: origDisplay[i], revText: revDisplay[j] });
                i++;
                j++;
                continue;
            }
            const candidates = revIndexMap.get(origNorm[i]);
            let nextJ = -1;
            if (candidates) {
                for (const c of candidates) {
                    if (c >= j && c - j <= lookahead) {
                        nextJ = c;
                        break;
                    }
                }
            }
            if (nextJ !== -1) {
                while (j < nextJ) {
                    ops.push({ op: 'insert', origIndex: null, revIndex: j, origText: '', revText: revDisplay[j] });
                    j++;
                }
            } else {
                ops.push({ op: 'delete', origIndex: i, revIndex: null, origText: origDisplay[i], revText: '' });
                i++;
            }
        }
        while (i < m) {
            ops.push({ op: 'delete', origIndex: i, revIndex: null, origText: origDisplay[i], revText: '' });
            i++;
        }
        while (j < n) {
            ops.push({ op: 'insert', origIndex: null, revIndex: j, origText: '', revText: revDisplay[j] });
            j++;
        }
        return ops;
    }

    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            if (origNorm[i] === revNorm[j]) {
                dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
                dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
            }
        }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (origNorm[i] === revNorm[j]) {
            ops.push({ op: 'equal', origIndex: i, revIndex: j, origText: origDisplay[i], revText: revDisplay[j] });
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            ops.push({ op: 'delete', origIndex: i, revIndex: null, origText: origDisplay[i], revText: '' });
            i++;
        } else {
            ops.push({ op: 'insert', origIndex: null, revIndex: j, origText: '', revText: revDisplay[j] });
            j++;
        }
    }
    while (i < m) {
        ops.push({ op: 'delete', origIndex: i, revIndex: null, origText: origDisplay[i], revText: '' });
        i++;
    }
    while (j < n) {
        ops.push({ op: 'insert', origIndex: null, revIndex: j, origText: '', revText: revDisplay[j] });
        j++;
    }
    return ops;
}

function diffPageLines(
    origDisplay: string[],
    origNorm: string[],
    revDisplay: string[],
    revNorm: string[],
    origPageNum: number | null,
    revPageNum: number | null
): DiffChangeItem[] {
    const ops = computeLineOps(origDisplay, origNorm, revDisplay, revNorm);

    const changes: DiffChangeItem[] = [];
    let idx = 0;
    while (idx < ops.length) {
        if (ops[idx].op === 'equal') {
            idx++;
            continue;
        }

        const delLines: string[] = [];
        const insLines: string[] = [];
        while (idx < ops.length && ops[idx].op !== 'equal') {
            if (ops[idx].op === 'delete') delLines.push(ops[idx].origText);
            else insLines.push(ops[idx].revText);
            idx++;
        }

        const pairCount = Math.min(delLines.length, insLines.length);
        for (let k = 0; k < pairCount; k++) {
            const sim = jaccardWordSimilarity(delLines[k], insLines[k]);
            if (sim >= 0.25) {
                const risk = classifyChangeRisk('replace', delLines[k], insLines[k]);
                changes.push({
                    id: '',
                    index: 0,
                    type: 'replace',
                    severity: risk.severity,
                    riskTags: risk.riskTags,
                    originalPage: origPageNum,
                    revisedPage: revPageNum,
                    originalText: delLines[k],
                    revisedText: insLines[k],
                    inlineTokens: diffWordsMyers(delLines[k], insLines[k]),
                    similarityScore: Number(sim.toFixed(3)),
                });
            } else {
                const delRisk = classifyChangeRisk('delete', delLines[k], '');
                changes.push({
                    id: '',
                    index: 0,
                    type: 'delete',
                    severity: delRisk.severity,
                    riskTags: delRisk.riskTags,
                    originalPage: origPageNum,
                    revisedPage: revPageNum,
                    originalText: delLines[k],
                    revisedText: '',
                    inlineTokens: [{ type: 'delete', text: delLines[k] }],
                    similarityScore: 0,
                });
                const insRisk = classifyChangeRisk('insert', '', insLines[k]);
                changes.push({
                    id: '',
                    index: 0,
                    type: 'insert',
                    severity: insRisk.severity,
                    riskTags: insRisk.riskTags,
                    originalPage: origPageNum,
                    revisedPage: revPageNum,
                    originalText: '',
                    revisedText: insLines[k],
                    inlineTokens: [{ type: 'insert', text: insLines[k] }],
                    similarityScore: 0,
                });
            }
        }

        for (let k = pairCount; k < delLines.length; k++) {
            const delRisk = classifyChangeRisk('delete', delLines[k], '');
            changes.push({
                id: '',
                index: 0,
                type: 'delete',
                severity: delRisk.severity,
                riskTags: delRisk.riskTags,
                originalPage: origPageNum,
                revisedPage: revPageNum,
                originalText: delLines[k],
                revisedText: '',
                inlineTokens: [{ type: 'delete', text: delLines[k] }],
                similarityScore: 0,
            });
        }

        for (let k = pairCount; k < insLines.length; k++) {
            const insRisk = classifyChangeRisk('insert', '', insLines[k]);
            changes.push({
                id: '',
                index: 0,
                type: 'insert',
                severity: insRisk.severity,
                riskTags: insRisk.riskTags,
                originalPage: origPageNum,
                revisedPage: revPageNum,
                originalText: '',
                revisedText: insLines[k],
                inlineTokens: [{ type: 'insert', text: insLines[k] }],
                similarityScore: 0,
            });
        }
    }

    return changes;
}

/**
 * Builds aligned, diff-highlighted rows for Side-by-Side (Split) view, linking each changed
 * row back to its finalized `DiffChangeItem` ID for click-to-jump and keyboard navigation.
 */
export function buildSplitViewRows(
    pair: AlignedPagePair,
    ignoreRules: CompareIgnoreRules = DEFAULT_IGNORE_RULES
): SplitViewRow[] {
    const origFiltered = pair.originalPage
        ? filterAndNormalizeLines(pair.originalPage.lines, ignoreRules)
        : { displayLines: [], normalizedLines: [], regexWarning: null };
    const revFiltered = pair.revisedPage
        ? filterAndNormalizeLines(pair.revisedPage.lines, ignoreRules)
        : { displayLines: [], normalizedLines: [], regexWarning: null };

    const ops = computeLineOps(
        origFiltered.displayLines,
        origFiltered.normalizedLines,
        revFiltered.displayLines,
        revFiltered.normalizedLines
    );

    const usedChangeIds = new Set<string>();
    const matchChange = (
        preferredTypes: Array<Exclude<DiffOpType, 'equal'>>,
        origText: string,
        revText: string
    ): DiffChangeItem | null => {
        for (const c of pair.changes) {
            if (usedChangeIds.has(c.id)) continue;
            if (!preferredTypes.includes(c.type)) continue;
            if (c.originalText === origText && c.revisedText === revText) {
                usedChangeIds.add(c.id);
                return c;
            }
        }
        // Fallback match for moved clauses whose counterpart lives on another page
        for (const c of pair.changes) {
            if (c.type !== 'moved') continue;
            if ((origText && c.originalText === origText) || (revText && c.revisedText === revText)) {
                return c;
            }
        }
        return null;
    };

    const rows: SplitViewRow[] = [];
    let idx = 0;
    let rowCounter = 0;

    while (idx < ops.length) {
        if (ops[idx].op === 'equal') {
            rows.push({
                rowKey: `eq-${rowCounter++}`,
                op: 'equal',
                origLineNum: (ops[idx].origIndex ?? 0) + 1,
                revLineNum: (ops[idx].revIndex ?? 0) + 1,
                origText: ops[idx].origText,
                revText: ops[idx].revText,
                inlineTokens: [{ type: 'equal', text: ops[idx].revText }],
                changeId: null,
                severity: null,
            });
            idx++;
            continue;
        }

        const delOps: RawLineOp[] = [];
        const insOps: RawLineOp[] = [];
        while (idx < ops.length && ops[idx].op !== 'equal') {
            if (ops[idx].op === 'delete') delOps.push(ops[idx]);
            else insOps.push(ops[idx]);
            idx++;
        }

        const pairCount = Math.min(delOps.length, insOps.length);
        for (let k = 0; k < pairCount; k++) {
            const d = delOps[k];
            const ins = insOps[k];
            const sim = jaccardWordSimilarity(d.origText, ins.revText);
            if (sim >= 0.25) {
                const linked = matchChange(['replace'], d.origText, ins.revText);
                rows.push({
                    rowKey: `rep-${rowCounter++}`,
                    op: 'replace',
                    origLineNum: (d.origIndex ?? 0) + 1,
                    revLineNum: (ins.revIndex ?? 0) + 1,
                    origText: d.origText,
                    revText: ins.revText,
                    inlineTokens: linked?.inlineTokens ?? diffWordsMyers(d.origText, ins.revText),
                    changeId: linked?.id ?? null,
                    severity: linked?.severity ?? null,
                });
            } else {
                const delLinked = matchChange(['delete', 'moved'], d.origText, '');
                rows.push({
                    rowKey: `del-${rowCounter++}`,
                    op: delLinked?.type === 'moved' ? 'moved' : 'delete',
                    origLineNum: (d.origIndex ?? 0) + 1,
                    revLineNum: null,
                    origText: d.origText,
                    revText: '',
                    inlineTokens: [{ type: 'delete', text: d.origText }],
                    changeId: delLinked?.id ?? null,
                    severity: delLinked?.severity ?? null,
                });
                const insLinked = matchChange(['insert', 'moved'], '', ins.revText);
                rows.push({
                    rowKey: `ins-${rowCounter++}`,
                    op: insLinked?.type === 'moved' ? 'moved' : 'insert',
                    origLineNum: null,
                    revLineNum: (ins.revIndex ?? 0) + 1,
                    origText: '',
                    revText: ins.revText,
                    inlineTokens: [{ type: 'insert', text: ins.revText }],
                    changeId: insLinked?.id ?? null,
                    severity: insLinked?.severity ?? null,
                });
            }
        }

        for (let k = pairCount; k < delOps.length; k++) {
            const d = delOps[k];
            const delLinked = matchChange(['delete', 'moved'], d.origText, '');
            rows.push({
                rowKey: `del-${rowCounter++}`,
                op: delLinked?.type === 'moved' ? 'moved' : 'delete',
                origLineNum: (d.origIndex ?? 0) + 1,
                revLineNum: null,
                origText: d.origText,
                revText: '',
                inlineTokens: [{ type: 'delete', text: d.origText }],
                changeId: delLinked?.id ?? null,
                severity: delLinked?.severity ?? null,
            });
        }

        for (let k = pairCount; k < insOps.length; k++) {
            const ins = insOps[k];
            const insLinked = matchChange(['insert', 'moved'], '', ins.revText);
            rows.push({
                rowKey: `ins-${rowCounter++}`,
                op: insLinked?.type === 'moved' ? 'moved' : 'insert',
                origLineNum: null,
                revLineNum: (ins.revIndex ?? 0) + 1,
                origText: '',
                revText: ins.revText,
                inlineTokens: [{ type: 'insert', text: ins.revText }],
                changeId: insLinked?.id ?? null,
                severity: insLinked?.severity ?? null,
            });
        }
    }

    return rows;
}

export function compareParsedPdfs(
    originalDoc: ParsedPdfDocument,
    revisedDoc: ParsedPdfDocument,
    ignoreRules: CompareIgnoreRules = DEFAULT_IGNORE_RULES
): PdfComparisonResult {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const warnings = [...originalDoc.warnings, ...revisedDoc.warnings];

    const alignedRaw = alignPdfPages(originalDoc.pages, revisedDoc.pages);
    const alignedPages: AlignedPagePair[] = [];
    const rawAllChanges: DiffChangeItem[] = [];

    for (let pIdx = 0; pIdx < alignedRaw.length; pIdx++) {
        const pair = alignedRaw[pIdx];
        const origFiltered = pair.original
            ? filterAndNormalizeLines(pair.original.lines, ignoreRules)
            : { displayLines: [], normalizedLines: [], regexWarning: null };
        const revFiltered = pair.revised
            ? filterAndNormalizeLines(pair.revised.lines, ignoreRules)
            : { displayLines: [], normalizedLines: [], regexWarning: null };

        if (origFiltered.regexWarning && !warnings.includes(origFiltered.regexWarning)) {
            warnings.push(origFiltered.regexWarning);
        }
        if (revFiltered.regexWarning && !warnings.includes(revFiltered.regexWarning)) {
            warnings.push(revFiltered.regexWarning);
        }

        const pageChanges = diffPageLines(
            origFiltered.displayLines,
            origFiltered.normalizedLines,
            revFiltered.displayLines,
            revFiltered.normalizedLines,
            pair.original?.pageNumber ?? null,
            pair.revised?.pageNumber ?? null
        );

        const alignmentStatus =
            pair.original && pair.revised
                ? 'matched'
                : pair.revised
                    ? 'inserted_page'
                    : 'deleted_page';

        alignedPages.push({
            pairIndex: pIdx + 1,
            originalPage: pair.original,
            revisedPage: pair.revised,
            alignmentStatus,
            pageSimilarity: Number((pair.similarity * 100).toFixed(1)),
            changeCount: pageChanges.length,
            criticalCount: pageChanges.filter((c) => c.severity === 'CRITICAL').length,
            changes: pageChanges,
        });

        rawAllChanges.push(...pageChanges);
    }

    // Cross-document Moved-Clause Detection
    const usedInsertIndices = new Set<number>();
    const mergedChanges: DiffChangeItem[] = [];
    const deletedIndicesToSkip = new Set<number>();

    for (let i = 0; i < rawAllChanges.length; i++) {
        const delItem = rawAllChanges[i];
        if (delItem.type !== 'delete') continue;
        const words = delItem.originalText.trim().split(/\s+/);
        if (words.length < 5) continue;

        let bestMatchIdx = -1;
        let bestSim = 0;
        for (let j = 0; j < rawAllChanges.length; j++) {
            if (usedInsertIndices.has(j)) continue;
            const insItem = rawAllChanges[j];
            if (insItem.type !== 'insert') continue;
            const sim = jaccardWordSimilarity(delItem.originalText, insItem.revisedText);
            if (sim >= 0.72 && sim > bestSim) {
                bestSim = sim;
                bestMatchIdx = j;
            }
        }

        if (bestMatchIdx !== -1) {
            usedInsertIndices.add(bestMatchIdx);
            deletedIndicesToSkip.add(i);
            const insItem = rawAllChanges[bestMatchIdx];
            const risk = classifyChangeRisk('moved', delItem.originalText, insItem.revisedText);
            mergedChanges.push({
                id: '',
                index: 0,
                type: 'moved',
                severity: risk.severity,
                riskTags: risk.riskTags,
                originalPage: delItem.originalPage,
                revisedPage: insItem.revisedPage,
                originalText: delItem.originalText,
                revisedText: insItem.revisedText,
                inlineTokens: diffWordsMyers(delItem.originalText, insItem.revisedText),
                similarityScore: Number(bestSim.toFixed(3)),
            });
        }
    }

    const allChanges: DiffChangeItem[] = [];
    for (let i = 0; i < rawAllChanges.length; i++) {
        if (deletedIndicesToSkip.has(i) || usedInsertIndices.has(i)) continue;
        allChanges.push(rawAllChanges[i]);
    }
    allChanges.push(...mergedChanges);

    allChanges.forEach((c, idx) => {
        c.index = idx + 1;
        c.id = `CHG-${String(idx + 1).padStart(3, '0')}`;
    });

    // Re-sync alignedPages with finalized allChanges (with IDs & merged moved clauses)
    for (const pair of alignedPages) {
        const origNum = pair.originalPage?.pageNumber ?? null;
        const revNum = pair.revisedPage?.pageNumber ?? null;
        pair.changes = allChanges.filter(
            (c) =>
                (origNum !== null && c.originalPage === origNum && (revNum === null || c.revisedPage === revNum || c.type === 'moved')) ||
                (revNum !== null && c.revisedPage === revNum && (origNum === null || c.type === 'moved'))
        );
        pair.changeCount = pair.changes.length;
        pair.criticalCount = pair.changes.filter((c) => c.severity === 'CRITICAL').length;
    }

    const origFullText = originalDoc.pages.map((p) => p.rawText).join('\n');
    const revFullText = revisedDoc.pages.map((p) => p.rawText).join('\n');
    const overallSim =
        originalDoc.metadata.sha256 === revisedDoc.metadata.sha256
            ? 100
            : Number((jaccardWordSimilarity(origFullText, revFullText) * 100).toFixed(1));

    const metadataDiff: MetadataDiffRow[] = [
        {
            field: 'File Name',
            originalValue: originalDoc.metadata.fileName,
            revisedValue: revisedDoc.metadata.fileName,
            changed: originalDoc.metadata.fileName !== revisedDoc.metadata.fileName,
        },
        {
            field: 'Parser Engine',
            originalValue: originalDoc.metadata.parserMode === 'pdfjs' ? 'PDF.js (CMap + Pixel)' : 'Native PDF 1.7',
            revisedValue: revisedDoc.metadata.parserMode === 'pdfjs' ? 'PDF.js (CMap + Pixel)' : 'Native PDF 1.7',
            changed: originalDoc.metadata.parserMode !== revisedDoc.metadata.parserMode,
        },
        {
            field: 'Page Count',
            originalValue: String(originalDoc.metadata.pageCount),
            revisedValue: String(revisedDoc.metadata.pageCount),
            changed: originalDoc.metadata.pageCount !== revisedDoc.metadata.pageCount,
        },
        {
            field: 'File Size (Bytes)',
            originalValue: originalDoc.metadata.fileSizeBytes.toLocaleString(),
            revisedValue: revisedDoc.metadata.fileSizeBytes.toLocaleString(),
            changed: originalDoc.metadata.fileSizeBytes !== revisedDoc.metadata.fileSizeBytes,
        },
        {
            field: 'PDF Version',
            originalValue: `PDF ${originalDoc.metadata.pdfVersion}`,
            revisedValue: `PDF ${revisedDoc.metadata.pdfVersion}`,
            changed: originalDoc.metadata.pdfVersion !== revisedDoc.metadata.pdfVersion,
        },
        {
            field: 'Document Title (/Title)',
            originalValue: originalDoc.metadata.title,
            revisedValue: revisedDoc.metadata.title,
            changed: originalDoc.metadata.title !== revisedDoc.metadata.title,
        },
        {
            field: 'Author (/Author)',
            originalValue: originalDoc.metadata.author,
            revisedValue: revisedDoc.metadata.author,
            changed: originalDoc.metadata.author !== revisedDoc.metadata.author,
        },
        {
            field: 'Creator (/Creator)',
            originalValue: originalDoc.metadata.creator,
            revisedValue: revisedDoc.metadata.creator,
            changed: originalDoc.metadata.creator !== revisedDoc.metadata.creator,
        },
        {
            field: 'Incremental Revisions (%%EOF)',
            originalValue: String(originalDoc.metadata.eofCount),
            revisedValue: String(revisedDoc.metadata.eofCount),
            changed: originalDoc.metadata.eofCount !== revisedDoc.metadata.eofCount,
        },
        {
            field: 'SHA-256 Digest',
            originalValue: `${originalDoc.metadata.sha256.slice(0, 16)}…`,
            revisedValue: `${revisedDoc.metadata.sha256.slice(0, 16)}…`,
            changed: originalDoc.metadata.sha256 !== revisedDoc.metadata.sha256,
        },
    ];

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    return {
        engineVersion: PDF_COMPARE_ENGINE_VERSION,
        timestampIso: new Date().toISOString(),
        original: originalDoc.metadata,
        revised: revisedDoc.metadata,
        ignoreRules,
        telemetry: {
            overallSimilarityPercent: overallSim,
            totalChanges: allChanges.length,
            additionsCount: allChanges.filter((c) => c.type === 'insert').length,
            deletionsCount: allChanges.filter((c) => c.type === 'delete').length,
            replacementsCount: allChanges.filter((c) => c.type === 'replace').length,
            movedClausesCount: allChanges.filter((c) => c.type === 'moved').length,
            criticalRiskCount: allChanges.filter((c) => c.severity === 'CRITICAL').length,
            moderateRiskCount: allChanges.filter((c) => c.severity === 'MODERATE').length,
            minorRiskCount: allChanges.filter((c) => c.severity === 'MINOR').length,
            originalPages: originalDoc.metadata.pageCount,
            revisedPages: revisedDoc.metadata.pageCount,
            alignedPagePairs: alignedPages.length,
            processingTimeMs: Math.max(1, Math.round(t1 - t0)),
        },
        metadataDiff,
        alignedPages,
        allChanges,
        warnings,
    };
}

/* =========================================================================
   5. PIXEL-LEVEL VISUAL OVERLAY (RED/CYAN AEC) & HEATMAP DIFF ENGINE
   ========================================================================= */

export function computePixelDiffMetrics(
    origRgba: Uint8ClampedArray,
    revRgba: Uint8ClampedArray,
    width: number,
    height: number,
    tolerance = 24
): VisualPixelDiffResult {
    const totalPixels = width * height;
    const overlayRgba = new Uint8ClampedArray(totalPixels * 4);
    const heatmapRgba = new Uint8ClampedArray(totalPixels * 4);

    const gridSize = 24;
    const cols = Math.ceil(width / gridSize);
    const rows = Math.ceil(height / gridSize);
    const gridCounts = new Uint32Array(cols * rows);

    let changedPixels = 0;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 4;
            const r1 = origRgba[idx] ?? 255;
            const g1 = origRgba[idx + 1] ?? 255;
            const b1 = origRgba[idx + 2] ?? 255;

            const r2 = revRgba[idx] ?? 255;
            const g2 = revRgba[idx + 1] ?? 255;
            const b2 = revRgba[idx + 2] ?? 255;

            const delta = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
            const luma1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
            const luma2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;

            if (delta > tolerance * 3) {
                changedPixels++;
                const cellIdx = Math.floor(y / gridSize) * cols + Math.floor(x / gridSize);
                gridCounts[cellIdx]++;

                if (luma1 < luma2) {
                    overlayRgba[idx] = 225;
                    overlayRgba[idx + 1] = 29;
                    overlayRgba[idx + 2] = 72;
                    overlayRgba[idx + 3] = 255;
                } else {
                    overlayRgba[idx] = 6;
                    overlayRgba[idx + 1] = 182;
                    overlayRgba[idx + 2] = 212;
                    overlayRgba[idx + 3] = 255;
                }

                const intensity = Math.min(255, Math.round(delta / 2));
                heatmapRgba[idx] = 245;
                heatmapRgba[idx + 1] = Math.max(0, 180 - intensity);
                heatmapRgba[idx + 2] = 20;
                heatmapRgba[idx + 3] = 255;
            } else {
                const gray = Math.round(235 - (255 - luma2) * 0.35);
                overlayRgba[idx] = gray;
                overlayRgba[idx + 1] = gray;
                overlayRgba[idx + 2] = gray;
                overlayRgba[idx + 3] = 255;

                heatmapRgba[idx] = gray;
                heatmapRgba[idx + 1] = gray;
                heatmapRgba[idx + 2] = gray;
                heatmapRgba[idx + 3] = 255;
            }
        }
    }

    const regions: PixelDiffBoundingBox[] = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const count = gridCounts[r * cols + c];
            if (count >= 8) {
                regions.push({
                    x: c * gridSize,
                    y: r * gridSize,
                    width: Math.min(gridSize, width - c * gridSize),
                    height: Math.min(gridSize, height - r * gridSize),
                    changedPixels: count,
                });
            }
        }
    }

    return {
        width,
        height,
        totalPixels,
        changedPixels,
        diffPercent: totalPixels > 0 ? Number(((changedPixels / totalPixels) * 100).toFixed(2)) : 0,
        overlayRgba,
        heatmapRgba,
        regions,
    };
}

/* =========================================================================
   6. REAL VALID PDF 1.7 BINARY BUILDER FOR 3 BUILT-IN SAMPLE PRESETS
   ========================================================================= */

function escapePdfString(input: string): string {
    return input
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)')
        .replace(/[^\x20-\x7E]/g, (ch) => {
            if (ch === '£') return 'GBP ';
            if (ch === '€') return 'EUR ';
            if (ch === '—' || ch === '–') return '-';
            if (ch === '’' || ch === '‘') return "'";
            if (ch === '“' || ch === '”') return '"';
            return ' ';
        });
}

export function buildValidSamplePdfBytes(
    pagesLines: string[][],
    meta: { title: string; author: string; creator: string }
): Uint8Array {
    const objects: string[] = [];
    const pageObjNums: number[] = [];

    objects.push('');
    objects.push('');
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

    for (const lines of pagesLines) {
        const streamLines: string[] = ['BT', '/F1 11 Tf', '54 740 Td', '16 TL'];
        for (let i = 0; i < lines.length; i++) {
            const safe = escapePdfString(lines[i]);
            if (i === 0) streamLines.push(`(${safe}) Tj`);
            else streamLines.push(`T* (${safe}) Tj`);
        }
        streamLines.push('ET');
        const streamBody = streamLines.join('\n');

        const contentObjNum = objects.length + 1;
        objects.push(`<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`);

        const pageObjNum = objects.length + 1;
        pageObjNums.push(pageObjNum);
        objects.push(
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjNum} 0 R >>`
        );
    }

    const infoObjNum = objects.length + 1;
    objects.push(
        `<< /Title (${escapePdfString(meta.title)}) /Author (${escapePdfString(meta.author)}) /Creator (${escapePdfString(meta.creator)}) /Producer (KivaroTools Sample Builder 2.1) >>`
    );

    objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`;

    let pdf = '%PDF-1.7\n';
    const offsets: number[] = [0];
    for (let i = 0; i < objects.length; i++) {
        offsets.push(pdf.length);
        pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoObjNum} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    return new TextEncoder().encode(pdf);
}

export const SAMPLE_PRESETS: SamplePresetDefinition[] = [
    {
        id: 'saas-msa',
        label: 'SaaS MSA Contract Redline',
        subtitle: 'Currency jump ($120k → $145k), SLA drop, negation flip & moved clause',
        originalFileName: 'Acme_SaaS_MSA_v1.0.pdf',
        revisedFileName: 'Acme_SaaS_MSA_v2.1_Redline.pdf',
        originalMeta: { title: 'Master Services Agreement v1.0', author: 'Legal Ops', creator: 'KivaroTools Legal' },
        revisedMeta: { title: 'Master Services Agreement v2.1', author: 'Counterparty Counsel', creator: 'KivaroTools Legal' },
        originalPages: [
            [
                'MASTER SERVICES AGREEMENT - VERSION 1.0',
                'Effective Date: 15 Jan 2026 between Acme Cloud Inc. and Meridian Corp.',
                '1. Annual Subscription Fee: Customer shall pay $120,000 per year net 30 days.',
                '2. Service Level Agreement: Provider guarantees 99.9% monthly uptime availability.',
                '3. Indemnification: Provider shall indemnify Customer against all third-party IP claims.',
                '4. Governing Law: This Agreement shall be governed by the laws of the State of Delaware.',
                'Page 1 of 2',
            ],
            [
                '5. Confidentiality: Both parties must protect Confidential Information for 5 years.',
                '6. Liability Cap: Aggregate liability shall not exceed 12 months of fees paid.',
                '7. Termination for Convenience: Either party may terminate with 60 days written notice.',
                'Page 2 of 2',
            ],
        ],
        revisedPages: [
            [
                'MASTER SERVICES AGREEMENT - VERSION 2.1',
                'Effective Date: 01 Feb 2026 between Acme Cloud Inc. and Meridian Corp.',
                '1. Annual Subscription Fee: Customer shall pay $145,000 per year net 15 days.',
                '2. Service Level Agreement: Provider guarantees 99.5% monthly uptime availability.',
                '3. Indemnification: Provider shall not indemnify Customer for open-source IP claims.',
                'Page 1 of 2',
            ],
            [
                '4. Confidentiality: Both parties must protect Confidential Information for 3 years.',
                '5. AI Training Opt-Out: Provider shall never use Customer Data to train foundation models.',
                '6. Liability Cap: Aggregate liability shall not exceed 6 months of fees paid.',
                '7. Governing Law: This Agreement shall be governed by the laws of the State of Delaware.',
                '8. Termination for Convenience: Either party may terminate with 90 days written notice.',
                'Page 2 of 2',
            ],
        ],
    },
    {
        id: 'financial-statement',
        label: 'Q3 vs. Q4 Financial Report (Page Shift)',
        subtitle: 'Inserted cover page alignment + revenue/margin numeric delta audit',
        originalFileName: 'Apex_Q3_2026_Financial_Summary.pdf',
        revisedFileName: 'Apex_Q4_2026_Financial_Summary.pdf',
        originalMeta: { title: 'Q3 2026 Financial Summary', author: 'Finance Team', creator: 'Apex ERP' },
        revisedMeta: { title: 'Q4 2026 Financial Summary', author: 'CFO Office', creator: 'Apex ERP' },
        originalPages: [
            [
                'APEX HOLDINGS - Q3 2026 CONSOLIDATED SUMMARY',
                'Reporting Period Ended: 30 Sep 2026',
                'Total Recurring Revenue (ARR): $14,250,000 (YoY Growth: 28.4%)',
                'Gross Margin: 76.2% across Enterprise and Self-Serve tiers.',
                'Operating Cash Burn: $420,000 per month with 22 months runway.',
                'Audit Compliance: All figures prepared under IFRS standards.',
                'Page 1 of 1',
            ],
        ],
        revisedPages: [
            [
                'EXECUTIVE COVER NOTICE - Q4 2026 BOARD PACKET',
                'Prepared for Audit Committee Review on 15 Dec 2026.',
                'Confidential - Do Not Distribute Outside Board of Directors.',
                'Page 1 of 2',
            ],
            [
                'APEX HOLDINGS - Q4 2026 CONSOLIDATED SUMMARY',
                'Reporting Period Ended: 31 Dec 2026',
                'Total Recurring Revenue (ARR): $16,890,000 (YoY Growth: 31.8%)',
                'Gross Margin: 78.5% across Enterprise and Self-Serve tiers.',
                'Operating Cash Burn: $310,000 per month with 29 months runway.',
                'Audit Compliance: All figures prepared under IFRS standards.',
                'Page 2 of 2',
            ],
        ],
    },
    {
        id: 'commercial-lease',
        label: 'Commercial Lease Amendment',
        subtitle: 'Rent hike, break-clause deadline shift & moved subletting clause',
        originalFileName: 'London_Office_Lease_Original.pdf',
        revisedFileName: 'London_Office_Lease_Amended.pdf',
        originalMeta: { title: 'Commercial Lease Agreement', author: 'Property Counsel', creator: 'LeaseDesk' },
        revisedMeta: { title: 'Commercial Lease Agreement (Amended)', author: 'Landlord Solicitors', creator: 'LeaseDesk' },
        originalPages: [
            [
                'COMMERCIAL OFFICE LEASE - CANARY WHARF SUITE 14B',
                'Base Monthly Rent: GBP 8,500 payable in advance on the 1st of each month.',
                'Security Deposit: Tenant shall deposit GBP 25,500 held in escrow.',
                'Break Clause: Tenant may exercise break option on or before 31 Dec 2026.',
                'Subletting: Tenant may sublet up to 30% of floor space with written consent.',
                'Maintenance: Landlord shall maintain all structural HVAC and roof systems.',
                'Page 1 of 1',
            ],
        ],
        revisedPages: [
            [
                'COMMERCIAL OFFICE LEASE - CANARY WHARF SUITE 14B (AMENDED)',
                'Base Monthly Rent: GBP 9,250 payable in advance on the 1st of each month.',
                'Security Deposit: Tenant shall deposit GBP 27,750 held in escrow.',
                'Break Clause: Tenant may exercise break option on or before 30 Jun 2027.',
                'Maintenance: Landlord shall maintain all structural HVAC and roof systems.',
                'Service Charge Cap: Annual service charge increase shall not exceed 4.5%.',
                'Subletting: Tenant may sublet up to 30% of floor space with written consent.',
                'Page 1 of 1',
            ],
        ],
    },
];

/* =========================================================================
   7. ENTERPRISE EXPORTERS (CWE-1236 CSV, NATIVE XLSX, PRINTABLE HTML, SHA-256 JSON)
   ========================================================================= */

export function sanitizeCsvCell(value: string): string {
    const str = String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    if (/[",\r\n]/.test(neutralized)) {
        return `"${neutralized.replace(/"/g, '""')}"`;
    }
    return neutralized;
}

export function exportChangeLogCsv(result: PdfComparisonResult): string {
    const headers = [
        'Change ID',
        'Type',
        'Severity',
        'Risk Tags',
        'Original Page',
        'Revised Page',
        'Original Text',
        'Revised Text',
        'Similarity',
    ];
    const rows = result.allChanges.map((c) =>
        [
            c.id,
            c.type.toUpperCase(),
            c.severity,
            c.riskTags.join('; ') || 'NONE',
            c.originalPage ?? '—',
            c.revisedPage ?? '—',
            c.originalText,
            c.revisedText,
            `${Math.round(c.similarityScore * 100)}%`,
        ]
            .map((cell) => sanitizeCsvCell(String(cell)))
            .join(',')
    );

    return `\uFEFF${headers.map(sanitizeCsvCell).join(',')}\r\n${rows.join('\r\n')}\r\n`;
}

export function exportComparisonAuditJson(result: PdfComparisonResult): string {
    const certificate = {
        certificateVersion: '2.1',
        engine: `KivaroTools Private PDF Redline Compare Engine v${result.engineVersion}`,
        processingMode: '100% Local Browser Memory (Zero Server Upload)',
        generatedAtUtc: result.timestampIso,
        documents: {
            original: {
                fileName: result.original.fileName,
                sha256: result.original.sha256,
                fileSizeBytes: result.original.fileSizeBytes,
                pageCount: result.original.pageCount,
                pdfVersion: result.original.pdfVersion,
                parserMode: result.original.parserMode,
            },
            revised: {
                fileName: result.revised.fileName,
                sha256: result.revised.sha256,
                fileSizeBytes: result.revised.fileSizeBytes,
                pageCount: result.revised.pageCount,
                pdfVersion: result.revised.pdfVersion,
                parserMode: result.revised.parserMode,
            },
        },
        ignoreRules: result.ignoreRules,
        telemetry: result.telemetry,
        pageAlignmentMap: result.alignedPages.map((p) => ({
            pairIndex: p.pairIndex,
            originalPage: p.originalPage?.pageNumber ?? null,
            revisedPage: p.revisedPage?.pageNumber ?? null,
            status: p.alignmentStatus,
            similarityPercent: p.pageSimilarity,
            changeCount: p.changeCount,
        })),
        highRiskDeltas: result.allChanges
            .filter((c) => c.severity === 'CRITICAL')
            .map((c) => ({
                id: c.id,
                type: c.type,
                riskTags: c.riskTags,
                originalPage: c.originalPage,
                revisedPage: c.revisedPage,
            })),
    };
    return JSON.stringify(certificate, null, 2);
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function exportRedlineHtmlReport(result: PdfComparisonResult): string {
    const changeRows = result.allChanges
        .map((c) => {
            const rendered = c.inlineTokens
                .map((t) => {
                    if (t.type === 'delete')
                        return `<del style="background:#ffe4e6;color:#9f1239;text-decoration:line-through;padding:0 2px;">${escapeHtml(t.text)}</del>`;
                    if (t.type === 'insert')
                        return `<ins style="background:#d1fae5;color:#065f46;text-decoration:none;padding:0 2px;font-weight:600;">${escapeHtml(t.text)}</ins>`;
                    return escapeHtml(t.text);
                })
                .join('');
            return `<tr>
        <td style="font-family:monospace;font-weight:700;">${escapeHtml(c.id)}</td>
        <td>${escapeHtml(c.type.toUpperCase())}</td>
        <td><strong>${escapeHtml(c.severity)}</strong></td>
        <td>${c.originalPage ?? '—'} → ${c.revisedPage ?? '—'}</td>
        <td>${rendered}</td>
      </tr>`;
        })
        .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>PDF Redline Comparison Report — ${escapeHtml(result.original.fileName)} vs ${escapeHtml(result.revised.fileName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 20px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #f8fafc; }
    .kpi strong { display: block; font-size: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <h1>KivaroTools Private PDF Redline Comparison Report</h1>
  <div class="meta">
    Original: <strong>${escapeHtml(result.original.fileName)}</strong> (SHA-256: ${result.original.sha256.slice(0, 16)}…) &nbsp;|&nbsp;
    Revised: <strong>${escapeHtml(result.revised.fileName)}</strong> (SHA-256: ${result.revised.sha256.slice(0, 16)}…) &nbsp;|&nbsp;
    Generated: ${escapeHtml(result.timestampIso)}
  </div>
  <div class="kpis">
    <div class="kpi"><span>Similarity</span><strong>${result.telemetry.overallSimilarityPercent}%</strong></div>
    <div class="kpi"><span>Total Changes</span><strong>${result.telemetry.totalChanges}</strong></div>
    <div class="kpi"><span>Critical Risks</span><strong>${result.telemetry.criticalRiskCount}</strong></div>
    <div class="kpi"><span>Moved Clauses</span><strong>${result.telemetry.movedClausesCount}</strong></div>
  </div>
  <table>
    <thead>
      <tr><th>ID</th><th>Type</th><th>Severity</th><th>Pages</th><th>Redline Diff</th></tr>
    </thead>
    <tbody>${changeRows || '<tr><td colspan="5">No differences detected under current ignore rules.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}

const CRC32_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[i] = c >>> 0;
    }
    return t;
})();

function crc32(bytes: Uint8Array): number {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

/**
 * Strips XML 1.0 illegal control characters (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F, 0x7F)
 * before XML entity escaping so Excel never flags a generated .xlsx as corrupted.
 */
function escapeXml(str: string): string {
    return String(str ?? '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function buildZipStore(entries: Array<{ name: string; data: Uint8Array }>): Uint8Array {
    const encoder = new TextEncoder();
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const checksum = crc32(entry.data);
        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0, true);
        lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, checksum, true);
        lv.setUint32(18, entry.data.length, true);
        lv.setUint32(22, entry.data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, entry.data);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, checksum, true);
        cv.setUint32(20, entry.data.length, true);
        cv.setUint32(24, entry.data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);
        centralParts.push(centralHeader);

        offset += localHeader.length + entry.data.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of [...localParts, ...centralParts, eocd]) {
        out.set(part, pos);
        pos += part.length;
    }
    return out;
}

export function exportChangeLogXlsx(result: PdfComparisonResult): Uint8Array {
    const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const sheetRows: string[][] = [
        ['Change ID', 'Type', 'Severity', 'Risk Tags', 'Original Page', 'Revised Page', 'Original Text', 'Revised Text'],
        ...result.allChanges.map((c) => [
            c.id,
            c.type.toUpperCase(),
            c.severity,
            c.riskTags.join('; ') || 'NONE',
            String(c.originalPage ?? '—'),
            String(c.revisedPage ?? '—'),
            /^[=+\-@\t\r]/.test(c.originalText) ? `'${c.originalText}` : c.originalText,
            /^[=+\-@\t\r]/.test(c.revisedText) ? `'${c.revisedText}` : c.revisedText,
        ]),
    ];

    const xmlRows = sheetRows
        .map((row, rIdx) => {
            const cells = row
                .map(
                    (val, cIdx) =>
                        `<c r="${colLetters[cIdx]}${rIdx + 1}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`
                )
                .join('');
            return `<row r="${rIdx + 1}">${cells}</row>`;
        })
        .join('');

    const enc = new TextEncoder();
    return buildZipStore([
        {
            name: '[Content_Types].xml',
            data: enc.encode(
                `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`
            ),
        },
        {
            name: '_rels/.rels',
            data: enc.encode(
                `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`
            ),
        },
        {
            name: 'xl/workbook.xml',
            data: enc.encode(
                `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Redline Changes" sheetId="1" r:id="rId1"/></sheets></workbook>`
            ),
        },
        {
            name: 'xl/_rels/workbook.xml.rels',
            data: enc.encode(
                `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`
            ),
        },
        {
            name: 'xl/worksheets/sheet1.xml',
            data: enc.encode(
                `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${xmlRows}</sheetData></worksheet>`
            ),
        },
    ]);
}
// END OF FILE: pdfRedlineCompareEngine.ts