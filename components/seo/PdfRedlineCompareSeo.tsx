import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Layers, AlertTriangle, FileDiff, HelpCircle, Cpu } from 'lucide-react';

export interface PdfCompareFaqItem {
    question: string;
    answer: string;
}

export const PDF_COMPARE_FAQS: PdfCompareFaqItem[] = [
    {
        question: 'Are my confidential contracts or financial PDFs uploaded to any server?',
        answer:
            'No. Both PDF files are parsed, aligned, diffed, and exported 100% locally inside your browser memory. Neither file is uploaded to KivaroTools servers.',
    },
    {
        question: 'How does Smart Page Alignment prevent false positives when a cover page is inserted?',
        answer:
            'Naive PDF comparers match Page 1 to Page 1 and Page 2 to Page 2, causing every page after an inserted cover page to flag as 100% changed. KivaroTools runs Needleman-Wunsch sequence alignment over word-shingle similarity so matching pages stay paired accurately.',
    },
    {
        question: 'How does Moved-Clause Detection work?',
        answer:
            'When a legal clause of 5 or more words is relocated to another section or page, the engine cross-matches deleted and inserted blocks using Jaccard similarity (≥72%) and flags them as MOVED instead of noisy separate deletions and additions.',
    },
    {
        question: 'What does the High-Risk Legal & Financial Delta Classifier flag?',
        answer:
            'Every detected change is scanned for modified currency amounts, percentages, deadlines/dates, legal obligation verbs (shall, must, indemnify, liability, terminate), and negation flips (e.g., adding or removing "not"), tagging critical items for immediate counsel review.',
    },
    {
        question: 'What is the difference between Red/Cyan Visual Overlay and the Curtain Slider?',
        answer:
            'Red/Cyan AEC Overlay renders removed pixels in crimson red and added pixels in cyan on a single muted-grayscale sheet with an adjustable tolerance slider, while the Curtain Slider lets you wipe smoothly across Original and Revised pages side by side.',
    },
    {
        question: 'Can I ignore noisy headers, footers, page numbers, or draft watermarks?',
        answer:
            'Yes. Open the Ignore Rules panel to normalize whitespace, ignore letter case or punctuation, strip page-number lines, exclude top/bottom header and footer lines, or enter a custom regular expression.',
    },
    {
        question: 'What export formats are supported for legal and compliance reviews?',
        answer:
            'You can export a standalone printable Redline HTML/Print-to-PDF report, a CWE-1236 formula-safe CSV change log, a native Microsoft Excel (.xlsx) workbook, and a tamper-evident SHA-256 JSON Comparison Audit Certificate.',
    },
    {
        question: 'Are password-encrypted or image-only scanned PDFs supported?',
        answer:
            'Password-encrypted PDFs (/Encrypt) are explicitly rejected until unlocked so streams can be verified deterministically. Image-only scans without a selectable text layer cannot produce word-level text redlines without prior OCR, though Visual Overlay mode still compares rendered pages.',
    },
    {
        question: 'What are the maximum file size and page count limits?',
        answer:
            'The browser engine enforces a 250 MB per-file safety cap and a 500-page ceiling per document to keep local RAM usage smooth across desktop and mobile devices.',
    },
    {
        question: 'How does this compare to paid desktop tools like Litera Compare, Draftable, or Adobe Acrobat Pro?',
        answer:
            'Enterprise desktop suites require paid licenses or Windows installs, while many free web tools upload sensitive contracts to remote cloud servers. KivaroTools combines zero-upload browser privacy, Myers word redline, moved-clause detection, high-risk delta tagging, visual pixel overlay, and SHA-256 audit exports completely free.',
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
        name: 'How to Compare Two PDF Files Privately in Your Browser',
        description:
            'Step-by-step guide to running a zero-upload legal redline and visual pixel diff between two PDF versions locally.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Load Original (v1) and Revised (v2) PDFs',
                text: 'Drop your baseline and revised PDF files into the dual dropzone—or click one of the three built-in sample PDF pairs.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Configure Noise & Ignore Rules',
                text: 'Optionally enable page-number filtering, header/footer stripping, case/whitespace normalization, or a custom ignore regex.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Inspect Unified Redline, Visual Overlay & Critical Risks',
                text: 'Switch between Unified Redline, Side-by-Side Split, Red/Cyan Visual Overlay, Curtain Slider, and the filterable Change Ledger.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Export Redline Report, Excel Ledger & SHA-256 Certificate',
                text: 'Download the printable Redline HTML report, CWE-1236 safe CSV/XLSX change log, or SHA-256 JSON audit certificate locally.',
            },
        ],
    };

    return (
        <article className="mt-14 w-full min-w-0 max-w-full space-y-10 text-slate-700 dark:text-slate-300">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />

            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <Cpu className="h-5 w-5" />
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        How the Client-Side PDF Redline &amp; Visual Diff Engine Works
                    </h2>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Comparing two PDFs reliably requires solving three distinct problems at once: extracting text cleanly across
                    uncompressed and <code>FlateDecode</code> streams, keeping pages aligned when an appendix or cover sheet is
                    inserted, and separating real contractual risk (such as a modified dollar cap or flipped negation) from
                    harmless formatting noise.
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 pt-2">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <FileDiff className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                            Myers Word Diff + Moved Clauses
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Detects exact word-level insertions, deletions, replacements, and relocated clauses across pages so
                            reordered sections never masquerade as deleted text.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                            Legal &amp; Financial Risk Radar
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Automatically flags modified currency amounts, percentage rates, deadlines, obligation verbs, and
                            negation flips (<code>shall</code> → <code>shall not</code>) as CRITICAL.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                        <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                            Zero-Upload SHA-256 Audit Trail
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Computes cryptographic SHA-256 digests of both input PDFs locally and exports tamper-evident JSON
                            certificates alongside Excel (<code>.xlsx</code>) and CSV change logs.
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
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
                                <span className="text-slate-400 transition-transform group-open:rotate-180">&#9662;</span>
                            </summary>
                            <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 mb-3">
                    <Layers className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        Related Private Document &amp; Legal Utilities
                    </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <Link
                        href="/document/pdf-scrubber"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Statement &amp; PII Scrubber →</div>
                        <p className="mt-1 text-slate-500">Permanently excise IBANs, SSNs &amp; 12 hidden PDF surfaces locally.</p>
                    </Link>
                    <Link
                        href="/document/pdf-signer-bates-stamper"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Signer &amp; Bates Stamper →</div>
                        <p className="mt-1 text-slate-500">Sign contracts, add tiled watermarks &amp; stamp multi-PDF Bates numbers.</p>
                    </Link>
                    <Link
                        href="/document/pdf-merge-split"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF Merge &amp; Split (750 MB) →</div>
                        <p className="mt-1 text-slate-500">Combine exhibit bundles or extract contract pages client-side.</p>
                    </Link>
                    <Link
                        href="/document/pdf-to-word"
                        className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 dark:border-slate-800"
                    >
                        <div className="font-bold text-slate-900 dark:text-white">PDF to Word (.DOCX) Converter →</div>
                        <p className="mt-1 text-slate-500">Convert finalized PDF agreements back to editable Word locally.</p>
                    </Link>
                </div>
            </section>
        </article>
    );
}
