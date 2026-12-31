import React from 'react';
import Link from 'next/link';

export const EINVOICE_VIEWER_FAQS = [
    {
        question: 'Does KivaroTools upload my XRechnung, Peppol, Factur-X, or ZATCA invoice to a server?',
        answer:
            'No. Every XML parse, hybrid PDF/A-3 embedded XML extraction, 25-rule EN 16931 math audit, IBAN Mod-97 checksum check, ZATCA TLV QR decode, and 3-sheet Excel export runs locally inside your web browser memory. Your supplier and customer invoices never leave your device.',
    },
    {
        question: 'Which global e-invoice formats are supported in one tool?',
        answer:
            'The engine auto-detects OASIS UBL 2.1 XML (Peppol BIS Billing 3.0, German XRechnung UBL, Dutch NLCIUS, AU/NZ PINT, Saudi ZATCA Phase 2 Invoices and Credit Notes), UN/CEFACT Cross Industry Invoice XML (XRechnung CII, ZUGFeRD 2.x, French Factur-X), hybrid PDF/A-3 files containing embedded XML, and raw XML pasted directly into the Paste Raw XML drawer.',
    },
    {
        question: 'Why does viewing the embedded XML inside a ZUGFeRD or Factur-X PDF matter?',
        answer:
            'In hybrid PDF/A-3 e-invoices (ZUGFeRD and Factur-X), the structured XML attachment carries the machine-readable accounting data alongside the visual PDF layer. KivaroTools extracts that embedded XML via /AF Associated Files, /Names and nested /Kids trees, or a UTF-8 raw-byte fallback so you can audit the exact structured figures and save the extracted .xml file in one click.',
    },
    {
        question: 'What mathematical and EN 16931 compliance checks are performed?',
        answer:
            'The 25-rule auditor checks mandatory EN 16931 business terms (such as BT-1 Invoice Number, BT-2 Issue Date, BT-5 Currency, Seller/Buyer details, and German Leitweg-ID BT-10) and runs integer-cent arithmetic reconciliation with a ±0.01 rounding tolerance across BR-CO-10 (line net sum), BR-CO-14 (VAT subtotals), BR-CO-15 (Net + VAT = Gross), and BR-CO-16 (Gross - Prepaid = Payable Amount).',
    },
    {
        question: 'How does the Saudi ZATCA Phase 1 & Phase 2 QR decoder work?',
        answer:
            'The ZATCA QR & Attachments tab decodes Base64 TLV (Tag-Length-Value) QR payloads both when embedded inside UBL 2.1 XML and when pasted standalone (up to 16 KB). It extracts Tags 1–5 (Seller, 15-digit Saudi VAT ID, Timestamp, Total, VAT) plus Phase 2 Tags 6–9 (XML hash, ECDSA signature, public key, ZATCA stamp) and cross-checks embedded QR totals against the XML totals.',
    },
    {
        question: 'Can I batch-convert multiple e-invoice XMLs into a single Excel (.xlsx) workbook?',
        answer:
            'Yes. Drop up to 50 XML or hybrid PDF/A-3 files (up to 50 MB each) at once, triage the batch with the All, Errors, Warnings, and Valid filters, and export a 3-sheet Excel (.xlsx) workbook containing Invoices_Register, All_Line_Items, and Validation_Audit—or export RFC-4180 CSV and JSON. Every string cell is sanitized against CWE-1236 spreadsheet formula injection.',
    },
    {
        question: 'How are UN/ECE unit and VAT codes translated?',
        answer:
            'Structured XML invoices store short codes such as HUR, C62, DAY, or AE instead of plain words. KivaroTools translates UN/ECE Rec 20 units (for example HUR to Hour, C62 to Unit/Piece, KGM to Kilogram) and UNCL5305 VAT categories (S to Standard Rate, AE to VAT Reverse Charge, E to Exempt, K to Intra-EU Supply) across both the paper view and exported spreadsheets.',
    },
    {
        question: 'Does the tool verify the payment IBAN on the invoice?',
        answer:
            'Yes. Any payment IBAN (BT-84) extracted from UBL or CII XML is automatically validated using the ISO 13616 Mod-97 checksum algorithm (covering 89 countries), flagging mistyped or invalid bank account numbers in the Readable Paper Invoice and 25-Rule Compliance Audit tabs.',
    },
    {
        question: 'Can I extract PDF or timesheet attachments embedded inside a Peppol or XRechnung XML?',
        answer:
            'Yes. When a UBL AdditionalDocumentReference or CII AdditionalReferencedDocument carries Base64-encoded binary attachments (such as a visual invoice copy or timesheet), KivaroTools lists them in the ZATCA QR & Attachments tab with sanitized one-click Save File downloads.',
    },
    {
        question: 'Does this replace an official government or Schematron validator?',
        answer:
            'No. This browser tool runs 25 semantic EN 16931, arithmetic, IBAN, and ZATCA TLV checks for pre-booking review and debugging. It does not execute official KoSIT XML Schema/Schematron rules or verify ZATCA Phase 2 ECDSA cryptographic signatures. Final legal clearance remains with your certified Peppol Access Point, KoSIT validator, or ZATCA Fatoora portal.',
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

            {/* 1. Direct Intro */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Open, Validate &amp; Export Global E-Invoices (XRechnung, Peppol, Factur-X, ZUGFeRD &amp; ZATCA) Locally
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Open raw <code className="text-xs">.xml</code> invoices and hybrid PDF/A-3 files (ZUGFeRD and Factur-X)
                    as a readable paper invoice, run a 25-rule EN 16931 math and IBAN audit, and batch-export up to 50 invoices
                    into a 3-sheet Excel workbook—entirely inside your browser with zero server uploads.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    Accountants, AP/AR bookkeepers, freelancers, and ERP developers can inspect supplier invoices across UBL 2.1
                    and UN/CEFACT CII formats without installing desktop software or sending confidential tax IDs, bank details,
                    and line-item pricing to external validation servers.
                </p>
            </div>

            {/* 2. How to Use (Matches Exact UI Labels) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Read, Audit &amp; Export E-Invoices in 4 Steps
                </h2>
                <ol className="list-decimal pl-5 space-y-3 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">Load files or paste raw XML:</strong> Drag up to 50{' '}
                        <code className="text-xs">.xml</code> or hybrid <code className="text-xs">.pdf</code> files into the
                        dropzone, click <strong>Paste Raw XML</strong> to inspect an API/ERP payload directly, or test immediately
                        with one of the three built-in global samples.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Review the formatted invoice:</strong> Inspect seller
                        and buyer details, Leitweg-ID or order references, translated UN/ECE units, VAT breakdown, and payment IBAN
                        status inside the <strong>Readable Paper Invoice</strong> tab.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Triage compliance &amp; QR tags:</strong> Open{' '}
                        <strong>25-Rule Compliance Audit</strong> to filter findings by <strong>All</strong>,{' '}
                        <strong>Errors</strong>, <strong>Warnings</strong>, or <strong>Info</strong> and click{' '}
                        <strong>Copy Audit Summary</strong>. Use <strong>ZATCA QR &amp; Attachments</strong> to decode Tags 1–9 or
                        download embedded XML attachments, and <strong>Formatted XML Inspector</strong> to search tags line by line.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Print or batch-export:</strong> Click{' '}
                        <strong>Print / Save PDF</strong> from any tab (the tool switches to the Readable Paper Invoice before
                        printing), save the raw payload with <strong>Download Extracted XML</strong>, or export the whole batch as{' '}
                        <strong>3-Sheet Excel (.xlsx)</strong>, <strong>CSV</strong>, or <strong>JSON</strong>.
                    </li>
                </ol>
            </div>

            {/* 3. Supported Standards & Core Capabilities */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Supported Global E-Invoicing Standards &amp; Capabilities
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-4 font-semibold">Standard / Profile</th>
                                <th scope="col" className="py-3 px-4 font-semibold">Primary Regions</th>
                                <th scope="col" className="py-3 pl-4 font-semibold">Syntax &amp; Key Checks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">Peppol BIS Billing 3.0</td>
                                <td className="py-3 px-4">EU, Belgium, Netherlands (NLCIUS), Nordics, Singapore, AU/NZ (PINT)</td>
                                <td className="py-3 pl-4">OASIS UBL 2.1 XML · EN 16931 math, seller/buyer endpoints &amp; IBAN Mod-97</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">XRechnung (UBL &amp; CII)</td>
                                <td className="py-3 px-4">Germany (B2G &amp; B2B)</td>
                                <td className="py-3 pl-4">UBL 2.1 / CII XML · Leitweg-ID (BR-DE-15 / BT-10) &amp; VAT breakdown</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">ZUGFeRD 2.x &amp; Factur-X</td>
                                <td className="py-3 px-4">Germany, France, EU</td>
                                <td className="py-3 pl-4">UN/CEFACT CII XML &amp; Hybrid PDF/A-3 extraction + 1-click Download Extracted XML</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">ZATCA Phase 1 &amp; Phase 2</td>
                                <td className="py-3 px-4">Saudi Arabia (Fatoora)</td>
                                <td className="py-3 pl-4">UBL 2.1 XML · Base64 TLV QR Tags 1–9, 15-digit VAT check &amp; QR-to-XML total match</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">Batch Triage &amp; Multi-Currency Totals</h3>
                        <p className="leading-relaxed">
                            When two or more invoices are loaded, the Batch Summary strip displays counts for Valid, Errors, and
                            Warnings alongside currency-grouped total payable amounts, with quick filter buttons that automatically
                            focus the first matching invoice.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">Formula-Safe 3-Sheet Excel, CSV &amp; JSON</h3>
                        <p className="leading-relaxed">
                            Export one consolidated workbook (<code className="text-xs">Invoices_Register</code>,{' '}
                            <code className="text-xs">All_Line_Items</code>, <code className="text-xs">Validation_Audit</code>),
                            RFC-4180 CSV with UTF-8 BOM (preserving zero-line invoices as header rows), or structured JSON—with
                            CWE-1236 formula-injection escaping on every text cell.
                        </p>
                    </div>
                </div>
            </div>

            {/* 4. Worked Examples (Clearly Labeled Fictional Samples from Built-in Engine) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Examples Using the Built-In Fictional Samples
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed">
                    All three instant samples below use fictional companies and test figures bundled inside the tool so you can
                    verify each syntax before loading real accounting records:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">Sample 1: German XRechnung (UBL 2.1)</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            File: <code className="font-mono">xrechnung_berlin_2026.xml</code> (Invoice <code className="font-mono">XR-2026-1094</code>)
                        </p>
                        <p className="leading-relaxed">
                            Fictional supplier <strong>RheinTech Systems GmbH</strong> bills <strong>Mittelstand Industrial AG</strong>{' '}
                            with Leitweg-ID <code className="font-mono">991-12345-67</code>, net <code className="font-mono">EUR 4,500.00</code>,
                            19% VAT <code className="font-mono">EUR 855.00</code>, gross <code className="font-mono">EUR 5,355.00</code>, and
                            IBAN <code className="font-mono">DE89370400440532013000</code> (Mod-97 Valid, 100/100 score).
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">Sample 2: French / EU Factur-X (CII)</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            File: <code className="font-mono">factur-x_eu_consulting_2026.xml</code> (Invoice <code className="font-mono">FX-2026-0418</code>)
                        </p>
                        <p className="leading-relaxed">
                            Fictional supplier <strong>Atelier Numerique SAS</strong> bills <strong>Nordic Commerce BV</strong>{' '}
                            using UN/CEFACT CII date <code className="font-mono">20261120</code> (formatted to{' '}
                            <code className="font-mono">2026-11-20</code>), net <code className="font-mono">EUR 3,000.00</code>, 20% VAT{' '}
                            <code className="font-mono">EUR 600.00</code>, gross <code className="font-mono">EUR 3,600.00</code>, and
                            valid French SEPA IBAN.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">Sample 3: Saudi ZATCA Phase 2 (UBL + QR)</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                            File: <code className="font-mono">zatca_phase2_riyadh_2026.xml</code>
                        </p>
                        <p className="leading-relaxed">
                            Fictional supplier <strong>Al-Riyadh Cloud Systems LLC</strong> (VAT{' '}
                            <code className="font-mono">310122393500003</code>) bills <strong>Gulf Logistics Trading Co.</strong> for{' '}
                            <code className="font-mono">SAR 10,000.00</code> net + 15% VAT <code className="font-mono">SAR 1,500.00</code> ={' '}
                            <code className="font-mono">SAR 11,500.00</code>, with embedded Phase 2 TLV QR Tags 1–7 reconciled against XML totals.
                        </p>
                    </div>
                </div>
            </div>

            {/* 5. Privacy, Security & Technical Limits */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Privacy Architecture, Guardrails &amp; Honest Limitations
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm leading-relaxed">
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">How Browser-Local Processing Works</h3>
                        <ul className="list-disc pl-5 space-y-1.5">
                            <li>
                                <strong>Zero server upload:</strong> Files are read in browser memory via{' '}
                                <code className="text-xs">File.arrayBuffer()</code> with no external API calls, tracking payloads, or
                                cloud storage.
                            </li>
                            <li>
                                <strong>On-demand library loading:</strong> Heavy modules (<code className="text-xs">pdf-lib</code> for
                                hybrid PDF/A-3 extraction and <code className="text-xs">xlsx</code> for Excel export) load dynamically
                                only when needed.
                            </li>
                            <li>
                                <strong>Defensive parsing guardrails:</strong> Pre-read file-size validation, concurrent{' '}
                                <code className="text-xs">DecompressionStream</code> inflation with a 15 MB zip-bomb cap, 100,000-node
                                XML tree cap, sanitized download filenames, and CWE-1236 spreadsheet formula escaping.
                            </li>
                        </ul>
                    </div>
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">Known Limitations to Keep in Mind</h3>
                        <ul className="list-disc pl-5 space-y-1.5">
                            <li>
                                <strong>Hard browser caps:</strong> Up to <strong>50 files</strong> per batch, <strong>50 MB</strong> per
                                file, <strong>15 MB</strong> max decompressed XML or pasted raw XML, and <strong>16 KB</strong> max
                                standalone ZATCA QR string.
                            </li>
                            <li>
                                <strong>Hybrid PDFs only:</strong> Standard visual or scanned PDFs without an embedded XML attachment
                                cannot be parsed as structured e-invoices.
                            </li>
                            <li>
                                <strong>Semantic vs. official clearance:</strong> Checks 25 core EN 16931, math, IBAN, and ZATCA TLV
                                rules—not full KoSIT XSD/Schematron suites or ECDSA signature verification. Processing speed on 50-file
                                batches depends on local device CPU and RAM.
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* 6. Common E-Invoice Errors & Practical Tips */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Common E-Invoice Validation Errors &amp; How to Fix Them
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">BR-DE-15 (Missing Buyer Reference / Leitweg-ID):</strong>{' '}
                        German XRechnung invoices require <code className="text-xs">cbc:BuyerReference</code> (UBL) or{' '}
                        <code className="text-xs">ram:BuyerReference</code> (CII). Add the public authority Leitweg-ID or internal
                        routing code before submission.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">BR-CO-10 / BR-CO-15 (Arithmetic Mismatch):</strong> Check
                        whether document-level allowances or charges were omitted from <code className="text-xs">TaxExclusiveAmount</code>.
                        The engine allows a <code className="text-xs">±0.01</code> rounding tolerance; larger deltas flag in red.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">IBAN Mod-97 Checksum Failure:</strong> A single transposed
                        digit in <code className="text-xs">PayeeFinancialAccount</code> breaks Mod-97 verification. Confirm the
                        supplier&apos;s bank details before releasing payment.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">ZATCA QR / XML Total Mismatch:</strong> When Tag 4 (Total)
                        or Tag 5 (VAT) in the Base64 QR differs from the XML <code className="text-xs">TaxInclusiveAmount</code> or{' '}
                        <code className="text-xs">TaxAmount</code> by more than <code className="text-xs">0.01</code>, regenerate the
                        QR payload from the final XML totals.
                    </li>
                </ul>
            </div>

            {/* 7. Neutral Comparison Table (Verified 2026-12-09) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Other E-Invoice Viewers &amp; Validators
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed">
                    Different workflows call for different tools—for example, official KoSIT Schematron clearance versus rapid
                    local batch triage and Excel export:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th scope="col" className="py-3 pr-3 font-semibold">Tool</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Pricing &amp; Sign-Up</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Processing</th>
                                <th scope="col" className="py-3 px-3 font-semibold">Formats &amp; Limits</th>
                                <th scope="col" className="py-3 pl-3 font-semibold">Validation &amp; Export</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">KivaroTools (This Tool)</td>
                                <td className="py-3 px-3">Free, no sign-up</td>
                                <td className="py-3 px-3">100% in browser (no upload)</td>
                                <td className="py-3 px-3">UBL 2.1, CII, Hybrid PDF/A-3, Raw XML paste · Up to 50 files (50 MB each)</td>
                                <td className="py-3 pl-3">25-rule EN 16931, IBAN, ZATCA QR Tags 1–9 · 3-sheet Excel, CSV, JSON, XML</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">ValidateFin (Factur-X)</td>
                                <td className="py-3 px-3">Free, no sign-up</td>
                                <td className="py-3 px-3">100% in browser (no upload)</td>
                                <td className="py-3 px-3">Factur-X &amp; ZUGFeRD 2.x PDF · Max 20 MB (separate UBL page)</td>
                                <td className="py-3 pl-3">Semantic EN 16931 check &amp; embedded XML view</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">Invoice-Converter (XRechnung)</td>
                                <td className="py-3 px-3">Free (30/hr, 6/min); paid PDF converter from €10/mo or €5/file</td>
                                <td className="py-3 px-3">Server-side (deleted after check)</td>
                                <td className="py-3 px-3">XRechnung UBL &amp; CII XML · Max 2 MB</td>
                                <td className="py-3 pl-3">Official KoSIT XML Schema + Schematron report</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">SelectPdf E-Invoice Viewer</td>
                                <td className="py-3 px-3">Free, no sign-up</td>
                                <td className="py-3 px-3">On-device in browser (no upload)</td>
                                <td className="py-3 px-3">ZUGFeRD, Factur-X, XRechnung embedded in PDF</td>
                                <td className="py-3 pl-3">Invoice preview, PDF standard check &amp; save extracted XML</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">Quba-Viewer 2.0</td>
                                <td className="py-3 px-3">Free, open-source (Apache)</td>
                                <td className="py-3 px-3">Desktop app (Win/Mac/Linux); online Mustangserver for validation</td>
                                <td className="py-3 px-3">Peppol, CII, UBL, XRechnung, Factur-X/ZUGFeRD, Order-X</td>
                                <td className="py-3 pl-3">Visual viewing, PDF export &amp; optional online validation</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 8. FAQs */}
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

            {/* 9. Internal Related Tools */}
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

// END OF FILE: components/tools/EInvoiceViewerValidatorSeo.tsx