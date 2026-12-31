import React from 'react';
import Link from 'next/link';

export const BATCH_INVOICE_EXTRACTOR_FAQS = [
    {
        question: 'How does KivaroTools extract data from both digital PDFs and scanned receipt photos locally?',
        answer:
            'For native digital PDFs (up to 20 pages per document), the extractor uses coordinate-aware X/Y line reconstruction via pdfjs-dist so right-aligned totals and multi-column tables stay on the same row. For scanned PDFs (up to 4 OCR pages per document) and receipt photos (JPG, PNG, WebP), it downscales images above 2,400 px, applies grayscale contrast enhancement, and streams one canvas at a time through a single reusable WebAssembly Tesseract.js worker directly in your browser RAM—releasing each canvas immediately after recognition.',
    },
    {
        question: 'Are my vendor invoices, tax IDs, or receipt photos uploaded to a cloud server?',
        answer:
            'No. PDF parsing, WebAssembly OCR, math reconciliation, duplicate detection, JSON import/export, and Excel/CSV generation run entirely inside your browser with zero file uploads to external servers.',
    },
    {
        question: 'How does the extractor handle European comma decimals, space-separated thousands, Indian lakhs, and international dates?',
        answer:
            'The multi-locale number parser distinguishes US/UK decimals (1,234.56), European comma decimals (1.234,56 €), space-separated thousands (1 000,00 EUR), Swiss apostrophe separators (1\'234.56), and Indian lakh/crore grouping (1,25,000.00). For dates, it reads English, German, French, Spanish, Dutch, and Italian month names, separates Issue Date and Due Date even when both appear on the same line or in reverse order, and lets you switch Date Order between Auto (EU/ISO First), DD/MM/YYYY, and MM/DD/YYYY.',
    },
    {
        question: 'How do the automatic math check, Credit Note normalization, and 1-click row fixes work?',
        answer:
            'Every document is checked against Subtotal - Discount + Tax/VAT + Tip/Shipping = Grand Total within a ±0.03 rounding tolerance. Credit Notes are normalized to negative amounts so batch totals net accurately. If an OCR typo causes a mismatch, expand the row via the Audit chevron to inspect warnings and use Recalculate Total or Flip Signs (Credit Note) / Flip Signs (Invoice) in one click.',
    },
    {
        question: 'Which accounting formats are supported, and can I customize Xero GL account codes?',
        answer:
            'You can export in 6 formats: 3-Sheet Excel (.xlsx), QuickBooks CSV, Xero Bills CSV, Expensify / Concur CSV, Clean CSV, and JSON (plus Copy JSON to clipboard). All CSV and .xlsx text fields—including editable Issue Date and Due Date cells—apply CWE-1236 formula-injection protection. Before exporting Xero Bills CSV, open the Xero GL Codes drawer to override the default *AccountCode for any expense category.',
    },
    {
        question: 'Can I edit extracted values, add or edit line items, undo mistakes, or resume a batch later?',
        answer:
            'Yes. Every cell in Extracted Batch & Inline Editor supports smooth inline editing (including negative numbers for Credit Notes). In Line Items & Categories, you can add, edit, or delete individual line items per document and click Sync Subtotal. You also have a 25-step Undo history (Ctrl/⌘+Z outside inputs), Bulk Actions to re-categorize visible rows or remove duplicates, Add Manual Row for paper-only entries, and Import JSON (up to 5 MB / 500 records) to resume a previously exported batch.',
    },
    {
        question: 'Are duplicate invoices automatically excluded from QuickBooks and Xero exports?',
        answer:
            'Yes. QuickBooks CSV, Xero Bills CSV, and Expensify / Concur CSV automatically skip rows flagged as DUPLICATE to help prevent double-importing supplier bills, unless you open the row drawer and click Mark as Unique (Include in Exports). The 3-Sheet Excel (.xlsx) and Clean CSV exports keep duplicates visible and clearly labeled for audit review.',
    },
    {
        question: 'What are the file size limits, page caps, and OCR accuracy caveats?',
        answer:
            'Each uploaded file is capped at 25 MB, digital PDFs parse up to 20 pages per document, and scanned PDFs run OCR on up to 4 pages per document. The bundled OCR worker uses the English (eng) trained model, so printed Latin-script invoices parse cleanly, while handwritten notes, heavily skewed photos, low-resolution thermal fades, or password-protected PDFs may require manual cell review or decryption before upload.',
    },
    {
        question: 'Which currencies and vendor tax IDs are detected automatically?',
        answer:
            'The engine scores 26 global currencies (USD, EUR, GBP, CAD, AUD, NZD, SGD, HKD, CHF, JPY, CNY, INR, PKR, AED, SAR, QAR, KWD, BHD, SEK, NOK, DKK, PLN, MXN, BRL, ZAR, TRY) and extracts EU/UK VAT IDs, India GSTINs, Australia ABNs, US EINs, GCC TRNs, Switzerland CHE-UIDs, and IBAN payment references.',
    },
];

export default function BatchInvoiceExtractorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: BATCH_INVOICE_EXTRACTOR_FAQS.map((item) => ({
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

            {/* Intro Answering Primary Search Intent */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Batch-Extract PDF Invoices &amp; Receipt Photos to Excel, QuickBooks &amp; Xero Locally
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Convert batches of digital PDF invoices, credit notes, and photographed receipts (JPG, PNG, WebP, or TXT)
                    into structured 3-sheet Excel workbooks or accounting-ready CSVs for QuickBooks Online, Xero, and Expensify
                    directly in your browser. Every document is parsed, math-checked, and deduplicated locally in device RAM—with
                    no account sign-up, no monthly page quotas, and no cloud uploads of supplier bills.
                </p>
            </div>

            {/* Step-by-Step How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Extract &amp; Reconcile a Batch of Invoices in 4 Steps
                </h2>
                <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong>Choose Date Order and load files:</strong> Set <strong>Date Order</strong> (
                        <em>Auto (EU/ISO First)</em>, <em>DD/MM/YYYY</em>, or <em>MM/DD/YYYY</em>), then drag and drop files or
                        click <strong>Select PDFs / Receipt Images</strong>. You can also test the workflow with{' '}
                        <strong>Load 5 Global Samples</strong>, resume a saved session via <strong>Import JSON</strong>, or insert
                        a manual entry with <strong>Add Manual Row</strong>. While scanning large batches, monitor the progress
                        bar or click <strong>Cancel</strong> to stop cleanly and keep completed rows.
                    </li>
                    <li>
                        <strong>Filter flagged items via clickable KPIs:</strong> Click <strong>Math Reconciled</strong>,{' '}
                        <strong>Needs Review</strong>, or <strong>Duplicates Flagged</strong> in the summary strip to isolate
                        mismatched totals or duplicate bills inside <strong>Extracted Batch &amp; Inline Editor</strong>.
                    </li>
                    <li>
                        <strong>Fix OCR typos, line items, and categories inline:</strong> Edit any cell directly (including
                        negative amounts for Credit Notes), expand the <strong>Audit</strong> chevron to run{' '}
                        <strong>Recalculate Total</strong> or <strong>Flip Signs (Credit Note)</strong>, or switch to{' '}
                        <strong>Line Items &amp; Categories</strong> to add/edit individual line items and click{' '}
                        <strong>Sync Subtotal</strong>. Use <strong>Bulk Actions</strong> to apply one category to all visible
                        rows or remove all duplicates, with 25-step <strong>Undo</strong> (<code>Ctrl/⌘+Z</code>).
                    </li>
                    <li>
                        <strong>Map GL codes and export:</strong> Optionally open <strong>Xero GL Codes</strong> to match your
                        chart of accounts, then download <strong>3-Sheet Excel (.xlsx)</strong>, <strong>QuickBooks CSV</strong>,{' '}
                        <strong>Xero Bills CSV</strong>, <strong>Expensify / Concur CSV</strong>, <strong>Clean CSV</strong>, or{' '}
                        <strong>JSON</strong> (or press <code>Ctrl/⌘+Alt+C</code> to copy JSON).
                    </li>
                </ol>
            </div>

            {/* Key Features & Accounting Export Matrix */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Key Extraction, Audit &amp; Accounting Features
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                    <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Multi-Locale Parsing, 26 Currencies &amp; Tax IDs
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            Scores 26 global currencies with prefix-aware rules, parses European comma decimals (<code>1.234,56 €</code>),
                            space-separated thousands (<code>1 000,00 EUR</code>), Swiss apostrophes (<code>1&apos;234.56</code>), and
                            Indian lakh grouping (<code>1,25,000.00</code>), and extracts VAT IDs, GSTINs, ABNs, EINs, TRNs, CHE-UIDs,
                            and IBAN references.
                        </p>
                    </div>
                    <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Math Audit, Credit Notes &amp; Duplicate Guard
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            Verifies <code>Subtotal - Discount + Tax/VAT + Tip/Shipping = Grand Total</code> within ±0.03,
                            normalizes Credit Notes to negative figures, separates Issue Date and Due Date even on single-line headers,
                            and flags duplicate supplier bills before export.
                        </p>
                    </div>
                    <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Line-Item Editor, Bulk Actions &amp; Xero GL Mapper
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            Add, edit, or delete line items per invoice with automatic <code>Qty × Unit</code> calculation and
                            1-click <strong>Sync Subtotal</strong>, bulk-assign categories across filtered rows, and customize Xero{' '}
                            <code>*AccountCode</code> mappings per expense category.
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-4 font-semibold">Export Format</th>
                                <th scope="col" className="py-3 px-4 font-semibold">Best For</th>
                                <th scope="col" className="py-3 pl-4 font-semibold">Key Included Columns / Sheets</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">3-Sheet Excel (.xlsx)</td>
                                <td className="py-3 px-4">Month-end close &amp; audit review</td>
                                <td className="py-3 pl-4">
                                    <code>Invoices_Summary</code> (header, discounts, warnings, duplicate status),{' '}
                                    <code>Extracted_Line_Items</code>, and <code>Category_And_Tax_Audit</code> separated by currency
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">QuickBooks CSV</td>
                                <td className="py-3 px-4">QuickBooks Online Bills import</td>
                                <td className="py-3 pl-4">
                                    <code>*BillNo, *Supplier, *BillDate, *DueDate, Category, NetAmount, TaxAmount, GrandTotal, Currency</code> (duplicates auto-skipped)
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Xero Bills CSV</td>
                                <td className="py-3 px-4">Xero Purchases import</td>
                                <td className="py-3 pl-4">
                                    <code>*ContactName, *InvoiceNumber, *InvoiceDate, *UnitAmount, *AccountCode, *TaxType</code> (uses net amount &amp; custom GL codes)
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Expensify / Concur CSV</td>
                                <td className="py-3 px-4">Travel &amp; receipt reimbursements</td>
                                <td className="py-3 pl-4">
                                    <code>Merchant, Date, Amount, Currency, Category, Tax, ReceiptNumber</code> (duplicates auto-skipped)
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Clean CSV</td>
                                <td className="py-3 px-4">Google Sheets, BI &amp; custom scripts</td>
                                <td className="py-3 pl-4">All 19 flat summary columns including duplicates and warnings</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">JSON / Copy JSON</td>
                                <td className="py-3 px-4">Developer pipelines &amp; session resume</td>
                                <td className="py-3 pl-4">Full structured audit payload; re-importable via <strong>Import JSON</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Worked Examples (Clearly Labeled Fictional Samples) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Examples (Fictional Sample Documents)
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Click <strong>Load 5 Global Samples</strong> inside the tool to test these five clearly labeled fictional
                    sample records immediately without uploading personal files:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-2.5 pr-4 font-semibold">Fictional Sample File</th>
                                <th scope="col" className="py-2.5 px-3 font-semibold">Format / Locale Tested</th>
                                <th scope="col" className="py-2.5 pl-3 font-semibold">Extracted &amp; Reconciled Result</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-2.5 pr-4 font-mono text-xs">AWS_Cloud_Invoice_US.pdf</td>
                                <td className="py-2.5 px-3">US USD invoice, 2 line items, sales tax</td>
                                <td className="py-2.5 pl-3">Sub <code>1,000.00</code> + Tax <code>82.50</code> = <code>1,082.50 USD</code> (Matched)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 pr-4 font-mono text-xs">Hetzner_Berlin_Rechnung_EU.pdf</td>
                                <td className="py-2.5 px-3">German EUR comma decimals, discount, 19% MwSt</td>
                                <td className="py-2.5 pl-3">Sub <code>1,234.56</code> − Disc <code>34.56</code> + VAT <code>228.00</code> = <code>1,428.00 EUR</code> (Matched)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 pr-4 font-mono text-xs">Soho_Bistro_London_Receipt.jpg</td>
                                <td className="py-2.5 px-3">UK GBP dining receipt with <code>2x</code> items, VAT &amp; tip</td>
                                <td className="py-2.5 pl-3">Sub <code>56.00</code> + VAT <code>11.20</code> + Tip <code>8.40</code> = <code>75.60 GBP</code> (Matched)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 pr-4 font-mono text-xs">AWS_Cloud_CreditNote_US.pdf</td>
                                <td className="py-2.5 px-3">US Credit Note / refund normalization</td>
                                <td className="py-2.5 pl-3">Auto-negated to <code>-108.25 USD</code> so net USD spend reduces accurately</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 pr-4 font-mono text-xs">AWS_Cloud_Invoice_US_COPY.pdf</td>
                                <td className="py-2.5 px-3">Duplicate supplier invoice guard</td>
                                <td className="py-2.5 pl-3">Flagged <strong>DUPLICATE</strong> and auto-excluded from QuickBooks/Xero CSVs</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Privacy & Architecture + Performance & Honest Limitations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Privacy &amp; How Browser-Local Extraction Works
                    </h2>
                    <p className="text-xs sm:text-sm leading-relaxed">
                        Digital PDFs are read locally via <code>pdfjs-dist</code>, grouping text fragments by X/Y coordinates so
                        multi-column tables and right-aligned totals remain aligned. When a PDF has fewer than 40 characters of
                        native text—or when you drop a JPG, PNG, or WebP photo—the tool renders one page at a time to an off-screen
                        canvas, boosts contrast, runs a single reusable <code>tesseract.js</code> WebAssembly worker, and frees
                        canvas memory in a <code>finally</code> block.
                    </p>
                    <p className="text-xs sm:text-sm leading-relaxed">
                        The Excel builder (<code>xlsx</code>) is loaded lazily only when you click{' '}
                        <strong>3-Sheet Excel (.xlsx)</strong>. Every text cell written to CSV or Excel—including editable{' '}
                        <code>Issue Date</code> and <code>Due Date</code> fields—is neutralized against spreadsheet formula
                        injection (CWE-1236) by prefixing leading <code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>,
                        tab, or carriage-return characters with a single quote.
                    </p>
                </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Performance, File Caps &amp; Honest Limitations
                    </h2>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                        <li>
                            <strong>Hard client-side caps:</strong> 25 MB maximum per uploaded file, up to 20 pages parsed per
                            digital PDF, up to 4 pages OCR&apos;d per scanned PDF, images downscaled to a 2,400 px maximum side
                            before OCR, and 5 MB / 500 records maximum for <strong>Import JSON</strong>.
                        </li>
                        <li>
                            <strong>Speed &amp; device dependence:</strong> Native digital PDFs typically parse in a fraction of a
                            second, whereas multi-page scanned PDFs depend on your CPU and available RAM during local WASM OCR.
                        </li>
                        <li>
                            <strong>OCR &amp; layout caveats:</strong> The local Tesseract worker loads the English (<code>eng</code>)
                            model. Handwritten receipts, severely skewed camera photos, faded thermal paper, non-Latin scripts, and
                            password-protected PDFs can produce partial parses—use the <strong>Needs Review</strong> filter and{' '}
                            <strong>Raw Text Paste / OCR Inspector</strong> to verify before exporting.
                        </li>
                    </ul>
                </div>
            </div>

            {/* Practical Tips & Common Import Mistakes */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Practical Tips &amp; Common Accounting Import Mistakes to Avoid
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong>Lock your date order before exporting:</strong> Ambiguous numeric dates like <code>04/05/2026</code>{' '}
                        mean April 5 in the US and May 4 in the UK/EU. Set <strong>Date Order</strong> to match your supplier batch
                        so QuickBooks and Xero receive consistent <code>YYYY-MM-DD</code> dates.
                    </li>
                    <li>
                        <strong>Verify Credit Note signs before download:</strong> If a supplier refund lacks the phrase
                        &ldquo;Credit Note&rdquo; in its header, open the row drawer and click{' '}
                        <strong>Flip Signs (Credit Note)</strong> so the amount nets against spend rather than inflating it.
                    </li>
                    <li>
                        <strong>Re-sync subtotals after line-item edits:</strong> Whenever you add or fix OCR line items in{' '}
                        <strong>Line Items &amp; Categories</strong>, click <strong>Sync Subtotal</strong> so the header subtotal
                        and math reconciliation status stay aligned with <code>Extracted_Line_Items</code>.
                    </li>
                    <li>
                        <strong>Match Xero GL codes to your chart of accounts:</strong> Default Xero codes (such as <code>429</code>{' '}
                        or <code>493</code>) vary by region; adjust them once in <strong>Xero GL Codes</strong> before downloading{' '}
                        <strong>Xero Bills CSV</strong>.
                    </li>
                </ul>
            </div>

            {/* Neutral Comparison Table (Strictly Verified Facts) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Cloud Invoice Extractors
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Cloud platforms are well-suited for automated inbox forwarding, multi-user approvals, and direct ERP API
                    syncing. KivaroTools is built for ad-hoc or month-end batches when you want browser-local privacy, zero
                    sign-up, and no monthly page caps.
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-3 font-semibold">Tool</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Processing</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Free Tier / Trial</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Sign-Up</th>
                                <th scope="col" className="py-3 pl-3 font-semibold">Paid Entry Plan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-3 font-semibold">KivaroTools</td>
                                <td className="py-3 px-3">Browser-local RAM (zero uploads)</td>
                                <td className="py-3 px-3">Unlimited batches (25 MB/file; 20 digital / 4 OCR pages/doc)</td>
                                <td className="py-3 px-3">No</td>
                                <td className="py-3 pl-3">Free ($0)</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold">Parseur</td>
                                <td className="py-3 px-3">Cloud server</td>
                                <td className="py-3 px-3">Up to 20 pages/month</td>
                                <td className="py-3 px-3">Yes</td>
                                <td className="py-3 pl-3">Volume-based paid plans</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold">Docparser</td>
                                <td className="py-3 px-3">Cloud server</td>
                                <td className="py-3 px-3">14-day free trial (no card)</td>
                                <td className="py-3 px-3">Yes</td>
                                <td className="py-3 pl-3">$39/mo monthly ($32.50/mo yearly) for 100 credits/mo</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold">Nanonets</td>
                                <td className="py-3 px-3">Cloud AI workflows</td>
                                <td className="py-3 px-3">$50 in free credits (no card)</td>
                                <td className="py-3 px-3">Yes</td>
                                <td className="py-3 pl-3">$100/mo for 100 credits ($0.02–$0.30/block run)</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold">Lido</td>
                                <td className="py-3 px-3">Cloud AI extraction</td>
                                <td className="py-3 px-3">50 free pages (no card)</td>
                                <td className="py-3 px-3">Yes</td>
                                <td className="py-3 pl-3">$29/mo Standard (100 pages/mo)</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold">PEDFS</td>
                                <td className="py-3 px-3">Cloud AI (files deleted after 24h)</td>
                                <td className="py-3 px-3">5 free extractions (no card)</td>
                                <td className="py-3 px-3">Yes</td>
                                <td className="py-3 pl-3">Paid Pro &amp; Business tiers</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FAQs (1-to-1 Match with FAQPage JSON-LD) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {BATCH_INVOICE_EXTRACTOR_FAQS.map((faq, idx) => (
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

            {/* Related Document & Finance Tools (6 Real Site Links) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Document &amp; Accounting Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/document/bank-statement-converter"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Bank Statement PDF to CSV, Excel &amp; QBO Converter →
                    </Link>
                    <Link
                        href="/document/e-invoice-viewer-validator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Universal E-Invoice Viewer &amp; Validator (XRechnung / Peppol / ZATCA) →
                    </Link>
                    <Link
                        href="/finance/global-iban-swift-vat-routing-validator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Global IBAN, SWIFT/BIC &amp; VAT ID Validator →
                    </Link>
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF Invoice &amp; Statement PII Scrubber →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF to Excel &amp; CSV Table Extractor →
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free Online PDF Invoice Generator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
// END OF FILE: BatchInvoiceExtractorSeo.tsx