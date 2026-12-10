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
        question: 'What is the difference between a visual PDF signature and the local /ByteRange SHA-256 seal?',
        answer:
            'A visual-only signature draws an image or vector stroke onto a page without detecting post-signing edits. When Digital Signature is enabled here, the engine appends an ISO 32000-1 /Type /Sig dictionary with /SubFilter /Kivaro.SHA256.IntegritySeal, a /ByteRange array covering the PDF bytes outside the /Contents hex container, and a SHA-256 plus RFC 2104 HMAC digest. If a single byte changes after sealing, Tab 4 (Cryptographic /Sig & /ByteRange Verifier) flags the file as tampered. This is a local tamper-evident integrity seal rather than a third-party Certificate Authority (AATL) or eIDAS Qualified Electronic Signature (QES).',
    },
    {
        question: 'How does Shrink Page 94% (Margin Safe) prevent Bates stamps from covering footnotes?',
        answer:
            'Scanned contracts, court exhibits, and financial schedules often place footnotes or page numbers close to the bottom edge. When Shrink Page 94% (Margin Safe) is checked in Card A, the engine scales each page inward to 94% of its actual width and height (supporting US Letter, A4, Legal, and landscape pages) and centers it before stamping. That creates a clean perimeter margin for Bates IDs and protective-order footers without overwriting body text.',
    },
    {
        question: 'How does continuous multi-PDF batch Bates numbering work across multiple files?',
        answer:
            'When you queue multiple PDFs in the dropzone, you can reorder them with the Move Up and Move Down controls before exporting. The engine maintains one continuous counter across the entire batch: if File 1 has 3 pages (000101–000103), File 2 starts at 000104 (000104–000106), and File 3 starts at 000107 (000107–000109). You can inspect every page assignment in Tab 2 (Batch Bates Production Index) and export matching .XLSX, .CSV, and Relativity/Concordance .DAT logs.',
    },
    {
        question: 'Why should Bates numbers use at least 6 zero-padded digits?',
        answer:
            'eDiscovery platforms such as Relativity and Concordance sort Bates identifiers lexicographically. Without leading zeros, "DOC-10" sorts ahead of "DOC-2" and scrambles document order. Using 6 or 8 zero-padded digits (for example, 000001 through 999999) keeps alphabetical and numerical sorting identical. Rule PDF-BATES-002 in the 12-Rule Linter flags padding below 6 digits.',
    },
    {
        question: 'How does Background Underlay watermarking differ from Foreground Overlay?',
        answer:
            'In Underlay (Behind Text) mode, the engine prepends the rotated watermark stream ahead of the existing page content stream so dark contract text draws on top of the watermark, preserving legibility and OCR accuracy. In Overlay (Over Text) mode, the watermark draws after the page content with configurable opacity so it remains visible over opaque scans and embedded images.',
    },
    {
        question: 'How does the wet-ink signature white-background remover work?',
        answer:
            'When you upload a PNG, JPEG, or WebP photo of a handwritten signature on white paper in Tab 1 (Signature Pad & Wet-Ink Auto-Background Remover), the browser computes each pixel’s ITU-R BT.601 luminance (L = 0.299R + 0.587G + 0.114B) in local memory. Near-white paper pixels (L >= 228) are converted to transparent (alpha = 0), leaving clean ink strokes without a white box.',
    },
    {
        question: 'What are the file size and page limits for browser-side processing?',
        answer:
            'To keep browser memory responsive and guard against malformed PDFs, the engine enforces a 50 MB maximum per file, a 500-page ceiling per file and across a combined batch, and a 16 MB decompression limit on individual /FlateDecode streams. Password-protected or encrypted PDFs must be unlocked before loading.',
    },
    {
        question: 'Are my PDFs or signatures ever uploaded to a server?',
        answer:
            'No. Parsing, Bates stamping, watermarking, signature rendering, SHA-256 sealing, and .ZIP/.XLSX/.CSV/.DAT/.JSON generation run entirely in your browser’s local RAM. Your documents do not leave your device. If you save a signer profile locally for convenience, you can wipe it at any time with the Clear saved signer profile button in the top bar.',
    },
];

export default function PdfSignerBatesStudioSeo() {
    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to Sign, Watermark, and Bates-Stamp PDFs Locally in Your Browser',
        description:
            'Apply sequential Bates numbers, tiled dynamic watermarks, Page 1 exhibit stickers, and SHA-256 tamper-evident signatures to single or batch PDFs without uploading files.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Upload PDF(s) or Load a Scenario Preset',
                text: 'Drop one or more PDF files (up to 50 MB each, 500 pages total) into the local workbench, or click one of the 6 Instant 1-Click Legal & Enterprise PDF Scenarios to test a sample workflow. Reorder batch files with Move Up and Move Down, and toggle the four pipelines you need.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Configure Bates Numbering, Margin Shrink & Exhibit Stickers (Card A)',
                text: 'Set your Bates prefix, optional suffix, starting number, zero-pad digits (6 recommended), and 6-zone header or footer position. Keep Shrink Page 94% (Margin Safe) enabled to avoid covering footnotes, and optionally enable Skip Cover Page 1 or the Page 1 Court Exhibit Sticker.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Set Watermark Macros (Card B) & Signer Details / Pad (Card C & Tab 1)',
                text: 'Insert dynamic macros ({{RECIPIENT}}, {{BATES}}, {{DATE}}, {{SHA256_8}}) into your watermark template and choose Tiled 3x4 Grid with Underlay (Behind Text). Enter signer details in Card C, then draw on the signature pad or upload a wet-ink photo in Tab 1 for automatic white-background removal.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Audit, Verify /ByteRange Integrity & Export Deliverables',
                text: 'Inspect pages in the live preview and review Tab 3 (12-Rule Legal & eDiscovery Linter), clicking 1-Click Auto-Fix for non-identity warnings. Verify seal integrity in Tab 4, then export via Download Signed .PDF, Download Batch .ZIP, Export Bates Log .XLSX, Export Bates Log .CSV, Export Relativity .DAT, or Export Audit .JSON.',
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
            className="mt-12 space-y-10 text-slate-700 dark:text-slate-300 w-full min-w-0 max-w-full overflow-x-hidden"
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
                        <span>PDF Engine v5.5.0-enterprise</span>
                    </span>
                </div>

                <h2
                    id="pdf-signer-bates-intro"
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                >
                    Sign, Watermark, and Bates-Stamp PDFs Locally in One Pass
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    This studio combines sequential multi-PDF Bates numbering, Page 1 court exhibit stickers, tiled dynamic
                    watermarks, and tamper-evident SHA-256 PDF signing inside a single browser tab with zero file uploads.
                    Instead of sending privileged contracts or discovery sets through separate cloud portals, you can stamp,
                    seal, audit, and export synchronized <code>.PDF</code>, <code>.ZIP</code>, <code>.XLSX</code>,{' '}
                    <code>.CSV</code>, Relativity/Concordance <code>.DAT</code>, and <code>.JSON</code> deliverables directly
                    from local device RAM.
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
                    How to Use the PDF Signer, Watermark &amp; Bates Studio
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every control updates the live page preview immediately, and the top bar includes Undo and Redo controls so
                    you can test layout adjustments safely before exporting.
                </p>

                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm list-none p-0">
                    <li className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                            1. Upload PDF(s) or Load a Scenario Preset
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Drag and drop one or more PDF files (up to 50 MB per file, 500 pages total) or click any of the{' '}
                            <strong>6 Instant 1-Click Legal &amp; Enterprise PDF Scenarios</strong> to inspect a pre-configured
                            sample. Use <strong>Move Up</strong> and <strong>Move Down</strong> in the queue to lock batch
                            ordering, and toggle only the pipelines you need.
                        </p>
                    </li>

                    <li className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                            2. Configure Bates Numbering, Margin Shrink &amp; Exhibit Stickers (Card A)
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Enter your Bates prefix, optional suffix, starting number, zero-pad width (6 or 8 digits
                            recommended), and one of six header or footer zones. Leave <strong>Shrink Page 94% (Margin Safe)</strong>{' '}
                            checked to protect footnotes, and optionally enable <strong>Skip Cover Page 1</strong> or the{' '}
                            <strong>Page 1 Court Exhibit Sticker &amp; Case No.</strong>
                        </p>
                    </li>

                    <li className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                            3. Set Watermark Macros (Card B) &amp; Signer Details (Card C &amp; Tab 1)
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Build a watermark template in Card B with clickable macro chips (<code>{'{{RECIPIENT}}'}</code>,{' '}
                            <code>{'{{BATES}}'}</code>, <code>{'{{SHA256_8}}'}</code>) using <strong>Tiled 3x4 Grid</strong> and{' '}
                            <strong>Underlay (Behind Text)</strong>. In Card C, enter your real signer name, title, reason, and
                            location (blank by default on user uploads), then draw on the pad or upload a wet-ink image in Tab 1.
                        </p>
                    </li>

                    <li className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                            4. Audit, Verify /ByteRange Integrity &amp; Export Deliverables
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Step through pages in the live preview, check <strong>Tab 3 (12-Rule Legal &amp; eDiscovery Linter)</strong>{' '}
                            for warnings (or click <strong>1-Click Auto-Fix</strong>), and confirm the seal in{' '}
                            <strong>Tab 4 (Cryptographic /Sig &amp; /ByteRange Verifier)</strong>. Export with{' '}
                            <strong>Download Signed .PDF</strong>, <strong>Download Batch .ZIP</strong>,{' '}
                            <strong>Export Bates Log .XLSX</strong>, <strong>Export Bates Log .CSV</strong>,{' '}
                            <strong>Export Relativity .DAT</strong>, or <strong>Export Audit .JSON</strong>.
                        </p>
                    </li>
                </ol>
            </section>

            {/* SECTION 3: CORE CAPABILITIES */}
            <section
                aria-labelledby="pdf-signer-bates-features"
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-5"
            >
                <h2
                    id="pdf-signer-bates-features"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    Core Capabilities Across All Four Document Pipelines
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                            <Stamp className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span>Sequential Batch Bates Numbering &amp; 94% Margin Shrink</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Maintains a single monotonic counter across multi-file productions with customizable prefix, suffix,
                            start number, and zero-padding. Dynamically reads each page’s real dimensions (US Letter, A4, Legal,
                            or landscape) so 94% margin shrinking and 6-zone header/footer stamps align without clipping. When
                            Bates is placed at Bottom-Left alongside a Protective Order footer, the footer shifts automatically
                            to avoid overlap.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-violet-950 dark:text-violet-200 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-violet-600 shrink-0" />
                            <span>Forensic Tiled Watermarks (9 Dynamic Macros &amp; Underlay Z-Order)</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Supports single-center, top-banner, and 3x4 repeating diagonal tiled layouts scaled proportionally to
                            each page. Expand up to 9 runtime macros—<code>{'{{RECIPIENT}}'}</code>, <code>{'{{BATES}}'}</code>,{' '}
                            <code>{'{{PAGE}}'}</code>, <code>{'{{TOTAL_PAGES}}'}</code>, <code>{'{{SHA256_8}}'}</code>,{' '}
                            <code>{'{{DATE}}'}</code>, <code>{'{{TIME}}'}</code>, <code>{'{{SIGNER}}'}</code>, and{' '}
                            <code>{'{{FILE_NAME}}'}</code>—and prepend them behind body text in Underlay mode to protect OCR.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                            <FileSignature className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Handwritten, Wet-Ink &amp; Typographic Signatures + /ByteRange Seal</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Draw directly on the touch/mouse signature pad with synchronized ink colors, choose a typographic or
                            corporate round seal style, or upload a wet-ink photo stripped of white paper backgrounds via ITU-R
                            BT.601 luminance filtering (<code>L &gt;= 228</code>). Optionally stamp initials on intermediate pages,
                            append a SHA-256 Certificate of Completion page, and verify the <code>/ByteRange</code> seal in Tab 4
                            (including a 1-byte tamper test).
                        </p>
                    </div>

                    <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 p-5 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-sky-950 dark:text-sky-200 flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
                            <span>12-Rule Compliance Linter &amp; eDiscovery Exports (.XLSX, .CSV, .DAT, .ZIP)</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Audits every batch against 12 production checks (margin collision risk, Bates padding width,
                            unflattened AcroForms, signer attestation fields, watermark opacity, author metadata exposure, and
                            exhibit labels). Exports CWE-1236 formula-sanitized <code>.XLSX</code> and UTF-8 BOM <code>.CSV</code>{' '}
                            spreadsheets, Concordance/Relativity <code>.DAT</code> load files (delimited with standard thorn{' '}
                            <code>þ</code> / pilcrow <code>¶</code> delimiters), <code>.JSON</code> audit certificates, and
                            multi-file <code>.ZIP</code> bundles—all recording the exact SHA-256 digest of the final sealed PDFs.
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
                    The three walkthroughs below use clearly labeled <strong>fictional sample data</strong> matching the built-in
                    presets so you can see how page counts, Bates ranges, watermarks, and exports line up before processing real
                    files.
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            Sample 1: Board Resolution (All 4 Pipelines)
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Fictional File : Sample-Board-Resolution.pdf (3 pages)
Pipelines      : Sign + Watermark + Bates + Exhibit A
Output (4 pgs) :
- Pg 1: ACME-PROD-000001 + EXHIBIT A + Initials
- Pg 2: ACME-PROD-000002 + Tiled Underlay + Initials
- Pg 3: ACME-PROD-000003 + Signature + /Sig Seal
- Pg 4: Appended SHA-256 Certificate of Completion`}</pre>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Sample 2: 3-PDF Discovery Batch + .DAT Log
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Fictional Queue (9 total pages, Start #101):
- 01-Sample-MSA.pdf  -> DISCOVERY-BATCH-000101..000103
- 02-Sample-SOW.pdf  -> DISCOVERY-BATCH-000104..000106
- 03-Sample-DPA.pdf  -> DISCOVERY-BATCH-000107..000109
Safeguards : 94% Margin Shrink + Exhibit Sticker
Exports    : Batch .ZIP + .XLSX + .CSV + Relativity .DAT`}</pre>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 space-y-2 min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                            Sample 3: M&amp;A Data-Room Underlay Watermark
                        </h3>
                        <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed overflow-x-auto max-w-full">{`Template : CONFIDENTIAL • {{RECIPIENT}} • {{BATES}} • {{SHA256_8}}
Layer    : UNDERLAY_BEHIND_TEXT (22% opacity, -35 deg)
Layout   : Tiled 3x4 Grid
Resolved (Fictional Recipient):
"CONFIDENTIAL • Northstar Capital Review Team (Sample)
 • ACME-PROD-000002 • <8-char SHA-256 prefix>"`}</pre>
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
                        Privacy Architecture &amp; How Local PDF Processing Works
                    </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every file you drop into the studio stays inside your browser tab’s memory. For uploaded PDFs, the primary
                    export path uses <code>pdf-lib</code> to preserve existing vector typography, embedded images, and page
                    geometry rather than rasterizing pages to flat bitmaps. When <strong>Underlay (Behind Text)</strong> is
                    selected, the watermark stream is prepended to each page’s content array so original body text renders cleanly
                    on top.
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    When Digital Signature is active, <code>appendIncrementalSigSealToPdf()</code> appends an incremental PDF
                    revision containing a <code>/Type /Sig</code> dictionary with{' '}
                    <code>/SubFilter /Kivaro.SHA256.IntegritySeal</code> and exact <code>/ByteRange</code> offsets covering the
                    file bytes outside <code>/Contents</code>. Because this seal is generated locally without a third-party
                    Certificate Authority, it provides strong offline tamper detection (verifiable in Tab 4) and clean audit
                    records for standard electronic signatures, but it is <strong>not</strong> an Adobe Approved Trust List
                    (AATL) X.509 certificate or an EU eIDAS Qualified Electronic Signature (QES).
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
                        Performance, Browser Limits &amp; Known Constraints
                    </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Because all stamping, hashing, and ZIP packaging run locally on your device, processing speed scales with your
                    CPU, available browser RAM, and total page count (small contracts typically compile rapidly in memory, while
                    multi-hundred-page image-heavy scans take longer on mobile browsers). The engine enforces explicit guardrails:
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 list-disc pl-5">
                    <li>
                        <strong>File size &amp; page caps:</strong> Maximum <strong>50 MB per PDF</strong> and{' '}
                        <strong>500 pages</strong> per file or combined batch (<code>MAX_SINGLE_PDF_BYTES</code> and{' '}
                        <code>MAX_PDF_PAGES_PER_FILE</code>). Split larger productions into 500-page volumes and continue your
                        starting Bates number on the next batch.
                    </li>
                    <li>
                        <strong>Decompression bomb guard:</strong> Individual <code>/FlateDecode</code> streams are capped at{' '}
                        <strong>16 MB</strong> inflated size (<code>MAX_INFLATED_STREAM_BYTES</code>) to prevent browser tab
                        freezes on malformed inputs.
                    </li>
                    <li>
                        <strong>Encrypted or password-locked PDFs:</strong> Password-protected files cannot be parsed or stamped
                        until unlocked first.
                    </li>
                    <li>
                        <strong>Hardware token / QES filings:</strong> Use a dedicated PKCS#11 USB token or Qualified Trust
                        Service Provider (QTSP) when a court or regulator specifically requires a CA-chained AATL or QES
                        certificate.
                    </li>
                    <li>
                        <strong>Non-PDF exhibits:</strong> Native images or Office documents must be converted to PDF before
                        entering the Bates batch queue.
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
                    Practical Tips &amp; Common Legal Production Mistakes
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>1. Stamping Over Bottom Footnotes</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Unscaled scans often carry text within 0.25 inches of the bottom edge. Keep{' '}
                            <strong>Shrink Page 94% (Margin Safe)</strong> enabled in Card A so Bates IDs never obscure evidence.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>2. Short Bates Padding in eDiscovery</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Two- or three-digit padding (<code>01</code>) breaks alphabetical sort order past page 99. Use 6 or 8
                            digits (<code>000001</code>) before exporting your <code>.DAT</code> or <code>.XLSX</code> log.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>3. Croppable Single-Center Watermarks</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            One centered stamp leaves top and bottom clauses unmarked on screenshots. Choose{' '}
                            <strong>Tiled 3x4 Grid</strong> in <strong>Underlay (Behind Text)</strong> mode at 18%–25% opacity.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>4. Leaving Form Fields Editable</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Interactive AcroForm fields can appear editable after signing. Enable <strong>Flatten AcroForm</strong>{' '}
                            in Card C and verify Rule <code>PDF-SIG-003</code> passes before distribution.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>5. Exposing Draft Author Metadata</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Word processors embed internal usernames in the PDF <code>/Info</code> dictionary. Keep{' '}
                            <strong>Scrub /Info</strong> checked in Card C to strip author and creator strings during sealing.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>6. Skipping Intermediate Page Initials</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            For multi-page contracts, enable <strong>Initial Pages</strong> and <strong>Audit Cert Page</strong> in
                            Card C so every schedule page carries initials alongside the final execution block.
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
                    How KivaroTools Compares to Other PDF Signing &amp; Bates Tools
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Pricing, free-tier caps, and processing locations below reflect published vendor pages (checked December
                    2026). Confirm regional pricing on each provider’s site before purchasing.
                </p>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-700 dark:text-slate-200">
                                <th className="py-3 px-4">Attribute</th>
                                <th className="py-3 px-4 text-indigo-600 dark:text-indigo-400">KivaroTools Studio (v5.5)</th>
                                <th className="py-3 px-4">Sejda Bates Numbering</th>
                                <th className="py-3 px-4">Adobe Acrobat Pro</th>
                                <th className="py-3 px-4">PDF24 Online Tools</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Pricing Model</td>
                                <td className="py-2.5 px-4">Free in browser (no account)</td>
                                <td className="py-2.5 px-4">Freemium (free tier + paid upgrade)</td>
                                <td className="py-2.5 px-4">US$19.99/mo annual (Standard US$14.99/mo lacks Bates)</td>
                                <td className="py-2.5 px-4">Free (ad-supported, no account)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Processing Location</td>
                                <td className="py-2.5 px-4">Client-side browser RAM (0 uploads)</td>
                                <td className="py-2.5 px-4">Remote server (auto-deleted after 2 hrs)</td>
                                <td className="py-2.5 px-4">Desktop app (offline) + cloud options</td>
                                <td className="py-2.5 px-4">Servers in Germany (auto-deleted after 1 hr)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Free Batch &amp; File Caps</td>
                                <td className="py-2.5 px-4">Up to 50 MB/file, 500 pages total batch</td>
                                <td className="py-2.5 px-4">Free: 1 file/task, 200 pages or 50 MB, 3 tasks/hr</td>
                                <td className="py-2.5 px-4">Paid subscription or 3-yr desktop license</td>
                                <td className="py-2.5 px-4">No artificial task limits stated</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Workflow Coverage</td>
                                <td className="py-2.5 px-4">Unified Sign + Watermark + Bates + Exhibit pass</td>
                                <td className="py-2.5 px-4">Separate tools (Bates, Fill &amp; Sign, Watermark)</td>
                                <td className="py-2.5 px-4">Desktop Pro supports Bates, signing &amp; watermarks</td>
                                <td className="py-2.5 px-4">Separate tools (Sign PDF, Watermark)</td>
                            </tr>
                            <tr>
                                <td className="py-2.5 px-4 font-semibold">Exports &amp; Logs</td>
                                <td className="py-2.5 px-4">.PDF, .ZIP, .XLSX, .CSV, Relativity .DAT, .JSON</td>
                                <td className="py-2.5 px-4">Stamped .PDF output</td>
                                <td className="py-2.5 px-4">Stamped .PDFs &amp; Bates log</td>
                                <td className="py-2.5 px-4">Signed .PDF output (visual e-signature)</td>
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
                    Related Client-Side Document &amp; Legal Tools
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
                            Permanently redact account numbers, IBANs, SSNs, and hidden PDF metadata locally before Bates production.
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
                            Split oversized discovery binders into 500-page volumes or combine exhibits in your browser before stamping.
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
                            Convert contract PDFs into editable Word documents locally when clauses need revision prior to signing.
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
                            Extract financial schedules and tabular exhibits from PDFs into structured spreadsheets without uploads.
                        </p>
                    </Link>

                    <Link
                        href="/finance/invoice-generator"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Client-Side Invoice Generator →
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Generate itemized PDF invoices locally and pair them with tamper-evident signing or watermarking.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}
// END OF FILE: PdfSignerBatesStudioSeo.tsx