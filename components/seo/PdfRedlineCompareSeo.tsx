import React from 'react';
import Link from 'next/link';
import {
    ShieldCheck,
    Layers,
    AlertTriangle,
    FileDiff,
    HelpCircle,
    Cpu,
    CheckCircle2,
    BookOpen,
    Scale,
    Lightbulb,
    Gauge,
} from 'lucide-react';

export interface PdfCompareFaqItem {
    question: string;
    answer: string;
}

export const PDF_COMPARE_FAQS: PdfCompareFaqItem[] = [
    {
        question: 'Are my confidential contracts or financial PDFs uploaded to any server?',
        answer:
            'No. Both PDF files are parsed, aligned, diffed, rasterized, and exported 100% locally inside your browser memory. Neither file is uploaded to KivaroTools servers.',
    },
    {
        question: 'How does Smart Page Alignment prevent false positives when a cover page is inserted?',
        answer:
            'Naive comparers match Page 1 to Page 1 and Page 2 to Page 2, causing every page after an inserted cover sheet to flag as changed. This engine runs Needleman-Wunsch sequence alignment over Unicode word-similarity scores so matching pages stay paired accurately.',
    },
    {
        question: 'How does Moved-Clause Detection work across pages?',
        answer:
            'When a clause of 5 or more words is relocated to another section or page, the engine cross-matches deleted and inserted blocks using Jaccard similarity (≥72%) and marks them as MOVED in indigo across both the origin and destination pages in Side-by-Side view instead of noisy separate deletions and additions.',
    },
    {
        question: 'What does the High-Risk Legal & Financial Delta Classifier flag?',
        answer:
            'Every detected change is scanned for modified currency amounts, percentage rates, deadlines and dates, legal obligation verbs (shall, must, indemnify, liability, terminate), and negation flips—including equal-count repositioned negations—tagging high-impact edits as CRITICAL for immediate review.',
    },
    {
        question: 'What is the difference between Visual Overlay and the Curtain Slider?',
        answer:
            'Visual Overlay combines both pages onto one muted-grayscale sheet using either Red / Cyan AEC Overlay (removed pixels in red, added pixels in cyan) or Difference Heatmap, with adjustable pixel Tolerance (5–80), Highlight Diff Zones boxes, zoom controls (1×, 1.25×, 1.75×), and one-click Download Diff PNG. Curtain Slider lets you wipe horizontally between Original (Left) and Revised (Right).',
    },
    {
        question: 'Can I ignore noisy headers, footers, page numbers, or draft watermarks?',
        answer:
            'Yes. Open Ignore Rules to normalize whitespace, ignore letter case or punctuation, strip page-number lines, remove top and bottom header/footer lines, or enter a Custom Ignore Regex (debounced and protected by a 200-character and nested-quantifier ReDoS guard).',
    },
    {
        question: 'What export formats are supported for legal, finance, and design reviews?',
        answer:
            'You can copy a plain-text summary (Copy Summary) or download a printable Redline HTML report, a CWE-1236 formula-safe CSV change log, a native Microsoft Excel (.xlsx) workbook with XML 1.0 control-character sanitization, a SHA-256 Cert JSON audit certificate, and a visual diff PNG (Download Diff PNG in Visual Overlay).',
    },
    {
        question: 'Are password-encrypted, non-Latin, or image-only scanned PDFs supported?',
        answer:
            'Non-Latin scripts—including Arabic, Urdu, Cyrillic, Greek, and unspaced Chinese/Japanese text—are supported via Unicode tokenization and CJK character bigrams. Password-encrypted PDFs (/Encrypt dictionary) are rejected until unlocked so streams can be verified deterministically. Image-only scans without a selectable text layer require prior OCR for word-level redlines, though Visual Overlay and Curtain Slider still compare rendered pages pixel-for-pixel.',
    },
    {
        question: 'What are the maximum file size and page count limits?',
        answer:
            'The browser engine enforces a 250 MB per-file safety cap and a 500-page ceiling per document. On ultra-long pages where the line-diff matrix would exceed 250,000 cells, the engine automatically switches to an O(m + n) hash-anchored greedy alignment to prevent browser freezes.',
    },
    {
        question: 'Can I compare two PDF files on a phone or without installing desktop software?',
        answer:
            'Yes. The studio runs directly in modern desktop and mobile browsers with touch-friendly controls, no sign-up, and no desktop installation required—unlike online tools that block small screens or require paid desktop plans for local processing.',
    },
];

interface ComparisonStep {
    position: number;
    name: string;
    text: string;
}

const HOW_TO_STEPS: ComparisonStep[] = [
    {
        position: 1,
        name: 'Load Original (v1) and Revised (v2) PDFs',
        text: 'Drop your baseline and revised PDF files into the dual dropzone—or load one of the three built-in sample PDF pairs. Use Swap v1 / v2 at any time if you uploaded the versions in reverse order.',
    },
    {
        position: 2,
        name: 'Configure Ignore Rules',
        text: 'Open Ignore Rules to normalize whitespace, ignore letter case or punctuation, strip page numbers or header/footer lines, or apply a Custom Ignore Regex for recurring draft stamps.',
    },
    {
        position: 3,
        name: 'Inspect Redlines, Highlighted Side-by-Side & Visual Diffs',
        text: 'Switch between Unified Redline, Side-by-Side (with optional Sync Scroll), Visual Overlay, Curtain Slider, and Change Ledger & Meta. Step through changes with Prev / Next or keyboard shortcuts (J, K, and F8).',
    },
    {
        position: 4,
        name: 'Export Reports, Spreadsheets, Visual PNG & SHA-256 Cert',
        text: 'Use Copy Summary or download Redline HTML, CSV, Excel (.xlsx), SHA-256 Cert, or Download Diff PNG (inside Visual Overlay) directly from your browser.',
    },
];

export default function PdfRedlineCompareSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: PDF_COMPARE_FAQS.map((faq) => ({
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
        name: 'How to Compare Two PDF Files Locally in Your Browser',
        description:
            'Step-by-step workflow to run a zero-upload PDF redline comparison, highlighted side-by-side diff, and visual pixel overlay directly in your browser.',
        step: HOW_TO_STEPS.map((s) => ({
            '@type': 'HowToStep',
            position: s.position,
            name: s.name,
            text: s.text,
        })),
    };

    return (
        <article className="mt-14 w-full min-w-0 max-w-full space-y-10 text-slate-700 dark:text-slate-300">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />

            {/* Intro & How to Use */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        How to Compare Two PDF Files Locally in 4 Steps
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Compare two PDF versions side-by-side, as a unified legal blackline, or pixel-by-pixel without uploading
                    confidential contracts, financial reports, or technical drawings to an external server. Everything runs in
                    browser memory on desktop and mobile, producing word-level redlines, critical risk tags, visual diff overlays,
                    and verifiable SHA-256 audit exports.
                </p>
                <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-1">
                    {HOW_TO_STEPS.map((step) => (
                        <li
                            key={step.position}
                            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                            <div className="flex items-center gap-2">
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                    {step.position}
                                </span>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{step.name}</h3>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            {/* Core Capabilities & View Modes */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <FileDiff className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Five Comparison Views &amp; Enterprise Export Formats
                    </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Unified Redline &amp; Highlighted Side-by-Side
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <strong>Unified Redline</strong> merges every edit into a single blackline feed with struck-through
                            deletions and green insertions. <strong>Side-by-Side</strong> aligns Original (v1) and Revised (v2)
                            lines with inline word highlights, color-coded change bars, cross-page moved-clause indigo markers,
                            and a <strong>Sync Scroll</strong> toggle. Use <strong>Prev</strong> / <strong>Next</strong> or{' '}
                            <code>J</code>, <code>K</code>, and <code>F8</code> to jump across changes and pages automatically.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Visual Overlay &amp; Interactive Curtain Slider
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <strong>Visual Overlay</strong> renders pages via PDF.js and compares pixels using{' '}
                            <strong>Red / Cyan AEC Overlay</strong> or <strong>Difference Heatmap</strong>, with zoom presets
                            (<code>1×</code>, <code>1.25×</code>, <code>1.75×</code>), pixel <strong>Tolerance</strong> (5–80),{' '}
                            <strong>Highlight Diff Zones</strong> bounding boxes, and <strong>Download Diff PNG</strong>.{' '}
                            <strong>Curtain Slider</strong> wipes cleanly from 0% to 100% between rendered pages.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            High-Risk Legal &amp; Financial Delta Radar
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Every change is classified as <code>CRITICAL</code>, <code>MODERATE</code>, or <code>MINOR</code>.
                            Modified currency figures, percentage rates, dates/deadlines, legal obligation verbs (
                            <code>shall</code>, <code>must</code>, <code>indemnify</code>, <code>liability</code>), and negation
                            flips—including equal-count repositioned negations—are tagged automatically so material edits stand out.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Change Ledger, Metadata Diff &amp; Audit Exports
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <strong>Change Ledger &amp; Meta</strong> filters changes by type or severity, searches keywords, and
                            compares PDF metadata (Title, Author, Creator, PDF version, <code>%%EOF</code> incremental revision
                            count, and SHA-256 digests). Export via <strong>Copy Summary</strong>, <strong>Redline HTML</strong>,{' '}
                            <strong>CSV</strong>, <strong>Excel (.xlsx)</strong>, or <strong>SHA-256 Cert</strong>.
                        </p>
                    </div>
                </div>
            </section>

            {/* Worked Examples (Clearly Labeled Fictional Samples) */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Worked Examples Using Built-In Fictional Sample Pairs
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    You can inspect every feature immediately without uploading a file by clicking one of the three fictional
                    sample PDF pairs generated locally in the top bar:
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Sample 1: SaaS MSA Contract Redline
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Fictional 2-page agreement comparing v1.0 against v2.1. Demonstrates a currency jump ($120,000 to
                            $145,000), SLA drop (99.9% to 99.5%), a <code>CRITICAL</code> negation flip on IP indemnification,
                            and a Governing Law clause relocated from Page 1 to Page 2.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Sample 2: Q3 vs. Q4 Financial Report (Page Shift)
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Fictional quarterly summary where v2 inserts a new executive cover page ahead of the financial
                            statement. Needleman-Wunsch alignment pairs Original Page 1 directly with Revised Page 2 instead of
                            flagging the entire report as rewritten.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Sample 3: Commercial Lease Amendment
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Fictional office lease amendment illustrating a rent increase (GBP 8,500 to GBP 9,250), a break-clause
                            deadline shift (31 Dec 2026 to 30 Jun 2027), a new service charge cap, and a relocated subletting
                            clause flagged as <code>MOVED</code>.
                        </p>
                    </div>
                </div>
            </section>

            {/* Privacy & Architecture */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <Cpu className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Privacy Architecture &amp; How the Local Engine Works
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Both PDFs stay strictly inside your browser tab with zero network requests during parsing, comparison, or
                    export. The engine uses <code>pdfjs-dist</code> (handling CIDFont and ToUnicode CMap tables plus real canvas
                    pixel rasterization) with an automatic zero-dependency ISO 32000-1 PDF 1.7 fallback parser for uncompressed
                    and <code>FlateDecode</code> streams.
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 pt-1">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Zero-Copy SHA-256 Hashing</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Computes RFC 6234 SHA-256 digests directly over the input byte buffer without cloning large files in
                            RAM, embedding both hashes in the downloadable JSON audit certificate.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <FileDiff className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Unicode &amp; CJK Similarity</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Tokenizes Unicode letters and numbers across Latin, Arabic, Urdu, Cyrillic, and Greek scripts, and
                            applies surrogate-pair-safe character bigrams for unspaced Chinese and Japanese text.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Hardened Exports &amp; Regex</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Neutralizes spreadsheet formula prefixes (CWE-1236) in CSV and Excel exports, strips XML 1.0 illegal
                            control bytes from <code>.xlsx</code> cells, escapes HTML entities, and blocks ReDoS nested quantifiers.
                        </p>
                    </div>
                </div>
            </section>

            {/* Performance, Limits & Honest Caveats */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                    <Gauge className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Performance, Safety Caps &amp; Honest Limitations
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Because comparison runs entirely on your device, actual processing speed depends on your browser engine, CPU,
                    and available RAM—especially when rasterizing high-resolution visual overlays on long documents.
                </p>
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <li className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                        <strong className="text-slate-900 dark:text-white">File &amp; Page Caps:</strong> Enforces a{' '}
                        <code>250 MB</code> per-file limit and a <code>500</code>-page ceiling per document so browser memory
                        remains stable.
                    </li>
                    <li className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                        <strong className="text-slate-900 dark:text-white">Ultra-Long Pages:</strong> When a single page pair
                        exceeds <code>250,000</code> line-diff cells (or <code>160,000</code> word-diff cells), the engine falls
                        back to a linear hash-anchored alignment to avoid tab freezes.
                    </li>
                    <li className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                        <strong className="text-slate-900 dark:text-white">Encrypted &amp; Scanned PDFs:</strong> Password-locked
                        PDFs (<code>/Encrypt</code> dictionary) must be unlocked first. Image-only scans without a text layer
                        require external OCR for text redlining, though Visual Overlay still compares rendered pixels.
                    </li>
                    <li className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                        <strong className="text-slate-900 dark:text-white">Format Scope &amp; Regex Guard:</strong> Compares{' '}
                        <code>.pdf</code> files only (convert Word or Excel files to PDF first). <strong>Custom Ignore Regex</strong>{' '}
                        patterns are capped at 200 characters and nested quantifiers are rejected safely.
                    </li>
                </ul>
            </section>

            {/* Tips & Common Mistakes */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <Lightbulb className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Tips for Cleaner Comparisons &amp; Common Mistakes
                    </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Strip Recurring Headers, Footers &amp; Stamps
                        </h3>
                        <p>
                            If every page shows a minor diff because a date stamp or Bates footer changed, open{' '}
                            <strong>Ignore Rules</strong>, turn on <strong>Strip Header / Footer Lines</strong> or{' '}
                            <strong>Ignore Page Numbers</strong>, or add a targeted pattern in <strong>Custom Ignore Regex</strong>.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40 space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Use Visual Overlay When Text Looks Identical
                        </h3>
                        <p>
                            Text redlines inspect words—not logo swaps, signature blocks, shifted margins, or chart edits. Switch
                            to <strong>Visual Overlay</strong> or <strong>Curtain Slider</strong> and adjust{' '}
                            <strong>Tolerance</strong> (5–80) to filter out minor font anti-aliasing while catching layout shifts.
                        </p>
                    </div>
                </div>
            </section>

            {/* Neutral Competitor Comparison Table */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <Scale className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        How KivaroTools Compares to Other PDF Comparison Tools
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Different comparison tools make different trade-offs between browser-local privacy, cross-format support,
                    mobile access, and export options. Below is a factual breakdown of publicly documented capabilities:
                </p>
                <div className="w-full overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[760px] w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Criteria</th>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">KivaroTools</th>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Draftable Online</th>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">Diffchecker Web</th>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">PDF24 Compare</th>
                                <th className="p-3 border-b border-slate-200 dark:border-slate-700">iLovePDF Compare</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Pricing &amp; Sign-Up</td>
                                <td className="p-3">Free, no sign-up</td>
                                <td className="p-3">Free online (no sign-up); Compare Basic desktop US$129/user/yr</td>
                                <td className="p-3">Free web compare (no sign-up); PDF export limited without Pro</td>
                                <td className="p-3">Free (ad-supported), no registration</td>
                                <td className="p-3">Free web tier; account &amp; paid plans available</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Processing Location</td>
                                <td className="p-3">100% browser-local (zero uploads)</td>
                                <td className="p-3">Online tool uploads to servers; local requires Desktop</td>
                                <td className="p-3">PDF in browser; web Word/PPTX sent to conversion service</td>
                                <td className="p-3">Browser-local (uploaded only if emailed or saved to cloud)</td>
                                <td className="p-3">Server-side upload</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Supported Formats</td>
                                <td className="p-3">PDF (.pdf)</td>
                                <td className="p-3">PDF, Word, Excel, PowerPoint, plain text</td>
                                <td className="p-3">PDF, .doc, .docx, .pptx (cross-format)</td>
                                <td className="p-3">PDF (.pdf)</td>
                                <td className="p-3">PDF (.pdf)</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Comparison Views</td>
                                <td className="p-3">Unified Redline, Highlighted Side-by-Side, Visual Overlay, Curtain Slider, Change Ledger</td>
                                <td className="p-3">Side-by-Side synced scroll, Single Page Redline, Change List</td>
                                <td className="p-3">Rich text, Plain text, Image, OCR text (Redline Desktop-only)</td>
                                <td className="p-3">Side-by-Side, Overlay, Slider</td>
                                <td className="p-3">Semantic Text, Content Overlay, Scroll sync</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Exports</td>
                                <td className="p-3">Redline HTML, CSV, Excel (.xlsx), SHA-256 Cert, Diff PNG</td>
                                <td className="p-3">Export to PDF</td>
                                <td className="p-3">PDF export (free to try / unlimited on Pro)</td>
                                <td className="p-3">Not itemized on tool page</td>
                                <td className="p-3">Change report</td>
                            </tr>
                            <tr>
                                <td className="p-3 font-semibold text-slate-900 dark:text-white">Mobile Browser</td>
                                <td className="p-3">Responsive mobile &amp; desktop UI</td>
                                <td className="p-3">Blocked on small screens (requires tablet/desktop)</td>
                                <td className="p-3">Responsive web UI</td>
                                <td className="p-3">Responsive web UI</td>
                                <td className="p-3">Responsive web UI</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Frequently Asked Questions */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Frequently Asked Questions
                    </h2>
                </div>
                <div className="space-y-3">
                    {PDF_COMPARE_FAQS.map((faq, idx) => (
                        <details
                            key={idx}
                            className="group rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/50"
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                <span>{faq.question}</span>
                                <span className="text-slate-500 dark:text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true">
                                    &#9662;
                                </span>
                            </summary>
                            <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                {faq.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            {/* Related Private Document & Legal Tools (5 Verified Internal Links) */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 mb-3">
                    <Layers className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        Related Private Document &amp; Legal Tools
                    </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Statement &amp; PII Scrubber →</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Redact sensitive PII and hidden metadata surfaces locally before sharing.
                        </p>
                    </Link>
                    <Link
                        href="/document/pdf-signer-bates-stamper"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Signer &amp; Bates Stamper →</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Sign contracts, add tiled watermarks, and stamp sequential Bates numbers.
                        </p>
                    </Link>
                    <Link
                        href="/document/pdf-merge-split"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Merge &amp; Split Tool →</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Combine exhibit bundles or extract contract pages directly in your browser.
                        </p>
                    </Link>
                    <Link
                        href="/document/pdf-to-word"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF to Word (.DOCX) Converter →</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Convert finalized PDF agreements back to editable Word documents locally.
                        </p>
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF to Excel &amp; CSV Converter →</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Extract structured financial tables from PDF reports into clean spreadsheets.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}
// END OF FILE: PdfRedlineCompareSeo.tsx