import React from 'react';
import Link from 'next/link';

export const GLOBAL_PAYMENT_VALIDATOR_FAQS = [
    {
        question: 'How do I validate an IBAN offline, and what does the ISO 7064 Mod-97-10 check prove?',
        answer:
            'Paste or type any IBAN into the Instant Validator & Anatomy tab. The engine strips spaces and invisible formatting characters, checks the country length against all 89 official ISO 13616 registries, moves the first four characters to the end, converts letters A–Z to 10–35, and divides the resulting integer by 97. A remainder of 1 proves the IBAN satisfies the ISO 7064 Mod-97-10 check-digit standard, and you can expand the step-by-step Mod-97 math proof directly in the result card.',
    },
    {
        question: 'Which countries get an extra national BBAN checksum check beyond standard Mod-97?',
        answer:
            'In addition to ISO 7064 Mod-97-10, KivaroTools runs dedicated National BBAN checksums for seven European banking systems: France (RIB Mod-97), Italy (CIN Mod-26), Spain (DC Mod-11), Netherlands (11-proef), Belgium (Mod-97), Portugal (NIB Mod-97), and Norway (Mod-11). An IBAN can occasionally pass Mod-97 while still failing its domestic BBAN rule, so checking both catches formatting errors before a wire or SEPA transfer is rejected.',
    },
    {
        question: 'Can this tool validate ISO 20022 SEPA pain.001 XML files, CtrlSum, and NbOfTxs?',
        answer:
            'Yes. Upload or paste an ISO 20022 SEPA Credit Transfer XML file (pain.001.001.03 through pain.001.001.09) in the Batch CSV / Excel / SEPA XML tab. The parser strips XML comments, decodes XML entities safely, extracts every creditor name, IBAN, BIC, and instructed amount, and reconciles header CtrlSum and NbOfTxs against the summed integer-cent <InstdAmt> values—displaying CtrlSum Verified, CtrlSum Mismatch, or NbOfTxs Mismatch badges alongside row-level IBAN, BIC, duplicate, and country-mismatch checks.',
    },
    {
        question: 'Does a valid IBAN, SWIFT/BIC, or VAT number confirm that the bank account or company is active?',
        answer:
            'No. Offline mathematical validation proves that an identifier follows the official country length, character structure, and check-digit rules, which catches typos, truncated digits, and malformed strings before submission. Confirming that a bank account is currently open, verifying payee name ownership, or confirming active tax registration requires a bank Verification of Payee (VoP) check, a licensed S.W.I.F.T. directory, or an official tax registry such as EU VIES, UK HMRC, India GSTN, Australia ATO ABR, or Singapore IRAS.',
    },
    {
        question: 'What happens when a SWIFT/BIC code has 0 or 1 in the 8th position (Test vs. Passive BIC)?',
        answer:
            'Under ISO 9362, a 0 in the 8th character of an 8- or 11-character SWIFT/BIC marks a non-live Test and Training BIC that cannot receive live international wire transfers, while a 1 marks a Passive SWIFT participant not directly connected to the live FIN network. KivaroTools automatically flags both codes in single and batch validation so AP teams can verify beneficiary instructions before releasing funds.',
    },
    {
        question: 'Which VAT, GST, and tax ID formats are supported across EU and non-EU jurisdictions?',
        answer:
            'The validator covers 37 jurisdictions: all 27 EU member states, UK VAT (GB), and 9 major non-EU tax identifiers—India GSTIN (Luhn Mod-36), Australia ABN (ATO Weighted Mod-89), Switzerland UID (Mod-11), Canada BN/GST (Luhn Mod-10), US EIN (IRS campus prefix), Singapore GST/UEN, UAE VAT TRN, Saudi ZATCA TRN, and South Africa VAT. Sixteen EU and UK formats run full mathematical checksums (AT, BE, DE, DK, EL, ES, FI, FR, GB, IT, LU, NL, PL, PT, SE, SK), while the remaining twelve EU formats (BG, CY, CZ, EE, HR, HU, IE, LT, LV, MT, RO, SI) run official structural regex validation.',
    },
    {
        question: 'Which domestic bank routing rails work alongside IBAN and SWIFT/BIC?',
        answer:
            'KivaroTools validates six non-IBAN domestic clearing rails: US ABA Routing Transit Numbers (Federal Reserve weighted Mod-10 and district check), UK 6-digit Sort Codes, Australia 6-digit BSB numbers, India 11-character IFSC codes (fixed fifth-character zero and bank code), Canada 8-to-9-digit EFT institution and transit numbers, and New Zealand 15-to-16-digit bank account numbers.',
    },
    {
        question: 'What are the file size, paste size, and row limits for bulk CSV, Excel, and XML validation?',
        answer:
            'To keep browser memory stable, batch uploads enforce a 25 MB pre-read file cap, pasted batch text enforces a 10-million-character pre-parse cap, and parsed tables enforce a 50,000-row cap. Workbooks and CSV/TSV files are processed in non-blocking chunks with a live progress bar, RFC-4180 multiline-safe CSV parsing, automatic headerless-file detection so Row 1 is never dropped, and on-demand Excel library loading.',
    },
    {
        question: 'How does Auto-Repair Check Digits work, and when should I avoid using it?',
        answer:
            'When an IBAN has a valid country code and exact length but fails ISO 7064 Mod-97-10, Auto-Repair Check Digits recalculates the two check digits (positions 3–4) using 98 minus (rearranged BBAN + country + 00 mod 97). Only use repaired check digits when you have already verified that the underlying BBAN account digits are accurate—never apply blind check-digit repair to an unverified vendor invoice, because recalculating check digits on a mistyped account number will produce a mathematically valid IBAN pointing to the wrong account.',
    },
    {
        question: 'Is my vendor payment data uploaded to a server, and how are Excel exports protected from formula injection?',
        answer:
            'No data is ever uploaded. Every single-code check, CSV/Excel/XML parse, deduplication pass, and file export executes locally in your browser with no account or server logging. Exported CSV files and 3-sheet Excel workbooks (Validated_Cleaned_Rows, Errors_And_Duplicates, and Batch_Audit_Summary) sanitize cells starting with =, +, -, @, tab, or carriage-return characters to mitigate CWE-1236 spreadsheet formula injection.',
    },
];

export default function GlobalPaymentValidatorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: GLOBAL_PAYMENT_VALIDATOR_FAQS.map((item) => ({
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

            {/* 1. Overview */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    What the Global Payment Validator Checks (and Why It Matters)
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Rejected international wires, failed SEPA XML uploads, and malformed supplier tax IDs stall accounts
                    payable runs and trigger avoidable bank repair fees. Finance teams and ERP developers typically have to
                    stitch together separate single-purpose sites for IBANs, SWIFT/BIC codes, VAT/GST numbers, and domestic
                    routing rails—or upload sensitive vendor spreadsheets to remote servers.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools brings all five payment and tax identifier families into one browser-local workbench organized
                    into three tabs: <strong>Instant Validator &amp; Anatomy</strong> for single-code inspection and
                    step-by-step Mod-97 math proofs, <strong>Batch CSV / Excel / SEPA XML (25k+ Rows)</strong> for cleaning
                    and auditing up to 50,000 rows or ISO 20022 <code>pain.001</code> XML files, and{' '}
                    <strong>89-Country IBAN, Tax &amp; Routing Reference</strong> for quick format lookups.
                </p>
            </div>

            {/* 2. How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Validate Single Identifiers or Bulk Payment Files
                </h2>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Single Identifier Anatomy &amp; Step-by-Step Mod-97 Proof
                    </h3>
                    <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed">
                        <li>
                            Open <strong>Instant Validator &amp; Anatomy</strong> and leave the mode on{' '}
                            <strong>Auto-Detect (All Rails)</strong>—or lock a specific rail (IBAN, SWIFT/BIC, Global VAT/GST,
                            US ABA, UK Sort Code, Australia BSB, India IFSC, Canada EFT, or New Zealand Bank Account).
                        </li>
                        <li>
                            Paste an identifier (even with spaces, dashes, or hidden copy-paste characters) or click one of the
                            built-in sample presets.
                        </li>
                        <li>
                            Review the color-coded anatomy breakdown, electronic vs. print formatting, and check-digit status.
                            For any IBAN, expand the collapsible <strong>ISO 7064 Mod-97-10</strong> math proof drawer to
                            inspect the rearranged string, <code>A=10..Z=35</code> numeric expansion, and exact remainder.
                        </li>
                    </ol>
                </div>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Bulk CSV, Excel &amp; ISO 20022 SEPA pain.001 XML Audits
                    </h3>
                    <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed">
                        <li>
                            Switch to <strong>Batch CSV / Excel / SEPA XML (25k+ Rows)</strong> and upload a <code>.csv</code>,{' '}
                            <code>.tsv</code>, <code>.txt</code>, <code>.xlsx</code>, <code>.xls</code>, or SEPA{' '}
                            <code>.xml</code> file (up to 25 MB), or paste delimited rows / XML directly (up to 10M characters).
                        </li>
                        <li>
                            For tabular files, confirm the detected Primary Identifier column, optional Secondary SWIFT/BIC
                            column (used for IBAN-vs-BIC country cross-checks), and <strong>Optional Amount Column</strong>.
                            Headerless CSV and Excel sheets are detected automatically so Row 1 is preserved.
                        </li>
                        <li>
                            Inspect the summary badges—including <code>CtrlSum Verified</code>, <code>CtrlSum Mismatch</code>,
                            and <code>NbOfTxs Mismatch</code> for SEPA XML files, plus distinct <code>SEC INVALID</code> vs.{' '}
                            <code>MISMATCH</code> badges for paired IBAN + SWIFT rows.
                        </li>
                        <li>
                            Use <strong>Auto-Repair Check Digits</strong> (only after verifying the underlying BBAN),{' '}
                            <strong>Copy Clean List</strong> for valid normalized identifiers, <strong>Clear Batch</strong> to
                            reset state, or export a CWE-1236-sanitized CSV or 3-sheet Excel workbook (
                            <code>Validated_Cleaned_Rows</code>, <code>Errors_And_Duplicates</code>, and{' '}
                            <code>Batch_Audit_Summary</code>).
                        </li>
                    </ol>
                </div>
            </div>

            {/* 3. Supported Standards */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Supported Payment Rails, Checksums &amp; Tax ID Standards
                </h2>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        89-Country IBAN (ISO 13616) &amp; 7 National BBAN Checksums
                    </h3>
                    <p className="text-sm leading-relaxed">
                        Every IBAN is checked against all 89 official ISO 13616 country lengths, SEPA zone membership, and ISO
                        7064 Mod-97-10. Seven European countries receive a second domestic checksum layer on the BBAN segment:
                        France (RIB Mod-97), Italy (CIN Mod-26), Spain (DC Mod-11), Netherlands (11-proef), Belgium (Mod-97),
                        Portugal (NIB Mod-97), and Norway (Mod-11).
                    </p>
                </div>

                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        SWIFT/BIC (ISO 9362), 37 Global VAT/GST Formats &amp; 6 Domestic Routing Rails
                    </h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                    <th className="py-3 pr-4 font-semibold">Identifier Rail</th>
                                    <th className="py-3 px-4 font-semibold">Coverage</th>
                                    <th className="py-3 px-4 font-semibold">Algorithm / Check</th>
                                    <th className="py-3 pl-4 font-semibold">Fraud &amp; Reconciliation Checks</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">IBAN (ISO 13616)</td>
                                    <td className="py-3 px-4">89 official countries</td>
                                    <td className="py-3 px-4">ISO 7064 Mod-97-10 + 7 National BBAN checksums</td>
                                    <td className="py-3 pl-4">Step-by-step math proof, check-digit repair, SEPA tag</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">SWIFT / BIC (ISO 9362)</td>
                                    <td className="py-3 px-4">240+ ISO country codes</td>
                                    <td className="py-3 px-4">8/11-char bank + country + location + branch syntax</td>
                                    <td className="py-3 pl-4">Test (<code>0</code>) &amp; Passive (<code>1</code>) BIC alerts, IBAN country cross-check</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Global VAT / GST / Tax ID</td>
                                    <td className="py-3 px-4">37 jurisdictions (EU-27, UK + 9 non-EU)</td>
                                    <td className="py-3 px-4">Mathematical checksums (16 EU/UK + IN, AU, CH, CA) &amp; official formats</td>
                                    <td className="py-3 pl-4">State/campus prefix checks &amp; cross-border invoice hygiene</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">Domestic Routing Rails</td>
                                    <td className="py-3 px-4">US, UK, AU, IN, CA, NZ</td>
                                    <td className="py-3 px-4">US ABA Mod-10, UK Sort, AU BSB, IN IFSC, CA EFT, NZ Bank</td>
                                    <td className="py-3 pl-4">District/bank-code parsing &amp; whitespace/BOM stripping</td>
                                </tr>
                                <tr>
                                    <td className="py-3 pr-4 font-semibold">SEPA pain.001 XML</td>
                                    <td className="py-3 px-4">ISO 20022 v03 through v09</td>
                                    <td className="py-3 px-4">Creditor IBAN/BIC extraction, comment stripping, safe entity decode</td>
                                    <td className="py-3 pl-4">Integer-cent <code>CtrlSum</code> &amp; <code>NbOfTxs</code> reconciliation, BEC mismatch</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* 4. Worked Examples */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Examples (Fictional Payment Records)
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2.5 text-sm">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Example 1: IBAN Mod-97-10 Math Proof &amp; Check-Digit Repair
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Suppose a fictional German vendor entry arrives with an incorrect check digit:{' '}
                            <code>DE42 3704 0044 0532 0130 00</code>.
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
                            <li>
                                <strong>Rearrange</strong> first 4 characters to the end: <code>370400440532013000DE42</code>.
                            </li>
                            <li>
                                <strong>Expand letters</strong> (<code>D=13</code>, <code>E=14</code>):{' '}
                                <code>370400440532013000131442</code>.
                            </li>
                            <li>
                                <strong>Mod 97 result</strong>: remainder is <strong>51</strong> (invalid—ISO 7064 requires{' '}
                                <strong>1</strong>).
                            </li>
                            <li>
                                <strong>Check-digit repair</strong> (assuming the BBAN is confirmed accurate): replace check
                                digits with <code>00</code> → <code>370400440532013000131400 mod 97 = 9</code> →{' '}
                                <code>98 - 9 = 89</code> → valid IBAN <code>DE89 3704 0044 0532 0130 00</code> (mod 97 = 1).
                            </li>
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-2.5 text-sm">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Example 2: Catching a SEPA pain.001 XML CtrlSum Mismatch
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Suppose a fictional <code>pain.001.001.03</code> batch contains two{' '}
                            <code>&lt;CdtTrfTxInf&gt;</code> transfers: <strong>EUR 1,250.50</strong> and{' '}
                            <strong>EUR 849.75</strong>.
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
                            <li>
                                <strong>XML Header</strong> declares <code>&lt;NbOfTxs&gt;2&lt;/NbOfTxs&gt;</code> and{' '}
                                <code>&lt;CtrlSum&gt;2100.00&lt;/CtrlSum&gt;</code>.
                            </li>
                            <li>
                                <strong>Integer-cent sum</strong> of <code>&lt;InstdAmt&gt;</code>: <code>125050 + 84975</code>{' '}
                                = <strong>210,025 cents</strong> (<code>2100.25</code>).
                            </li>
                            <li>
                                <strong>Audit result</strong>: Transaction count matches (2 of 2), but the batch header displays{' '}
                                <code>CtrlSum Mismatch</code> (<code>2100.00</code> declared vs. <code>2100.25</code> summed),
                                flagging the EUR 0.25 rounding drift before bank SFTP rejection.
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* 5. Common Mistakes */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Common Payment Validation Mistakes That Cause Bank Rejections
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
                    <li>
                        <strong>Invisible copy-paste characters:</strong> Zero-width spaces, non-breaking spaces, and UTF-8
                        BOMs copied from PDFs or emails break ERP imports even when the visible IBAN looks correct.
                    </li>
                    <li>
                        <strong>Blindly repairing check digits on a mistyped BBAN:</strong> Recalculating IBAN check digits
                        only fixes a typo in positions 3–4. If a vendor transposed two digits in the account number, repairing
                        the check digits creates a mathematically valid IBAN for a different account.
                    </li>
                    <li>
                        <strong>Missing Test (<code>0</code>) or Passive (<code>1</code>) SWIFT/BIC flags:</strong> Sending a
                        live wire to an 8th-character <code>0</code> BIC results in an automatic rejection; a mismatch between
                        the IBAN country prefix and the BIC country code is also a common business email compromise (BEC)
                        signal.
                    </li>
                    <li>
                        <strong>Headerless CSV exports dropping Row 1:</strong> Many accounting tools export raw IBAN lists
                        without a header row; parsers that unconditionally treat Row 1 as a header silently omit the first
                        beneficiary.
                    </li>
                    <li>
                        <strong>Manual edits to SEPA XML without updating <code>CtrlSum</code> or <code>NbOfTxs</code>:</strong>{' '}
                        Removing a single cancelled transfer from a <code>pain.001</code> file without updating both header
                        controls causes the entire batch to be rejected at the bank gateway.
                    </li>
                </ul>
            </div>

            {/* 6. Neutral Comparison */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How It Compares to Other IBAN, VAT &amp; SEPA Validators
                </h2>
                <p className="text-sm leading-relaxed">
                    Different tools fit different stages of a payment workflow. Use KivaroTools when you need fast,
                    browser-local pre-validation across multiple rails and bulk files without uploading vendor records; use a
                    live bank directory or official tax registry when you need real-time account ownership (VoP) or active VAT
                    registration confirmation.
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Tool</th>
                                <th className="py-3 px-4 font-semibold">Rails Supported</th>
                                <th className="py-3 px-4 font-semibold">Bulk / SEPA XML</th>
                                <th className="py-3 px-4 font-semibold">Live Bank / Registry Check</th>
                                <th className="py-3 pl-4 font-semibold">Access Model</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">KivaroTools Global Payment Validator</td>
                                <td className="py-3 px-4">IBAN (89 + 7 BBAN), SWIFT/BIC, 37 VAT/GST, 6 domestic rails</td>
                                <td className="py-3 px-4">Up to 50,000 rows (CSV/XLSX/TXT) + SEPA pain.001 XML</td>
                                <td className="py-3 px-4">Offline math &amp; structure only</td>
                                <td className="py-3 pl-4">Free, browser-local, no signup</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">IBAN.com</td>
                                <td className="py-3 px-4">IBAN (89), SWIFT/BIC, Bank Suite (195 non-IBAN)</td>
                                <td className="py-3 px-4">Paid API / Suite tiers</td>
                                <td className="py-3 px-4">Licensed S.W.I.F.T. directory &amp; BAV/VoP</td>
                                <td className="py-3 pl-4">Limited demo; paid from €530/yr</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Wise IBAN Checker</td>
                                <td className="py-3 px-4">IBAN only</td>
                                <td className="py-3 px-4">Single IBAN only</td>
                                <td className="py-3 px-4">Format &amp; structure only</td>
                                <td className="py-3 pl-4">Free web tool</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">IBANChecker.cash</td>
                                <td className="py-3 px-4">IBAN (92), SWIFT directory, EPC QR</td>
                                <td className="py-3 px-4">Single + step-by-step MOD-97</td>
                                <td className="py-3 px-4">Built-in 3,028-institution directory</td>
                                <td className="py-3 pl-4">Free, browser-side</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">IBANCalculator.com</td>
                                <td className="py-3 px-4">IBAN, BIC (with <code>?</code> wildcard)</td>
                                <td className="py-3 px-4">CSV mass checks on Premium</td>
                                <td className="py-3 px-4">Format &amp; bank code calculation</td>
                                <td className="py-3 pl-4">Free single; paid Premium</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">e-invoice.be VIES</td>
                                <td className="py-3 px-4">EU-27 VAT numbers</td>
                                <td className="py-3 px-4">Single lookup</td>
                                <td className="py-3 px-4">Live official EU VIES API</td>
                                <td className="py-3 pl-4">Free web tool, no signup</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">SEPA Validator / Reject Lint</td>
                                <td className="py-3 px-4">SEPA pain.001 XML (IBAN, BIC, CtrlSum, NbOfTxs)</td>
                                <td className="py-3 px-4">XML file validation</td>
                                <td className="py-3 px-4">Offline rules only</td>
                                <td className="py-3 pl-4">Browser or IDE extension</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 7. Privacy & Honest Limitations */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Privacy, Browser Safety Limits &amp; Honest Limitations
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Zero-Upload Architecture &amp; Memory Guardrails
                        </h3>
                        <p className="text-xs leading-relaxed">
                            All parsing, Mod-97/BBAN math, XML reconciliation, and deduplication run locally in your browser
                            with zero server uploads. The Excel library loads on demand only when you import or export{' '}
                            <code>.xlsx</code>/<code>.xls</code> files. Hard caps (25 MB file upload, 10M-character paste, and
                            50,000 rows) prevent browser tab freezes, and all CSV/Excel exports neutralize leading{' '}
                            <code>= + - @</code> characters against CWE-1236 formula injection.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            What Offline Validation Cannot Verify
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Offline checksums cannot confirm whether an account is still open, whether the beneficiary name
                            matches the account holder (Verification of Payee / VoP), whether a SWIFT/BIC belongs to a specific
                            branch in the live S.W.I.F.T. directory, or whether a VAT/GST number is currently active in EU
                            VIES, UK HMRC, India GSTN, or ATO ABR. Treat this tool as a fast pre-flight hygiene and audit layer
                            before bank or ERP submission.
                        </p>
                    </div>
                </div>
            </div>

            {/* 8. FAQs (1:1 synced with FAQPage JSON-LD) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="space-y-4">
                    {GLOBAL_PAYMENT_VALIDATOR_FAQS.map((faq, idx) => (
                        <div
                            key={idx}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-900/50 space-y-1.5"
                        >
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white">{faq.question}</h3>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* 9. Related Internal Links */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Related Finance &amp; Document Tools
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">Free Invoice Generator</div>
                        <div className="text-xs text-slate-500 mt-1">
                            Create multi-currency PDF invoices with verified VAT, IBAN &amp; SWIFT details.
                        </div>
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">
                            Contractor vs. Employee Calculator
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                            Compare cross-border contractor payouts against full-time payroll costs.
                        </div>
                    </Link>
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">
                            SaaS Burn Rate &amp; Runway Calculator
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                            Model monthly vendor AP burn, treasury cash flow, and runway.
                        </div>
                    </Link>
                    <Link
                        href="/finance/crypto-converter"
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">Crypto &amp; Fiat Converter</div>
                        <div className="text-xs text-slate-500 mt-1">
                            Convert cross-border settlement amounts across major fiat and digital currencies.
                        </div>
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF to Excel Converter</div>
                        <div className="text-xs text-slate-500 mt-1">
                            Extract vendor payment tables from PDF statements into Excel before batch validation.
                        </div>
                    </Link>
                </div>
            </div>
        </section>
    );
}
// END OF FILE: components/seo/GlobalPaymentValidatorSeo.tsx