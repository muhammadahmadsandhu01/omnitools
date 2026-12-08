import React from 'react';
import Link from 'next/link';

export const GLOBAL_PAYMENT_VALIDATOR_FAQS = [
    {
        question: 'Which countries and banking standards are supported by this validator?',
        answer:
            'KivaroTools validates all 89 official ISO 13616 IBAN countries (with SEPA membership detection and National BBAN checksums for FR, IT, ES, NL, BE, PT, and NO), ISO 9362 SWIFT/BIC codes across 240+ ISO countries, 36+ Global VAT/GST/Tax IDs (all EU-27, UK GB, India GSTIN, Australia ABN, US EIN, UAE/Saudi TRN, Switzerland CHE-UID, Canada BN/GST, South Africa VAT, and Singapore GST/UEN), and 6 domestic bank routing rails (US ABA RTN, UK Sort Code, Australia BSB, India IFSC, Canada EFT Transit, and New Zealand Bank Account).',
    },
    {
        question: 'Does this tool check real mathematical checksums or only basic length?',
        answer:
            'It runs real mathematical checksum algorithms locally in your browser: ISO 7064 Mod-97-10 plus National BBAN checksums (France RIB Mod-97, Italy CIN Mod-26, Spain DC Mod-11, Netherlands 11-proef, Belgium Mod-97, Portugal NIB Mod-97, Norway Mod-11) for IBANs, Federal Reserve weighted Mod-10 for US ABA routing numbers, Luhn Mod-36 for India GSTIN, Weighted Mod-89 for Australia ABN, Mod-10 for Austria UID, NIF/NIE/CIF for Spain VAT, Mod-11 for Switzerland UID and Poland/Portugal/Greece/Denmark/Finland VAT, Mod-97 for UK/Belgium/France/Netherlands VAT, ISO 7064 Mod 11,10 for Germany VAT, and Luhn for Italy/Sweden VAT and Canada BN.',
    },
    {
        question: 'Can I audit ISO 20022 SEPA pain.001 XML payment files locally?',
        answer:
            'Yes. Drop or paste any ISO 20022 SEPA Credit Transfer XML file (pain.001.001.03 through pain.001.001.09) in Batch mode. KivaroTools extracts every creditor name, IBAN, BIC, and instructed amount locally in your browser, validates IBAN Mod-97 + National BBAN checksums, flags duplicates, and catches BEC IBAN-vs-BIC country mismatches before you upload the XML to your bank.',
    },
    {
        question: 'What is a SWIFT/BIC "Test Code" fraud alert?',
        answer:
            'Under ISO 9362, if the 8th character of a SWIFT/BIC code is "0" (zero), it designates a non-live Test & Training BIC that cannot receive real wire transfers. Seeing a Test BIC on a vendor invoice or payment instruction is a serious typo or wire-fraud red flag, which KivaroTools flags automatically in both single and batch modes.',
    },
    {
        question: 'How does the IBAN vs. SWIFT/BIC country mismatch check protect against wire fraud?',
        answer:
            'In Batch Cleaner mode (CSV, Excel, or SEPA pain.001 XML), when a row contains both an IBAN and a SWIFT/BIC, KivaroTools validates both codes and cross-checks their 2-letter ISO country codes. Any invalid secondary BIC, Test BIC, or country mismatch (such as a German DE IBAN paired with a US SWIFT code) is flagged immediately before you release payroll or AP wires.',
    },
    {
        question: 'Can this tool confirm whether a bank account or VAT number is actively registered?',
        answer:
            'No. Offline mathematical validation proves that an IBAN, VAT ID, SWIFT/BIC, or routing number has the exact official structure, country code, and check digits—catching 99%+ of typos, truncations, and malformed entries instantly. Confirming live account ownership or active tax registration requires a bank Verification of Payee (VoP), licensed SWIFT directory, or official tax registry (EU VIES, UK HMRC, India GSTN, IRAS, or ATO ABR).',
    },
    {
        question: 'How does the IBAN Check-Digit Repair Suggestion work?',
        answer:
            'When an IBAN has the correct country length and BBAN structure but fails ISO 7064 Mod-97-10, KivaroTools calculates the mathematically expected 2-digit check code for that BBAN and displays a repair hint—while keeping the original input marked INVALID so you can verify the typo with your vendor.',
    },
    {
        question: 'How many rows can I validate and clean in Batch CSV / Excel mode?',
        answer:
            'The non-blocking chunked browser engine validates, deduplicates, and cleans 25,000+ rows in under half a second with a live progress bar—including automatic detection of headerless CSV and Excel sheets so Row 1 is never dropped.',
    },
    {
        question: 'Why does Greece use "EL" instead of "GR" for EU VAT numbers?',
        answer:
            'While Greece uses ISO country code "GR" for IBANs and SWIFT/BIC codes, European Commission VIES rules use the prefix "EL" (from Ellada) for Greek VAT IDs. Our validator recognizes both and warns you automatically if "GR" was used on an EU VAT invoice.',
    },
    {
        question: 'What is included in the 3-Sheet Enterprise Excel (.xlsx) export?',
        answer:
            'Sheet 1 (Validated_Cleaned_Rows) contains unique, valid, electronic-formatted rows ready for ERP/bank upload; Sheet 2 (Errors_And_Duplicates) isolates failed rows, duplicates, fraud alerts, and repair suggestions for AP review; and Sheet 3 (Batch_Audit_Summary) provides executive totals—all protected with CWE-1236 CSV/Excel formula-injection sanitization.',
    },
    {
        question: 'Are my vendor IBANs, SEPA XML files, payroll routing numbers, or spreadsheets uploaded to a server?',
        answer:
            'Never. Every validation, CSV/Excel/XML parse, deduplication pass, and file export executes 100% locally inside your browser memory with zero network uploads, zero logging, and zero account required.',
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Validate &amp; Batch-Clean Global IBANs, SWIFT/BICs, VAT IDs, Routing Numbers &amp; SEPA XML in One Browser-Local Workbench
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Failed international wires, rejected SEPA batches, and invalid vendor VAT numbers cost finance teams
                    hundreds of dollars in bank return fees and delayed payroll runs. Most online checkers force you to jump
                    between separate websites for IBANs, SWIFT codes, EU VAT IDs, India GSTINs, Singapore GST, Australia ABNs,
                    and domestic routing numbers—or upload sensitive supplier spreadsheets and SEPA XML files to third-party servers.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools unifies every major international payment and tax identifier into a single zero-upload browser
                    workbench. Paste any single code for an instant visual anatomy breakdown with National BBAN checksum
                    verification, or drop a 25,000-row CSV/Excel sheet or ISO 20022 SEPA pain.001 XML file to strip hidden
                    whitespace, flag duplicates and IBAN-vs-SWIFT country mismatches, and export ERP-ready clean spreadsheets in one click.
                </p>
            </div>

            {/* Supported Standards Matrix */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Supported Global Payment &amp; Tax Validation Standards
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Identifier Rail</th>
                                <th className="py-3 px-4 font-semibold">Coverage</th>
                                <th className="py-3 px-4 font-semibold">Algorithm / Check</th>
                                <th className="py-3 pl-4 font-semibold">Special Fraud &amp; Hygiene Checks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">IBAN (ISO 13616)</td>
                                <td className="py-3 px-4">89 Official Countries</td>
                                <td className="py-3 px-4">ISO 7064 Mod-97-10 + National BBAN (FR, IT, ES, NL, BE, PT, NO)</td>
                                <td className="py-3 pl-4">SEPA badge, check-digit repair hint, electronic/print/XML copy</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">SWIFT / BIC (ISO 9362)</td>
                                <td className="py-3 px-4">240+ ISO Countries</td>
                                <td className="py-3 px-4">8/11-char + ISO 3166-1</td>
                                <td className="py-3 pl-4">Test BIC (&quot;0&quot;) fraud alert, Passive BIC (&quot;1&quot;), IBAN country cross-check</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">EU-27 + UK VAT</td>
                                <td className="py-3 px-4">28 European Jurisdictions</td>
                                <td className="py-3 px-4">Mod-97, Mod-11, Mod-10 (AT), NIF/CIF (ES), Luhn &amp; Regex</td>
                                <td className="py-3 pl-4">Greece EL-vs-GR handling, Post-Brexit UK HMRC note</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Global Non-EU Tax IDs</td>
                                <td className="py-3 px-4">IN, AU, US, SG, AE, SA, CH, CA, ZA</td>
                                <td className="py-3 px-4">Luhn Mod-36 (GSTIN), Mod-89 (ABN), Mod-11 (UID), IRAS/UEN (SG)</td>
                                <td className="py-3 pl-4">India 38-state + PAN entity anatomy, IRS EIN campus prefix check</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">6 Domestic Bank Routing Rails</td>
                                <td className="py-3 px-4">US, UK, AU, IN, CA, NZ</td>
                                <td className="py-3 px-4">Fed Mod-10 (US ABA) &amp; National Clearing Rules</td>
                                <td className="py-3 pl-4">Fed district type, AU BSB / IN IFSC / CA / NZ bank directory lookup</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">SEPA pain.001 XML</td>
                                <td className="py-3 px-4">ISO 20022 (v03 – v09)</td>
                                <td className="py-3 px-4">Local XML Extraction + Full Batch Audit</td>
                                <td className="py-3 pl-4">Extracts MsgId, Debtor, CtrlSum, Creditor IBAN/BIC/Amount &amp; BEC check</td>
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
                    {GLOBAL_PAYMENT_VALIDATOR_FAQS.map((faq, idx) => (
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

            {/* Related Finance Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Global Finance &amp; Accounting Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 PDF Invoice Generator →
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Contractor vs. Full-Time Employee Cost Comparator →
                    </Link>
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        SaaS Burn Rate &amp; Runway Simulator →
                    </Link>
                </div>
            </div>
        </section>
    );
}