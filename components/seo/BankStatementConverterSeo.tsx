import React from 'react';
import Link from 'next/link';

export const BANK_STATEMENT_CONVERTER_FAQS = [
    {
        question: 'Does KivaroTools upload my bank statement PDF to a cloud server or AI API?',
        answer:
            'No. PDF text extraction, spatial column clustering, integer-cent balance reconciliation, auto-categorization, and CSV/Excel/OFX/JSON generation execute locally in your browser memory (RAM) using PDF.js and lazy-loaded SheetJS. If a scanned PDF triggers on-demand WebAssembly OCR, the Tesseract.js engine downloads into your browser and processes each page locally without uploading your PDF or images to any server.',
    },
    {
        question: 'How does live balance reconciliation work, and what do Fix Sign and Match Bal do?',
        answer:
            'The engine checks every active transaction in integer cents against Previous Balance + Credit - Debit = Current Balance across both ascending (oldest-first) and descending (newest-first) statement layouts, alongside an overall Opening + Credits - Debits = Closing tie-out. Click the Math Audit KPI card to filter mismatched rows. In the Audit column, click Fix Sign when flipping Debit and Credit resolves the exact balance delta, or Match Bal to align a misread running balance with the expected figure—both with 25-step Undo support.',
    },
    {
        question: 'Which banks, currencies, and regional number or date formats are supported?',
        answer:
            'Because the parser uses layout-agnostic X/Y glyph coordinates and header detection rather than fixed per-bank templates, it handles digital PDF statements from banks worldwide. It detects US/UK decimals (1,234.56), European decimal commas (1.234,56), South Asian Lakh/Crore grouping (3,85,000.00), accounting parentheses (450.00), DR/CR suffixes, and DMY, MDY, or ISO dates. You can also override Date and Number parsing inside Parsing Options.',
    },
    {
        question: 'Can I convert password-protected bank statement PDFs locally?',
        answer:
            'Yes. When you drop an encrypted PDF, the parser detects the PDF password exception and opens the local unlock bar. Enter your document password and click Unlock Locally (or press Enter). Your password is passed only to the in-browser PDF.js engine in local RAM and is never transmitted over the network.',
    },
    {
        question: 'How are multi-line wrapped descriptions and split stub rows handled?',
        answer:
            'Continuation lines that lack a leading transaction date and standalone balance are stitched back into their parent transaction automatically while displaying a stitched-line count. If a PDF splits a description and its monetary amount across two adjacent rows, click Merge ↑ on the second row—it appends the description and preserves the debit, credit, amount, and balance when merging into a stub row.',
    },
    {
        question: 'Can I merge multiple monthly PDFs without false duplicate flags?',
        answer:
            'Yes. You can upload up to 24 monthly PDF bank statements in one batch (up to 100 MB and 500 digital pages per PDF). The merger consolidates them chronologically and scopes duplicate detection across different source files, so two identical same-day charges inside one statement stay intact while overlapping boundary rows between consecutive monthly PDFs are flagged as DUPLICATE and can be excluded in one click via Exclude All Duplicates.',
    },
    {
        question: 'Which accounting export formats are included, and how does Export Date work?',
        answer:
            'Enterprise Export Studio (8 Formats) includes 3-sheet Enterprise Excel (.xlsx with Transactions, Monthly_Summary, and Reconciliation_Audit), Clean Standard CSV, QuickBooks Online (3-Col), QuickBooks Online (4-Col), Xero Bank Statement CSV, Wave / Zoho Books CSV, OFX 2.1.1 / .QBO XML with deterministic FITIDs, and Structured JSON (plus Copy CSV). The Export Date selector (YYYY-MM-DD, MM/DD/YYYY, or DD/MM/YYYY) applies to Clean Standard CSV, QuickBooks 3-Col/4-Col CSV, and Enterprise Excel, while Xero and Wave keep ISO YYYY-MM-DD.',
    },
    {
        question: 'How do CWE-1236 Safe and Mask IBAN/Card PII protect exported files?',
        answer:
            'When CWE-1236 Safe is enabled (on by default), any text cell starting with =, +, -, or @—including inline-edited Date cells, descriptions, payees, and Excel audit metadata—is prefixed with a leading apostrophe to help prevent spreadsheet formula injection without altering numeric amounts. Enabling Mask IBAN/Card PII redacts IBANs, 10–19 digit account or card numbers (keeping only the last 4 digits), and email addresses across exports.',
    },
    {
        question: 'Does it work on scanned bank statements, and what are the limits and caveats?',
        answer:
            'Yes. With Auto WASM OCR (Scans) enabled inside Parsing Options, image-only PDF pages run locally through WebAssembly Tesseract.js (up to 25 scanned pages per batch, capped at 2,400 px per canvas side, with a live Cancel button). OCR uses the English (eng) trained model, so crisp printed Latin-script scans work best, while faint, skewed, or handwritten statements may require quick inline edits in the Editable Ledger. Native digital PDFs from online banking remain faster and more accurate.',
    },
];

export default function BankStatementConverterSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: BANK_STATEMENT_CONVERTER_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <section className="w-full max-w-5xl mx-auto mt-12 space-y-10 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            {/* 1. Intro Answering Primary Search Intent */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Convert PDF Bank Statements to Clean CSV, Excel &amp; QuickBooks (.QBO) Locally
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Turn digital or scanned PDF bank statements into clean Excel workbooks (<code>.xlsx</code>),
                    QuickBooks Online CSV or <code>.qbo</code>/OFX files, Xero CSV, Wave/Zoho CSV, or structured JSON
                    directly inside your browser. Every file is parsed, balance-reconciled in integer cents, and exported
                    locally in device RAM—with no account registration, no per-page paywalls, and zero cloud uploads of
                    client or personal banking records.
                </p>
            </div>

            {/* 2. Step-by-Step How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Convert &amp; Reconcile a Bank Statement PDF in 4 Steps
                </h2>
                <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong>Load statements or test a sample:</strong> Drag and drop up to 24 PDF statements into the
                        dropzone, try one of the 3 built-in samples under <strong>Try Instant Sample</strong> (
                        <em>US Chase Business (USD)</em>, <em>UK HSBC Commercial (GBP)</em>, or{' '}
                        <em>Pakistan Meezan Bank (PKR)</em>), or click <strong>Import JSON</strong> to resume a previously
                        exported session. Open <strong>Parsing Options</strong> if you need to override date order, number
                        locale, or toggle <strong>Auto WASM OCR (Scans)</strong>. For encrypted files, enter the password
                        and click <strong>Unlock Locally</strong>; during long OCR runs, click <strong>Cancel</strong> at
                        any time to stop cleanly.
                    </li>
                    <li>
                        <strong>Check the KPI strip and isolate issues:</strong> Review <strong>Opening Balance</strong>,{' '}
                        <strong>Total Credits (+)</strong>, <strong>Total Debits (−)</strong>,{' '}
                        <strong>Closing Balance</strong>, and <strong>Math Audit</strong>. Click{' '}
                        <strong>Total Credits (+)</strong>, <strong>Total Debits (−)</strong>, or{' '}
                        <strong>Math Audit</strong> directly to filter the <strong>Editable Ledger</strong> to deposits,
                        withdrawals, or mismatched rows.
                    </li>
                    <li>
                        <strong>Edit inline, fix mismatches, and apply bulk actions:</strong> Edit any{' '}
                        <strong>Date</strong>, <strong>Description</strong>, <strong>Category</strong>,{' '}
                        <strong>Debit</strong>, <strong>Credit</strong>, or <strong>Balance</strong> cell directly. Use{' '}
                        <strong>Fix Sign</strong> or <strong>Match Bal</strong> in the Audit column to resolve flagged
                        rows in one click, <strong>Merge ↑</strong> to combine wrapped stub rows without losing amounts,{' '}
                        <strong>Add Row</strong> for manual entries, or <strong>Flip Debit / Credit Signs</strong> for
                        credit card layouts. Use the <strong>Bulk Action</strong> strip to re-categorize visible rows or
                        run <strong>Exclude All Duplicates</strong> / <strong>Restore All Excluded</strong>, backed by
                        25-step <strong>Undo</strong> (<code>Ctrl/⌘+Z</code>).
                    </li>
                    <li>
                        <strong>Review analytics and export in 8 formats:</strong> Optionally inspect{' '}
                        <strong>Cash-Flow Analytics</strong> or add merchant rules under{' '}
                        <strong>Auto-Category Rules</strong>. In <strong>Enterprise Export Studio (8 Formats)</strong>,
                        configure <strong>Mask IBAN/Card PII</strong>, <strong>CWE-1236 Safe</strong>, and{' '}
                        <strong>Export Date</strong>, then download your target format or click <strong>Copy CSV</strong>{' '}
                        (<code>Ctrl/⌘+Alt+C</code>).
                    </li>
                </ol>
            </div>

            {/* 3. Key Capabilities */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Key Capabilities Built Into the Workbench
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Layout-Agnostic Spatial &amp; Multi-Locale Parser
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Reconstructs rows from PDF X/Y text coordinates, strips repeating headers and page footers,
                            stitches wrapped descriptions into parent rows, and normalizes US/UK (<code>1,234.56</code>),
                            European (<code>1.234,56</code>), and South Asian Lakh/Crore (<code>3,85,000.00</code>)
                            numbers.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Live Integer-Cent Reconciliation &amp; 1-Click Row Fixes
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Validates every active row in integer cents for both ascending and descending bank statements,
                            clears stale mismatch statuses on excluded or duplicate rows, and surfaces <strong>Fix Sign</strong>{' '}
                            (when swapping debit/credit resolves the exact delta) or <strong>Match Bal</strong> right in
                            the Audit column.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Inline Ledger Editing, 25-Step Undo &amp; Bulk Tools
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Edit dates, descriptions, categories, debits, credits, and running balances inline with one
                            undo snapshot per cell edit. Re-categorize filtered rows in bulk, exclude cross-file boundary
                            duplicates, insert manual rows, and undo up to 25 changes (including live sign flips).
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            8 Accounting Exports, Lazy Analytics &amp; JSON Resume
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Download 3-sheet Excel (<code>.xlsx</code>, lazy-loaded on demand), RFC-4180 CSV, QuickBooks
                            3-Col/4-Col CSV, Xero CSV, Wave/Zoho CSV, OFX 2.1.1/<code>.qbo</code> XML, or Structured JSON.
                            Re-import any saved JSON session later (up to 5 MB / 5,000 rows) with its date convention
                            preserved.
                        </p>
                    </div>
                </div>
            </div>

            {/* 4. Worked Examples (Clearly Labeled Fictional Samples) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Examples (Built-In Fictional Sample Statements)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    All figures below come from the fictional sample datasets bundled inside{' '}
                    <strong>Try Instant Sample</strong> so you can verify every workflow without uploading personal files.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Sample 1: US Business Checking (USD, MDY)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Loading <strong>US Chase Business (USD)</strong> parses 9 transactions in <code>MM/DD</code>{' '}
                            format, stitches multi-line ACH/card memos into single rows, ties out opening{' '}
                            <code>$42,150.00</code> to closing <code>$55,848.00</code>, and exports cleanly to{' '}
                            <strong>OFX 2.1.1 / .QBO XML</strong> or <strong>QuickBooks Online (3-Col)</strong>.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Sample 2: UK Commercial Account (GBP, Named Dates)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Loading <strong>UK HSBC Commercial (GBP)</strong> detects named-month DMY dates (such as{' '}
                            <code>02 Mar 2026</code>), recognizes <code>£</code> currency columns, categorizes recurring
                            SaaS and utility entries, and produces a Xero-ready CSV with ISO dates and signed amounts.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Sample 3: South Asian Statement (PKR, Lakh Grouping)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Loading <strong>Pakistan Meezan Bank (PKR)</strong> parses <code>DD/MM/YYYY</code> dates and
                            Indian/Pakistani lakh separators (e.g., <code>3,85,000.00</code>) into standard numeric cells
                            for Excel formulas and pivot tables while preserving a verified running-balance audit trail.
                        </p>
                    </div>
                </div>
            </div>

            {/* 5. Step-by-Step Accounting Import Guide */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Importing Clean Statements Into QuickBooks Online, Xero &amp; Excel
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            1. QuickBooks Online (.QBO / CSV)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Export using <strong>OFX 2.1.1 / .QBO XML</strong> (with deterministic FITIDs to help prevent
                            duplicate bank-feed entries) or <strong>QuickBooks Online (3-Col)</strong> /{' '}
                            <strong>(4-Col)</strong>. Match <strong>Export Date</strong> to your QuickBooks date format
                            before downloading, then upload via{' '}
                            <em>Transactions → Bank Transactions → Upload from file</em>.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">2. Xero Bank Statement CSV</h3>
                        <p className="text-xs leading-relaxed">
                            Select <strong>Xero Bank Statement</strong> to generate pre-mapped headers (
                            <code className="text-[11px]">
                                *Date, *Amount, Payee, Description, Reference, Cheque Number
                            </code>
                            ) with ISO dates and signed amounts. Upload under{' '}
                            <em>Accounting → Bank Accounts → Import a Statement</em>, review lines, and reconcile against
                            your statement balance.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            3. Enterprise 3-Sheet Excel (.xlsx)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Built for tax review, underwriting, and month-end close. <code>Transactions</code> holds
                            typed numeric Debit, Credit, Signed Amount, and Running Balance columns;{' '}
                            <code>Monthly_Summary</code> totals monthly inflows and outflows;{' '}
                            <code>Reconciliation_Audit</code> records the tie-out verdict and sanitized SHA-256 input
                            fingerprint.
                        </p>
                    </div>
                </div>
            </div>

            {/* 6. Privacy & How Local Extraction Works */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Privacy, Security &amp; How Local Extraction Works
                </h2>
                <p className="text-sm leading-relaxed">
                    Digital PDFs are parsed directly in browser memory via PDF.js without uploading document bytes or
                    passwords to external servers. Heavy export and visualization libraries—SheetJS for{' '}
                    <code>.xlsx</code> workbooks and Recharts for <strong>Cash-Flow Analytics</strong>—load lazily only
                    when you trigger them. When a scanned image-only PDF requires OCR, Tesseract.js loads on demand and
                    executes locally inside a browser Web Worker, zeroing each rendered canvas in memory as soon as each
                    page finishes.
                </p>
                <p className="text-sm leading-relaxed">
                    Before sharing files with clients or opening spreadsheets in desktop Excel, keep{' '}
                    <strong>CWE-1236 Safe</strong> enabled to neutralize leading formula characters (<code>=</code>,{' '}
                    <code>+</code>, <code>-</code>, <code>@</code>) across CSV cells and all 3 Excel sheets, and toggle{' '}
                    <strong>Mask IBAN/Card PII</strong> to redact account numbers, card digits, IBANs, and email
                    addresses.
                </p>
            </div>

            {/* 7. Performance, Limits & Honest Caveats */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Performance, Limits &amp; Honest Caveats
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
                    <li>
                        <strong>Enforced safety limits:</strong> Up to <strong>24 PDFs</strong> per batch,{' '}
                        <strong>100 MB</strong> per PDF, <strong>500 digital pages</strong> per PDF,{' '}
                        <strong>25 scanned OCR pages</strong> per batch (rendered canvases capped at{' '}
                        <strong>2,400 px</strong> per side), <strong>5 MB / 5,000 transactions</strong> for{' '}
                        <strong>Import JSON</strong>, and <strong>25 steps</strong> in Undo history.
                    </li>
                    <li>
                        <strong>OCR language &amp; scan quality:</strong> Local WebAssembly OCR uses the English (
                        <code>eng</code>) trained data model. Crisp, straight printed statements in Latin scripts extract
                        well; low-contrast thermal copies, heavy skew, or handwritten notes may require quick inline
                        corrections in the <strong>Editable Ledger</strong>.
                    </li>
                    <li>
                        <strong>Device-dependent speed:</strong> Because extraction and OCR run locally on your device
                        CPU and RAM rather than remote servers, large scanned batches run faster on desktop browsers than
                        older mobile phones. Use native digital e-statements from your banking portal whenever available.
                    </li>
                </ul>
            </div>

            {/* 8. Tips & Common Mistakes */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Tips &amp; Common Bank Statement Import Mistakes
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
                    <li>
                        <strong>Match Export Date to your accounting software:</strong> QuickBooks CSV imports reject
                        mixed or mismatched date formats. Pick <code>YYYY-MM-DD</code>, <code>MM/DD/YYYY</code>, or{' '}
                        <code>DD/MM/YYYY</code> in <strong>Export Date</strong> to match your company file settings.
                    </li>
                    <li>
                        <strong>Check credit card sign polarity:</strong> Some card issuers print charges as positive
                        numbers and payments as negatives. Click <strong>Flip Debit / Credit Signs</strong> once to invert
                        all rows before exporting (fully reversible via <strong>Undo</strong>).
                    </li>
                    <li>
                        <strong>Reconcile before importing into Xero or QuickBooks:</strong> Click{' '}
                        <strong>Math Audit</strong> whenever mismatches appear, resolve rows with{' '}
                        <strong>Fix Sign</strong>, <strong>Match Bal</strong>, or <strong>Merge ↑</strong>, and verify
                        non-overlapping date ranges against your active bank feed before uploading.
                    </li>
                    <li>
                        <strong>Save work-in-progress sessions:</strong> Export <strong>Structured JSON</strong> after
                        categorizing a large multi-month batch so you can reload it later via <strong>Import JSON</strong>{' '}
                        without re-running OCR.
                    </li>
                </ul>
            </div>

            {/* 9. Neutral Sourced Comparison Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Other Bank Statement Converters
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                    Comparison reflects publicly listed plans and product descriptions verified on December 9, 2026;
                    third-party pricing and limits may change.
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-4 font-semibold">
                                    Criteria
                                </th>
                                <th scope="col" className="py-3 px-4 font-semibold">
                                    KivaroTools (This Tool)
                                </th>
                                <th scope="col" className="py-3 px-4 font-semibold">
                                    Bank Statement Converter
                                </th>
                                <th scope="col" className="py-3 px-4 font-semibold">
                                    DocuClipper
                                </th>
                                <th scope="col" className="py-3 px-4 font-semibold">
                                    ProperConvert
                                </th>
                                <th scope="col" className="py-3 pl-4 font-semibold">
                                    Documentric
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                            <tr>
                                <td className="py-3 pr-4 font-medium">Processing Location</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    In-browser RAM (no PDF upload)
                                </td>
                                <td className="py-3 px-4">Cloud server</td>
                                <td className="py-3 px-4">Cloud server</td>
                                <td className="py-3 px-4">Local desktop app (Windows/Mac)</td>
                                <td className="py-3 pl-4">Cloud browser dashboard</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Sign-Up / Install</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    None required
                                </td>
                                <td className="py-3 px-4">Optional (free account raises daily limit)</td>
                                <td className="py-3 px-4">Account required (14-day trial)</td>
                                <td className="py-3 px-4">Desktop download &amp; install</td>
                                <td className="py-3 pl-4">Free account required to upload</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Free Tier / Limit</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    Up to 24 PDFs/batch, 500 digital pages/PDF, 25 OCR pages/batch
                                </td>
                                <td className="py-3 px-4">1 page/24h anonymous; 5 pages/24h registered</td>
                                <td className="py-3 px-4">14-day free trial (no credit card)</td>
                                <td className="py-3 px-4">Free trial exports first 10 transactions</td>
                                <td className="py-3 pl-4">10 free pages/month</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Paid Starting Price</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    Free ($0)
                                </td>
                                <td className="py-3 px-4">$30/mo (400 pages/mo)</td>
                                <td className="py-3 px-4">$29/mo monthly ($20.30/mo annual, 60 pages/mo)</td>
                                <td className="py-3 px-4">From $24.99/mo</td>
                                <td className="py-3 pl-4">$19/mo (300 pages/mo)</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Export Formats</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    XLSX (3 sheets), CSV, QBO 3/4-Col, Xero, Wave/Zoho, OFX/.QBO, JSON
                                </td>
                                <td className="py-3 px-4">Excel (XLS), CSV</td>
                                <td className="py-3 px-4">Excel, CSV, QBO, OFX, QFX, Xero</td>
                                <td className="py-3 px-4">QBO, QFX, OFX, IIF, QIF, Excel, CSV</td>
                                <td className="py-3 pl-4">QBO, CSV, XLSX</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Scanned PDF OCR</td>
                                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                                    Built-in local WASM OCR
                                </td>
                                <td className="py-3 px-4">Not listed on pricing page</td>
                                <td className="py-3 px-4">Supported</td>
                                <td className="py-3 px-4">Supported</td>
                                <td className="py-3 pl-4">Supported</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 10. FAQs (Matches FAQPage JSON-LD Verbatim) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {BANK_STATEMENT_CONVERTER_FAQS.map((faq, idx) => (
                        <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                {faq.question}
                            </h3>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* 11. Related Document & Finance Tools (6 Verified Site Links) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Privacy-First Document &amp; Finance Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/document/batch-pdf-invoice-receipt-extractor"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        Batch PDF Invoice &amp; Receipt Extractor to Excel/CSV →
                    </Link>
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        PDF Bank Statement PII Scrubber →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        Generic PDF to Excel Table Extractor →
                    </Link>
                    <Link
                        href="/document/pdf-merge-split"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        Private PDF Merge &amp; Split →
                    </Link>
                    <Link
                        href="/finance/global-iban-swift-vat-routing-validator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        Global IBAN, SWIFT/BIC &amp; VAT ID Validator →
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition motion-reduce:transition-none"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
// END OF FILE: BankStatementConverterSeo.tsx