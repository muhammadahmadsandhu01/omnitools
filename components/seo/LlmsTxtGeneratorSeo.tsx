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
            'No, it isn’t an official standard. llms.txt is a proposal from Jeremy Howard of Answer.AI (see llmstxt.org): a Markdown file at /llms.txt with one # H1 title, a short > blockquote summary, and ## H2 sections of links, so AI assistants and coding tools can find your best documentation without wading through navigation and scripts. You’ll see “v2” and “v2.1” in some validators, but those are community labels, not a ratified W3C or IETF spec.',
    },
    {
        question: 'How is llms.txt different from robots.txt and sitemap.xml?',
        answer:
            'They answer three different questions. robots.txt (RFC 9309) says which crawlers may fetch which paths. sitemap.xml lists every URL you want search engines to index. llms.txt is a short, hand-picked reading list for language models. Most sites that use llms.txt keep all three: robots.txt for access, sitemap.xml for search, llms.txt to point AI assistants at your cleanest reference pages.',
    },
    {
        question: 'What is the difference between llms.txt, llms-full.txt, and llms-ctx.txt?',
        answer:
            'llms.txt is the index: annotated links, nothing more. llms-full.txt takes the cleaned Markdown of those pages and joins it into one file, so a model can read your docs in a single request. llms-ctx.txt wraps the same documents in simple XML tags (<project><documents><document>), which is handy when you want to paste the lot straight into a prompt. This tool builds all three for free, in Tabs 1, 4 and 5.',
    },
    {
        question: 'Does Google use llms.txt, or does it guarantee ChatGPT and Perplexity citations?',
        answer:
            'No on both counts. llms.txt is not a Google Search ranking factor, and nothing guarantees that ChatGPT, Claude or Perplexity will read it or cite you because of it. It’s easiest to justify for developer documentation, where coding assistants benefit from a clean index. The same honesty applies to robots.txt: it’s a voluntary protocol, so your server access logs are the only reliable evidence of what a crawler actually did.',
    },
    {
        question: 'Can KivaroTools fetch my live site, or do I have to paste a sitemap.xml?',
        answer:
            'Either works. Type your domain and press “Auto-fill from my website”: the URL you enter goes to our server, which fetches that public site and suggests pages for you to review and edit. “Check my site” does the same for a file that’s already live. If your site is on localhost, behind a login or VPN, or still in staging, paste or upload sitemap.xml, RSS, HTML or an existing llms.txt/robots.txt instead. That content stays in your browser. The local importer reads up to 5,000 URLs and tells you if it had to leave some out.',
    },
    {
        question: 'How do I validate an existing llms.txt file, and what common errors break it?',
        answer:
            'Enter your domain in “Check my site”. It fetches /llms.txt and robots.txt, reports how the file is served, and lists every issue with its line and column. “Fix in Studio” then loads the live file into the editor. You can also open Tab 3 (Validator & Tokens) and paste a draft into the llms.txt validator and checker. It runs 12 core checks: a missing H1, a blockquote over 360 characters, relative or malformed URLs, duplicate links, promotional wording, vague link text, and robots.txt rules that clash with the file. Two extra safety checks catch example or placeholder domains and links to other domains. 1-Click Auto-Fix lists every change before applying anything.',
    },
    {
        question: 'How do I block AI training bots (GPTBot, ClaudeBot) while allowing AI search citations (OAI-SearchBot, PerplexityBot)?',
        answer:
            'Give training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, Meta-ExternalAgent, CCBot) their own User-agent blocks with Disallow: /, and keep AI search citation bots (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and user-triggered fetchers (ChatGPT-User, Claude-User, Perplexity-User) allowed. In this tool, pick “Allow AI search, block AI training” in the Simple view, or the GEO Max Visibility preset in the Advanced Studio, and all 45 user-agents are set in one click. Keep in mind that robots.txt is a request, not enforcement.',
    },
    {
        question: 'What is the RFC 9309 §2.2.1 Specific-Group Override Leak in robots.txt?',
        answer:
            'When a crawler finds a User-agent block that names it (say, User-agent: OAI-SearchBot), RFC 9309 tells it to follow that block and ignore your wildcard User-agent: * group. So if * disallows /admin/ and /checkout/ but your OAI-SearchBot block only says Allow: /, that bot is allowed into /admin/ and /checkout/. Leaving the RFC 9309 Disallow Inheritance toggle on copies your global Disallow paths into every allowed bot’s block, which closes the gap.',
    },
    {
        question: 'Will blocking Google-Extended or Applebot-Extended hurt my Google Search or Siri rankings?',
        answer:
            'According to Google’s and Apple’s own documentation, no. Google-Extended and Applebot-Extended are control tokens for AI training use, not search crawlers. Keep Googlebot and Applebot allowed and your normal Google Search and Apple Spotlight/Siri indexing carry on, while blocking the two extended tokens signals an opt-out from Gemini and Apple Intelligence model training.',
    },
    {
        question: 'Where do I upload and host llms.txt and robots.txt on Next.js, WordPress, or Cloudflare?',
        answer:
            'Both files belong at your domain root (/llms.txt and /robots.txt), served with HTTP 200 as UTF-8 plain text. That means /public/ on Next.js, Vercel or Netlify, and /public_html/ on WordPress and cPanel. The Simple view has short upload guides for WordPress, Next.js / Vercel / Cloudflare, Shopify and cPanel or static hosts. Tab 5 also exports Next.js App Router handlers (app/llms.txt/route.ts and app/robots.ts) plus Cloudflare and Nginx header snippets. Once the files are live, run “Check my site” to confirm they’re reachable.',
    },
    {
        question: 'How many LLM tokens should llms.txt stay under, and how does the Multi-Model Token Budget work?',
        answer:
            'There’s no official limit. A good habit is to list your top 15 to 50 canonical pages and move everything secondary under ## Optional so a model can skip it when context is tight. Tab 3 gives an approximate token count (a character-based estimate that runs in your browser, not an exact tokenizer) and compares it with 32K, 128K, 200K and 1M context windows. Treat it as a rough sense of how heavy the file is.',
    },
    {
        question: 'What is /.well-known/tdmrep.json, and does it guarantee EU DSM Article 4 legal compliance?',
        answer:
            'It’s a small machine-readable JSON file from the W3C Text and Data Mining Reservation Protocol (TDMRep) community work. It publishes a tdm-reservation flag and an optional tdm-policy URL for your origin. It’s a technical opt-out signal and nothing more: not legal advice, and no guarantee of compliance with EU Directive 2019/790 (DSM Article 4). Talk to a lawyer about copyright enforcement. In this tool the TDM and Content-Usage signals stay off unless you switch them on (or pick the EU DSM & IETF AIPREF preset).',
    },
    {
        question: 'What changed in llmstxt.org v2.1 (Base URL header, subfolder indexes, and HTTP Link headers)?',
        answer:
            'As far as we know, the original llmstxt.org proposal doesn’t define an official “v2.1” release. The name is used by some validators and tools for a few optional extras: a “Base URL:” line so root-relative links like /docs/quickstart resolve, indexes in subfolders such as /docs/llms.txt, and an HTTP Link: </llms.txt>; rel="describedby" header. This tool supports them as options (the Base URL: toggle in Tab 1, and the Link header in the Cloudflare and Nginx snippets in Tab 5). Since none of it is an official standard, check that the tools you care about understand it before you rely on it.',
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
            'Create an llms.txt from your site, a sitemap or HTML, check it with the 12-point validator and 1-click Auto-Fix, set rules for 45 AI crawlers in robots.txt, and export 10 deployment formats.',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Auto-Fill from Your Site, Load a Sample, or Import a Local Sitemap XML or Existing Draft',
                text: 'Type your domain and use Auto-fill from my website, or enter your site name and summary by hand. You can also open a labelled example, or paste/upload a sitemap.xml (up to 5,000 URLs), RSS feed, raw HTML, or an existing llms.txt / robots.txt in your browser.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'Curate H2 Sections in Tab 1 and Compile HTML to llms-full.txt in Tab 4',
                text: 'Check your # H1 title, site URL, > blockquote summary and ## H2 links, move secondary pages under ## Optional, and turn raw HTML into clean Markdown for llms-full.txt if you want a full-text bundle.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Configure the 45-Bot AI Crawler Matrix and RFC 9309 Inheritance Guard in Tab 2',
                text: 'Apply a preset such as GEO Max Visibility to allow 11 search citation bots and 6 live fetchers while blocking 28 training crawlers, opt-out tokens and bulk scrapers, with RFC 9309 Disallow inheritance switched on.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Run the Checker, Review 1-Click Auto-Fix, and Export',
                text: 'Check the 0 to 100 score and approximate token budget in Tab 3, review the Auto-Fix changes, then download llms.txt, llms-full.txt, llms-ctx.txt, robots.txt, tdmrep.json, Next.js route.ts or .xlsx in Tab 5. After uploading, use Check my site to confirm the live files.',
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
                    Need to <strong>create <code>llms.txt</code> file</strong> for your site? Enter your domain and the tool drafts one
                    from your public pages. You review and edit it before anything is downloaded. It’s an{' '}
                    <strong><code>llms.txt</code> generator free</strong> to use and needs no account. Already have a file
                    live? The same page works as an <strong><code>llms.txt</code> validator</strong> and{' '}
                    <strong><code>llms.txt</code> checker</strong>: enter your domain or paste the text, and you get a score
                    plus a line-numbered list of what to fix. The Studio also includes an{' '}
                    <strong>AI crawler <code>robots.txt</code> generator</strong>, an{' '}
                    <strong><code>llms-full.txt</code> generator</strong> and an{' '}
                    <strong><code>llms-ctx.txt</code> generator</strong>.
                </p>

                <blockquote className="p-4 my-6 bg-indigo-50/80 border-l-4 border-indigo-600 rounded-r-xl dark:bg-slate-800/80 not-italic">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Local Input Processing — No File Uploads (Privacy Disclosure):</strong> whatever you paste or
                        upload (a <code>sitemap.xml</code>, an RSS feed, HTML, or an existing <code>llms.txt</code> /{' '}
                        <code>robots.txt</code>) is processed in your browser and never sent to our servers. That’s why it
                        works for <code>localhost</code> and private staging docs.
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
                        <strong>Two features do use our server:</strong> <em>Auto-fill from my website</em> and{' '}
                        <em>Check my site</em>. For those, the URL you type goes to KivaroTools so we can fetch your public
                        pages. Auto-fill results sit in a short cache (about two minutes) and are then dropped; Check my site is
                        never cached. Requests are rate limited, and we keep basic request logs (hostname, result, timing) but
                        never page content. Your draft is saved in this browser’s local storage so a refresh doesn’t wipe it;{' '}
                        <em>Workspace menu → Clear saved data</em> erases it. (The page itself may still load ordinary site
                        analytics or third-party resources.)
                    </p>
                </blockquote>

                <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    <p>
                        Most tools only do half of this. One writes <code>llms.txt</code> and stops. Another makes a{' '}
                        <code>robots.txt</code> but treats every AI bot the same, so <strong>AI search citation bots</strong>{' '}
                        (<code>OAI-SearchBot</code>, <code>Claude-SearchBot</code>, <code>PerplexityBot</code>) get lumped in
                        with <strong>foundation model training crawlers</strong> (<code>GPTBot</code>, <code>ClaudeBot</code>,{' '}
                        <code>CCBot</code>). A third validates one file and has no idea what the other one says.
                    </p>
                    <p>
                        That gap is where the mistakes happen. You publish <code>/llms.txt</code> for AI assistants while{' '}
                        <code>robots.txt</code> quietly blocks <code>OAI-SearchBot</code>. Or you add a dedicated bot block and
                        trigger an <strong>RFC 9309 §2.2.1 group-override leak</strong>, which opens <code>/admin/</code> and{' '}
                        <code>/checkout/</code> to that bot. Looking at both files side by side catches both.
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
                            Paste or upload a <code>sitemap.xml</code>, an RSS feed or a plain list of URLs, up to{' '}
                            <code>5,000</code> locally. Pages are sorted into <code>## H2</code> sections by path (docs, API,
                            blog and so on) and <code>## Optional</code> always comes last. If your sitemap is bigger than
                            the limit, the tool says how many URLs it left out.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                            <Bot className="h-5 w-5" />
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                            45-Bot Matrix &amp; RFC 9309 Guard
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Seventeen bots sit on the search-and-fetch side (11 search citation bots, 6 live fetchers). The
                            other 28 are training crawlers, opt-out tokens and bulk scrapers. With the guard on, your global{' '}
                            <code>Disallow</code> paths are copied into every allowed bot’s group, so a named bot can’t
                            slip past them. You can import an existing <code>robots.txt</code> to audit it too.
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
                            Every draft gets a 0 to 100 score. Issues show a line number and the offending text where one
                            applies, explain why they matter, and offer a fix you can review before it’s applied. When
                            you’re happy, export Next.js <code>route.ts</code> and <code>robots.ts</code>,{' '}
                            <code>tdmrep.json</code>, an <code>.xlsx</code> inventory and the rest of the ten formats.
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
                        The Simple view walks you through this on three screens. The four steps below also cover what the
                        Advanced Studio adds, which matters most for developer docs, SaaS apps and publishers.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 1: Auto-Fill, Load a Sample, or Import Local Sitemap XML / Existing Drafts
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Type your domain and press <em>Auto-fill from my website</em>, or just enter your site name and a
                            one-line summary. If you’d rather look around first, open one of the three labelled examples (
                            <strong>AcmeCloud Docs</strong>, <strong>LuxeCart Linter Demo</strong>,{' '}
                            <strong>QuantumDigest Publisher</strong>); example data can’t be downloaded by accident. You can
                            also upload or paste your own <code>sitemap.xml</code>, RSS feed, raw HTML, or an existing{' '}
                            <code>llms.txt</code> / <code>robots.txt</code>.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 2: Curate H2 Sections &amp; Compile HTML to <code>llms-full.txt</code>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 1, read through the <code># H1</code> title, site URL, <code>&gt; blockquote</code> summary
                            and <code>## H2</code> links, and push secondary pages under <code>## Optional</code>. If you want
                            a full-text version, Tab 4 turns pasted HTML into clean Markdown and strips{' '}
                            <code>&lt;nav&gt;</code>, <code>&lt;script&gt;</code> and <code>&lt;footer&gt;</code> boilerplate.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 3: Configure the 45-Bot AI Crawler Matrix &amp; RFC 9309 Guard
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 2, pick a preset like <code>GEO Max Visibility</code> to let AI search bots and live
                            fetchers in while blocking training crawlers and bulk scrapers. Leave{' '}
                            <strong>Enforce RFC 9309 Disallow Inheritance</strong> switched on so your private paths stay
                            private inside every bot’s group.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Step 4: Run the 12-Point Checker, 1-Click Auto-Fix &amp; 10-Format Export
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            In Tab 3, check the 0 to 100 score and the approximate token budget. <strong>1-Click Auto-Fix</strong>{' '}
                            lists every change first: absolute URLs, duplicates and vague titles are ticked by default, while
                            rewording buzzwords or changing bot permissions is your call. In Tab 5, download{' '}
                            <code>llms.txt</code>, <code>llms-full.txt</code>, <code>llms-ctx.txt</code>,{' '}
                            <code>robots.txt</code>, <code>tdmrep.json</code>, Next.js <code>route.ts</code>/
                            <code>robots.ts</code> or <code>.xlsx</code>. Need to share the results? Copy a plain-text audit report in one
                            click. The last screen of the Simple view has publish guides for WordPress, Next.js / Vercel /
                            Cloudflare, Shopify and cPanel, and <em>Verify my site</em> checks the live file once you’ve
                            uploaded it.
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
                    Some hosted generators put the full-text bundle behind a paid plan, or skip it. Here, Tab 4 is a free
                    HTML-to-Markdown compiler that runs in your browser. It drops <code>&lt;nav&gt;</code>,{' '}
                    <code>&lt;script&gt;</code>, <code>&lt;style&gt;</code> and <code>&lt;footer&gt;</code> markup, keeps
                    headings, code blocks and lists, and builds <code>llms-full.txt</code> (the pages joined as Markdown) and{' '}
                    <code>llms-ctx.txt</code> (the same pages wrapped in{' '}
                    <code>&lt;project&gt;&lt;documents&gt;&lt;document&gt;</code> XML) in one pass.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms.txt</code> (Index)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            A short Markdown index: an <code># H1</code> title, a one-line <code>&gt; blockquote</code>{' '}
                            summary and curated <code>## H2</code> links. Small enough for an agent to read first.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms-full.txt</code> (Full Bundle)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            The cleaned Markdown of your main pages in a single file, so a coding agent can pull your core
                            docs in one request.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white"><code>/llms-ctx.txt</code> (XML Context)</h3>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Each page wrapped in XML tags, ready to paste into a prompt in Claude, ChatGPT or Gemini.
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
                        Paste a draft into Tab 3 to <strong>validate <code>llms.txt</code></strong> and get a 0 to 100 score,
                        or use <em>Check my site</em> to test the file that’s actually live. The live check reads the HTTP
                        status, redirects, content type, size, your <code>robots.txt</code>, whether AI search bots are
                        blocked, and a sample of your links, then lists every issue with its line and column and the
                        offending text. <em>Fix in Studio</em> loads the live file into the editor so you can correct it. The
                        built-in <strong><code>llms.txt</code> token counter</strong> is an estimate (characters, not a real
                        tokenizer) set against 32K, 128K, 200K and 1M context sizes. Anything that can be fixed automatically
                        is listed first, and you decide what to apply:
                    </p>
                </div>

                {/* Before vs After Example 1 */}
                <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-indigo-600 text-white text-xs font-mono">Worked Example</span>{' '}
                        <span>
                            Pre-Publish Validator Repair: Broken Draft (Relative URLs &amp; Fluff) → Valid <code>llmstxt.org</code> v2
                        </span>
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200">
                            <div className="text-rose-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                BEFORE: Invalid Draft (Relative Links, Buzzwords &amp; Vague Anchors)
                            </div>
                            <pre tabIndex={0} className="leading-relaxed overflow-x-auto max-w-full">{`## Welcome to AcmeCloud!
> Our revolutionary world-class platform supercharges your workflow!

- [Click here](/docs/quickstart): Our cutting-edge guide.
- [Read more](/api/authentication): Best-in-class security.`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300">
                            <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                AFTER: Cleaned-Up llmstxt.org-Style Output
                            </div>
                            <pre tabIndex={0} className="leading-relaxed overflow-x-auto max-w-full">{`# AcmeCloud Edge Runtime & SDK

> Serverless WebAssembly compute platform, TypeScript SDK, and REST API reference.

## Core Documentation

- [Quickstart & CLI Installation](https://docs.example.com/docs/quickstart): Install acme-cli and deploy edge functions.

## API & SDK Reference

- [REST API v2 Authentication](https://docs.example.com/api/authentication): Bearer RS256 JWT tokens and HMAC webhooks.`}</pre>
                        </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Here’s how that example behaves in the tool. Swap <code>example.com</code> for a real domain and set
                        it as the site URL, and the BEFORE draft scores 70. The default Auto-Fix changes (absolute URLs,
                        clearer link titles) bring it to 90. The AFTER version also has a proper H1 and descriptions written
                        by hand, which is what gets it to 100. While <code>example.com</code> is still in the file, downloads
                        stay blocked on purpose.
                    </p>
                </div>

                {/* 12-Point Linter Table */}
                <div tabIndex={0} className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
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
                                ['4', 'RELATIVE_URL_IN_LLMS_TXT', 'HIGH', 'llms.txt', 'Flags relative paths (/docs/api) when no Base URL: line is set, plus malformed URLs. Auto-Fix resolves them against your site URL.'],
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
                        <strong><code>robots.txt</code> validator</strong> for a file you already have. It catches retired
                        tokens and RFC 9309 inheritance leaks; it can’t tell you whether one specific URL would be allowed. If
                        you want to <strong>block AI crawlers <code>robots.txt</code></strong>-style without losing AI search
                        traffic, the split that matters is between bots that answer questions or send visitors (17 here: the
                        search citation bots and live fetchers) and bots that collect training data (28: training crawlers,
                        opt-out tokens and bulk scrapers). Allow the first group, block the second, and you keep AI search
                        referrals while signalling a training opt-out across all 45 user-agents. Remember that{' '}
                        <code>robots.txt</code> is a request, not enforcement:
                    </p>
                </div>

                <div tabIndex={0} className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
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
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-bold">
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
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-bold">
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
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-400 font-bold">
                                    BLOCK to opt out of training (per Google and Apple docs, no effect on Search indexing)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-amber-800 dark:text-amber-400">
                                    4. Foundation Model Training Crawlers (12)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    GPTBot, ClaudeBot, Meta-ExternalAgent, Amazonbot, Cohere-ai, cohere-training-data-crawler, DeepSeekBot, GrokBot, xAI-Bot, PanguBot, AI2Bot, Ai2Bot-Dolma
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Collect web text for foundation language model pre-training corpora.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-400 font-bold">
                                    BLOCK (Unless open-source SDK docs)
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-400">
                                    5. Bulk Dataset Scrapers &amp; Brokers (14)
                                </th>
                                <td className="p-3 font-mono border border-slate-200 dark:border-slate-700">
                                    CCBot, Bytespider, Diffbot, ImagesiftBot, omgili, omgilibot, PetalBot, TimpiBot, VelenPublicWebCrawler, Kangaroo Bot, Scrapy, img2dataset, FriendlyCrawler, ICC-Crawler
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700">
                                    Archive or resell large web datasets without generating direct search referral traffic.
                                </td>
                                <td className="p-3 border border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-400 font-bold">
                                    BLOCK in robots.txt &amp; Edge WAF
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* RFC 9309 Before vs After */}
                <div className="space-y-3 pt-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <Terminal className="h-4 w-4 text-emerald-700 shrink-0" />
                        <span>Publisher AI Policy: Preventing RFC 9309 Specific-Group Override Leaks</span>
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-slate-200">
                            <div className="text-rose-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                BEFORE: RFC 9309 Leak (OAI-SearchBot Ignores User-agent: * Disallow!)
                            </div>
                            <pre tabIndex={0} className="leading-relaxed overflow-x-auto max-w-full">{`User-agent: *
Disallow: /admin/
Disallow: /checkout/

# BUG: Under RFC 9309, OAI-SearchBot ignores User-agent: *
# and is now allowed to crawl /admin/ and /checkout/!
User-agent: OAI-SearchBot
Allow: /`}</pre>
                        </div>

                        <div className="min-w-0 rounded-2xl bg-slate-950 p-4 border border-slate-800 text-xs font-mono text-emerald-300">
                            <div className="text-emerald-400 font-bold mb-2 pb-1.5 border-b border-slate-800">
                                AFTER: RFC 9309 Inheritance-Safe + IETF AIPREF robots.txt
                            </div>
                            <pre tabIndex={0} className="leading-relaxed overflow-x-auto max-w-full">{`User-agent: *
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
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        <code>Content-Usage</code> comes from the IETF AIPREF work, which is still a draft. Treat it as a
                        signal, not a rule crawlers have to follow.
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
                        <FileSpreadsheet className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                        <h2
                            id="llms-txt-export-deliverables"
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                        >
                            10 Deployment Exports: Next.js <code>route.ts</code>/<code>robots.ts</code>, Cloudflare/Nginx, <code>ai.txt</code> &amp; W3C <code>tdmrep.json</code>
                        </h2>
                    </div>
                    <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        Tab 5 turns your workspace into ten files you can deploy, including a free{' '}
                        <strong><code>tdmrep.json</code> generator</strong> for W3C TDMRep signals and spreadsheets guarded
                        against CWE-1236 formula injection:
                    </p>
                </div>

                <div tabIndex={0} className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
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
                                ['1', 'llms.txt', '/llms.txt', 'Curated Markdown index (# H1, optional Base URL: line, > blockquote, ## H2 lists, ## Optional)'],
                                ['2', 'llms-full.txt', '/llms-full.txt', 'Full-text concatenated Markdown documentation bundle compiled from Tab 1 & Tab 4'],
                                ['3', 'llms-ctx.txt', '/llms-ctx.txt', 'XML-tagged (<project><documents><document>) context file for direct LLM prompts'],
                                ['4', 'robots.txt', '/robots.txt', 'RFC 9309 crawler rules across 45 AI & web search bots + IETF Content-Usage (draft)'],
                                ['5', 'ai.txt', '/ai.txt', 'Per-extension AI training and inference preferences. Experimental, informal format; not an adopted standard.'],
                                ['6', 'tdmrep.json', '/.well-known/tdmrep.json', 'W3C TDM Reservation Protocol JSON (technical rights-reservation signal only; not legal advice)'],
                                ['7', 'Next.js Handlers', 'app/llms.txt/route.ts & app/robots.ts', 'Next.js App Router TypeScript route handler & MetadataRoute.Robots config'],
                                ['8', 'Edge & Server Config', 'Cloudflare WAF / _headers / nginx.conf', 'WAF user-agent match expression, Link: </llms.txt>; rel="describedby" and X-Robots-Tag headers, plus Content-Usage / TDM headers when those toggles are on'],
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
                    and the IETF <code>Content-Usage</code> lines are technical, machine-readable opt-out signals. They
                    aren’t legal advice and they don’t guarantee compliance with EU Directive 2019/790. Both stay off
                    unless you switch them on (or pick the EU DSM &amp; IETF AIPREF preset), and <code>ai.txt</code> and <code>Content-Usage</code> are experimental, so no
                    crawler is obliged to honor them.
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
                    We’d rather not print a competitor scorecard that’s out of date by next month, so this compares
                    approaches instead of products. Which one fits depends on what you’re doing:
                </p>
                <div tabIndex={0} className="w-full mt-5 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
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
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    These are broad generalizations, not a review of any single product. Features and limits change, so check
                    current terms before you decide.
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
                        A reality check first: <code>llms.txt</code> is an emerging convention, not a Google ranking
                        factor, and it doesn’t guarantee citations in ChatGPT or Perplexity. Where it clearly helps today is
                        with coding assistants and documentation agents that want a clean, low-token index of your docs.
                        Access control is a different job. <code>robots.txt</code> and edge WAF rules handle that, and{' '}
                        <code>robots.txt</code> is voluntary, so your server logs are the only proof of who obeyed. Six
                        mistakes worth avoiding:
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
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
                                <span className="ml-2 text-slate-600 group-open:rotate-180 transition-transform shrink-0">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Generate permanent vector SVG, PDF, and PNG QR codes for documentation links and product packaging.
                        </p>
                    </Link>
                </div>
            
            {/* W8: Methodology, Honest Limits, Changelog & Issue Reporting */}
            <section
                aria-labelledby="llms-txt-methodology-heading"
                className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
                <h2
                    id="llms-txt-methodology-heading"
                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                >
                    How the Checks Work, Honest Limits &amp; Changelog
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                        <h3 className="font-bold text-slate-900 dark:text-white">How Deterministic Checks Work</h3>
                        <p className="mt-1.5">
                            The 12 core rules and 2 safety checks are plain TypeScript. Pasted drafts are checked in your browser;
                            Check my site runs the same rules on our server against the file it fetched. They read
                            your file against the <code>llmstxt.org</code> Markdown structure and the group-selection and
                            path-matching rules in <code>RFC 9309</code>, so the same input always gives the same result. The
                            live checks behind <code>/api/llms-inspect</code> look at the HTTP status, <code>Content-Type</code>,
                            redirects (up to 3 hops), up to 10 links on your own domain, and your live{' '}
                            <code>robots.txt</code>. Nothing we fetch is kept beyond the short Auto-fill cache.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                        <h3 className="font-bold text-slate-900 dark:text-white">Honest Scope &amp; Limits</h3>
                        <p className="mt-1.5">
                            <code>llms.txt</code> is an emerging convention, not a search ranking factor. <code>robots.txt</code>{' '}
                            is a request, so use WAF rules or authentication for hard blocks. <code>Content-Usage</code> (IETF
                            AIPREF) and <code>ai.txt</code> are experimental and off by default. For live fetches, localhost and
                            private IP addresses are blocked, but a public hostname that secretly points at a private address
                            (the <code>nip.io</code> trick) can’t be ruled out before the request is made. The validator checks
                            your files; it can’t tell you whether a particular AI system will use them.
                        </p>
                    </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <div>
                        <strong className="text-slate-900 dark:text-white">Changelog, December 2026:</strong> Check my site now lists every issue with its line and
                        column and can load the live file into the editor. The last step of the Simple view has publish guides
                        for WordPress, Next.js, Shopify and cPanel. The live checker accepts JSON requests from this site only,
                        caps request size and is rate limited. TDM-Reservation and Content-Usage signals stay off until you turn
                        them on, and the Advanced Studio loads on demand. The engine and API route are covered by an automated
                        test suite.
                    </div>
                    <a
                        href="/contact"
                        className="font-semibold text-indigo-600 underline hover:text-indigo-700 dark:text-indigo-400"
                    >
                        Found a bug? Tell us →
                    </a>
                </div>
            </section>
        </section>
        </article>
    );
}