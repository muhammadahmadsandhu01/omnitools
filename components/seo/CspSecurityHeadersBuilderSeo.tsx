import React from 'react';
import Link from 'next/link';

export const CSP_SECURITY_HEADERS_FAQS = [
    {
        question: 'What is a Content-Security-Policy (CSP) header and how does it prevent XSS attacks?',
        answer:
            'Content-Security-Policy (CSP) is a W3C HTTP response header that tells browsers which origins are allowed to execute JavaScript, load stylesheets, render frames, or submit forms. Even if an attacker injects an inline <script> tag into HTML, an enforcing CSP without unsafe-inline blocks the browser from executing it.',
    },
    {
        question: 'Why does the OWASP Audit flag unsafe-inline and unsafe-eval in script-src?',
        answer:
            'Allowing unsafe-inline in script-src without a cryptographic nonce or SHA hash lets injected inline scripts execute, defeating CSP\'s primary XSS defense. Allowing unsafe-eval enables eval() and new Function(). Use the SHA Hash & Nonce Studio tab to generate SHA-256/384/512 hashes or a 128-bit CSPRNG nonce instead.',
    },
    {
        question: 'How does strict-dynamic change the Live CSP Resource URL Simulator?',
        answer:
            'Under W3C CSP Level 3, adding strict-dynamic to script-src causes modern browsers to ignore host allowlists, schemes, and self for parser-inserted <script src="..."> tags. The URL Simulator reflects this behavior by marking URL-based script loads as BLOCKED under strict-dynamic until a matching nonce or hash is attached (or the script is loaded dynamically by an already-trusted script).',
    },
    {
        question: 'Why are public CDNs like cdnjs.cloudflare.com or ajax.googleapis.com flagged under CSP-007?',
        answer:
            'Shared public script CDNs host legacy libraries and JSONP endpoints that attackers can abuse to bypass host-based allowlists. The auditor matches known bypass domains on exact hostname or subdomain boundaries (avoiding false positives on unrelated domains) and lets you remove them with Fix This Finding or 1-Click Auto-Harden to A+.',
    },
    {
        question: 'What is the difference between Content-Security-Policy and Content-Security-Policy-Report-Only?',
        answer:
            'Content-Security-Policy actively blocks violating scripts and resources in the browser, while Content-Security-Policy-Report-Only logs violations to your reporting endpoint without breaking functionality. You can toggle Report-Only in the workbench to stage a rollout before switching to enforcing mode.',
    },
    {
        question: 'Why does the score banner track a 4 KB and 8 KB total header byte budget?',
        answer:
            'Reverse proxies and CDNs enforce response header buffer limits—Nginx defaults to a 4 KB proxy buffer, and many load balancers warn or fail around 8 KB. The Total Headers meter sums all active security headers so you can spot header bloat before deploying.',
    },
    {
        question: 'Can I audit an existing website\'s headers or a single HTTP header line?',
        answer:
            'Yes. Click "Import & Audit Existing Headers" and paste a full multi-line curl -I block, a raw CSP string, or even a single non-CSP header such as Strict-Transport-Security. Single non-CSP headers update cleanly without wiping your existing CSP directives, and duplicate CSP headers trigger an explicit warning.',
    },
    {
        question: 'Which frameworks and web servers are supported in the 12-target exporter?',
        answer:
            'The Production Deployment Config Exporter generates ready-to-use files for Next.js (next.config.ts), Next.js Middleware (Edge-safe per-request nonce using btoa(crypto.randomUUID())), Cloudflare Pages (_headers), Cloudflare Worker, Nginx, Apache (.htaccess), Vercel (vercel.json), Netlify (netlify.toml), Express (Helmet v8), AWS CloudFront JSON, HTML <meta> Tag, and Raw HTTP Headers.',
    },
    {
        question: 'Why are frame-ancestors, report-uri, report-to, and sandbox omitted from the HTML <meta> Tag export?',
        answer:
            'Browsers ignore frame-ancestors, report-uri, report-to, sandbox, and Content-Security-Policy-Report-Only when delivered inside an HTML <meta http-equiv="Content-Security-Policy"> tag. The exporter automatically strips unsupported directives, escapes HTML attribute characters, and adds an HTML comment noting which directives require HTTP response headers.',
    },
    {
        question: 'Does KivaroTools send my security policies, inline scripts, or JSON backups to a server?',
        answer:
            'No. All CSP parsing, 18-rule OWASP auditing, Web Crypto SHA-256/384/512 hashing, CSPRNG nonce generation, URL simulation, violation JSON analysis, and config exports run locally in your browser with zero server uploads.',
    },
];

export default function CspSecurityHeadersBuilderSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: CSP_SECURITY_HEADERS_FAQS.map((item) => ({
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

            {/* Intro */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Build, Audit &amp; Deploy A+ Content-Security-Policy (CSP) &amp; OWASP HTTP Security Headers
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Configure strict Content-Security-Policy (CSP Level 3) directives and OWASP HTTP security headers
                    in one browser-local workbench—without breaking analytics, payment checkouts, or third-party auth.
                    The tool starts at a strict A+ baseline (<code className="text-xs">100 / 100</code>) and lets you
                    merge 16 service presets, reverse-parse existing <code className="text-xs">curl -I</code> headers,
                    remediate individual findings in one click, simulate resource URLs, and export drop-in configs for 12
                    deployment targets.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    Every parse, 18-rule OWASP check, Web Crypto SHA-256/384/512 inline hash calculation, 128-bit CSPRNG
                    nonce, and configuration export runs client-side in your browser with zero server uploads.
                </p>
            </div>

            {/* Step-by-Step Workflow */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Build or Audit Your Security Headers in 5 Steps
                </h2>
                <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong>Start from A+ or import existing headers:</strong> Keep the default strict zero-trust
                        baseline, or click <strong>Import &amp; Audit Existing Headers</strong> to paste a raw CSP string,
                        a single header line, or a full <code className="text-xs">curl -I</code> response block.
                    </li>
                    <li>
                        <strong>Merge your third-party stack:</strong> Filter <strong>1-Click Service Presets (Merge Safe)</strong>{' '}
                        by category (<em>Starter</em>, <em>Analytics</em>, <em>Payments &amp; Ads</em>, <em>Fonts &amp; Media</em>,{' '}
                        <em>Auth &amp; Cloud</em>) to merge domains for Google Analytics 4, Stripe, Google Fonts, Sentry,
                        Supabase, Auth0, Clerk, Firebase, and more without wiping custom origins.
                    </li>
                    <li>
                        <strong>Tune directives and core HTTP headers:</strong> Use the <strong>CSP Directives</strong> tab
                        (with directive search, <strong>Active Only</strong> filter, and <strong>Copy CSP</strong>) and the{' '}
                        <strong>HTTP &amp; Permissions Headers</strong> tab (HSTS, <code className="text-xs">X-Frame-Options</code>,{' '}
                        <code className="text-xs">Referrer-Policy</code>, COOP/COEP/CORP, and 10{' '}
                        <code className="text-xs">Permissions-Policy</code> controls). Press <code className="text-xs">Ctrl/⌘+Z</code>{' '}
                        or click <strong>Undo</strong> to revert up to 25 changes.
                    </li>
                    <li>
                        <strong>Resolve audit findings and test URLs:</strong> Open <strong>OWASP Audit</strong> to apply
                        surgical per-rule fixes with <strong>Fix This Finding</strong> (or use{' '}
                        <strong>1-Click Auto-Harden to A+</strong> with a Before/After diff). Then verify URLs or paste
                        browser violation JSON in <strong>URL Simulator &amp; Violation Debugger</strong>.
                    </li>
                    <li>
                        <strong>Export and back up:</strong> Pick one of the 12 targets under{' '}
                        <strong>Production Deployment Config Exporter (12 Targets)</strong> to copy or download your
                        file, or save a team snapshot with <strong>Share Policy Link</strong> or{' '}
                        <strong>Export JSON</strong> / <strong>Import JSON</strong>.
                    </li>
                </ol>
            </div>

            {/* Key Capabilities + OWASP Quick Reference */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        Workbench Capabilities &amp; OWASP Quick Reference
                    </h2>
                    <p className="text-sm leading-relaxed">
                        Alongside visual directive editing and 12 deployment exporters, the workbench includes an 18-rule
                        OWASP auditor (<code className="text-xs">CSP-001</code>–<code className="text-xs">CSP-012</code> and{' '}
                        <code className="text-xs">HDR-001</code>–<code className="text-xs">HDR-006</code>) with per-finding
                        one-click remediation, a live <strong>Total Headers</strong> byte budget meter highlighting{' '}
                        <code className="text-xs">4 KB</code> (Nginx default) and <code className="text-xs">8 KB</code>{' '}
                        reverse-proxy thresholds, a Web Crypto <strong>SHA Hash &amp; Nonce Studio</strong>, and a W3C CSP
                        Level 3 resource simulator.
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Header</th>
                                <th className="py-3 px-4 font-semibold">Recommended A+ Value</th>
                                <th className="py-3 pl-4 font-semibold">Attack Mitigated</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">Content-Security-Policy</td>
                                <td className="py-3 px-4 font-mono text-xs">default-src &apos;self&apos;; object-src &apos;none&apos;; base-uri &apos;self&apos;; frame-ancestors &apos;none&apos;</td>
                                <td className="py-3 pl-4">XSS, Data Injection, Clickjacking</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">Strict-Transport-Security</td>
                                <td className="py-3 px-4 font-mono text-xs">max-age=63072000; includeSubDomains; preload</td>
                                <td className="py-3 pl-4">SSL Stripping &amp; Downgrade MITM</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">X-Content-Type-Options</td>
                                <td className="py-3 px-4 font-mono text-xs">nosniff</td>
                                <td className="py-3 pl-4">MIME-Sniffing Script Execution</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">Referrer-Policy</td>
                                <td className="py-3 px-4 font-mono text-xs">strict-origin-when-cross-origin</td>
                                <td className="py-3 pl-4">URL Token &amp; Query Leakage</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">Permissions-Policy</td>
                                <td className="py-3 px-4 font-mono text-xs">camera=(), microphone=(), geolocation=()</td>
                                <td className="py-3 pl-4">Unauthorized Hardware API Access</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-mono font-semibold">Cross-Origin-Opener-Policy</td>
                                <td className="py-3 px-4 font-mono text-xs">same-origin</td>
                                <td className="py-3 pl-4">XS-Leaks &amp; Cross-Origin Window Access</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Worked Examples (Fictional Sample Data) */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Examples (Fictional Sample Policies)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Sample 1: Hardening a Legacy Header Block (app.example.com)
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Pasting a sample legacy block containing{' '}
                            <code className="font-mono">script-src &apos;self&apos; &apos;unsafe-inline&apos; &apos;unsafe-eval&apos; https://cdnjs.cloudflare.com</code>,{' '}
                            <code className="font-mono">Strict-Transport-Security: max-age=86400</code>, and{' '}
                            <code className="font-mono">Referrer-Policy: unsafe-url</code> flags{' '}
                            <code className="font-mono">CSP-004</code>, <code className="font-mono">CSP-005</code>,{' '}
                            <code className="font-mono">CSP-007</code>, <code className="font-mono">HDR-002</code>, and{' '}
                            <code className="font-mono">HDR-004</code>. Clicking <strong>Fix This Finding</strong> resolves
                            individual issues, or <strong>1-Click Auto-Harden to A+</strong> strips unsafe tokens and CDN
                            bypass hosts, sets HSTS to 2 years, and displays a header-by-header Before/After diff.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Sample 2: Edge-Safe Nonce CSP in Next.js App Router
                        </h3>
                        <p className="text-xs leading-relaxed">
                            Selecting <strong>Next.js Middleware (Nonce)</strong> in the exporter emits an Edge-runtime
                            compatible <code className="font-mono">middleware.ts</code> using{' '}
                            <code className="font-mono">btoa(crypto.randomUUID())</code> (avoiding Node-only{' '}
                            <code className="font-mono">Buffer</code>) and injecting{' '}
                            <code className="font-mono">&apos;nonce-$&#123;nonce&#125;&apos; &apos;strict-dynamic&apos;</code>{' '}
                            into <code className="font-mono">script-src</code>. Testing a third-party script URL for{' '}
                            <code className="font-mono">https://app.example.com</code> in the simulator confirms that host
                            allowlists are ignored under <code className="font-mono">&apos;strict-dynamic&apos;</code> until
                            a matching nonce or hash is attached.
                        </p>
                    </div>
                </div>
            </div>

            {/* Privacy, Limits & Common Pitfalls */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Privacy Architecture, Limits &amp; Common Deployment Pitfalls
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed">
                    <div className="space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Browser-Local Execution &amp; Validation Caps
                        </h3>
                        <ul className="list-disc pl-5 space-y-1.5">
                            <li>
                                Hashing uses the browser&apos;s native <code className="text-xs">crypto.subtle.digest</code>{' '}
                                API (normalizing CRLF to LF per HTML spec) and nonces use{' '}
                                <code className="text-xs">crypto.getRandomValues()</code>.
                            </li>
                            <li>
                                <strong>Import JSON</strong> enforces a <code className="text-xs">32 KB</code> pre-read
                                file-size cap; <strong>Share Policy Link</strong> (<code className="text-xs">#cfg=</code>)
                                enforces a <code className="text-xs">24 KB</code> token / <code className="text-xs">16 KB</code>{' '}
                                decoded JSON cap, strips CR/LF characters, and whitelists all directives and enums.
                            </li>
                            <li>
                                Validation caps policies at <code className="text-xs">200</code> tokens per directive and{' '}
                                <code className="text-xs">512</code> characters per token; Undo retains the last{' '}
                                <code className="text-xs">25</code> states.
                            </li>
                        </ul>
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Honest Limitations &amp; Common Mistakes
                        </h3>
                        <ul className="list-disc pl-5 space-y-1.5">
                            <li>
                                <strong>No live remote URL fetching:</strong> Because the tool runs 100% client-side, it
                                cannot fetch headers directly from remote domains—paste output from{' '}
                                <code className="text-xs">curl -I https://your-domain.com</code> or browser DevTools.
                            </li>
                            <li>
                                <strong>No hosted report collector:</strong> Violation JSON debugging works on pasted{' '}
                                <code className="text-xs">report-uri</code> or Reporting API payloads; it does not host a
                                live ingestion endpoint.
                            </li>
                            <li>
                                <strong>Avoid deploying enforcing CSP blind:</strong> Start with <strong>Report-Only</strong>{' '}
                                checked, keep combined headers below the <code className="text-xs">4 KB</code> Nginx buffer
                                mark, and never rely on an HTML <code className="text-xs">&lt;meta&gt;</code> tag for{' '}
                                <code className="text-xs">frame-ancestors</code> or HSTS.
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Neutral Competitor Comparison */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Other CSP &amp; Security Header Tools
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed">
                    Different security header workflows require different tools—live scanners check deployed domains, SaaS
                    collectors aggregate production violation streams, and local builders author and export configs before
                    deployment.
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-3 font-semibold">Tool</th>
                                <th className="py-3 px-3 font-semibold">Access &amp; Pricing</th>
                                <th className="py-3 px-3 font-semibold">Processing</th>
                                <th className="py-3 pl-3 font-semibold">Primary Focus</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">KivaroTools CSP Builder</td>
                                <td className="py-3 px-3">Free, no sign-up</td>
                                <td className="py-3 px-3">100% browser-local</td>
                                <td className="py-3 pl-3">Visual CSP + HTTP headers builder, 18-rule OWASP linter with 1-click fixes, SHA/nonce studio, URL simulator, 16 presets &amp; 12 deployment exporters.</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">Report URI Free Tools</td>
                                <td className="py-3 px-3">Free tools, no sign-up</td>
                                <td className="py-3 px-3">Separate web tool pages</td>
                                <td className="py-3 pl-3">Dedicated single-purpose pages for CSP Builder, CSP Analyser, CSP Hash, Permissions Policy Builder, and HSTS Check.</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">Google CSP Evaluator</td>
                                <td className="py-3 px-3">Free / open-source</td>
                                <td className="py-3 px-3">Library &amp; web evaluator</td>
                                <td className="py-3 pl-3">Deep CSP syntax and bypass evaluation (strict-dynamic, nonce/hash, unsafe-inline fallback checks); CSP evaluation only.</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">SecurityHeaders.com</td>
                                <td className="py-3 px-3">Free web scan; paid API key</td>
                                <td className="py-3 px-3">Server-side live URL scan</td>
                                <td className="py-3 pl-3">Scans live public URLs and grades 6 HTTP security headers (HSTS, CSP, Permissions-Policy, Referrer-Policy, X-Content-Type-Options, X-Frame-Options).</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">MDN HTTP Observatory</td>
                                <td className="py-3 px-3">Free web scan &amp; v2 API</td>
                                <td className="py-3 px-3">Server-side live scan (public domain history)</td>
                                <td className="py-3 pl-3">Automated live domain assessment running 10 security header tests with letter grading and CI-friendly JSON API.</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">Csper</td>
                                <td className="py-3 px-3">Paid SaaS (14-day free trial)</td>
                                <td className="py-3 px-3">Hosted SaaS endpoints</td>
                                <td className="py-3 pl-3">Hosted report-uri violation ingestion (100k–1M+ reports/mo across tiers), grouping, classification, alerting, plus analyzer and hash utilities.</td>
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
                    {CSP_SECURITY_HEADERS_FAQS.map((faq, idx) => (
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

            {/* Internal Related Developer Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related Browser-Local DevSecOps &amp; Security Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/developer/jwt-debugger"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        JWT, PASETO &amp; SAML 2.0 Security Debugger →
                    </Link>
                    <Link
                        href="/developer/har-analyzer"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        HAR Network Analyzer &amp; Secret Sanitizer →
                    </Link>
                    <Link
                        href="/developer/openapi-to-typescript"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        OpenAPI to TypeScript &amp; Zod Generator →
                    </Link>
                    <Link
                        href="/developer/password-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        CSPRNG Password &amp; Hash Generator →
                    </Link>
                </div>
            </div>
        </section>
    );
}