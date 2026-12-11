import React from 'react';
import Link from 'next/link';
import {
    ShieldCheck,
    FileSignature,
    Stamp,
    Hash,
    CheckCircle2,
    AlertTriangle,
    ArrowRight,
    FileSpreadsheet,
    Layers,
} from 'lucide-react';

export interface PdfSignerBatesFaqItem {
    question: string;
    answer: string;
}

export const PDF_SIGNER_BATES_FAQS: PdfSignerBatesFaqItem[] = [
    {
        question: 'Are my PDFs uploaded to a server?',
        answer:
            'No. Signing, watermarking, Bates numbering, and verification all run inside your browser tab using client-side JavaScript. Only your mode preference and typed signer text are saved in localStorage; PDF bytes and signature images never leave your device.',
    },
    {
        question: 'Why is the Download button disabled right after I upload a file?',
        answer:
            'When signing is turned on, the tool blocks export until you enter a Signer Name and add a signature (draw on the pad, type a cursive name, or upload an image). If you only want a watermark or Bates numbers, switch off signing or pick the matching Quick Goal.',
    },
    {
        question: 'Is the Edit-detection seal a legally binding CA/PKI digital signature?',
        answer:
            'No. It writes an ISO 32000-1 /Sig dictionary with a /ByteRange SHA-256 digest so the built-in verifier can catch accidental changes or unsealed re-saves. A deliberate editor can recompute that digest, and it is not backed by an Adobe AATL or eIDAS certificate authority.',
    },
    {
        question: 'When should I use Simple Mode vs. Pro / Legal Mode?',
        answer:
            'Use Simple Mode for everyday tasks: drop a PDF, draw or type your signature, and download. Switch to Pro / Legal Mode when you need multi-file Bates numbering, Exhibit A court stickers, dynamic watermark macros, the 12-rule preflight linter, or .XLSX/.CSV/.DAT logs.',
    },
    {
        question: 'How does Shrink Page 94% (Margin Safe) protect footnotes?',
        answer:
            'It scales each page down to 94% inside its original MediaBox, creating a clean perimeter band for Bates stamps and headers so numbers never collide with existing bottom-margin text. Turning on Bates numbering enables this option automatically.',
    },
    {
        question: 'Can I Bates-number multiple PDFs in one continuous sequence?',
        answer:
            'Yes. Upload multiple PDFs in Pro / Legal Mode, arrange their order with the up/down arrow buttons in the Batch Queue, and set a starting number. If File 1 ends on 000014, File 2 automatically starts at 000015, and all stamped files export together as a ZIP with production logs.',
    },
    {
        question: 'What is the difference between Behind Text and Over Text watermarks?',
        answer:
            'Behind Text (Underlay) draws the watermark underneath the page content so body text stays readable. Over Text (Overlay) places semi-transparent text on top of the page, which is harder to mask out when sharing sensitive drafts.',
    },
    {
        question: 'What are the browser file size and page limits?',
        answer:
            'The client-side engine caps uploads at 50 MB per PDF, 500 pages per file, and 16 MB per inflated page stream to prevent browser tabs from running out of memory. Password-encrypted PDFs must be unlocked before uploading.',
    },
];

function safeJsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function PdfSignerBatesStudioSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: PDF_SIGNER_BATES_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <article className="mt-12 space-y-12 text-slate-700 dark:text-slate-300 leading-relaxed">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
            />

            {/* 1. Plain-language intro & 3-step quick start */}
            <section className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Sign a PDF, add a watermark, or Bates-stamp a batch in your browser
                </h2>
                <p className="text-base text-slate-600 dark:text-slate-300 max-w-3xl">
                    Most people land here to sign a single contract without creating an account or
                    uploading private files to a third-party server. By default, the tool opens in
                    Simple Mode with only signing turned on and no pre-filled legal text. When you
                    need legal production features—continuous multi-file Bates numbering, Exhibit A
                    stickers, dynamic watermarks, or eDiscovery logs—flip the header toggle to Pro /
                    Legal Mode.
                </p>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-5">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
                        Sign a PDF in three steps
                    </h3>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300">
                        <li>
                            Drop a PDF into the upload box (up to 50 MB and 500 pages). Nothing is
                            sent over the network.
                        </li>
                        <li>
                            Enter your <strong>Signer Name</strong>, then draw your signature, type
                            it in <strong>Cursive (Drawn)</strong> style, or upload a photo of a
                            paper signature—the built-in filter strips white paper background
                            automatically.
                        </li>
                        <li>
                            Check the live page preview, choose placement (such as{' '}
                            <strong>Last Page Only</strong> and <strong>Bottom Right</strong>), and
                            click the sticky <strong>Download Signed PDF</strong> button.
                        </li>
                    </ol>
                </div>
            </section>

            {/* 2. What each tool pipeline actually does */}
            <section className="space-y-6">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    What you can do across the four built-in pipelines
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                            <FileSignature className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <h3>Signatures, wet-ink cleanup, and page initials</h3>
                        </div>
                        <p className="text-sm">
                            Draw with a mouse or touchscreen, type a script signature, or upload a
                            PNG/JPG photo of ink on white paper. You can also toggle{' '}
                            <strong>Initial Every Page</strong>, attach a corporate seal, and record
                            an optional <strong>Signing Location</strong>. Exporting is blocked
                            until a name and signature exist so you cannot accidentally send an
                            unsigned file.
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                            <Stamp className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <h3>Diagonal and tiled watermarks with 9 macros</h3>
                        </div>
                        <p className="text-sm">
                            Place a single diagonal stamp or a <strong>Tiled 3×4 Grid</strong>{' '}
                            either behind text (underlay) or over text (overlay). Dynamic tokens
                            like <code className="text-xs">{'{RECIPIENT}'}</code>,{' '}
                            <code className="text-xs">{'{DATE}'}</code>,{' '}
                            <code className="text-xs">{'{BATES}'}</code>, and{' '}
                            <code className="text-xs">{'{SHA256_SHORT}'}</code> resolve per page
                            during export, making data-room leaks easier to trace.
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                            <Hash className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <h3>Continuous multi-PDF Bates numbering</h3>
                        </div>
                        <p className="text-sm">
                            Queue multiple PDFs, reorder them with the up/down arrow buttons in the
                            Batch Queue, and stamp continuous Bates numbers with custom prefixes,
                            suffixes, and 6+ zero-padded digits. Enabling Bates numbering turns on{' '}
                            <strong>Shrink Page 94% (Margin Safe)</strong> by default so stamps sit
                            in a clean border instead of covering footnotes.
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5">
                        <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                            <FileSpreadsheet className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <h3>Preflight linter and eDiscovery production logs</h3>
                        </div>
                        <p className="text-sm">
                            Pro / Legal Mode runs 12 preflight checks (margin overlap, short Bates
                            padding, editable form fields, leaked metadata) and offers one-click
                            safe fixes without inventing signer names. Multi-file runs bundle all
                            PDFs into a ZIP alongside Excel (.XLSX), CSV, and Concordance/Relativity
                            (.DAT) load files.
                        </p>
                    </div>
                </div>
            </section>

            {/* 3. Fictional worked examples */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Three realistic workflows (fictional sample data)
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    All names, emails, and document ranges below are fictional examples that match
                    the tool&apos;s built-in sample presets.
                </p>

                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white">
                            <tr className="border-b border-slate-200 dark:border-slate-800">
                                <th className="py-3 px-4 font-semibold">Scenario</th>
                                <th className="py-3 px-4 font-semibold">Mode &amp; settings</th>
                                <th className="py-3 px-4 font-semibold">Output</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950/40">
                            <tr>
                                <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                                    Single NDA sign-off
                                </td>
                                <td className="py-3 px-4">
                                    Simple Mode, <strong>Sign a PDF</strong> goal, drawn signature
                                    in <strong>Navy Blue</strong>, placed on{' '}
                                    <strong>Last Page Only</strong> / <strong>Bottom Right</strong>.
                                </td>
                                <td className="py-3 px-4">
                                    One signed PDF with an embedded SHA-256 edit-detection digest
                                    and zero extra watermarks or Bates stamps.
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                                    3-PDF discovery production
                                </td>
                                <td className="py-3 px-4">
                                    Pro / Legal Mode, prefix{' '}
                                    <code className="text-xs">DISCOVERY-BATCH-</code>, 6 digits,
                                    start at 101, <strong>Shrink Page 94% (Margin Safe)</strong>{' '}
                                    enabled, 3 files (4 + 3 + 2 pages).
                                </td>
                                <td className="py-3 px-4">
                                    Continuous stamps{' '}
                                    <code className="text-xs">DISCOVERY-BATCH-000101</code> through{' '}
                                    <code className="text-xs">000109</code> in one ZIP with .XLSX,
                                    .CSV, and .DAT production logs.
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                                    Confidential data-room draft
                                </td>
                                <td className="py-3 px-4">
                                    Pro / Legal Mode, recipient{' '}
                                    <code className="text-xs">Example Review Team</code>,{' '}
                                    <strong>Tiled 3×4 Grid</strong> underlay with{' '}
                                    <code className="text-xs">{'{RECIPIENT}'}</code> and{' '}
                                    <code className="text-xs">{'{DATE}'}</code> macros.
                                </td>
                                <td className="py-3 px-4">
                                    Readable PDF with recipient-stamped underlay across every page
                                    and stripped draft author metadata.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 4. Limits and what this tool does NOT do */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Limits and what this tool does not do
                </h2>
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-5 space-y-3 text-sm">
                    <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-2">
                            <p className="font-semibold text-slate-900 dark:text-white">
                                Read this before using the Edit-detection seal for high-stakes
                                filings
                            </p>
                            <p>
                                The built-in verifier checks whether the PDF&apos;s{' '}
                                <code className="text-xs">/ByteRange</code> bytes still match the
                                embedded SHA-256 digest. That reliably catches accidental saves or
                                unsealed edits, but{' '}
                                <strong>
                                    a deliberate editor can modify the PDF and recompute the digest
                                </strong>
                                . Because no third-party Certificate Authority (Adobe AATL / eIDAS
                                QES) or RFC 3161 timestamp server signs the file, do not treat this
                                seal as a qualified cryptographic signature for court filings,
                                notarizations, or regulated financial contracts.
                            </p>
                        </div>
                    </div>
                </div>

                <ul className="list-disc list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <li>
                        <strong>File caps:</strong> 50 MB max per PDF, 500 pages max per file, and
                        16 MB max per decompressed page stream to keep browser memory stable.
                    </li>
                    <li>
                        <strong>Encrypted PDFs:</strong> Password-protected files cannot be parsed
                        in the browser until unlocked.
                    </li>
                    <li>
                        <strong>Scanned text OCR:</strong> Watermarks and Bates stamps apply
                        cleanly to scanned PDFs, but the tool does not run OCR to create searchable
                        text layers.
                    </li>
                </ul>
            </section>

            {/* 5. Comparison table with direct official links */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    How it compares to Sejda, Adobe Acrobat, PDF24, and Smallpdf
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    Pricing changes by region and promotion, so this table compares processing
                    models and feature scope with links to each vendor&apos;s official page
                    (reviewed December 11, 2026).
                </p>

                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white">
                            <tr className="border-b border-slate-200 dark:border-slate-800">
                                <th className="py-3 px-4 font-semibold">Tool</th>
                                <th className="py-3 px-4 font-semibold">Processing &amp; privacy</th>
                                <th className="py-3 px-4 font-semibold">Pricing model</th>
                                <th className="py-3 px-4 font-semibold">Sign + Watermark + Bates</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950/40">
                            <tr>
                                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                    KivaroTools (this page)
                                </td>
                                <td className="py-3 px-4">
                                    Browser-only; no server upload (50 MB / 500 pages cap)
                                </td>
                                <td className="py-3 px-4">Free, no account</td>
                                <td className="py-3 px-4">
                                    All three in one pass + multi-file ZIP &amp; .XLSX/.CSV/.DAT
                                    logs; no CA/PKI cert
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium">
                                    <a
                                        href="https://www.sejda.com/bates-numbering-pdf"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 dark:text-indigo-400 underline hover:no-underline"
                                    >
                                        Sejda
                                    </a>
                                </td>
                                <td className="py-3 px-4">
                                    Cloud upload, auto-deleted after 2 hours (Desktop app for
                                    offline)
                                </td>
                                <td className="py-3 px-4">
                                    Freemium (free: 200 pages / 50 MB, 3 tasks/hr, 1 file/task)
                                </td>
                                <td className="py-3 px-4">
                                    Separate tools for Fill &amp; Sign, Watermark, and Bates
                                    numbering
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium">
                                    <a
                                        href="https://www.adobe.com/acrobat/plans.html"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 dark:text-indigo-400 underline hover:no-underline"
                                    >
                                        Adobe Acrobat
                                    </a>
                                </td>
                                <td className="py-3 px-4">
                                    Desktop app (local) + Adobe Document Cloud options
                                </td>
                                <td className="py-3 px-4">
                                    Paid subscription (Bates numbering requires Acrobat Pro, not
                                    Standard)
                                </td>
                                <td className="py-3 px-4">
                                    Full suite including CA/PKI certificate signatures, redaction,
                                    and Bates
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium">
                                    <a
                                        href="https://tools.pdf24.org/en/sign-pdf"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 dark:text-indigo-400 underline hover:no-underline"
                                    >
                                        PDF24 Tools
                                    </a>
                                </td>
                                <td className="py-3 px-4">
                                    Servers in Germany, deleted after 1 hour; local .p12/.pfx key
                                    option in browser
                                </td>
                                <td className="py-3 px-4">Free (ad-supported), no signup</td>
                                <td className="py-3 px-4">
                                    Separate tools for Sign PDF, Watermark, and Page Numbers;
                                    supports own .p12/.pfx certs
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 px-4 font-medium">
                                    <a
                                        href="https://smallpdf.com/sign-pdf"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-600 dark:text-indigo-400 underline hover:no-underline"
                                    >
                                        Smallpdf
                                    </a>
                                </td>
                                <td className="py-3 px-4">
                                    Cloud TLS servers, auto-deleted after 1 hour unless saved
                                </td>
                                <td className="py-3 px-4">
                                    Freemium (free browser signing; Pro for unlimited access)
                                </td>
                                <td className="py-3 px-4">
                                    Separate tools for Sign, Watermark, and Number Pages; no
                                    eDiscovery .DAT export
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 6. Technical details (collapsible for power users so beginners aren't overwhelmed) */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Technical details (for developers and legal ops)
                </h2>

                <div className="space-y-3">
                    <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                        <summary className="cursor-pointer font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            How the local /ByteRange SHA-256 edit-detection seal is structured
                        </summary>
                        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                            After <code className="text-xs">pdf-lib</code> writes the stamped PDF,
                            engine <code className="text-xs">v5.5.0-enterprise</code> appends an
                            incremental update containing an ISO 32000-1{' '}
                            <code className="text-xs">/Type /Sig</code> dictionary with{' '}
                            <code className="text-xs">/SubFilter /Kivaro.SHA256.IntegritySeal</code>{' '}
                            and exact byte offsets in <code className="text-xs">/ByteRange</code>.
                            The first 64 hex characters in{' '}
                            <code className="text-xs">/Contents</code> hold the SHA-256 digest of
                            the signed byte slices, followed by a per-session keyed digest generated
                            with <code className="text-xs">crypto.getRandomValues</code>. The
                            built-in verifier recomputes and compares the 64-char SHA-256 digest
                            against the file&apos;s <code className="text-xs">/ByteRange</code>{' '}
                            bytes to flag accidental or unsealed edits.
                        </p>
                    </details>

                    <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                        <summary className="cursor-pointer font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            Wet-ink background removal &amp; spreadsheet formula safety
                        </summary>
                        <ul className="mt-3 list-disc list-inside space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                            <li>
                                <strong>Wet-ink alpha filter:</strong> Computes pixel luminance
                                via <code className="text-xs">0.299R + 0.587G + 0.114B</code> and
                                sets pixels with <code className="text-xs">L &ge; 228</code> to
                                transparent so scanned pen signatures sit cleanly over contract
                                lines.
                            </li>
                            <li>
                                <strong>Bates padding &amp; CWE-1236 export safety:</strong>{' '}
                                Preflight rule <code className="text-xs">PDF-BATES-002</code> warns
                                when zero-padding is under 6 digits (which breaks alphabetical
                                sorting in eDiscovery platforms). Exported .XLSX, .CSV, and .DAT
                                cells are sanitized against spreadsheet formula injection
                                (CWE-1236).
                            </li>
                        </ul>
                    </details>
                </div>
            </section>

            {/* 7. Concise FAQs */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Frequently asked questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    {PDF_SIGNER_BATES_FAQS.map((faq) => (
                        <div key={faq.question} className="p-5 space-y-1.5">
                            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                                {faq.question}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* 8. Related Document Tools */}
            <section className="space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Related browser-based document tools
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                        {
                            href: '/document/pdf-scrubber',
                            name: 'PDF Metadata Scrubber',
                            desc: 'Strip hidden author, XMP, and revision metadata before sharing.',
                        },
                        {
                            href: '/document/pdf-merge-split',
                            name: 'PDF Merge & Split',
                            desc: 'Combine or extract pages locally before running a Bates batch.',
                        },
                        {
                            href: '/document/compress-pdf',
                            name: 'Compress PDF',
                            desc: 'Reduce PDF file size to fit under email or court portal limits.',
                        },
                        {
                            href: '/document/pdf-to-word',
                            name: 'PDF to Word',
                            desc: 'Convert PDFs into editable DOCX drafts before final signing.',
                        },
                        {
                            href: '/document/image-to-pdf',
                            name: 'Image to PDF',
                            desc: 'Turn scanned exhibit photos into a multi-page PDF.',
                        },
                        {
                            href: '/document/pdf-to-excel',
                            name: 'PDF to Excel',
                            desc: 'Extract tabular schedules from PDFs into spreadsheets.',
                        },
                    ].map((tool) => (
                        <Link
                            key={tool.href}
                            href={tool.href}
                            className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors"
                        >
                            <div className="flex items-center justify-between gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                                <span>{tool.name}</span>
                                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors shrink-0" />
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                {tool.desc}
                            </p>
                        </Link>
                    ))}
                </div>
            </section>

            {/* 9. Maintainer & Changelog (E-E-A-T) */}
            <footer className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        Maintained by Muhammad Ahmad (KivaroTools)
                    </span>
                    <span>Last reviewed: December 11, 2026 &middot; Engine v5.5.0-enterprise</span>
                </div>
                <p>
                    <strong>Recent updates:</strong> Switched default startup to Simple Mode
                    (sign-only, neutral defaults), added the unsigned-download guard, clarified
                    Edit-detection seal limits vs. CA/PKI certificates, unified the wet-ink
                    luminance threshold at 228, and enabled 94% safe margins automatically when
                    Bates numbering is toggled on.
                </p>
            </footer>
        </article>
    );
}
// END OF FILE: PdfSignerBatesStudioSeo.tsx