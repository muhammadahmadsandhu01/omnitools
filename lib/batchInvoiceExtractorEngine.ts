/**
 * KivaroTools Batch PDF Invoice & Receipt Data Extractor Engine (v1.0)
 *
 * 100% browser-local multi-locale invoice & receipt parser + accounting exporter:
 * - Global Multi-Locale Number Parser: US/UK (1,234.56), European (1.234,56), Swiss (1'234.56),
 *   Indian (1,23,456.78), and negative credit-note formats
 * - Global Date Normalizer (ISO YYYY-MM-DD) with explicit Auto / DD-MM / MM-DD disambiguation
 * - 14 Extracted Fields + Line-Item Table Parser + 10 Automatic Expense Categories
 * - 15 Global Currencies & Vendor Tax ID Extraction (EU/UK VAT, India GSTIN, AU ABN, US EIN, GCC TRN, CH UID)
 * - CFO Reconciliation: Automatic Subtotal + Tax + Tip/Shipping === Grand Total audit,
 *   0-100% Confidence Scoring, and Batch Duplicate Invoice/Receipt Detection
 * - 6 Accounting Exports (CWE-1236 Safe): 3-Sheet Excel (.xlsx), QuickBooks Online CSV,
 *   Xero Bills CSV, Expensify/Concur CSV, Clean Generic CSV, and Developer JSON
 *
 * Zero server uploads. Zero React dependencies. Deterministic parsing.
 */

import * as XLSX from 'xlsx';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type DateOrderPreference = 'auto' | 'dmy' | 'mdy';
export type ExtractedDocType = 'Invoice' | 'Receipt' | 'Credit Note';
export type ExtractionSource = 'pdf_text' | 'ocr_scan' | 'raw_paste' | 'sample';
export type MathAuditStatus = 'matched' | 'mismatch' | 'partial';

export type ExpenseCategory =
    | 'Software & SaaS'
    | 'Cloud & Hosting'
    | 'Travel & Lodging'
    | 'Meals & Dining'
    | 'Office & Supplies'
    | 'Telecom & Utilities'
    | 'Marketing & Ads'
    | 'Logistics & Shipping'
    | 'Professional Services'
    | 'General Expense';

export interface ExtractedLineItem {
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
}

export interface ExtractedInvoiceRecord {
    id: string;
    fileName: string;
    source: ExtractionSource;
    documentType: ExtractedDocType;
    vendorName: string;
    invoiceNumber: string;
    issueDate: string; // ISO YYYY-MM-DD or ''
    dueDate: string; // ISO YYYY-MM-DD or ''
    currency: string;
    subtotal: number;
    taxAmount: number;
    tipOrShipping: number;
    grandTotal: number;
    vendorTaxId: string;
    paymentReference: string;
    category: ExpenseCategory;
    lineItems: ExtractedLineItem[];
    mathStatus: MathAuditStatus;
    mathDelta: number;
    confidenceScore: number; // 0 - 100
    isDuplicate: boolean;
    duplicateOfId?: string;
    warnings: string[];
    rawText: string;
}

export interface BatchExtractionAudit {
    totalDocs: number;
    matchedCount: number;
    needsReviewCount: number;
    duplicateCount: number;
    totalLineItems: number;
    totalsByCurrency: Record<string, { spend: number; tax: number; count: number }>;
    totalsByCategory: Record<string, { count: number; total: number }>;
    records: ExtractedInvoiceRecord[];
}

export type AccountingExportFormat = 'xlsx' | 'qbo_csv' | 'xero_csv' | 'expensify_csv' | 'clean_csv' | 'json';

// ============================================================================
// 2. CONSTANTS & SANITIZER
// ============================================================================

export const EXPENSE_CATEGORIES: ReadonlyArray<ExpenseCategory> = [
    'Software & SaaS',
    'Cloud & Hosting',
    'Travel & Lodging',
    'Meals & Dining',
    'Office & Supplies',
    'Telecom & Utilities',
    'Marketing & Ads',
    'Logistics & Shipping',
    'Professional Services',
    'General Expense',
];

const CATEGORY_KEYWORDS: Array<{ category: ExpenseCategory; pattern: RegExp }> = [
    { category: 'Cloud & Hosting', pattern: /\b(aws|amazon web services|google cloud|gcp|azure|cloudflare|vercel|digitalocean|hetzner|linode|supabase|heroku|hosting|server|domain)\b/i },
    { category: 'Software & SaaS', pattern: /\b(github|figma|notion|slack|openai|anthropic|stripe|adobe|microsoft 365|atlassian|jira|linear|zoom|dropbox|saas|subscription|license|software)\b/i },
    { category: 'Travel & Lodging', pattern: /\b(uber|lyft|delta|united|emirates|lufthansa|british airways|airline|flight|hotel|marriott|hilton|airbnb|booking\.com|taxi|train|rail|boarding)\b/i },
    { category: 'Meals & Dining', pattern: /\b(restaurant|cafe|coffee|starbucks|bistro|grill|kitchen|pizza|sushi|bakery|bar|diner|catering|lunch|dinner|breakfast|gratuity|tip)\b/i },
    { category: 'Marketing & Ads', pattern: /\b(google ads|meta ads|facebook ads|linkedin ads|tiktok ads|mailchimp|hubspot|semrush|ahrefs|advertising|campaign|seo|media buy)\b/i },
    { category: 'Logistics & Shipping', pattern: /\b(dhl|fedex|ups|usps|maersk|freight|customs|courier|shipping|postage|cargo|delivery|warehouse)\b/i },
    { category: 'Telecom & Utilities', pattern: /\b(verizon|at&t|t-mobile|vodafone|bt|electricity|water|gas|internet|broadband|telecom|fiber|utility)\b/i },
    { category: 'Office & Supplies', pattern: /\b(staples|office depot|ikea|stationery|paper|printer|toner|furniture|hardware|monitor|keyboard|amazon)\b/i },
    { category: 'Professional Services', pattern: /\b(legal|attorney|law firm|accounting|audit|cpa|consulting|advisory|retainer|agency|contractor|design studio)\b/i },
];

export function round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function sanitizeCsvCell(val: string | number | boolean | null | undefined): string {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(s)) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
}

// ============================================================================
// 3. MULTI-LOCALE NUMBER, CURRENCY & DATE PARSERS
// ============================================================================

/**
 * Parses amounts across US/UK (1,234.56), European (1.234,56), Swiss (1'234.56),
 * Indian (1,23,456.78), and negative parentheses ((250.00)).
 */
export function parseLocaleAmount(raw: string): number | null {
    if (!raw) return null;
    let s = raw.trim();
    const isNeg = /^\(.*\)$/.test(s) || /^-/.test(s);
    s = s.replace(/[()]/g, '').replace(/^[-+]/, '');
    // Keep only digits, commas, dots, apostrophes, spaces
    s = s.replace(/[^0-9.,'\s]/g, '').replace(/['\s]/g, '');
    if (!s || !/\d/.test(s)) return null;

    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');

    let normalized = s;
    if (lastComma > -1 && lastDot > -1) {
        if (lastComma > lastDot) {
            // European: 1.234,56 -> 1234.56
            normalized = s.replace(/\./g, '').replace(',', '.');
        } else {
            // US/UK/IN: 1,234.56 -> 1234.56
            normalized = s.replace(/,/g, '');
        }
    } else if (lastComma > -1) {
        const afterComma = s.slice(lastComma + 1);
        if (afterComma.length === 2 || afterComma.length === 1) {
            // European decimal comma: 125,50 -> 125.50
            normalized = s.replace(/,/g, (m, offset) => (offset === lastComma ? '.' : ''));
        } else {
            // Thousands separator: 1,250 -> 1250
            normalized = s.replace(/,/g, '');
        }
    } else if (lastDot > -1) {
        const parts = s.split('.');
        if (parts.length > 2) {
            // Multiple dots (e.g. 1.234.567) -> thousands separators
            normalized = s.replace(/\./g, '');
        }
    }

    const num = Number(normalized);
    if (!Number.isFinite(num)) return null;
    return round2(isNeg ? -Math.abs(num) : num);
}

const MONTHS: Record<string, string> = {
    jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
    apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
    aug: '08', august: '08', sep: '09', sept: '09', september: '09', oct: '10', october: '10',
    nov: '11', november: '11', dec: '12', december: '12',
};

export function normalizeDateString(raw: string, pref: DateOrderPreference = 'auto'): string {
    const s = raw.trim();
    if (!s) return '';

    // 1. ISO YYYY-MM-DD or YYYY/MM/DD
    const iso = s.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
    if (iso) {
        return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    }

    // 2. Named Month: "15 Mar 2026" or "March 15, 2026"
    const dmyNamed = s.match(/\b(0?[1-9]|[12]\d|3[01])[\s.-]+([A-Za-z]{3,9})[\s.,-]+(20\d{2})\b/);
    if (dmyNamed) {
        const m = MONTHS[dmyNamed[2].toLowerCase()];
        if (m) return `${dmyNamed[3]}-${m}-${dmyNamed[1].padStart(2, '0')}`;
    }
    const mdyNamed = s.match(/\b([A-Za-z]{3,9})[\s.]+(0?[1-9]|[12]\d|3[01])[\s,]+(20\d{2})\b/);
    if (mdyNamed) {
        const m = MONTHS[mdyNamed[1].toLowerCase()];
        if (m) return `${mdyNamed[3]}-${m}-${mdyNamed[2].padStart(2, '0')}`;
    }

    // 3. Numeric DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY
    const num = s.match(/\b(0?[1-9]|[12]\d|3[01])([/.-])(0?[1-9]|[12]\d|3[01])\2(20\d{2}|\d{2})\b/);
    if (num) {
        const a = Number(num[1]);
        const sep = num[2];
        const b = Number(num[3]);
        const y = num[4].length === 2 ? `20${num[4]}` : num[4];

        let day = a;
        let month = b;
        if (a > 12 && b <= 12) {
            day = a;
            month = b;
        } else if (b > 12 && a <= 12) {
            month = a;
            day = b;
        } else if (pref === 'mdy') {
            month = a;
            day = b;
        } else if (pref === 'dmy' || sep === '.') {
            day = a;
            month = b;
        } else {
            // Auto fallback: ISO-friendly DMY for ambiguous slash/dash unless US-pref chosen
            day = a;
            month = b;
        }
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
    }

    return '';
}

export function detectCurrency(text: string): string {
    if (/\b(EUR)\b|€/i.test(text)) return 'EUR';
    if (/\b(GBP)\b|£/i.test(text)) return 'GBP';
    if (/\b(CAD)\b|C\$/i.test(text)) return 'CAD';
    if (/\b(AUD)\b|A\$/i.test(text)) return 'AUD';
    if (/\b(SGD)\b|S\$/i.test(text)) return 'SGD';
    if (/\b(INR)\b|₹/i.test(text)) return 'INR';
    if (/\b(PKR)\b|\bRs\.?\s?\d/i.test(text)) return 'PKR';
    if (/\b(AED)\b/i.test(text)) return 'AED';
    if (/\b(SAR)\b/i.test(text)) return 'SAR';
    if (/\b(CHF)\b/i.test(text)) return 'CHF';
    if (/\b(JPY)\b|¥/i.test(text)) return 'JPY';
    if (/\b(BRL)\b|R\$/i.test(text)) return 'BRL';
    if (/\b(ZAR)\b/i.test(text)) return 'ZAR';
    if (/\b(USD)\b|\$/i.test(text)) return 'USD';
    return 'USD';
}

export function inferExpenseCategory(vendor: string, text: string): ExpenseCategory {
    const combined = `${vendor} ${text.slice(0, 1200)}`;
    for (const rule of CATEGORY_KEYWORDS) {
        if (rule.pattern.test(combined)) return rule.category;
    }
    return 'General Expense';
}

// ============================================================================
// 4. CORE INVOICE & RECEIPT TEXT PARSER
// ============================================================================

const AMOUNT_TOKEN_RE = /\(?-?\s*(?:US\$|C\$|A\$|S\$|R\$|Rs\.?|AED|SAR|CHF|EUR|GBP|USD|INR|PKR|[$€£₹¥])?\s*(?:\d{1,3}(?:[.,'\s]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\)?/g;

function extractLastAmountFromLine(line: string): number | null {
    // Remove dates and percentages before scanning for monetary amounts
    const scrubbed = line
        .replace(/\b20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}\b/g, ' ')
        .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, ' ')
        .replace(/\b\d+(?:[.,]\d+)?\s*%/g, ' ');
    const matches = scrubbed.match(AMOUNT_TOKEN_RE);
    if (!matches || matches.length === 0) return null;
    for (let i = matches.length - 1; i >= 0; i--) {
        const val = parseLocaleAmount(matches[i]);
        if (val !== null) return val;
    }
    return null;
}

function extractVendorName(lines: string[], fileName: string): string {
    const skipRe = /^(invoice|tax invoice|receipt|credit note|bill to|ship to|date|page \d|www\.|http|tel:|phone:|email:|vat|gst|abn|ein)/i;
    for (const raw of lines.slice(0, 8)) {
        const clean = raw.replace(/\s+/g, ' ').trim();
        if (clean.length < 3 || clean.length > 70) continue;
        if (skipRe.test(clean)) continue;
        if (/^\d[\d\s\-/.]+$/.test(clean)) continue;
        return clean;
    }
    return fileName.replace(/\.(pdf|png|jpe?g|webp|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Unknown Vendor';
}

function extractLineItems(lines: string[]): ExtractedLineItem[] {
    const items: ExtractedLineItem[] = [];
    const stopRe = /\b(subtotal|sub-total|net total|tax|vat|gst|mwst|tip|gratuity|shipping|freight|grand total|total due|amount due|balance due|gesamtsumme|total)\b/i;

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length < 6 || stopRe.test(trimmed)) continue;
        // Pattern: Description   Qty   UnitPrice   LineTotal  (e.g., "Pro Plan Seats   5   $29.00   $145.00")
        const m3 = trimmed.match(/^(.{3,65}?)\s+(\d+(?:[.,]\d+)?)\s+(?:x\s+)?(?:[$€£₹¥]|EUR|USD|GBP|Rs\.?)?\s*(\d[\d.,']*)\s+(?:[$€£₹¥]|EUR|USD|GBP|Rs\.?)?\s*(\d[\d.,']*)\s*(?:[$€£₹¥]|EUR|USD|GBP)?$/i);
        if (m3) {
            const desc = m3[1].trim();
            const qty = parseLocaleAmount(m3[2]) ?? 1;
            const unit = parseLocaleAmount(m3[3]);
            const tot = parseLocaleAmount(m3[4]);
            if (unit !== null && tot !== null && qty > 0 && Math.abs(qty * unit - tot) <= Math.max(0.05, tot * 0.02)) {
                items.push({ description: desc, quantity: qty, unitPrice: unit, lineTotal: tot });
                continue;
            }
        }
        // Pattern: Qty x Description ... Amount (common on receipts: "2x Flat White   £7.50")
        const m2 = trimmed.match(/^(\d+)\s*[xX×]\s+(.{3,55}?)\s+(?:[$€£₹¥]|EUR|USD|GBP)?\s*(\d[\d.,']*)\s*(?:[$€£₹¥]|EUR|USD|GBP)?$/);
        if (m2) {
            const qty = Number(m2[1]);
            const desc = m2[2].trim();
            const tot = parseLocaleAmount(m2[3]);
            if (qty > 0 && tot !== null && tot > 0) {
                items.push({ description: desc, quantity: qty, unitPrice: round2(tot / qty), lineTotal: tot });
            }
        }
    }
    return items.slice(0, 50);
}

export function evaluateRecordMathAndConfidence(rec: ExtractedInvoiceRecord): ExtractedInvoiceRecord {
    const warnings: string[] = [];
    const expectedTotal = round2(rec.subtotal + rec.taxAmount + rec.tipOrShipping);
    const delta = round2(rec.grandTotal - expectedTotal);

    let mathStatus: MathAuditStatus = 'partial';
    if (rec.grandTotal !== 0 && rec.subtotal !== 0) {
        if (Math.abs(delta) <= 0.03) {
            mathStatus = 'matched';
        } else {
            mathStatus = 'mismatch';
            warnings.push(
                `Math mismatch: Subtotal (${rec.subtotal}) + Tax (${rec.taxAmount}) + Tip/Ship (${rec.tipOrShipping}) = ${expectedTotal} vs. Grand Total (${rec.grandTotal}).`
            );
        }
    } else if (rec.grandTotal !== 0) {
        mathStatus = 'partial';
    } else {
        mathStatus = 'mismatch';
        warnings.push('Grand Total could not be reliably detected — please review inline.');
    }

    if (!rec.issueDate) warnings.push('Issue Date not detected — please verify.');
    if (rec.source === 'ocr_scan') warnings.push('Extracted via local WASM OCR — spot-check totals before accounting import.');

    let score = 30;
    if (rec.vendorName && rec.vendorName !== 'Unknown Vendor') score += 15;
    if (rec.invoiceNumber) score += 10;
    if (rec.issueDate) score += 15;
    if (rec.grandTotal !== 0) score += 15;
    if (mathStatus === 'matched') score += 15;
    else if (mathStatus === 'mismatch') score -= 15;
    if (rec.source === 'ocr_scan') score -= 8;

    return {
        ...rec,
        mathStatus,
        mathDelta: delta,
        confidenceScore: Math.max(10, Math.min(100, score)),
        warnings,
    };
}

export function parseInvoiceOrReceiptText(
    rawText: string,
    fileName: string,
    source: ExtractionSource = 'pdf_text',
    datePref: DateOrderPreference = 'auto',
    id?: string
): ExtractedInvoiceRecord {
    const lines = rawText
        .split(/\r?\n/)
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

    const fullText = lines.join('\n');
    const currency = detectCurrency(fullText);
    const vendorName = extractVendorName(lines, fileName);

    // Document type
    let documentType: ExtractedDocType = 'Invoice';
    if (/\b(credit note|credit memo|gutschrift|refund)\b/i.test(fullText)) {
        documentType = 'Credit Note';
    } else if (/\b(receipt|pos|cashier|table #|gratuity|tip|thank you for dining|terminal id)\b/i.test(fullText)) {
        documentType = 'Receipt';
    }

    // Invoice / Receipt Number
    let invoiceNumber = '';
    const invNumMatch = fullText.match(
        /\b(?:invoice\s*(?:no\.?|number|#)|inv\s*#|rechnungsnummer|receipt\s*(?:no\.?|#)|bill\s*(?:no\.?|#)|order\s*#)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]{2,24})/i
    );
    if (invNumMatch) invoiceNumber = invNumMatch[1].trim();

    // Dates (Issue Date & Due Date)
    let issueDate = '';
    let dueDate = '';
    for (const line of lines) {
        if (!dueDate && /\b(due\s*date|payment\s*due|fällig\s*am|pay\s*by)\b/i.test(line)) {
            dueDate = normalizeDateString(line, datePref);
        } else if (!issueDate && /\b(invoice\s*date|date\s*of\s*issue|issue\s*date|rechnungsdatum|date)\b/i.test(line)) {
            issueDate = normalizeDateString(line, datePref);
        }
    }
    if (!issueDate) {
        for (const line of lines.slice(0, 15)) {
            const d = normalizeDateString(line, datePref);
            if (d) {
                issueDate = d;
                break;
            }
        }
    }

    // Vendor Tax ID (EU/UK VAT, India GSTIN, AU ABN, US EIN, GCC TRN, CH UID)
    let vendorTaxId = '';
    const taxIdMatch = fullText.match(
        /\b(?:(?:DE|FR|GB|NL|ES|IT|BE|AT|PL|SE|DK|FI|IE|PT|EL)\s?[A-Z0-9]{8,12}|\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]|CHE[-.\s]?\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?(?:MWST|TVA|IVA)?|(?:ABN|TRN|EIN)\s*[:#-]?\s*[\d\s-]{9,18})\b/i
    );
    if (taxIdMatch) vendorTaxId = taxIdMatch[0].replace(/\s+/g, ' ').trim();

    // Payment Ref / IBAN / Card Last 4
    let paymentReference = '';
    const ibanMatch = fullText.match(/\b[A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]){11,30}\b/);
    const cardMatch = fullText.match(/\b(?:visa|mastercard|amex|card)\s*(?:ending\s*in|xxxx|\*{4})?\s*(\d{4})\b/i);
    if (ibanMatch) paymentReference = ibanMatch[0].replace(/\s+/g, '');
    else if (cardMatch) paymentReference = `Card ****${cardMatch[1]}`;

    // Financial Totals
    let subtotal = 0;
    let taxAmount = 0;
    let tipOrShipping = 0;
    let grandTotal = 0;

    for (const line of lines) {
        const low = line.toLowerCase();
        const amt = extractLastAmountFromLine(line);
        if (amt === null) continue;

        if (/\b(grand\s*total|total\s*due|amount\s*due|balance\s*due|total\s*payable|gesamtsumme|gesamtbetrag|total\s*incl)/i.test(low)) {
            grandTotal = amt;
        } else if (/^(?:total|summe|amount\s*paid)\b/i.test(low) && !/subtotal|sub-total|net|vat|gst|igst|cgst|sgst|mwst|tax|tip|gratuity|shipping|freight|discount/i.test(low)) {
            grandTotal = amt;
        } else if (/\b(subtotal|sub-total|net\s*amount|netto|zwischensumme|taxable\s*amount)\b/i.test(low)) {
            subtotal = amt;
        } else if (/\b(vat|gst|igst|cgst|sgst|mwst|sales\s*tax|tax\s*amount|ust|tax)\b/i.test(low) && !/tax\s*id|tax\s*invoice|vat\s*no|vat\s*id|gstin/i.test(low)) {
            taxAmount = round2(taxAmount + amt);
        } else if (/\b(tip|gratuity|service\s*charge|shipping|freight|delivery\s*fee)\b/i.test(low)) {
            tipOrShipping = round2(tipOrShipping + amt);
        }
    }

    const lineItems = extractLineItems(lines);
    if (subtotal === 0 && lineItems.length > 0) {
        subtotal = round2(lineItems.reduce((s, li) => s + li.lineTotal, 0));
    }
    if (grandTotal === 0 && subtotal > 0) {
        grandTotal = round2(subtotal + taxAmount + tipOrShipping);
    }
    if (subtotal === 0 && grandTotal > 0 && taxAmount > 0 && grandTotal >= taxAmount) {
        subtotal = round2(grandTotal - taxAmount - tipOrShipping);
    }

    const baseRecord: ExtractedInvoiceRecord = {
        id: id || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName,
        source,
        documentType,
        vendorName,
        invoiceNumber,
        issueDate,
        dueDate,
        currency,
        subtotal,
        taxAmount,
        tipOrShipping,
        grandTotal,
        vendorTaxId,
        paymentReference,
        category: inferExpenseCategory(vendorName, fullText),
        lineItems,
        mathStatus: 'partial',
        mathDelta: 0,
        confidenceScore: 50,
        isDuplicate: false,
        warnings: [],
        rawText,
    };

    return evaluateRecordMathAndConfidence(baseRecord);
}

// ============================================================================
// 5. BATCH AUDIT, DUPLICATE DETECTION & LIVE RECOMPUTATION
// ============================================================================

export function recomputeBatchAudit(rawRecords: ExtractedInvoiceRecord[]): BatchExtractionAudit {
    const seenInvKey = new Map<string, string>();
    const seenDateKey = new Map<string, string>();
    const totalsByCurrency: Record<string, { spend: number; tax: number; count: number }> = {};
    const totalsByCategory: Record<string, { count: number; total: number }> = {};

    let matchedCount = 0;
    let needsReviewCount = 0;
    let duplicateCount = 0;
    let totalLineItems = 0;

    const records = rawRecords.map((orig) => {
        const rec = evaluateRecordMathAndConfidence({ ...orig, isDuplicate: false, duplicateOfId: undefined });
        const normVendor = rec.vendorName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const invKey = rec.invoiceNumber ? `${normVendor}|${rec.invoiceNumber.toLowerCase()}|${rec.grandTotal.toFixed(2)}` : '';
        const dateKey = rec.issueDate && rec.grandTotal > 0 ? `${normVendor}|${rec.issueDate}|${rec.grandTotal.toFixed(2)}` : '';

        let dupOf: string | undefined;
        if (invKey && seenInvKey.has(invKey)) {
            dupOf = seenInvKey.get(invKey);
        } else if (dateKey && seenDateKey.has(dateKey)) {
            dupOf = seenDateKey.get(dateKey);
        }

        if (invKey && !seenInvKey.has(invKey)) seenInvKey.set(invKey, rec.id);
        if (dateKey && !seenDateKey.has(dateKey)) seenDateKey.set(dateKey, rec.id);

        if (dupOf) {
            rec.isDuplicate = true;
            rec.duplicateOfId = dupOf;
            rec.warnings.push('Potential DUPLICATE invoice/receipt detected in this batch.');
            duplicateCount++;
        }

        if (rec.mathStatus === 'matched') matchedCount++;
        if (rec.mathStatus === 'mismatch' || rec.confidenceScore < 70) needsReviewCount++;
        totalLineItems += rec.lineItems.length;

        if (!rec.isDuplicate) {
            if (!totalsByCurrency[rec.currency]) {
                totalsByCurrency[rec.currency] = { spend: 0, tax: 0, count: 0 };
            }
            totalsByCurrency[rec.currency].spend = round2(totalsByCurrency[rec.currency].spend + rec.grandTotal);
            totalsByCurrency[rec.currency].tax = round2(totalsByCurrency[rec.currency].tax + rec.taxAmount);
            totalsByCurrency[rec.currency].count++;

            if (!totalsByCategory[rec.category]) {
                totalsByCategory[rec.category] = { count: 0, total: 0 };
            }
            totalsByCategory[rec.category].count++;
            totalsByCategory[rec.category].total = round2(totalsByCategory[rec.category].total + rec.grandTotal);
        }

        return rec;
    });

    return {
        totalDocs: records.length,
        matchedCount,
        needsReviewCount,
        duplicateCount,
        totalLineItems,
        totalsByCurrency,
        totalsByCategory,
        records,
    };
}

// ============================================================================
// 6. 6 ACCOUNTING-READY EXPORTERS (CWE-1236 FORMULA-INJECTION SAFE)
// ============================================================================

function formatCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
    return cells
        .map((c) => {
            const safe = sanitizeCsvCell(c);
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

export function exportExtractedInvoices(
    audit: BatchExtractionAudit,
    format: AccountingExportFormat
): { fileName: string; mimeType: string; textContent?: string; binaryContent?: Uint8Array } {
    if (format === 'json') {
        const cleanAudit = {
            ...audit,
            records: audit.records.map(({ rawText: _omit, ...rest }) => rest),
        };
        return {
            fileName: 'extracted_invoices_audit.json',
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify(cleanAudit, null, 2),
        };
    }

    if (format === 'qbo_csv') {
        const header = ['*BillNo', '*Supplier', '*BillDate', '*DueDate', 'Category', 'Description', 'Amount', 'TaxAmount', 'Currency'];
        const lines = [
            formatCsvRow(header),
            ...audit.records
                .filter((r) => !r.isDuplicate)
                .map((r) =>
                    formatCsvRow([
                        r.invoiceNumber || r.fileName,
                        r.vendorName,
                        r.issueDate,
                        r.dueDate || r.issueDate,
                        r.category,
                        `${r.documentType} - ${r.fileName}`,
                        r.grandTotal,
                        r.taxAmount,
                        r.currency,
                    ])
                ),
        ];
        return {
            fileName: 'quickbooks_online_bills_import.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (format === 'xero_csv') {
        const header = ['*ContactName', '*InvoiceNumber', '*InvoiceDate', '*DueDate', 'Description', '*Quantity', '*UnitAmount', '*AccountCode', '*TaxType', 'Currency'];
        const lines = [
            formatCsvRow(header),
            ...audit.records
                .filter((r) => !r.isDuplicate)
                .map((r) =>
                    formatCsvRow([
                        r.vendorName,
                        r.invoiceNumber || r.fileName,
                        r.issueDate,
                        r.dueDate || r.issueDate,
                        `${r.category} (${r.fileName})`,
                        1,
                        r.subtotal > 0 ? r.subtotal : r.grandTotal,
                        '400',
                        r.taxAmount > 0 ? 'Tax on Purchases' : 'Tax Exempt',
                        r.currency,
                    ])
                ),
        ];
        return {
            fileName: 'xero_bills_import.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (format === 'expensify_csv') {
        const header = ['Merchant', 'Date', 'Amount', 'Currency', 'Category', 'Tax', 'Comment', 'ReceiptNumber'];
        const lines = [
            formatCsvRow(header),
            ...audit.records
                .filter((r) => !r.isDuplicate)
                .map((r) =>
                    formatCsvRow([
                        r.vendorName,
                        r.issueDate,
                        r.grandTotal,
                        r.currency,
                        r.category,
                        r.taxAmount,
                        r.vendorTaxId ? `Tax ID: ${r.vendorTaxId}` : r.fileName,
                        r.invoiceNumber,
                    ])
                ),
        ];
        return {
            fileName: 'expensify_concur_expenses.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (format === 'clean_csv') {
        const header = [
            'File', 'Type', 'Vendor', 'Invoice_No', 'Issue_Date', 'Due_Date', 'Currency',
            'Subtotal', 'Tax_VAT', 'Tip_Shipping', 'Grand_Total', 'Category', 'Vendor_Tax_ID',
            'Payment_Ref', 'Math_Status', 'Confidence_%', 'Duplicate',
        ];
        const lines = [
            formatCsvRow(header),
            ...audit.records.map((r) =>
                formatCsvRow([
                    r.fileName, r.documentType, r.vendorName, r.invoiceNumber, r.issueDate, r.dueDate,
                    r.currency, r.subtotal, r.taxAmount, r.tipOrShipping, r.grandTotal, r.category,
                    r.vendorTaxId, r.paymentReference, r.mathStatus.toUpperCase(), r.confidenceScore,
                    r.isDuplicate ? 'DUPLICATE' : 'Unique',
                ])
            ),
        ];
        return {
            fileName: 'extracted_invoices_clean.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    // 3-Sheet Accountant Excel (.xlsx)
    const wb = XLSX.utils.book_new();

    const wsSummary = XLSX.utils.aoa_to_sheet([
        [
            'File', 'Type', 'Vendor', 'Invoice #', 'Issue Date', 'Due Date', 'Currency',
            'Subtotal', 'Tax / VAT', 'Tip / Ship', 'Grand Total', 'Category', 'Tax ID',
            'Payment Ref', 'Math Audit', 'Confidence %', 'Duplicate',
        ],
        ...audit.records.map((r) => [
            sanitizeCsvCell(r.fileName), r.documentType, sanitizeCsvCell(r.vendorName),
            sanitizeCsvCell(r.invoiceNumber), r.issueDate, r.dueDate, r.currency,
            r.subtotal, r.taxAmount, r.tipOrShipping, r.grandTotal, r.category,
            sanitizeCsvCell(r.vendorTaxId), sanitizeCsvCell(r.paymentReference),
            r.mathStatus.toUpperCase(), r.confidenceScore, r.isDuplicate ? 'DUPLICATE' : 'Unique',
        ]),
    ]);
    wsSummary['!cols'] = Array(17).fill({ wch: 16 });
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Invoices_Summary');

    const lineRows: Array<Array<string | number>> = [
        ['File', 'Vendor', 'Invoice #', 'Currency', 'Description', 'Qty', 'Unit Price', 'Line Total'],
    ];
    for (const r of audit.records) {
        for (const li of r.lineItems) {
            lineRows.push([
                sanitizeCsvCell(r.fileName),
                sanitizeCsvCell(r.vendorName),
                sanitizeCsvCell(r.invoiceNumber),
                r.currency,
                sanitizeCsvCell(li.description),
                li.quantity,
                li.unitPrice,
                li.lineTotal,
            ]);
        }
    }
    const wsLines = XLSX.utils.aoa_to_sheet(lineRows);
    wsLines['!cols'] = [{ wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 10 }, { wch: 34 }, { wch: 8 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsLines, 'Extracted_Line_Items');

    const wsAudit = XLSX.utils.aoa_to_sheet([
        ['Currency Spend & Tax Summary', 'Docs', 'Total Spend', 'Total Tax / VAT'],
        ...Object.entries(audit.totalsByCurrency).map(([cur, v]) => [cur, v.count, v.spend, v.tax]),
        ['', '', '', ''],
        ['Expense Category Breakdown', 'Docs', 'Total Amount', ''],
        ...Object.entries(audit.totalsByCategory).map(([cat, v]) => [cat, v.count, v.total, '']),
    ]);
    wsAudit['!cols'] = [{ wch: 30 }, { wch: 12 }, { wch: 18 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsAudit, 'Category_And_Tax_Audit');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: 'batch_invoices_accountant_workbook.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}

// ============================================================================
// 7. 4 GLOBAL SAMPLE INVOICES & RECEIPTS (INSTANT DEMO)
// ============================================================================

export const SAMPLE_GLOBAL_INVOICES: ReadonlyArray<{ fileName: string; rawText: string }> = [
    {
        fileName: 'AWS_Cloud_Invoice_US.pdf',
        rawText: `Amazon Web Services, Inc.
TAX INVOICE
Invoice Number: INV-2026-88412
Invoice Date: November 18, 2026
Due Date: December 18, 2026
EIN: 91-1646860
EC2 Production Cluster Compute   2   $420.00   $840.00
S3 Storage & CloudFront CDN   1   $160.00   $160.00
Subtotal: $1,000.00
Sales Tax (8.25%): $82.50
Total Due: $1,082.50 USD
Paid via Visa ending in 4242`,
    },
    {
        fileName: 'Hetzner_Berlin_Rechnung_EU.pdf',
        rawText: `Hetzner Online GmbH
INVOICE / RECHNUNG
Rechnungsnummer: DE-2026-44109
Rechnungsdatum: 22.11.2026
Fällig am: 06.12.2026
VAT ID: DE812871812
IBAN: DE89370400440532013000
Dedicated Server AX102   2   500,00   1.000,00 EUR
Managed Firewall   1   234,56   234,56 EUR
Nettobetrag / Subtotal: 1.234,56 €
MwSt 19%: 234,57 €
Gesamtsumme / Grand Total: 1.469,13 €`,
    },
    {
        fileName: 'Soho_Bistro_London_Receipt.jpg',
        rawText: `Soho Kitchen & Bistro Ltd
RECEIPT
Receipt #: POS-9921
Date: 29/11/2026
VAT No: GB999999973
2x Grilled Sea Bass   £48.00
2x Sparkling Water   £8.00
Subtotal: £56.00
VAT (20%): £11.20
Tip / Gratuity: £8.40
Total Paid: £75.60 GBP
Mastercard ****8819`,
    },
    {
        fileName: 'AWS_Cloud_Invoice_US_COPY.pdf',
        rawText: `Amazon Web Services, Inc.
TAX INVOICE
Invoice Number: INV-2026-88412
Invoice Date: November 18, 2026
Subtotal: $1,000.00
Sales Tax (8.25%): $82.50
Total Due: $1,082.50 USD`,
    },
];