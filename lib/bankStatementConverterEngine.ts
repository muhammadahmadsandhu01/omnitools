/**
 * KivaroTools Client-Side Bank Statement PDF to Clean CSV/Excel Engine (v2.0 - Enterprise Edition)
 *
 * 100% browser-local financial ledger extraction, normalization, mathematical balance
 * reconciliation, multi-month batch deduplication, local categorization, PII masking,
 * and 8-format accounting export (3-Sheet XLSX, RFC-4180 CSV, QuickBooks 3/4-Col,
 * Xero, Wave/Zoho, OFX 2.1.1 / QBO XML, and Structured JSON).
 *
 * Zero server uploads. Zero React dependencies. Deterministic integer-cent math.
 */

import {
    extractPdfPagesFallback,
    groupSpansIntoLines,
    loadBrowserPdfJs,
    type PdfPageExtraction,
    type PdfTextSpan,
} from './pdfClientEngine';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type DateFormatPreference = 'auto' | 'DMY' | 'MDY' | 'ISO';
export type NumberLocalePreference = 'auto' | 'US_UK' | 'EU_DOT_THOUSANDS';
export type StatementOrder = 'ascending' | 'descending' | 'unknown';
export type ReconciliationStatus = 'verified' | 'mismatch' | 'unverified';

export type ExportPresetId =
    | 'xlsx_enterprise'
    | 'csv_standard'
    | 'csv_qbo_3col'
    | 'csv_qbo_4col'
    | 'csv_xero'
    | 'csv_wave'
    | 'ofx_qbo'
    | 'json_structured';

export type SyncExportPresetId = Exclude<ExportPresetId, 'xlsx_enterprise'>;

export interface ExportBankStatementResult {
    fileName: string;
    mimeType: string;
    textContent?: string;
    binaryContent?: Uint8Array;
}

export type TransactionCategory =
    | 'Income & Payroll'
    | 'Software & SaaS'
    | 'Utilities & Telecom'
    | 'Travel & Transport'
    | 'Dining & Groceries'
    | 'Rent & Facilities'
    | 'Bank Fees & Interest'
    | 'Taxes & Government'
    | 'Transfers & Wires'
    | 'Marketing & Ads'
    | 'Healthcare'
    | 'Insurance'
    | 'Shopping & Supplies'
    | 'Uncategorized';

export interface CustomCategoryRule {
    id: string;
    keyword: string;
    category: TransactionCategory;
}

export interface BankTransaction {
    id: string;
    sourceFile: string;
    pageNumber: number;
    rawDate: string;
    date: string; // Normalized YYYY-MM-DD (or rawDate if unparseable)
    valueDate?: string;
    description: string;
    payee: string;
    reference: string;
    debit: number | null; // Positive magnitude of money out
    credit: number | null; // Positive magnitude of money in
    amount: number; // Signed amount: +credit, -debit
    balance: number | null; // Running balance after transaction
    category: TransactionCategory;
    wrappedLineCount: number;
    confidence: number; // 0 - 100
    reconciliationStatus: ReconciliationStatus;
    expectedBalance: number | null;
    balanceDelta: number | null;
    isDuplicate: boolean;
    excluded: boolean;
    fitId: string; // Deterministic OFX FITID
}

export interface StatementMetadata {
    fileName: string;
    bankNameGuess: string;
    accountNumberMasked: string;
    currencyCode: string;
    currencySymbol: string;
    statementPeriodStart: string | null;
    statementPeriodEnd: string | null;
    inferredYear: number;
    detectedDateOrder: 'DMY' | 'MDY' | 'ISO';
    detectedNumberLocale: 'US_UK' | 'EU_DOT_THOUSANDS';
    statementOrder: StatementOrder;
    pageCount: number;
    isLikelyScanned: boolean;
    ocrUsed: boolean;
    ocrPageCount: number;
    detectedOpeningBalance: number | null;
    detectedClosingBalance: number | null;
    sha256Fingerprint: string;
}

export interface ReconciliationSummary {
    openingBalance: number | null;
    closingBalance: number | null;
    computedClosingBalance: number | null;
    totalCredits: number;
    totalDebits: number;
    netCashFlow: number;
    tieOutDelta: number | null;
    isFullyReconciled: boolean;
    verifiedRowCount: number;
    mismatchRowCount: number;
    unverifiedRowCount: number;
    duplicateRowCount: number;
    overallConfidence: number; // 0 - 100
}

export interface MonthlyCashFlowBucket {
    month: string; // YYYY-MM
    inflow: number;
    outflow: number;
    net: number;
    txCount: number;
}

export interface CategorySpendBucket {
    category: TransactionCategory;
    totalOutflow: number;
    totalInflow: number;
    txCount: number;
    sharePercent: number;
}

export interface BankStatementParseResult {
    metadata: StatementMetadata;
    transactions: BankTransaction[];
    reconciliation: ReconciliationSummary;
    monthlySummary: MonthlyCashFlowBucket[];
    categorySummary: CategorySpendBucket[];
    strippedNoiseLineCount: number;
    warnings: string[];
}

export interface BankStatementParseOptions {
    dateFormat?: DateFormatPreference;
    numberLocale?: NumberLocalePreference;
    flipSigns?: boolean;
    maskPii?: boolean;
    customRules?: CustomCategoryRule[];
    password?: string;
    openingBalanceOverride?: number | null;
    closingBalanceOverride?: number | null;
    enableOcrFallback?: boolean;
    ocrLanguage?: string;
    maxOcrPages?: number;
    onOcrProgress?: (info: { page: number; totalPages: number; status: string; progress: number }) => void;
    shouldAbort?: () => boolean;
}

export interface OcrWordBox {
    text: string;
    confidence?: number;
    bbox: { x0: number; y0: number; x1: number; y1: number };
}

export interface ExportOptions {
    preset: ExportPresetId;
    maskPii?: boolean;
    sanitizeFormulas?: boolean;
    includeExcluded?: boolean;
    includeDuplicates?: boolean;
    dateFormatOutput?: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
}

export class PdfPasswordRequiredError extends Error {
    public readonly code: 'PASSWORD_REQUIRED' | 'INCORRECT_PASSWORD';
    constructor(code: 'PASSWORD_REQUIRED' | 'INCORRECT_PASSWORD', message: string) {
        super(message);
        this.name = 'PdfPasswordRequiredError';
        this.code = code;
    }
}

// ============================================================================
// 2. CONSTANTS & RESOURCE LIMITS
// ============================================================================

export const MAX_PDF_FILE_BYTES = 100 * 1024 * 1024; // 100 MB per PDF
export const MAX_BATCH_FILES = 24; // Up to 2 years of monthly statements
export const MAX_PAGES_PER_PDF = 500;
export const MAX_OCR_PAGES = 25;
export const MAX_OCR_CANVAS_DIMENSION = 2400;
const TESSERACT_CDN_SCRIPT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

const MONTH_MAP: Record<string, number> = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12,
};

const CURRENCY_SIGNATURES: Array<{ regex: RegExp; code: string; symbol: string }> = [
    { regex: /\bPKR\b|Rs\.?\s?\d/i, code: 'PKR', symbol: 'Rs' },
    { regex: /₹|\bINR\b/i, code: 'INR', symbol: '₹' },
    { regex: /£|\bGBP\b/i, code: 'GBP', symbol: '£' },
    { regex: /€|\bEUR\b/i, code: 'EUR', symbol: '€' },
    { regex: /\bAED\b|د\.إ/i, code: 'AED', symbol: 'AED' },
    { regex: /\bSAR\b|﷼/i, code: 'SAR', symbol: 'SAR' },
    { regex: /\bZAR\b|\bR\s?\d[\d,]*\.\d{2}\b/, code: 'ZAR', symbol: 'R' },
    { regex: /\bCAD\b|C\$\s?\d/i, code: 'CAD', symbol: 'C$' },
    { regex: /\bAUD\b|A\$\s?\d/i, code: 'AUD', symbol: 'A$' },
    { regex: /₦|\bNGN\b/i, code: 'NGN', symbol: '₦' },
    { regex: /¥|\bJPY\b/i, code: 'JPY', symbol: '¥' },
    { regex: /\bCHF\b/i, code: 'CHF', symbol: 'CHF' },
    { regex: /\$|\bUSD\b/i, code: 'USD', symbol: '$' },
];

const KNOWN_BANK_PATTERNS: Array<{ regex: RegExp; name: string }> = [
    { regex: /\bJPMORGAN\s+CHASE\b|\bCHASE\s+BANK\b/i, name: 'JPMorgan Chase' },
    { regex: /\bBANK\s+OF\s+AMERICA\b/i, name: 'Bank of America' },
    { regex: /\bWELLS\s+FARGO\b/i, name: 'Wells Fargo' },
    { regex: /\bCITIBANK\b|\bCITI\s+COMMERCIAL\b/i, name: 'Citibank' },
    { regex: /\bCAPITAL\s+ONE\b/i, name: 'Capital One' },
    { regex: /\bMERCURY\b.*\bBANK\b|\bMERCURY\s+TECHNOLOGIES\b/i, name: 'Mercury' },
    { regex: /\bHSBC\b/i, name: 'HSBC' },
    { regex: /\bBARCLAYS\b/i, name: 'Barclays' },
    { regex: /\bLLOYDS\s+BANK\b/i, name: 'Lloyds Bank' },
    { regex: /\bMONZO\b/i, name: 'Monzo' },
    { regex: /\bREVOLUT\b/i, name: 'Revolut' },
    { regex: /\bWISE\s+(PAYMENTS|US|EUROPE)\b|\bTRANSFERWISE\b/i, name: 'Wise' },
    { regex: /\bHABIB\s+BANK\b|\bHBL\b/i, name: 'HBL (Habib Bank)' },
    { regex: /\bMEEZAN\s+BANK\b/i, name: 'Meezan Bank' },
    { regex: /\bBANK\s+ALFALAH\b/i, name: 'Bank Alfalah' },
    { regex: /\bUBL\b|\bUNITED\s+BANK\s+LIMITED\b/i, name: 'UBL' },
    { regex: /\bMCB\s+BANK\b/i, name: 'MCB Bank' },
    { regex: /\bHDFC\s+BANK\b/i, name: 'HDFC Bank' },
    { regex: /\bICICI\s+BANK\b/i, name: 'ICICI Bank' },
    { regex: /\bSTATE\s+BANK\s+OF\s+INDIA\b|\bSBI\b/i, name: 'State Bank of India' },
    { regex: /\bEMIRATES\s+NBD\b/i, name: 'Emirates NBD' },
    { regex: /\bFIRST\s+ABU\s+DHABI\b|\bFAB\b/i, name: 'First Abu Dhabi Bank' },
    { regex: /\bFIRST\s+NATIONAL\s+BANK\b|\bFNB\b/i, name: 'FNB South Africa' },
    { regex: /\bSTANDARD\s+BANK\b/i, name: 'Standard Bank' },
    { regex: /\bDEUTSCHE\s+BANK\b/i, name: 'Deutsche Bank' },
    { regex: /\bCOMMONWEALTH\s+BANK\b|\bCOMMBANK\b/i, name: 'Commonwealth Bank' },
    { regex: /\bRBC\s+ROYAL\s+BANK\b/i, name: 'RBC Royal Bank' },
    { regex: /\bTD\s+CANADA\s+TRUST\b|\bTD\s+BANK\b/i, name: 'TD Bank' },
];

const DEFAULT_CATEGORY_RULES: Array<{ pattern: RegExp; category: TransactionCategory }> = [
    { pattern: /\b(payroll|salary|wages|direct\s*dep|stripe\s*payout|paypal\s*payout|upwork|fiverr|gusto|deel|client\s*invoice|freelance|dividend|interest\s*earned|refund)\b/i, category: 'Income & Payroll' },
    { pattern: /\b(aws|amazon\s*web\s*services|google\s*cloud|gcp|vercel|cloudflare|github|openai|anthropic|figma|notion|slack|zoom|adobe|microsoft\s*365|atlassian|jira|linear|datadog|heroku|digitalocean|shopify|hubspot|mailchimp|namecheap|godaddy)\b/i, category: 'Software & SaaS' },
    { pattern: /\b(electric|water\s*bill|gas\s*bill|wapda|lesco|mepco|k-electric|sui\s*gas|ptcl|nayatel|stormfiber|comcast|xfinity|verizon|at&t|t-mobile|vodafone|bt\s*broadband|british\s*gas|utility|internet|mobile\s*topup)\b/i, category: 'Utilities & Telecom' },
    { pattern: /\b(uber|lyft|careem|indrive|airline|emirates|qatar\s*air|delta|united\s*air|british\s*airways|airbnb|booking\.com|marriott|hilton|hotel|shell|chevron|pso\s*fuel|exxon|fuel|petrol|parking|toll|trainline|amtrak)\b/i, category: 'Travel & Transport' },
    { pattern: /\b(starbucks|mcdonald|kfc|subway|chipotle|uber\s*eats|doordash|deliveroo|foodpanda|grubhub|walmart|costco|tesco|sainsbury|aldi|carrefour|metro\s*cash|whole\s*foods|trader\s*joe|kroger|cafe|coffee|restaurant|bakery|grocery|supermarket)\b/i, category: 'Dining & Groceries' },
    { pattern: /\b(rent|lease|landlord|wework|regus|coworking|mortgage|property\s*mgmt|hoa\s*fee|maintenance)\b/i, category: 'Rent & Facilities' },
    { pattern: /\b(bank\s*fee|service\s*charge|monthly\s*fee|wire\s*fee|atm\s*fee|overdraft|maintenance\s*fee|fx\s*fee|foreign\s*transaction|withholding|fed\s*excise|sms\s*alert\s*fee|card\s*annual\s*fee|interest\s*charge)\b/i, category: 'Bank Fees & Interest' },
    { pattern: /\b(irs|hmrc|fbr|sars|cra|ato|tax\s*payment|vat\s*payment|gst\s*payment|income\s*tax|customs|excise|government\s*fee|secp)\b/i, category: 'Taxes & Government' },
    { pattern: /\b(wire\s*transfer|ach\s*transfer|ibft|raast|neft|rtgs|imps|faster\s*payment|sepa|zelle|venmo|wise\s*transfer|payoneer|internal\s*transfer|own\s*account|credit\s*card\s*payment|autopay)\b/i, category: 'Transfers & Wires' },
    { pattern: /\b(google\s*ads|meta\s*ads|facebook\s*ads|linkedin\s*ads|tiktok\s*ads|twitter\s*ads|bing\s*ads|semrush|ahrefs|advertising)\b/i, category: 'Marketing & Ads' },
    { pattern: /\b(pharmacy|hospital|clinic|dental|doctor|medical|cvs|walgreens|boots\s*pharmacy|lab\s*test|chughtai|shaukat\s*khanum)\b/i, category: 'Healthcare' },
    { pattern: /\b(insurance|geico|allianz|axa|prudential|bupa|state\s*farm|jubilee\s*life|efu\s*life)\b/i, category: 'Insurance' },
    { pattern: /\b(amazon|amzn|apple\s*store|best\s*buy|ikea|daraz|flipkart|ebay|target|office\s*depot|staples|aliexpress)\b/i, category: 'Shopping & Supplies' },
];

const NOISE_LINE_PATTERNS: RegExp[] = [
    /^page\s+\d+\s*(of|\/)\s*\d+$/i,
    /^continued\s+(on|from)\s+(next|previous)\s+page/i,
    /^(this\s+is\s+a\s+computer[\s-]generated|system[\s-]generated)\s+statement/i,
    /^(member\s+fdic|equal\s+housing\s+lender|regulated\s+by\s+the\s+fca|state\s+bank\s+of\s+pakistan)/i,
    /^(please\s+examine\s+this\s+statement|if\s+you\s+notice\s+any\s+discrepancy|for\s+customer\s+service)/i,
    /^(end\s+of\s+statement|statement\s+summary|account\s+summary|important\s+information)/i,
    /^[-_=*•]{4,}$/,
];

// ============================================================================
// 3. INTEGER-CENT & SECURITY UTILITIES
// ============================================================================

export function toCents(n: number): number {
    return Math.round(n * 100);
}

export function fromCents(c: number): number {
    return Math.round(c) / 100;
}

/**
 * Pure TypeScript deterministic 64-bit hex fingerprint (FNV-1a double-width)
 * for instant synchronous FITID generation & non-crypto audit tags, plus
 * Web Crypto SHA-256 for file integrity attestation.
 */
export function computeDeterministicHashHex(input: string): string {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
        const ch = input.charCodeAt(i);
        h1 ^= ch;
        h1 = Math.imul(h1, 0x01000193);
        h2 ^= ch + ((i & 0xff) << 3);
        h2 = Math.imul(h2, 0x85ebca6b);
    }
    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
    return `${p1}${p2}`.toUpperCase();
}

export async function computeFileSha256Hex(bytes: Uint8Array): Promise<string> {
    try {
        if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
            const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
            const digest = await crypto.subtle.digest('SHA-256', buf);
            return Array.from(new Uint8Array(digest))
                .map((b) => b.toString(16).padStart(2, '0'))
                .join('');
        }
    } catch {
        // Fallback below
    }
    // Synchronous deterministic fallback for restricted environments
    let sample = `${bytes.length}:`;
    const step = Math.max(1, Math.floor(bytes.length / 256));
    for (let i = 0; i < bytes.length; i += step) {
        sample += bytes[i].toString(16).padStart(2, '0');
    }
    return computeDeterministicHashHex(sample).toLowerCase().repeat(4).slice(0, 64);
}

/**
 * CWE-1236 Spreadsheet Formula Injection Defense:
 * Neutralizes cells beginning with =, +, -, @, \t, or \r while preserving
 * legitimate negative numeric and currency values.
 */
export function sanitizeSpreadsheetCell(val: string, sanitizeFormulas = true): string {
    const trimmed = String(val ?? '').trim();
    if (!trimmed || !sanitizeFormulas) return trimmed;
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(trimmed)) {
        return trimmed;
    }
    if (/^[=+\-@\t\r]/.test(trimmed)) {
        return "'" + trimmed;
    }
    return trimmed;
}

/**
 * Optional privacy masking for sharing clean CSV/Excel with AI or third parties.
 * Masks IBANs, 10–19 digit account/card numbers, emails, and phone numbers.
 */
export function maskSensitiveFinancialText(text: string): string {
    if (!text) return text;
    let out = text;
    // IBANs (e.g. PK36SCBL0000001123456702, GB29NWBK60161331926819, DE89370400440532013000)
    out = out.replace(/\b([A-Z]{2}\d{2}[A-Z0-9]{8,26})\b/g, (m) => `****${m.slice(-4)}`);
    // Card / Account numbers (10-19 digits with optional spaces or hyphens)
    out = out.replace(/\b\d(?:[ -]?\d){9,18}\b/g, (m) => {
        const digits = m.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 19) return m;
        return `****${digits.slice(-4)}`;
    });
    // Email addresses
    out = out.replace(/\b([A-Za-z0-9._%+-]{1,64})@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, '[MASKED_EMAIL]');
    return out;
}

// ============================================================================
// 4. GLOBAL DATE & NUMBER PARSERS
// ============================================================================

export interface ParsedNumberToken {
    value: number;
    hasExplicitSign: boolean;
    isDebitHint: boolean; // DR, -, or ()
    isCreditHint: boolean; // CR or +
    raw: string;
}

/**
 * Detects whether the document uses European number formatting (1.234,56)
 * vs US/UK/South-Asian formatting (1,234.56 or 1,25,000.00).
 */
export function detectNumberLocale(fullText: string): 'US_UK' | 'EU_DOT_THOUSANDS' {
    const euMatches = fullText.match(/\b\d{1,3}(?:\.\d{3})+,\d{2}\b/g) || [];
    const usMatches = fullText.match(/\b\d{1,3}(?:,\d{2,3})+\.\d{2}\b/g) || [];
    if (euMatches.length > usMatches.length && euMatches.length >= 2) {
        return 'EU_DOT_THOUSANDS';
    }
    // Check standalone decimal commas like 45,00 when decimal dots are absent
    if (usMatches.length === 0) {
        const commaDec = fullText.match(/\b\d+,\d{2}\b/g) || [];
        const dotDec = fullText.match(/\b\d+\.\d{2}\b/g) || [];
        if (commaDec.length > dotDec.length * 2 && commaDec.length >= 3) {
            return 'EU_DOT_THOUSANDS';
        }
    }
    return 'US_UK';
}

/**
 * Parses a financial amount string in US/UK, EU, Indian/Pakistani, Accounting (),
 * trailing minus, or DR/CR notation.
 */
export function parseFinancialNumber(
    rawInput: string,
    locale: 'US_UK' | 'EU_DOT_THOUSANDS' = 'US_UK'
): ParsedNumberToken | null {
    if (!rawInput) return null;
    let s = rawInput.trim();
    if (!s) return null;

    // Reject pure dates or reference IDs without decimal or currency when clearly a date
    if (/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}$/.test(s)) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;

    let isDebitHint = false;
    let isCreditHint = false;
    let hasExplicitSign = false;

    // Check DR / CR markers
    if (/\b(DR|DEBIT)\b/i.test(s)) {
        isDebitHint = true;
        hasExplicitSign = true;
        s = s.replace(/\b(DR|DEBIT)\b/gi, '').trim();
    } else if (/\b(CR|CREDIT)\b/i.test(s)) {
        isCreditHint = true;
        hasExplicitSign = true;
        s = s.replace(/\b(CR|CREDIT)\b/gi, '').trim();
    }

    // Accounting parentheses: (1,250.00)
    if (/^\(.*\)$/.test(s)) {
        isDebitHint = true;
        hasExplicitSign = true;
        s = s.slice(1, -1).trim();
    }

    // Leading or trailing minus / plus (including Unicode minus \u2212)
    s = s.replace(/\u2212/g, '-');
    if (s.startsWith('-')) {
        isDebitHint = true;
        hasExplicitSign = true;
        s = s.slice(1).trim();
    } else if (s.endsWith('-')) {
        isDebitHint = true;
        hasExplicitSign = true;
        s = s.slice(0, -1).trim();
    } else if (s.startsWith('+')) {
        isCreditHint = true;
        hasExplicitSign = true;
        s = s.slice(1).trim();
    }

    // Strip currency symbols and ISO currency prefixes/suffixes
    s = s.replace(/^(USD|EUR|GBP|PKR|INR|AED|SAR|ZAR|CAD|AUD|NGN|JPY|CHF|Rs\.?|C\$|A\$|[$€£¥₹₨₩₦])\s*/i, '');
    s = s.replace(/\s*(USD|EUR|GBP|PKR|INR|AED|SAR|ZAR|CAD|AUD|NGN|JPY|CHF|Rs\.?|[$€£¥₹₨₩₦])$/i, '');
    s = s.trim();

    // After stripping, must only contain digits, separators (comma, dot, space)
    if (!/^\d[\d,.\s]*\d$|^\d$/.test(s)) return null;

    // Guard against long unformatted numbers (account numbers, cheque numbers >= 9 digits with no decimal)
    const digitsOnly = s.replace(/\D/g, '');
    if (!/[.,]/.test(s) && digitsOnly.length >= 8) return null;

    let normalized = s.replace(/\s+/g, '');
    if (locale === 'EU_DOT_THOUSANDS') {
        // 1.234,56 -> 1234.56
        if (normalized.includes(',') && normalized.includes('.')) {
            normalized = normalized.replace(/\./g, '').replace(',', '.');
        } else if (/,\d{1,2}$/.test(normalized)) {
            normalized = normalized.replace(',', '.');
        } else if (/\.\d{3}$/.test(normalized)) {
            normalized = normalized.replace(/\./g, '');
        }
    } else {
        // US/UK/South Asian: 1,25,000.50 -> 125000.50
        // Also handle rare single-comma decimal if there is no dot and exactly 2 decimals after comma
        if (normalized.includes('.') && normalized.includes(',')) {
            normalized = normalized.replace(/,/g, '');
        } else if (normalized.includes(',')) {
            // Check if comma is thousand separator (e.g. 1,200 or 1,25,000)
            if (/,\d{3}(?:,|$)/.test(normalized)) {
                normalized = normalized.replace(/,/g, '');
            } else if (/^\d+,\d{2}$/.test(normalized)) {
                normalized = normalized.replace(',', '.');
            } else {
                normalized = normalized.replace(/,/g, '');
            }
        }
    }

    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) return null;

    const signedValue = isDebitHint ? -Math.abs(parsed) : Math.abs(parsed);
    return {
        value: fromCents(toCents(signedValue)),
        hasExplicitSign,
        isDebitHint,
        isCreditHint,
        raw: rawInput.trim(),
    };
}

/**
 * Extracts a leading date token from a line or cell.
 */
const DATE_TOKEN_REGEX = new RegExp(
    [
        // ISO: 2026-01-15
        '(?:\\d{4}[-/]\\d{1,2}[-/]\\d{1,2})',
        // Numeric DMY or MDY with 2 or 4 digit year: 15/01/2026, 01-15-26, 15.01.2026
        '(?:\\d{1,2}[\\/.-]\\d{1,2}[\\/.-]\\d{2,4})',
        // Named month first: Jan 15, 2026 | Jan 15 2026 | January 15, 2026 | Jan 15
        '(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?\\s+\\d{1,2}(?:,?\\s+\\d{2,4})?)',
        // Day first with named month: 15 Jan 2026 | 15-Jan-2026 | 15 Jan 26 | 15 Jan
        '(?:\\d{1,2}[\\s-]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?(?:[\\s-,]+\\d{2,4})?)',
        // Year-less numeric: 01/15 or 15/01 (only at start of line/cell)
        '(?:\\d{1,2}\\/\\d{1,2})',
    ].join('|'),
    'i'
);

export function extractLeadingDate(text: string): { rawDate: string; rest: string } | null {
    const trimmed = text.trim();
    const match = trimmed.match(new RegExp(`^(${DATE_TOKEN_REGEX.source})(?:\\s+|$)`, 'i'));
    if (!match) return null;
    const rawDate = match[1].trim();
    const rest = trimmed.slice(match[0].length).trim();
    return { rawDate, rest };
}

/**
 * Scans all raw numeric dates in a document to determine DMY vs MDY vs ISO
 * and infers statement year & period boundaries.
 */
export function detectDateOrderAndPeriod(
    fullText: string,
    currencyCode: string,
    preference: DateFormatPreference = 'auto'
): {
    dateOrder: 'DMY' | 'MDY' | 'ISO';
    inferredYear: number;
    periodStart: string | null;
    periodEnd: string | null;
} {
    // Infer year from explicit 4-digit years (2000-2035) in document
    const yearMatches = fullText.match(/\b(20[0-3]\d)\b/g) || [];
    const yearCounts = new Map<number, number>();
    for (const ym of yearMatches) {
        const y = parseInt(ym, 10);
        yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
    }
    let inferredYear = new Date().getFullYear();
    let bestCount = 0;
    for (const [y, c] of yearCounts.entries()) {
        if (c > bestCount) {
            bestCount = c;
            inferredYear = y;
        }
    }

    let dateOrder: 'DMY' | 'MDY' | 'ISO' = 'DMY';
    if (preference !== 'auto') {
        dateOrder = preference;
    } else {
        const isoCount = (fullText.match(/\b20\d{2}-\d{2}-\d{2}\b/g) || []).length;
        const slashDates = fullText.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/g) || [];
        let dmyVotes = 0;
        let mdyVotes = 0;
        for (const token of slashDates) {
            const parts = token.split(/[\/.-]/).map((p) => parseInt(p, 10));
            if (parts.length < 2) continue;
            const [a, b] = parts;
            if (a > 12 && a <= 31 && b >= 1 && b <= 12) dmyVotes += 3;
            else if (b > 12 && b <= 31 && a >= 1 && a <= 12) mdyVotes += 3;
        }
        if (isoCount >= 4 && dmyVotes === 0 && mdyVotes === 0) {
            dateOrder = 'ISO';
        } else if (mdyVotes > dmyVotes) {
            dateOrder = 'MDY';
        } else if (dmyVotes > mdyVotes) {
            dateOrder = 'DMY';
        } else {
            // Fallback to currency/region convention
            dateOrder = currencyCode === 'USD' ? 'MDY' : 'DMY';
        }
    }

    // Try to detect statement period range (e.g. "Statement Period: 01/01/2026 to 31/01/2026")
    let periodStart: string | null = null;
    let periodEnd: string | null = null;
    const periodRegex = new RegExp(
        `(?:statement\\s*period|period|from|covering)[:\\s]+(${DATE_TOKEN_REGEX.source})\\s*(?:to|through|thru|-|–|—)\\s*(${DATE_TOKEN_REGEX.source})`,
        'i'
    );
    const pMatch = fullText.match(periodRegex);
    if (pMatch) {
        periodStart = normalizeDateString(pMatch[1], dateOrder, inferredYear);
        periodEnd = normalizeDateString(pMatch[2], dateOrder, inferredYear);
        if (periodEnd && /^\d{4}-/.test(periodEnd)) {
            inferredYear = parseInt(periodEnd.slice(0, 4), 10);
        }
    }

    return { dateOrder, inferredYear, periodStart, periodEnd };
}

/**
 * Normalizes any supported bank date string to ISO YYYY-MM-DD.
 * Handles Dec -> Jan year rollover when periodStart/periodEnd span across New Year.
 */
export function normalizeDateString(
    rawDate: string,
    dateOrder: 'DMY' | 'MDY' | 'ISO',
    inferredYear: number,
    periodStart?: string | null,
    periodEnd?: string | null
): string {
    const s = rawDate.trim().replace(/,/g, '').replace(/\./g, ' ').replace(/\s+/g, ' ');

    const pad2 = (n: number) => String(n).padStart(2, '0');
    const expandYear = (y: number) => (y < 100 ? (y >= 70 ? 1900 + y : 2000 + y) : y);
    const resolveYearForMonth = (month: number): number => {
        if (periodStart && periodEnd) {
            const sy = parseInt(periodStart.slice(0, 4), 10);
            const ey = parseInt(periodEnd.slice(0, 4), 10);
            if (sy !== ey && month >= 11) return sy;
            if (sy !== ey && month <= 2) return ey;
        }
        return inferredYear;
    };

    // 1. ISO YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = rawDate.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        const mi = parseInt(m, 10);
        const di = parseInt(d, 10);
        if (mi >= 1 && mi <= 12 && di >= 1 && di <= 31) {
            return `${y}-${pad2(mi)}-${pad2(di)}`;
        }
    }

    // 2. Named month first: "Jan 15 2026" or "Jan 15"
    const mFirst = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:\s+(\d{2,4}))?$/);
    if (mFirst) {
        const month = MONTH_MAP[mFirst[1].toLowerCase()];
        const day = parseInt(mFirst[2], 10);
        if (month && day >= 1 && day <= 31) {
            const year = mFirst[3] ? expandYear(parseInt(mFirst[3], 10)) : resolveYearForMonth(month);
            return `${year}-${pad2(month)}-${pad2(day)}`;
        }
    }

    // 3. Day first with named month: "15 Jan 2026", "15-Jan-26", "15 Jan"
    const dFirst = rawDate
        .trim()
        .replace(/,/g, '')
        .match(/^(\d{1,2})[\s-]+([A-Za-z]{3,9})\.?(?:[\s-]+(\d{2,4}))?$/);
    if (dFirst) {
        const day = parseInt(dFirst[1], 10);
        const month = MONTH_MAP[dFirst[2].toLowerCase()];
        if (month && day >= 1 && day <= 31) {
            const year = dFirst[3] ? expandYear(parseInt(dFirst[3], 10)) : resolveYearForMonth(month);
            return `${year}-${pad2(month)}-${pad2(day)}`;
        }
    }

    // 4. Numeric with separators: 15/01/2026, 01/15/26, 01/15
    const numMatch = rawDate.trim().match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/);
    if (numMatch) {
        const a = parseInt(numMatch[1], 10);
        const b = parseInt(numMatch[2], 10);
        let month: number;
        let day: number;
        if (a > 12 && b <= 12) {
            day = a;
            month = b;
        } else if (b > 12 && a <= 12) {
            month = a;
            day = b;
        } else if (dateOrder === 'MDY') {
            month = a;
            day = b;
        } else {
            day = a;
            month = b;
        }
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            const year = numMatch[3] ? expandYear(parseInt(numMatch[3], 10)) : resolveYearForMonth(month);
            return `${year}-${pad2(month)}-${pad2(day)}`;
        }
    }

    return rawDate.trim();
}

export function formatOutputDate(
    isoDate: string,
    format: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY' = 'YYYY-MM-DD'
): string {
    const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return isoDate;
    const [, y, mo, d] = m;
    if (format === 'MM/DD/YYYY') return `${mo}/${d}/${y}`;
    if (format === 'DD/MM/YYYY') return `${d}/${mo}/${y}`;
    return isoDate;
}

// ============================================================================
// 5. PDF EXTRACTION (WITH PASSWORD SUPPORT)
// ============================================================================

export async function extractPdfPagesForBankStatement(
    pdfBytes: Uint8Array,
    password?: string
): Promise<PdfPageExtraction[]> {
    const pdfjs = await loadBrowserPdfJs();
    if (pdfjs) {
        try {
            const loadingTask = (pdfjs.getDocument as unknown as (params: Record<string, unknown>) => {
                promise: Promise<{
                    numPages: number;
                    getPage: (n: number) => Promise<{
                        getViewport: (p: { scale: number; rotation?: number }) => { width: number; height: number };
                        getTextContent: () => Promise<{
                            items: Array<{ str?: string; transform?: number[]; width?: number; height?: number; fontName?: string }>;
                        }>;
                    }>;
                    destroy?: () => void;
                }>;
            })({
                data: pdfBytes.slice(),
                password: password || undefined,
                useSystemFonts: true,
                isEvalSupported: false,
            });

            const doc = await loadingTask.promise;
            const totalPages = Math.min(doc.numPages, MAX_PAGES_PER_PDF);
            const extractions: PdfPageExtraction[] = [];

            for (let p = 1; p <= totalPages; p++) {
                const page = await doc.getPage(p);
                const viewport = page.getViewport({ scale: 1.0 });
                const textContent = await page.getTextContent();
                const spans: PdfTextSpan[] = [];

                for (const item of textContent.items) {
                    const str = (item.str || '').replace(/\u0000/g, '');
                    if (!str.trim()) continue;
                    const t = item.transform || [12, 0, 0, 12, 0, 0];
                    const fontSize = Math.max(4, Math.hypot(t[0], t[1]) || Math.abs(t[3]) || 10);
                    const x = t[4] || 0;
                    const y = t[5] || 0;
                    const width = item.width || str.length * fontSize * 0.5;
                    const height = item.height || fontSize;
                    spans.push({ text: str, x, y, width, height, fontSize, fontName: item.fontName });
                }

                extractions.push(groupSpansIntoLines(p, viewport.width, viewport.height, spans));
            }

            if (typeof doc.destroy === 'function') {
                doc.destroy();
            }
            return extractions;
        } catch (err: unknown) {
            const errObj = err as { name?: string; code?: number; message?: string };
            if (errObj?.name === 'PasswordException' || /password/i.test(errObj?.message || '')) {
                if (errObj?.code === 2 || password) {
                    throw new PdfPasswordRequiredError('INCORRECT_PASSWORD', 'Incorrect PDF password. Please try again.');
                }
                throw new PdfPasswordRequiredError(
                    'PASSWORD_REQUIRED',
                    'This bank statement PDF is password-protected. Enter the PDF password to unlock it locally.'
                );
            }
            // Fall through to pure-JS fallback
        }
    }

    return extractPdfPagesFallback(pdfBytes);
}


// ============================================================================
// 5B. ON-DEMAND LOCAL WEBASSEMBLY OCR ENGINE (FOR SCANNED PAPER PDFS)
// ============================================================================

interface BrowserTesseractWorker {
    recognize: (image: HTMLCanvasElement) => Promise<{
        data: {
            words?: OcrWordBox[];
            text?: string;
        };
    }>;
    terminate: () => Promise<void>;
}

interface BrowserTesseractGlobal {
    createWorker: (
        lang?: string,
        oem?: number,
        options?: { logger?: (m: { status?: string; progress?: number }) => void }
    ) => Promise<BrowserTesseractWorker>;
}

let tesseractLoadPromise: Promise<BrowserTesseractGlobal | null> | null = null;

/**
 * Loads Tesseract.js v5 WebAssembly OCR engine on-demand in the browser.
 * Runs 100% locally in a Web Worker — zero images or PDFs leave the device.
 */
export async function loadBrowserTesseract(): Promise<BrowserTesseractGlobal | null> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return null;
    }
    const win = window as unknown as { Tesseract?: BrowserTesseractGlobal };
    if (win.Tesseract) return win.Tesseract;
    if (tesseractLoadPromise) return tesseractLoadPromise;

    tesseractLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = TESSERACT_CDN_SCRIPT;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.onload = () => {
            if (win.Tesseract) resolve(win.Tesseract);
            else reject(new Error('Tesseract WASM loaded but global object was not initialized.'));
        };
        script.onerror = () => {
            tesseractLoadPromise = null;
            reject(new Error('Failed to load local WebAssembly OCR script.'));
        };
        document.head.appendChild(script);
    });

    try {
        return await tesseractLoadPromise;
    } catch {
        return null;
    }
}

/**
 * Pure coordinate mapper: converts OCR word pixel bounding boxes (top-left origin)
 * into bottom-up PDF point PdfTextSpan[] so scanned pages flow through the exact
 * same spatial column clustering & reconciliation pipeline as digital PDFs.
 */
export function convertOcrWordsToPdfSpans(
    words: OcrWordBox[],
    canvasWidth: number,
    canvasHeight: number,
    pdfWidth: number,
    pdfHeight: number
): PdfTextSpan[] {
    if (!words || words.length === 0 || canvasWidth <= 0 || canvasHeight <= 0) return [];
    const scaleX = pdfWidth / canvasWidth;
    const scaleY = pdfHeight / canvasHeight;
    const spans: PdfTextSpan[] = [];

    for (const w of words) {
        const clean = (w.text || '').replace(/\u0000/g, '').trim();
        if (!clean) continue;
        // Skip ultra-low-confidence stray specks (< 25%) unless numeric punctuation
        if (typeof w.confidence === 'number' && w.confidence < 25 && !/[\d.,$£€-]/.test(clean)) {
            continue;
        }
        const x = w.bbox.x0 * scaleX;
        const width = Math.max(2, (w.bbox.x1 - w.bbox.x0) * scaleX);
        const height = Math.max(6, (w.bbox.y1 - w.bbox.y0) * scaleY);
        // Flip Y from top-down canvas pixels to bottom-up PDF points
        const y = Math.max(0, pdfHeight - w.bbox.y1 * scaleY);
        spans.push({
            text: clean,
            x,
            y,
            width,
            height,
            fontSize: Math.min(24, Math.max(7, height * 0.85)),
        });
    }
    return spans;
}

/**
 * Checks whether a single PDF page lacks a selectable text layer (scanned image).
 */
export function isPageLikelyScanned(page: PdfPageExtraction): boolean {
    const charCount = page.rawText.replace(/\s+/g, '').length;
    return charCount < 25 || page.spans.length < 5;
}

/**
 * Renders scanned PDF pages onto an offscreen canvas at 2.2x DPI and runs
 * local WebAssembly OCR to populate PdfTextSpan[] coordinates.
 */
export async function runLocalWasmOcrOnScannedPages(
    pdfBytes: Uint8Array,
    existingPages: PdfPageExtraction[],
    options: {
        password?: string;
        ocrLanguage?: string;
        maxOcrPages?: number;
        onOcrProgress?: (info: { page: number; totalPages: number; status: string; progress: number }) => void;
        shouldAbort?: () => boolean;
    } = {}
): Promise<{ pages: PdfPageExtraction[]; ocrPageCount: number }> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return { pages: existingPages, ocrPageCount: 0 };
    }

    const scannedIndices: number[] = [];
    existingPages.forEach((p, idx) => {
        if (isPageLikelyScanned(p)) scannedIndices.push(idx);
    });
    if (scannedIndices.length === 0) {
        return { pages: existingPages, ocrPageCount: 0 };
    }

    const pdfjs = await loadBrowserPdfJs();
    const tesseract = await loadBrowserTesseract();
    if (!pdfjs || !tesseract) {
        return { pages: existingPages, ocrPageCount: 0 };
    }

    const limit = Math.min(scannedIndices.length, options.maxOcrPages ?? MAX_OCR_PAGES);
    const targetIndices = scannedIndices.slice(0, limit);
    const updatedPages = [...existingPages];
    let ocrPageCount = 0;

    let currentPageIdx = 0;
    const worker = await tesseract.createWorker(options.ocrLanguage || 'eng', 1, {
        logger: (m) => {
            if (options.onOcrProgress && m.status) {
                options.onOcrProgress({
                    page: currentPageIdx + 1,
                    totalPages: targetIndices.length,
                    status: m.status,
                    progress: Math.round((m.progress || 0) * 100),
                });
            }
        },
    });

    const loadingTask = (pdfjs.getDocument as unknown as (params: Record<string, unknown>) => {
        promise: Promise<{
            getPage: (n: number) => Promise<{
                getViewport: (p: { scale: number }) => { width: number; height: number };
                render: (p: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => {
                    promise: Promise<void>;
                };
            }>;
            destroy?: () => void;
        }>;
    })({
        data: pdfBytes.slice(),
        password: options.password || undefined,
        useSystemFonts: true,
        isEvalSupported: false,
    });

    let doc: Awaited<typeof loadingTask.promise> | null = null;
    const canvas = document.createElement('canvas');
    try {
        doc = await loadingTask.promise;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return { pages: existingPages, ocrPageCount: 0 };

        for (let i = 0; i < targetIndices.length; i++) {
            if (options.shouldAbort?.()) break;
            currentPageIdx = i;
            const pageArrayIdx = targetIndices[i];
            const basePage = existingPages[pageArrayIdx];
            const pdfPage = await doc.getPage(basePage.pageNumber);
            const baseViewport = pdfPage.getViewport({ scale: 1.0 });
            const maxSide = Math.max(baseViewport.width, baseViewport.height, 1);
            const safeScale = Math.min(2.2, MAX_OCR_CANVAS_DIMENSION / maxSide);
            const viewport = pdfPage.getViewport({ scale: safeScale });

            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await pdfPage.render({ canvasContext: ctx, viewport }).promise;
            if (options.shouldAbort?.()) break;
            const ocrResult = await worker.recognize(canvas);
            const words = ocrResult?.data?.words || [];
            const spans = convertOcrWordsToPdfSpans(
                words,
                canvas.width,
                canvas.height,
                basePage.width || 612,
                basePage.height || 792
            );

            if (spans.length > 0) {
                updatedPages[pageArrayIdx] = {
                    ...basePage,
                    ...groupSpansIntoLines(
                        basePage.pageNumber,
                        basePage.width || 612,
                        basePage.height || 792,
                        spans
                    ),
                };
                ocrPageCount++;
            }
        }
    } finally {
        canvas.width = 0;
        canvas.height = 0;
        await worker.terminate();
        if (doc && typeof doc.destroy === 'function') {
            doc.destroy();
        }
    }

    return { pages: updatedPages, ocrPageCount };
}

// ============================================================================
// 6. HEADER DETECTION, NOISE STRIPPING & SPATIAL PARSER
// ============================================================================

interface ColumnLayout {
    dateX: number;
    descriptionX: number;
    referenceX: number | null;
    debitX: number | null;
    creditX: number | null;
    amountX: number | null;
    balanceX: number | null;
    headerLineIndex: number;
}

function detectCurrency(fullText: string): { code: string; symbol: string } {
    for (const sig of CURRENCY_SIGNATURES) {
        if (sig.regex.test(fullText)) {
            return { code: sig.code, symbol: sig.symbol };
        }
    }
    return { code: 'USD', symbol: '$' };
}

function detectBankName(fullText: string): string {
    for (const b of KNOWN_BANK_PATTERNS) {
        if (b.regex.test(fullText)) return b.name;
    }
    return 'Commercial / Retail Bank Statement';
}

function detectMaskedAccountNumber(fullText: string): string {
    const ibanMatch = fullText.match(/\b([A-Z]{2}\d{2}[A-Z0-9]{10,24})\b/);
    if (ibanMatch) return `****${ibanMatch[1].slice(-4)}`;
    const acctMatch = fullText.match(/(?:account\s*(?:no|number|#)|a\/c\s*no)[:.\s]*([A-Z0-9*-]{4,24})/i);
    if (acctMatch) {
        const clean = acctMatch[1].replace(/\s+/g, '');
        return `****${clean.slice(-4)}`;
    }
    return 'Not Detected';
}

function detectSummaryBalance(
    lines: string[],
    kind: 'opening' | 'closing',
    locale: 'US_UK' | 'EU_DOT_THOUSANDS'
): number | null {
    const regex =
        kind === 'opening'
            ? /\b(opening\s*balance|beginning\s*balance|previous\s*balance|balance\s*brought\s*forward|balance\s*b\/f|start(?:ing)?\s*balance|bal\s*b\/f)\b/i
            : /\b(closing\s*balance|ending\s*balance|new\s*balance|balance\s*carried\s*forward|balance\s*c\/f|final\s*balance|current\s*balance|bal\s*c\/f)\b/i;

    const candidates = kind === 'opening' ? lines : [...lines].reverse();
    for (const line of candidates) {
        if (!regex.test(line)) continue;
        // Extract the rightmost number token on this line
        const tokens = line.match(/(?:\(?[-+]?(?:[$€£¥₹₨₩₦]|PKR|USD|EUR|GBP|INR|AED|SAR|ZAR|Rs\.?)?\s?\d[\d,.\s]*\d(?:\s?(?:DR|CR))?\)?)/gi);
        if (!tokens || tokens.length === 0) continue;
        for (let i = tokens.length - 1; i >= 0; i--) {
            const rawTok = tokens[i].trim();
            // Reject bare 4-digit years (e.g., 2026) or unformatted integers without decimal/currency/DR-CR
            const hasDecimalOrCurrency = /[.,]\d{2}\b|[$€£¥₹₨₩₦]|\b(?:USD|EUR|GBP|PKR|INR|AED|SAR|ZAR|CAD|AUD|Rs\.?|DR|CR)\b/i.test(rawTok);
            if (!hasDecimalOrCurrency) continue;
            const parsed = parseFinancialNumber(rawTok, locale);
            if (parsed !== null) return parsed.value;
        }
    }
    return null;
}

/**
 * Finds repeating header/footer strings across multi-page PDFs so they can be stripped.
 */
function buildRepeatingNoiseSet(pages: PdfPageExtraction[]): Set<string> {
    const noise = new Set<string>();
    if (pages.length < 2) return noise;

    const lineFreq = new Map<string, number>();
    for (const page of pages) {
        const seenOnPage = new Set<string>();
        const topBandY = page.height * 0.85;
        const bottomBandY = page.height * 0.15;
        for (const line of page.lines) {
            // Only treat lines in top/bottom page margin bands as repeating headers/footers
            if (line.y < topBandY && line.y > bottomBandY) continue;
            const norm = line.text.trim().replace(/\d+/g, '#').toLowerCase();
            if (norm.length < 6) continue;
            // Don't strip actual transaction lines
            if (extractLeadingDate(line.text)) continue;
            if (!seenOnPage.has(norm)) {
                seenOnPage.add(norm);
                lineFreq.set(norm, (lineFreq.get(norm) || 0) + 1);
            }
        }
    }

    for (const [norm, count] of lineFreq.entries()) {
        if (count >= Math.min(pages.length, 2) && count >= pages.length * 0.6) {
            noise.add(norm);
        }
    }
    return noise;
}

function isBoilerplateNoiseLine(text: string, repeatingNoise: Set<string>): boolean {
    const trimmed = text.trim();
    if (!trimmed) return true;
    for (const p of NOISE_LINE_PATTERNS) {
        if (p.test(trimmed)) return true;
    }
    const norm = trimmed.replace(/\d+/g, '#').toLowerCase();
    if (repeatingNoise.has(norm)) return true;
    return false;
}

/**
 * Detects table header row and column X-coordinates on a page.
 */
function detectColumnLayout(page: PdfPageExtraction): ColumnLayout | null {
    for (let i = 0; i < page.lines.length; i++) {
        const line = page.lines[i];
        const lower = line.text.toLowerCase();
        const hasDate = /\b(date|posted|trans\s*date|txn\s*date|value\s*date)\b/.test(lower);
        const hasDesc = /\b(description|details|particulars|narration|merchant|transaction|memo|payee)\b/.test(lower);
        const hasMoney = /\b(debit|credit|withdrawal|deposit|money\s*out|money\s*in|paid\s*out|paid\s*in|amount|balance|dr|cr|charges|payments)\b/.test(lower);

        if (hasDate && (hasDesc || hasMoney)) {
            let dateX = 40;
            let descriptionX = 110;
            let referenceX: number | null = null;
            let debitX: number | null = null;
            let creditX: number | null = null;
            let amountX: number | null = null;
            let balanceX: number | null = null;

            for (const span of line.items) {
                const t = span.text.trim().toLowerCase();
                const cx = span.x + span.width / 2;
                if (/\b(date|posted|txn)\b/.test(t) && dateX === 40) dateX = cx;
                else if (/\b(description|details|particulars|narration|merchant|memo|transaction)\b/.test(t)) descriptionX = cx;
                else if (/\b(ref|reference|cheque|check|chq|doc)\b/.test(t)) referenceX = cx;
                else if (/\b(debit|withdrawal|withdrawals|money\s*out|paid\s*out|charges|dr|out)\b/.test(t)) debitX = cx;
                else if (/\b(credit|deposit|deposits|money\s*in|paid\s*in|payments|cr|in)\b/.test(t)) creditX = cx;
                else if (/\b(amount|amt)\b/.test(t)) amountX = cx;
                else if (/\b(balance|bal|running)\b/.test(t)) balanceX = cx;
            }

            return {
                dateX,
                descriptionX,
                referenceX,
                debitX,
                creditX,
                amountX,
                balanceX,
                headerLineIndex: i,
            };
        }
    }
    return null;
}

function isSummaryOrTotalRow(desc: string): boolean {
    return /\b(opening\s*balance|beginning\s*balance|closing\s*balance|ending\s*balance|balance\s*brought\s*forward|balance\s*carried\s*forward|balance\s*b\/f|balance\s*c\/f|total\s*debits|total\s*credits|total\s*withdrawals|total\s*deposits|subtotal)\b/i.test(
        desc
    );
}

/**
 * Extracts payee name cleanly from a raw bank narration/description.
 */
export function extractPayeeFromDescription(description: string): string {
    const cleaned = description
        .replace(/\b(POS|ACH|DEBIT|CREDIT|PURCHASE|CARD|AUTH|REF|TXN|ID|TRN|IBFT|RAAST|NEFT|IMPS|WIRE|TRANSFER|PAYMENT|TO|FROM)\b[#:\s-]*/gi, ' ')
        .replace(/\b\d{4,}\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const words = cleaned.split(' ').filter(Boolean).slice(0, 4);
    return words.join(' ') || description.slice(0, 32).trim();
}

export function categorizeTransaction(
    description: string,
    amount: number,
    customRules: CustomCategoryRule[] = []
): TransactionCategory {
    const lower = description.toLowerCase();
    for (const rule of customRules) {
        if (rule.keyword.trim() && lower.includes(rule.keyword.trim().toLowerCase())) {
            return rule.category;
        }
    }
    for (const rule of DEFAULT_CATEGORY_RULES) {
        if (rule.pattern.test(description)) {
            return rule.category;
        }
    }
    if (amount > 0 && /\b(deposit|credit|incoming|received)\b/i.test(description)) {
        return 'Income & Payroll';
    }
    return 'Uncategorized';
}

function extractReferenceNumber(text: string): string {
    const refMatch = text.match(/\b(?:REF|CHQ|CHK|TXN|UTR|FT|TRN|ID)[#:\s-]*([A-Z0-9-]{4,20})\b/i);
    return refMatch ? refMatch[1] : '';
}

/**
 * Core parser operating on extracted PDF pages (also directly testable with synthetic pages!).
 */
export function parseBankStatementPages(
    pages: PdfPageExtraction[],
    fileName = 'statement.pdf',
    sha256Fingerprint = '',
    options: BankStatementParseOptions = {}
): BankStatementParseResult {
    const warnings: string[] = [];
    const fullText = pages.map((p) => p.rawText).join('\n');
    const allLinesFlat = pages.flatMap((p) => p.lines.map((l) => l.text));

    // Scanned PDF detection
    const totalChars = fullText.replace(/\s+/g, '').length;
    const totalSpans = pages.reduce((acc, p) => acc + p.spans.length, 0);
    const isLikelyScanned = pages.length > 0 && (totalChars < Math.max(30, pages.length * 25) || totalSpans < 6);
    if (isLikelyScanned) {
        warnings.push(
            'This PDF appears to be a scanned image without an embedded selectable text layer. Download a digital PDF directly from your online banking portal for 100% precision.'
        );
    }

    const currency = detectCurrency(fullText);
    const bankNameGuess = detectBankName(fullText);
    const accountNumberMasked = detectMaskedAccountNumber(fullText);
    const detectedNumberLocale =
        options.numberLocale && options.numberLocale !== 'auto'
            ? options.numberLocale
            : detectNumberLocale(fullText);

    const { dateOrder, inferredYear, periodStart, periodEnd } = detectDateOrderAndPeriod(
        fullText,
        currency.code,
        options.dateFormat || 'auto'
    );

    const detectedOpeningBalance =
        options.openingBalanceOverride !== undefined && options.openingBalanceOverride !== null
            ? options.openingBalanceOverride
            : detectSummaryBalance(allLinesFlat, 'opening', detectedNumberLocale);

    const detectedClosingBalance =
        options.closingBalanceOverride !== undefined && options.closingBalanceOverride !== null
            ? options.closingBalanceOverride
            : detectSummaryBalance(allLinesFlat, 'closing', detectedNumberLocale);

    const repeatingNoise = buildRepeatingNoiseSet(pages);
    let strippedNoiseLineCount = 0;

    let activeLayout: ColumnLayout | null = null;
    const rawTxList: BankTransaction[] = [];

    for (const page of pages) {
        const pageLayout = detectColumnLayout(page);
        if (pageLayout) {
            activeLayout = pageLayout;
        }

        for (let li = 0; li < page.lines.length; li++) {
            const line = page.lines[li];
            const text = line.text.trim();
            if (!text) continue;

            // Skip table header line itself
            if (pageLayout && li === pageLayout.headerLineIndex) {
                strippedNoiseLineCount++;
                continue;
            }

            if (isBoilerplateNoiseLine(text, repeatingNoise)) {
                strippedNoiseLineCount++;
                continue;
            }

            const dateHit = extractLeadingDate(text);

            if (dateHit) {
                // Check if this is an Opening / Closing Balance line rather than an actual transaction
                if (isSummaryOrTotalRow(dateHit.rest)) {
                    strippedNoiseLineCount++;
                    continue;
                }

                // Parse financial numbers on this line using spatial spans when available
                const numericSpans: Array<{ span: PdfTextSpan; parsed: ParsedNumberToken; cx: number }> = [];
                const textSpans: PdfTextSpan[] = [];

                // Skip spans belonging to the leading date (and optional second Value Date column)
                let dateConsumed = '';
                let rawValueDate = '';
                let checkedValueDate = false;
                for (const sp of line.items) {
                    const spText = sp.text.trim();
                    if (!spText) continue;
                    if (dateConsumed.length < dateHit.rawDate.length) {
                        dateConsumed = (dateConsumed + ' ' + spText).trim();
                        if (spText.length > dateHit.rawDate.length && spText.startsWith(dateHit.rawDate)) {
                            const rem = spText.slice(dateHit.rawDate.length).trim();
                            if (rem) {
                                const valDateHit = extractLeadingDate(rem);
                                if (valDateHit) {
                                    rawValueDate = valDateHit.rawDate;
                                    checkedValueDate = true;
                                    if (valDateHit.rest) textSpans.push({ ...sp, text: valDateHit.rest });
                                } else {
                                    textSpans.push({ ...sp, text: rem });
                                }
                            }
                        }
                        continue;
                    }

                    // Check if the immediate next span is a Value Date column (common in EU/UK/IN/PK banks)
                    if (!checkedValueDate && textSpans.length === 0 && numericSpans.length === 0) {
                        checkedValueDate = true;
                        const valDateHit = extractLeadingDate(spText);
                        if (valDateHit) {
                            rawValueDate = valDateHit.rawDate;
                            if (valDateHit.rest) {
                                textSpans.push({ ...sp, text: valDateHit.rest });
                            }
                            continue;
                        }
                    }

                    const num = parseFinancialNumber(spText, detectedNumberLocale);
                    if (num !== null) {
                        numericSpans.push({ span: sp, parsed: num, cx: sp.x + sp.width / 2 });
                    } else {
                        textSpans.push(sp);
                    }
                }

                // Fallback if single-span line (e.g. space/tab separated text)
                if (numericSpans.length === 0 && line.items.length <= 2) {
                    const splitParts = dateHit.rest.split(/\t|\s{2,}/).map((p) => p.trim()).filter(Boolean);
                    const descParts: string[] = [];
                    for (let idx = 0; idx < splitParts.length; idx++) {
                        const num = parseFinancialNumber(splitParts[idx], detectedNumberLocale);
                        if (num !== null) {
                            numericSpans.push({
                                span: { text: splitParts[idx], x: 300 + idx * 80, y: line.y, width: 60, height: 10, fontSize: line.fontSize },
                                parsed: num,
                                cx: 330 + idx * 80,
                            });
                        } else {
                            descParts.push(splitParts[idx]);
                        }
                    }
                    if (descParts.length > 0 && textSpans.length === 0) {
                        textSpans.push({
                            text: descParts.join(' '),
                            x: 110,
                            y: line.y,
                            width: 180,
                            height: 10,
                            fontSize: line.fontSize,
                        });
                    }
                }

                // If still no numeric amounts on a date-prefixed line, skip (likely statement date header)
                if (numericSpans.length === 0) {
                    strippedNoiseLineCount++;
                    continue;
                }

                // Sort numeric spans left-to-right
                numericSpans.sort((a, b) => a.cx - b.cx);

                let debit: number | null = null;
                let credit: number | null = null;
                let balance: number | null = null;

                // Classify numeric spans using detected column X-coordinates or heuristic position
                if (activeLayout && (activeLayout.debitX !== null || activeLayout.creditX !== null)) {
                    // Two-column Debit / Credit layout
                    for (const ns of numericSpans) {
                        const dists: Array<{ col: 'debit' | 'credit' | 'balance'; dist: number }> = [];
                        if (activeLayout.debitX !== null) dists.push({ col: 'debit', dist: Math.abs(ns.cx - activeLayout.debitX) });
                        if (activeLayout.creditX !== null) dists.push({ col: 'credit', dist: Math.abs(ns.cx - activeLayout.creditX) });
                        if (activeLayout.balanceX !== null) dists.push({ col: 'balance', dist: Math.abs(ns.cx - activeLayout.balanceX) });
                        dists.sort((a, b) => a.dist - b.dist);
                        const best = dists[0]?.col;
                        if (best === 'debit' && debit === null) debit = Math.abs(ns.parsed.value);
                        else if (best === 'credit' && credit === null) credit = Math.abs(ns.parsed.value);
                        else if (best === 'balance' && balance === null) balance = ns.parsed.value;
                        else if (balance === null) balance = ns.parsed.value;
                    }
                } else if (numericSpans.length >= 3) {
                    // Heuristic: [Debit, Credit, Balance] or [Amount1, Amount2, Balance]
                    const last = numericSpans[numericSpans.length - 1];
                    balance = last.parsed.value;
                    const prev1 = numericSpans[numericSpans.length - 2];
                    const prev2 = numericSpans[numericSpans.length - 3];
                    if (Math.abs(prev2.parsed.value) > 0) debit = Math.abs(prev2.parsed.value);
                    if (Math.abs(prev1.parsed.value) > 0) credit = Math.abs(prev1.parsed.value);
                } else if (numericSpans.length === 2) {
                    // [Amount, Balance]
                    const amtTok = numericSpans[0].parsed;
                    balance = numericSpans[1].parsed.value;
                    if (amtTok.isDebitHint || amtTok.value < 0) {
                        debit = Math.abs(amtTok.value);
                    } else if (amtTok.isCreditHint) {
                        credit = Math.abs(amtTok.value);
                    } else if (activeLayout?.debitX && activeLayout?.creditX) {
                        const dDebit = Math.abs(numericSpans[0].cx - activeLayout.debitX);
                        const dCredit = Math.abs(numericSpans[0].cx - activeLayout.creditX);
                        if (dDebit <= dCredit) debit = Math.abs(amtTok.value);
                        else credit = Math.abs(amtTok.value);
                    } else {
                        // Will be refined during balance reconciliation if unsigned
                        credit = Math.abs(amtTok.value);
                    }
                } else if (numericSpans.length === 1) {
                    // Single amount column (e.g. Credit Card statement without running balance)
                    const amtTok = numericSpans[0].parsed;
                    if (amtTok.isDebitHint || amtTok.value < 0) {
                        debit = Math.abs(amtTok.value);
                    } else if (amtTok.isCreditHint) {
                        credit = Math.abs(amtTok.value);
                    } else {
                        // Default unsigned single-column to debit if description suggests purchase, else credit
                        const rawDesc = textSpans.map((s) => s.text).join(' ');
                        if (/\b(payment|deposit|credit|refund|salary|payout)\b/i.test(rawDesc)) {
                            credit = Math.abs(amtTok.value);
                        } else {
                            debit = Math.abs(amtTok.value);
                        }
                    }
                }

                // Apply optional sign flip (for credit card statements where charges are positive)
                if (options.flipSigns) {
                    const oldDebit = debit;
                    debit = credit;
                    credit = oldDebit;
                }

                const rawDesc = textSpans
                    .map((s) => s.text.trim())
                    .filter(Boolean)
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                if (isSummaryOrTotalRow(rawDesc)) {
                    strippedNoiseLineCount++;
                    continue;
                }

                const isoDate = normalizeDateString(dateHit.rawDate, dateOrder, inferredYear, periodStart, periodEnd);
                const isoValueDate = rawValueDate
                    ? normalizeDateString(rawValueDate, dateOrder, inferredYear, periodStart, periodEnd)
                    : undefined;
                const signedAmount = fromCents(toCents((credit ?? 0) - (debit ?? 0)));
                const description = options.maskPii ? maskSensitiveFinancialText(rawDesc) : rawDesc;
                const payee = extractPayeeFromDescription(description);
                const reference = extractReferenceNumber(rawDesc);
                const category = categorizeTransaction(description, signedAmount, options.customRules);

                const txIndex = rawTxList.length;
                const fitId = computeDeterministicHashHex(
                    `${fileName}|${isoDate}|${description.toLowerCase()}|${toCents(signedAmount)}|${txIndex}`
                );

                rawTxList.push({
                    id: `tx_${txIndex + 1}_${fitId.slice(0, 6)}`,
                    sourceFile: fileName,
                    pageNumber: page.pageNumber,
                    rawDate: dateHit.rawDate,
                    date: isoDate,
                    valueDate: isoValueDate,
                    description: description || 'Bank Transaction',
                    payee,
                    reference,
                    debit: debit !== null && debit > 0 ? fromCents(toCents(debit)) : null,
                    credit: credit !== null && credit > 0 ? fromCents(toCents(credit)) : null,
                    amount: signedAmount,
                    balance: balance !== null ? fromCents(toCents(balance)) : null,
                    category,
                    wrappedLineCount: 0,
                    confidence: 92,
                    reconciliationStatus: 'unverified',
                    expectedBalance: null,
                    balanceDelta: null,
                    isDuplicate: false,
                    excluded: false,
                    fitId,
                });
            } else if (rawTxList.length > 0) {
                // Potential multi-line wrapped description continuation!
                // Only stitch if line has NO standalone financial amounts and is not a section header
                const hasMoneyToken = line.items.some((sp) => parseFinancialNumber(sp.text, detectedNumberLocale) !== null);
                const isSectionTitle = /^(deposits|withdrawals|checks\s*paid|electronic\s*withdrawals|other\s*debits|daily\s*ending\s*balance|transaction\s*details)/i.test(text);

                if (!hasMoneyToken && !isSectionTitle && !isSummaryOrTotalRow(text) && text.length <= 160) {
                    const prevTx = rawTxList[rawTxList.length - 1];
                    // Only stitch onto the same page or immediately continuing next page (max 4 wrapped lines)
                    if (prevTx.wrappedLineCount < 4 && (prevTx.pageNumber === page.pageNumber || li <= 2)) {
                        const addition = options.maskPii ? maskSensitiveFinancialText(text) : text;
                        prevTx.description = `${prevTx.description} ${addition}`.replace(/\s+/g, ' ').trim();
                        prevTx.wrappedLineCount += 1;
                        prevTx.payee = extractPayeeFromDescription(prevTx.description);
                        if (!prevTx.reference) prevTx.reference = extractReferenceNumber(text);
                        prevTx.category = categorizeTransaction(prevTx.description, prevTx.amount, options.customRules);
                    }
                } else {
                    strippedNoiseLineCount++;
                }
            } else {
                strippedNoiseLineCount++;
            }
        }
    }

    // Run Mathematical Reconciliation Engine (also auto-fixes unsigned single-column ambiguity!)
    const { transactions, statementOrder, reconciliation } = reconcileTransactions(
        rawTxList,
        detectedOpeningBalance,
        detectedClosingBalance,
        !options.flipSigns
    );

    const monthlySummary = buildMonthlySummary(transactions);
    const categorySummary = buildCategorySummary(transactions);

    return {
        metadata: {
            fileName,
            bankNameGuess,
            accountNumberMasked,
            currencyCode: currency.code,
            currencySymbol: currency.symbol,
            statementPeriodStart: periodStart || (transactions[0]?.date ?? null),
            statementPeriodEnd: periodEnd || (transactions[transactions.length - 1]?.date ?? null),
            inferredYear,
            detectedDateOrder: dateOrder,
            detectedNumberLocale,
            statementOrder,
            pageCount: pages.length,
            isLikelyScanned,
            ocrUsed: false,
            ocrPageCount: 0,
            detectedOpeningBalance,
            detectedClosingBalance,
            sha256Fingerprint,
        },
        transactions,
        reconciliation,
        monthlySummary,
        categorySummary,
        strippedNoiseLineCount,
        warnings,
    };
}

// ============================================================================
// 7. MATHEMATICAL RECONCILIATION & SIGN AUTO-DISAMBIGUATION
// ============================================================================

export function reconcileTransactions(
    inputTransactions: BankTransaction[],
    openingBalance: number | null,
    closingBalance: number | null,
    allowSignAutoCorrection = true
): {
    transactions: BankTransaction[];
    statementOrder: StatementOrder;
    reconciliation: ReconciliationSummary;
} {
    const txs = inputTransactions.map((t) => ({ ...t }));
    for (const t of txs) {
        if (t.excluded || t.isDuplicate) {
            t.reconciliationStatus = 'unverified';
            t.expectedBalance = null;
            t.balanceDelta = null;
        }
    }
    const active = txs.filter((t) => !t.excluded && !t.isDuplicate);

    // Detect ascending vs descending order by testing balance continuity
    let ascMatches = 0;
    let descMatches = 0;
    for (let i = 1; i < active.length; i++) {
        const prev = active[i - 1];
        const cur = active[i];
        if (prev.balance === null || cur.balance === null) continue;
        const prevC = toCents(prev.balance);
        const curC = toCents(cur.balance);
        const curAmtC = toCents(cur.amount);
        const prevAmtC = toCents(prev.amount);

        if (Math.abs(prevC + curAmtC - curC) <= 1 || Math.abs(prevC - curAmtC - curC) <= 1) {
            ascMatches++;
        }
        if (Math.abs(curC + prevAmtC - prevC) <= 1 || Math.abs(curC - prevAmtC - prevC) <= 1) {
            descMatches++;
        }
    }

    let statementOrder: StatementOrder = 'ascending';
    if (descMatches > ascMatches) {
        statementOrder = 'descending';
    } else if (active.length >= 2 && ascMatches === 0 && descMatches === 0) {
        if (active[0].date > active[active.length - 1].date) {
            statementOrder = 'descending';
        }
    }

    // Chronological view for math verification
    const chrono = statementOrder === 'descending' ? [...active].reverse() : active;

    let runningBalanceCents: number | null = openingBalance !== null ? toCents(openingBalance) : null;
    let verifiedRowCount = 0;
    let mismatchRowCount = 0;
    let unverifiedRowCount = 0;

    for (let i = 0; i < chrono.length; i++) {
        const tx = chrono[i];

        // If first row has no opening balance, anchor from row 0's balance
        if (i === 0 && runningBalanceCents === null && tx.balance !== null) {
            runningBalanceCents = toCents(tx.balance);
            tx.reconciliationStatus = 'verified';
            tx.expectedBalance = tx.balance;
            tx.balanceDelta = 0;
            tx.confidence = 96;
            verifiedRowCount++;
            continue;
        }

        if (runningBalanceCents !== null && tx.balance !== null) {
            const actualCents = toCents(tx.balance);
            const txAmtCents = toCents(tx.amount);
            const expectedCents = runningBalanceCents + txAmtCents;

            if (Math.abs(expectedCents - actualCents) <= 1) {
                tx.reconciliationStatus = 'verified';
                tx.expectedBalance = fromCents(expectedCents);
                tx.balanceDelta = 0;
                tx.confidence = 99;
                verifiedRowCount++;
            } else if (allowSignAutoCorrection && Math.abs(runningBalanceCents - txAmtCents - actualCents) <= 1) {
                // Unsigned amount had inverted debit/credit sign — auto-correct using balance proof!
                const oldDebit = tx.debit;
                tx.debit = tx.credit;
                tx.credit = oldDebit;
                tx.amount = fromCents(-txAmtCents);
                tx.reconciliationStatus = 'verified';
                tx.expectedBalance = fromCents(actualCents);
                tx.balanceDelta = 0;
                tx.confidence = 98;
                verifiedRowCount++;
            } else {
                tx.reconciliationStatus = 'mismatch';
                tx.expectedBalance = fromCents(expectedCents);
                tx.balanceDelta = fromCents(actualCents - expectedCents);
                tx.confidence = 55;
                mismatchRowCount++;
            }
            // Advance running balance from actual statement balance so 1 bad row doesn't cascade errors
            runningBalanceCents = actualCents;
        } else {
            tx.reconciliationStatus = 'unverified';
            tx.expectedBalance = null;
            tx.balanceDelta = null;
            tx.confidence = 85;
            unverifiedRowCount++;
            if (runningBalanceCents !== null) {
                runningBalanceCents += toCents(tx.amount);
            }
        }
    }

    let totalCreditsCents = 0;
    let totalDebitsCents = 0;
    for (const tx of active) {
        if (tx.credit) totalCreditsCents += toCents(tx.credit);
        if (tx.debit) totalDebitsCents += toCents(tx.debit);
    }
    const netCashFlowCents = totalCreditsCents - totalDebitsCents;

    const effectiveOpening =
        openingBalance !== null
            ? openingBalance
            : chrono.length > 0 && chrono[0].balance !== null
                ? fromCents(toCents(chrono[0].balance) - toCents(chrono[0].amount))
                : null;

    const effectiveClosing =
        closingBalance !== null
            ? closingBalance
            : chrono.length > 0 && chrono[chrono.length - 1].balance !== null
                ? chrono[chrono.length - 1].balance
                : null;

    const computedClosingBalance =
        effectiveOpening !== null ? fromCents(toCents(effectiveOpening) + netCashFlowCents) : null;

    const tieOutDelta =
        computedClosingBalance !== null && effectiveClosing !== null
            ? fromCents(toCents(effectiveClosing) - toCents(computedClosingBalance))
            : null;

    const isFullyReconciled =
        active.length > 0 &&
        mismatchRowCount === 0 &&
        (tieOutDelta === null ? verifiedRowCount > 0 : Math.abs(toCents(tieOutDelta)) <= 1);

    const overallConfidence =
        active.length === 0
            ? 0
            : Math.round(active.reduce((sum, t) => sum + t.confidence, 0) / active.length);

    const duplicateRowCount = txs.filter((t) => t.isDuplicate).length;

    return {
        transactions: txs,
        statementOrder,
        reconciliation: {
            openingBalance: effectiveOpening,
            closingBalance: effectiveClosing,
            computedClosingBalance,
            totalCredits: fromCents(totalCreditsCents),
            totalDebits: fromCents(totalDebitsCents),
            netCashFlow: fromCents(netCashFlowCents),
            tieOutDelta,
            isFullyReconciled,
            verifiedRowCount,
            mismatchRowCount,
            unverifiedRowCount,
            duplicateRowCount,
            overallConfidence,
        },
    };
}

// ============================================================================
// 8. ANALYTICS & MULTI-STATEMENT BATCH MERGER
// ============================================================================

export function buildMonthlySummary(transactions: BankTransaction[]): MonthlyCashFlowBucket[] {
    const map = new Map<string, { inflowCents: number; outflowCents: number; txCount: number }>();
    for (const tx of transactions) {
        if (tx.excluded || tx.isDuplicate) continue;
        const month = /^\d{4}-\d{2}/.test(tx.date) ? tx.date.slice(0, 7) : 'Unknown';
        const cur = map.get(month) || { inflowCents: 0, outflowCents: 0, txCount: 0 };
        if (tx.credit) cur.inflowCents += toCents(tx.credit);
        if (tx.debit) cur.outflowCents += toCents(tx.debit);
        cur.txCount += 1;
        map.set(month, cur);
    }
    return Array.from(map.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, v]) => ({
            month,
            inflow: fromCents(v.inflowCents),
            outflow: fromCents(v.outflowCents),
            net: fromCents(v.inflowCents - v.outflowCents),
            txCount: v.txCount,
        }));
}

export function buildCategorySummary(transactions: BankTransaction[]): CategorySpendBucket[] {
    const map = new Map<TransactionCategory, { outflowCents: number; inflowCents: number; txCount: number }>();
    let grandOutflowCents = 0;
    for (const tx of transactions) {
        if (tx.excluded || tx.isDuplicate) continue;
        const cur = map.get(tx.category) || { outflowCents: 0, inflowCents: 0, txCount: 0 };
        if (tx.debit) {
            cur.outflowCents += toCents(tx.debit);
            grandOutflowCents += toCents(tx.debit);
        }
        if (tx.credit) cur.inflowCents += toCents(tx.credit);
        cur.txCount += 1;
        map.set(tx.category, cur);
    }

    return Array.from(map.entries())
        .map(([category, v]) => ({
            category,
            totalOutflow: fromCents(v.outflowCents),
            totalInflow: fromCents(v.inflowCents),
            txCount: v.txCount,
            sharePercent: grandOutflowCents > 0 ? Math.round((v.outflowCents / grandOutflowCents) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.totalOutflow - a.totalOutflow || b.totalInflow - a.totalInflow);
}

/**
 * Merges multiple parsed bank statements chronologically and detects overlapping
 * duplicate transactions across adjacent monthly PDFs.
 */
export function mergeParsedStatements(results: BankStatementParseResult[]): BankStatementParseResult {
    if (results.length === 1) return results[0];

    const allTxs: BankTransaction[] = [];
    const seenFirstSource = new Map<string, string>();

    // Sort results by earliest transaction date
    const sortedResults = [...results].sort((a, b) => {
        const da = a.metadata.statementPeriodStart || '';
        const db = b.metadata.statementPeriodStart || '';
        return da.localeCompare(db);
    });

    for (const res of sortedResults) {
        const ordered =
            res.metadata.statementOrder === 'descending' ? [...res.transactions].reverse() : res.transactions;
        for (const tx of ordered) {
            const dedupeKey = `${tx.date}|${tx.description.toLowerCase().slice(0, 48)}|${toCents(tx.amount)}|${tx.balance !== null ? toCents(tx.balance) : 'NB'}`;
            const firstSource = seenFirstSource.get(dedupeKey);
            // B-05 fix: Only flag duplicates across different statement files so legitimate identical same-day purchases in one PDF are preserved
            const isDuplicate = firstSource !== undefined && firstSource !== tx.sourceFile;
            if (firstSource === undefined) {
                seenFirstSource.set(dedupeKey, tx.sourceFile);
            }
            allTxs.push({
                ...tx,
                isDuplicate,
            });
        }
    }

    const firstMeta = sortedResults[0].metadata;
    const lastMeta = sortedResults[sortedResults.length - 1].metadata;

    const { transactions, reconciliation } = reconcileTransactions(
        allTxs,
        firstMeta.detectedOpeningBalance,
        lastMeta.detectedClosingBalance
    );

    return {
        metadata: {
            ...firstMeta,
            fileName: `${sortedResults.length}_statements_merged.pdf`,
            statementPeriodStart: firstMeta.statementPeriodStart,
            statementPeriodEnd: lastMeta.statementPeriodEnd,
            pageCount: sortedResults.reduce((s, r) => s + r.metadata.pageCount, 0),
            statementOrder: 'ascending',
            ocrUsed: sortedResults.some((r) => r.metadata.ocrUsed),
            ocrPageCount: sortedResults.reduce((s, r) => s + (r.metadata.ocrPageCount || 0), 0),
            detectedOpeningBalance: firstMeta.detectedOpeningBalance,
            detectedClosingBalance: lastMeta.detectedClosingBalance,
            sha256Fingerprint: computeDeterministicHashHex(
                sortedResults.map((r) => r.metadata.sha256Fingerprint).join('|')
            ),
        },
        transactions,
        reconciliation,
        monthlySummary: buildMonthlySummary(transactions),
        categorySummary: buildCategorySummary(transactions),
        strippedNoiseLineCount: sortedResults.reduce((s, r) => s + r.strippedNoiseLineCount, 0),
        warnings: Array.from(new Set(sortedResults.flatMap((r) => r.warnings))),
    };
}

/**
 * Full async entry point for converting a PDF Uint8Array into a parsed statement.
 */
export async function convertBankStatementPdf(
    pdfBytes: Uint8Array,
    fileName = 'bank_statement.pdf',
    options: BankStatementParseOptions = {}
): Promise<BankStatementParseResult> {
    if (pdfBytes.byteLength > MAX_PDF_FILE_BYTES) {
        throw new Error(`File exceeds maximum 100 MB browser-local limit (${Math.round(pdfBytes.byteLength / (1024 * 1024))} MB).`);
    }
    const sha256 = await computeFileSha256Hex(pdfBytes);
    let pages = await extractPdfPagesForBankStatement(pdfBytes, options.password);
    let ocrPageCount = 0;

    if (options.enableOcrFallback !== false && !options.shouldAbort?.() && pages.some((p) => isPageLikelyScanned(p))) {
        const ocrOut = await runLocalWasmOcrOnScannedPages(pdfBytes, pages, {
            password: options.password,
            ocrLanguage: options.ocrLanguage,
            maxOcrPages: options.maxOcrPages,
            onOcrProgress: options.onOcrProgress,
            shouldAbort: options.shouldAbort,
        });
        pages = ocrOut.pages;
        ocrPageCount = ocrOut.ocrPageCount;
    }

    const parsed = parseBankStatementPages(pages, fileName, sha256, options);
    if (ocrPageCount > 0) {
        parsed.metadata.ocrUsed = true;
        parsed.metadata.ocrPageCount = ocrPageCount;
        parsed.metadata.isLikelyScanned = false;
        parsed.warnings = parsed.warnings.filter((w) => !/scanned image/i.test(w));
        parsed.warnings.unshift(
            `Local WebAssembly OCR extracted text from ${ocrPageCount} scanned page(s) in browser RAM. Verify any highlighted math mismatches before exporting.`
        );
    }
    return parsed;
}

// ============================================================================
// 9. 8-FORMAT ENTERPRISE EXPORT STUDIO
// ============================================================================

function formatCsvRow(cells: Array<string | number | null | undefined>, sanitizeFormulas = true): string {
    return cells
        .map((cell) => {
            const str = cell === null || cell === undefined ? '' : String(cell);
            const safe = sanitizeSpreadsheetCell(str, sanitizeFormulas);
            if (/[",\r\n]/.test(safe)) {
                return `"${safe.replace(/"/g, '""')}"`;
            }
            return safe;
        })
        .join(',');
}

function escapeXml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

export function exportBankStatement(
    result: BankStatementParseResult,
    options: Omit<ExportOptions, 'preset'> & { preset: SyncExportPresetId }
): ExportBankStatementResult {
    const sanitize = options.sanitizeFormulas ?? true;
    const mask = options.maskPii ?? false;
    const dateFmt = options.dateFormatOutput ?? 'YYYY-MM-DD';
    const baseName = result.metadata.fileName.replace(/\.pdf$/i, '') || 'bank_statement';

    const rows = result.transactions.filter((tx) => {
        if (!options.includeExcluded && tx.excluded) return false;
        if (!options.includeDuplicates && tx.isDuplicate) return false;
        return true;
    });

    const cleanText = (s: string) => (mask ? maskSensitiveFinancialText(s) : s);

    if (options.preset === 'csv_standard') {
        const header = [
            'Date',
            'Description',
            'Payee',
            'Category',
            'Reference',
            'Debit',
            'Credit',
            'Amount',
            'Balance',
            'Reconciliation_Status',
            'Source_File',
        ];
        const lines = [
            formatCsvRow(header, sanitize),
            ...rows.map((tx) =>
                formatCsvRow(
                    [
                        formatOutputDate(tx.date, dateFmt),
                        cleanText(tx.description),
                        cleanText(tx.payee),
                        tx.category,
                        cleanText(tx.reference),
                        tx.debit !== null ? tx.debit.toFixed(2) : '',
                        tx.credit !== null ? tx.credit.toFixed(2) : '',
                        tx.amount.toFixed(2),
                        tx.balance !== null ? tx.balance.toFixed(2) : '',
                        tx.reconciliationStatus.toUpperCase(),
                        tx.sourceFile,
                    ],
                    sanitize
                )
            ),
        ];
        return {
            fileName: `${baseName}_clean.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (options.preset === 'csv_qbo_3col') {
        const lines = [
            formatCsvRow(['Date', 'Description', 'Amount'], sanitize),
            ...rows.map((tx) =>
                formatCsvRow(
                    [
                        formatOutputDate(tx.date, dateFmt),
                        cleanText(tx.description),
                        tx.amount.toFixed(2),
                    ],
                    sanitize
                )
            ),
        ];
        return {
            fileName: `${baseName}_quickbooks_3col.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (options.preset === 'csv_qbo_4col') {
        const lines = [
            formatCsvRow(['Date', 'Description', 'Credit', 'Debit'], sanitize),
            ...rows.map((tx) =>
                formatCsvRow(
                    [
                        formatOutputDate(tx.date, dateFmt),
                        cleanText(tx.description),
                        tx.credit !== null ? tx.credit.toFixed(2) : '',
                        tx.debit !== null ? tx.debit.toFixed(2) : '',
                    ],
                    sanitize
                )
            ),
        ];
        return {
            fileName: `${baseName}_quickbooks_4col.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (options.preset === 'csv_xero') {
        const lines = [
            formatCsvRow(['*Date', '*Amount', 'Payee', 'Description', 'Reference', 'Cheque Number'], sanitize),
            ...rows.map((tx) =>
                formatCsvRow(
                    [
                        formatOutputDate(tx.date, 'YYYY-MM-DD'),
                        tx.amount.toFixed(2),
                        cleanText(tx.payee),
                        cleanText(tx.description),
                        cleanText(tx.reference),
                        '',
                    ],
                    sanitize
                )
            ),
        ];
        return {
            fileName: `${baseName}_xero.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (options.preset === 'csv_wave') {
        const lines = [
            formatCsvRow(['Date', 'Description', 'Amount', 'Category'], sanitize),
            ...rows.map((tx) =>
                formatCsvRow(
                    [
                        formatOutputDate(tx.date, 'YYYY-MM-DD'),
                        cleanText(tx.description),
                        tx.amount.toFixed(2),
                        tx.category,
                    ],
                    sanitize
                )
            ),
        ];
        return {
            fileName: `${baseName}_wave_zoho.csv`,
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (options.preset === 'ofx_qbo') {
        const nowStamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
        const fallbackYear = new Date().getFullYear();
        const dtStart = (result.metadata.statementPeriodStart || `${fallbackYear}-01-01`).replace(/-/g, '') + '000000';
        const dtEnd = (result.metadata.statementPeriodEnd || `${fallbackYear}-01-31`).replace(/-/g, '') + '235959';
        const curDef = escapeXml(result.metadata.currencyCode || 'USD');
        const acctId = escapeXml(result.metadata.accountNumberMasked.replace(/[^A-Za-z0-9]/g, '') || '0000');

        const trnXml = rows
            .map((tx) => {
                const trnType = tx.amount >= 0 ? 'CREDIT' : 'DEBIT';
                const dtPosted = /^\d{4}-\d{2}-\d{2}$/.test(tx.date)
                    ? tx.date.replace(/-/g, '') + '120000'
                    : nowStamp;
                const name = escapeXml(cleanText(tx.payee).slice(0, 32));
                const memo = escapeXml(cleanText(tx.description).slice(0, 255));
                return [
                    '          <STMTTRN>',
                    `            <TRNTYPE>${trnType}</TRNTYPE>`,
                    `            <DTPOSTED>${dtPosted}</DTPOSTED>`,
                    `            <TRNAMT>${tx.amount.toFixed(2)}</TRNAMT>`,
                    `            <FITID>${escapeXml(tx.fitId)}</FITID>`,
                    `            <NAME>${name}</NAME>`,
                    `            <MEMO>${memo}</MEMO>`,
                    '          </STMTTRN>',
                ].join('\n');
            })
            .join('\n');

        const ledgerBal = (result.reconciliation.closingBalance ?? 0).toFixed(2);
        const ofxXml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<?OFX OFXHEADER="200" VERSION="211" SECURITY="NONE" OLDFILEUID="NONE" NEWFILEUID="NONE"?>',
            '<OFX>',
            '  <SIGNONMSGSRSV1>',
            '    <SONRS>',
            '      <STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS>',
            `      <DTSERVER>${nowStamp}</DTSERVER>`,
            '      <LANGUAGE>ENG</LANGUAGE>',
            '    </SONRS>',
            '  </SIGNONMSGSRSV1>',
            '  <BANKMSGSRSV1>',
            '    <STMTTRNRS>',
            '      <TRNUID>1</TRNUID>',
            '      <STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS>',
            '      <STMTRS>',
            `        <CURDEF>${curDef}</CURDEF>`,
            '        <BANKACCTFROM>',
            '          <BANKID>000000000</BANKID>',
            `          <ACCTID>${acctId}</ACCTID>`,
            '          <ACCTTYPE>CHECKING</ACCTTYPE>',
            '        </BANKACCTFROM>',
            '        <BANKTRANLIST>',
            `          <DTSTART>${dtStart}</DTSTART>`,
            `          <DTEND>${dtEnd}</DTEND>`,
            trnXml,
            '        </BANKTRANLIST>',
            '        <LEDGERBAL>',
            `          <BALAMT>${ledgerBal}</BALAMT>`,
            `          <DTASOF>${dtEnd}</DTASOF>`,
            '        </LEDGERBAL>',
            '      </STMTRS>',
            '    </STMTTRNRS>',
            '  </BANKMSGSRSV1>',
            '</OFX>',
        ].join('\n');

        return {
            fileName: `${baseName}_quickbooks.qbo`,
            mimeType: 'application/x-ofx;charset=utf-8;',
            textContent: ofxXml,
        };
    }

    if (options.preset === 'json_structured') {
        const payload = {
            generator: 'KivaroTools Local Bank Statement Converter v2.0',
            privacy: '100% Client-Side Browser Execution (Zero Server Uploads)',
            metadata: result.metadata,
            reconciliation: result.reconciliation,
            monthlySummary: result.monthlySummary,
            categorySummary: result.categorySummary,
            transactions: rows.map((tx) => ({
                date: formatOutputDate(tx.date, dateFmt),
                ...(tx.valueDate ? { valueDate: formatOutputDate(tx.valueDate, dateFmt) } : {}),
                description: cleanText(tx.description),
                payee: cleanText(tx.payee),
                category: tx.category,
                reference: cleanText(tx.reference),
                debit: tx.debit,
                credit: tx.credit,
                amount: tx.amount,
                balance: tx.balance,
                reconciliationStatus: tx.reconciliationStatus,
                confidence: tx.confidence,
                fitId: tx.fitId,
            })),
        };
        return {
            fileName: `${baseName}_clean.json`,
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify(payload, null, 2),
        };
    }

    throw new Error('Use exportBankStatementAsync for Excel (.xlsx) exports.');
}

/**
 * Async exporter that lazy-loads SheetJS (xlsx) only when exporting Enterprise 3-Sheet Excel (.xlsx),
 * keeping ~400 KB of spreadsheet code out of the initial route bundle.
 */
export async function exportBankStatementAsync(
    result: BankStatementParseResult,
    options: ExportOptions
): Promise<ExportBankStatementResult> {
    if (options.preset !== 'xlsx_enterprise') {
        return exportBankStatement(result, {
            ...options,
            preset: options.preset,
        });
    }

    const XLSX = await import('xlsx');
    const sanitize = options.sanitizeFormulas ?? true;
    const mask = options.maskPii ?? false;
    const dateFmt = options.dateFormatOutput ?? 'YYYY-MM-DD';
    const baseName = result.metadata.fileName.replace(/\.pdf$/i, '') || 'bank_statement';

    const rows = result.transactions.filter((tx) => {
        if (!options.includeExcluded && tx.excluded) return false;
        if (!options.includeDuplicates && tx.isDuplicate) return false;
        return true;
    });

    const cleanText = (s: string) => (mask ? maskSensitiveFinancialText(s) : s);

    const wb = XLSX.utils.book_new();

    // Sheet 1: Transactions (typed numbers + CWE-1236 formula protection on all text cells including Date)
    const txAoa: Array<Array<string | number | null>> = [
        [
            'Date',
            'Description',
            'Payee',
            'Category',
            'Reference',
            'Debit',
            'Credit',
            'Signed Amount',
            'Running Balance',
            'Audit Status',
        ],
        ...rows.map((tx) => [
            sanitizeSpreadsheetCell(formatOutputDate(tx.date, dateFmt), sanitize),
            sanitizeSpreadsheetCell(cleanText(tx.description), sanitize),
            sanitizeSpreadsheetCell(cleanText(tx.payee), sanitize),
            sanitizeSpreadsheetCell(tx.category, sanitize),
            sanitizeSpreadsheetCell(cleanText(tx.reference), sanitize),
            tx.debit,
            tx.credit,
            tx.amount,
            tx.balance,
            tx.reconciliationStatus.toUpperCase(),
        ]),
    ];
    const wsTx = XLSX.utils.aoa_to_sheet(txAoa);
    wsTx['!cols'] = [
        { wch: 13 },
        { wch: 46 },
        { wch: 22 },
        { wch: 20 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 15 },
        { wch: 16 },
        { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

    // Sheet 2: Monthly Cash-Flow Summary
    const monthly = buildMonthlySummary(rows);
    const monthAoa: Array<Array<string | number>> = [
        ['Month', 'Total Inflow', 'Total Outflow', 'Net Cash Flow', 'Transaction Count'],
        ...monthly.map((m) => [m.month, m.inflow, m.outflow, m.net, m.txCount]),
    ];
    const wsMonth = XLSX.utils.aoa_to_sheet(monthAoa);
    wsMonth['!cols'] = [{ wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsMonth, 'Monthly_Summary');

    // Sheet 3: Reconciliation Audit Certificate
    const auditAoa: Array<Array<string | number>> = [
        ['Audit Field', 'Verified Value'],
        ['Source File', sanitizeSpreadsheetCell(result.metadata.fileName, sanitize)],
        ['Detected Bank', sanitizeSpreadsheetCell(result.metadata.bankNameGuess, sanitize)],
        ['Masked Account', sanitizeSpreadsheetCell(result.metadata.accountNumberMasked, sanitize)],
        ['Currency', sanitizeSpreadsheetCell(`${result.metadata.currencyCode} (${result.metadata.currencySymbol})`, sanitize)],
        ['Statement Period', sanitizeSpreadsheetCell(`${result.metadata.statementPeriodStart || 'N/A'} to ${result.metadata.statementPeriodEnd || 'N/A'}`, sanitize)],
        ['Pages Processed', result.metadata.pageCount],
        ['Local WASM OCR Used', result.metadata.ocrUsed ? `YES (${result.metadata.ocrPageCount} scanned page(s))` : 'No (Native Digital PDF)'],
        ['Transactions Exported', rows.length],
        ['Opening Balance', result.reconciliation.openingBalance ?? 'N/A'],
        ['Total Credits (+)', result.reconciliation.totalCredits],
        ['Total Debits (-)', result.reconciliation.totalDebits],
        ['Net Cash Flow', result.reconciliation.netCashFlow],
        ['Computed Closing Balance', result.reconciliation.computedClosingBalance ?? 'N/A'],
        ['Statement Closing Balance', result.reconciliation.closingBalance ?? 'N/A'],
        ['Tie-Out Discrepancy', result.reconciliation.tieOutDelta ?? 0],
        ['Reconciliation Verdict', result.reconciliation.isFullyReconciled ? '100% RECONCILED' : 'REVIEW REQUIRED'],
        ['Input File SHA-256', sanitizeSpreadsheetCell(result.metadata.sha256Fingerprint, sanitize)],
    ];
    const wsAudit = XLSX.utils.aoa_to_sheet(auditAoa);
    wsAudit['!cols'] = [{ wch: 28 }, { wch: 68 }];
    XLSX.utils.book_append_sheet(wb, wsAudit, 'Reconciliation_Audit');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: `${baseName}_clean_enterprise.xlsx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}

// ============================================================================
// 9B. MANUAL TRANSACTION FACTORY & SAVED JSON SESSION RESUME (P1-3)
// ============================================================================

const VALID_TRANSACTION_CATEGORIES = new Set<TransactionCategory>([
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
]);

export function createManualBankTransaction(sourceFile = 'Manual_Entry.pdf'): BankTransaction {
    const today = new Date().toISOString().slice(0, 10);
    const id = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return {
        id,
        sourceFile,
        pageNumber: 1,
        rawDate: today,
        date: today,
        description: 'Manual Transaction',
        payee: 'Manual Transaction',
        reference: '',
        debit: null,
        credit: null,
        amount: 0,
        balance: null,
        category: 'Uncategorized',
        wrappedLineCount: 0,
        confidence: 100,
        reconciliationStatus: 'unverified',
        expectedBalance: null,
        balanceDelta: null,
        isDuplicate: false,
        excluded: false,
        fitId: computeDeterministicHashHex(`${id}|${today}`).slice(0, 24).toUpperCase(),
    };
}

export function parseImportedBankStatementJson(rawText: string): {
    result: BankStatementParseResult | null;
    error?: string;
} {
    try {
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
            return { result: null, error: 'JSON file must contain a "transactions" array exported from this tool.' };
        }
        const rawTxs = parsed.transactions;
        if (rawTxs.length === 0) {
            return { result: null, error: 'The imported JSON file contains zero transactions.' };
        }
        if (rawTxs.length > 5000) {
            return { result: null, error: 'Imported JSON exceeds the 5,000-transaction browser safety limit.' };
        }

        const safeStr = (v: unknown, maxLen: number): string =>
            typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen) : '';
        const safeNullableNum = (v: unknown): number | null => {
            if (v === null || v === undefined || v === '') return null;
            const n = Number(v);
            return Number.isFinite(n) ? Number(n.toFixed(2)) : null;
        };
        const rawMeta = (parsed.metadata && typeof parsed.metadata === 'object'
            ? parsed.metadata
            : {}) as Record<string, unknown>;
        const fileName = safeStr(rawMeta.fileName, 160) || 'Imported_Session.json';
        const currencyCode = safeStr(rawMeta.currencyCode, 8).toUpperCase() || 'USD';
        const currencySymbol = safeStr(rawMeta.currencySymbol, 6) || '$';
        const rawDateOrder = safeStr(rawMeta.detectedDateOrder, 8).toUpperCase();
        const fallbackDateOrder: 'DMY' | 'MDY' | 'ISO' =
            rawDateOrder === 'MDY' || rawDateOrder === 'DMY' || rawDateOrder === 'ISO'
                ? rawDateOrder
                : currencyCode === 'USD'
                    ? 'MDY'
                    : 'DMY';

        const currentYear = new Date().getFullYear();
        const safeIsoDate = (v: unknown): string => {
            const s = safeStr(v, 24);
            if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
            const norm = normalizeDateString(s, fallbackDateOrder, currentYear);
            return norm || new Date().toISOString().slice(0, 10);
        };

        const importedTxs: BankTransaction[] = rawTxs.map((item, idx) => {
            const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const date = safeIsoDate(o.date);
            const description = safeStr(o.description, 320) || 'Imported Transaction';
            const payee = safeStr(o.payee, 120) || extractPayeeFromDescription(description);
            const rawCat = safeStr(o.category, 40) as TransactionCategory;
            const category: TransactionCategory = VALID_TRANSACTION_CATEGORIES.has(rawCat)
                ? rawCat
                : categorizeTransaction(description, safeNullableNum(o.amount) ?? 0);
            const debit = safeNullableNum(o.debit);
            const credit = safeNullableNum(o.credit);
            const rawAmt = safeNullableNum(o.amount);
            const amount =
                rawAmt !== null
                    ? rawAmt
                    : Number(((credit ?? 0) - (debit ?? 0)).toFixed(2));
            const finalDebit = debit !== null ? Math.abs(debit) : amount < 0 ? Math.abs(amount) : null;
            const finalCredit = credit !== null ? Math.abs(credit) : amount > 0 ? amount : null;
            const balance = safeNullableNum(o.balance);
            const fitId =
                safeStr(o.fitId, 32) ||
                computeDeterministicHashHex(`${fileName}|${idx}|${date}|${description}|${amount}`)
                    .slice(0, 24)
                    .toUpperCase();

            return {
                id: `imp_${Date.now()}_${idx}`,
                sourceFile: fileName,
                pageNumber: 1,
                rawDate: date,
                date,
                description,
                payee,
                reference: safeStr(o.reference, 80),
                debit: finalDebit,
                credit: finalCredit,
                amount,
                balance,
                category,
                wrappedLineCount: 0,
                confidence: 95,
                reconciliationStatus: 'unverified',
                expectedBalance: null,
                balanceDelta: null,
                isDuplicate: false,
                excluded: false,
                fitId,
            };
        });

        const openBal = safeNullableNum(rawMeta.detectedOpeningBalance);
        const closeBal = safeNullableNum(rawMeta.detectedClosingBalance);
        const { transactions, statementOrder, reconciliation } = reconcileTransactions(
            importedTxs,
            openBal,
            closeBal,
            false
        );

        const dates = transactions.map((t) => t.date).filter(Boolean).sort();
        const inferredYear = dates[0] ? Number(dates[0].slice(0, 4)) || currentYear : currentYear;
        const metadata: StatementMetadata = {
            fileName,
            bankNameGuess: safeStr(rawMeta.bankNameGuess, 100) || 'Imported JSON Session',
            accountNumberMasked: safeStr(rawMeta.accountNumberMasked, 32) || '****',
            currencyCode,
            currencySymbol,
            statementPeriodStart: safeStr(rawMeta.statementPeriodStart, 20) || dates[0] || null,
            statementPeriodEnd: safeStr(rawMeta.statementPeriodEnd, 20) || dates[dates.length - 1] || null,
            inferredYear,
            detectedDateOrder: 'ISO',
            detectedNumberLocale: 'US_UK',
            statementOrder,
            pageCount: Math.max(1, Number(rawMeta.pageCount) || 1),
            isLikelyScanned: false,
            ocrUsed: Boolean(rawMeta.ocrUsed),
            ocrPageCount: Math.max(0, Number(rawMeta.ocrPageCount) || 0),
            detectedOpeningBalance: openBal,
            detectedClosingBalance: closeBal,
            sha256Fingerprint:
                safeStr(rawMeta.sha256Fingerprint, 80).replace(/[^A-Za-z0-9_-]/g, '') ||
                computeDeterministicHashHex(rawText.slice(0, 4096)),
        };

        return {
            result: {
                metadata,
                transactions,
                reconciliation,
                monthlySummary: buildMonthlySummary(transactions),
                categorySummary: buildCategorySummary(transactions),
                strippedNoiseLineCount: 0,
                warnings: [],
            },
        };
    } catch {
        return { result: null, error: 'Could not parse JSON file. Ensure it is valid UTF-8 JSON.' };
    }
}

// ============================================================================
// 10. BUILT-IN GLOBAL SAMPLE STATEMENTS (ZERO-UPLOAD INSTANT DEMO)
// ============================================================================

export type SampleStatementId = 'us_chase_business' | 'uk_hsbc_business' | 'pk_meezan_commercial';

function makeLine(y: number, cols: Array<{ x: number; text: string }>): PdfPageExtraction['lines'][number] {
    const items: PdfTextSpan[] = cols.map((c) => ({
        text: c.text,
        x: c.x,
        y,
        width: c.text.length * 5.2,
        height: 10,
        fontSize: 10,
    }));
    return {
        y,
        fontSize: 10,
        items,
        text: cols.map((c) => c.text).join('  '),
    };
}

export function buildSampleStatementPages(sampleId: SampleStatementId): {
    fileName: string;
    pages: PdfPageExtraction[];
} {
    if (sampleId === 'uk_hsbc_business') {
        const lines = [
            makeLine(760, [{ x: 40, text: 'HSBC UK Commercial Banking — Business Current Account' }]),
            makeLine(742, [{ x: 40, text: 'Account Number: GB29NWBK60161331926819  |  Statement Period: 01 Jan 2026 to 31 Jan 2026' }]),
            makeLine(716, [{ x: 40, text: 'Balance brought forward' }, { x: 495, text: '£18,450.00' }]),
            makeLine(692, [
                { x: 40, text: 'Date' },
                { x: 110, text: 'Payment details' },
                { x: 340, text: 'Paid out' },
                { x: 420, text: 'Paid in' },
                { x: 495, text: 'Balance' },
            ]),
            makeLine(670, [{ x: 40, text: '02 Jan 2026' }, { x: 110, text: 'FASTER PAYMENT STRIPE PAYOUT UK LTD' }, { x: 420, text: '£6,250.00' }, { x: 495, text: '£24,700.00' }]),
            makeLine(656, [{ x: 110, text: 'REF ST-20260102-8812 LONDON' }]),
            makeLine(636, [{ x: 40, text: '05 Jan 2026' }, { x: 110, text: 'CARD PAYMENT AWS EMEA SARL' }, { x: 340, text: '£412.50' }, { x: 495, text: '£24,287.50' }]),
            makeLine(616, [{ x: 40, text: '09 Jan 2026' }, { x: 110, text: 'DIRECT DEBIT BT BROADBAND BUSINESS' }, { x: 340, text: '£89.99' }, { x: 495, text: '£24,197.51' }]),
            makeLine(596, [{ x: 40, text: '14 Jan 2026' }, { x: 110, text: 'FASTER PAYMENT HMRC VAT RETURN Q4' }, { x: 340, text: '£2,150.00' }, { x: 495, text: '£22,047.51' }]),
            makeLine(576, [{ x: 40, text: '19 Jan 2026' }, { x: 110, text: 'WEWORK LONDON OFFICE RENT JAN' }, { x: 340, text: '£1,800.00' }, { x: 495, text: '£20,247.51' }]),
            makeLine(556, [{ x: 40, text: '24 Jan 2026' }, { x: 110, text: 'CLIENT INVOICE ACME ENTERPRISE UK' }, { x: 420, text: '£4,800.00' }, { x: 495, text: '£25,047.51' }]),
            makeLine(536, [{ x: 40, text: '29 Jan 2026' }, { x: 110, text: 'MONTHLY ACCOUNT SERVICE CHARGE' }, { x: 340, text: '£12.00' }, { x: 495, text: '£25,035.51' }]),
            makeLine(508, [{ x: 40, text: 'Balance carried forward' }, { x: 495, text: '£25,035.51' }]),
            makeLine(40, [{ x: 40, text: 'Page 1 of 1' }]),
        ];
        return {
            fileName: 'hsbc_uk_jan2026_statement.pdf',
            pages: [{ pageNumber: 1, width: 595, height: 842, spans: lines.flatMap((l) => l.items), lines, rawText: lines.map((l) => l.text).join('\n') }],
        };
    }

    if (sampleId === 'pk_meezan_commercial') {
        const lines = [
            makeLine(760, [{ x: 40, text: 'Meezan Bank Limited — Current Account Statement (PKR)' }]),
            makeLine(742, [{ x: 40, text: 'Account No: PK36MEZN0002140105582910  |  Statement Period: 01/02/2026 to 28/02/2026' }]),
            makeLine(716, [{ x: 40, text: 'Opening Balance' }, { x: 495, text: 'Rs 4,50,000.00' }]),
            makeLine(692, [
                { x: 40, text: 'Date' },
                { x: 110, text: 'Particulars' },
                { x: 340, text: 'Debit' },
                { x: 420, text: 'Credit' },
                { x: 495, text: 'Balance' },
            ]),
            makeLine(670, [{ x: 40, text: '03/02/2026' }, { x: 110, text: 'PAYONEER EXPORT REMITTANCE IT SERVICES' }, { x: 420, text: '3,85,000.00' }, { x: 495, text: '8,35,000.00' }]),
            makeLine(656, [{ x: 110, text: 'REF PRC-2026-88912 PSEB ZERO-RATED' }]),
            makeLine(636, [{ x: 40, text: '07/02/2026' }, { x: 110, text: 'BILL PAYMENT MEPCO ELECTRICITY MULTAN' }, { x: 340, text: '28,450.00' }, { x: 495, text: '8,06,550.00' }]),
            makeLine(616, [{ x: 40, text: '10/02/2026' }, { x: 110, text: 'STORMFIBER BUSINESS INTERNET BILL' }, { x: 340, text: '9,500.00' }, { x: 495, text: '7,97,050.00' }]),
            makeLine(596, [{ x: 40, text: '15/02/2026' }, { x: 110, text: 'RAAST IBFT OFFICE RENT FEBRUARY' }, { x: 340, text: '65,000.00' }, { x: 495, text: '7,32,050.00' }]),
            makeLine(576, [{ x: 40, text: '22/02/2026' }, { x: 110, text: 'PSO FUEL STATION POS PURCHASE' }, { x: 340, text: '14,200.00' }, { x: 495, text: '7,17,850.00' }]),
            makeLine(556, [{ x: 40, text: '28/02/2026' }, { x: 110, text: 'WITHHOLDING TAX & SMS ALERT FEE' }, { x: 340, text: '1,150.00' }, { x: 495, text: '7,16,700.00' }]),
            makeLine(528, [{ x: 40, text: 'Closing Balance' }, { x: 495, text: 'Rs 7,16,700.00' }]),
        ];
        return {
            fileName: 'meezan_bank_feb2026_statement.pdf',
            pages: [{ pageNumber: 1, width: 595, height: 842, spans: lines.flatMap((l) => l.items), lines, rawText: lines.map((l) => l.text).join('\n') }],
        };
    }

    // Default: US Chase Business Checking
    const lines = [
        makeLine(760, [{ x: 40, text: 'JPMorgan Chase Bank, N.A. — Chase Business Complete Banking' }]),
        makeLine(742, [{ x: 40, text: 'Account Number: 0000008492017432  |  Statement Period: 01/01/2026 to 01/31/2026' }]),
        makeLine(716, [{ x: 40, text: 'Beginning Balance' }, { x: 495, text: '$42,150.00' }]),
        makeLine(692, [
            { x: 40, text: 'Date' },
            { x: 110, text: 'Description' },
            { x: 340, text: 'Withdrawals' },
            { x: 420, text: 'Deposits' },
            { x: 495, text: 'Balance' },
        ]),
        makeLine(670, [{ x: 40, text: '01/03/2026' }, { x: 110, text: 'ACH CREDIT STRIPE PAYOUT' }, { x: 420, text: '$14,820.50' }, { x: 495, text: '$56,970.50' }]),
        makeLine(656, [{ x: 110, text: 'ORIG CO NAME:STRIPE INC REF #ST90421' }]),
        makeLine(636, [{ x: 40, text: '01/05/2026' }, { x: 110, text: 'CARD PURCHASE CLOUDFLARE INC SAN FRANCISCO CA' }, { x: 340, text: '$250.00' }, { x: 495, text: '$56,720.50' }]),
        makeLine(616, [{ x: 40, text: '01/08/2026' }, { x: 110, text: 'ACH DEBIT GUSTO PAYROLL 40912' }, { x: 340, text: '$8,400.00' }, { x: 495, text: '$48,320.50' }]),
        makeLine(596, [{ x: 40, text: '01/12/2026' }, { x: 110, text: 'GOOGLE ADS CAMPAIGN BILLING' }, { x: 340, text: '$1,245.75' }, { x: 495, text: '$47,074.75' }]),
        makeLine(576, [{ x: 40, text: '01/15/2026' }, { x: 110, text: 'WIRE TRANSFER CLIENT INVOICE #INV-2026-04' }, { x: 420, text: '$9,500.00' }, { x: 495, text: '$56,574.75' }]),
        makeLine(556, [{ x: 40, text: '01/19/2026' }, { x: 110, text: 'AMAZON WEB SERVICES AWS US-EAST' }, { x: 340, text: '$618.40' }, { x: 495, text: '$55,956.35' }]),
        makeLine(536, [{ x: 40, text: '01/23/2026' }, { x: 110, text: 'UBER TRIP SAN FRANCISCO AIRPORT' }, { x: 340, text: '$64.85' }, { x: 495, text: '$55,891.50' }]),
        makeLine(516, [{ x: 40, text: '01/28/2026' }, { x: 110, text: 'STARBUCKS STORE #04192' }, { x: 340, text: '$18.50' }, { x: 495, text: '$55,873.00' }]),
        makeLine(496, [{ x: 40, text: '01/31/2026' }, { x: 110, text: 'DOMESTIC WIRE FEE' }, { x: 340, text: '$25.00' }, { x: 495, text: '$55,848.00' }]),
        makeLine(468, [{ x: 40, text: 'Ending Balance' }, { x: 495, text: '$55,848.00' }]),
        makeLine(40, [{ x: 40, text: 'Page 1 of 1' }]),
    ];
    return {
        fileName: 'chase_business_jan2026_statement.pdf',
        pages: [{ pageNumber: 1, width: 612, height: 792, spans: lines.flatMap((l) => l.items), lines, rawText: lines.map((l) => l.text).join('\n') }],
    };
}
// END OF FILE: bankStatementConverterEngine.ts