/**
 * KivaroTools Batch PDF Invoice & Receipt Data Extractor Engine (v2.1)
 *
 * 100% browser-local multi-locale invoice & receipt parser + accounting exporter:
 * - Global Multi-Locale Number Parser: US/UK (1,234.56), European (1.234,56 & 1.250),
 *   Swiss (1'234.56), French/Nordic (1 234,56), Indian (1,23,456.78), trailing minus,
 *   and accounting parentheses ((250.00))
 * - Multilingual Date Normalizer (ISO YYYY-MM-DD): EN/DE/FR/ES/NL/IT month names,
 *   calendar day-in-month validation, independent dual-date single-line extraction,
 *   and explicit Auto / DD-MM / MM-DD disambiguation
 * - 15 Extracted Fields (incl. Discount & Credit Note sign normalization) + 3-Layout
 *   26-Currency Line-Item Parser (incl. negative/credit lines) + 10 Expense Categories
 *   with Customizable Xero GL Account Code Mapping
 * - 26 Global Currencies (context-weighted scoring) & Vendor Tax ID Extraction
 *   (EU/UK VAT, India GSTIN, AU ABN, US EIN, GCC TRN, CH UID)
 * - CFO Reconciliation: Subtotal - Discount + Tax + Tip/Shipping === Grand Total,
 *   0-100% Confidence Scoring, Batch Duplicate Detection with Manual Override,
 *   and Currency-Safe Category Breakdowns (never mixes USD + EUR totals)
 * - 6 Accounting Exports (Full CWE-1236 Safe): 3-Sheet Excel (.xlsx, lazy-loaded via
 *   dynamic import), QuickBooks Online CSV, Xero Bills CSV (tax-safe net UnitAmount +
 *   custom GL codes), Expensify/Concur CSV, Clean Generic CSV, and JSON (with safe import)
 *
 * Zero server uploads. Zero React dependencies. Deterministic parsing.
 */

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type DateOrderPreference = 'auto' | 'dmy' | 'mdy';
export type ExtractedDocType = 'Invoice' | 'Receipt' | 'Credit Note';
export type ExtractionSource = 'pdf_text' | 'ocr_scan' | 'raw_paste' | 'sample' | 'manual';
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
    discountAmount: number; // Positive magnitude on invoices; negative on credit notes (or 0)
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
    ignoreDuplicate?: boolean;
    extractionError?: string;
    warnings: string[];
    rawText: string;
}

export interface BatchExtractionAudit {
    totalDocs: number;
    matchedCount: number;
    needsReviewCount: number;
    duplicateCount: number;
    totalLineItems: number;
    isSingleCurrency: boolean;
    totalsByCurrency: Record<string, { spend: number; tax: number; count: number }>;
    totalsByCategory: Record<string, { count: number; total: number }>;
    totalsByCategoryByCurrency: Record<string, Record<string, { count: number; total: number }>>;
    records: ExtractedInvoiceRecord[];
}

export type AccountingExportFormat = 'xlsx' | 'qbo_csv' | 'xero_csv' | 'expensify_csv' | 'clean_csv' | 'json';
export type SyncAccountingExportFormat = Exclude<AccountingExportFormat, 'xlsx'>;

export interface ExportedInvoiceFile {
    fileName: string;
    mimeType: string;
    textContent?: string;
    binaryContent?: Uint8Array;
}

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

const EXPENSE_CATEGORY_SET = new Set<string>(EXPENSE_CATEGORIES);

export const DEFAULT_XERO_ACCOUNT_CODES: Record<ExpenseCategory, string> = {
    'Software & SaaS': '463',
    'Cloud & Hosting': '463',
    'Travel & Lodging': '493',
    'Meals & Dining': '420',
    'Office & Supplies': '461',
    'Telecom & Utilities': '489',
    'Marketing & Ads': '400',
    'Logistics & Shipping': '425',
    'Professional Services': '412',
    'General Expense': '429',
};

export const SUPPORTED_CURRENCIES: ReadonlyArray<string> = [
    'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NZD', 'SGD', 'HKD', 'CHF', 'JPY',
    'CNY', 'INR', 'PKR', 'AED', 'SAR', 'QAR', 'KWD', 'BHD', 'SEK', 'NOK',
    'DKK', 'PLN', 'MXN', 'BRL', 'ZAR', 'TRY',
];

const SUPPORTED_CURRENCY_SET = new Set<string>(SUPPORTED_CURRENCIES);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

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
    const rounded = Math.round((n + Number.EPSILON) * 100) / 100;
    return Object.is(rounded, -0) ? 0 : rounded;
}

export function sanitizeCsvCell(val: string | number | boolean | null | undefined): string {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(s)) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
}

// ============================================================================
// 3. MULTI-LOCALE NUMBER, CURRENCY & MULTILINGUAL DATE PARSERS
// ============================================================================

/**
 * Parses amounts across US/UK (1,234.56), European (1.234,56 & 1.250), Swiss (1'234.56),
 * French/Nordic (1 234,56), Indian (1,23,456.78), trailing minus (250.00-),
 * and negative parentheses ((250.00)).
 */
export function parseLocaleAmount(raw: string, currencyHint?: string): number | null {
    if (!raw) return null;
    let s = raw.trim();
    const isNeg = /^\(.*\)$/.test(s) || /^[-−]/.test(s) || /[-−]$/.test(s);
    s = s.replace(/[()]/g, '').replace(/^[-+−]/, '').replace(/[-+−]$/, '');
    // Keep only digits, commas, dots, apostrophes, and spaces (including NBSP)
    s = s.replace(/[^0-9.,'\s\u00A0]/g, '').replace(/['\s\u00A0]/g, '').replace(/^[.,]+|[.,]+$/g, '');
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
            normalized = s.replace(/,/g, (_m, offset) => (offset === lastComma ? '.' : ''));
        } else {
            // Thousands separator: 1,250 or 1,23,456 -> 1250
            normalized = s.replace(/,/g, '');
        }
    } else if (lastDot > -1) {
        const parts = s.split('.');
        if (parts.length > 2) {
            // Multiple dots (e.g. 1.234.567) -> thousands separators
            normalized = s.replace(/\./g, '');
        } else if (
            parts.length === 2 &&
            parts[1].length === 3 &&
            parts[0].length >= 1 &&
            parts[0].length <= 3 &&
            parts[0] !== '0' &&
            !THREE_DECIMAL_CURRENCIES.has((currencyHint || '').toUpperCase())
        ) {
            // European integer thousands without decimal comma: 1.250 -> 1250
            normalized = s.replace(/\./g, '');
        }
    }

    const num = Number(normalized);
    if (!Number.isFinite(num)) return null;
    return round2(isNeg ? -Math.abs(num) : num);
}

const MONTHS: Record<string, string> = {
    // English
    jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
    apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
    aug: '08', august: '08', sep: '09', sept: '09', september: '09', oct: '10', october: '10',
    nov: '11', november: '11', dec: '12', december: '12',
    // German
    januar: '01', februar: '02', mär: '03', marz: '03', märz: '03', mai: '05',
    juni: '06', juli: '07', okt: '10', oktober: '10', dez: '12', dezember: '12',
    // French
    janv: '01', janvier: '01', fév: '02', fev: '02', février: '02', fevrier: '02',
    mars: '03', avr: '04', avril: '04', juin: '06', juil: '07', juillet: '07',
    août: '08', aout: '08', septembre: '09', octobre: '10', novembre: '11',
    déc: '12', décembre: '12', decembre: '12',
    // Spanish
    ene: '01', enero: '01', febrero: '02', marzo: '03', abr: '04', abril: '04',
    mayo: '05', junio: '06', julio: '07', ago: '08', agosto: '08',
    septiembre: '09', octubre: '10', noviembre: '11', dic: '12', diciembre: '12',
    // Dutch / Italian
    mrt: '03', maart: '03', mei: '05',
    gen: '01', gennaio: '01', febbraio: '02', aprile: '04', mag: '05', maggio: '05',
    giu: '06', giugno: '06', lug: '07', luglio: '07', set: '09', settembre: '09',
    ott: '10', ottobre: '10', dicembre: '12',
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
    if (year < 1990 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function normalizeDateString(raw: string, pref: DateOrderPreference = 'auto'): string {
    const s = raw.trim();
    if (!s) return '';

    // 1. ISO YYYY-MM-DD or YYYY/MM/DD
    const iso = s.match(/\b((?:19|20)\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
    if (iso) {
        const y = Number(iso[1]);
        const m = Number(iso[2]);
        const d = Number(iso[3]);
        if (isValidCalendarDate(y, m, d)) {
            return `${iso[1]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }
    }

    // 2. Named Month (Multilingual): "15 Mär 2026", "15 mars 2026", "March 15, 2026"
    const dmyNamed = s.match(/(?:^|[\s:,(])(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s.,-]+([A-Za-zÀ-ÿ]{3,12})\.?[\s.,-]+((?:19|20)\d{2})\b/);
    if (dmyNamed) {
        const m = MONTHS[dmyNamed[2].toLowerCase()];
        const y = Number(dmyNamed[3]);
        const d = Number(dmyNamed[1]);
        if (m && isValidCalendarDate(y, Number(m), d)) {
            return `${dmyNamed[3]}-${m}-${String(d).padStart(2, '0')}`;
        }
    }
    const mdyNamed = s.match(/(?:^|[\s:,(])([A-Za-zÀ-ÿ]{3,12})\.?[\s.]+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s,]+((?:19|20)\d{2})\b/);
    if (mdyNamed) {
        const m = MONTHS[mdyNamed[1].toLowerCase()];
        const y = Number(mdyNamed[3]);
        const d = Number(mdyNamed[2]);
        if (m && isValidCalendarDate(y, Number(m), d)) {
            return `${mdyNamed[3]}-${m}-${String(d).padStart(2, '0')}`;
        }
    }

    // 3. Numeric DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY
    const num = s.match(/\b(0?[1-9]|[12]\d|3[01])([/.-])(0?[1-9]|[12]\d|3[01])\2((?:19|20)\d{2}|\d{2})\b/);
    if (num) {
        const a = Number(num[1]);
        const sep = num[2];
        const b = Number(num[3]);
        const yStr = num[4].length === 2 ? `20${num[4]}` : num[4];
        const y = Number(yStr);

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
            day = a;
            month = b;
        }
        if (isValidCalendarDate(y, month, day)) {
            return `${yStr}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
    }

    return '';
}

const CURRENCY_PATTERNS: Array<{ code: string; regex: RegExp }> = [
    { code: 'USD', regex: /\bUSD\b|US\$/gi },
    { code: 'EUR', regex: /\bEUR\b|€/gi },
    { code: 'GBP', regex: /\bGBP\b|£/gi },
    { code: 'CAD', regex: /\bCAD\b|C\$/gi },
    { code: 'AUD', regex: /\bAUD\b|A\$/gi },
    { code: 'NZD', regex: /\bNZD\b|NZ\$/gi },
    { code: 'SGD', regex: /\bSGD\b|S\$/gi },
    { code: 'HKD', regex: /\bHKD\b|HK\$/gi },
    { code: 'CHF', regex: /\bCHF\b/gi },
    { code: 'JPY', regex: /\bJPY\b|¥/gi },
    { code: 'CNY', regex: /\b(?:CNY|RMB)\b/gi },
    { code: 'INR', regex: /\bINR\b|₹/gi },
    { code: 'PKR', regex: /\bPKR\b/gi },
    { code: 'AED', regex: /\bAED\b/gi },
    { code: 'SAR', regex: /\bSAR\b/gi },
    { code: 'QAR', regex: /\bQAR\b/gi },
    { code: 'KWD', regex: /\bKWD\b/gi },
    { code: 'BHD', regex: /\bBHD\b/gi },
    { code: 'SEK', regex: /\bSEK\b/gi },
    { code: 'NOK', regex: /\bNOK\b/gi },
    { code: 'DKK', regex: /\bDKK\b/gi },
    { code: 'PLN', regex: /\bPLN\b|zł/gi },
    { code: 'MXN', regex: /\bMXN\b|MX\$/gi },
    { code: 'BRL', regex: /\bBRL\b|R\$/gi },
    { code: 'ZAR', regex: /\bZAR\b/gi },
    { code: 'TRY', regex: /\bTRY\b|₺/gi },
];

const TOTAL_CONTEXT_RE = /\b(total|subtotal|sub-total|amount|due|paid|netto|summe|ttc|ht|mwst|vat|gst|tax|balance|credit|payable)\b/i;

/**
 * Context-weighted currency detection across 26 global currencies.
 * Lines mentioning totals/tax receive 3x weight so wire footnotes don't hijack the currency.
 */
export function detectCurrency(text: string): string {
    const scores: Record<string, number> = {};
    const lines = text.split(/\r?\n/);

    for (const line of lines) {
        const weight = TOTAL_CONTEXT_RE.test(line) ? 3 : 1;

        for (const { code, regex } of CURRENCY_PATTERNS) {
            regex.lastIndex = 0;
            const matches = line.match(regex);
            if (matches) {
                scores[code] = (scores[code] || 0) + matches.length * weight;
            }
        }

        // B-06 fix: Case-insensitive bare "$" (not preceded by any letter prefix like US$, C$, A$, etc.)
        const bareDollars = line.match(/(?<![A-Za-z])\$(?=\s*[-−(\d])/g);
        if (bareDollars) {
            scores['USD'] = (scores['USD'] || 0) + bareDollars.length * weight;
        }

        // Disambiguate "Rs." between INR and PKR using regional cues
        const rsMatches = line.match(/\bRs\.?\s*[\d]/gi);
        if (rsMatches) {
            const isIndia = /\b(gstin|cgst|sgst|igst|inr|india)\b/i.test(text);
            const target = isIndia ? 'INR' : 'PKR';
            scores[target] = (scores[target] || 0) + rsMatches.length * weight;
        }
    }

    let bestCode = 'USD';
    let bestScore = 0;
    for (const [code, score] of Object.entries(scores)) {
        if (score > bestScore) {
            bestScore = score;
            bestCode = code;
        }
    }
    return bestCode;
}

export function inferExpenseCategory(vendor: string, text: string): ExpenseCategory {
    const combined = `${vendor} ${text.slice(0, 1400)}`;
    for (const rule of CATEGORY_KEYWORDS) {
        if (rule.pattern.test(combined)) return rule.category;
    }
    return 'General Expense';
}

// ============================================================================
// 4. CORE INVOICE & RECEIPT TEXT PARSER
// ============================================================================

const CURRENCY_TOKEN_ALT = '(?:US\\$|C\\$|A\\$|NZ\\$|S\\$|HK\\$|MX\\$|R\\$|Rs\\.?|AED|SAR|QAR|KWD|BHD|CHF|EUR|GBP|USD|CAD|AUD|NZD|SGD|HKD|INR|PKR|JPY|CNY|SEK|NOK|DKK|PLN|ZAR|TRY|[$€£₹¥₺]|zł)';

const AMOUNT_TOKEN_RE = /\(?[-−]?\s*(?:US\$|C\$|A\$|NZ\$|S\$|HK\$|MX\$|R\$|Rs\.?|AED|SAR|QAR|KWD|BHD|CHF|EUR|GBP|USD|CAD|AUD|NZD|SGD|HKD|INR|PKR|JPY|CNY|SEK|NOK|DKK|PLN|ZAR|TRY|[$€£₹¥₺]|zł)?\s*(?:\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d{1,2})?|\d{1,3}(?:[.,'\s\u00A0]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)[-−]?\)?/g;

const PURE_AMOUNT_LINE_RE = new RegExp(
    `^\\(?[-−]?\\s*${CURRENCY_TOKEN_ALT}?\\s*(?:\\d{1,2}(?:,\\d{2})+,\\d{3}(?:\\.\\d{1,2})?|\\d{1,3}(?:[.,'\\s\\u00A0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)\\s*${CURRENCY_TOKEN_ALT}?[-−]?\\)?$`,
    'i'
);

function extractLastAmountFromLine(line: string, currencyHint?: string): number | null {
    // Remove dates, percentages, and known tax/registration IDs before scanning for monetary amounts
    const scrubbed = line
        .replace(/\b(?:19|20)\d{2}[-/.]\d{1,2}[-/.]\d{1,2}\b/g, ' ')
        .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, ' ')
        .replace(/\b\d+(?:[.,]\d+)?\s*%/g, ' ')
        .replace(/\b(?:DE|FR|GB|NL|ES|IT|BE|AT|PL|SE|DK|FI|IE|PT|EL)\s?(?=(?:[A-Z0-9]*\d){4})[A-Z0-9]{8,12}\b/g, ' ');
    const matches = scrubbed.match(AMOUNT_TOKEN_RE);
    if (!matches || matches.length === 0) return null;
    for (let i = matches.length - 1; i >= 0; i--) {
        const val = parseLocaleAmount(matches[i], currencyHint);
        if (val !== null) return val;
    }
    return null;
}

function extractVendorName(lines: string[], fileName: string): string {
    const skipRe = /^(invoice|tax invoice|proforma|receipt|credit note|credit memo|statement|purchase order|p\.?o\.?|rechnung|facture|factura|bill to|ship to|sold to|to:|from:|attn:|attention:|customer|recipient|date|page \d|www\.|http|tel:|phone:|email:|vat|gst|gstin|abn|ein|trn|iban)/i;
    for (const raw of lines.slice(0, 8)) {
        const clean = raw.replace(/\s+/g, ' ').trim();
        if (clean.length < 3 || clean.length > 75) continue;
        if (skipRe.test(clean)) continue;
        if (/^\d[\d\s\-/.]+$/.test(clean)) continue;
        return clean;
    }
    return fileName.replace(/\.(pdf|png|jpe?g|webp|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Unknown Vendor';
}

const PURE_SUMMARY_LABEL_RE = /^(?:subtotal|sub-total|net\s*(?:total|amount)|netto(?:betrag)?|zwischensumme|montant\s*ht|total(?:\s*(?:ht|ttc|due|payable|paid|incl\.?|excl\.?|vat|gst|tax))?|grand\s*total|amount\s*(?:due|paid)|balance\s*due|gesamtsumme|gesamtbetrag|sales\s*tax|vat|gst|igst|cgst|sgst|mwst|ust|tva|iva|tax|tip|gratuity|shipping|freight|delivery\s*fee|discount|rabatt|remise|descuento)[:\s-]*$/i;

// B-05 fix: Support all 26 currencies, optional negative/parenthesized amounts, and tight thousands grouping
const LI_NUM = `(\\(?[-−]?\\s*${CURRENCY_TOKEN_ALT}?\\s*(?:\\d{1,3}(?:(?:[.,'\\u00A0]| (?=\\d{3}(?:[.,]\\d{1,2})?(?:\\s|$|\\))))\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)\\s*${CURRENCY_TOKEN_ALT}?[-−]?\\)?)`;
const LINE_ITEM_RE_1 = new RegExp(`^(.{3,65}?)\\s+(\\d+(?:[.,]\\d+)?)\\s+(?:x\\s+)?${LI_NUM}\\s+${LI_NUM}$`, 'i');
const LINE_ITEM_RE_2 = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s+([A-Za-zÀ-ÿ].{2,60}?)\\s+${LI_NUM}\\s+${LI_NUM}$`, 'i');
const LINE_ITEM_RE_3 = new RegExp(`^(\\d+)\\s*[xX×]\\s+(.{3,55}?)\\s+${LI_NUM}$`, 'i');

function extractLineItemsWithIndex(lines: string[], currencyHint?: string): { items: ExtractedLineItem[]; lineIndices: Set<number> } {
    const items: ExtractedLineItem[] = [];
    const lineIndices = new Set<number>();

    for (let idx = 0; idx < lines.length; idx++) {
        const trimmed = lines[idx].trim();
        if (trimmed.length < 6) continue;

        // Layout 1: Description   Qty   UnitPrice   LineTotal  (US/Global)
        const m1 = trimmed.match(LINE_ITEM_RE_1);
        if (m1) {
            const desc = m1[1].trim();
            const qty = parseLocaleAmount(m1[2], currencyHint) ?? 1;
            const unit = parseLocaleAmount(m1[3], currencyHint);
            const tot = parseLocaleAmount(m1[4], currencyHint);
            if (!PURE_SUMMARY_LABEL_RE.test(desc) && unit !== null && tot !== null && qty > 0 && Math.abs(qty * unit - tot) <= Math.max(0.05, Math.abs(tot) * 0.02)) {
                items.push({ description: desc, quantity: qty, unitPrice: unit, lineTotal: tot });
                lineIndices.add(idx);
                continue;
            }
        }

        // Layout 2: Qty   Description   UnitPrice   LineTotal  (EU/German/QuickBooks)
        const m2 = trimmed.match(LINE_ITEM_RE_2);
        if (m2) {
            const qty = parseLocaleAmount(m2[1], currencyHint) ?? 1;
            const desc = m2[2].trim();
            const unit = parseLocaleAmount(m2[3], currencyHint);
            const tot = parseLocaleAmount(m2[4], currencyHint);
            if (!PURE_SUMMARY_LABEL_RE.test(desc) && unit !== null && tot !== null && qty > 0 && Math.abs(qty * unit - tot) <= Math.max(0.05, Math.abs(tot) * 0.02)) {
                items.push({ description: desc, quantity: qty, unitPrice: unit, lineTotal: tot });
                lineIndices.add(idx);
                continue;
            }
        }

        // Layout 3: Qty x Description ... Amount (POS/Receipts)
        const m3 = trimmed.match(LINE_ITEM_RE_3);
        if (m3) {
            const qty = Number(m3[1]);
            const desc = m3[2].trim();
            const tot = parseLocaleAmount(m3[3], currencyHint);
            if (!PURE_SUMMARY_LABEL_RE.test(desc) && qty > 0 && tot !== null && tot !== 0) {
                items.push({ description: desc, quantity: qty, unitPrice: round2(tot / qty), lineTotal: tot });
                lineIndices.add(idx);
            }
        }
    }
    return { items: items.slice(0, 60), lineIndices };
}

export function evaluateRecordMathAndConfidence(rec: ExtractedInvoiceRecord): ExtractedInvoiceRecord {
    const warnings: string[] = [];
    if (rec.extractionError) {
        warnings.push(`Extraction error: ${rec.extractionError}`);
    }

    const discount = rec.discountAmount || 0;
    const expectedTotal = round2(rec.subtotal - discount + rec.taxAmount + rec.tipOrShipping);
    const delta = round2(rec.grandTotal - expectedTotal);

    let mathStatus: MathAuditStatus = 'partial';
    if (rec.grandTotal !== 0 && rec.subtotal !== 0) {
        if (Math.abs(delta) <= 0.03) {
            mathStatus = 'matched';
        } else {
            mathStatus = 'mismatch';
            const discPart = discount !== 0 ? ` - Discount (${discount})` : '';
            warnings.push(
                `Math mismatch: Subtotal (${rec.subtotal})${discPart} + Tax (${rec.taxAmount}) + Tip/Ship (${rec.tipOrShipping}) = ${expectedTotal} vs. Grand Total (${rec.grandTotal}).`
            );
        }
    } else if (rec.grandTotal !== 0) {
        mathStatus = 'partial';
    } else {
        mathStatus = 'mismatch';
        warnings.push('Grand Total could not be reliably detected — please review inline.');
    }

    if (!rec.issueDate) warnings.push('Issue Date not detected — please verify.');
    if (rec.source === 'ocr_scan' && !rec.extractionError) {
        warnings.push('Extracted via local WASM OCR — spot-check totals before accounting import.');
    }

    let score = 30;
    if (rec.vendorName && rec.vendorName !== 'Unknown Vendor') score += 15;
    if (rec.invoiceNumber) score += 10;
    if (rec.issueDate) score += 15;
    if (rec.grandTotal !== 0) score += 15;
    if (mathStatus === 'matched') score += 15;
    else if (mathStatus === 'mismatch') score -= 15;
    if (rec.source === 'ocr_scan') score -= 8;
    if (rec.extractionError) score = 10;

    return {
        ...rec,
        discountAmount: discount,
        mathStatus,
        mathDelta: delta,
        confidenceScore: Math.max(10, Math.min(100, score)),
        warnings,
    };
}

const TAX_METADATA_EXCLUDE_RE = /\b(tax\s*(?:id|no\.?|num(?:ber)?|reg(?:istration)?|invoice|code|exempt)|vat\s*(?:id|no\.?|num(?:ber)?|reg(?:istration)?|code)|gst\s*(?:id|no\.?|num(?:ber)?|reg(?:istration)?)|gstin|ust[\s-]?id|steuernummer|abn|ein|trn|excl\.?\s*(?:vat|gst|tax)|ex\s*(?:vat|gst|tax)|excluding\s*(?:vat|gst|tax)|without\s*(?:vat|gst|tax)|before\s*tax|pre-tax)\b/i;

const DUE_DATE_LABEL_RE = /(?:^|[\s:;,(])(due\s*date|payment\s*due|fällig\s*am|échéance|date\s*d'échéance|vencimiento|vervaldatum|scadenza|pay\s*by)(?=$|[\s:;,)])/i;
const ISSUE_DATE_LABEL_RE = /\b(invoice\s*date|date\s*of\s*issue|issue\s*date|bill\s*date|transaction\s*date|rechnungsdatum|date\s*de\s*factur\w*|fecha|data\s*fattura|(?<!due\s)date)\b/i;

export function parseInvoiceOrReceiptText(
    rawText: string,
    fileName: string,
    source: ExtractionSource = 'pdf_text',
    datePref: DateOrderPreference = 'auto',
    id?: string,
    extractionError?: string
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
    if (/\b(credit\s*note|credit\s*memo|gutschrift|avoir|nota\s*de\s*cr[eé]dito|refund\s*receipt)\b/i.test(fullText)) {
        documentType = 'Credit Note';
    } else if (/\b(receipt|pos|cashier|table #|gratuity|tip|thank you for dining|terminal id)\b/i.test(fullText)) {
        documentType = 'Receipt';
    }

    // Invoice / Receipt / Credit Note Number (B-06 fix: require >= 1 digit so header words like "Date" aren't captured)
    let invoiceNumber = '';
    const invNumMatch = fullText.match(
        /\b(?:invoice\s*(?:no\.?|number|#)|inv\s*(?:no\.?|#)|credit\s*(?:note|memo)\s*(?:no\.?|number|#)|rechnungsnummer|facture\s*(?:n[°o]\.?|#)|factura\s*(?:n[°o]\.?|#)|receipt\s*(?:no\.?|#)|bill\s*(?:no\.?|#)|order\s*#)[ \t]*[:\-]?[ \t]*(?=[A-Z0-9\-/]*\d)([A-Z0-9][A-Z0-9\-/]{1,25})/i
    );
    if (invNumMatch) invoiceNumber = invNumMatch[1].trim();

    // Dates (Issue Date & Due Date — B-02 fix: parse substring after each label independently so dual-date PDF lines work)
    let issueDate = '';
    let dueDate = '';
    for (const line of lines) {
        const dueMatch = !dueDate ? DUE_DATE_LABEL_RE.exec(line) : null;
        let issueMatch = !issueDate ? ISSUE_DATE_LABEL_RE.exec(line) : null;

        // If ISSUE_DATE_LABEL_RE matched inside DUE_DATE_LABEL_RE (e.g., "Date d'échéance"), skip overlap and search after dueMatch
        if (dueMatch && issueMatch) {
            const dueEnd = dueMatch.index + dueMatch[0].length;
            if (issueMatch.index >= dueMatch.index && issueMatch.index < dueEnd) {
                const tailMatch = ISSUE_DATE_LABEL_RE.exec(line.slice(dueEnd));
                issueMatch = tailMatch
                    ? Object.assign(tailMatch, { index: dueEnd + tailMatch.index })
                    : null;
            }
        }

        if (dueMatch) {
            // Avoid grabbing the issue-date segment if "Invoice Date" appears after "Due Date" on the same line
            const dueEndIdx =
                issueMatch && issueMatch.index > dueMatch.index
                    ? issueMatch.index
                    : line.length;
            const afterDue = line.slice(dueMatch.index + dueMatch[0].length, dueEndIdx);
            const parsedDue = normalizeDateString(afterDue, datePref);
            if (parsedDue) dueDate = parsedDue;
        }
        if (issueMatch) {
            // Avoid grabbing the due-date segment if "Due Date" appears after "Invoice Date" on the same line
            const issueEndIdx =
                dueMatch && dueMatch.index > issueMatch.index
                    ? dueMatch.index
                    : line.length;
            const afterIssue = line.slice(issueMatch.index + issueMatch[0].length, issueEndIdx);
            const parsedIssue = normalizeDateString(afterIssue, datePref);
            if (parsedIssue) issueDate = parsedIssue;
        }
    }
    if (!issueDate) {
        for (const line of lines.slice(0, 15)) {
            if (DUE_DATE_LABEL_RE.test(line)) continue;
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
        /\b(?:(?:DE|FR|GB|NL|ES|IT|BE|AT|PL|SE|DK|FI|IE|PT|EL)\s?(?=(?:[A-Z0-9]*\d){4})[A-Z0-9]{8,12}|\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]|CHE[-.\s]?\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?(?:MWST|TVA|IVA)?|(?:ABN|TRN|EIN)\s*[:#-]?\s*[\d\s-]{9,18})\b/
    );
    if (taxIdMatch) vendorTaxId = taxIdMatch[0].replace(/\s+/g, ' ').trim();

    // Payment Ref / IBAN / Card Last 4
    let paymentReference = '';
    const ibanMatch = fullText.match(/\b[A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]){11,30}\b/);
    const cardMatch = fullText.match(/\b(?:visa|mastercard|amex|card)\s*(?:ending\s*in|xxxx|\*{4})?\s*(\d{4})\b/i);
    if (ibanMatch) paymentReference = ibanMatch[0].replace(/\s+/g, '');
    else if (cardMatch) paymentReference = `Card ****${cardMatch[1]}`;

    // Extract line items first so product lines (e.g. "Shipping Insurance") never pollute summary totals
    const { items: lineItems, lineIndices: lineItemIndices } = extractLineItemsWithIndex(lines, currency);

    // Financial Totals
    let subtotal = 0;
    let discountAmount = 0;
    let taxComponentSum = 0;
    let explicitTotalTax: number | null = null;
    let tipOrShipping = 0;
    let grandTotal = 0;

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        if (lineItemIndices.has(lineIdx)) continue;
        const line = lines[lineIdx];
        const low = line.toLowerCase();
        let amt = extractLastAmountFromLine(line, currency);

        // B-04 fix: Next-line pure-amount lookahead for PDFs where summary label and value sit on consecutive lines
        if (amt === null && lineIdx + 1 < lines.length && !lineItemIndices.has(lineIdx + 1)) {
            const nextLine = lines[lineIdx + 1];
            if (PURE_AMOUNT_LINE_RE.test(nextLine)) {
                amt = parseLocaleAmount(nextLine, currency);
            }
        }
        if (amt === null) continue;

        // 1. Grand Total (including Total Credit / Montant TTC / Total incl. VAT)
        if (/\b(grand\s*total|total\s*due|amount\s*due|balance\s*due|total\s*payable|total\s*credit|gesamtsumme|gesamtbetrag|montant\s*ttc|total\s*ttc|total\s*incl\.?\s*(?:vat|gst|tax)?)\b/i.test(low)) {
            // B-04 fix: Do not overwrite an already-detected non-zero grandTotal with a 0.00 paid balance line
            if (amt !== 0 || grandTotal === 0) {
                grandTotal = amt;
            }
            continue;
        }
        // 2. Subtotal / Net Total (explicitly catches "Total excl. VAT", "Net Total (ex VAT)", "Montant HT")
        if (/\b(subtotal|sub-total|net\s*amount|net\s*total|netto(?:betrag)?|zwischensumme|taxable\s*amount|montant\s*ht|total\s*ht|base\s*imponible|total\s*(?:excl\.?|ex|excluding|before)\s*(?:vat|gst|tax))\b/i.test(low)) {
            subtotal = amt;
            continue;
        }
        // 3. Discounts (always store magnitude; applied as subtotal - discount)
        if (/\b(discount|rabatt|remise|descuento|promo\s*code|coupon|rebate)\b/i.test(low)) {
            discountAmount = round2(discountAmount + Math.abs(amt));
            continue;
        }
        // 4. Explicit Total Tax / VAT summary line (prevents double-counting breakdown + summary)
        if (/\b(total\s*(?:vat|gst|tax|mwst|tva|iva))\b/i.test(low) && !TAX_METADATA_EXCLUDE_RE.test(low)) {
            explicitTotalTax = amt;
            continue;
        }
        // 5. Generic "Total" / "Summe" / "Amount Paid" at start of line
        if (/^(?:total|summe|amount\s*paid|total\s*paid)\b/i.test(low) && !/subtotal|sub-total|net|vat|gst|igst|cgst|sgst|mwst|tax|tip|gratuity|shipping|freight|discount/i.test(low)) {
            if (amt !== 0 || grandTotal === 0) {
                grandTotal = amt;
            }
            continue;
        }
        // 6. Individual Tax / VAT / GST / MwSt / TVA / IVA lines (strictly excluding Tax/VAT ID & Excl. VAT lines)
        if (/\b(vat|gst|igst|cgst|sgst|mwst|tva|iva|sales\s*tax|tax\s*amount|ust|tax)\b/i.test(low) && !TAX_METADATA_EXCLUDE_RE.test(low)) {
            taxComponentSum = round2(taxComponentSum + amt);
            continue;
        }
        // 7. Tip / Gratuity / Shipping / Freight
        if (/\b(tip|gratuity|service\s*charge|shipping|freight|delivery\s*fee)\b/i.test(low)) {
            tipOrShipping = round2(tipOrShipping + amt);
        }
    }

    let taxAmount = explicitTotalTax !== null ? explicitTotalTax : taxComponentSum;

    if (subtotal === 0 && lineItems.length > 0) {
        subtotal = round2(lineItems.reduce((s, li) => s + li.lineTotal, 0));
    }

    // Credit Note sign normalization: ensure credits reduce spend consistently
    if (documentType === 'Credit Note') {
        if (grandTotal > 0) grandTotal = -Math.abs(grandTotal);
        if (subtotal > 0) subtotal = -Math.abs(subtotal);
        if (taxAmount > 0) taxAmount = -Math.abs(taxAmount);
        if (tipOrShipping > 0) tipOrShipping = -Math.abs(tipOrShipping);
        if (discountAmount > 0) discountAmount = -Math.abs(discountAmount);
    }

    // Fallback math derivations (works for both positive invoices and negative credit notes)
    if (grandTotal === 0 && subtotal !== 0) {
        grandTotal = round2(subtotal - discountAmount + taxAmount + tipOrShipping);
    }
    if (subtotal === 0 && grandTotal !== 0 && taxAmount !== 0 && Math.abs(grandTotal) >= Math.abs(taxAmount)) {
        subtotal = round2(grandTotal - taxAmount - tipOrShipping + discountAmount);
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
        discountAmount,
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
        ignoreDuplicate: false,
        extractionError,
        warnings: [],
        rawText,
    };

    return evaluateRecordMathAndConfidence(baseRecord);
}

// ============================================================================
// 5. BATCH AUDIT, DUPLICATE DETECTION, MANUAL ROW & SAFE JSON IMPORT
// ============================================================================

export function createManualInvoiceRecord(currency = 'USD'): ExtractedInvoiceRecord {
    const today = new Date().toISOString().slice(0, 10);
    return evaluateRecordMathAndConfidence({
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: 'Manual_Entry.txt',
        source: 'manual',
        documentType: 'Receipt',
        vendorName: 'New Vendor',
        invoiceNumber: '',
        issueDate: today,
        dueDate: '',
        currency: SUPPORTED_CURRENCY_SET.has(currency) ? currency : 'USD',
        subtotal: 0,
        discountAmount: 0,
        taxAmount: 0,
        tipOrShipping: 0,
        grandTotal: 0,
        vendorTaxId: '',
        paymentReference: '',
        category: 'General Expense',
        lineItems: [],
        mathStatus: 'partial',
        mathDelta: 0,
        confidenceScore: 50,
        isDuplicate: false,
        ignoreDuplicate: false,
        warnings: [],
        rawText: '',
    });
}

function safeFinite(val: unknown, fallback = 0): number {
    const n = typeof val === 'number' ? val : Number(val);
    return Number.isFinite(n) ? round2(n) : fallback;
}

function safeStr(val: unknown, maxLen = 160): string {
    if (typeof val !== 'string') return '';
    return val.trim().slice(0, maxLen);
}

/**
 * Safely parses and sanitizes a previously exported JSON audit file (`extracted_invoices_audit.json`)
 * or raw array of ExtractedInvoiceRecord objects so users can resume month-end review sessions.
 */
export function parseImportedBatchJson(rawText: string): { records: ExtractedInvoiceRecord[] | null; error?: string } {
    try {
        const parsed = JSON.parse(rawText) as unknown;
        const rawList = Array.isArray(parsed)
            ? parsed
            : parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown }).records)
                ? (parsed as { records: unknown[] }).records
                : null;

        if (!rawList || rawList.length === 0) {
            return { records: null, error: 'JSON file does not contain a valid records array.' };
        }

        const records: ExtractedInvoiceRecord[] = [];
        const limited = rawList.slice(0, 500);
        for (let i = 0; i < limited.length; i++) {
            const item = limited[i];
            if (!item || typeof item !== 'object') continue;
            const o = item as Record<string, unknown>;
            const rawDocType = safeStr(o.documentType, 20);
            const documentType: ExtractedDocType =
                rawDocType === 'Receipt' || rawDocType === 'Credit Note' ? rawDocType : 'Invoice';
            const rawSource = safeStr(o.source, 20);
            const source: ExtractionSource =
                rawSource === 'pdf_text' ||
                    rawSource === 'ocr_scan' ||
                    rawSource === 'raw_paste' ||
                    rawSource === 'sample' ||
                    rawSource === 'manual'
                    ? rawSource
                    : 'raw_paste';
            const rawCat = safeStr(o.category, 40);
            const category: ExpenseCategory = EXPENSE_CATEGORY_SET.has(rawCat)
                ? (rawCat as ExpenseCategory)
                : 'General Expense';
            const rawCur = safeStr(o.currency, 8).toUpperCase();
            const currency = SUPPORTED_CURRENCY_SET.has(rawCur) ? rawCur : 'USD';

            const lineItems: ExtractedLineItem[] = Array.isArray(o.lineItems)
                ? o.lineItems
                    .slice(0, 100)
                    .filter((li): li is Record<string, unknown> => Boolean(li && typeof li === 'object'))
                    .map((li) => ({
                        description: safeStr(li.description, 160) || 'Line Item',
                        quantity: Math.max(0, safeFinite(li.quantity, 1)),
                        unitPrice: safeFinite(li.unitPrice, 0),
                        lineTotal: safeFinite(li.lineTotal, 0),
                    }))
                : [];

            records.push(
                evaluateRecordMathAndConfidence({
                    id: safeStr(o.id, 64) || `import-${Date.now()}-${i}`,
                    fileName: safeStr(o.fileName, 160) || `Imported_Doc_${i + 1}.pdf`,
                    source,
                    documentType,
                    vendorName: safeStr(o.vendorName, 120) || 'Unknown Vendor',
                    invoiceNumber: safeStr(o.invoiceNumber, 64),
                    issueDate: normalizeDateString(safeStr(o.issueDate, 20), 'auto'),
                    dueDate: normalizeDateString(safeStr(o.dueDate, 20), 'auto'),
                    currency,
                    subtotal: safeFinite(o.subtotal, 0),
                    discountAmount: safeFinite(o.discountAmount, 0),
                    taxAmount: safeFinite(o.taxAmount, 0),
                    tipOrShipping: safeFinite(o.tipOrShipping, 0),
                    grandTotal: safeFinite(o.grandTotal, 0),
                    vendorTaxId: safeStr(o.vendorTaxId, 64),
                    paymentReference: safeStr(o.paymentReference, 64),
                    category,
                    lineItems,
                    mathStatus: 'partial',
                    mathDelta: 0,
                    confidenceScore: 50,
                    isDuplicate: false,
                    ignoreDuplicate: Boolean(o.ignoreDuplicate),
                    extractionError: safeStr(o.extractionError, 240) || undefined,
                    warnings: [],
                    rawText: typeof o.rawText === 'string' ? o.rawText.slice(0, 20000) : '',
                })
            );
        }

        if (records.length === 0) {
            return { records: null, error: 'No valid invoice records were found in this JSON file.' };
        }
        return { records };
    } catch {
        return { records: null, error: 'Invalid JSON file — please upload an exported extracted_invoices_audit.json file.' };
    }
}

export function recomputeBatchAudit(rawRecords: ExtractedInvoiceRecord[]): BatchExtractionAudit {
    const seenInvKey = new Map<string, string>();
    const seenDateKey = new Map<string, string>();
    const totalsByCurrency: Record<string, { spend: number; tax: number; count: number }> = {};
    const totalsByCategory: Record<string, { count: number; total: number }> = {};
    const totalsByCategoryByCurrency: Record<string, Record<string, { count: number; total: number }>> = {};

    let matchedCount = 0;
    let needsReviewCount = 0;
    let duplicateCount = 0;
    let totalLineItems = 0;

    const records = rawRecords.map((orig) => {
        const rec = evaluateRecordMathAndConfidence({ ...orig, isDuplicate: false, duplicateOfId: undefined });
        const normVendor = rec.vendorName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const invKey = rec.invoiceNumber ? `${normVendor}|${rec.invoiceNumber.toLowerCase()}|${rec.grandTotal.toFixed(2)}` : '';
        const dateKey = rec.issueDate && Math.abs(rec.grandTotal) > 0 ? `${normVendor}|${rec.issueDate}|${rec.grandTotal.toFixed(2)}` : '';

        let dupOf: string | undefined;
        if (!rec.ignoreDuplicate) {
            if (invKey && seenInvKey.has(invKey)) {
                dupOf = seenInvKey.get(invKey);
            } else if (dateKey && seenDateKey.has(dateKey)) {
                dupOf = seenDateKey.get(dateKey);
            }
        }

        if (invKey && !seenInvKey.has(invKey)) seenInvKey.set(invKey, rec.id);
        if (dateKey && !seenDateKey.has(dateKey)) seenDateKey.set(dateKey, rec.id);

        if (dupOf) {
            rec.isDuplicate = true;
            rec.duplicateOfId = dupOf;
            rec.warnings.push('Potential DUPLICATE invoice/receipt detected in this batch (excluded from QBO/Xero exports unless marked unique).');
            duplicateCount++;
        }

        if (rec.mathStatus === 'matched') matchedCount++;
        if (rec.mathStatus === 'mismatch' || rec.confidenceScore < 70 || Boolean(rec.extractionError)) {
            needsReviewCount++;
        }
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

            if (!totalsByCategoryByCurrency[rec.currency]) {
                totalsByCategoryByCurrency[rec.currency] = {};
            }
            if (!totalsByCategoryByCurrency[rec.currency][rec.category]) {
                totalsByCategoryByCurrency[rec.currency][rec.category] = { count: 0, total: 0 };
            }
            totalsByCategoryByCurrency[rec.currency][rec.category].count++;
            totalsByCategoryByCurrency[rec.currency][rec.category].total = round2(
                totalsByCategoryByCurrency[rec.currency][rec.category].total + rec.grandTotal
            );
        }

        return rec;
    });

    const isSingleCurrency = Object.keys(totalsByCurrency).length <= 1;

    return {
        totalDocs: records.length,
        matchedCount,
        needsReviewCount,
        duplicateCount,
        totalLineItems,
        isSingleCurrency,
        totalsByCurrency,
        totalsByCategory,
        totalsByCategoryByCurrency,
        records,
    };
}

// ============================================================================
// 6. 6 ACCOUNTING-READY EXPORTERS (LAZY XLSX + FULL CWE-1236 SAFE)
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

/**
 * Synchronous exporter for lightweight CSV and JSON formats (zero xlsx bundle cost).
 */
export function exportExtractedInvoices(
    audit: BatchExtractionAudit,
    format: SyncAccountingExportFormat,
    customXeroCodes?: Partial<Record<ExpenseCategory, string>>
): ExportedInvoiceFile {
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
        const header = ['*BillNo', '*Supplier', '*BillDate', '*DueDate', 'Category', 'Description', 'NetAmount', 'TaxAmount', 'GrandTotal', 'Currency'];
        const lines = [
            formatCsvRow(header),
            ...audit.records
                .filter((r) => !r.isDuplicate)
                .map((r) => {
                    const net = round2(r.subtotal !== 0 ? r.subtotal - (r.discountAmount || 0) + r.tipOrShipping : r.grandTotal - r.taxAmount);
                    return formatCsvRow([
                        r.invoiceNumber || r.fileName,
                        r.vendorName,
                        r.issueDate,
                        r.dueDate || r.issueDate,
                        r.category,
                        `${r.documentType} - ${r.fileName}`,
                        net,
                        r.taxAmount,
                        r.grandTotal,
                        r.currency,
                    ]);
                }),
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
                .map((r) => {
                    // B-03 fix: Subtract taxAmount on partial parses (subtotal === 0) so Xero never double-taxes
                    const unitNet =
                        r.subtotal !== 0
                            ? round2(r.subtotal - (r.discountAmount || 0) + r.tipOrShipping)
                            : round2(r.grandTotal - r.taxAmount);
                    const accountCode =
                        customXeroCodes?.[r.category]?.trim() ||
                        DEFAULT_XERO_ACCOUNT_CODES[r.category] ||
                        '429';
                    return formatCsvRow([
                        r.vendorName,
                        r.invoiceNumber || r.fileName,
                        r.issueDate,
                        r.dueDate || r.issueDate,
                        `${r.category} (${r.documentType} - ${r.fileName})`,
                        1,
                        unitNet,
                        accountCode,
                        Math.abs(r.taxAmount) > 0 ? 'Tax on Purchases' : 'Tax Exempt',
                        r.currency,
                    ]);
                }),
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

    // clean_csv
    const header = [
        'File', 'Type', 'Vendor', 'Invoice_No', 'Issue_Date', 'Due_Date', 'Currency',
        'Subtotal', 'Discount', 'Tax_VAT', 'Tip_Shipping', 'Grand_Total', 'Category',
        'Vendor_Tax_ID', 'Payment_Ref', 'Math_Status', 'Confidence_%', 'Duplicate', 'Warnings',
    ];
    const lines = [
        formatCsvRow(header),
        ...audit.records.map((r) =>
            formatCsvRow([
                r.fileName, r.documentType, r.vendorName, r.invoiceNumber, r.issueDate, r.dueDate,
                r.currency, r.subtotal, r.discountAmount || 0, r.taxAmount, r.tipOrShipping, r.grandTotal,
                r.category, r.vendorTaxId, r.paymentReference, r.mathStatus.toUpperCase(),
                r.confidenceScore, r.isDuplicate ? 'DUPLICATE' : 'Unique', r.warnings.join(' | '),
            ])
        ),
    ];
    return {
        fileName: 'extracted_invoices_clean.csv',
        mimeType: 'text/csv;charset=utf-8;',
        textContent: '\uFEFF' + lines.join('\r\n'),
    };
}

/**
 * Async exporter that dynamically loads SheetJS (`xlsx`) only when Excel export is clicked (B-01 fix),
 * preserving exact 3-sheet accountant workbook structure and CWE-1236 sanitization.
 */
export async function exportExtractedInvoicesAsync(
    audit: BatchExtractionAudit,
    format: AccountingExportFormat,
    customXeroCodes?: Partial<Record<ExpenseCategory, string>>
): Promise<ExportedInvoiceFile> {
    if (format !== 'xlsx') {
        return exportExtractedInvoices(audit, format, customXeroCodes);
    }

    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const wsSummary = XLSX.utils.aoa_to_sheet([
        [
            'File', 'Type', 'Vendor', 'Invoice #', 'Issue Date', 'Due Date', 'Currency',
            'Subtotal', 'Discount', 'Tax / VAT', 'Tip / Ship', 'Grand Total', 'Category',
            'Tax ID', 'Payment Ref', 'Math Audit', 'Confidence %', 'Duplicate', 'Warnings',
        ],
        ...audit.records.map((r) => [
            sanitizeCsvCell(r.fileName), r.documentType, sanitizeCsvCell(r.vendorName),
            sanitizeCsvCell(r.invoiceNumber), sanitizeCsvCell(r.issueDate), sanitizeCsvCell(r.dueDate), sanitizeCsvCell(r.currency),
            r.subtotal, r.discountAmount || 0, r.taxAmount, r.tipOrShipping, r.grandTotal,
            sanitizeCsvCell(r.category), sanitizeCsvCell(r.vendorTaxId), sanitizeCsvCell(r.paymentReference),
            r.mathStatus.toUpperCase(), r.confidenceScore, r.isDuplicate ? 'DUPLICATE' : 'Unique',
            sanitizeCsvCell(r.warnings.join(' | ')),
        ]),
    ]);
    wsSummary['!cols'] = Array(19).fill({ wch: 16 });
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
                sanitizeCsvCell(r.currency),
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

    const categoryRows: Array<Array<string | number>> = [];
    for (const [cur, catMap] of Object.entries(audit.totalsByCategoryByCurrency)) {
        for (const [cat, v] of Object.entries(catMap)) {
            categoryRows.push([sanitizeCsvCell(cur), sanitizeCsvCell(cat), v.count, v.total]);
        }
    }

    const wsAudit = XLSX.utils.aoa_to_sheet([
        ['Currency Spend & Tax Summary (Unique Docs)', 'Docs', 'Total Spend', 'Total Tax / VAT'],
        ...Object.entries(audit.totalsByCurrency).map(([cur, v]) => [sanitizeCsvCell(cur), v.count, v.spend, v.tax]),
        ['', '', '', ''],
        ['Expense Category Breakdown (By Currency)', 'Category', 'Docs', 'Total Amount'],
        ...categoryRows,
    ]);
    wsAudit['!cols'] = [{ wch: 36 }, { wch: 24 }, { wch: 14 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsAudit, 'Category_And_Tax_Audit');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: 'batch_invoices_accountant_workbook.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}

// ============================================================================
// 7. 5 GLOBAL SAMPLE INVOICES, RECEIPTS & CREDIT NOTES (INSTANT DEMO)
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
VAT Number: DE812871812
IBAN: DE89370400440532013000
Dedicated Server AX102   2   500,00   1.000,00 EUR
Managed Firewall   1   234,56   234,56 EUR
Nettobetrag / Subtotal: 1.234,56 €
Rabatt / Discount: -34,56 €
MwSt 19%: 228,00 €
Gesamtsumme / Grand Total: 1.428,00 €`,
    },
    {
        fileName: 'Soho_Bistro_London_Receipt.jpg',
        rawText: `Soho Kitchen & Bistro Ltd
RECEIPT
Receipt #: POS-9921
Date: 29/11/2026
VAT Reg No: GB999999973
2x Grilled Sea Bass   £48.00
2x Sparkling Water   £8.00
Subtotal: £56.00
VAT (20%): £11.20
Tip / Gratuity: £8.40
Total Paid: £75.60 GBP
Mastercard ****8819`,
    },
    {
        fileName: 'AWS_Cloud_CreditNote_US.pdf',
        rawText: `Amazon Web Services, Inc.
CREDIT NOTE
Credit Note Number: CN-2026-0091
Issue Date: November 25, 2026
EIN: 91-1646860
Subtotal: $100.00
Sales Tax (8.25%): $8.25
Total Credit: $108.25 USD`,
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
// END OF FILE: batchInvoiceExtractorEngine.ts