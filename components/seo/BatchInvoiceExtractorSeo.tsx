import React from 'react';
import Link from 'next/link';

export const BATCH_INVOICE_EXTRACTOR_FAQS = [
    {
        question: 'How does KivaroTools extract data from both digital PDFs and scanned receipt photos locally?',
        answer:
            'For native digital PDFs, our engine uses coordinate-aware X/Y line reconstruction via pdfjs-dist so right-aligned totals and multi-column line-item tables stay cleanly aligned. For scanned PDFs and photographed thermal receipts (JPG, PNG, WebP), it automatically applies grayscale/contrast enhancement and runs local WebAssembly OCR (Tesseract.js) directly in your browser RAM.',
    },
    {
        question: 'Are my vendor invoices, tax IDs, or expense receipts uploaded to a cloud server?',
        answer:
            'Never. Unlike cloud IDP tools that upload sensitive supplier invoices to third-party AI servers, KivaroTools performs 100% of PDF parsing, OCR, math reconciliation, duplicate detection, and Excel/CSV export locally on your device.',
    },
    {
        question: 'How does the extractor handle European comma decimals (1.234,56 €) and international dates?',
        answer:
            'Our multi-locale parser automatically distinguishes European decimals (1.234,56) from US/UK/Indian decimals (1,234.56) and Swiss apostrophe separators (1\'234.56). You can also switch the Date Order selector between Auto, DD/MM/YYYY (EU/UK/Global), and MM/DD/YYYY (US) to prevent ambiguous date misreads.',
    },
    {
        question: 'What is the automatic CFO Math Cross-Check and Duplicate Guard?',
        answer:
            'Every extracted document is audited to verify that Subtotal + Tax/VAT + Tip/Shipping equals Grand Total within ±0.03 rounding tolerance. Any discrepancy is flagged for quick inline editing before export. The batch engine also flags duplicate invoices matching the same vendor, invoice number/date, and total.',
    },
    {
        question: 'Which accounting software CSV formats are supported out of the box?',
        answer:
            'You can export your entire batch in one click as a 3-Sheet Accountant Excel workbook (.xlsx), QuickBooks Online (QBO) Bills CSV, Xero Bills CSV, Expensify / SAP Concur Expense CSV, Clean Generic CSV, or Developer JSON—all with CWE-1236 formula-injection protection.',
    },
    {
        question: 'Does the 3-Sheet Excel export include individual line items?',
        answer:
            'Yes. Sheet 1 (Invoices_Summary) lists every invoice header, tax ID, category, and total; Sheet 2 (Extracted_Line_Items) extracts quantity, unit price, and line total rows; and Sheet 3 (Category_And_Tax_Audit) summarizes spend and reclaimable tax by currency and expense category.',
    },
    {
        question: 'Can I edit an extracted value if a faded thermal receipt has an OCR typo?',
        answer:
            'Yes. Every cell in the Extracted Batch table—Vendor, Invoice #, Issue Date, Expense Category, Subtotal, Tax/VAT, and Grand Total—is editable inline. Totals, math reconciliation status, and all 6 export files update immediately.',
    },
    {
        question: 'Are duplicate invoices automatically excluded from QuickBooks and Xero exports?',
        answer:
            'Yes. QuickBooks Online, Xero, and Expensify CSV exports automatically skip rows flagged as DUPLICATE so you never accidentally double-import a supplier bill, while the 3-Sheet Excel and Clean CSV exports keep them clearly marked for audit review.',
    },
    {
        question: 'Which currencies and vendor tax IDs are detected automatically?',
        answer:
            'The engine detects 14+ global currencies (USD, EUR, GBP, CAD, AUD, SGD, INR, PKR, AED, SAR, CHF, JPY, BRL, ZAR) and automatically pulls EU/UK VAT IDs, India GSTINs, Australia ABNs, US EINs, GCC TRNs, Switzerland CHE-UIDs, and IBAN payment references.',
    },
    {
        question: 'Is there any daily file limit or paid plan required for batch extraction?',
        answer:
            'No. Because all processing runs locally on your own CPU/RAM with zero server costs, you can batch-extract unlimited PDF invoices and receipt images free with no signup.',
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Batch-Extract PDF Invoices &amp; Scanned Receipts to Clean Excel, QuickBooks &amp; Xero — Without Cloud Uploads
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Manually retyping vendor names, invoice numbers, VAT/GST amounts, and line items from dozens of monthly
                    PDFs and crumpled travel receipts wastes hours during month-end close. Yet most online PDF-to-Excel
                    invoice tools lock batch uploads behind $50–$100/month subscriptions and require uploading confidential
                    financial records to external AI servers.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools combines coordinate-aware PDF extraction, browser-local WASM OCR for scanned receipts,
                    multi-locale European/US number &amp; date parsing, automatic math cross-checks, and duplicate invoice
                    detection into one private workbench that exports directly to 3-sheet Excel, QuickBooks Online, Xero, and
                    Expensify.
                </p>
            </div>

            {/* 6 Accounting Export Formats Matrix */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Supported Accounting &amp; Expense Export Formats
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Export Format</th>
                                <th className="py-3 px-4 font-semibold">Best For</th>
                                <th className="py-3 pl-4 font-semibold">Key Included Columns</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">3-Sheet Accountant Excel (.xlsx)</td>
                                <td className="py-3 px-4">Month-end close &amp; CFO audit</td>
                                <td className="py-3 pl-4">Invoices Summary + Extracted Line Items + Category &amp; Currency Tax Totals</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">QuickBooks Online CSV</td>
                                <td className="py-3 px-4">Direct QBO Bills / Expenses import</td>
                                <td className="py-3 pl-4">*BillNo, *Supplier, *BillDate, *DueDate, Category, Amount, TaxAmount</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Xero Bills CSV</td>
                                <td className="py-3 px-4">Direct Xero Purchases import</td>
                                <td className="py-3 pl-4">*ContactName, *InvoiceNumber, *InvoiceDate, *UnitAmount, *AccountCode, *TaxType</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Expensify / Concur CSV</td>
                                <td className="py-3 px-4">Team travel &amp; receipt reimbursements</td>
                                <td className="py-3 pl-4">Merchant, Date, Amount, Currency, Category, Tax, ReceiptNumber</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FAQs */}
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

            {/* Related Document & Finance Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Document &amp; Accounting Automation Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF to Excel Table Converter →
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Contractor vs. Employee Cost Comparator →
                    </Link>
                </div>
            </div>
        </section>
    );
}
