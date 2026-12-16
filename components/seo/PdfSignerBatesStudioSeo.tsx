import React from 'react';
import Link from 'next/link';
import {
    ShieldCheck,
    FileSignature,
    Droplets,
    Stamp,
    ListChecks,
    FileSpreadsheet,
    AlertTriangle,
    CheckCircle2,
    Lock,
    Scale,
} from 'lucide-react';

/**
- On-page content for /document/pdf-signer-bates-stamper
 *
- Every statement below was checked against pdfSignerBatesEngine.ts v5.5.0 and
- PdfSignerBatesStudio.tsx on LAST_REVIEWED. Do NOT add a claim that is not in the code.
 *
- Re-verified on December 16, 2026 against pdfSignerBatesEngine.ts / PdfSignerBatesStudio.tsx
- (rule count comes from PDF_LINT_RULE_COUNT = 15; keep this page in sync if it changes).
- Statements tied to behaviour that still needs a real-PDF test are marked "RECHECK".
 */
const LAST_REVIEWED = 'December 16, 2026';

export interface PdfSignerBatesFaqItem {
    question: string;
    answer: string;
}

export const PDF_SIGNER_BATES_FAQS: PdfSignerBatesFaqItem[] = [
    {
        question: 'Can I sign, watermark or Bates-stamp a PDF without uploading it?',
        answer:
            'Yes. Parsing, stamping, hashing and export all run in your browser tab, and there is no account. The tool does not send your PDF to a server. You can confirm it yourself: open your browser developer tools, go to the Network tab, run a job, and watch that your file is not part of any request. The page itself may still load ordinary site analytics or third-party resources.',
    },
    {
        question: 'Is this a certificate-based digital signature like Adobe Sign or DocuSign?',
        answer:
            'No. The tool places a visible signature on the page and appends a SHA-256 integrity seal. It is not issued by a certificate authority, so PDF readers will not show a verified signer in their signature panel. If a counterparty needs a PKCS#7, PAdES or qualified signature, sign with a service that issues one. The audit certificate page the tool can add says the same thing in its footer.',
    },
    {
        question: 'What does the integrity seal prove, and what does it not prove?',
        answer:
            'After stamping, the tool appends a signature-style record with the file’s byte ranges and a SHA-256 digest of those bytes. If the file is changed or extended afterwards, the Verify tab reports it as modified. By default the digest sits inside the same file and needs no secret, so anyone who can run a hash tool could rewrite both the content and the digest. If you enter an optional Seal Secret before exporting, the tool also appends an HMAC-SHA256 tag, and the Verify tab can only confirm that tag when you type the same secret. That makes quiet rewriting much harder, but it depends on how strong your secret is and on you keeping it private; the tool does not store it. Either way the seal is not proof of identity, and it cannot detect changes made before the seal was applied.',
    },
    {
        question: 'What is the optional Seal Secret?',
        answer:
            'It is a passphrase you choose in the signature panel. When it is filled in, the tool adds an HMAC-SHA256 tag next to the SHA-256 digest, and the Verify tab asks for the same passphrase to check it. Leave it blank for the standard seal. If you leave the field empty when verifying, only the SHA-256 digest is checked and the HMAC tag is not, and the result tells you so. The passphrase is never saved to your browser or written into the exported logs.',
    },
    {
        question: 'Is an electronic signature made with this tool legally binding?',
        answer:
            'That depends on the document type and the jurisdiction, and this tool is not legal advice. Many everyday agreements accept a visual electronic signature; some documents require a certificate-based signature, witnesses or a notary. What the tool gives you is a visible signature, a UTC timestamp, a file hash and an optional audit certificate page that you can keep alongside the file.',
    },
    {
        question: 'How does Bates numbering work across several PDFs?',
        answer:
            'You set a prefix, an optional suffix, a start number and the number of digits. The counter continues from one file to the next in the order the files are listed. Three 3-page files starting at 101 with six digits are numbered 000101 to 000109 (with your prefix in front). You can leave the first page of each file unnumbered, move the stamp between six positions, and choose a color and size.',
    },
    {
        question: 'Will the Bates number cover text near the edge of my page?',
        answer:
            'It can on a full page. The Shrink-to-Fit option scales each page’s content to 94% and centers it so the stamp sits in the clear band. The preflight check flags Bates stamping without that option as a critical item. Pages with unusual boxes or rotation are handled using the page’s visible orientation, and any page where the scale cannot be applied produces a warning instead of passing silently.',
    },
    {
        question: 'What are the macros I can use in watermark text?',
        answer:
            'Nine: {{PAGE}}, {{TOTAL_PAGES}}, {{BATES}}, {{DATE}}, {{TIME}}, {{FILE_NAME}}, {{SIGNER}}, {{RECIPIENT}} and {{SHA256_8}}. Each is replaced per page at export. A text such as CONFIDENTIAL {{RECIPIENT}} {{DATE}} gives each recipient a copy that can be traced back to them. Tracing relies on you keeping a record of who received which copy.',
    },
    {
        question: 'Can I use Arabic, Urdu, Cyrillic or Chinese text in a stamp?',
        answer:
            'Not as typed text. Stamps, watermarks and footers use PDF’s standard Latin fonts (Helvetica and Times Italic), which cover English and most Western European characters. If a field contains characters outside that set, export is stopped with a message naming the field instead of silently dropping letters. For a name in another script, draw it or upload a photo of the handwritten signature.',
    },
    {
        question: 'Which files and sizes are supported?',
        answer:
            'PDFs up to 50 MB each, with at most 500 pages across the whole batch. Password-protected PDFs are rejected: remove the password first. Scanned PDFs work as images, but there is no text recognition. Very large jobs depend on your device’s memory, so phones handle small batches best.',
    },
    {
        question: 'What do I get when I export?',
        answer:
            'A stamped PDF per file, or a ZIP for a batch. The ZIP contains the PDFs, a CSV manifest and a JSON audit record. If any file in a batch fails to stamp, the export is stopped and lists the failed files, so Bates numbers never skip silently. Separate buttons export an XLSX Bates log, a CSV, a Concordance-style .DAT metadata file and the JSON. Spreadsheet cells that start with formula characters are prefixed so they open as text (CWE-1236).',
    },
    {
        question: 'Is the .DAT file a full Relativity or Concordance image load file?',
        answer:
            'No. It is a delimited metadata file with one row per output file: begin and end Bates, page count, file names, original and stamped SHA-256 and the signing timestamp. It uses the standard þ quote and ASCII 20 separator. It does not contain page-level image paths or extracted text, so check your platform’s required fields before relying on it for an import.',
    },
    {
        question: 'What happens to form fields, document properties and existing signatures?',
        answer:
            'Two options are on by default and can be switched off: flatten form fields (turns fillable fields into fixed content) and scrub document info. The scrub clears Title, Author, Subject, Creator, Keywords and any custom document-information keys, removes the XMP metadata packet and /PieceInfo entries, and sets the creation and modification dates to a neutral value (1970-01-01). It does not remove embedded attachments, JavaScript, bookmarks or XFA data, so use a dedicated scrubber for sensitive files. Because the PDF is rewritten when it is stamped, any certificate-based signature already in the input is no longer valid in the output; the preflight check warns you when it finds one. Keep your original file.',
    },
    {
        question: 'What does the tool store on my device?',
        answer:
            'Your Simple or Pro mode choice and whether you dismissed the first-run hint. If you click Save profile, it also stores the typed signer name, role, email, initials, reason, location and Bates prefix. It never stores your PDFs, your drawn signature or the seal secret. Clear saved profile removes the profile.',
    },
];

function safeJsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}

const MACROS: { token: string; meaning: string }[] = [
    { token: '{{PAGE}}', meaning: 'Current page number in the file' },
    { token: '{{TOTAL_PAGES}}', meaning: 'Number of pages in the file' },
    { token: '{{BATES}}', meaning: 'Bates number assigned to that page' },
    { token: '{{DATE}}', meaning: 'Run date (UTC, YYYY-MM-DD)' },
    { token: '{{TIME}}', meaning: 'Run time (UTC)' },
    { token: '{{FILE_NAME}}', meaning: 'Name of the source file' },
    { token: '{{SIGNER}}', meaning: 'Signer full name you entered' },
    { token: '{{RECIPIENT}}', meaning: 'Recipient name you entered' },
    { token: '{{SHA256_8}}', meaning: 'First 8 characters of the original file’s SHA-256' },
];

const PREFLIGHT_GROUPS = [
    {
        title: 'Bates and exhibits',
        body: 'Bates stamping without the 94% safe margin (critical), too few digits for the batch, no confidentiality footer, and an empty exhibit sticker label.',
    },
    {
        title: 'Signature',
        body: 'No signer attestation details, unsigned intermediate pages when you chose all pages, form fields left unflattened, no audit certificate page, a check on bottom-right placement, and input files that already contain a signature (re-saving invalidates it).',
    },
    {
        title: 'Watermark',
        body: 'Opacity high enough to obscure text, poor contrast for a foreground mark, and a single mark that could be cropped off.',
    },
    {
        title: 'Metadata and parsing',
        body: 'Author or creator information left in document properties, and a notice when the fallback byte scanner had to be used instead of the full PDF parser.',
    },
];

const EXPORTS = [
    ['Stamped PDF', 'One file per input, named with a -signed-bates suffix.'],
    ['Batch ZIP', 'All stamped PDFs plus a CSV manifest and a JSON audit record.'],
    ['XLSX / CSV log', 'One row per page: file, page, Bates number, watermark text, signature status, margin status, plus per-file SHA-256 rows.'],
    ['Concordance-style .DAT', 'Metadata per output file with begin/end Bates, page count, file names, hashes and timestamp.'],
    ['JSON audit', 'Engine version, Bates range, compliance score, per-file hashes and byte ranges.'],
];

const COMPARISON_ROWS: [string, string, string, string][] = [
    [
        'Where the file is processed',
        'Uploaded to a server',
        'On your own computer',
        'In your browser tab. No upload and no account.',
    ],
    [
        'Certificate-based signing (PKCS#7 / PAdES)',
        'Usually offered, often on paid plans',
        'Offered by many paid suites',
        'Not offered. Visible signature plus SHA-256 integrity seal only.',
    ],
    [
        'Signing, watermarking and Bates in one pass',
        'Often separate tools or tasks',
        'Usually available, sometimes in separate dialogs',
        'One workspace, one export, with a preflight check before you download.',
    ],
    [
        'Batch Bates across files',
        'Varies, often with file or page caps',
        'Usually supported',
        'Continuous counter across files, up to 500 pages and 50 MB per file.',
    ],
    [
        'Production log',
        'Rarely included',
        'Varies',
        'XLSX, CSV, Concordance-style .DAT and JSON generated from the same numbers that were stamped.',
    ],
    [
        'Editing existing page text or OCR',
        'Often available',
        'Often available',
        'Not available. The tool adds marks on top of your pages.',
    ],
];

const MISTAKES = [
    {
        title: 'Treating the seal as a certificate',
        body: 'The seal shows whether bytes changed after export. It does not say who signed. Use a certificate authority’s service when identity matters.',
    },
    {
        title: 'Stamping without safe margins',
        body: 'On a full page the Bates number can sit on top of footnotes. Turn on the 94% option and check one page in the preview.',
    },
    {
        title: 'Too few Bates digits',
        body: 'Four digits run out at 9,999 pages. Pick a width that fits the whole production, including later batches.',
    },
    {
        title: 'Foreground watermarks that hide text',
        body: 'A dark or high-opacity mark on top of the page can make the page unreadable. Prefer behind-text placement, or lower the opacity.',
    },
    {
        title: 'Forgetting the original file',
        body: 'Flattening form fields and clearing properties cannot be undone in the export. Keep the untouched original.',
    },
    {
        title: 'Assuming the DAT file is an image load file',
        body: 'It is a metadata file. Confirm the field list your review platform expects before importing.',
    },
];

const LIMITS = [
    'PDF files up to 50 MB each and 500 pages in total per batch.',
    'Password-protected PDFs are rejected. Remove the password first.',
    'Stamp text is limited to the standard Latin font set. Other scripts are blocked before export; draw or upload a signature instead.',
    'No text recognition for scanned pages.',
    'The seal is not a certificate-based signature and does not prove identity.',
    'The tool does not edit existing page text.',
    'Performance and memory depend on your device and the size of the files.',
];

export default function PdfSignerBatesStudioSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: PDF_SIGNER_BATES_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
    };

    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to sign, watermark and Bates-number PDFs in your browser',
        description:
            'Load one or more PDFs, choose which stamps to apply, review the preflight warnings and export a stamped PDF or a batch ZIP with logs. Everything runs locally in your browser.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Add your PDFs or load a sample',
                text: 'Drop one or more PDF files into the page (up to 50 MB each and 500 pages in total), or pick one of the six built-in scenarios to see the tool with sample data.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Choose what to apply',
                text: 'Simple Mode opens with signing only. Switch to Pro / Legal Mode to add a watermark, Bates numbers, a page 1 exhibit sticker or an audit certificate page.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Review the preflight check and the preview',
                text: 'Read the warnings, apply any one-click fix you agree with (you can undo it), and check the preview of a page before exporting.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Export and verify',
                text: 'Download the stamped PDF or the batch ZIP, then export the XLSX, CSV, .DAT or JSON log if you need one. Drop a finished file into the Verify tab to check whether it changed after export.',
            },
        ],
    };

    const card =
        'rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900';
    const miniCard =
        'rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0';
    const h2 = 'text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white';
    const lead = 'mt-2 w-full text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed break-words';

    return (
        <article className="not-prose mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(howToSchema) }} />

            {/* SECTION 1: OVERVIEW + PRIVACY DISCLOSURE */}
            <section aria-labelledby="pdf-signer-overview" className={card}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <h2
                        id="pdf-signer-overview"
                        className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                    >
                        Sign, Watermark and Bates-Number PDFs in Your Browser, With No Upload
                    </h2>
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 shrink-0">
                        <Lock className="h-3.5 w-3.5" />
                        Local processing • SHA-256 seal
                    </span>
                </div>

                <p className={lead}>
                    This free <strong>PDF signer</strong>, <strong>watermark tool</strong> and{' '}
                    <strong>Bates number stamper</strong> puts a signature, a repeating or single watermark and
                    sequential Bates numbers on your PDFs, then lets you export the stamped files with a production log.
                    It is built for jobs people usually split across several apps: signing a contract, marking a draft
                    for one recipient, or numbering a stack of documents for a legal production.
                </p>

                <blockquote className="p-4 my-6 bg-indigo-50/80 border-l-4 border-indigo-600 rounded-r-xl dark:bg-slate-800/80 not-italic">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Privacy disclosure:</strong> your PDFs are read, stamped and hashed inside your browser
                        tab and are not sent to our servers. There is no account. The tool saves only your mode choice
                        and, if you click Save profile, the typed signer details and Bates prefix. The page itself may
                        still load ordinary site analytics or third-party resources.
                    </p>
                </blockquote>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className={miniCard}>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400">
                            <FileSignature className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">Signature and seal</h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Draw with a mouse or finger, use a typed executive style, a corporate round seal, or an
                            uploaded photo of a handwritten signature (its white background is removed). Place it on the
                            first, last, every or one specific page, at the automatic bottom-right spot or a custom
                            position, with optional initials on every page.
                        </p>
                    </div>
                    <div className={miniCard}>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                            <Droplets className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">Watermark with macros</h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            A tiled diagonal grid, a single centered mark, a top banner or a custom click/drag position,
                            placed behind your text or on top of it. Opacity runs from 5% to 95% and font size from 10 to
                            72 pt. Nine macros fill in page, Bates number, date and recipient on every page.
                        </p>
                    </div>
                    <div className={miniCard}>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                            <Stamp className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">Bates numbering</h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Prefix, suffix, start number and zero padding, six positions, five colors and a size from 7 to
                            16 pt. The counter continues across every file in the batch. Add a confidentiality footer, a
                            page 1 exhibit sticker, or leave the cover page unnumbered.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECTION 2: STEP BY STEP */}
            <section aria-labelledby="pdf-signer-steps" className={card}>
                <h2 id="pdf-signer-steps" className={h2}>
                    How to Sign, Watermark and Bates-Stamp a PDF in Four Steps
                </h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[
                        ['1. Add your PDFs', 'Drop one or more files, up to 50 MB each and 500 pages in total. Or start from one of six built-in scenarios that load sample data.'],
                        ['2. Choose what to apply', 'Simple Mode opens with signing only. Pro / Legal Mode adds the watermark, Bates, exhibit sticker, preflight and export panels. Nothing from Pro Mode is applied unless you turn it on.'],
                        ['3. Check, then fix', 'Read the preflight warnings, accept the one-click fixes you agree with, and undo any you do not. Look at a page in the preview before you export.'],
                        ['4. Export and verify', 'Download the PDF or batch ZIP, plus the XLSX, CSV, .DAT or JSON log if you need one. Drop a finished file into the Verify tab to see whether it changed after export.'],
                    ].map(([title, body]) => (
                        <div key={title} className={miniCard}>
                            <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{title}</h3>
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{body}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Two options are on by default and worth knowing before you export: form fields are flattened into
                    fixed content, and the document’s Title, Author, Subject, Creator and Keywords are cleared. Both can
                    be switched off.
                </p>
            </section>

            {/* SECTION 3: SEAL DEEP DIVE */}
            <section aria-labelledby="pdf-signer-seal" className={card}>
                <div className="flex items-start gap-3">
                    <ShieldCheck className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                    <h2 id="pdf-signer-seal" className={h2}>
                        The SHA-256 Integrity Seal: What It Shows and What It Does Not
                    </h2>
                </div>
                <p className={lead}>
                    After stamping, the tool appends an incremental update that contains a signature-style dictionary
                    (<code>/Type /Sig</code>, <code>/SubFilter /Kivaro.SHA256.IntegritySeal</code>) with a{' '}
                    <code>/ByteRange</code> and a SHA-256 digest of the bytes outside the signature value. The existing
                    file content is not rewritten by this step. Before the file is offered for download, the tool
                    verifies its own output and stops with an error if the check fails.
                </p>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 dark:border-emerald-900/50 dark:bg-emerald-900/10">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                            What it can show
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Whether the bytes covered by the seal are the same as when the file was exported, and whether
                            data was appended afterwards. Drop the file into the Verify tab to check it. The tool also
                            demonstrates this by flipping one byte in a sample file and showing the failure.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 dark:border-amber-900/50 dark:bg-amber-900/10">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                            <AlertTriangle className="h-4 w-4 text-amber-800 dark:text-amber-400" />
                            What it cannot show
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Who signed. Without the optional Seal Secret, the digest lives inside the same file and needs
                            nothing else, so a person who can run a hash tool can rewrite content and digest together.
                            A secret makes that much harder, but only as long as it stays private and is not easy to guess. It is not a certificate, it is not
                            listed as a valid signature by PDF readers, and it cannot detect changes made before the
                            seal was applied. Use a certificate authority’s signing service when identity matters.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECTION 4: WATERMARK MACROS */}
            <section aria-labelledby="pdf-signer-macros" className={card}>
                <h2 id="pdf-signer-macros" className={h2}>
                    Dynamic Watermark Macros for Per-Recipient and Per-Page Marks
                </h2>
                <p className={lead}>
                    Type any of these into the watermark text. The tool replaces each one on every page at export. A
                    mark such as <code>CONFIDENTIAL {'{{RECIPIENT}}'} {'{{DATE}}'}</code> is useful for data rooms where
                    each reader gets a separate copy. Matching is not case-sensitive and spaces inside the braces are
                    allowed.
                </p>
                <div tabIndex={0} className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[420px] w-full text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Macro</th>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Becomes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MACROS.map((m) => (
                                <tr key={m.token}>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">{m.token}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{m.meaning}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* SECTION 5: WORKED EXAMPLES */}
            <section aria-labelledby="pdf-signer-examples" className={card}>
                <h2 id="pdf-signer-examples" className={h2}>Three Worked Examples</h2>
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                    <div className={miniCard}>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sign a services agreement</h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Drop the file in, leave Simple Mode as it opens, draw a signature, keep Last Page Only and
                            download. The last page gets your clean signature (or turn on Show Box &amp; Timestamp/Hash to
                            include signer name, UTC time and a short file hash). No other stamp is applied.
                        </p>
                    </div>
                    <div className={miniCard}>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Number a three-file production</h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Load three 3-page PDFs, set the prefix DISCOVERY-BATCH-, start at 101 with six digits and turn
                            on the 94% margin. File 1 runs 000101 to 000103, file 2 runs 000104 to 000106 and file 3 runs
                            000107 to 000109. The XLSX log lists every page with its number. Names here are sample data.
                        </p>
                    </div>
                    <div className={miniCard}>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Mark a draft for one recipient</h3>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Set the watermark to CONFIDENTIAL {'{{RECIPIENT}}'} {'{{BATES}}'} {'{{DATE}}'}, enter the
                            recipient name, place it behind the text and export one copy per recipient. Keep your own
                            record of who received which copy.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECTION 6: PREFLIGHT */}
            <section aria-labelledby="pdf-signer-preflight" className={card}>
                <div className="flex items-start gap-3">
                    <ListChecks className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                    <h2 id="pdf-signer-preflight" className={h2}>
                        Preflight Check, Readiness Score and One-Click Fixes
                    </h2>
                </div>
                <p className={lead}>
                    The engine defines 15 rules that read your settings and the loaded files. Findings are ranked
                    Critical, Warning or Optimization and feed a 0 to 100 readiness score. Where a fix is available you
                    can apply it in one click and undo it from the history. The checks only advise; nothing changes until
                    you accept a fix.
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {PREFLIGHT_GROUPS.map((g) => (
                        <div key={g.title} className={miniCard}>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{g.title}</h3>
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{g.body}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* SECTION 7: EXPORTS */}
            <section aria-labelledby="pdf-signer-exports" className={card}>
                <div className="flex items-start gap-3">
                    <FileSpreadsheet className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                    <h2 id="pdf-signer-exports" className={h2}>Export Formats and Production Logs</h2>
                </div>
                <p className={lead}>
                    Logs are built from the same Bates numbers and file hashes that were stamped into the PDFs, so the
                    index and the files agree. Spreadsheet cells that begin with a formula character are prefixed so
                    they open as text.
                </p>
                <div tabIndex={0} className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[520px] w-full text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Export</th>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold">What it contains</th>
                            </tr>
                        </thead>
                        <tbody>
                            {EXPORTS.map(([name, desc]) => (
                                <tr key={name}>
                                    <th scope="row" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">{name}</th>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{desc}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* SECTION 8: COMPARISON */}
            <section aria-labelledby="pdf-signer-compare" className={card}>
                <div className="flex items-start gap-3">
                    <Scale className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                    <h2 id="pdf-signer-compare" className={h2}>
                        How This Tool Compares With Upload-Based Web Tools and Desktop PDF Suites
                    </h2>
                </div>
                <p className={lead}>
                    We compare approaches, not named products, because plans and limits change. The first two columns are
                    broad generalizations. Check a provider’s current terms before you decide.
                </p>
                <div tabIndex={0} className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[720px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Capability</th>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Upload-based web tools</th>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Desktop PDF suites</th>
                                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-bold text-indigo-600 dark:text-indigo-400">This tool</th>
                            </tr>
                        </thead>
                        <tbody>
                            {COMPARISON_ROWS.map(([cap, web, desktop, ours]) => (
                                <tr key={cap}>
                                    <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">{cap}</th>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{web}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{desktop}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-semibold">{ours}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* SECTION 9: COMMON MISTAKES + LIMITS */}
            <section aria-labelledby="pdf-signer-mistakes" className={`${card} space-y-6`}>
                <div>
                    <h2 id="pdf-signer-mistakes" className={h2}>Six Common Mistakes and the Limits You Should Know</h2>
                    <p className={lead}>
                        A reality check first: this is a browser tool for adding visible marks and a tamper-evidence
                        seal. It is not a certificate authority, an OCR engine or a PDF text editor.
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {MISTAKES.map((m) => (
                        <div key={m.title} className={`${miniCard} space-y-2`}>
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-800 dark:text-amber-400 shrink-0" />
                                {m.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{m.body}</p>
                        </div>
                    ))}
                </div>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {LIMITS.map((l) => (
                        <li key={l}>{l}</li>
                    ))}
                </ul>
            </section>

            {/* SECTION 10: FAQ */}
            <section aria-labelledby="pdf-signer-faq" className={card}>
                <h2 id="pdf-signer-faq" className={h2}>Frequently Asked Questions</h2>
                <div className="mt-5 space-y-3">
                    {PDF_SIGNER_BATES_FAQS.map((faq) => (
                        <details
                            key={faq.question}
                            className="group rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50"
                        >
                            <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                                <span>{faq.question}</span>
                                <span aria-hidden="true" className="ml-2 text-slate-400 group-open:rotate-180 transition-transform motion-reduce:transition-none shrink-0">
                                    &#9662;
                                </span>
                            </summary>
                            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">{faq.answer}</p>
                        </details>
                    ))}
                </div>
            </section>

            {/* SECTION 11: RELATED TOOLS */}
            <section aria-labelledby="pdf-signer-related" className={card}>
                <h2 id="pdf-signer-related" className={h2}>Related Document Tools</h2>
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        ['/document/pdf-scrubber', 'PDF Metadata Scrubber', 'Remove author, XMP and other hidden metadata before you share a file.'],
                        ['/document/pdf-merge-split', 'Merge and Split PDF', 'Combine or split files before you number them.'],
                        ['/document/compress-pdf', 'Compress PDF', 'Reduce file size before stamping or sending.'],
                        ['/document/pdf-to-word', 'PDF to Word', 'Convert a PDF into an editable Word document.'],
                        ['/document/image-to-pdf', 'Image to PDF', 'Turn images or scans into a PDF you can stamp.'],
                        ['/document/pdf-to-excel', 'PDF to Excel', 'Extract tables from a PDF into a spreadsheet.'],
                    ].map(([href, title, desc]) => (
                        <Link
                            key={href}
                            href={href}
                            className="block rounded-2xl border border-slate-200 bg-slate-50/60 p-4 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-700 transition-colors motion-reduce:transition-none"
                        >
                            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{title}</span>
                            <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</span>
                        </Link>
                    ))}
                </div>
            </section>

            {/* SECTION 12: METHODOLOGY */}
            <section aria-labelledby="pdf-signer-method" className={card}>
                <h2 id="pdf-signer-method" className={h2}>How It Works, Honest Limits and Review Date</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                        <h3 className="font-bold text-slate-900 dark:text-white">How the work is done</h3>
                        <p className="mt-1.5">
                            Your PDF is opened with the open-source pdf-lib library in your browser and your marks are
                            drawn on top of the existing pages, so original fonts and images stay in place. Hashing uses the
                            browser’s Web Crypto API (crypto.subtle) with a pure TypeScript SHA-256 fallback. The preflight rules are plain TypeScript, so
                            the same input gives the same result. The on-screen preview renders the selected page
                            with your stamps applied using the open-source pdf.js library, and falls back to a schematic
                            drawing if that render does not finish in time. The export is made from your actual pages.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                        <h3 className="font-bold text-slate-900 dark:text-white">Honest scope</h3>
                        <p className="mt-1.5">
                            This tool is not legal advice and does not decide whether a signature or a production format
                            will be accepted by a court, a regulator or a review platform. Check the requirements of the
                            party you are sending the file to. Always keep your original files.
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <div>
                        <strong className="text-slate-900 dark:text-white">Maintained by Muhammad Ahmad (KivaroTools).</strong>{' '}
                        Last reviewed: {LAST_REVIEWED}.
                    </div>
                    <Link
                        href="/contact"
                        className="font-semibold text-indigo-600 underline hover:text-indigo-700 dark:text-indigo-400"
                    >
                        Found a bug? Tell us →
                    </Link>
                </div>
            </section>
        </article>
    );
}