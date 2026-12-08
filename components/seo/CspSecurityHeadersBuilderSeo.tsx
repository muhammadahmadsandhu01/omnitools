import React from 'react';
import Link from 'next/link';

export const CSP_SECURITY_HEADERS_FAQS = [
    {
        question: 'What is a Content-Security-Policy (CSP) header and how does it prevent XSS attacks?',
        answer:
            'Content-Security-Policy (CSP) is a W3C HTTP response header that instructs web browsers which origins are allowed to execute JavaScript, load styles, render frames, or submit forms. Even if an attacker injects a malicious <script> tag into your HTML, a strict CSP without unsafe-inline blocks the browser from executing it.',
    },
    {
        question: 'Why does the OWASP linter flag unsafe-inline and unsafe-eval in script-src?',
        answer:
            'Adding unsafe-inline to script-src without a cryptographic nonce or SHA hash allows any injected inline script to execute, defeating CSP\'s primary XSS protection. Similarly, unsafe-eval enables eval() and new Function(), widening DOM-XSS impact. Use our built-in SHA-256 hash or 128-bit CSPRNG nonce generator instead.',
    },
    {
        question: 'Why are public CDNs like cdnjs.cloudflare.com or ajax.googleapis.com flagged in script-src?',
        answer:
            'Public script CDNs host legacy libraries (such as AngularJS) and JSONP endpoints that attackers can abuse to bypass host-based allowlists. Google\'s CSP Evaluator recommends pairing strict-dynamic with per-request nonces or hashes instead of trusting broad CDN hostnames.',
    },
    {
        question: 'What is the difference between Content-Security-Policy and Content-Security-Policy-Report-Only?',
        answer:
            'Content-Security-Policy actively blocks violating scripts and resources in the browser, whereas Content-Security-Policy-Report-Only logs violations to your reporting endpoint without breaking the page. Always deploy Report-Only first in production to verify third-party scripts before switching to enforcing mode.',
    },
    {
        question: 'What makes a Strict-Transport-Security (HSTS) header eligible for hstspreload.org?',
        answer:
            'To qualify for browser HSTS preload lists, your header must specify max-age of at least 31536000 seconds (1 year; 63072000 / 2 years recommended), includeSubDomains, and the preload directive—all served over HTTPS.',
    },
    {
        question: 'How do Cross-Origin-Opener-Policy (COOP) and Cross-Origin-Embedder-Policy (COEP) enable SharedArrayBuffer?',
        answer:
            'Modern browsers require crossOriginIsolated mode to unlock high-resolution timers and SharedArrayBuffer (used by WebAssembly multi-threading like FFmpeg.wasm). Setting Cross-Origin-Opener-Policy: same-origin together with Cross-Origin-Embedder-Policy: require-corp (or credentialless) activates cross-origin isolation.',
    },
    {
        question: 'Can I audit an existing website\'s headers with this tool?',
        answer:
            'Yes. Click "Import & Audit Existing Headers" and paste either a single Content-Security-Policy string or a complete multi-line HTTP response headers block copied from curl -I or Chrome DevTools. The engine reverse-parses every directive and runs all 18 OWASP checks locally.',
    },
    {
        question: 'Which frameworks and web servers can I export configs for?',
        answer:
            'You can export copy-paste production configs for 12 targets: Next.js (next.config.ts), Next.js App Router Middleware (per-request nonce), Cloudflare Pages (_headers), Cloudflare Workers, Nginx, Apache (.htaccess), Vercel (vercel.json), Netlify (netlify.toml), Express.js (Helmet v8), AWS CloudFront ResponseHeadersPolicy JSON, HTML <meta> tag, and Raw HTTP headers.',
    },
    {
        question: 'Why should object-src be set to none and base-uri to self?',
        answer:
            'object-src \'none\' blocks legacy browser plugins (<object>, <embed>) that can execute arbitrary code outside JavaScript restrictions. base-uri \'self\' prevents attackers from injecting a <base href="https://evil.com/"> element that hijacks relative script URLs on the page.',
    },
    {
        question: 'Does KivaroTools send my security policies or inline scripts to a server?',
        answer:
            'No. Every CSP parse, OWASP lint check, Web Crypto SHA-256/384/512 inline hash calculation, CSPRNG nonce generation, and config export runs 100% locally in your browser with zero network requests.',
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Build, Audit &amp; Deploy A+ Content-Security-Policy (CSP) &amp; OWASP HTTP Security Headers
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Misconfigured HTTP response headers are one of the fastest ways for cross-site scripting (XSS),
                    clickjacking, MIME-type sniffing, and SSL-stripping attacks to compromise modern web applications. Yet
                    hand-writing CSP Level 3 directives across Next.js, Cloudflare Workers, Nginx, and AWS CloudFront often leads
                    to broken analytics, blocked Stripe checkouts, or overly permissive <code className="text-xs">&apos;unsafe-inline&apos;</code>{' '}
                    fallbacks that silently disable protection.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools combines a visual CSP Level 3 builder, a reverse HTTP header parser, an 18-rule OWASP / Google
                    CSP Evaluator vulnerability linter, a Web Crypto SHA-256/384/512 inline script/style hasher, a live CSP Resource URL Simulator, 16 service presets, and a 12-target
                    deployment config generator—all running 100% client-side in your browser.
                </p>
            </div>

            {/* Essential Headers Matrix */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    OWASP Top HTTP Security Headers Quick Reference
                </h2>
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