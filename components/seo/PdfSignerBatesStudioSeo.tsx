import Link from 'next/link';

/**
 * On-page content for /document/pdf-signer-bates-stamper
 *
 * PUBLISH ONLY AFTER the fix list (F1-F9 in the fix prompt) has passed verification.
 * Several statements below describe the fixed behavior: object-stream PDFs, rotated
 * pages, no silent fallback, character warnings, signature aspect ratio.
 *
 * Update LAST_REVIEWED on every real review. Competitor facts were checked on the
 * date in COMPETITOR_CHECKED and should be re-checked before each republish.
 */
const LAST_REVIEWED = 'December 14, 2026';
const COMPETITOR_CHECKED = 'December 14, 2026';

export interface PdfSignerBatesFaqItem {
  question: string;
  answer: string;
}

export const PDF_SIGNER_BATES_FAQS: PdfSignerBatesFaqItem[] = [
  {
    question: 'Can I sign a PDF without uploading it or creating an account?',
    answer:
      'Yes. Signing, watermarking and Bates numbering all run inside your browser tab. There is no account, and the tool does not send your PDF to a server. If you want proof, open your browser’s developer tools, switch to the Network tab and run a job: you will not see your file leave the page.',
  },
  {
    question: 'Is the signature legally binding?',
    answer:
      'Whether a visual electronic signature is enough depends on the document type and where you are. Many everyday agreements accept one, while some documents need a certificate-based signature or a notary. This tool is not legal advice. What it gives you is a visible signature block, a timestamp and a SHA-256 audit trail that you can show alongside the signed file.',
  },
  {
    question: 'Is this a certificate-based digital signature like Adobe Sign or DocuSign?',
    answer:
      'No. The tool adds a visible signature and a SHA-256 integrity seal, not a signature issued by a certificate authority. PDF readers will not list it in their signature panel (Poppler’s pdfsig, for example, reports no signatures). Use the Verify tab in this tool to check whether a sealed file has been changed since export. If a counterparty requires a PKCS#7 or qualified signature, sign with a service that issues one.',
  },
  {
    question: 'What does the integrity seal actually prove?',
    answer:
      'It records a SHA-256 hash of the PDF bytes that were sealed, plus the byte ranges it covers. If anyone changes those bytes afterwards, or appends data after the seal, the Verify tab reports the file as modified. It cannot prove who signed, because anyone can run the tool, and it cannot detect changes made before the seal was applied.',
  },
  {
    question: 'How does Bates numbering work across several PDFs?',
    answer:
      'You set a prefix, an optional suffix, a start number and the number of digits. The counter continues from one file to the next in the order shown, so three 3-page files starting at 101 with six digits are numbered 000101 to 000109. If you skip the cover page, that page is left unnumbered and the count starts on page 2.',
  },
  {
    question: 'Will the Bates number cover text near the bottom of my page?',
    answer:
      'It can on a full page. Turn on the 94% safe-margin option and the tool scales each page’s content down slightly and centers it, which leaves a clear band around the page for the stamp. The preflight check also warns you when stamps are on without that margin.',
  },
  {
    question: 'What characters can I use in names and stamps?',
    answer:
      'Typed names, watermark text and footers use the standard PDF Latin font set, which covers English and most Western European languages. Characters outside that set, such as Arabic, Urdu, Cyrillic, Greek or CJK, cannot be typed into a stamp. The tool warns you before export. For a name in another script, use the Draw or Upload signature option instead.',
  },
  {
    question: 'What happens to form fields and document properties?',
    answer:
      'Two options are on by default and you can switch them off: flatten form fields, which turns fillable fields into fixed content, and scrub document info, which clears the Title, Author and Subject fields. Flattening cannot be undone in the exported file, so keep your original.',
  },
  {
    question: 'Which files are not supported?',
    answer:
      'Password-protected PDFs are rejected, because the tool cannot stamp what it cannot open. Remove the password first. Files over 50 MB are rejected, and a batch is limited to 500 pages in total. Scanned PDFs work as images, but there is no text recognition.',
  },
  {
    question: 'What do I get when I export?',
    answer:
      'The stamped PDF, or a ZIP when you process several files. For Bates work you can also export an index as XLSX or CSV, a Concordance-style .DAT load file with standard delimiters, and a JSON audit record. Spreadsheet exports neutralize cells that start with formula characters.',
  },
  {
    question: 'Does it keep my original pages exactly as they are?',
    answer:
      'The tool draws on top of your own pages instead of rebuilding them, so your fonts, images and layout stay intact. The exceptions are the options you choose: the 94% scale-down, flattening form fields and clearing document properties. If a stamp cannot be applied to a page, the export stops with an error instead of giving you a different file.',
  },
  {
    question: 'What does the tool save on my device?',
    answer:
      'Only your mode choice, and your saved profile if you click Save profile. A profile holds typed settings such as signer name, email, role, Bates prefix and similar fields. Nothing is stored unless you save it, and your PDF files are never stored.',
  },
];

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const QUICK_STEPS = [
  {
    title: 'Add your PDF',
    body: 'Drop one or more files into the page. The sample document button loads a safe test file if you only want to look around.',
  },
  {
    title: 'Pick what to apply',
    body: 'Simple Mode opens with signing only. Switch to Pro / Legal Mode to add a watermark, Bates numbers, an exhibit sticker or an audit page.',
  },
  {
    title: 'Check, then export',
    body: 'Review the preflight warnings, apply any one-click fix you agree with, and download the PDF or the batch ZIP.',
  },
];

const FEATURE_BLOCKS = [
  {
    title: 'Signing',
    body: 'Draw with a mouse or finger, type a name, upload a photo of a handwritten signature, or use a corporate seal. A photo’s white background is removed automatically. You choose first page, last page or every page, and can add initials on every page. The signature block carries the signer, timestamp and a short document hash, and sits at the bottom right of the page.',
  },
  {
    title: 'Watermarks',
    body: 'Choose a single centered mark, a top banner or a repeating diagonal grid, and place it behind your text or on top of it. Text can use nine macros that fill in per page, listed below. Opacity and size are adjustable, and the preflight check warns when a foreground mark is dark enough to hide text.',
  },
  {
    title: 'Bates numbering',
    body: 'Prefix, suffix, start number, zero padding, six positions, color and size. Numbers run on across every file in the batch. Add a confidentiality footer, an exhibit sticker on page 1, or leave the cover page unnumbered.',
  },
  {
    title: 'Logs and audit trail',
    body: 'Every run can produce an index of file, page and assigned number, an audit certificate page, and machine-readable exports for review platforms. The index is built from the same numbers that were stamped.',
  },
];

const MACROS: { token: string; meaning: string }[] = [
  { token: '{{PAGE}}', meaning: 'Current page number' },
  { token: '{{TOTAL_PAGES}}', meaning: 'Pages in the file' },
  { token: '{{BATES}}', meaning: 'Bates number of the page' },
  { token: '{{DATE}}', meaning: 'Run date' },
  { token: '{{TIME}}', meaning: 'Run time' },
  { token: '{{FILE_NAME}}', meaning: 'Name of the file' },
  { token: '{{SIGNER}}', meaning: 'Signer name' },
  { token: '{{RECIPIENT}}', meaning: 'Recipient name you enter' },
  { token: '{{SHA256_8}}', meaning: 'First 8 characters of the file hash' },
];

const EXAMPLES = [
  {
    title: 'Sign a one-page agreement',
    body: 'A freelancer drops in a services agreement, leaves Simple Mode as it opens, draws a signature, sets Last Page Only and downloads. The signed file has a signature block with the date and a short hash on the last page. No other change is made to the document.',
  },
  {
    title: 'Number a discovery production',
    body: 'A paralegal loads three PDFs of three pages each, sets the prefix DISCOVERY-BATCH-, starts at 101 with six digits and turns on 94% safe margins. File 1 runs 000101 to 000103, file 2 runs 000104 to 000106 and file 3 runs 000107 to 000109. The XLSX index lists every page with its number.',
  },
  {
    title: 'Mark a draft for one recipient',
    body: 'A deal team sets the watermark text to CONFIDENTIAL {{RECIPIENT}} {{DATE}}, enters a recipient name and places the mark behind text. Each recipient gets a copy that can be traced back to them. All names and dates in these examples are sample data.',
  },
];

const LINT_GROUPS = [
  {
    title: 'Bates and margins',
    body: 'Warns about stamps without safe margins, too few digits for the batch, and a missing confidentiality footer.',
  },
  {
    title: 'Signature',
    body: 'Warns about a missing signer name, pages without signatures when you chose all pages, form fields left unflattened, and a missing audit page.',
  },
  {
    title: 'Watermark',
    body: 'Warns when opacity is high enough to hide text, when a foreground mark has poor contrast, and when a single mark could be cropped off.',
  },
  {
    title: 'Metadata and exhibits',
    body: 'Warns about author information left in document properties and an empty exhibit sticker label.',
  },
];

const LIMITS = [
  'Files over 50 MB are rejected. A batch holds up to 500 pages in total.',
  'Password-protected PDFs are rejected. Remove the password first.',
  'The signature block has a fixed bottom-right position. You choose which pages, not where on the page.',
  'Stamp text uses the standard Latin font set. Other scripts are flagged before export; use a drawn or uploaded signature for those.',
  'The on-screen preview shows where stamps will go. The export is made from your actual pages.',
  'There is no text recognition for scanned documents.',
  'Very large files are processed in your browser, so time and memory depend on your device. Phones handle small batches best.',
  'The integrity seal is not a certificate-based signature.',
];

export default function PdfSignerBatesStudioSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PDF_SIGNER_BATES_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-6 sm:p-10 rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-10 shadow-sm">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
      />

      {/* 1. Intro and quick start */}
      <section aria-labelledby="pdf-signer-quick-start">
        <h2
          id="pdf-signer-quick-start"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0"
        >
          Sign, watermark or Bates-number a PDF without sending it anywhere
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          This tool puts a signature, a watermark and sequential Bates numbers onto your PDFs
          inside your browser. Your files are not uploaded and you do not need an account. It is
          built for the jobs people usually do with several separate apps: signing a contract,
          marking a draft for one recipient, or numbering a stack of documents for a legal
          production.
        </p>
        <ol className="not-prose grid gap-3 sm:grid-cols-3 pl-0 list-none">
          {QUICK_STEPS.map((step, i) => (
            <li
              key={step.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                {i + 1}. {step.title}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Features */}
      <section aria-labelledby="pdf-signer-features">
        <h2
          id="pdf-signer-features"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          What you can do with it
        </h2>
        <div className="not-prose grid gap-3 sm:grid-cols-2">
          {FEATURE_BLOCKS.map((block) => (
            <div
              key={block.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50"
            >
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-0 mb-1">
                {block.title}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                {block.body}
              </p>
            </div>
          ))}
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Watermark macros
        </h3>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          Type any of these into the watermark, header or footer text. The tool replaces each one
          on every page.
        </p>
        <div className="not-prose overflow-x-auto">
          <table className="min-w-[420px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
              <tr>
                <th scope="col" className="p-2.5 font-semibold">Macro</th>
                <th scope="col" className="p-2.5 font-semibold">Becomes</th>
              </tr>
            </thead>
            <tbody className="text-slate-700 dark:text-slate-300">
              {MACROS.map((m) => (
                <tr key={m.token} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="p-2.5 font-mono">{m.token}</td>
                  <td className="p-2.5">{m.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Modes */}
      <section aria-labelledby="pdf-signer-modes">
        <h2
          id="pdf-signer-modes"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Simple Mode and Pro / Legal Mode
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          The tool opens in Simple Mode with only signing switched on and neutral defaults, so a
          first-time user can sign and download in a few clicks. Pro / Legal Mode adds the
          watermark, Bates, exhibit, preflight and export panels. Your choice is remembered on
          your device. Nothing from Pro Mode is applied unless you turn it on.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          Two options are on by default and are worth knowing about before you export: forms are
          flattened into fixed content, and the document’s Title, Author and Subject properties
          are cleared. Both can be switched off.
        </p>
      </section>

      {/* 4. Examples */}
      <section aria-labelledby="pdf-signer-examples">
        <h2
          id="pdf-signer-examples"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Three worked examples
        </h2>
        <div className="not-prose space-y-3">
          {EXAMPLES.map((ex) => (
            <div
              key={ex.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50"
            >
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-0 mb-1">
                {ex.title}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                {ex.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Preflight */}
      <section aria-labelledby="pdf-signer-preflight">
        <h2
          id="pdf-signer-preflight"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Preflight checks before you export
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          Twelve rules look at your settings and flag problems that tend to cause trouble later.
          Most come with a one-click fix, and you can undo it. They only advise; nothing is
          changed until you accept a fix.
        </p>
        <div className="not-prose grid gap-3 sm:grid-cols-2">
          {LINT_GROUPS.map((g) => (
            <div
              key={g.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0 mb-1">
                {g.title}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                {g.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Seal */}
      <section aria-labelledby="pdf-signer-seal">
        <h2
          id="pdf-signer-seal"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          How the integrity seal works, and what it is not
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          After the PDF is stamped, the tool appends a signature-style record that lists the byte
          ranges it covers and a SHA-256 hash of those bytes. The original content is not
          rewritten. To check a file, open the Verify tab and drop it in: the tool recomputes the
          hash and tells you whether anything changed or was added after the seal.
        </p>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          This is a tamper-evidence tool, not an identity tool. It does not use a certificate, so
          it cannot say who signed. For contracts that need a trusted identity, use a certificate
          authority’s signing service and treat this seal as an extra record.
        </p>
      </section>

      {/* 7. Limits */}
      <section aria-labelledby="pdf-signer-limits">
        <h2
          id="pdf-signer-limits"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Limits you should know about
        </h2>
        <ul className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          {LIMITS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      {/* 8. Comparison */}
      <section aria-labelledby="pdf-signer-compare">
        <h2
          id="pdf-signer-compare"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          How it differs from typical online PDF tools
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
          The table uses Sejda’s free web service as one example of an upload-based tool. The Sejda
          details come from the Sejda site, checked on {COMPETITOR_CHECKED}. Plans and limits
          change, so confirm them with the provider before relying on them. The desktop column is
          a general description, not a specific product.
        </p>
        <div className="not-prose overflow-x-auto">
          <table className="min-w-[560px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
              <tr>
                <th scope="col" className="p-2.5 font-semibold">Question</th>
                <th scope="col" className="p-2.5 font-semibold">KivaroTools</th>
                <th scope="col" className="p-2.5 font-semibold">Sejda free web service</th>
                <th scope="col" className="p-2.5 font-semibold">Desktop PDF suites</th>
              </tr>
            </thead>
            <tbody className="text-slate-700 dark:text-slate-300">
              <tr className="border-t border-slate-200 dark:border-slate-800">
                <th scope="row" className="p-2.5 font-medium">Where is the file processed?</th>
                <td className="p-2.5">In your browser. No upload.</td>
                <td className="p-2.5">Uploaded to its servers and deleted automatically after 2 hours.</td>
                <td className="p-2.5">On your own computer.</td>
              </tr>
              <tr className="border-t border-slate-200 dark:border-slate-800">
                <th scope="row" className="p-2.5 font-medium">Free-use limits</th>
                <td className="p-2.5">50 MB per file, 500 pages per batch, no task cap.</td>
                <td className="p-2.5">Up to 200 pages or 50 MB, and 3 tasks per hour.</td>
                <td className="p-2.5">Depends on the licence.</td>
              </tr>
              <tr className="border-t border-slate-200 dark:border-slate-800">
                <th scope="row" className="p-2.5 font-medium">Certificate-based signatures</th>
                <td className="p-2.5">No. Visible signature and integrity seal only.</td>
                <td className="p-2.5">Check the provider’s current plans.</td>
                <td className="p-2.5">Offered by many paid suites.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Desktop PDF suites can do things a browser tool cannot, such as certificate signing and
          editing existing text. If you need those, use one alongside this tool.
        </p>
      </section>

      {/* 9. FAQ */}
      <section aria-labelledby="pdf-signer-faq">
        <h2
          id="pdf-signer-faq"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
        >
          Frequently asked questions
        </h2>
        <div className="space-y-3 not-prose">
          {PDF_SIGNER_BATES_FAQS.map((faq, index) => (
            <details
              key={index}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
            >
              <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <span className="ml-2 text-slate-400 group-open:rotate-180 transition-transform flex-shrink-0">
                  &#9662;
                </span>
              </summary>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-8 pt-5 border-t border-gray-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 not-prose">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Maintained by Muhammad Ahmad (KivaroTools)
          </span>
          <span>Last reviewed: {LAST_REVIEWED}</span>
        </div>
      </div>

      <nav
        aria-label="Related document tools"
        className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800 not-prose"
      >
        <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3">
          More document tools
        </h3>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-sm">
          <Link href="/document/pdf-scrubber" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            PDF Metadata Scrubber
          </Link>
          <Link href="/document/pdf-merge-split" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            Merge and Split PDF
          </Link>
          <Link href="/document/compress-pdf" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            Compress PDF
          </Link>
          <Link href="/document/pdf-to-word" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            PDF to Word
          </Link>
          <Link href="/document/image-to-pdf" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            Image to PDF
          </Link>
          <Link href="/document/pdf-to-excel" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
            PDF to Excel
          </Link>
        </div>
      </nav>
    </article>
  );
}