import React from 'react';
import Link from 'next/link';

export const BANK_STATEMENT_CONVERTER_FAQS = [
    {
        question: 'Does KivaroTools upload my bank statement PDF to a cloud server or AI API?',
        answer:
            'No. All PDF parsing, spatial column detection, balance reconciliation, auto-categorization, and Excel/CSV/OFX generation execute 100% locally inside your web browser memory (RAM) using PDF.js and SheetJS. Your bank statement never leaves your device, is never logged, and is never used to train AI models.',
    },
    {
        question: 'How does the live mathematical balance reconciliation engine verify accuracy?',
        answer:
            'The engine checks every extracted transaction using exact integer-cent arithmetic against Previous Balance + Credit - Debit = Current Balance, automatically handling both oldest-first (ascending) and newest-first (descending) bank layouts. It also performs a statement-level tie-out (Opening Balance + Total Credits - Total Debits = Closing Balance) and highlights any discrepancy row immediately before you export.',
    },
    {
        question: 'Which banks and global currencies are supported?',
        answer:
            'Because our parser uses layout-agnostic spatial X-coordinate clustering and semantic header detection rather than brittle per-bank templates, it works with digital PDF statements from banks worldwide—including US (Chase, Bank of America, Wells Fargo, Mercury), UK/EU (HSBC, Barclays, Monzo, Revolut, Wise), South Asia (HBL, Meezan, Bank Alfalah, HDFC, ICICI), Middle East (Emirates NBD, FAB), and South Africa (FNB, Standard Bank). It parses US/UK (1,234.56), European (1.234,56), Indian/Pakistani Lakh/Crore (1,25,000.00), accounting parentheses (450.00), and DR/CR notation.',
    },
    {
        question: 'Can I convert password-protected bank statement PDFs locally?',
        answer:
            'Yes. When you drop an encrypted bank statement PDF, KivaroTools detects the PDF PasswordException and opens a local password prompt. Your password is passed only to the in-browser PDF.js engine in local RAM and is never transmitted over the network.',
    },
    {
        question: 'How are multi-line wrapped transaction descriptions handled?',
        answer:
            'Generic PDF-to-Excel tools and Tabula split wrapped wire transfer or card descriptions into orphan rows, breaking accounting imports. KivaroTools detects continuation lines that lack a leading date and standalone balance amount and automatically stitches them back into their parent transaction row while tracking the stitched line count.',
    },
    {
        question: 'Can I merge 12 months of bank statements into one clean Excel or CSV file?',
        answer:
            'Yes. You can drop up to 24 monthly PDF bank statements at once. The batch engine merges them chronologically, computes deterministic transaction fingerprints to flag overlapping duplicate rows across statement boundaries, and exports a single consolidated workbook.',
    },
    {
        question: 'What accounting software export formats are included for free?',
        answer:
            'KivaroTools includes 8 built-in export presets at zero cost: a 3-sheet Enterprise Excel (.xlsx) workbook (Transactions, Monthly Summary, and SHA-256 Reconciliation Audit), Standard RFC-4180 CSV, QuickBooks Online 3-Column CSV, QuickBooks Online 4-Column CSV, Xero Bank Statement CSV, Wave/Zoho Books CSV, OFX 2.1.1 / .QBO XML with deterministic FITIDs, and Structured JSON.',
    },
    {
        question: 'How does CWE-1236 CSV Formula Injection protection work?',
        answer:
            'If a bank merchant name or memo starts with =, +, -, or @, opening the CSV in desktop Excel can trigger unintended formula execution (CWE-1236). Our serializer neutralizes dangerous formula prefixes with a leading apostrophe while preserving legitimate negative numbers and currency amounts.',
    },
    {
        question: 'Can I mask my IBAN, account number, or card digits before exporting?',
        answer:
            'Yes. Enable the "Mask IBAN/Card PII" toggle in the Export Studio to redact IBANs, 10–19 digit account or card numbers (retaining only the last 4 digits like ****1234), and email addresses across all exported CSV, Excel, OFX, and JSON files.',
    },
    {
        question: 'Does this converter work on scanned paper bank statements?',
        answer:
            'Yes. KivaroTools automatically detects scanned image-only PDF pages that lack a selectable text layer and runs an on-demand 100% local WebAssembly OCR engine (Tesseract.js in a browser Web Worker) at 2.2x resolution, mapping OCR word coordinates back into our spatial table parser and math reconciliation engine—without uploading a single pixel to any server. For maximum speed and 100% precision, native digital PDFs from your online banking portal are still recommended whenever available.',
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

            {/* Architecture & Why Local Matters */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Convert PDF Bank Statements to Clean CSV, Excel &amp; QuickBooks (.QBO) Without Cloud Uploads
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Banks typically restrict online CSV exports to the past 12–18 months, forcing bookkeepers, accountants,
                    auditors, and business owners to wrestle with multi-page PDF statements for tax filings, loan applications,
                    and historical bookkeeping cleanup. Most online bank statement converters require uploading sensitive client
                    financial records to third-party servers and gate exports behind 5-page free limits and \$29–\$299/month
                    subscriptions.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools eliminates both privacy risk and per-page paywalls. Our client-side spatial extraction engine
                    reads PDF coordinate streams directly inside browser memory, strips repeating headers and legal disclaimers,
                    stitches multi-line wrapped descriptions back into clean single rows, and mathematically verifies every
                    running balance before generating accounting-ready spreadsheets.
                </p>
            </div>

            {/* Comparison Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Cloud Converters &amp; Generic PDF Extractors
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Capability</th>
                                <th className="py-3 px-4 font-semibold">KivaroTools (Local)</th>
                                <th className="py-3 px-4 font-semibold">Paid Cloud SaaS</th>
                                <th className="py-3 pl-4 font-semibold">Generic PDF-to-Excel</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs sm:text-sm">
                            <tr>
                                <td className="py-3 pr-4 font-medium">Data Privacy</td>
                                <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">100% Local RAM (Zero Upload)</td>
                                <td className="py-3 px-4">Server Upload Required</td>
                                <td className="py-3 pl-4">Varies</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Page &amp; Batch Limits</td>
                                <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">Unlimited Pages / Up to 24 PDFs</td>
                                <td className="py-3 px-4">5–50 Free Pages, Paid Tiers</td>
                                <td className="py-3 pl-4">Single File Only</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Wrapped Descriptions</td>
                                <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">Auto-Stitched Into Parent Row</td>
                                <td className="py-3 px-4">Supported</td>
                                <td className="py-3 pl-4">Broken Into Orphan Rows</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Math Reconciliation</td>
                                <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">Row-by-Row + Tie-Out Proof</td>
                                <td className="py-3 px-4">Limited / Enterprise Only</td>
                                <td className="py-3 pl-4">None</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-medium">Accounting Presets</td>
                                <td className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">XLSX, CSV, QBO, Xero, Wave, OFX</td>
                                <td className="py-3 px-4">Often Gated Behind Pro Plan</td>
                                <td className="py-3 pl-4">Raw Unformatted Grid</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Step-by-Step Accounting Import Guide */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Importing Clean Statements Into QuickBooks Online, Xero &amp; Excel
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">1. QuickBooks Online (.QBO / CSV)</h3>
                        <p className="text-xs leading-relaxed">
                            Export using <strong>OFX 2.1.1 / .QBO XML</strong> (recommended because deterministic FITIDs prevent
                            duplicate imports) or <strong>QuickBooks 3-Col / 4-Col CSV</strong>. In QBO, navigate to{' '}
                            <em>Transactions → Bank Transactions → Upload from file</em> and select your downloaded file.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">2. Xero Bank Statement CSV</h3>
                        <p className="text-xs leading-relaxed">
                            Select the <strong>Xero Bank Statement</strong> preset. Headers are pre-mapped to Xero&apos;s exact schema
                            (<code className="text-[11px]">*Date, *Amount, Payee, Description, Reference, Cheque Number</code>) with
                            ISO dates so you can import directly under <em>Accounting → Bank Accounts → Import a Statement</em>.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">3. Enterprise 3-Sheet Excel (.XLSX)</h3>
                        <p className="text-xs leading-relaxed">
                            Ideal for tax CPAs, mortgage underwriting, and cash-flow audits. Sheet 1 holds typed numeric Debit,
                            Credit, Amount, and Balance columns; Sheet 2 summarizes monthly inflows/outflows; Sheet 3 records the
                            opening/closing tie-out and SHA-256 input fingerprint.
                        </p>
                    </div>
                </div>
            </div>

            {/* Methodology & Honest Limitations */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Extraction Methodology &amp; Limitations
                </h2>
                <p className="text-sm leading-relaxed">
                    Our parser extracts exact Cartesian X/Y glyph coordinates from digital PDF streams, infers regional date
                    conventions (DMY vs. MDY) and number locales (including European decimal commas and South Asian Lakh/Crore
                    grouping), and validates running balances in integer cents to eliminate IEEE-754 floating-point drift.
                </p>
                <p className="text-sm leading-relaxed">
                    <strong>Scanned PDFs &amp; Local WASM OCR:</strong> When a paper-scanned PDF lacks an embedded text layer,
                    KivaroTools automatically switches to on-demand client-side WebAssembly OCR (up to 25 scanned pages per batch
                    in local browser memory) and runs the exact same balance tie-out check to catch any OCR digit misreads before
                    you export.
                </p>
            </div>

            {/* FAQs */}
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

            {/* Internal Related Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Privacy-First Document &amp; Finance Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF Bank Statement PII Scrubber →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Generic PDF to Excel Table Extractor →
                    </Link>
                    <Link
                        href="/document/pdf-merge-split"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Private PDF Merge &amp; Split →
                    </Link>
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
