import React from 'react';
import Link from 'next/link';
import {
    ShieldCheck,
    Layers,
    FileSpreadsheet,
    AlertTriangle,
    Cpu,
    HelpCircle,
    Terminal,
    Sparkles,
    Scale,
    Sliders,
} from 'lucide-react';

export interface FaqItem {
    question: string;
    answer: string;
}

export const PDF_SCRUBBER_FAQS: FaqItem[] = [
    {
        question: 'Why is drawing a black rectangle over a bank statement in a standard PDF editor unsafe?',
        answer:
            'Drawing a black or white shape in a basic PDF editor only adds a visual rectangle on top of the page while leaving the underlying Tj and TJ text operators intact inside the content stream. Anyone who opens the file can press Ctrl+A, copy-paste into a text editor, or run pdftotext to read your bank account number, IBAN, credit card PAN, and transaction amounts. KivaroTools decompresses the stream, excises the selected characters from the text operators (Mode B) or burns opaque boxes into rasterized 2x page pixels with no text layer (Mode A), and writes a clean single-generation PDF.',
    },
    {
        question: 'Are my bank statements, tax forms, or invoices uploaded to any server?',
        answer:
            'No. Your selected file contents are processed locally in your browser memory using a background Web Worker (with automatic main-thread fallback) and are not uploaded to KivaroTools servers. The website may still load general analytics or other third-party website resources.',
    },
    {
        question: 'What can I redact on a bank statement for a landlord versus a mortgage underwriter?',
        answer:
            'In Landlord / Rental Proof-of-Income mode, your name, address, and payroll/salary deposit rows stay visible while account numbers, IBANs, card PANs, and tax IDs are masked to their last 4 digits, routing/MICR lines are blacked out, personal spend rows are hidden, and coupled running balances are flagged. In Mortgage & Loan Underwriter mode, your name, address, deposits, and running balances remain visible while full account, card, IBAN, and tax numbers are masked to their last 4 digits (for example, ********3746) and routing/MICR lines are blacked out.',
    },
    {
        question: 'How does the Financial Math Dependency & Reverse-Engineering Leak Guard work?',
        answer:
            'If you redact a personal debit on Row #2 of a bank statement (for example, $120.00 in our fictional sample) but leave the Running Balance on Row #1 ($18,500.00) and Row #2 ($18,380.00) visible, a recipient can subtract $18,500.00 - $18,380.00 to solve the exact hidden amount. The same applies when an invoice Subtotal is hidden while Tax and Grand Total remain visible. Transactions & Math Guard detects these coupled equations automatically and locks the linked running balances or totals on export.',
    },
    {
        question: 'What is the difference between Mode B (Surgical Vector CDR) and Mode A (True Pixel-Burn-In Flattened PDF)?',
        answer:
            'Both modes remove redacted data and purge all 12 hidden PDF surfaces into a single-generation xref file (%%EOF count = 1). Mode B (*_scrubbed_verified.pdf) excises selected substrings from the vector text stream while keeping unredacted text sharp and searchable. Mode A (*_burned_flattened.pdf) renders each page via PDF.js at 2x canvas resolution—preserving original bank logos, tables, and page layout—burns opaque redaction rectangles directly into the pixels, exports a zero-text-layer flat PDF, and syncs its SHA-256 hash with Forensic Proof & SHA-256 and the compliance certificate. If Mode A rasterization cannot complete, the download aborts with an alert rather than silently exporting an unflattened vector PDF.',
    },
    {
        question: 'How do I redact a scanned image-only bank statement that has no selectable text?',
        answer:
            'This tool does not run built-in OCR on image-only scans. For scanned PDFs without an embedded text layer, open the Redaction Studio tab in Visual PDF Canvas view, click and drag directly over signatures, logos, account numbers, or totals to draw custom redaction zones (or enter exact X, Y, Width, and Height in points and enable Propagate across all pages), and export in Mode A (True Pixel-Burn-In Flattened PDF) so the zones are burned into the rendered page pixels.',
    },
    {
        question: 'What hidden PDF surfaces, ZATCA QR codes, and Factur-X XML files are removed by 12-Surface Deep CDR?',
        answer:
            'The Deep CDR engine inspects and strips all 12 internal leak vectors: (1) Page content stream Tj/TJ operators, (2) Invisible 3 Tr OCR text layers, (3) /Info dictionary keys, (4) XMP /Metadata XML packets, (5) /Outlines bookmarks and named destinations, (6) /Annots sticky notes, /URI links, and unapplied /Redact marks, (7) /AcroForm /V, /DV, and /XFA form fields, (8) /EmbeddedFiles and PDF/A-3 /AF Factur-X or ZUGFeRD XML attachments, (9) /JS and /OpenAction JavaScript triggers, (10) Incremental save history (multiple %%EOF trailers) and /Thumb page thumbnails, (11) /StructTreeRoot /ActualText accessibility trees, and (12) Custom /ToUnicode CMap tables and hidden /OCProperties layers. It also decodes Saudi ZATCA Base64 TLV QR payloads (Tags 1-5) for inspection and strips them on export.',
    },
    {
        question: 'What is included in the SHA-256 Certificate, Privilege Log (.xlsx/.csv), and .kivaro-vault V3 sidecar?',
        answer:
            'The downloadable *_redaction_certificate.json records the input SHA-256 hash, the output SHA-256 hash (matched to either Mode B *_scrubbed_verified.pdf or Mode A *_burned_flattened.pdf), active preset, category counts, 12-surface CDR pass status, and regulatory alignment notes—without storing raw secrets. The eDiscovery Privilege Log (.xlsx or .csv) logs Redaction ID, Page, Category, Field Label, Masked Preview, Style, Exemption Code, and Validator while neutralizing CWE-1236 spreadsheet formulas and stripping illegal XML 1.0 control characters. The optional passphrase-encrypted .kivaro-vault V3 sidecar (PBKDF2-HMAC-SHA256 10,000 iterations + HMAC-SHA256 verification) lets you locally save and restore entity selections, transaction flags, and custom coordinate zones.',
    },
    {
        question: 'What are the file size, page count, encryption, and custom regex limits?',
        answer:
            'The client-side engine enforces a 250 MB input PDF limit, a 250 MB decompressed stream ceiling to guard against Zlib decompression bombs, and a 2,000-page ceiling per document. Password-encrypted PDFs (/Encrypt) are rejected until unlocked so all 12 surfaces can be inspected deterministically. Custom Regex rules are capped at 200 characters and block nested or catastrophic quantifiers (ReDoS guard) to prevent browser freezes.',
    },
];

const HOW_TO_STEPS = [
    {
        position: 1,
        name: 'Load a Financial PDF or Built-In Sample Document',
        text: 'Drop a local PDF bank statement, B2B tax invoice, or W-2 / payroll packet (up to 250 MB and 2,000 pages) into the browser dropzone, or click one of the 3 built-in fictional sample PDFs (Bank Statement, B2B Tax Invoice, or Payroll & W-2). The engine parses each page’s real /MediaBox dimensions (Letter, A4, Legal, or Landscape) and runs checksum validators locally.',
    },
    {
        position: 2,
        name: 'Select a Workflow Preset, Custom Zones & Regex Rules in Redaction Studio',
        text: 'Choose one of the 6 workflow presets (default: Landlord / Rental Proof-of-Income). In the Redaction Studio tab, inspect pages in Visual PDF Canvas or Text & Token Inspector, click and drag to draw custom redaction zones over logos or signatures (or set X, Y, Width, Height in points), add literal or Regex (.*) / Case-Sensitive (Aa) rules across all occurrences per line, and use Undo/Redo (Ctrl/Cmd+Z) across up to 25 steps.',
    },
    {
        position: 3,
        name: 'Resolve Coupled Balances in Transactions & Math Guard and Audit 12-Surface Deep CDR',
        text: 'Open Transactions & Math Guard to inspect multi-currency ledger rows ($, €, £, ₹, USD, EUR, GBP, PKR, SAR, AED, INR, AUD, CAD, CHF) and click Lock All Coupled Balances & Totals if any redacted amount is solvable via subtraction. Review 12-Surface Deep CDR to inspect exposed /Info keys, XMP metadata, ZATCA TLV QR tags, and embedded Factur-X / ZUGFeRD XML payloads queued for removal.',
    },
    {
        position: 4,
        name: 'Verify Forensic Proof & Export Your Scrubbed PDF, Certificate, Logs, or Vault',
        text: 'Check the Safe-to-Share Readiness strip and open Forensic Proof & SHA-256 to verify 0 recoverable secrets and %%EOF count = 1 for either Mode B (*_scrubbed_verified.pdf) or Mode A (*_burned_flattened.pdf). Download the scrubbed PDF, copy or export the SHA-256 Compliance Certificate (.json), or open Vault & Privilege Logs to export .xlsx/.csv logs and encrypted .kivaro-vault V3 backups.',
    },
];

export default function PdfScrubberSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: PDF_SCRUBBER_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };

    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Permanently Redact a PDF Bank Statement or Invoice Locally in Your Browser',
        description:
            'Step-by-step guide to redacting IBANs, Luhn Card PANs, routing numbers, Tax IDs, coupled running balances, and 12 hidden PDF metadata surfaces locally without server uploads.',
        step: HOW_TO_STEPS.map((step) => ({
            '@type': 'HowToStep',
            position: step.position,
            name: step.name,
            text: step.text,
        })),
    };

    return (
        <article className="mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* ============================================================================
                SECTION 1: DIRECT OVERVIEW & LOCAL PRIVACY DISCLOSURE
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-overview"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <h2
                        id="pdf-scrubber-overview"
                        className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                    >
                        Permanently Redact PDF Bank Statements, Invoices &amp; Tax Forms in Your Browser
                    </h2>
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 shrink-0">
                        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                        12-Surface Deep CDR Engine
                    </span>
                </div>

                <p className="mt-3 w-full text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    This client-side PDF scrubber permanently removes account numbers, international IBANs, Luhn-verified card PANs,
                    routing and MICR lines, national tax IDs, personal transactions, and 12 hidden PDF metadata surfaces directly in
                    your browser—without uploading your financial documents to any server. Unlike drawing a black box in a basic
                    editor, it physically excises target characters from PDF content streams (<strong>Mode B</strong>) or burns
                    opaque boxes into 2&times; rasterized page pixels with zero text layer (<strong>Mode A</strong>), then verifies
                    zero recoverable secrets before you share the file.
                </p>

                <blockquote className="p-4 my-5 bg-blue-50/80 border-l-4 border-blue-600 rounded-r-xl dark:bg-slate-800/80 not-italic">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Local Browser Processing &amp; Privacy Disclosure:</strong> Your selected PDF bytes are parsed,
                        redacted, and verified locally in browser memory via a Web Worker (with automatic main-thread fallback) and
                        are not uploaded to KivaroTools servers. The website may still load general analytics or other third-party
                        website resources.
                    </p>
                </blockquote>
            </section>

            {/* ============================================================================
                SECTION 2: HOW TO USE (MATCHES UPGRADED UI LABELS & HOWTO SCHEMA)
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-how-to-use"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div className="flex items-center gap-2.5">
                    <Sliders aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-how-to-use"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        How to Use the PDF Bank Statement &amp; Invoice Scrubber
                    </h2>
                </div>

                <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 list-none p-0 m-0">
                    {HOW_TO_STEPS.map((step) => (
                        <li
                            key={step.position}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0"
                        >
                            <div className="flex items-center gap-2.5">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white shrink-0">
                                    {step.position}
                                </span>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    {step.name}
                                </h3>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                {step.text}
                            </p>
                        </li>
                    ))}
                </ol>
            </section>

            {/* ============================================================================
                SECTION 3: CORE CAPABILITIES & FINANCIAL REDACTION CONTROLS
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-capabilities"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div className="flex items-center gap-2.5">
                    <ShieldCheck aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-capabilities"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Core Capabilities &amp; Financial Redaction Controls
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 dark:border-slate-800 dark:bg-slate-800/20 space-y-2 min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            6 Purpose-Built Financial Workflow Presets
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Switch redaction policies in one click without manually hunting through pages:
                        </p>
                        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 list-disc pl-4">
                            <li>
                                <strong>Landlord / Rental Proof-of-Income</strong> (default): Keeps your name, address, and payroll
                                deposits visible while masking account/IBAN/card/tax IDs to last 4 digits and hiding personal spend
                                rows.
                            </li>
                            <li>
                                <strong>Mortgage &amp; Loan Underwriter</strong>: Keeps name, address, deposits, and running balances
                                visible while masking account/card/IBAN/tax numbers to last 4 digits and redacting routing/MICR codes.
                            </li>
                            <li>
                                <strong>Freelancer / Agency Sample Invoice</strong>: Redacts client names, contact info, invoice/PO
                                numbers, currency amounts, wire/IBAN details, and QR codes for safe portfolio sharing.
                            </li>
                            <li>
                                <strong>External Bookkeeper / Tax Audit</strong>: Keeps transaction amounts and ledger dates intact
                                while masking raw bank accounts, card PANs, and SSN/CNIC numbers.
                            </li>
                            <li>
                                <strong>AI / LLM Safe-Upload Pseudonymizer</strong>: Replaces recurring PII with deterministic tokens
                                (such as <code>[PARTY_01]</code>, <code>[IBAN_01]</code>, <code>[ACCT_01]</code>) while preserving
                                numeric math for AI analysis.
                            </li>
                            <li>
                                <strong>Strict Zero-PII Legal / FOIA Discovery</strong>: Applies full blackout with{' '}
                                <code>FOIA (b)(6)</code> statutory exemption codes across all detected personal identifiers.
                            </li>
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 dark:border-slate-800 dark:bg-slate-800/20 space-y-2 min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Checksum-Verified PII, Multi-Currency &amp; ReDoS-Safe Custom Regex
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            To avoid false positives on dates or reference numbers, the engine validates candidates using deterministic
                            checksums: Modulo-10 Luhn (Visa, Mastercard, Amex, Discover, JCB, UnionPay), ISO 13616 Modulo-97-10 IBAN
                            across 80+ countries, Federal Reserve <code>[3,7,1]</code> ABA routing, Indian GSTIN Modulo-36, Aadhaar
                            Verhoeff, and Australian ABN Modulo-89—plus matchers for US SSN/EIN, Pakistan NADRA CNIC and FBR NTN,
                            Saudi ZATCA VAT TIN, UK/EU VAT, UK Sort Code, AU BSB, Check MICR, and SWIFT/BIC.
                        </p>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            The ledger parser recognizes <strong>14 currency formats</strong> (<code>$</code>, <code>&euro;</code>,{' '}
                            <code>&pound;</code>, <code>&#8377;</code>, <code>USD</code>, <code>EUR</code>, <code>GBP</code>,{' '}
                            <code>PKR</code>, <code>SAR</code>, <code>AED</code>, <code>INR</code>, <code>AUD</code>, <code>CAD</code>,{' '}
                            <code>CHF</code>) including spaced ISO codes like <code>PKR 8,500.00</code>. Need to scrub a custom string?
                            Use the Custom Pattern input with Literal or Regex (<code>.*</code>) and Case-Sensitive (<code>Aa</code>)
                            toggles to excise every occurrence per line, protected by a 200-character limit and nested-quantifier ReDoS
                            blocker.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 dark:border-slate-800 dark:bg-slate-800/20 space-y-2 min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Visual PDF Canvas Click-Drag Zones &amp; Mode A vs. Mode B Export
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            In <strong>Redaction Studio</strong>, switch between <strong>Visual PDF Canvas</strong> (PDF.js page
                            rendering with live overlays) and <strong>Text &amp; Token Inspector</strong>. Click and drag directly on
                            the canvas—or enter X, Y, Width, and Height in points—to redact handwritten signatures, bank stamps, or
                            logos, with an option to propagate across all pages. Every page respects its real PDF{' '}
                            <code>/MediaBox</code> dimensions (US Letter, A4, Legal, or Landscape).
                        </p>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Choose <strong>Mode B: Surgical Vector CDR Rebuild</strong> (<code>*_scrubbed_verified.pdf</code>) when
                            recipients need crisp, searchable unredacted text, or <strong>Mode A: True Pixel-Burn-In Flattened PDF</strong>{' '}
                            (<code>*_burned_flattened.pdf</code>) to preserve original logos and layout while burning opaque boxes into
                            2&times; rasterized pixels with zero text layer. If Mode A rendering fails, export aborts with a clear
                            alert instead of silently downloading an unflattened vector file.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-5 dark:border-slate-800 dark:bg-slate-800/20 space-y-2 min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Audit Deliverables: SHA-256 Certificate, Privilege Logs &amp; .kivaro-vault V3
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            In <strong>Forensic Proof &amp; SHA-256</strong>, copy input/output SHA-256 hashes in one click or export{' '}
                            <code>*_redaction_certificate.json</code>—automatically synced to the exact bytes and filename of Mode B or
                            Mode A. In <strong>Vault &amp; Privilege Logs</strong>, export CWE-1236 formula-safe eDiscovery logs as
                            native Excel (<code>*_privilege_log.xlsx</code>, with illegal XML 1.0 control characters stripped) or
                            UTF-8 BOM CSV (<code>*_privilege_log.csv</code>), and save or restore entity selections, transaction flags,
                            and custom zones via a passphrase-encrypted <code>.kivaro-vault</code> V3 file (with 1-click file upload
                            and V2 backward compatibility).
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 4: WORKED EXAMPLES (CLEARLY LABELED FICTIONAL SAMPLES)
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-worked-examples"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-8"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Terminal aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        <h2
                            id="pdf-scrubber-worked-examples"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            Worked Examples (Built-In Fictional Sample Data)
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Both examples below use the tool&apos;s built-in fictional sample PDFs (loaded via the Sample Switcher—no real
                        customer data) to illustrate content-stream excision, coupled running-balance protection, and hybrid e-invoice
                        scrubbing:
                    </p>
                </div>

                {/* Sample 1 */}
                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-blue-600 text-white text-xs font-mono">Sample 1</span>
                        <span>
                            Fictional Commercial Bank Statement (Landlord / Rental Proof-of-Income Mode)
                        </span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Loading the fictional sample <code>apex_commercial_bank_statement_oct2026.pdf</code> under{' '}
                        <strong>Landlord / Rental Proof-of-Income</strong> keeps the payroll deposit visible, masks IBAN, account,
                        and Visa PAN numbers to their last 4 digits, hides the personal spend row, and auto-locks the coupled running
                        balance so <code>$18,500.00 - $18,380.00</code> cannot reveal the <code>$120.00</code> debit:
                    </p>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                            <div className="text-rose-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                BEFORE (Fictional Sample Input Stream &amp; Hidden Surfaces)
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`PK IBAN: PK36SCBL0000001123456702   UK IBAN: GB29NWBK60161331926819
US ABA Routing Number: 021000021   Account No: 884019283746
Corporate Visa Card: 4532-0151-1283-0366
2026-10-03 | STRIPE ENTERPRISE PAYROLL SETTLEMENT | PAYROLL_DEPOSIT | - | $8,500.00 | $18,500.00
2026-10-08 | BLUE BOTTLE COFFEE & DINING | PERSONAL_SPEND | $120.00 | - | $18,380.00
HIDDEN_OCR_LAYER: Account 884019283746 Card 4532-0151-1283-0366
/Author (Zayd Al-Mansoor Account #884019283746)  %%EOF Count: 2`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                            <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                AFTER (Mode B Scrubbed Output — 0 Recoverable Secrets)
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`PK IBAN: ********************6702 [VERIFIED LAST-4]   UK IBAN: ******************6819 [VERIFIED LAST-4]
US ABA Routing Number: [REDACTED: PRIVACY REDACTED]   Account No: ********3746 [VERIFIED LAST-4]
Corporate Visa Card: ****-****-****-0366 [VERIFIED LAST-4]
2026-10-03 | STRIPE ENTERPRISE PAYROLL SETTLEMENT | PAYROLL_DEPOSIT | - | $8,500.00 | [REDACTED: PRIVACY REDACTED]
2026-10-08 | [TRANSACTION ROW REDACTED]
[3 Tr Hidden OCR Layer: PURGED]  [/Info & XMP: PURGED]  %%EOF Count: 1`}</pre>
                        </div>
                    </div>
                </div>

                {/* Sample 2 */}
                <div className="space-y-3 pt-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-mono">Sample 2</span>
                        <span>
                            Fictional Hybrid B2B Tax Invoice (ZATCA TLV QR &amp; Factur-X XML Scrubbing + Mode A Certificate)
                        </span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        On the fictional hybrid PDF/A-3 invoice <code>b2b_hybrid_tax_invoice_facturx_zatca.pdf</code>,{' '}
                        <strong>12-Surface Deep CDR</strong> decodes the Saudi ZATCA Base64 TLV QR tags and embedded{' '}
                        <code>factur-x.xml</code> attachment, purges both on export, and records the exact output filename and
                        SHA-256 hash in <code>*_redaction_certificate.json</code>:
                    </p>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                            <div className="text-indigo-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                Decoded Embedded Payloads in Fictional Sample PDF
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`[ZATCA_TLV_BASE64_QR Decoded Tags 1..5]:
  seller_name_tag1:       "Kivaro Cloud Systems Pvt Ltd"
  vat_reg_number_tag2:    "300123456700003"
  invoice_timestamp_tag3: "2026-10-25T14:30:00Z"
  invoice_total_tag4:     "11500.00"
  vat_total_tag5:         "1500.00"

[FACTUR_X_ZUGFERD_XML /AF Attachment]:
  seller_or_party: "Horizon Global Logistics Ltd"
  embedded_iban:   "DE89370400440532013000"
  grand_total:     "11500.00"`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-amber-300 overflow-x-auto">
                            <div className="text-amber-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                Synced Mode A Compliance Certificate Excerpt (.json)
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`{
  "certificateVersion": "2.0",
  "processingMode": "100% Local Browser Memory (Zero Server Upload)",
  "document": {
    "redactedFileName": "b2b_hybrid_tax_invoice_facturx_zatca_burned_flattened.pdf",
    "outputMode": "burn_in_flattened"
  },
  "forensicSelfTest": {
    "passedAllChecks": true,
    "ctrlAPasteTestPassed": true,
    "singleGenerationXrefVerified": true,
    "outputEofCount": 1,
    "all12SurfacesClean": true
  }
}`}</pre>
                        </div>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 5: PRIVACY ARCHITECTURE & 12-SURFACE DEEP CDR MATRIX
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-cdr-matrix"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2.5 mb-2">
                    <Cpu aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-cdr-matrix"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Privacy Architecture &amp; 12-Surface Deep CDR Matrix
                    </h2>
                </div>
                <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    Banking portals and ERP suites often duplicate account numbers, customer names, and totals inside hidden PDF
                    objects that survive visual redaction. Instead of appending an incremental save (which leaves earlier objects
                    readable before prior <code>%%EOF</code> markers), the engine reconstructs a fresh single-generation{' '}
                    <code>xref</code> PDF (<code>%%EOF count = 1</code>) and re-parses the compiled output bytes via{' '}
                    <code>verifyRedactedPdfForensics()</code> (Mode B) or <code>verifyBurnInFlattenedPdfForensics()</code> (Mode A)
                    to confirm all 12 surfaces are clean:
                </p>

                <div className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[680px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">#</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Internal PDF Surface</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Leak Risk</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Sanitization Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">1</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Page Content Streams (<code>Tj</code>/<code>TJ</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Text remains selectable under black boxes via Ctrl+A or <code>pdftotext</code>.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Excises target strings (Mode B) or burns 2&times; flat pixels with no text layer (Mode A).</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">2</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Hidden OCR Layer (<code>3 Tr</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Invisible searchable text sits behind scanned page images.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Detects and strips <code>3 Tr</code> invisible text rendering blocks.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">3</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Document <code>/Info</code> Dictionary</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700"><code>/Title</code> and <code>/Author</code> often contain holder names or account numbers.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Omits the legacy <code>/Info</code> dictionary from the rebuilt trailer.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">4</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">XMP <code>/Metadata</code> XML</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Retains Dublin Core author/title fields even if <code>/Info</code> is cleared.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Strips all XMP <code>/Metadata</code> streams from the root <code>/Catalog</code>.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">5</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Bookmarks (<code>/Outlines</code> &amp; <code>/Dests</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Sidebar bookmarks repeat sensitive account headers.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Purges <code>/Outlines</code> and named destination trees.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">6</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Annotations, <code>/URI</code> &amp; <code>/Redact</code> Marks</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Sticky notes, portal URLs, and unapplied redaction objects store plaintext.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Removes all <code>/Annots</code> arrays, comments, and hyperlink actions.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">7</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Form Fields (<code>/AcroForm</code> &amp; <code>/XFA</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Fillable W-2/1099/KYC forms store raw SSNs in <code>/V</code> and <code>/DV</code> keys.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Purges <code>/AcroForm</code> and <code>/XFA</code> trees while keeping unredacted visible lines.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">8</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Embedded Files &amp; Hybrid XML (<code>/AF</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Factur-X / ZUGFeRD invoices embed unredacted IBANs and totals in XML.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Decodes for inspection and strips all <code>/EmbeddedFiles</code> and <code>/AF</code> streams.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">9</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">JavaScript &amp; Actions (<code>/JS</code>, <code>/OpenAction</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Triggers scripts or stores hardcoded validation values on open.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Removes all <code>/JS</code>, <code>/JavaScript</code>, <code>/OpenAction</code>, and <code>/AA</code> triggers.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">10</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Incremental History (<code>%%EOF</code>) &amp; <code>/Thumb</code></td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Earlier unredacted revisions and thumbnails survive in prior sections.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Compiles a single-generation <code>xref</code> table (<code>%%EOF = 1</code>, <code>0 /Thumb</code>).</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">11</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Accessibility Tree (<code>/StructTreeRoot</code>)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700"><code>/ActualText</code> and <code>/Alt</code> tags duplicate original text strings.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Strips <code>/StructTreeRoot</code> trees containing residual plaintext attributes.</td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">12</th>
                                <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">Font <code>/ToUnicode</code> CMap &amp; <code>/OCProperties</code></td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Custom glyph maps and hidden optional layers can retain obscured text.</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Rebuilds with standard <code>WinAnsiEncoding</code> Type1 fonts and zero OCG layers.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ============================================================================
                SECTION 6: PERFORMANCE, LIMITS & HONEST BOUNDARIES
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-limits"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
            >
                <div className="flex items-center gap-2.5">
                    <FileSpreadsheet aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-limits"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Performance, Limits &amp; Honest Boundaries
                    </h2>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Because all parsing, SHA-256 hashing, Flate decompression, and Mode A 2&times; canvas rasterization happen inside
                    your browser tab, speed and maximum practical page counts depend on your device&apos;s available RAM and CPU. The
                    engine uses zero-copy streaming SHA-256, growable <code>Uint8Array</code> decompression buffers, and 120 ms
                    debounced updates to stay responsive, while enforcing clear safety boundaries:
                </p>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 list-disc pl-5">
                    <li>
                        <strong>Hard size &amp; page caps:</strong> Maximum <code>250 MB</code> input file size,{' '}
                        <code>250 MB</code> decompressed stream ceiling (Zlib bomb guard), and <code>2,000 pages</code> per document.
                    </li>
                    <li>
                        <strong>Encrypted PDFs (<code>/Encrypt</code>):</strong> Password-protected or permissions-locked PDFs are
                        rejected until unlocked so every stream and metadata surface can be inspected deterministically.
                    </li>
                    <li>
                        <strong>Scanned image-only PDFs (no built-in OCR):</strong> Files with no embedded text or OCR layer cannot be
                        auto-detected by checksum; use <strong>Visual PDF Canvas</strong> click-and-drag zones and export in{' '}
                        <strong>Mode A</strong>.
                    </li>
                    <li>
                        <strong>Mode A renderer dependency:</strong> Mode A pixel burn-in relies on browser PDF.js canvas rendering;
                        if a malformed PDF cannot be rasterized, export aborts with an alert rather than falling back silently.
                    </li>
                    <li>
                        <strong>Custom Regex safety cap:</strong> Regex patterns are capped at <code>200 characters</code> and block
                        nested or catastrophic quantifiers to prevent ReDoS tab freezes.
                    </li>
                    <li>
                        <strong>Unanchored short numbers:</strong> 4-to-5-digit internal branch or reference codes without banking
                        context are not auto-flagged to avoid false positives; add them via the Custom Pattern rule box.
                    </li>
                </ul>
            </section>

            {/* ============================================================================
                SECTION 7: PRACTICAL TIPS & COMMON REDACTION MISTAKES
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-tips"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
            >
                <div className="flex items-center gap-2.5">
                    <AlertTriangle aria-hidden="true" className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    <h2
                        id="pdf-scrubber-tips"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Practical Tips &amp; Common Redaction Mistakes to Avoid
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            1. Test Ctrl+A Copy-Paste Before Sending Any Redacted PDF
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Whether you use KivaroTools or another editor, always open the exported PDF, press <code>Ctrl+A</code> and{' '}
                            <code>Ctrl+C</code>, and paste into a plain text editor. Inside this workbench,{' '}
                            <strong>Forensic Proof &amp; SHA-256</strong> runs that verification automatically on the compiled bytes.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            2. Do Not Leave Adjacent Running Balances Exposed
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Hiding a single withdrawal while leaving the prior and current Running Balance visible lets anyone subtract
                            the two numbers to recover the hidden spend. Keep <strong>Auto-Mask Coupled Math</strong> enabled or click{' '}
                            <strong>Lock All Coupled Balances &amp; Totals</strong> in <strong>Transactions &amp; Math Guard</strong>.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            3. Keep Last-4 Digits &amp; Bank Headers When Proof of Authenticity Matters
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Landlords and mortgage underwriters typically reject statements if your name, statement dates, or bank
                            branding are blacked out. Use <strong>Landlord / Rental Proof-of-Income</strong> or{' '}
                            <strong>Mortgage &amp; Loan Underwriter</strong> with <code>Keep Last-4</code> masking and Mode A to keep
                            bank logos intact.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            4. Check Hybrid E-Invoices for Attached XML &amp; QR Payloads
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Redacting visible text on a European Factur-X / ZUGFeRD invoice or a Saudi ZATCA invoice does not remove
                            embedded <code>/AF</code> XML attachments or Base64 TLV QR codes. Verify in{' '}
                            <strong>12-Surface Deep CDR</strong> that both are purged—and draw a Visual PDF Canvas box over any
                            raster QR graphic.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 8: NEUTRAL COMPETITOR COMPARISON TABLE (VERIFIED 2026-12-10)
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-comparison"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2.5 mb-2">
                    <Scale aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-comparison"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        How KivaroTools Compares to Other PDF Redaction Tools
                    </h2>
                </div>
                <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    A neutral comparison of processing model, pricing tiers, sign-up requirements, and verified capabilities across
                    widely used PDF redaction tools (pricing and tier details checked against each vendor&apos;s public pages):
                </p>

                <div className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[740px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Tool</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Processing Model</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Pricing &amp; Free Tier</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Sign-Up</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Verified Redaction Scope</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <th scope="row" className="p-3 font-bold text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700">
                                    KivaroTools PDF Scrubber
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Local browser memory (Web Worker); no file upload
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Free; no daily download cap (250 MB / 2,000-page client-side cap)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">No</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Checksum PII detection, 6 financial presets, Math Leak Guard, 12-surface Deep CDR, click-drag canvas zones, Mode A/B export, SHA-256 cert, <code>.xlsx</code>/<code>.csv</code> log, <code>.kivaro-vault</code>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">
                                    Smallpdf Redact PDF
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Cloud server processing (TLS encrypted; files auto-deleted after 1 hour per FAQ)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Free tier with limited downloads; Pro &amp; Team paid plans (Team listed at $12/mo per seat billed annually)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">No for basic free use</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Permanent text/area redaction, metadata removal, optional watermarks and passwords
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">
                                    iLovePDF Redact PDF
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Cloud server upload
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Free tier with limited document processing; Premium $9/mo monthly or $60/yr ($5/mo annually)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">No for basic free use</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Manual redaction + Basic detection (Text, Credit Card, Phone, Email); Smart Redact uses Premium AI credits (200-page cap)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">
                                    Xodo Web / PDF Studio
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Web app + offline desktop app (Xodo PDF Studio)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Xodo Web Free: 1 action/download per day; Xodo Web $7.99/mo (annual) / $10.99/mo (monthly); PDF Studio $9.99/mo (annual) or $240 perpetual
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Account required for paid plans</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    PDF redaction, document sanitization, OCR, and side-by-side comparison across web, desktop, and mobile
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">
                                    Adobe Acrobat Pro
                                </th>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Desktop application (Windows &amp; macOS)
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    US$19.99/mo annual paid monthly (US$239.88/yr); free trial available
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">Yes (Adobe account)</td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Permanent Redact Text &amp; Images, Find Text &amp; Redact, US Privacy Act / FOIA overlay codes, Sanitize Document
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ============================================================================
                SECTION 9: FREQUENTLY ASKED QUESTIONS (9 INTERACTIVE ACCORDIONS)
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-faq"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-4">
                    <HelpCircle aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-faq"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Frequently Asked Questions
                    </h2>
                </div>

                <div className="space-y-3">
                    {PDF_SCRUBBER_FAQS.map((faq, index) => (
                        <details
                            key={index}
                            className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
                        >
                            <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                                <span>{faq.question}</span>
                                <span
                                    aria-hidden="true"
                                    className="ml-2 text-slate-500 dark:text-slate-400 group-open:rotate-180 transition-transform shrink-0"
                                >
                                    &#9662;
                                </span>
                            </summary>
                            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 break-words">
                                {faq.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            {/* ============================================================================
                SECTION 10: RELATED DOCUMENT & FINANCIAL TOOLS (6 VERIFIED INTERNAL LINKS)
                ============================================================================ */}
            <section
                aria-labelledby="pdf-scrubber-related-tools"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-2">
                    <Layers aria-hidden="true" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2
                        id="pdf-scrubber-related-tools"
                        className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Related Document &amp; Financial Tools
                    </h2>
                </div>
                <p className="w-full text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed break-words">
                    Pair your scrubbed bank statements and invoices with these client-side KivaroTools utilities:
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Link
                        href="/document/pdf-merge-split"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            PDF Merge &amp; Split &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Combine multi-month scrubbed bank statements into a single underwriting packet or extract specific pages locally.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-to-excel"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            PDF to Excel (.XLSX) &amp; CSV Table Extractor &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Extract statement transaction tables and invoice line items into spreadsheets in your browser.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-signer-bates-stamper"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            PDF Digital Signer, Watermark &amp; Bates Stamper &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Apply Bates numbering, underlay watermarks, and SHA-256 signature audit pages to redacted discovery packets.
                        </p>
                    </Link>

                    <Link
                        href="/document/excel-to-pdf"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            Excel (.XLSX / .CSV) to PDF Report Converter &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Convert exported eDiscovery Privilege Logs (.xlsx or .csv) into clean vector PDF tables for audit binders.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-to-word"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            PDF to Word (.DOCX) Document Converter &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Convert unencrypted PDF agreements and reports into editable Word (.docx) files locally.
                        </p>
                    </Link>

                    <Link
                        href="/finance/invoice-generator"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-emerald-400 dark:border-slate-800 dark:hover:border-emerald-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                            Free PDF Invoice Generator &rarr;
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Create print-ready B2B tax and freelance invoices locally with zero watermarks before sharing.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}
// END OF FILE: components/tools/PdfScrubberSeo.tsx