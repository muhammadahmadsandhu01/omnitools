import React from 'react';
import Link from 'next/link';
import {
    FileSignature,
    Stamp,
    Layers,
    AlertTriangle,
    CheckCircle2,
    HelpCircle,
    Lock,
    Cpu,
    FileSpreadsheet,
    ShieldCheck,
    SlidersHorizontal,
} from 'lucide-react';

export const PDF_SIGNER_BATES_FAQS: { question: string; answer: string }[] = [
    {
        question: 'What is the difference between Simple Mode and Pro / Legal Mode?',
        answer:
            'Simple Mode opens by default with only Digital Signature enabled, neutral blank defaults, 4 Quick Goal cards (Sign a PDF, Add Watermark, Number Pages (Bates), and Legal Exhibit Package), and an inline Draw / Type / Upload Photo signature pad so you can sign a contract in seconds. Switching to Pro / Legal Mode unlocks the 4-stage pipeline strip, Undo/Redo history, all 3 full configuration cards, and 5 deep inspection tabs (Signature Pad, Batch Bates Index, 12-Rule Compliance Linter, /Sig & /ByteRange Verifier, and eDiscovery Exports).',
    },
    {
        question: 'What is the difference between a visual PDF signature, the local Edit-detection seal, and a CA/PKI certificate?',
        answer:
            'A visual-only signature places an image or vector stroke on a page without detecting later edits. When Digital Signature is enabled here, the studio embeds an ISO 32000-1 /Type /Sig dictionary (/SubFilter /Kivaro.SHA256.IntegritySeal) with a /ByteRange array and a SHA-256 + RFC 2104 HMAC digest using a per-session random key. If a single byte changes after sealing, Tab 4 (Cryptographic /Sig & /ByteRange Verifier) flags the file as tampered. This is a local edit-detection digest seal and is not a Certificate Authority (AATL) X.509 certificate or an EU eIDAS Qualified Electronic Signature (QES).',
    },
    {
        question: 'Why is the sticky Download button disabled after I upload a PDF?',
        answer:
            'When Digital Signature is active, the studio guards against accidentally exporting an unsigned or unnamed contract. Enter your name in Step 2 (Your Full Name), and if you are in Simple Mode with Draw selected, add at least one stroke on the signature pad (or switch to Type or Upload Photo). The sticky bottom bar displays the exact missing requirement and enables the Download button as soon as it is satisfied.',
    },
    {
        question: 'How does Shrink Page 94% (Margin Safe) prevent Bates stamps from covering footnotes?',
        answer:
            'Contracts, scanned filings, and financial schedules often place footnotes near the bottom edge. Whenever you turn on Bates numbering (via Number Pages (Bates), Card 3, or the Pro pipeline strip), Shrink Page 94% (Margin Safe) enables automatically and scales each page inward to 94% of its actual dimensions (US Letter, A4, Legal, or landscape) before stamping. When Bates is off, pages are not shrunk.',
    },
    {
        question: 'How does continuous multi-PDF batch Bates numbering work across multiple files?',
        answer:
            'Queue multiple PDFs in the dropzone and reorder them with Move Up and Move Down before exporting. The engine maintains one continuous counter across the batch: for example, if File 1 has 3 pages (000101–000103), File 2 starts at 000104 (000104–000106), and File 3 starts at 000107 (000107–000109). You can verify every page assignment in Tab 2 (Batch Bates Production Index) and export synchronized .XLSX, .CSV, and Relativity/Concordance .DAT logs.',
    },
    {
        question: 'Why should legal Bates numbers use at least 6 zero-padded digits?',
        answer:
            'eDiscovery review platforms sort Bates identifiers alphabetically (lexicographically). Without leading zeros, "DOC-10" sorts ahead of "DOC-2" and scrambles document order. Using 6 or 8 zero-padded digits (such as 000001 through 999999) keeps alphabetical and numerical order identical. Rule PDF-BATES-002 in the 12-Rule Linter flags padding below 6 digits.',
    },
    {
        question: 'How does Behind Text (Underlay) watermarking differ from Over Text (Overlay)?',
        answer:
            'In Behind Text / Underlay (Behind) mode, the engine prepends the rotated watermark stream ahead of existing page content so dark body text draws on top, preserving readability and OCR accuracy. In Over Text / Overlay (Over) mode, the watermark renders after page content with adjustable opacity so it stays visible over opaque scans and embedded images.',
    },
    {
        question: 'How does the wet-ink signature white-background remover work?',
        answer:
            'When you upload a PNG, JPEG, or WebP photo of a handwritten signature on white paper via Upload Photo (Simple Mode) or Tab 1 (Pro Mode), the browser computes each pixel’s ITU-R BT.601 luminance (L = 0.299R + 0.587G + 0.114B) locally in memory. Near-white paper pixels (L >= 228) become transparent (alpha = 0), leaving clean ink strokes without a white box.',
    },
    {
        question: 'What are the file size limits, and are my PDFs ever uploaded to a server?',
        answer:
            'No files or signatures are ever uploaded to a server; parsing, stamping, hashing, and ZIP/log packaging run strictly in your browser’s local RAM. To keep browser memory responsive and guard against malformed files, the engine enforces a 50 MB limit per PDF, a 500-page ceiling per file and across a combined batch, and a 16 MB decompression limit on individual /FlateDecode streams. Password-protected PDFs must be unlocked before loading.',
    },
];

export default function PdfSignerBatesStudioSeo() {
    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Sign, Watermark, and Bates-Stamp PDFs Locally in Your Browser',
        description:
            'Sign a PDF in seconds in Simple Mode or run multi-PDF Bates numbering, tiled dynamic watermarks, Page 1 exhibit stickers, and local SHA-256 edit-detection sealing in Pro / Legal Mode without uploading files.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Drop Your PDF(s) or Pick a Sample in the 1-Row Sample Bar',
                text: 'Drag and drop one or more PDF files (up to 50 MB each, 500 pages total) into the local workbench, or click any preset in the TRY A SAMPLE bar to test with fictional legal documents. In multi-file batches, use Move Up and Move Down to lock document order.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Choose a Quick Goal in Simple Mode (or Switch to Pro / Legal Mode)',
                text: 'Click Sign a PDF, Add Watermark, Number Pages (Bates), or Legal Exhibit Package. Defaults stay neutral so sample placeholders never leak onto real documents. Switch to Pro / Legal Mode when you need full 4-pipeline toggles, Undo/Redo history, 9 watermark macros, or eDiscovery load files.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Add Your Signature, Watermark, or Bates Settings',
                text: 'Enter Your Full Name and use the inline Draw, Type (Executive Script or Official Round Seal), or Upload Photo pad (auto-removes white paper). When adding watermarks, pick Tiled 3×4 Grid and Behind Text. Turning on Bates numbering automatically enables Shrink Page 94% (Margin Safe) to protect footnotes.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Review Live Preview, Verify Integrity & Export Locally',
                text: 'Check the live page preview and sticky bottom summary bar, then click Download Signed PDF, Download PDF Package, or Batch .ZIP. In Pro / Legal Mode, audit with Tab 3 (12-Rule Linter), verify the /ByteRange digest in Tab 4, and export .XLSX, .CSV, Relativity .DAT, or Audit .JSON logs in Tab 5.',
            },
        ],
    };

    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: PDF_SIGNER_BATES_FAQS.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: f.answer,
            },
        })),
    };

    return (
        <article
            aria-label="PDF Digital Signer, Watermark and Legal Bates Stamping Documentation"
            className="mt-12 space-y-10 text-slate-700 dark:text-slate-300 w-full min-w-0 max-w-full overflow-x-clip"
        >
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            {/* SECTION 1: INTRO */}
            <section
                aria-labelledby="pdf-signer-bates-intro"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>100% Client-Side Browser Execution</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span>Simple &amp; Pro / Legal Modes • v5.5.0-enterprise</span>
                    </span>
                </div>

                <h2
                    id="pdf-signer-bates-intro"
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                >
                    Sign, Watermark, and Bates-Stamp PDFs Locally in Simple or Pro Mode
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    Sign a contract in seconds in <strong>Simple Mode</strong>, or switch to{' '}
                    <strong>Pro / Legal Mode</strong> for continuous multi-PDF Bates numbering, Page 1 court exhibit
                    stickers, tiled dynamic watermarks, and local <code>/ByteRange</code> SHA-256 edit-detection sealing.
                    Every byte is processed inside your browser’s local RAM with zero server uploads, so privileged
                    agreements and discovery batches stay on your device from upload through <code>.PDF</code>,{' '}
                    <code>.ZIP</code>, <code>.XLSX</code>, <code>.CSV</code>, Relativity <code>.DAT</code>, and{' '}
                    <code>.JSON</code> export.
                </p>
            </section>

            {/* SECTION 2: HOW TO USE */}
            <section
                aria-labelledby="pdf-signer-bates-howto"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5"
            >
                <h2
                    id="pdf-signer-bates-howto"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    How to Use the Tool (Simple Mode vs. Pro / Legal Mode)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    New sessions open in <strong>Simple Mode</strong> with neutral defaults (only Signature enabled, clean{' '}
                    <code>CONFIDENTIAL</code> watermark text, and blank Bates/recipient fields so sample labels never leak onto
                    your documents). Your mode preference is stored locally in your browser.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20 p-5 space-y-2.5">
                        <h3 className="font-bold text-sm text-emerald-950 dark:text-emerald-200">
                            Quick 3-Step Flow in Simple Mode
                        </h3>
                        <ol className="space-y-2 text-slate-600 dark:text-slate-400 list-decimal pl-4 leading-relaxed">
                            <li>
                                <strong>Add a PDF or Try a Sample:</strong> Drop your PDF (up to 50 MB, 500 pages) into the
                                upload zone, or pick any preset from the single-row <strong>TRY A SAMPLE</strong> bar.
                            </li>
                            <li>
                                <strong>Pick a Goal &amp; Sign:</strong> Choose <strong>Sign a PDF</strong>,{' '}
                                <strong>Add Watermark</strong>, <strong>Number Pages (Bates)</strong>, or{' '}
                                <strong>Legal Exhibit Package</strong>. Enter <strong>Your Full Name</strong> and use the
                                inline <strong>Draw</strong>, <strong>Type</strong> (Executive Script / Official Round Seal),
                                or <strong>Upload Photo</strong> pad.
                            </li>
                            <li>
                                <strong>Download from the Sticky Bar:</strong> Confirm the live preview and summary line
                                (<code>Will add: ...</code>), then click <strong>Download Signed PDF</strong> or{' '}
                                <strong>Download PDF Package</strong>. The button stays disabled with an exact prompt if a
                                required name or signature is missing.
                            </li>
                        </ol>
                    </div>

                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 p-5 space-y-2.5">
                        <h3 className="font-bold text-sm text-indigo-950 dark:text-indigo-200">
                            Full Legal &amp; Batch Workflow in Pro / Legal Mode
                        </h3>
                        <ol className="space-y-2 text-slate-600 dark:text-slate-400 list-decimal pl-4 leading-relaxed">
                            <li>
                                <strong>Toggle Pipelines &amp; Queue Order:</strong> Use the 4-button pipeline strip,{' '}
                                <strong>Move Up / Move Down</strong> file ordering, and <strong>Undo / Redo</strong> history
                                (synced with Quick Goal highlights).
                            </li>
                            <li>
                                <strong>Configure Cards 1–3:</strong> Set signer reason/location, page initials, and{' '}
                                <strong>Cursive (Drawn)</strong> / <strong>Round Seal</strong> /{' '}
                                <strong>Executive Script</strong> / <strong>Uploaded PNG</strong> in{' '}
                                <strong>Card 1 (Digital Signature)</strong>; dynamic macros and{' '}
                                <strong>Underlay (Behind)</strong> in <strong>Card 2 (Watermark)</strong>; and 6-digit
                                Bates prefix, <strong>Bottom Right</strong> placement, and Page 1 Exhibit stickers in{' '}
                                <strong>Card 3 (Bates Numbering)</strong>.
                            </li>
                            <li>
                                <strong>Audit, Verify &amp; Export:</strong> Review <strong>Tab 2 (Batch Bates Index)</strong>,
                                resolve warnings in <strong>Tab 3 (12-Rule Linter)</strong> via <strong>1-Click Auto-Fix</strong>,
                                verify the seal in <strong>Tab 4</strong>, and export <code>.PDF</code>,{' '}
                                <code>Batch .ZIP</code>, <code>.XLSX</code>, <code>.CSV</code>, Relativity <code>.DAT</code>,
                                or <code>Audit .JSON</code> in <strong>Tab 5</strong>.
                            </li>
                        </ol>
                    </div>
                </div>
            </section>

            {/* SECTION 3: CORE FEATURES */}
            <section
                aria-labelledby="pdf-signer-bates-features"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5"
            >
                <h2
                    id="pdf-signer-bates-features"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Core Features Across All Four Local Pipelines
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                            <FileSignature className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>1. Digital Signatures, Wet-Ink Remover &amp; Edit-Detection Seal</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Sign with <strong>Draw</strong> (vector strokes), <strong>Type</strong> (Executive Script or
                            Round Seal), or <strong>Upload Photo</strong> (strips white paper backgrounds locally via ITU-R
                            BT.601 luminance <code>L &gt;= 228</code>). Choose <strong>Last Page Only</strong>,{' '}
                            <strong>First Page Only</strong>, or <strong>Every Page</strong>, optionally stamp intermediate
                            page initials and an Audit Certificate page, and embed a local <code>/ByteRange</code> SHA-256
                            edit-detection digest verifiable in Tab 4 (including a 1-byte tamper simulation).
                        </p>
                    </div>

                    <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-violet-950 dark:text-violet-200 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-violet-600 shrink-0" />
                            <span>2. Multi-Layer Forensic Watermarks (9 Dynamic Macros)</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Apply <strong>Tiled 3×4 Grid</strong>, <strong>Single Diagonal</strong>, or{' '}
                            <strong>Top Header Banner</strong> watermarks in <strong>Behind Text</strong> (Underlay) or{' '}
                            <strong>Over Text</strong> (Overlay) mode. Pro Mode expands 9 runtime macros—
                            <code>{'{{RECIPIENT}}'}</code>, <code>{'{{BATES}}'}</code>, <code>{'{{PAGE}}'}</code>,{' '}
                            <code>{'{{TOTAL_PAGES}}'}</code>, <code>{'{{SHA256_8}}'}</code>, <code>{'{{DATE}}'}</code>,{' '}
                            <code>{'{{TIME}}'}</code>, <code>{'{{SIGNER}}'}</code>, and <code>{'{{FILE_NAME}}'}</code>—with
                            adjustable opacity and rotation angle.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                            <Stamp className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span>3. Continuous Multi-PDF Bates Numbering &amp; 94% Safe Margins</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Maintains one unbroken Bates sequence across multiple queued PDFs with configurable prefix,
                            suffix, starting number, zero-padding, ink color (<strong>Navy Blue</strong>,{' '}
                            <strong>Crimson Red</strong>, <strong>Slate Gray</strong>, <strong>Emerald</strong>,{' '}
                            <strong>Jet Black</strong>), and 6 header/footer zones (<strong>Bottom Right</strong> default).
                            Turning on Bates automatically enables <strong>Shrink Page 94% (Margin Safe)</strong> across US
                            Letter, A4, Legal, and landscape pages so stamps do not cover footnotes.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-sky-950 dark:text-sky-200 flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
                            <span>4. 12-Rule Compliance Linter, Auto-Fix &amp; eDiscovery Exports</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Checks 12 structural and legal readiness rules (margin collision, Bates zero-padding, unflattened
                            AcroForm fields, signer attestation, watermark opacity, <code>/Info</code> metadata exposure, and
                            exhibit labels). <strong>1-Click Auto-Fix</strong> repairs structural issues without fabricating
                            signer identity fields. Export CWE-1236 formula-sanitized <code>.XLSX</code> and UTF-8 BOM{' '}
                            <code>.CSV</code> logs, Concordance/Relativity <code>.DAT</code> load files (<code>þ</code> /{' '}
                            <code>¶</code> delimiters), <code>.JSON</code> certificates, and <code>Batch .ZIP</code> bundles.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECTION 4: WORKED EXAMPLES (FICTIONAL SAMPLES) */}
            <section
                aria-labelledby="pdf-signer-bates-examples"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5"
            >
                <h2
                    id="pdf-signer-bates-examples"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Worked Examples Using Fictional Sample Documents
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every walkthrough below uses clearly labeled <strong>fictional sample data</strong> so you can see how
                    Simple Mode and Pro / Legal Mode behave before processing real documents.
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Sample 1: Quick Contract Sign (Simple Mode)
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Fictional File : Sample-Vendor-Agreement.pdf (2 pages)
Mode & Goal    : Simple Mode -> Sign a PDF
Settings       : Name "Jordan Ellis (Sample)", Draw pad,
                 Last Page Only (Watermark & Bates OFF)
Output (2 pgs) :
- Pg 1: Original layout untouched (no 94% shrink)
- Pg 2: Handwritten signature + local /ByteRange seal`}</pre>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            Sample 2: 3-PDF Discovery Batch (Pro Mode)
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Fictional Queue (9 input pages, Start #101):
- 01-Sample-MSA.pdf -> DISCOVERY-BATCH-000101..000103
- 02-Sample-SOW.pdf -> DISCOVERY-BATCH-000104..000106
- 03-Sample-DPA.pdf -> DISCOVERY-BATCH-000107..000109
Safeguards : 94% Safe Margins + PRODUCTION SET 01
Exports    : Batch .ZIP + .XLSX + .CSV + Relativity .DAT`}</pre>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                            Sample 3: Data-Room Underlay Watermark
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Template : CONFIDENTIAL • {{RECIPIENT}} • {{BATES}} • {{DATE}}
Layer    : Underlay (Behind) | 22% opacity | -35 deg
Layout   : Tiled 3×4 Grid
Resolved (Fictional Recipient):
"CONFIDENTIAL • Northstar Review Team (Sample)
 • ACME-PROD-000002 • 2026-12-11"`}</pre>
                    </div>
                </div>
            </section>

            {/* SECTION 5: PRIVACY & HOW IT WORKS */}
            <section
                aria-labelledby="pdf-signer-bates-privacy"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <h2
                        id="pdf-signer-bates-privacy"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Privacy Architecture &amp; How Local <code>/ByteRange</code> Sealing Works
                    </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every uploaded PDF stays inside your browser tab’s local memory with zero outbound file transfers. The
                    primary export pipeline uses <code>pdf-lib</code> to overlay signatures, watermarks, Bates IDs, and
                    exhibit stickers directly onto original pages—preserving existing vector text, logos, and page geometry
                    instead of rasterizing pages into flat images. In <strong>Behind Text</strong> /{' '}
                    <strong>Underlay (Behind)</strong> mode, watermark operators are prepended ahead of the existing content
                    stream so document text stays crisp on top.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    When Digital Signature is active, <code>appendIncrementalSigSealToPdf()</code> appends an incremental PDF
                    revision carrying a <code>/Type /Sig</code> dictionary (
                    <code>/SubFilter /Kivaro.SHA256.IntegritySeal</code>), exact <code>/ByteRange</code> offsets covering
                    every byte outside <code>/Contents</code>, and a SHA-256 + HMAC-SHA256 digest generated with a
                    per-session random key (<code>crypto.getRandomValues</code>). This provides reliable offline edit
                    detection verifiable in Tab 4 (shown as the <strong>Edit-detection seal</strong> badge in Simple Mode),
                    but it is <strong>not</strong> an Adobe Approved Trust List (AATL) Certificate Authority signature or an
                    EU eIDAS Qualified Electronic Signature (QES).
                </p>
            </section>

            {/* SECTION 6: PERFORMANCE & HONEST LIMITATIONS */}
            <section
                aria-labelledby="pdf-signer-bates-limits"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <h2
                        id="pdf-signer-bates-limits"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Performance, Browser Caps &amp; Honest Limitations
                    </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Because PDF parsing, stamping, SHA-256 hashing, and ZIP bundling run locally on your device, speed depends
                    on your CPU, browser RAM, and page complexity (text-based agreements process quickly in memory, while
                    multi-hundred-page high-DPI scans take longer, especially on mobile devices). Text-input edits are
                    debounced at 220 ms so typing stays responsive on large documents. Known guardrails and limits:
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 list-disc pl-5">
                    <li>
                        <strong>File size &amp; page caps:</strong> Maximum <strong>50 MB per PDF</strong> and{' '}
                        <strong>500 pages</strong> per file or combined batch (<code>MAX_SINGLE_PDF_BYTES</code> and{' '}
                        <code>MAX_PDF_PAGES_PER_FILE</code>). Split larger discovery productions into 500-page volumes and
                        continue your starting Bates number on the next batch.
                    </li>
                    <li>
                        <strong>Decompression bomb guard:</strong> Individual <code>/FlateDecode</code> streams are capped at{' '}
                        <strong>16 MB</strong> inflated size (<code>MAX_INFLATED_STREAM_BYTES</code>) to prevent browser
                        memory exhaustion on malformed PDFs.
                    </li>
                    <li>
                        <strong>Password-protected / encrypted PDFs:</strong> Encrypted files cannot be parsed or stamped
                        until unlocked first.
                    </li>
                    <li>
                        <strong>CA/PKI &amp; QES legal filings:</strong> When a court, notary, or regulator requires a
                        CA-chained AATL certificate, hardware USB token (PKCS#11), or eIDAS Qualified Trust Service Provider
                        (QTSP), use a dedicated certificate-based signing service.
                    </li>
                    <li>
                        <strong>PDF-only input queue:</strong> Native Word, Excel, or image exhibits must be converted to PDF
                        before entering the Bates batch queue.
                    </li>
                </ul>
            </section>

            {/* SECTION 7: TIPS & COMMON MISTAKES */}
            <section
                aria-labelledby="pdf-signer-bates-tips"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5"
            >
                <h2
                    id="pdf-signer-bates-tips"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Practical Tips &amp; Common Mistakes to Avoid
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>1. Stamping Over Bottom Footnotes</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Scanned exhibits frequently carry text close to the bottom edge. Keep{' '}
                            <strong>Shrink Page 94% (Margin Safe)</strong> enabled in Card 3 whenever Bates numbering is on so
                            stamps never overwrite evidence.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>2. Short Bates Zero-Padding</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Two-digit padding (<code>01</code>) breaks alphabetical sort order past page 99. Use 6 or 8 digits
                            (<code>000001</code>) before exporting <code>.DAT</code> or <code>.XLSX</code> logs.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>3. Croppable Single-Center Watermarks</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            One centered stamp leaves top and bottom paragraphs unmarked on cropped screenshots. Use{' '}
                            <strong>Tiled 3×4 Grid</strong> in <strong>Behind Text</strong> mode at 18%–25% opacity.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>4. Leaving Form Fields Editable</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Interactive AcroForm fields can remain editable after signing. Keep{' '}
                            <strong>Lock form fields</strong> (Simple Mode) / <strong>Flatten AcroForm</strong> (Pro Mode)
                            checked before sending executed agreements.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>5. Leaking Draft Author Metadata</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Word processors store internal usernames inside the PDF <code>/Info</code> dictionary. Keep{' '}
                            <strong>Scrub /Info</strong> enabled in Card 1 to clear author and creator strings during export.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>6. Missing Intermediate Page Initials</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            For multi-page contracts, enable <strong>Initial every page</strong> (Simple Mode) or{' '}
                            <strong>Initial Pages</strong> + <strong>Audit Cert Page</strong> (Pro Mode) so schedule pages
                            carry initials alongside the final signature block.
                        </p>
                    </div>
                </div>
            </section>

            {/* SECTION 8: NEUTRAL COMPARISON TABLE */}
            <section
                aria-labelledby="pdf-signer-bates-comparison"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <h2
                    id="pdf-signer-bates-comparison"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Neutral Comparison: KivaroTools vs. Other PDF Signer &amp; Bates Tools
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Pricing models, file caps, and processing behavior below reflect published vendor pages checked on{' '}
                    <strong>December 11, 2026</strong>. Verify current regional pricing on each provider’s website before
                    subscribing.
                </p>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-700 dark:text-slate-200">
                                <th className="py-3 px-4">Attribute</th>
                                <th className="py-3 px-4 text-indigo-600 dark:text-indigo-400">KivaroTools Studio</th>
                                <th className="py-3 px-4">Sejda Bates Numbering</th>
                                <th className="py-3 px-4">Adobe Acrobat Pro</th>
                                <th className="py-3 px-4">PDF24 Sign PDF</th>
                                <th className="py-3 px-4">Smallpdf Sign PDF</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Pricing Model</td>
                                <td className="py-2.5 px-4">Free in browser (no account)</td>
                                <td className="py-2.5 px-4">Freemium (free tier + paid upgrade)</td>
                                <td className="py-2.5 px-4">US$19.99/mo annual or US$239.88/yr (Standard US$14.99/mo lacks Bates)</td>
                                <td className="py-2.5 px-4">Free (ad-supported, no registration)</td>
                                <td className="py-2.5 px-4">Freemium (free e-sign + Pro plan)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Processing Location</td>
                                <td className="py-2.5 px-4">Client-side browser RAM (0 uploads)</td>
                                <td className="py-2.5 px-4">Remote server (auto-deleted after 2 hrs); Desktop app offline</td>
                                <td className="py-2.5 px-4">Desktop, web, and mobile apps</td>
                                <td className="py-2.5 px-4">Germany servers (deleted after 1 hr); local browser mode for .p12/.pfx</td>
                                <td className="py-2.5 px-4">Cloud servers (TLS; deleted after 1 hr unless saved)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Free Batch &amp; File Caps</td>
                                <td className="py-2.5 px-4">50 MB/file; 500 pages per file or batch</td>
                                <td className="py-2.5 px-4">Free: 1 file/task, 200 pages or 50 MB, 3 tasks/hr</td>
                                <td className="py-2.5 px-4">Paid subscription (free trial offered)</td>
                                <td className="py-2.5 px-4">No time or task limits stated</td>
                                <td className="py-2.5 px-4">Free tier; Pro for unlimited access</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Workflow Coverage</td>
                                <td className="py-2.5 px-4">Single-pass Sign + Watermark + Bates + Exhibit (Simple &amp; Pro)</td>
                                <td className="py-2.5 px-4">Separate tools (Bates, Fill &amp; Sign, Watermark, Flatten)</td>
                                <td className="py-2.5 px-4">Full suite (Bates, signing, watermarks, redaction)</td>
                                <td className="py-2.5 px-4">Separate tools (Sign PDF, Add Watermark, Page Numbers)</td>
                                <td className="py-2.5 px-4">Separate tools (Sign PDF, Watermark, Number Pages)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Signature &amp; Exports</td>
                                <td className="py-2.5 px-4">Local /ByteRange seal + .PDF, .ZIP, .XLSX, .CSV, .DAT, .JSON</td>
                                <td className="py-2.5 px-4">Stamped .PDF output</td>
                                <td className="py-2.5 px-4">E-signatures, certificate signatures &amp; stamped .PDF</td>
                                <td className="py-2.5 px-4">Visual or digital (.p12/.pfx or self-signed) .PDF</td>
                                <td className="py-2.5 px-4">Visual e-sign .PDF (advanced seals via Sign.com)</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* SECTION 9: FAQS */}
            <section
                aria-labelledby="pdf-signer-bates-faq"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <h2
                        id="pdf-signer-bates-faq"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Frequently Asked Questions
                    </h2>
                </div>

                <div className="space-y-2.5">
                    {PDF_SIGNER_BATES_FAQS.map((faq, idx) => (
                        <details
                            key={idx}
                            className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 text-xs sm:text-sm"
                        >
                            <summary className="font-bold text-slate-900 dark:text-white cursor-pointer select-none list-none flex items-center justify-between gap-3">
                                <span>
                                    {idx + 1}. {faq.question}
                                </span>
                                <span className="text-indigo-600 dark:text-indigo-400 text-xs font-semibold shrink-0 group-open:rotate-180 transition">
                                    &#9662;
                                </span>
                            </summary>
                            <p className="mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 leading-relaxed">
                                {faq.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            {/* SECTION 10: RELATED TOOLS */}
            <section
                aria-labelledby="pdf-signer-bates-related"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-4"
            >
                <h2
                    id="pdf-signer-bates-related"
                    className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Related Client-Side Document Tools
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <Link
                        href="/document/pdf-scrubber"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            PDF Bank Statement &amp; PII Redactor →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Permanently redact account numbers, SSNs, and hidden PDF metadata locally before Bates stamping.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-merge-split"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            PDF Merge &amp; Split Studio →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Split oversized binders into 500-page volumes or merge exhibits in your browser before signing.
                        </p>
                    </Link>

                    <Link
                        href="/document/compress-pdf"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Client-Side PDF Compressor →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Reduce large scanned PDFs under the 50 MB per-file cap locally before running a Bates batch.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-to-word"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            PDF to Word Converter →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Convert contract PDFs into editable Word documents locally when clauses need edits before signing.
                        </p>
                    </Link>

                    <Link
                        href="/document/image-to-pdf"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Image to PDF Converter →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Turn photographed receipts or exhibit scans into PDFs in your browser before Bates numbering.
                        </p>
                    </Link>

                    <Link
                        href="/document/pdf-to-excel"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            PDF to Excel Table Extractor →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Extract financial schedules and tabular exhibits into structured spreadsheets with zero uploads.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}
// END OF FILE: PdfSignerBatesStudioSeo.tsx