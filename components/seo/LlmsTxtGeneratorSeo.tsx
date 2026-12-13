import React from 'react';
import Link from 'next/link';
import {
    Bot,
    ShieldCheck,
    Layers,
    AlertTriangle,
    Terminal,
    HelpCircle,
    Sparkles,
    FileSpreadsheet,
    Cpu,
    Code2,
    FileText,
    CheckCircle2,
    FileCode2,
} from 'lucide-react';

export interface FaqItem {
    question: string;
    answer: string;
}

export const LLMS_TXT_GENERATOR_FAQS: FaqItem[] = [
    {
        question: 'What is llms.txt, and is it an official W3C or IETF web standard?',
        answer:
            'An llms.txt file is a proposed Markdown convention served at /llms.txt, put forward by Jeremy Howard of Answer.AI (see llmstxt.org). It uses a single # H1 title, a short > blockquote summary, and ## H2 sections of links, so AI assistants and coding tools can find your key documentation. You will see labels like “v2” or “v2.1” in some validators, but those describe community conventions. It is an emerging convention, not a ratified W3C or IETF standard.',
    },
    {
        question: 'How is llms.txt different from robots.txt and sitemap.xml?',
        answer:
            'robots.txt (RFC 9309) sets crawler Allow/Disallow access rules, sitemap.xml lists every indexable URL for search engines, and llms.txt is a short, hand-curated Markdown table of contents of your most useful docs and guides for LLMs. Use all three together: robots.txt manages crawler access, sitemap.xml supports search indexing, and llms.txt points AI assistants to clean reference pages.',
    },
    {
        question: 'What is the difference between llms.txt, llms-full.txt, and llms-ctx.txt?',
        answer:
            'llms.txt is a compact index of annotated Markdown links. llms-full.txt joins the cleaned Markdown text of your main documentation pages into one file, so an LLM can read your docs in a single request. llms-ctx.txt wraps those documents in simple XML (<project><documents><document>) tags, which is handy when you want to paste context straight into a prompt. KivaroTools builds all three for free, in Tabs 1, 4, and 5.',
    },
    {
        question: 'Does Google use llms.txt, or does it guarantee ChatGPT and Perplexity citations?',
        answer:
            'No. llms.txt is not a Google Search ranking factor, and nothing guarantees that ChatGPT, Claude, or Perplexity will read it or cite you because of it. Adoption is still uneven and is easiest to justify for developer documentation. The same caution applies to robots.txt: it is a voluntary protocol, so your server access logs are the only reliable proof of what a crawler actually did.',
    },
    {
        question: 'Can KivaroTools fetch my live site, or do I have to paste a sitemap.xml?',
        answer:
            'Both work. Type your domain and choose “Auto-fill from my website”: the URL you enter is sent to the KivaroTools server, which fetches that public site and suggests pages for you to review and edit. “Check my site” does the same for an existing /llms.txt. If your site is on localhost, behind a login or VPN, or still in staging, paste or upload sitemap.xml, RSS, HTML, or an existing llms.txt/robots.txt instead. That content is processed in your browser and is not sent to KivaroTools. The local importer reads up to 5,000 URLs. For live fetches, literal private/loopback IPs and localhost are blocked in application code, though edge runtimes cannot pre-resolve DNS before fetching (so DNS-based private hostnames such as 127.0.0.1.nip.io cannot be pre-verified in code).',
    },
    {
        question: 'How do I validate an existing llms.txt file, and what common errors break it?',
        answer:
            'Use “Check my site” to test the live file at your domain, or open Tab 3 (Validator & Tokens) and paste your draft into the llms.txt validator and checker. It runs 12 core checks: missing H1 titles, blockquotes over 360 characters, relative or malformed URLs, duplicate links, promotional buzzwords, vague anchor text, and robots.txt conflicts. Two extra safety checks flag example or placeholder domains and links to other domains. 1-Click Auto-Fix lists each change before applying anything, so you stay in control.',
    },
    {
        question: 'How do I block AI training bots (GPTBot, ClaudeBot) while allowing AI search citations (OAI-SearchBot, PerplexityBot)?',
        answer:
            'Use separate User-agent blocks in robots.txt that disallow foundation model training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, Meta-ExternalAgent, CCBot) while keeping AI search citation bots (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and user-triggered live fetchers (ChatGPT-User, Claude-User, Perplexity-User) allowed. In KivaroTools, pick “Allow AI search, block AI training” in the Simple view (or the GEO Max Visibility preset in the Advanced Studio) and it sets all 45 user-agents in one click. Remember that robots.txt is a request, not enforcement.',
    },
    {
        question: 'What is the RFC 9309 §2.2.1 Specific-Group Override Leak in robots.txt?',
        answer:
            'Under RFC 9309, when a crawler matches its own dedicated User-agent block (for example, User-agent: OAI-SearchBot), it ignores your wildcard User-agent: * group. If User-agent: * disallows /admin/ and /checkout/ but your OAI-SearchBot block only says Allow: /, OAI-SearchBot is permitted to crawl /admin/ and /checkout/. Keeping the RFC 9309 Disallow Inheritance toggle on copies your global Disallow paths into every allowed bot block.',
    },
    {
        question: 'Will blocking Google-Extended or Applebot-Extended hurt my Google Search or Siri rankings?',
        answer:
            'According to Google’s and Apple’s own documentation, no. Google-Extended and Applebot-Extended are usage-control tokens, not web search crawlers. Keeping Googlebot and Applebot allowed preserves normal Google Search and Apple Spotlight/Siri indexing, while disallowing Google-Extended and Applebot-Extended signals an opt-out from Gemini and Apple Intelligence model training.',
    },
    {
        question: 'Where do I upload and host llms.txt and robots.txt on Next.js, WordPress, or Cloudflare?',
        answer:
            'Serve both files from your domain root (/llms.txt and /robots.txt) with HTTP 200 and UTF-8 plain text: /public/ on Next.js, Vercel, or Netlify, or /public_html/ on WordPress and cPanel. The Simple view has short upload guides for WordPress, Next.js / Vercel / Cloudflare, Shopify, and cPanel / static hosts. Tab 5 also exports Next.js App Router handlers (app/llms.txt/route.ts and app/robots.ts) plus Cloudflare and Nginx header snippets. Once the files are live, run “Check my site” to confirm they are reachable.',
    },
    {
        question: 'How many LLM tokens should llms.txt stay under, and how does the Multi-Model Token Budget work?',
        answer:
            'Keep /llms.txt concise, typically your top 15–50 canonical docs, with secondary pages moved under ## Optional so LLMs can skip them when context is tight. Tab 3 shows an approximate token count (a character-based estimate that runs in your browser, not an exact tokenizer) and compares it with 32K, 128K, 200K, and 1M context-window sizes. Use it as a rough guide for how heavy a file is.',
    },
    {
        question: 'What is /.well-known/tdmrep.json, and does it guarantee EU DSM Article 4 legal compliance?',
        answer:
            '/.well-known/tdmrep.json is a machine-readable JSON file from the W3C Text and Data Mining Reservation Protocol (TDMRep) community work. It publishes a tdm-reservation flag and an optional tdm-policy URL for your origin. It is a technical opt-out signal only. It is not legal advice and does not guarantee compliance with EU Directive 2019/790 (DSM Article 4), so talk to qualified legal counsel about copyright enforcement.',
    },
    {
        question: 'What changed in llmstxt.org v2.1 (Base URL header, subfolder indexes, and HTTP Link headers)?',
        answer:
            'As far as we know, the original llmstxt.org proposal does not define an official “v2.1” release. The label is used by some validators and tools for a few optional additions: a “Base URL:” line so root-relative links (like /docs/quickstart) resolve, indexes in subfolders such as /docs/llms.txt, and an HTTP Link: </llms.txt>; rel="describedby" header. KivaroTools supports these as options: the Base URL: toggle in Tab 1 (rule #4 then accepts root-relative paths) and the Link header in the Cloudflare and Nginx snippets in Tab 5. Because they are not part of an official standard, check that the tools you care about understand them before you rely on them.',
    },
];

export default function LlmsTxtGeneratorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: LLMS_TXT_GENERATOR_FAQS.map((faq) => ({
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
        name: 'How to Generate, Validate, and Deploy llms.txt, llms-full.txt, and AI Crawler robots.txt Files',
        description:
            'Step-by-step workflow to create an llms.txt and a free llms-full.txt from your site, a local sitemap XML, or HTML, check it with the 12-point validator and 1-click Auto-Fix, set rules for 45 AI crawlers in robots.txt, and export 10 deployment formats.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Auto-Fill from Your Site, Load a Sample, or Import a Local Sitemap XML or Existing Draft',
                text: 'Type your domain and use Auto-fill from my website, or fill in your site name and summary by hand. You can also try a labelled example, or paste/upload a sitemap.xml (up to 5,000 URLs), RSS feed, raw HTML, or an existing llms.txt / robots.txt in your browser.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Curate H2 Sections in Tab 1 and Compile HTML to llms-full.txt in Tab 4',
                text: 'Set your # H1 title, canonical site URL, > blockquote summary, and ## H2 link sections (putting secondary pages under ## Optional), then turn raw HTML into clean Markdown for llms-full.txt.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Configure the 45-Bot AI Crawler Matrix and RFC 9309 Inheritance Guard in Tab 2',
                text: 'Apply a preset such as GEO Max Visibility to allow 11 search citation bots and 6 live fetchers while blocking 28 training crawlers, opt-out tokens, and bulk scrapers, with RFC 9309 Disallow inheritance switched on.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Run the Checker, Review 1-Click Auto-Fix, and Export',
                text: 'Check your 0–100 score and approximate token budget in Tab 3, review the Auto-Fix changes before applying them, then download llms.txt, llms-full.txt, llms-ctx.txt, robots.txt, tdmrep.json, Next.js route.ts, or .xlsx in Tab 5. After uploading, use Check my site to confirm the live files.',
            },
        ],
    };

    return (
        <article className="not-prose mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
            {/* Structured Data Scripts (FAQPage & HowTo) */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
            />

            {/* ============================================================================
                SECTION 1: BUILD LLMS.TXT V2 FROM LOCAL SITEMAP XML, RSS, OR PRIVATE DOCS
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-builder-overview"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <h2
                        id="llms-txt-builder-overview"
                        className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
                    >
                        Build <code>llms.txt</code> v2.1 from Sitemap XML, RSS, or Private Docs (Remote Crawl Optional)
                    </h2>
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 shrink-0">
                        <Sparkles className="h-3.5 w-3.5" />
                        llmstxt.org v2.1 • RFC 9309 • IETF AIPREF (draft)
                    </span>
                </div>

                <p className="mt-3 w-full text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    Need to <strong>create <code>llms.txt</code> file</strong> for your site? Type your domain and let the tool
                    suggest pages, or paste a sitemap and pick them yourself. It is an{' '}
                    <strong><code>llms.txt</code> generator free</strong> from signups, and the same page works as an{' '}
                    <strong><code>llms.txt</code> validator</strong> and <strong><code>llms.txt</code> checker</strong> when you
                    already have a file. You also get an <strong>AI crawler <code>robots.txt</code> generator</strong> for the
                    bots that read your site, a built-in <strong><code>llms-full.txt</code> generator</strong> and{' '}
                    <strong><code>llms-ctx.txt</code> generator</strong>, and 12 core checks on every draft.
                </p>

                <blockquote className="p-4 my-6 bg-indigo-50/80 border-l-4 border-indigo-600 rounded-r-xl dark:bg-slate-800/80 not-italic">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Local Input Processing — No File Uploads (Privacy Disclosure):</strong> anything you paste or
                        upload here (<code>sitemap.xml</code>, RSS, HTML, or an existing <code>llms.txt</code> /{' '}
                        <code>robots.txt</code>) is processed in your browser and is not sent to KivaroTools servers. That
                        makes it a good fit for <code>localhost</code> and private staging docs.
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Two features do use our server:</strong> <em>Auto-fill from my website</em> and{' '}
                        <em>Check my site</em>. For those, the URL you type is sent to KivaroTools so our server can fetch your
                        public pages. Fetched Auto-fill results are kept only in a short (about 2-minute) cache and then dropped
                        (and <em>Check my site</em> is never cached); requests are rate limited. Your draft is saved in this
                        browser’s local storage so you don’t lose it; open <em>Workspace menu → Clear saved data</em> to erase it.
                        (The webpage itself may still load general site analytics or third-party resources.)
                    </p>
                </blockquote>

                <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    <p>
                        Most tools do one job. A generator writes <code>llms.txt</code>, a separate <code>robots.txt</code>{' '}
                        generator lumps <strong>AI search citation bots</strong> (<code>OAI-SearchBot</code>,{' '}
                        <code>Claude-SearchBot</code>, <code>PerplexityBot</code>) together with{' '}
                        <strong>foundation model training crawlers</strong> (<code>GPTBot</code>, <code>ClaudeBot</code>,{' '}
                        <code>CCBot</code>), and a validator only looks at one file.
                    </p>
                    <p>
                        Working on both files in one place avoids the classic conflicts: publishing <code>/llms.txt</code>{' '}
                        while <code>robots.txt</code> quietly blocks <code>OAI-SearchBot</code>, or adding a dedicated bot
                        block and creating an <strong>RFC 9309 §2.2.1 group-override leak</strong> that exposes{' '}
                        <code>/admin/</code> and <code>/checkout/</code> to that bot.
                    </p>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400">
                            <FileText className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            Sitemap to <code>llms.txt</code> Importer
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Paste or upload a <code>sitemap.xml</code>, an RSS feed, or a list of URLs (up to{' '}
                            <code>5,000</code> locally). The importer sorts them into <code>## H2</code> sections and puts{' '}
                            <code>## Optional</code> last, the way <code>llmstxt.org</code> suggests.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                            <Bot className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            45-Bot Matrix &amp; RFC 9309 Guard
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            11 search citation bots and 6 live fetchers on one side, 28 training, opt-out and bulk scraper
                            entries on the other. With the guard on, your global <code>Disallow</code> paths are repeated
                            inside every allowed bot’s group, and an existing <code>robots.txt</code> can be audited too.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                            <Code2 className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            12-Point Checker &amp; 10 Dev Exports
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Score a draft from 0 to 100, review Auto-Fix changes before they are applied, see an approximate
                            token count against four context-window sizes, and export Next.js{' '}
                            <code>route.ts</code>/<code>robots.ts</code>, <code>tdmrep.json</code>, and <code>.xlsx</code>.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 2: STEP-BY-STEP WORKFLOW (ZERO OUTER LIST MARKERS)
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-step-by-step"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        <h2
                            id="llms-txt-step-by-step"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            How to Create and Validate <code>llms.txt</code> &amp; AI <code>robots.txt</code> in 4 Steps
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        The Simple view walks you through this in three screens. The four steps below also cover what the
                        Advanced Studio adds on top, for developer docs, SaaS apps, and publishing sites:
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 1: Auto-Fill, Load a Sample, or Import Local Sitemap XML / Existing Drafts
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Type your domain and press <em>Auto-fill from my website</em>, or enter your site name and summary
                            by hand. Want to look around first? Open one of the three labelled examples (<strong>AcmeCloud
                            Docs</strong>, <strong>LuxeCart Linter Demo</strong>, or <strong>QuantumDigest Publisher</strong>).
                            You can also upload or paste your own <code>sitemap.xml</code>, RSS feed, raw HTML, or existing{' '}
                            <code>llms.txt</code> / <code>robots.txt</code>.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 2: Curate H2 Sections &amp; Compile HTML to <code>llms-full.txt</code>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 1, check your <code># H1</code> title, site URL, <code>&gt; blockquote</code> summary, and
                            the <code>## H2</code> links, and move secondary pages under <code>## Optional</code>. If you want
                            a full-text bundle, Tab 4 turns pasted HTML into clean Markdown by stripping{' '}
                            <code>&lt;nav&gt;</code>, <code>&lt;script&gt;</code>, and <code>&lt;footer&gt;</code> boilerplate.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 3: Configure the 45-Bot AI Crawler Matrix &amp; RFC 9309 Guard
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 2, pick a preset such as <code>GEO Max Visibility</code> to allow AI search citation bots
                            and live fetchers while blocking training crawlers and bulk scrapers. Leave{' '}
                            <strong>Enforce RFC 9309 Disallow Inheritance</strong> on so your private paths stay protected
                            in every bot’s group.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 4: Run the 12-Point Checker, 1-Click Auto-Fix &amp; 10-Format Export
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 3, look at your 0–100 score and the approximate token budget.{' '}
                            <strong>1-Click Auto-Fix</strong> shows every change first: relative URLs, duplicates, and vague
                            titles are ticked by default, while rewording buzzwords or changing bot permissions is up to you.
                            In Tab 5, download <code>llms.txt</code>, <code>llms-full.txt</code>, <code>llms-ctx.txt</code>,{' '}
                            <code>robots.txt</code>, <code>tdmrep.json</code>, Next.js <code>route.ts</code>/
                            <code>robots.ts</code>, or <code>.xlsx</code>. After you upload, run <em>Check my site</em>.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 3: FREE LLMS-FULL.TXT & LLMS-CTX.TXT VIA HTML-TO-MARKDOWN
                ============================================================================ */}
            <section
                aria-labelledby="llms-full-txt-compiler"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
            >
                <div className="flex items-center gap-2">
                    <FileCode2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <h2
                        id="llms-full-txt-compiler"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Free <code>llms-full.txt</code> &amp; <code>llms-ctx.txt</code> Compilation via HTML-to-Markdown
                    </h2>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Some hosted generators keep the full-text bundle behind a paid plan, or leave it out. Here, Tab 4 is a free
                    HTML-to-Markdown compiler that runs in your browser. It strips <code>&lt;nav&gt;</code>,{' '}
                    <code>&lt;script&gt;</code>, <code>&lt;style&gt;</code>, and <code>&lt;footer&gt;</code> markup, keeps
                    headings, fenced code blocks, and lists, and feeds <code>llms-full.txt</code> (concatenated Markdown) and{' '}
                    <code>llms-ctx.txt</code> (XML-wrapped <code>&lt;project&gt;&lt;documents&gt;&lt;document&gt;</code>{' '}
                    context) at the same time.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms.txt</code> (Index)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            A light Markdown table of contents: your <code># H1</code> title, a <code>&gt; blockquote</code>{' '}
                            summary, and curated <code>## H2</code> links. Short enough for an agent to scan quickly.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms-full.txt</code> (Full Bundle)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            The cleaned Markdown of your main docs joined into one file, so a coding agent can read the core
                            references in a single request.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms-ctx.txt</code> (XML Context)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Each curated document wrapped in XML tags, ready to paste into a prompt in Claude, ChatGPT, or
                            Gemini.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 4: 12-POINT LLMS.TXT VALIDATOR/CHECKER, AUTO-FIX & TOKEN BUDGET
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-validator-linter"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-8"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        <h2
                            id="llms-txt-validator-linter"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            12-Point <code>llms.txt</code> Validator/Checker, 1-Click Auto-Fix &amp; Token Budget
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Paste a draft into Tab 3 to <strong>validate <code>llms.txt</code></strong> on a 0–100 scale, or use{' '}
                        <em>Check my site</em> to test the live file at your domain: status, redirects, content type, size,
                        your <code>robots.txt</code>, whether AI search bots are blocked, and link checks. The built-in{' '}
                        <strong><code>llms.txt</code> token counter</strong> gives an approximate count (a character-based
                        estimate, not an exact tokenizer) and compares it with 32K, 128K, 200K, and 1M context-window sizes.
                        Whatever can be fixed automatically is listed first, and you decide what to apply:
                    </p>
                </div>

                {/* Before vs After Example 1 */}
                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-indigo-600 text-white text-xs font-mono">Worked Example</span>
                        <span>
                            Pre-Publish Validator Repair: Broken Draft (Relative URLs &amp; Fluff) → Valid <code>llmstxt.org</code> v2
                        </span>
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                            <div className="text-rose-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                BEFORE: Invalid Draft (Relative Links, Buzzwords &amp; Vague Anchors)
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`## Welcome to AcmeCloud!
> Our revolutionary world-class platform supercharges your workflow!

- [Click here](/docs/quickstart): Our cutting-edge guide.
- [Read more](/api/authentication): Best-in-class security.`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                            <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                AFTER: Cleaned-Up llmstxt.org-Style Output
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`# AcmeCloud Edge Runtime & SDK

> Serverless WebAssembly compute platform, TypeScript SDK, and REST API reference.

## Core Documentation

- [Quickstart & CLI Installation](https://docs.example.com/docs/quickstart): Install acme-cli and deploy edge functions.

## API & SDK Reference

- [REST API v2 Authentication](https://docs.example.com/api/authentication): Bearer RS256 JWT tokens and HMAC webhooks.`}</pre>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        How this plays out in the tool: with your real domain in place of <code>example.com</code> and the site
                        URL set, the BEFORE draft scores 70. The default Auto-Fix changes (absolute URLs, clearer link titles)
                        lift it to 90. The AFTER version also has a proper H1 and descriptions written by hand, and it scores
                        100. While <code>example.com</code> is still in the file, downloads stay blocked on purpose.
                    </p>
                </div>

                {/* 12-Point Linter Table */}
                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[740px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">#</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Rule Code</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Severity</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Scope</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">What It Checks &amp; How 1-Click Auto-Fix Resolves It</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {[
                                ['1', 'MISSING_OR_MULTIPLE_H1', 'CRITICAL', 'llms.txt', 'Flags a missing or duplicate # H1 title. You type your site name; it is not filled in for you.'],
                                ['2', 'MISSING_OR_LONG_BLOCKQUOTE', 'HIGH / MEDIUM', 'llms.txt', 'Flags a missing or over-360-character > blockquote summary; Auto-Fix trims it to 340 characters.'],
                                ['3', 'EMPTY_SECTIONS_OR_LINKS', 'CRITICAL', 'llms.txt', 'Flags workspaces with zero active curated Markdown links.'],
                                ['4', 'RELATIVE_URL_IN_LLMS_TXT', 'HIGH', 'llms.txt', 'Flags relative paths (/docs/api) when no llmstxt.org v2.1 Base URL: header is set, plus malformed URLs; Auto-Fix resolves relative links against your canonical Site URL.'],
                                ['5', 'DUPLICATE_LINK_URL', 'MEDIUM', 'llms.txt', 'Detects repeated URLs wasting context tokens; deduplicates automatically.'],
                                ['6', 'MARKETING_FLUFF_DESCRIPTION', 'MEDIUM', 'llms.txt', 'Detects promotional wording ("revolutionary", "world-class", "synergistic"). The rewrite is optional and off by default, so you review the new wording.'],
                                ['7', 'VAGUE_LINK_TITLE', 'MEDIUM', 'llms.txt', 'Flags generic anchors ("Click here", "Read more"); derives descriptive titles from URL slugs.'],
                                ['8', 'MISSING_OPTIONAL_SECTION_FOR_LARGE_INDEX', 'MEDIUM', 'llms.txt', 'Flags indexes with 8 or more links and no ## Optional; Auto-Fix moves the lowest-priority link there.'],
                                ['9', 'ROBOTS_BLOCKS_AI_SEARCH_CITATIONS', 'CRITICAL', 'cross-file', 'Flags when OAI-SearchBot, Claude-SearchBot, or PerplexityBot are blocked while publishing llms.txt. Allowing them is an opt-in Auto-Fix, never automatic.'],
                                ['10', 'RFC9309_SPECIFIC_GROUP_INHERITANCE_LEAK', 'CRITICAL', 'robots.txt', 'Detects allowed AI bot groups omitting global Disallow paths; activates RFC 9309 Inheritance Guard.'],
                                ['11', 'ROBOTS_BLOCKS_LLMS_TXT_PATH', 'CRITICAL', 'cross-file', 'Detects Disallow rules blocking /llms.txt; inserts explicit Allow directives.'],
                                ['12', 'DEPRECATED_BOT_USER_AGENT', 'MEDIUM', 'robots.txt', 'Flags retired user-agent tokens (anthropic-ai, Claude-Web, FacebookBot) and purges them in 1 click.'],
                                ['13', 'PLACEHOLDER_DOMAIN_IN_OUTPUT', 'CRITICAL', 'llms.txt', 'Extra safety check, outside the core 12: flags example.com, .test, localhost and similar placeholder domains, and blocks download until they are replaced.'],
                                ['14', 'CROSS_DOMAIN_LINKS', 'HIGH', 'llms.txt', 'Extra safety check, outside the core 12: flags links that point to a different domain than your site URL (your own subdomains are fine).'],
                            ].map(([num, codeStr, sev, scope, desc]) => (
                                <tr key={num}>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">{num}</td>
                                    <td className="p-3 font-mono text-indigo-600 dark:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-700">{codeStr}</td>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">{sev}</td>
                                    <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">{scope}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{desc}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* ============================================================================
                SECTION 5: 45-BOT AI CRAWLER MATRIX & RFC 9309 ROBOTS.TXT
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-bot-taxonomy"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Cpu className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        <h2
                            id="llms-txt-bot-taxonomy"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            45-Bot AI Crawler Matrix &amp; RFC 9309 <code>robots.txt</code> (Allow Search vs. Block Training)
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Tab 2 works as a <strong><code>robots.txt</code> AI bots generator</strong> (an{' '}
                        <strong>AI <code>robots.txt</code> generator</strong>) and as a{' '}
                        <strong><code>robots.txt</code> validator</strong> for an existing file: it flags retired tokens and
                        RFC 9309 inheritance leaks, but it can’t test whether one particular URL path would be allowed. When you{' '}
                        <strong>block AI crawlers <code>robots.txt</code></strong>-style, the useful split is between bots that
                        answer questions or send visitors (17 here: search citation bots plus live fetchers) and bots that
                        collect training data (28: training crawlers, opt-out tokens, and bulk scrapers). Allowing the first
                        group and blocking the second keeps AI search referrals while signalling a training opt-out, across
                        all 45 user-agents. Keep in mind that <code>robots.txt</code> is a request, not enforcement:
                    </p>
                </div>

                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[720px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Taxonomic Role</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">User-Agents in Matrix</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Primary Behavior</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Typical GEO Policy</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400">
                                    1. AI Search &amp; Web Search Bots (11)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    OAI-SearchBot, Claude-SearchBot, PerplexityBot, DuckAssistBot, Amzn-SearchBot, YouBot, PhindBot, Google-CloudVertexBot, Googlebot, bingbot, Applebot
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Index pages for real-time search answers, source citations, and standard web search.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold">
                                    ALLOW (Keep 3 web search bots even in Lockdown)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
                                    2. User-Triggered Live Fetchers (6)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    ChatGPT-User, Claude-User, Perplexity-User, MistralAI-User, Meta-ExternalFetcher, Google-Read-Aloud
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Fetch a specific page or <code>/llms.txt</code> on demand when a user shares your link in an AI chat.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 font-bold">
                                    ALLOW (Enables on-demand doc lookups)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-purple-600 dark:text-purple-400">
                                    3. Usage Opt-Out Control Tokens (2)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    Google-Extended, Applebot-Extended
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Control whether pages crawled by Googlebot/Applebot may train Gemini or Apple Intelligence models.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 font-bold">
                                    BLOCK to opt out of training (per Google and Apple docs, no effect on Search indexing)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400">
                                    4. Foundation Model Training Crawlers (12)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    GPTBot, ClaudeBot, Meta-ExternalAgent, Amazonbot, Cohere-ai, cohere-training-data-crawler, DeepSeekBot, GrokBot, xAI-Bot, PanguBot, AI2Bot, Ai2Bot-Dolma
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Collect web text for foundation language model pre-training corpora.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 font-bold">
                                    BLOCK (Unless open-source SDK docs)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400">
                                    5. Bulk Dataset Scrapers &amp; Brokers (14)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    CCBot, Bytespider, Diffbot, ImagesiftBot, omgili, omgilibot, PetalBot, TimpiBot, VelenPublicWebCrawler, Kangaroo Bot, Scrapy, img2dataset, FriendlyCrawler, ICC-Crawler
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Archive or resell large web datasets without generating direct search referral traffic.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 font-bold">
                                    BLOCK in robots.txt &amp; Edge WAF
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* RFC 9309 Before vs After */}
                <div className="space-y-3 pt-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <Terminal className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Publisher AI Policy: Preventing RFC 9309 Specific-Group Override Leaks</span>
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto">
                            <div className="text-rose-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                BEFORE: RFC 9309 Leak (OAI-SearchBot Ignores User-agent: * Disallow!)
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`User-agent: *
Disallow: /admin/
Disallow: /checkout/

# BUG: Under RFC 9309, OAI-SearchBot ignores User-agent: *
# and is now allowed to crawl /admin/ and /checkout/!
User-agent: OAI-SearchBot
Allow: /`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                            <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                AFTER: RFC 9309 Inheritance-Safe + IETF AIPREF robots.txt
                            </div>
                            <pre className="leading-relaxed overflow-x-auto max-w-full">{`User-agent: *
Allow: /llms.txt
Disallow: /admin/
Disallow: /checkout/
Content-Usage: search=y, ai=y, train-ai=n

User-agent: OAI-SearchBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
Allow: /
Allow: /llms.txt
Disallow: /admin/
Disallow: /checkout/

User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
Disallow: /`}</pre>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        <code>Content-Usage</code> comes from the IETF AIPREF work, which is still a draft. Treat it as a
                        signal, not as a rule crawlers must follow.
                    </p>
                </div>
            </section>

            {/* ============================================================================
                SECTION 6: 10 DEPLOYMENT EXPORTS (NEXT.JS, CLOUDFLARE, AI.TXT, TDMREP)
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-export-deliverables"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
            >
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        <h2
                            id="llms-txt-export-deliverables"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            10 Deployment Exports: Next.js <code>route.ts</code>/<code>robots.ts</code>, Cloudflare/Nginx, <code>ai.txt</code> &amp; W3C <code>tdmrep.json</code>
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Tab 5 turns your workspace into 10 files you can deploy, including a free{' '}
                        <strong><code>tdmrep.json</code> generator</strong> for W3C TDMRep signals and spreadsheets protected
                        against CWE-1236 formula injection:
                    </p>
                </div>

                <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[680px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">#</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Export File</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Deployment Path / Target</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Format &amp; Purpose</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {[
                                ['1', 'llms.txt', '/llms.txt', 'llmstxt.org v2.1 curated Markdown index (# H1, optional Base URL:, > blockquote, ## H2 lists, ## Optional)'],
                                ['2', 'llms-full.txt', '/llms-full.txt', 'Full-text concatenated Markdown documentation bundle compiled from Tab 1 & Tab 4'],
                                ['3', 'llms-ctx.txt', '/llms-ctx.txt', 'XML-tagged (<project><documents><document>) context file for direct LLM prompts'],
                                ['4', 'robots.txt', '/robots.txt', 'RFC 9309 crawler rules across 45 AI & web search bots + IETF Content-Usage (draft)'],
                                ['5', 'ai.txt', '/ai.txt', 'Per-extension AI training and inference preferences. Experimental, informal format; not an adopted standard.'],
                                ['6', 'tdmrep.json', '/.well-known/tdmrep.json', 'W3C TDM Reservation Protocol JSON (technical rights-reservation signal only; not legal advice)'],
                                ['7', 'Next.js Handlers', 'app/llms.txt/route.ts & app/robots.ts', 'Next.js App Router TypeScript route handler & MetadataRoute.Robots config'],
                                ['8', 'Edge & Server Config', 'Cloudflare WAF / _headers / nginx.conf', 'WAF user-agent match expression + v2.1 Link: </llms.txt>; rel="describedby", X-Robots-Tag & Content-Usage headers'],
                                ['9', 'Governance Matrix', 'geo_ai_governance_matrix.xlsx / .csv', 'OpenXML Excel workbook & RFC 4180 CSV with CWE-1236 formula-injection guards'],
                                ['10', 'SHA-256 Audit Cert', 'geo-sha256-compliance-certificate.json', 'Cryptographic SHA-256 digest of generated files and current policy snapshot'],
                            ].map(([num, name, path, spec]) => (
                                <tr key={num}>
                                    <td className="p-3 font-mono font-bold border border-slate-200 dark:border-slate-700">{num}</td>
                                    <td className="p-3 font-semibold border border-slate-200 dark:border-slate-700">{name}</td>
                                    <td className="p-3 font-mono text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700">{path}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{spec}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl px-4 py-2.5 leading-relaxed">
                    <strong>EU DSM Art. 4 / W3C TDMRep Disclaimer:</strong> The exported <code>/.well-known/tdmrep.json</code>{' '}
                    file and IETF <code>Content-Usage</code> headers emit technical machine-readable opt-out signals only. They
                    do not constitute legal advice or guarantee legal compliance under EU Directive 2019/790. The ai.txt file and Content-Usage lines are experimental, and no crawler is obliged to honor them.
                </p>
            </section>

            {/* ============================================================================
                SECTION 7: COMPETITOR COMPARISON MATRIX (HONEST, DIRECTLY OBSERVED)
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-competitor-matrix"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <h2
                    id="llms-txt-competitor-matrix"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    How KivaroTools Compares to Top <code>llms.txt</code> Generators, Validators &amp; AI <code>robots.txt</code> Tools
                </h2>
                <p className="mt-2 w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                    We’d rather not publish a scorecard of named competitors that goes out of date the moment someone changes
                    a price or a limit. So this is a comparison of approaches. The right choice depends on the job:
                </p>
                <div className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="min-w-[720px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
                            <tr>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold">Capability</th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    Crawl-from-URL generators
                                </th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                                    Validator-only checkers
                                </th>
                                <th className="p-3 border border-slate-200 dark:border-slate-700 font-bold text-indigo-600 dark:text-indigo-400">
                                    KivaroTools Studio
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {[
                                ['Where you start', 'A public domain or sitemap URL', 'A live /llms.txt URL or pasted text', 'Your domain (Auto-fill), or paste/upload a sitemap, HTML, or draft. Pasted content stays in your browser, so localhost and staging work.'],
                                ['llms-full.txt & llms-ctx.txt', 'Varies. Some charge for the full bundle or skip it.', 'Not their job', 'Built in, with a free HTML-to-Markdown compiler that runs in your browser.'],
                                ['Fixing problems', 'Often none', 'Usually a pass/fail report', '12 core checks plus 2 safety checks, and 1-Click Auto-Fix with a review step.'],
                                ['robots.txt for AI bots', 'Often a separate page, if offered', 'Rarely covered', '45-bot matrix with an RFC 9309 inheritance guard, in the same workspace as your llms.txt.'],
                                ['Output formats', 'Usually a plain .txt file', 'A report', '10 formats, including Next.js handlers, Cloudflare/Nginx headers, tdmrep.json, and .xlsx/.csv.'],
                            ].map(([cap, crawl, validator, kivaro]) => (
                                <tr key={cap}>
                                    <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700">{cap}</th>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{crawl}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700">{validator}</td>
                                    <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-semibold">{kivaro}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    These are broad generalizations, not a review of any one product. Features and limits change, so check
                    the current terms of whichever tool you use.
                </p>
            </section>

            {/* ============================================================================
                SECTION 8: HONEST ADOPTION REALITY & 6 COMMON MISTAKES
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-honest-reality"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
            >
                <div>
                    <h2
                        id="llms-txt-honest-reality"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        <code>llms.txt</code> vs. <code>robots.txt</code> vs. <code>sitemap.xml</code>: Honest Adoption Reality &amp; Common Mistakes
                    </h2>
                    <p className="mt-2 w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Keep expectations grounded: <code>llms.txt</code> is an emerging Markdown convention. It is not a
                        Google ranking factor, and it does not guarantee citations in ChatGPT or Perplexity. Its clearest value
                        today is giving AI coding assistants and documentation agents a clean, low-token index, while{' '}
                        <code>robots.txt</code> and edge WAF rules manage crawler access (and <code>robots.txt</code> is
                        voluntary, so server logs are the only proof of enforcement). Avoid these six common mistakes:
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Putting Disallow Rules Inside llms.txt</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> <code>llms.txt</code> is a curated reading guide, not an access-control file.
                            <br />
                            <strong>Fix:</strong> Put crawler permissions in <code>/robots.txt</code> and CDN WAF rules while
                            keeping <code>/llms.txt</code> pure Markdown.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>CDN Bot Fight Mode Returning 403</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> Even when <code>robots.txt</code> allows <code>OAI-SearchBot</code> or{' '}
                            <code>PerplexityBot</code>, aggressive WAF rules can block <code>/llms.txt</code>.
                            <br />
                            <strong>Fix:</strong> Verify in server logs that allowed bots receive HTTP <code>200 OK</code> on{' '}
                            <code>/llms.txt</code>.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>RFC 9309 Specific-Group Override Leaks</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> Adding a named <code>User-agent: OAI-SearchBot</code> block overrides{' '}
                            <code>User-agent: *</code> <code>Disallow</code> lines.
                            <br />
                            <strong>Fix:</strong> Keep <strong>Enforce RFC 9309 Disallow Inheritance</strong> checked in Tab 2.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Confusing Google-Extended with Googlebot</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> Blocking <code>Googlebot</code> removes your site from Google Search.
                            <br />
                            <strong>Fix:</strong> Keep <code>Googlebot</code> and <code>Applebot</code> allowed while blocking{' '}
                            <code>Google-Extended</code> and <code>Applebot-Extended</code> to opt out of training.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Dumping Thousands of Unfiltered URLs</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> Publishing 5,000 raw sitemap URLs in <code>llms.txt</code> bloats token
                            counts and buries primary docs.
                            <br />
                            <strong>Fix:</strong> Curate your top 15–50 canonical docs and move secondary pages into{' '}
                            <code>## Optional</code>.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Missing UTF-8 Headers on /llms.txt</span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            <strong>Issue:</strong> If <code>/llms.txt</code> is sent without a UTF-8 charset, or comes back
                            as a web page instead of text, some tools may misread it. <em>Check my site</em> reports the
                            content type it finds.
                            <br />
                            <strong>Fix:</strong> Use Tab 5’s Next.js <code>route.ts</code> or Cloudflare/Nginx headers to serve{' '}
                            <code>text/plain; charset=utf-8</code>.
                        </p>
                    </div>
                </div>
            </section>

            {/* ============================================================================
                SECTION 9: FREQUENTLY ASKED QUESTIONS (13 GROUNDED FAQS)
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-frequently-asked-questions"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <h2
                        id="llms-txt-frequently-asked-questions"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Frequently Asked Questions
                    </h2>
                </div>

                <div className="space-y-3">
                    {LLMS_TXT_GENERATOR_FAQS.map((faq, index) => (
                        <details
                            key={index}
                            className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
                        >
                            <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                                <span>{faq.question}</span>
                                <span className="ml-2 text-slate-400 group-open:rotate-180 transition-transform shrink-0">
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
                SECTION 10: VERIFIED RELATED SEO & DEVELOPER TOOLS (ZERO OUTER BULLET DOTS)
                ============================================================================ */}
            <section
                aria-labelledby="llms-txt-related-utilities"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-center gap-2 mb-2">
                    <Layers className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <h2
                        id="llms-txt-related-utilities"
                        className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white"
                    >
                        Related KivaroTools SEO &amp; Developer Utilities
                    </h2>
                </div>
                <p className="w-full text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed break-words">
                    Continue your technical SEO, metadata auditing, and web engineering workflow with these browser-based tools:
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Link
                        href="/seo/meta-generator"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Meta Tags &amp; Open Graph Generator →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Build SERP titles, meta descriptions, social cards, and Next.js metadata objects with length checks.
                        </p>
                    </Link>

                    <Link
                        href="/seo/text-analyzer"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Word Counter &amp; Text Analyzer →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Check reading time, readability scores, and keyword density before publishing documentation pages.
                        </p>
                    </Link>

                    <Link
                        href="/seo/text-case-converter"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Text Case Converter →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Standardize documentation headings, URL slugs, and code identifiers across 15 naming formats.
                        </p>
                    </Link>

                    <Link
                        href="/developer/json-formatter"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            JSON Formatter &amp; Validator →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Validate and format W3C tdmrep.json files, Schema.org JSON-LD graphs, and OpenAPI payloads.
                        </p>
                    </Link>

                    <Link
                        href="/developer/regex-tester"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Regex Tester &amp; Debugger →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Test Cloudflare WAF user-agent expressions and robots.txt path wildcards locally.
                        </p>
                    </Link>

                    <Link
                        href="/seo/qr-generator"
                        className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-indigo-400 dark:border-slate-800 dark:hover:border-indigo-700 min-w-0 no-underline"
                    >
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                            Static QR Code Generator →
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Generate permanent vector SVG, PDF, and PNG QR codes for documentation links and product packaging.
                        </p>
                    </Link>
                </div>
            </section>
        </article>
    );
}