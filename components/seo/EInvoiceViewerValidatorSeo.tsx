import React from 'react';
import Link from 'next/link';

export const EINVOICE_VIEWER_FAQS = [
    {
        question: 'Does KivaroTools upload my XRechnung, Peppol, Factur-X, or ZATCA invoice to a server?',
        answer:
            'No. Every XML parse, hybrid PDF/A-3 embedded XML extraction, EN 16931 math audit, IBAN Mod-97 checksum check, ZATCA TLV QR decode, and 3-sheet Excel export executes 100% locally inside your web browser memory. Your supplier and customer invoices never leave your device.',
    },
    {
        question: 'Which global e-invoice formats are supported in one tool?',
        answer:
            'KivaroTools auto-detects OASIS UBL 2.1 XML (Peppol BIS Billing 3.0, German XRechnung UBL, Dutch NLCIUS, AU/NZ PINT, Saudi ZATCA Phase 2 Invoices & Credit Notes), UN/CEFACT Cross Industry Invoice XML (XRechnung CII, ZUGFeRD 2.x, French Factur-X), and hybrid PDF/A-3 files containing embedded invoice XML.',
    },
    {
        question: 'Why does viewing the embedded XML inside a ZUGFeRD or Factur-X PDF matter?',
        answer:
            'Under European e-invoicing regulations (including Germany\'s BMF guidance for mandatory B2B e-invoicing), the structured XML payload embedded inside a hybrid PDF/A-3 is the legally authoritative record—not the visual PDF layer. KivaroTools extracts and renders the true embedded XML directly in your browser.',
    },
    {
        question: 'What mathematical and EN 16931 compliance checks are performed?',
        answer:
            'The engine validates mandatory EN 16931 business terms (BT-1 Invoice Number, BT-2 ISO Issue Date, BT-5 Currency, Seller/Buyer details, German Leitweg-ID) and verifies exact integer-cent arithmetic across BR-CO-10 (sum of line net amounts), BR-CO-14 (sum of VAT subtotals), BR-CO-15 (Net + VAT = Gross), and BR-CO-16 (Gross - Prepaid = Payable Amount).',
    },
    {
        question: 'How does the Saudi ZATCA Phase 1 & Phase 2 QR decoder work?',
        answer:
            'KivaroTools decodes Base64 TLV (Tag-Length-Value) ZATCA QR strings both when embedded inside UBL 2.1 XML and when pasted standalone. It extracts Tags 1–5 (Seller, 15-digit VAT ID, Timestamp, Total, VAT) plus Phase 2 Tags 6–9 (XML SHA-256 hash, ECDSA signature, public key, ZATCA stamp) and cross-checks QR totals against XML totals.',
    },
    {
        question: 'Can I batch-convert multiple e-invoice XMLs into a single Excel (.xlsx) workbook?',
        answer:
            'Yes. Drop up to 50 XML or hybrid PDF e-invoices at once and download a single 3-sheet Enterprise Excel (.xlsx) workbook containing Invoices_Register (one summary row per invoice), All_Line_Items (every line item across all invoices), and Validation_Audit—all CWE-1236 formula-safe.',
    },
    {
        question: 'How are cryptic UN/ECE unit and VAT codes translated?',
        answer:
            'E-invoice XML files store codes like HUR, C62, DAY, or AE instead of human words. KivaroTools automatically translates UN/ECE Rec 20 units (HUR -> Hour, C62 -> Unit/Piece, KGM -> Kilogram) and UNCL5305 VAT categories (S -> Standard Rate, AE -> VAT Reverse Charge, E -> Exempt, K -> Intra-EU Supply).',
    },
    {
        question: 'Does the tool verify the payment IBAN on the invoice?',
        answer:
            'Yes. Any payment IBAN (BT-84) extracted from the e-invoice is automatically checked using the ISO 13616 Mod-97 checksum algorithm across 85+ countries, flagging mistyped or fraudulent bank account numbers immediately.',
    },
    {
        question: 'Can I extract PDF or timesheet attachments embedded inside a Peppol or XRechnung XML?',
        answer:
            'Yes. If an e-invoice includes Base64-encoded AdditionalDocumentReference attachments (such as a visual invoice copy or delivery note), KivaroTools lists them in the QR & Attachments tab with one-click local download.',
    },
    {
        question: 'Does this replace an official government tax-office validator?',
        answer:
            'No. While our 25-rule EN 16931, math reconciliation, IBAN, and ZATCA QR auditor catches the vast majority of structural and arithmetic errors before booking, final legal clearance remains with your certified Peppol Access Point, KoSIT validator, or ZATCA Fatoora portal.',
    },
];

export default function EInvoiceViewerValidatorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: EINVOICE_VIEWER_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <section className="w-full max-w-5xl mx-auto mt-12 space-y-10 text-slate-700 dark:text-slate-300 print:hidden">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Open, Validate &amp; Export Global E-Invoices (XRechnung, Peppol, Factur-X, ZUGFeRD &amp; ZATCA) Locally
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    With mandatory B2B e-invoicing live across Germany (XRechnung &amp; ZUGFeRD), Belgium and the Netherlands
                    (Peppol BIS Billing 3.0), France (Factur-X), Saudi Arabia (ZATCA Phase 2), and expanding globally, accounting
                    teams increasingly receive raw <code className="text-xs">.xml</code> files and hybrid PDF/A-3 documents that
                    are impossible for humans to audit by hand.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    Instead of uploading confidential vendor bills to third-party cloud validators or paying for desktop Pro
                    licenses to export Excel spreadsheets, KivaroTools parses, validates, translates UN/ECE codes, verifies IBAN
                    Mod-97 checksums, decodes ZATCA TLV QR tags, and batch-exports up to 50 e-invoices to 3-sheet Excel directly
                    in your browser RAM.
                </p>
            </div>

            {/* Supported Standards Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Supported Global E-Invoicing Standards &amp; Profiles
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Standard / Profile</th>
                                <th className="py-3 px-4 font-semibold">Primary Regions</th>
                                <th className="py-3 pl-4 font-semibold">Syntax &amp; Key Checks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Peppol BIS Billing 3.0</td>
                                <td className="py-3 px-4">EU, Belgium, Netherlands, Nordics, Singapore, AU/NZ</td>
                                <td className="py-3 pl-4">OASIS UBL 2.1 XML · EN 16931 math &amp; IBAN Mod-97</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">XRechnung (UBL &amp; CII)</td>
                                <td className="py-3 px-4">Germany (B2G &amp; B2B)</td>
                                <td className="py-3 pl-4">UBL 2.1 / CII XML · Leitweg-ID (BT-10) &amp; VAT breakdown</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">ZUGFeRD 2.x &amp; Factur-X</td>
                                <td className="py-3 px-4">Germany, France, EU</td>
                                <td className="py-3 pl-4">UN/CEFACT CII XML &amp; Hybrid PDF/A-3 embedded XML extraction</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">ZATCA Phase 1 &amp; Phase 2</td>
                                <td className="py-3 px-4">Saudi Arabia (Fatoora)</td>
                                <td className="py-3 pl-4">UBL 2.1 XML · Base64 TLV QR Tags 1–9 &amp; 15-digit VAT validation</td>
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
                    {EINVOICE_VIEWER_FAQS.map((faq, idx) => (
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
                    Related Browser-Local Finance &amp; Document Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF Invoice &amp; Bank Statement PII Scrubber →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF to Excel &amp; CSV Converter →
                    </Link>
                    <Link
                        href="/document/pdf-merge-split"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Private PDF Merge &amp; Split →
                    </Link>
                </div>
            </div>
        </section>
    );
}
