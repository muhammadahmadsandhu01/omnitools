/**
 * KivaroTools Client-Side Universal E-Invoice Viewer, Validator & Excel/CSV Exporter (v2.0)
 *
 * 100% browser-local parser & validator for:
 * - OASIS UBL 2.1 XML (Peppol BIS Billing 3.0, XRechnung UBL, NLCIUS, AU/NZ PINT, Saudi ZATCA Phase 2)
 * - UN/CEFACT CII XML (CrossIndustryInvoice: XRechnung CII, ZUGFeRD 2.x, French Factur-X, w/ attachments)
 * - Hybrid PDF/A-3 (ZUGFeRD / Factur-X) embedded XML extraction via pdf-lib (/AF + /Names + /Kids + raw fallback)
 * - ZATCA Phase 1 & Phase 2 TLV Base64 QR Decoder (Tags 1–9 + XML total reconciliation)
 * - ISO 13616 IBAN Mod-97 Checksum Validator & 25-Rule EN 16931 / Line-Math / VAT-Math / Peppol / ZATCA Auditor
 * - Deterministic XML Pretty-Printer + Batch 3-Sheet Enterprise Excel (.xlsx), RFC-4180 CSV & JSON Exporter
 *
 * Zero server uploads. Zero React dependencies. Works identically in Browser & Node.js.
 */

import type { PDFDict } from 'pdf-lib';

type PdfLibModule = typeof import('pdf-lib');

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type EInvoiceStandard =
    | 'UBL_PEPPOL_BIS3'
    | 'UBL_XRECHNUNG'
    | 'UBL_ZATCA_PHASE2'
    | 'UBL_GENERIC'
    | 'CII_ZUGFERD_FACTURX'
    | 'CII_XRECHNUNG'
    | 'CII_GENERIC'
    | 'UNKNOWN';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface EInvoiceParty {
    name: string;
    vatId: string;
    taxNumber: string;
    endpointId: string;
    street: string;
    city: string;
    postalCode: string;
    countryCode: string;
    email: string;
}

export interface EInvoiceLineItem {
    id: string;
    name: string;
    description: string;
    quantity: number;
    unitCode: string;
    unitLabel: string;
    unitPrice: number;
    baseQuantity?: number;
    lineAllowanceChargeNet?: number;
    lineNetAmount: number;
    vatCategoryCode: string;
    vatCategoryLabel: string;
    vatRate: number;
}

export interface EInvoiceVatBreakdown {
    categoryCode: string;
    categoryLabel: string;
    rate: number;
    taxableAmount: number;
    taxAmount: number;
    exemptionReason: string;
}

export interface EInvoicePaymentInfo {
    meansCode: string;
    meansLabel: string;
    iban: string;
    ibanValid: boolean | null;
    bic: string;
    accountName: string;
    paymentReference: string;
    paymentTerms: string;
}

export interface EInvoiceAttachment {
    id: string;
    fileName: string;
    mimeType: string;
    base64Content: string;
    byteLength: number;
}

export interface ZatcaQrDecodedData {
    rawBase64: string;
    phase: 'Phase 1' | 'Phase 2';
    sellerName: string;
    vatNumber: string;
    timestamp: string;
    invoiceTotal: string;
    vatTotal: string;
    xmlHash?: string;
    ecdsaSignature?: string;
    publicKey?: string;
    zatcaStamp?: string;
    isValidVat15: boolean;
    matchesXmlTotals: boolean | null;
}

export interface EInvoiceValidationFinding {
    id: string;
    ruleId: string;
    severity: ValidationSeverity;
    field: string;
    message: string;
    expected?: string;
    actual?: string;
}

export interface EInvoiceMathAudit {
    sumOfLineNet: number;
    allowanceTotalAmount: number;
    chargeTotalAmount: number;
    taxExclusiveAmount: number;
    lineSumDelta: number;
    sumOfVatBreakdown: number;
    taxTotalAmount: number;
    vatSumDelta: number;
    taxInclusiveAmount: number;
    inclusiveDelta: number;
    prepaidAmount: number;
    payableAmount: number;
    payableDelta: number;
    isMathematicallyValid: boolean;
}

export interface ParsedEInvoice {
    sourceFileName: string;
    extractedFromPdf: boolean;
    standard: EInvoiceStandard;
    standardLabel: string;
    profileId: string;
    customizationId: string;
    documentTypeCode: string;
    documentTypeLabel: string;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    currencyCode: string;
    buyerReference: string; // Leitweg-ID / PO Ref
    orderReference: string;
    note: string;
    seller: EInvoiceParty;
    buyer: EInvoiceParty;
    lines: EInvoiceLineItem[];
    vatBreakdown: EInvoiceVatBreakdown[];
    payment: EInvoicePaymentInfo;
    attachments: EInvoiceAttachment[];
    zatcaQr: ZatcaQrDecodedData | null;
    mathAudit: EInvoiceMathAudit;
    findings: EInvoiceValidationFinding[];
    complianceScore: number; // 0 - 100
    isValid: boolean;
    rawXml: string;
}

export type SampleEInvoiceId = 'de_xrechnung_ubl' | 'eu_facturx_cii' | 'sa_zatca_phase2';

// ============================================================================
// 2. CODE LISTS & INTEGER-CENT UTILITIES
// ============================================================================

export const MAX_EINVOICE_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_EINVOICE_BATCH = 50;
export const MAX_XML_CHARS = 15_000_000; // 15M chars guardrail
export const MAX_XML_NODES = 100_000; // XML node bomb guardrail
export const MAX_DECOMPRESSED_XML_BYTES = 15 * 1024 * 1024; // 15 MB zip-bomb cap
export const MAX_ZATCA_QR_BASE64_LENGTH = 16_384; // 16 KB standalone ZATCA QR cap

const UNIT_CODE_LABELS: Record<string, string> = {
    C62: 'Unit / Piece',
    H87: 'Piece',
    EA: 'Each',
    HUR: 'Hour',
    DAY: 'Day',
    MON: 'Month',
    KGM: 'Kilogram',
    GRM: 'Gram',
    LTR: 'Liter',
    MTR: 'Meter',
    MTK: 'Sq. Meter',
    KMT: 'Kilometer',
    SET: 'Set',
    BX: 'Box',
    PK: 'Pack',
    XPP: 'Piece',
    LS: 'Lump Sum',
    E48: 'Service Unit',
};

const VAT_CATEGORY_LABELS: Record<string, string> = {
    S: 'Standard Rate',
    Z: 'Zero-Rated',
    E: 'Exempt from Tax',
    AE: 'VAT Reverse Charge',
    K: 'Intra-Community Supply (EU)',
    G: 'Free Export (Outside EU)',
    O: 'Not Subject to VAT',
    L: 'Canary Islands IGIC',
    M: 'Ceuta & Melilla IPSI',
};

const DOC_TYPE_LABELS: Record<string, string> = {
    '380': 'Commercial Invoice',
    '381': 'Credit Note',
    '383': 'Debit Note',
    '384': 'Corrected Invoice',
    '386': 'Prepayment Invoice',
    '388': 'Tax Invoice',
    '389': 'Self-Billed Invoice',
    '751': 'Invoice Information',
};

const PAYMENT_MEANS_LABELS: Record<string, string> = {
    '10': 'Cash',
    '30': 'Credit Transfer',
    '31': 'Debit Transfer',
    '42': 'Bank Account Payment',
    '48': 'Bank Card',
    '49': 'Direct Debit',
    '58': 'SEPA Credit Transfer',
    '59': 'SEPA Direct Debit',
};

export function toCents(n: number): number {
    return Math.round(n * 100);
}

export function fromCents(c: number): number {
    return Math.round(c) / 100;
}

export function translateUnitCode(code: string): string {
    const k = code.trim().toUpperCase();
    return UNIT_CODE_LABELS[k] || k || 'Unit';
}

export function translateVatCategory(code: string): string {
    const k = code.trim().toUpperCase();
    return VAT_CATEGORY_LABELS[k] || k || 'Standard';
}

/**
 * CWE-1236 Spreadsheet Formula Injection Defense
 */
export function sanitizeSpreadsheetCell(val: string): string {
    const trimmed = String(val ?? '').trim();
    if (!trimmed) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(trimmed)) return trimmed;
    if (/^[=+\-@\t\r]/.test(trimmed)) return "'" + trimmed;
    return trimmed;
}

export function sanitizeDownloadFilename(rawName: string, fallback = 'e_invoice_attachment.bin'): string {
    const base = (rawName || '')
        .replace(/[\\/]+/g, '_')
        .replace(/[\x00-\x1f\x7f<>:"|?*]+/g, '_')
        .replace(/^\.+/, '')
        .trim();
    if (!base) return fallback;
    return base.slice(0, 120);
}

export function buildAuditSummaryText(inv: ParsedEInvoice): string {
    const errors = inv.findings.filter((f) => f.severity === 'error');
    const warnings = inv.findings.filter((f) => f.severity === 'warning');
    const infos = inv.findings.filter((f) => f.severity === 'info');
    const lines: string[] = [
        `E-Invoice Compliance Audit Summary`,
        `Invoice: ${inv.invoiceNumber || '(Untitled)'} (${inv.documentTypeLabel})`,
        `Standard: ${inv.standardLabel}`,
        `Status: ${inv.isValid ? 'VALID' : 'ERRORS FOUND'} | Score: ${inv.complianceScore}/100`,
        `Totals: Net ${inv.currencyCode} ${inv.mathAudit.taxExclusiveAmount.toFixed(2)} | VAT ${inv.currencyCode} ${inv.mathAudit.taxTotalAmount.toFixed(2)} | Gross ${inv.currencyCode} ${inv.mathAudit.taxInclusiveAmount.toFixed(2)} | Payable ${inv.currencyCode} ${inv.mathAudit.payableAmount.toFixed(2)}`,
        `Findings: ${errors.length} error(s), ${warnings.length} warning(s), ${infos.length} info`,
    ];
    if (inv.findings.length === 0) {
        lines.push('All EN 16931, arithmetic, VAT, IBAN, and regional profile checks passed.');
    } else {
        for (const f of inv.findings) {
            lines.push(`- [${f.severity.toUpperCase()}] ${f.ruleId} (${f.field}): ${f.message}`);
        }
    }
    return lines.join('\n');
}

/**
 * ISO 13616 IBAN Mod-97 Checksum Validator (89 countries).
 */
export function validateIbanMod97(rawIban: string): boolean {
    const clean = rawIban.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean)) return false;
    const rearranged = clean.slice(4) + clean.slice(0, 4);
    let numericStr = '';
    for (let i = 0; i < rearranged.length; i++) {
        const code = rearranged.charCodeAt(i);
        if (code >= 65 && code <= 90) {
            numericStr += String(code - 55);
        } else {
            numericStr += rearranged[i];
        }
    }
    let remainder = 0;
    for (let i = 0; i < numericStr.length; i++) {
        remainder = (remainder * 10 + (numericStr.charCodeAt(i) - 48)) % 97;
    }
    return remainder === 1;
}

/**
 * Pretty-prints minified or unformatted XML into clean 2-space indented lines
 * so line-by-line search works even on 1-line SAP/Peppol/ZATCA XML payloads.
 */
export function formatXmlPretty(rawXml: string): string {
    const trimmed = String(rawXml ?? '').trim();
    if (!trimmed) return '';
    // Split between adjacent tags, preserving inline leaf text (<Tag>value</Tag>)
    const normalized = trimmed.replace(/>\s*</g, '>\n<');
    const rawLines = normalized.split(/\r?\n/);
    const out: string[] = [];
    let indent = 0;

    for (const rawLine of rawLines) {
        const line = rawLine.trim();
        if (!line) continue;
        const isClosing = /^<\/[^>]+>$/.test(line);
        const isSelfClosing = /\/>$/.test(line);
        const isDeclOrComment = /^<\?|^<!/.test(line);
        const isInlineLeaf = /^<[^/!?][^>]*>[^<]*<\/[^>]+>$/.test(line);

        if (isClosing) {
            indent = Math.max(0, indent - 1);
        }
        out.push('  '.repeat(indent) + line);
        if (!isClosing && !isSelfClosing && !isDeclOrComment && !isInlineLeaf && /^<[^/!?]/.test(line)) {
            indent++;
        }
    }
    return out.join('\n');
}

// ============================================================================
// 3. PURE-TS LIGHTWEIGHT XML TREE PARSER (BROWSER + NODE COMPATIBLE)
// ============================================================================

export interface XmlNode {
    tag: string;
    rawTag: string;
    attrs: Record<string, string>;
    text: string;
    children: XmlNode[];
}

function safeFromCodePoint(cp: number, fallback: string): string {
    if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return fallback;
    try {
        return String.fromCodePoint(cp);
    } catch {
        return fallback;
    }
}

function decodeXmlEntities(s: string): string {
    return s
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (m, d) => safeFromCodePoint(parseInt(d, 10), m))
        .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => safeFromCodePoint(parseInt(h, 16), m))
        .replace(/&amp;/g, '&');
}

function localName(rawTag: string): string {
    const idx = rawTag.indexOf(':');
    return idx >= 0 ? rawTag.slice(idx + 1) : rawTag;
}

export function parseXmlTree(xmlInput: string): XmlNode | null {
    if (!xmlInput || !xmlInput.trim() || xmlInput.length > MAX_XML_CHARS) return null;
    const cleaned = xmlInput
        .replace(/^\uFEFF/, '')
        .replace(/<\?[\s\S]*?\?>/g, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<!DOCTYPE[\s\S]*?>/gi, '');

    const stack: XmlNode[] = [];
    let root: XmlNode | null = null;
    let nodeCount = 0;
    const tokenRegex = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
    let match: RegExpExecArray | null;

    while ((match = tokenRegex.exec(cleaned)) !== null) {
        if (match[1] !== undefined) {
            if (stack.length > 0) stack[stack.length - 1].text += match[1];
            continue;
        }
        if (match[6] !== undefined) {
            if (stack.length > 0) stack[stack.length - 1].text += decodeXmlEntities(match[6]);
            continue;
        }

        const isClose = match[2] === '/';
        const rawTag = match[3];
        const attrStr = match[4] || '';
        const isSelfClose = match[5] === '/';

        if (isClose) {
            for (let i = stack.length - 1; i >= 0; i--) {
                if (stack[i].rawTag === rawTag || stack[i].tag === localName(rawTag)) {
                    stack.length = i;
                    break;
                }
            }
            continue;
        }

        nodeCount += 1;
        if (nodeCount > MAX_XML_NODES) {
            return null;
        }

        const attrs: Record<string, string> = {};
        const attrRegex = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let am: RegExpExecArray | null;
        while ((am = attrRegex.exec(attrStr)) !== null) {
            attrs[localName(am[1])] = decodeXmlEntities(am[2] ?? am[3] ?? '');
        }

        const node: XmlNode = {
            tag: localName(rawTag),
            rawTag,
            attrs,
            text: '',
            children: [],
        };

        if (stack.length === 0) {
            root = node;
        } else {
            stack[stack.length - 1].children.push(node);
        }

        if (!isSelfClose) {
            stack.push(node);
        }
    }

    return root;
}

function findChild(node: XmlNode | null | undefined, tag: string): XmlNode | null {
    if (!node) return null;
    for (const ch of node.children) {
        if (ch.tag === tag) return ch;
    }
    return null;
}

function findChildren(node: XmlNode | null | undefined, tag: string): XmlNode[] {
    if (!node) return [];
    return node.children.filter((ch) => ch.tag === tag);
}

function findPath(node: XmlNode | null | undefined, path: string[]): XmlNode | null {
    let cur: XmlNode | null = node ?? null;
    for (const seg of path) {
        cur = findChild(cur, seg);
        if (!cur) return null;
    }
    return cur;
}

function textAt(node: XmlNode | null | undefined, path: string[]): string {
    const target = findPath(node, path);
    return target ? target.text.trim() : '';
}

function numAt(node: XmlNode | null | undefined, path: string[]): number {
    const raw = textAt(node, path).replace(/,/g, '');
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
}

function formatCiiDate(raw: string): string {
    const s = raw.trim();
    if (/^\d{8}$/.test(s)) {
        return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    }
    return s;
}

function isValidIsoDate(s: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// ============================================================================
// 4. ZATCA PHASE 1 & PHASE 2 BASE64 TLV QR DECODER (TAGS 1–9)
// ============================================================================

function base64ToBytes(b64: string): Uint8Array {
    const clean = b64.replace(/\s+/g, '');
    if (typeof Buffer !== 'undefined') {
        return new Uint8Array(Buffer.from(clean, 'base64'));
    }
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
    if (typeof Buffer !== 'undefined') {
        return Buffer.from(bytes).toString('base64');
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

export function decodeZatcaQrBase64(rawBase64: string): ZatcaQrDecodedData | null {
    const trimmed = String(rawBase64 ?? '').trim();
    if (!trimmed || trimmed.length > MAX_ZATCA_QR_BASE64_LENGTH) return null;
    try {
        const bytes = base64ToBytes(trimmed);
        if (bytes.length < 10) return null;

        const decoder = new TextDecoder('utf-8');
        const tags = new Map<number, Uint8Array>();
        let offset = 0;

        while (offset + 2 <= bytes.length) {
            const tag = bytes[offset];
            const len = bytes[offset + 1];
            offset += 2;
            if (offset + len > bytes.length) break;
            tags.set(tag, bytes.slice(offset, offset + len));
            offset += len;
        }

        if (!tags.has(1) || !tags.has(2)) return null;

        const sellerName = decoder.decode(tags.get(1)!);
        const vatNumber = decoder.decode(tags.get(2)!);
        const timestamp = tags.has(3) ? decoder.decode(tags.get(3)!) : '';
        const invoiceTotal = tags.has(4) ? decoder.decode(tags.get(4)!) : '';
        const vatTotal = tags.has(5) ? decoder.decode(tags.get(5)!) : '';
        const xmlHash = tags.has(6) ? decoder.decode(tags.get(6)!) : undefined;
        const ecdsaSignature = tags.has(7) ? decoder.decode(tags.get(7)!) : undefined;
        const publicKey = tags.has(8) ? bytesToBase64(tags.get(8)!) : undefined;
        const zatcaStamp = tags.has(9) ? bytesToBase64(tags.get(9)!) : undefined;

        const isPhase2 = Boolean(xmlHash || ecdsaSignature || publicKey);
        const isValidVat15 = /^3\d{13}3$/.test(vatNumber.trim());

        return {
            rawBase64: rawBase64.trim(),
            phase: isPhase2 ? 'Phase 2' : 'Phase 1',
            sellerName,
            vatNumber,
            timestamp,
            invoiceTotal,
            vatTotal,
            xmlHash,
            ecdsaSignature,
            publicKey,
            zatcaStamp,
            isValidVat15,
            matchesXmlTotals: null,
        };
    } catch {
        return null;
    }
}

export function encodeZatcaQrBase64(fields: Array<{ tag: number; value: string }>): string {
    const enc = new TextEncoder();
    const chunks: number[] = [];
    for (const f of fields) {
        const valBytes = enc.encode(f.value);
        chunks.push(f.tag & 0xff, valBytes.length & 0xff, ...valBytes);
    }
    return bytesToBase64(new Uint8Array(chunks));
}

// ============================================================================
// 5. HYBRID PDF/A-3 (ZUGFeRD / Factur-X) EMBEDDED XML EXTRACTOR
//    Supports /AF Associated Files, /Names flat & /Kids trees, + Raw Fallback
// ============================================================================

async function inflateStreamWithCap(
    rawBytes: Uint8Array,
    maxBytes: number
): Promise<Uint8Array | 'EXCEEDED_CAP' | null> {
    try {
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        const reader = ds.readable.getReader();

        const copy = new Uint8Array(rawBytes.byteLength);
        copy.set(rawBytes);

        // Start writing and reading concurrently to prevent WHATWG TransformStream backpressure deadlock
        const writePromise = writer
            .write(copy)
            .then(() => writer.close())
            .catch(() => {
                // Ignore write errors if reader aborted due to size cap
            });

        const chunks: Uint8Array[] = [];
        let totalLength = 0;

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!value) continue;
            totalLength += value.byteLength;
            if (totalLength > maxBytes) {
                await reader.cancel().catch(() => { });
                await writer.abort().catch(() => { });
                await writePromise;
                return 'EXCEEDED_CAP';
            }
            chunks.push(value);
        }

        await writePromise;

        const out = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            out.set(chunk, offset);
            offset += chunk.byteLength;
        }
        return out;
    } catch {
        return null;
    }
}

async function tryDecodeFileSpec(
    pdfLib: PdfLibModule,
    specObj: PDFDict | undefined,
    fallbackName: string,
    decoder: TextDecoder
): Promise<{ xml: string; embeddedFileName: string } | null> {
    if (!specObj) return null;
    const { PDFName, PDFDict, PDFStream, PDFRawStream, PDFHexString, PDFString } = pdfLib;
    let fileName = fallbackName;
    const ufObj = specObj.get(PDFName.of('UF')) || specObj.get(PDFName.of('F'));
    if (ufObj instanceof PDFString || ufObj instanceof PDFHexString) {
        fileName = ufObj.decodeText();
    }
    const efDict = specObj.lookupMaybe(PDFName.of('EF'), PDFDict);
    if (!efDict) return null;
    const streamObj = efDict.lookup(PDFName.of('UF')) || efDict.lookup(PDFName.of('F'));
    if (!(streamObj instanceof PDFRawStream || streamObj instanceof PDFStream)) return null;

    let rawBytes =
        streamObj instanceof PDFRawStream
            ? streamObj.contents
            : (streamObj as unknown as { contents: Uint8Array }).contents;
    const filterObj = streamObj instanceof PDFRawStream ? streamObj.dict.get(PDFName.of('Filter')) : undefined;
    const filterStr = filterObj ? filterObj.toString() : '';

    if (filterStr.includes('FlateDecode') && typeof DecompressionStream !== 'undefined') {
        const inflated = await inflateStreamWithCap(rawBytes, MAX_DECOMPRESSED_XML_BYTES);
        if (inflated === 'EXCEEDED_CAP') {
            return null;
        }
        if (inflated) {
            rawBytes = inflated;
        }
    }

    const text = decoder.decode(rawBytes);
    if (
        text.includes('<Invoice') ||
        text.includes(':Invoice') ||
        text.includes('CrossIndustryInvoice') ||
        text.includes('CreditNote')
    ) {
        return { xml: text, embeddedFileName: fileName };
    }
    return null;
}

async function walkNameTree(
    pdfLib: PdfLibModule,
    treeDict: PDFDict,
    decoder: TextDecoder,
    depth = 0
): Promise<{ xml: string; embeddedFileName: string } | null> {
    if (depth > 8) return null;
    const { PDFName, PDFDict, PDFArray, PDFHexString, PDFString } = pdfLib;

    // 1. Flat /Names leaf array
    const namesArray = treeDict.lookupMaybe(PDFName.of('Names'), PDFArray);
    if (namesArray) {
        for (let i = 0; i < namesArray.size(); i += 2) {
            const nameObj = namesArray.get(i);
            const specObj = namesArray.lookupMaybe(i + 1, PDFDict);
            let fileName = 'embedded.xml';
            if (nameObj instanceof PDFString || nameObj instanceof PDFHexString) {
                fileName = nameObj.decodeText();
            }
            const found = await tryDecodeFileSpec(pdfLib, specObj, fileName, decoder);
            if (found) return found;
        }
    }

    // 2. Recursive /Kids intermediate nodes (common in SAP, DATEV, Mustangproject PDF/A-3)
    const kidsArray = treeDict.lookupMaybe(PDFName.of('Kids'), PDFArray);
    if (kidsArray) {
        for (let i = 0; i < kidsArray.size(); i++) {
            const kidDict = kidsArray.lookupMaybe(i, PDFDict);
            if (kidDict) {
                const found = await walkNameTree(pdfLib, kidDict, decoder, depth + 1);
                if (found) return found;
            }
        }
    }
    return null;
}

export async function extractEmbeddedXmlFromPdf(pdfBytes: Uint8Array): Promise<{
    xml: string;
    embeddedFileName: string;
} | null> {
    const decoder = new TextDecoder('utf-8', { fatal: false });

    try {
        const pdfLib = await import('pdf-lib');
        const { PDFDocument, PDFName, PDFDict, PDFArray } = pdfLib;
        const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

        // Path A: PDF/A-3 Catalog /AF (Associated Files — mandatory in ZUGFeRD / Factur-X)
        const afArray = pdfDoc.catalog.lookupMaybe(PDFName.of('AF'), PDFArray);
        if (afArray) {
            for (let i = 0; i < afArray.size(); i++) {
                const specObj = afArray.lookupMaybe(i, PDFDict);
                const found = await tryDecodeFileSpec(pdfLib, specObj, 'factur-x.xml', decoder);
                if (found) return found;
            }
        }

        // Path B: Catalog /Names -> /EmbeddedFiles (supports both flat /Names & nested /Kids)
        const names = pdfDoc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
        if (names) {
            const embeddedFiles = names.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
            if (embeddedFiles) {
                const found = await walkNameTree(pdfLib, embeddedFiles, decoder);
                if (found) return found;
            }
        }
    } catch {
        // Fall through to raw byte scan
    }

    // Path C: Fallback scan of raw PDF bytes using 1:1 Latin-1 offsets, decoded as UTF-8
    try {
        const latin = new TextDecoder('latin1').decode(pdfBytes);
        const startMatch = latin.match(/<\?xml[\s\S]*?<(?:[a-z0-9]+:)?(?:Invoice|CreditNote|CrossIndustryInvoice)\b/i);
        if (startMatch && startMatch.index !== undefined) {
            const startOffset = startMatch.index;
            const sub = latin.slice(startOffset);
            const endMatch = sub.match(/<\/(?:[a-z0-9]+:)?(?:Invoice|CreditNote|CrossIndustryInvoice)>/i);
            if (endMatch && endMatch.index !== undefined) {
                const endOffset = startOffset + endMatch.index + endMatch[0].length;
                const xmlSlice = decoder.decode(pdfBytes.subarray(startOffset, endOffset));
                return {
                    xml: xmlSlice,
                    embeddedFileName: 'factur-x.xml',
                };
            }
        }
    } catch {
        return null;
    }

    return null;
}

// ============================================================================
// 6. UBL 2.1 & UN/CEFACT CII PARSERS + 25-RULE EN 16931 / PEPPOL / ZATCA AUDITOR
// ============================================================================

function parseUblParty(partyNode: XmlNode | null): EInvoiceParty {
    const party = findChild(partyNode, 'Party') || partyNode;
    const legalName = textAt(party, ['PartyLegalEntity', 'RegistrationName']);
    const tradeName = textAt(party, ['PartyName', 'Name']);
    const vatId = textAt(party, ['PartyTaxScheme', 'CompanyID']);
    const endpointId = textAt(party, ['EndpointID']);
    const addr = findChild(party, 'PostalAddress');
    return {
        name: legalName || tradeName || '',
        vatId,
        taxNumber: textAt(party, ['PartyIdentification', 'ID']),
        endpointId,
        street: textAt(addr, ['StreetName']),
        city: textAt(addr, ['CityName']),
        postalCode: textAt(addr, ['PostalZone']),
        countryCode: textAt(addr, ['Country', 'IdentificationCode']),
        email: textAt(party, ['Contact', 'ElectronicMail']),
    };
}

function parseCiiParty(partyNode: XmlNode | null): EInvoiceParty {
    const addr = findChild(partyNode, 'PostalTradeAddress');
    const taxRegs = findChildren(partyNode, 'SpecifiedTaxRegistration');
    let vatId = '';
    let taxNumber = '';
    for (const tr of taxRegs) {
        const idNode = findChild(tr, 'ID');
        const scheme = (idNode?.attrs.schemeID || '').toUpperCase();
        const val = idNode?.text.trim() || '';
        if (scheme === 'VA' || (!vatId && /^[A-Z]{2}/.test(val))) vatId = val;
        else if (scheme === 'FC' || !taxNumber) taxNumber = val;
    }
    return {
        name: textAt(partyNode, ['Name']),
        vatId,
        taxNumber,
        endpointId: textAt(partyNode, ['URIUniversalCommunication', 'URIID']),
        street: textAt(addr, ['LineOne']),
        city: textAt(addr, ['CityName']),
        postalCode: textAt(addr, ['PostcodeCode']),
        countryCode: textAt(addr, ['CountryID']),
        email: textAt(partyNode, ['DefinedTradeContact', 'EmailURIUniversalCommunication', 'URIID']),
    };
}

function detectStandard(rootTag: string, customizationId: string, profileId: string, rawXml: string): {
    standard: EInvoiceStandard;
    label: string;
} {
    const low = `${customizationId} ${profileId}`.toLowerCase();
    if (rootTag === 'Invoice' || rootTag === 'CreditNote') {
        if (low.includes('xrechnung')) return { standard: 'UBL_XRECHNUNG', label: 'XRechnung (UBL 2.1)' };
        if (
            low.includes('zatca') ||
            (rawXml.includes('urn:oasis:names:specification:ubl:schema:xsd:Invoice-2') &&
                (rawXml.includes('reporting:1.0') || rawXml.includes('ZATCA') || rawXml.includes('<cbc:ID>QR</cbc:ID>')))
        ) {
            return { standard: 'UBL_ZATCA_PHASE2', label: 'Saudi ZATCA Phase 2 (UBL 2.1)' };
        }
        if (low.includes('peppol') || low.includes('en16931')) {
            return { standard: 'UBL_PEPPOL_BIS3', label: 'Peppol BIS Billing 3.0 (UBL 2.1)' };
        }
        return { standard: 'UBL_GENERIC', label: 'OASIS UBL 2.1 XML' };
    }
    if (rootTag === 'CrossIndustryInvoice') {
        if (low.includes('xrechnung')) return { standard: 'CII_XRECHNUNG', label: 'XRechnung (UN/CEFACT CII)' };
        if (low.includes('factur-x') || low.includes('zugferd') || low.includes('en16931')) {
            return { standard: 'CII_ZUGFERD_FACTURX', label: 'ZUGFeRD / Factur-X (UN/CEFACT CII)' };
        }
        return { standard: 'CII_GENERIC', label: 'UN/CEFACT CII XML' };
    }
    return { standard: 'UNKNOWN', label: 'Unrecognized XML Format' };
}

export function parseEInvoiceXml(
    rawXml: string,
    sourceFileName = 'invoice.xml',
    extractedFromPdf = false
): ParsedEInvoice {
    const root = parseXmlTree(rawXml);
    if (!root || !['Invoice', 'CreditNote', 'CrossIndustryInvoice'].includes(root.tag)) {
        throw new Error(
            `Unsupported XML root element "${root?.tag || 'none'}". Expected UBL 2.1 (Invoice / CreditNote) or UN/CEFACT CII (CrossIndustryInvoice).`
        );
    }

    let customizationId = '';
    let profileId = '';
    let documentTypeCode = '380';
    let invoiceNumber = '';
    let issueDate = '';
    let dueDate = '';
    let currencyCode = 'EUR';
    let buyerReference = '';
    let orderReference = '';
    let note = '';
    let seller: EInvoiceParty;
    let buyer: EInvoiceParty;
    const lines: EInvoiceLineItem[] = [];
    const vatBreakdown: EInvoiceVatBreakdown[] = [];
    let payment: EInvoicePaymentInfo = {
        meansCode: '',
        meansLabel: '',
        iban: '',
        ibanValid: null,
        bic: '',
        accountName: '',
        paymentReference: '',
        paymentTerms: '',
    };
    const attachments: EInvoiceAttachment[] = [];
    let zatcaQr: ZatcaQrDecodedData | null = null;

    let taxExclusiveAmount = 0;
    let allowanceTotalAmount = 0;
    let chargeTotalAmount = 0;
    let taxInclusiveAmount = 0;
    let taxTotalAmount = 0;
    let prepaidAmount = 0;
    let payableAmount = 0;

    if (root.tag === 'Invoice' || root.tag === 'CreditNote') {
        customizationId = textAt(root, ['CustomizationID']);
        profileId = textAt(root, ['ProfileID']);
        documentTypeCode = textAt(root, ['InvoiceTypeCode']) || textAt(root, ['CreditNoteTypeCode']) || (root.tag === 'CreditNote' ? '381' : '380');
        invoiceNumber = textAt(root, ['ID']);
        issueDate = textAt(root, ['IssueDate']);
        dueDate = textAt(root, ['DueDate']) || textAt(root, ['PaymentMeans', 'PaymentDueDate']);
        currencyCode = textAt(root, ['DocumentCurrencyCode']) || 'EUR';
        buyerReference = textAt(root, ['BuyerReference']);
        orderReference = textAt(root, ['OrderReference', 'ID']);
        note = textAt(root, ['Note']);

        seller = parseUblParty(findChild(root, 'AccountingSupplierParty'));
        buyer = parseUblParty(findChild(root, 'AccountingCustomerParty'));

        const lineNodes = [...findChildren(root, 'InvoiceLine'), ...findChildren(root, 'CreditNoteLine')];
        for (const ln of lineNodes) {
            const qtyNode = findChild(ln, 'InvoicedQuantity') || findChild(ln, 'CreditedQuantity');
            const unitCode = qtyNode?.attrs.unitCode || 'C62';
            const quantity = Number((qtyNode?.text || '0').trim()) || 0;
            const lineNetAmount = numAt(ln, ['LineExtensionAmount']);
            const unitPrice = numAt(ln, ['Price', 'PriceAmount']);
            const baseQuantity = numAt(ln, ['Price', 'BaseQuantity']) || 1;
            let lineAllowanceChargeNet = 0;
            for (const ac of findChildren(ln, 'AllowanceCharge')) {
                const isCharge = textAt(ac, ['ChargeIndicator']).toLowerCase() === 'true';
                const amt = numAt(ac, ['Amount']);
                lineAllowanceChargeNet += isCharge ? amt : -amt;
            }
            const itemNode = findChild(ln, 'Item');
            const taxCat = findChild(itemNode, 'ClassifiedTaxCategory');
            const vatCatCode = textAt(taxCat, ['ID']) || 'S';
            const vatRate = numAt(taxCat, ['Percent']);

            lines.push({
                id: textAt(ln, ['ID']) || String(lines.length + 1),
                name: textAt(itemNode, ['Name']),
                description: textAt(itemNode, ['Description']),
                quantity,
                unitCode,
                unitLabel: translateUnitCode(unitCode),
                unitPrice,
                baseQuantity,
                lineAllowanceChargeNet,
                lineNetAmount,
                vatCategoryCode: vatCatCode,
                vatCategoryLabel: translateVatCategory(vatCatCode),
                vatRate,
            });
        }

        const taxTotals = findChildren(root, 'TaxTotal');
        const taxTotalNode =
            taxTotals.find((t) => findChildren(t, 'TaxSubtotal').length > 0) ||
            taxTotals.find((t) => findChild(t, 'TaxAmount')?.attrs.currencyID === currencyCode) ||
            taxTotals[0] ||
            null;
        taxTotalAmount = numAt(taxTotalNode, ['TaxAmount']);
        for (const sub of findChildren(taxTotalNode, 'TaxSubtotal')) {
            const catNode = findChild(sub, 'TaxCategory');
            const catCode = textAt(catNode, ['ID']) || 'S';
            vatBreakdown.push({
                categoryCode: catCode,
                categoryLabel: translateVatCategory(catCode),
                rate: numAt(catNode, ['Percent']),
                taxableAmount: numAt(sub, ['TaxableAmount']),
                taxAmount: numAt(sub, ['TaxAmount']),
                exemptionReason: textAt(catNode, ['TaxExemptionReason']),
            });
        }

        const lmt = findChild(root, 'LegalMonetaryTotal');
        allowanceTotalAmount = numAt(lmt, ['AllowanceTotalAmount']);
        chargeTotalAmount = numAt(lmt, ['ChargeTotalAmount']);
        const rawTaxExclusive = textAt(lmt, ['TaxExclusiveAmount']);
        taxExclusiveAmount = rawTaxExclusive !== '' ? numAt(lmt, ['TaxExclusiveAmount']) : numAt(lmt, ['LineExtensionAmount']);
        taxInclusiveAmount = numAt(lmt, ['TaxInclusiveAmount']);
        prepaidAmount = numAt(lmt, ['PrepaidAmount']);
        payableAmount = numAt(lmt, ['PayableAmount']);

        const pm = findChild(root, 'PaymentMeans');
        const pmCode = textAt(pm, ['PaymentMeansCode']);
        const iban = textAt(pm, ['PayeeFinancialAccount', 'ID']);
        payment = {
            meansCode: pmCode,
            meansLabel: PAYMENT_MEANS_LABELS[pmCode] || pmCode || 'Bank Transfer',
            iban,
            ibanValid: iban ? validateIbanMod97(iban) : null,
            bic: textAt(pm, ['PayeeFinancialAccount', 'FinancialInstitutionBranch', 'ID']),
            accountName: textAt(pm, ['PayeeFinancialAccount', 'Name']),
            paymentReference: textAt(pm, ['PaymentID']),
            paymentTerms: textAt(root, ['PaymentTerms', 'Note']),
        };

        for (const docRef of findChildren(root, 'AdditionalDocumentReference')) {
            const docId = textAt(docRef, ['ID']);
            const binNode = findPath(docRef, ['Attachment', 'EmbeddedDocumentBinaryObject']);
            if (!binNode || !binNode.text.trim()) continue;
            const b64 = binNode.text.trim();

            if (docId.toUpperCase() === 'QR') {
                const decoded = decodeZatcaQrBase64(b64);
                if (decoded) {
                    const qrTot = Number(decoded.invoiceTotal);
                    const qrVat = Number(decoded.vatTotal);
                    decoded.matchesXmlTotals =
                        Number.isFinite(qrTot) &&
                        Number.isFinite(qrVat) &&
                        Math.abs(toCents(qrTot) - toCents(taxInclusiveAmount)) <= 1 &&
                        Math.abs(toCents(qrVat) - toCents(taxTotalAmount)) <= 1;
                    zatcaQr = decoded;
                }
            } else {
                attachments.push({
                    id: docId || `att_${attachments.length + 1}`,
                    fileName: binNode.attrs.filename || `${docId || 'attachment'}.bin`,
                    mimeType: binNode.attrs.mimeCode || 'application/octet-stream',
                    base64Content: b64,
                    byteLength: Math.floor((b64.length * 3) / 4),
                });
            }
        }
    } else {
        // UN/CEFACT CII (CrossIndustryInvoice — ZUGFeRD / Factur-X / XRechnung CII)
        const ctx = findChild(root, 'ExchangedDocumentContext');
        customizationId = textAt(ctx, ['GuidelineSpecifiedDocumentContextParameter', 'ID']);
        profileId = textAt(ctx, ['BusinessProcessSpecifiedDocumentContextParameter', 'ID']);

        const doc = findChild(root, 'ExchangedDocument');
        invoiceNumber = textAt(doc, ['ID']);
        documentTypeCode = textAt(doc, ['TypeCode']) || '380';
        issueDate = formatCiiDate(textAt(doc, ['IssueDateTime', 'DateTimeString']));
        note = textAt(doc, ['IncludedNote', 'Content']);

        const txn = findChild(root, 'SupplyChainTradeTransaction');
        const agr = findChild(txn, 'ApplicableHeaderTradeAgreement');
        buyerReference = textAt(agr, ['BuyerReference']);
        orderReference = textAt(agr, ['BuyerOrderReferencedDocument', 'IssuerAssignedID']);
        seller = parseCiiParty(findChild(agr, 'SellerTradeParty'));
        buyer = parseCiiParty(findChild(agr, 'BuyerTradeParty'));

        // CII Embedded Attachments (AdditionalReferencedDocument -> AttachmentBinaryObject)
        for (const docRef of findChildren(agr, 'AdditionalReferencedDocument')) {
            const docId = textAt(docRef, ['IssuerAssignedID']);
            const binNode = findChild(docRef, 'AttachmentBinaryObject');
            if (!binNode || !binNode.text.trim()) continue;
            const b64 = binNode.text.trim();
            attachments.push({
                id: docId || `cii_att_${attachments.length + 1}`,
                fileName: binNode.attrs.filename || `${docId || 'attachment'}.bin`,
                mimeType: binNode.attrs.mimeCode || 'application/octet-stream',
                base64Content: b64,
                byteLength: Math.floor((b64.length * 3) / 4),
            });
        }

        const sett = findChild(txn, 'ApplicableHeaderTradeSettlement');
        currencyCode = textAt(sett, ['InvoiceCurrencyCode']) || 'EUR';

        for (const ln of findChildren(txn, 'IncludedSupplyChainTradeLineItem')) {
            const prod = findChild(ln, 'SpecifiedTradeProduct');
            const lAgr = findChild(ln, 'SpecifiedLineTradeAgreement');
            const lDel = findChild(ln, 'SpecifiedLineTradeDelivery');
            const lSet = findChild(ln, 'SpecifiedLineTradeSettlement');
            const qtyNode = findChild(lDel, 'BilledQuantity');
            const unitCode = qtyNode?.attrs.unitCode || 'C62';
            const quantity = Number((qtyNode?.text || '0').trim()) || 0;
            const unitPrice = numAt(lAgr, ['NetPriceProductTradePrice', 'ChargeAmount']);
            const baseQuantity = numAt(lAgr, ['NetPriceProductTradePrice', 'BasisQuantity']) || 1;
            let lineAllowanceChargeNet = 0;
            for (const ac of findChildren(lSet, 'SpecifiedTradeAllowanceCharge')) {
                const isCharge = textAt(ac, ['ChargeIndicator', 'Indicator']).toLowerCase() === 'true';
                const amt = numAt(ac, ['ActualAmount']);
                lineAllowanceChargeNet += isCharge ? amt : -amt;
            }
            const lineNetAmount = numAt(lSet, ['SpecifiedTradeSettlementLineMonetarySummation', 'LineTotalAmount']);
            const taxNode = findChild(lSet, 'ApplicableTradeTax');
            const vatCatCode = textAt(taxNode, ['CategoryCode']) || 'S';
            const vatRate = numAt(taxNode, ['RateApplicablePercent']);

            lines.push({
                id: textAt(ln, ['AssociatedDocumentLineDocument', 'LineID']) || String(lines.length + 1),
                name: textAt(prod, ['Name']),
                description: textAt(prod, ['Description']),
                quantity,
                unitCode,
                unitLabel: translateUnitCode(unitCode),
                unitPrice,
                baseQuantity,
                lineAllowanceChargeNet,
                lineNetAmount,
                vatCategoryCode: vatCatCode,
                vatCategoryLabel: translateVatCategory(vatCatCode),
                vatRate,
            });
        }

        for (const tax of findChildren(sett, 'ApplicableTradeTax')) {
            const catCode = textAt(tax, ['CategoryCode']) || 'S';
            vatBreakdown.push({
                categoryCode: catCode,
                categoryLabel: translateVatCategory(catCode),
                rate: numAt(tax, ['RateApplicablePercent']),
                taxableAmount: numAt(tax, ['BasisAmount']),
                taxAmount: numAt(tax, ['CalculatedAmount']),
                exemptionReason: textAt(tax, ['ExemptionReason']),
            });
        }

        const sum = findChild(sett, 'SpecifiedTradeSettlementHeaderMonetarySummation');
        allowanceTotalAmount = numAt(sum, ['AllowanceTotalAmount']);
        chargeTotalAmount = numAt(sum, ['ChargeTotalAmount']);
        const rawTaxBasis = textAt(sum, ['TaxBasisTotalAmount']);
        taxExclusiveAmount = rawTaxBasis !== '' ? numAt(sum, ['TaxBasisTotalAmount']) : numAt(sum, ['LineTotalAmount']);
        const ciiTaxNodes = findChildren(sum, 'TaxTotalAmount');
        const matchingCiiTax =
            ciiTaxNodes.find((n) => (n.attrs.currencyID || '').toUpperCase() === currencyCode.toUpperCase()) ||
            ciiTaxNodes[0] ||
            null;
        taxTotalAmount = matchingCiiTax
            ? Number((matchingCiiTax.text || '0').trim().replace(/,/g, '')) || 0
            : 0;
        taxInclusiveAmount = numAt(sum, ['GrandTotalAmount']);
        prepaidAmount = numAt(sum, ['TotalPrepaidAmount']);
        payableAmount = numAt(sum, ['DuePayableAmount']);

        const pm = findChild(sett, 'SpecifiedTradeSettlementPaymentMeans');
        const pmCode = textAt(pm, ['TypeCode']);
        const iban = textAt(pm, ['PayeePartyCreditorFinancialAccount', 'IBANID']);
        const terms = findChild(sett, 'SpecifiedTradePaymentTerms');
        dueDate = formatCiiDate(textAt(terms, ['DueDateDateTime', 'DateTimeString']));
        payment = {
            meansCode: pmCode,
            meansLabel: PAYMENT_MEANS_LABELS[pmCode] || pmCode || 'Bank Transfer',
            iban,
            ibanValid: iban ? validateIbanMod97(iban) : null,
            bic: textAt(pm, ['PayeeSpecifiedCreditorFinancialInstitution', 'BICID']),
            accountName: textAt(pm, ['PayeePartyCreditorFinancialAccount', 'AccountName']),
            paymentReference: textAt(sett, ['PaymentReference']),
            paymentTerms: textAt(terms, ['Description']),
        };
    }

    const detected = detectStandard(root.tag, customizationId, profileId, rawXml);

    // Integer-cent mathematical reconciliation (EN 16931 BR-CO-10 to BR-CO-17)
    const sumOfLineNetCents = lines.reduce((acc, l) => acc + toCents(l.lineNetAmount), 0);
    const sumOfVatCents = vatBreakdown.reduce((acc, v) => acc + toCents(v.taxAmount), 0);
    const taxExclCents = toCents(taxExclusiveAmount);
    const taxTotCents = toCents(taxTotalAmount);
    const taxInclCents = toCents(taxInclusiveAmount);
    const prepaidCents = toCents(prepaidAmount);
    const payableCents = toCents(payableAmount);

    const expectedTaxExclCents = sumOfLineNetCents - toCents(allowanceTotalAmount) + toCents(chargeTotalAmount);
    const lineSumDelta = fromCents(taxExclCents - expectedTaxExclCents);
    const vatSumDelta = vatBreakdown.length > 0 ? fromCents(taxTotCents - sumOfVatCents) : 0;
    const inclusiveDelta = fromCents(taxInclCents - (taxExclCents + taxTotCents));
    const payableDelta = fromCents(payableCents - (taxInclCents - prepaidCents));

    const isMathematicallyValid =
        Math.abs(toCents(lineSumDelta)) <= 1 &&
        Math.abs(toCents(vatSumDelta)) <= 1 &&
        Math.abs(toCents(inclusiveDelta)) <= 1 &&
        Math.abs(toCents(payableDelta)) <= 1;

    const mathAudit: EInvoiceMathAudit = {
        sumOfLineNet: fromCents(sumOfLineNetCents),
        allowanceTotalAmount: fromCents(toCents(allowanceTotalAmount)),
        chargeTotalAmount: fromCents(toCents(chargeTotalAmount)),
        taxExclusiveAmount: fromCents(taxExclCents),
        lineSumDelta,
        sumOfVatBreakdown: fromCents(sumOfVatCents),
        taxTotalAmount: fromCents(taxTotCents),
        vatSumDelta,
        taxInclusiveAmount: fromCents(taxInclCents),
        inclusiveDelta,
        prepaidAmount: fromCents(prepaidCents),
        payableAmount: fromCents(payableCents),
        payableDelta,
        isMathematicallyValid,
    };

    // 25-Rule EN 16931 / Peppol BIS 3.0 / XRechnung / ZATCA Business Rules Audit
    const findings: EInvoiceValidationFinding[] = [];
    let score = 100;
    const addFinding = (f: Omit<EInvoiceValidationFinding, 'id'>, penalty: number) => {
        findings.push({ id: `${f.ruleId}_${findings.length + 1}`, ...f });
        score -= penalty;
    };

    // 1. BR-02: Invoice Number
    if (!invoiceNumber) addFinding({ ruleId: 'BR-02', severity: 'error', field: 'BT-1 Invoice Number', message: 'Mandatory Invoice Number (BT-1) is missing.' }, 15);
    // 2. BR-03: Valid ISO Issue Date
    if (!issueDate || !isValidIsoDate(issueDate)) addFinding({ ruleId: 'BR-03', severity: 'error', field: 'BT-2 Issue Date', message: `Invalid or missing ISO Issue Date (BT-2): "${issueDate}".` }, 12);
    // 3. BR-04: Document Type Code
    if (!documentTypeCode || !/^\d{3}$/.test(documentTypeCode)) addFinding({ ruleId: 'BR-04', severity: 'warning', field: 'BT-3 Type Code', message: `Unrecognized UNTDID 1001 invoice type code "${documentTypeCode}".` }, 4);
    // 4. BR-05: ISO 4217 Currency
    if (!currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) addFinding({ ruleId: 'BR-05', severity: 'error', field: 'BT-5 Currency', message: `Invalid ISO 4217 currency code: "${currencyCode}".` }, 10);
    // 5. BR-06: Seller Name
    if (!seller.name) addFinding({ ruleId: 'BR-06', severity: 'error', field: 'BT-27 Seller Name', message: 'Seller legal/trading name (BT-27) is missing.' }, 12);
    // 6. BR-07: Buyer Name
    if (!buyer.name) addFinding({ ruleId: 'BR-07', severity: 'error', field: 'BT-44 Buyer Name', message: 'Buyer name (BT-44) is missing.' }, 12);
    // 7. BR-09: Seller Country
    if (!seller.countryCode) addFinding({ ruleId: 'BR-09', severity: 'warning', field: 'BT-40 Seller Country', message: 'Seller ISO country code is missing.' }, 5);
    // 8. BR-11: Buyer Country
    if (!buyer.countryCode) addFinding({ ruleId: 'BR-11', severity: 'warning', field: 'BT-55 Buyer Country', message: 'Buyer ISO country code is missing.' }, 5);
    // 9. BR-16: At least 1 Line Item
    if (lines.length === 0) addFinding({ ruleId: 'BR-16', severity: 'error', field: 'BG-25 Invoice Lines', message: 'An e-invoice must contain at least one invoice line item.' }, 20);

    // 10–12. Line-level checks (BR-25 Name, BR-26 Duplicate IDs, BR-CO-04 Line Math)
    const seenLineIds = new Set<string>();
    for (const ln of lines) {
        if (!ln.name.trim()) {
            addFinding({ ruleId: 'BR-25', severity: 'error', field: `Line #${ln.id}`, message: `Invoice line #${ln.id} is missing an Item Name (BT-153).` }, 8);
        }
        if (seenLineIds.has(ln.id)) {
            addFinding({ ruleId: 'BR-26', severity: 'warning', field: `Line #${ln.id}`, message: `Duplicate Invoice Line ID "${ln.id}" detected.` }, 4);
        }
        seenLineIds.add(ln.id);

        if (ln.unitPrice !== 0 && ln.quantity !== 0) {
            const bq = ln.baseQuantity && ln.baseQuantity > 0 ? ln.baseQuantity : 1;
            const acNet = ln.lineAllowanceChargeNet || 0;
            const expectedLineCents = toCents((ln.quantity * ln.unitPrice) / bq + acNet);
            const actualLineCents = toCents(ln.lineNetAmount);
            if (Math.abs(expectedLineCents - actualLineCents) > 2) {
                addFinding({
                    ruleId: 'BR-CO-04',
                    severity: 'warning',
                    field: `Line #${ln.id} Math`,
                    message: `Line #${ln.id} (${ln.name || 'Item'}) Qty × Unit Price differs from Line Net (check line-level discount/charge or rounding).`,
                    expected: fromCents(expectedLineCents).toFixed(2),
                    actual: ln.lineNetAmount.toFixed(2),
                }, 6);
            }
        }
    }

    // 13. BR-CO-09: Due Date >= Issue Date
    if (issueDate && dueDate && isValidIsoDate(issueDate) && isValidIsoDate(dueDate) && dueDate < issueDate) {
        addFinding({
            ruleId: 'BR-CO-09',
            severity: 'warning',
            field: 'BT-9 Due Date',
            message: `Payment Due Date (${dueDate}) is earlier than Invoice Issue Date (${issueDate}).`,
        }, 6);
    }

    // 14–17. Header Math Reconciliation (BR-CO-10, BR-CO-14, BR-CO-15, BR-CO-16)
    if (Math.abs(toCents(lineSumDelta)) > 1) {
        addFinding({
            ruleId: 'BR-CO-10',
            severity: 'error',
            field: 'BT-106 / BT-109 Line Sum',
            message: 'Sum of invoice line net amounts (- allowances + charges) does not match Tax Exclusive Total.',
            expected: fromCents(expectedTaxExclCents).toFixed(2),
            actual: mathAudit.taxExclusiveAmount.toFixed(2),
        }, 18);
    }
    if (Math.abs(toCents(vatSumDelta)) > 1) {
        addFinding({
            ruleId: 'BR-CO-14',
            severity: 'error',
            field: 'BT-110 Tax Total',
            message: 'Sum of VAT breakdown amounts does not equal Total Tax Amount.',
            expected: mathAudit.sumOfVatBreakdown.toFixed(2),
            actual: mathAudit.taxTotalAmount.toFixed(2),
        }, 18);
    }
    if (Math.abs(toCents(inclusiveDelta)) > 1) {
        addFinding({
            ruleId: 'BR-CO-15',
            severity: 'error',
            field: 'BT-112 Tax Inclusive Total',
            message: 'Tax Inclusive Total must equal Tax Exclusive Total + Total VAT.',
            expected: fromCents(taxExclCents + taxTotCents).toFixed(2),
            actual: mathAudit.taxInclusiveAmount.toFixed(2),
        }, 18);
    }
    if (Math.abs(toCents(payableDelta)) > 1) {
        addFinding({
            ruleId: 'BR-CO-16',
            severity: 'error',
            field: 'BT-115 Payable Amount',
            message: 'Payable Amount must equal Tax Inclusive Total minus Prepaid Amount.',
            expected: fromCents(taxInclCents - prepaidCents).toFixed(2),
            actual: mathAudit.payableAmount.toFixed(2),
        }, 15);
    }

    // 18. BR-CO-17: VAT Breakdown Rate Math (Taxable * Rate% === Tax Amount)
    let hasStandardVat = false;
    for (const v of vatBreakdown) {
        if (v.categoryCode === 'S') hasStandardVat = true;
        const expectedTaxCents = toCents((v.taxableAmount * v.rate) / 100);
        const actualTaxCents = toCents(v.taxAmount);
        if (Math.abs(expectedTaxCents - actualTaxCents) > 2) {
            addFinding({
                ruleId: 'BR-CO-17',
                severity: 'error',
                field: `VAT ${v.rate}% (${v.categoryCode})`,
                message: `VAT breakdown tax amount does not equal Taxable Amount × ${v.rate}%.`,
                expected: fromCents(expectedTaxCents).toFixed(2),
                actual: v.taxAmount.toFixed(2),
            }, 12);
        }
        // 19. BR-E-10: Exempt / Reverse Charge / Intra-EU VAT requires Exemption Reason
        if (['E', 'AE', 'K', 'G'].includes(v.categoryCode) && !v.exemptionReason.trim()) {
            addFinding({
                ruleId: 'BR-E-10',
                severity: 'warning',
                field: `BT-120 VAT (${v.categoryCode})`,
                message: `VAT category "${v.categoryCode}" (${v.categoryLabel}) should include a VAT Exemption Reason (BT-120).`,
            }, 4);
        }
    }

    // 20. BR-S-02: Standard-rated VAT requires Seller VAT ID or Tax Registration
    if (hasStandardVat && !seller.vatId && !seller.taxNumber) {
        addFinding({
            ruleId: 'BR-S-02',
            severity: 'error',
            field: 'BT-31 Seller VAT ID',
            message: 'Invoice contains Standard-rated VAT ("S") but Seller VAT ID (BT-31) / Tax Number (BT-32) is missing.',
        }, 12);
    }

    // 21. IBAN-97: Payment IBAN Mod-97
    if (payment.iban && payment.ibanValid === false) {
        addFinding({
            ruleId: 'IBAN-97',
            severity: 'error',
            field: 'BT-84 Payment IBAN',
            message: `Payment IBAN "${payment.iban}" failed ISO 13616 Mod-97 checksum validation.`,
        }, 12);
    }

    // 22. BR-DE-15: XRechnung Leitweg-ID / BuyerReference
    if ((detected.standard === 'UBL_XRECHNUNG' || detected.standard === 'CII_XRECHNUNG') && !buyerReference) {
        addFinding({
            ruleId: 'BR-DE-15',
            severity: 'warning',
            field: 'BT-10 Buyer Reference / Leitweg-ID',
            message: 'German XRechnung requires BuyerReference (BT-10 / Leitweg-ID).',
        }, 6);
    }

    // 23. PEPPOL-EN16931-R010 / R020: Electronic Address EndpointID
    if (detected.standard === 'UBL_PEPPOL_BIS3') {
        if (!seller.endpointId) {
            addFinding({ ruleId: 'PEPPOL-R020', severity: 'warning', field: 'BT-34 Seller EndpointID', message: 'Peppol BIS Billing 3.0 requires Seller electronic address (EndpointID).' }, 4);
        }
        if (!buyer.endpointId) {
            addFinding({ ruleId: 'PEPPOL-R010', severity: 'warning', field: 'BT-49 Buyer EndpointID', message: 'Peppol BIS Billing 3.0 requires Buyer electronic address (EndpointID).' }, 4);
        }
    }

    // 24–25. KSA-QR-01 / KSA-VAT-15 / KSA-QR-MATH
    if (detected.standard === 'UBL_ZATCA_PHASE2') {
        if (!zatcaQr) {
            addFinding({ ruleId: 'KSA-QR-01', severity: 'error', field: 'ZATCA QR', message: 'Missing embedded ZATCA Base64 TLV QR code.' }, 15);
        } else {
            if (!zatcaQr.isValidVat15) {
                addFinding({ ruleId: 'KSA-VAT-15', severity: 'error', field: 'ZATCA VAT ID', message: `ZATCA VAT number "${zatcaQr.vatNumber}" must be 15 digits starting and ending with 3.` }, 12);
            }
            if (zatcaQr.matchesXmlTotals === false) {
                addFinding({ ruleId: 'KSA-QR-MATH', severity: 'error', field: 'ZATCA QR Totals', message: 'QR Tag 4/5 totals do not match XML TaxInclusiveAmount / TaxAmount.' }, 15);
            }
        }
    }

    score = Math.max(0, Math.min(100, score));
    const isValid = findings.every((f) => f.severity !== 'error');

    return {
        sourceFileName,
        extractedFromPdf,
        standard: detected.standard,
        standardLabel: detected.label,
        profileId,
        customizationId,
        documentTypeCode,
        documentTypeLabel: DOC_TYPE_LABELS[documentTypeCode] || `Code ${documentTypeCode}`,
        invoiceNumber,
        issueDate,
        dueDate,
        currencyCode,
        buyerReference,
        orderReference,
        note,
        seller,
        buyer,
        lines,
        vatBreakdown,
        payment,
        attachments,
        zatcaQr,
        mathAudit,
        findings,
        complianceScore: score,
        isValid,
        rawXml,
    };
}

export async function parseEInvoiceFile(
    bytes: Uint8Array,
    fileName: string
): Promise<ParsedEInvoice> {
    if (bytes.byteLength > MAX_EINVOICE_FILE_BYTES) {
        throw new Error(`File exceeds maximum 50 MB local browser limit.`);
    }
    const isPdf =
        fileName.toLowerCase().endsWith('.pdf') ||
        (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46);

    if (isPdf) {
        const extracted = await extractEmbeddedXmlFromPdf(bytes);
        if (!extracted) {
            throw new Error(
                `No embedded ZUGFeRD / Factur-X e-invoice XML found inside "${fileName}". This appears to be a standard visual PDF rather than a hybrid PDF/A-3 e-invoice.`
            );
        }
        return parseEInvoiceXml(extracted.xml, `${fileName} (${extracted.embeddedFileName})`, true);
    }

    const xmlText = new TextDecoder('utf-8').decode(bytes);
    return parseEInvoiceXml(xmlText, fileName, false);
}

// ============================================================================
// 7. BATCH 3-SHEET EXCEL (.XLSX), RFC-4180 CSV & JSON EXPORTERS
// ============================================================================

function formatCsvRow(cells: Array<string | number | null | undefined>): string {
    return cells
        .map((c) => {
            const safe = sanitizeSpreadsheetCell(c === null || c === undefined ? '' : String(c));
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

export async function exportEInvoicesBatch(
    invoices: ParsedEInvoice[],
    format: 'xlsx' | 'csv' | 'json'
): Promise<{ fileName: string; mimeType: string; textContent?: string; binaryContent?: Uint8Array }> {
    const baseName =
        invoices.length === 1
            ? invoices[0].invoiceNumber.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'e_invoice'
            : `e_invoices_batch_${invoices.length}`;

    if (format === 'json') {
        const payload = invoices.map((inv) => ({
            sourceFileName: inv.sourceFileName,
            standard: inv.standardLabel,
            invoiceNumber: inv.invoiceNumber,
            issueDate: inv.issueDate,
            dueDate: inv.dueDate,
            currencyCode: inv.currencyCode,
            seller: inv.seller,
            buyer: inv.buyer,
            lines: inv.lines,
            vatBreakdown: inv.vatBreakdown,
            payment: inv.payment,
            zatcaQr: inv.zatcaQr,
            mathAudit: inv.mathAudit,
            complianceScore: inv.complianceScore,
            isValid: inv.isValid,
            findings: inv.findings,
        }));
        return {
            fileName: `${baseName}.json`,
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify(payload, null, 2),
        };
    }

    if (format === 'csv') {
        const header = [
            'Invoice_Number', 'Standard', 'Issue_Date', 'Due_Date', 'Seller_Name', 'Seller_VAT',
            'Buyer_Name', 'Currency', 'Line_ID', 'Item_Name', 'Quantity', 'Unit', 'Unit_Price',
            'Line_Net', 'VAT_Category', 'VAT_Rate_%', 'Invoice_Total_Incl_VAT', 'IBAN', 'Validation_Status',
        ];
        const rows: string[] = [formatCsvRow(header)];
        for (const inv of invoices) {
            if (inv.lines.length === 0) {
                rows.push(
                    formatCsvRow([
                        inv.invoiceNumber, inv.standardLabel, inv.issueDate, inv.dueDate,
                        inv.seller.name, inv.seller.vatId, inv.buyer.name, inv.currencyCode,
                        '', '', '', '', '',
                        '', '', '',
                        inv.mathAudit.taxInclusiveAmount.toFixed(2), inv.payment.iban,
                        inv.isValid ? 'VALID' : 'ERRORS',
                    ])
                );
                continue;
            }
            for (const ln of inv.lines) {
                rows.push(
                    formatCsvRow([
                        inv.invoiceNumber, inv.standardLabel, inv.issueDate, inv.dueDate,
                        inv.seller.name, inv.seller.vatId, inv.buyer.name, inv.currencyCode,
                        ln.id, ln.name, ln.quantity, ln.unitLabel, ln.unitPrice.toFixed(2),
                        ln.lineNetAmount.toFixed(2), ln.vatCategoryLabel, ln.vatRate,
                        inv.mathAudit.taxInclusiveAmount.toFixed(2), inv.payment.iban,
                        inv.isValid ? 'VALID' : 'ERRORS',
                    ])
                );
            }
        }
        return {
            fileName: `${baseName}_lines.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + rows.join('\r\n'),
        };
    }

    // Enterprise 3-Sheet Excel (.xlsx) — dynamically imported on demand (B-01)
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const regAoa: Array<Array<string | number>> = [
        [
            'Invoice Number', 'Standard', 'Type', 'Issue Date', 'Due Date',
            'Seller', 'Seller VAT', 'Buyer', 'Currency', 'Net Amount',
            'Allowances', 'Charges', 'VAT Amount', 'Gross Total', 'Payable Amount',
            'IBAN', 'IBAN Valid', 'Compliance Score', 'Status',
        ],
        ...invoices.map((inv) => [
            sanitizeSpreadsheetCell(inv.invoiceNumber),
            sanitizeSpreadsheetCell(inv.standardLabel),
            sanitizeSpreadsheetCell(inv.documentTypeLabel),
            sanitizeSpreadsheetCell(inv.issueDate),
            sanitizeSpreadsheetCell(inv.dueDate),
            sanitizeSpreadsheetCell(inv.seller.name),
            sanitizeSpreadsheetCell(inv.seller.vatId),
            sanitizeSpreadsheetCell(inv.buyer.name),
            sanitizeSpreadsheetCell(inv.currencyCode),
            inv.mathAudit.taxExclusiveAmount,
            inv.mathAudit.allowanceTotalAmount,
            inv.mathAudit.chargeTotalAmount,
            inv.mathAudit.taxTotalAmount,
            inv.mathAudit.taxInclusiveAmount,
            inv.mathAudit.payableAmount,
            sanitizeSpreadsheetCell(inv.payment.iban),
            inv.payment.ibanValid === null ? 'N/A' : inv.payment.ibanValid ? 'VALID' : 'INVALID',
            inv.complianceScore,
            inv.isValid ? 'VALID' : 'REVIEW REQUIRED',
        ]),
    ];
    const wsReg = XLSX.utils.aoa_to_sheet(regAoa);
    wsReg['!cols'] = [
        { wch: 18 }, { wch: 26 }, { wch: 18 }, { wch: 12 }, { wch: 12 },
        { wch: 26 }, { wch: 18 }, { wch: 26 }, { wch: 10 }, { wch: 14 },
        { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
        { wch: 26 }, { wch: 12 }, { wch: 14 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsReg, 'Invoices_Register');

    const linesAoa: Array<Array<string | number>> = [
        ['Invoice Number', 'Line ID', 'Item Name', 'Quantity', 'Unit', 'Unit Price', 'Line Net', 'VAT Category', 'VAT %', 'Currency'],
        ...invoices.flatMap((inv) =>
            inv.lines.map((ln) => [
                sanitizeSpreadsheetCell(inv.invoiceNumber),
                sanitizeSpreadsheetCell(ln.id),
                sanitizeSpreadsheetCell(ln.name),
                ln.quantity,
                sanitizeSpreadsheetCell(ln.unitLabel),
                ln.unitPrice,
                ln.lineNetAmount,
                sanitizeSpreadsheetCell(ln.vatCategoryLabel),
                ln.vatRate,
                sanitizeSpreadsheetCell(inv.currencyCode),
            ])
        ),
    ];
    const wsLines = XLSX.utils.aoa_to_sheet(linesAoa);
    wsLines['!cols'] = [
        { wch: 18 }, { wch: 10 }, { wch: 36 }, { wch: 10 }, { wch: 14 },
        { wch: 12 }, { wch: 14 }, { wch: 20 }, { wch: 10 }, { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, wsLines, 'All_Line_Items');

    const auditAoa: Array<Array<string | number>> = [
        ['Invoice Number', 'Rule ID', 'Severity', 'Field', 'Message'],
        ...invoices.flatMap((inv) =>
            inv.findings.length > 0
                ? inv.findings.map((f) => [
                    sanitizeSpreadsheetCell(inv.invoiceNumber),
                    sanitizeSpreadsheetCell(f.ruleId),
                    sanitizeSpreadsheetCell(f.severity.toUpperCase()),
                    sanitizeSpreadsheetCell(f.field),
                    sanitizeSpreadsheetCell(f.message),
                ])
                : [[sanitizeSpreadsheetCell(inv.invoiceNumber), 'PASS', 'INFO', 'ALL', '100% EN 16931 / Math & IBAN checks passed']]
        ),
    ];
    const wsAudit = XLSX.utils.aoa_to_sheet(auditAoa);
    wsAudit['!cols'] = [{ wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 26 }, { wch: 56 }];
    XLSX.utils.book_append_sheet(wb, wsAudit, 'Validation_Audit');

    const rawBytes = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: `${baseName}_enterprise.xlsx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawBytes),
    };
}

// ============================================================================
// 8. 3 INSTANT GLOBAL BUILT-IN SAMPLE E-INVOICES
// ============================================================================

export function buildSampleEInvoiceXml(sampleId: SampleEInvoiceId): { fileName: string; xml: string } {
    if (sampleId === 'eu_facturx_cii') {
        return {
            fileName: 'factur-x_eu_consulting_2026.xml',
            xml: `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:en16931</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>FX-2026-0418</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">20261120</udt:DateTimeString></ram:IssueDateTime>
    <ram:IncludedNote><ram:Content>Payment due within 30 days via SEPA Credit Transfer.</ram:Content></ram:IncludedNote>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>1</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>Cloud Architecture Advisory (Senior Engineer)</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>120.00</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="HUR">20</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>S</ram:CategoryCode><ram:RateApplicablePercent>20.00</ram:RateApplicablePercent></ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>2400.00</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>2</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>Security Compliance Audit Pack</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>600.00</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">1</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>S</ram:CategoryCode><ram:RateApplicablePercent>20.00</ram:RateApplicablePercent></ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>600.00</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:BuyerReference>PO-FR-9921</ram:BuyerReference>
      <ram:SellerTradeParty>
        <ram:Name>Atelier Numerique SAS</ram:Name>
        <ram:PostalTradeAddress><ram:PostcodeCode>75008</ram:PostcodeCode><ram:LineOne>42 Rue du Faubourg Saint-Honore</ram:LineOne><ram:CityName>Paris</ram:CityName><ram:CountryID>FR</ram:CountryID></ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">FR40303265045</ram:ID></ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>Nordic Commerce BV</ram:Name>
        <ram:PostalTradeAddress><ram:PostcodeCode>1017</ram:PostcodeCode><ram:LineOne>Keizersgracht 555</ram:LineOne><ram:CityName>Amsterdam</ram:CityName><ram:CountryID>NL</ram:CountryID></ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">NL854123456B01</ram:ID></ram:SpecifiedTaxRegistration>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:PaymentReference>FX-2026-0418</ram:PaymentReference>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount><ram:IBANID>FR7630006000011234567890189</ram:IBANID></ram:PayeePartyCreditorFinancialAccount>
        <ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>AGRIFRPP</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution>
      </ram:SpecifiedTradeSettlementPaymentMeans>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>600.00</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount>3000.00</ram:BasisAmount>
        <ram:CategoryCode>S</ram:CategoryCode>
        <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradePaymentTerms>
        <ram:Description>Net 30 Days</ram:Description>
        <ram:DueDateDateTime><udt:DateTimeString format="102">20261220</udt:DateTimeString></ram:DueDateDateTime>
      </ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>3000.00</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>3000.00</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount>600.00</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>3600.00</ram:GrandTotalAmount>
        <ram:TotalPrepaidAmount>0.00</ram:TotalPrepaidAmount>
        <ram:DuePayableAmount>3600.00</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`,
        };
    }

    if (sampleId === 'sa_zatca_phase2') {
        const qrB64 = encodeZatcaQrBase64([
            { tag: 1, value: 'Al-Riyadh Cloud Systems LLC' },
            { tag: 2, value: '310122393500003' },
            { tag: 3, value: '2026-12-01T10:30:00Z' },
            { tag: 4, value: '11500.00' },
            { tag: 5, value: '1500.00' },
            { tag: 6, value: 'vR9xK4mN2pQ8sT1wY5zA3bC6dE7fG8hI9jK0lM1nO2p=' },
            { tag: 7, value: 'MEUCIQDj7fK9xL2mP4qR8sT1vW3xY5zA7bC9dE1fG3hI5jK7lQIgA9bC1dE3fG5hI7jK9lM1nO3pQ5rS7tU9vW1xY3zA5bC=' },
        ]);
        return {
            fileName: 'zatca_phase2_riyadh_2026.xml',
            xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:ProfileID>reporting:1.0</cbc:ProfileID>
  <cbc:ID>KSA-2026-0881</cbc:ID>
  <cbc:IssueDate>2026-12-01</cbc:IssueDate>
  <cbc:DueDate>2026-12-31</cbc:DueDate>
  <cbc:InvoiceTypeCode>388</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>SAR</cbc:DocumentCurrencyCode>
  <cac:AdditionalDocumentReference>
    <cbc:ID>QR</cbc:ID>
    <cac:Attachment>
      <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${qrB64}</cbc:EmbeddedDocumentBinaryObject>
    </cac:Attachment>
  </cac:AdditionalDocumentReference>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyLegalEntity><cbc:RegistrationName>Al-Riyadh Cloud Systems LLC</cbc:RegistrationName></cac:PartyLegalEntity>
      <cac:PostalAddress><cbc:StreetName>King Fahd Road, Olaya</cbc:StreetName><cbc:CityName>Riyadh</cbc:CityName><cbc:PostalZone>12214</cbc:PostalZone><cac:Country><cbc:IdentificationCode>SA</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>310122393500003</cbc:CompanyID></cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyLegalEntity><cbc:RegistrationName>Gulf Logistics Trading Co.</cbc:RegistrationName></cac:PartyLegalEntity>
      <cac:PostalAddress><cbc:StreetName>Tahlia Street</cbc:StreetName><cbc:CityName>Jeddah</cbc:CityName><cbc:PostalZone>23432</cbc:PostalZone><cac:Country><cbc:IdentificationCode>SA</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>300045678900003</cbc:CompanyID></cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount><cbc:ID>SA0380000000608010167519</cbc:ID></cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="SAR">1500.00</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="SAR">10000.00</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="SAR">1500.00</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>15.00</cbc:Percent></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="SAR">10000.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="SAR">10000.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="SAR">11500.00</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="SAR">11500.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="MON">1</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="SAR">10000.00</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>Enterprise ERP Cloud Subscription (Annual)</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>15.00</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="SAR">10000.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>`,
        };
    }

    return {
        fileName: 'xrechnung_berlin_2026.xml',
        xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>XR-2026-1094</cbc:ID>
  <cbc:IssueDate>2026-11-28</cbc:IssueDate>
  <cbc:DueDate>2026-12-28</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:Note>Vielen Dank fuer Ihren Auftrag. Bitte ueberweisen Sie unter Angabe der Rechnungsnummer.</cbc:Note>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cbc:BuyerReference>991-12345-67</cbc:BuyerReference>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyLegalEntity><cbc:RegistrationName>RheinTech Systems GmbH</cbc:RegistrationName></cac:PartyLegalEntity>
      <cac:PostalAddress><cbc:StreetName>Friedrichstrasse 114</cbc:StreetName><cbc:CityName>Berlin</cbc:CityName><cbc:PostalZone>10117</cbc:PostalZone><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>DE298451234</cbc:CompanyID></cac:PartyTaxScheme>
      <cac:Contact><cbc:ElectronicMail>billing@rheintech.de</cbc:ElectronicMail></cac:Contact>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyLegalEntity><cbc:RegistrationName>Mittelstand Industrial AG</cbc:RegistrationName></cac:PartyLegalEntity>
      <cac:PostalAddress><cbc:StreetName>Maximilianstrasse 35</cbc:StreetName><cbc:CityName>Munich</cbc:CityName><cbc:PostalZone>80539</cbc:PostalZone><cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>DE129876543</cbc:CompanyID></cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cbc:PaymentID>XR-2026-1094</cbc:PaymentID>
    <cac:PayeeFinancialAccount>
      <cbc:ID>DE89370400440532013000</cbc:ID>
      <cbc:Name>RheinTech Systems GmbH</cbc:Name>
      <cac:FinancialInstitutionBranch><cbc:ID>COBADEFFXXX</cbc:ID></cac:FinancialInstitutionBranch>
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:PaymentTerms><cbc:Note>30 Tage netto ohne Abzug</cbc:Note></cac:PaymentTerms>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="EUR">855.00</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="EUR">4500.00</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="EUR">855.00</cbc:TaxAmount>
      <cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19.00</cbc:Percent></cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">4500.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">4500.00</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">5355.00</cbc:TaxInclusiveAmount>
    <cbc:PrepaidAmount currencyID="EUR">0.00</cbc:PrepaidAmount>
    <cbc:PayableAmount currencyID="EUR">5355.00</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="HUR">30</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">3600.00</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>Software Engineering Sprint — Backend API</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19.00</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">120.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
  <cac:InvoiceLine>
    <cbc:ID>2</cbc:ID>
    <cbc:InvoicedQuantity unitCode="DAY">1</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">900.00</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>EN 16931 &amp; Peppol Security Audit Workshop</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>19.00</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">900.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>`,
    };
}

// END OF FILE: lib/eInvoiceViewerEngine.ts