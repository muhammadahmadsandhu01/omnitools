/**
 * KivaroTools Client-Side CSP & HTTP Security Headers Builder, Parser & OWASP Linter Engine (v2.0)
 *
 * 100% browser-local Content-Security-Policy Level 3 builder, reverse header parser,
 * 18-rule OWASP / CSP Evaluator vulnerability auditor (A+ to F grade), cryptographic
 * SHA-256/384/512 inline script/style hash & CSPRNG nonce generator, live CSP Resource URL
 * allow/block simulator, 16 service presets, and 12 production deployment config exporters
 * (Next.js Config, Next.js Nonce Middleware, Cloudflare Pages/Worker, Nginx, Apache,
 * Vercel, Netlify, Express Helmet v8, AWS CloudFront, HTML Meta, Raw HTTP).
 *
 * Zero server uploads. Zero React dependencies. Strict TypeScript.
 */

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type CspDirectiveName =
    | 'default-src'
    | 'script-src'
    | 'script-src-elem'
    | 'script-src-attr'
    | 'style-src'
    | 'style-src-elem'
    | 'style-src-attr'
    | 'img-src'
    | 'font-src'
    | 'connect-src'
    | 'frame-src'
    | 'frame-ancestors'
    | 'object-src'
    | 'base-uri'
    | 'form-action'
    | 'media-src'
    | 'worker-src'
    | 'manifest-src'
    | 'child-src'
    | 'upgrade-insecure-requests'
    | 'block-all-mixed-content'
    | 'require-trusted-types-for'
    | 'trusted-types'
    | 'sandbox'
    | 'report-to'
    | 'report-uri';

export type SecurityGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type ExportTargetId =
    | 'raw_http'
    | 'nextjs_config'
    | 'nextjs_middleware'
    | 'cloudflare_headers'
    | 'cloudflare_worker'
    | 'nginx'
    | 'apache_htaccess'
    | 'vercel_json'
    | 'netlify_toml'
    | 'express_helmet'
    | 'aws_cloudfront'
    | 'html_meta';

export type ReferrerPolicyValue =
    | 'no-referrer'
    | 'no-referrer-when-downgrade'
    | 'origin'
    | 'origin-when-cross-origin'
    | 'same-origin'
    | 'strict-origin'
    | 'strict-origin-when-cross-origin'
    | 'unsafe-url';

export type PermissionsPolicyFeature =
    | 'camera'
    | 'microphone'
    | 'geolocation'
    | 'payment'
    | 'usb'
    | 'autoplay'
    | 'fullscreen'
    | 'interest-cohort'
    | 'accelerometer'
    | 'gyroscope';

export type PermissionsPolicyMode = 'none' | 'self' | 'all' | 'omit';

export interface SecurityHeadersConfig {
    cspEnabled: boolean;
    cspReportOnly: boolean;
    cspDirectives: Partial<Record<CspDirectiveName, string[]>>;
    hsts: {
        enabled: boolean;
        maxAge: number;
        includeSubDomains: boolean;
        preload: boolean;
    };
    xFrameOptions: 'DENY' | 'SAMEORIGIN' | 'OMIT';
    xContentTypeOptions: boolean;
    referrerPolicy: ReferrerPolicyValue | 'OMIT';
    permissionsPolicy: Record<PermissionsPolicyFeature, PermissionsPolicyMode>;
    coop: 'same-origin' | 'same-origin-allow-popups' | 'unsafe-none' | 'OMIT';
    coep: 'require-corp' | 'credentialless' | 'unsafe-none' | 'OMIT';
    corp: 'same-origin' | 'same-site' | 'cross-origin' | 'OMIT';
    xDnsPrefetchControl: 'off' | 'on' | 'OMIT';
}

export interface SecurityFinding {
    id: string;
    ruleCode: string;
    severity: FindingSeverity;
    header: string;
    directive?: string;
    title: string;
    detail: string;
    remediation: string;
    penalty: number;
}

export interface SecurityAuditReport {
    score: number; // 0 - 100
    grade: SecurityGrade;
    findings: SecurityFinding[];
    passedChecks: string[];
    crossOriginIsolatedReady: boolean;
    hstsPreloadEligible: boolean;
    cspByteLength: number;
}

export interface ServicePreset {
    id: string;
    name: string;
    category: 'Starter' | 'Analytics' | 'Payments & Ads' | 'Fonts & Media' | 'Auth & Cloud';
    description: string;
    directives: Partial<Record<CspDirectiveName, string[]>>;
}

export interface HeaderEntry {
    name: string;
    value: string;
}


export interface CspViolationRecommendation {
    directive: CspDirectiveName;
    blockedUri: string;
    recommendedToken: string | null;
    isInlineViolation: boolean;
    explanation: string;
    warning?: string;
}

export interface HeaderDiffItem {
    header: string;
    status: 'added' | 'modified' | 'removed' | 'unchanged';
    before: string | null;
    after: string | null;
}

export interface HardeningDiffReport {
    scoreBefore: number;
    scoreAfter: number;
    gradeBefore: SecurityGrade;
    gradeAfter: SecurityGrade;
    scoreDelta: number;
    items: HeaderDiffItem[];
}

export type CspResourceType =
    | 'script'
    | 'style'
    | 'img'
    | 'font'
    | 'connect'
    | 'frame'
    | 'media'
    | 'worker'
    | 'form';

export interface CspSimulationResult {
    allowed: boolean;
    effectiveDirective: CspDirectiveName | 'unrestricted';
    matchedToken: string | null;
    reason: string;
    suggestedToken: string | null;
    suggestedDirective: CspDirectiveName;
}

// ============================================================================
// 2. CONSTANTS, DIRECTIVE METADATA & SERVICE PRESETS
// ============================================================================

export const VALUELESS_CSP_DIRECTIVES: readonly CspDirectiveName[] = [
    'upgrade-insecure-requests',
    'block-all-mixed-content',
];

export const ALL_CSP_DIRECTIVES: readonly {
    name: CspDirectiveName;
    label: string;
    description: string;
    valueless?: boolean;
}[] = [
        { name: 'default-src', label: 'default-src', description: 'Fallback fetch policy for all unspecified resource types.' },
        { name: 'script-src', label: 'script-src', description: 'Valid sources for JavaScript execution (primary XSS defense).' },
        { name: 'style-src', label: 'style-src', description: 'Valid sources for stylesheets and inline CSS.' },
        { name: 'img-src', label: 'img-src', description: 'Valid sources for images, favicons, and data URIs.' },
        { name: 'font-src', label: 'font-src', description: 'Valid sources for web fonts (@font-face).' },
        { name: 'connect-src', label: 'connect-src', description: 'Allowed URLs for fetch(), XHR, WebSockets, and EventSource.' },
        { name: 'frame-src', label: 'frame-src', description: 'Allowed origins embedded inside <iframe> elements.' },
        { name: 'frame-ancestors', label: 'frame-ancestors', description: 'Controls which sites can embed your site (Clickjacking defense).' },
        { name: 'object-src', label: 'object-src', description: 'Controls <object>, <embed>, and <applet> plugins (set to none).' },
        { name: 'base-uri', label: 'base-uri', description: 'Restricts URLs allowed in <base href> (prevents base-tag hijacking).' },
        { name: 'form-action', label: 'form-action', description: 'Restricts target endpoints for HTML <form> submissions.' },
        { name: 'media-src', label: 'media-src', description: 'Valid sources for <audio> and <video> media.' },
        { name: 'worker-src', label: 'worker-src', description: 'Valid sources for Web Workers and Service Workers.' },
        { name: 'manifest-src', label: 'manifest-src', description: 'Valid sources for PWA web app manifests.' },
        { name: 'upgrade-insecure-requests', label: 'upgrade-insecure-requests', description: 'Instructs browsers to automatically upgrade HTTP URLs to HTTPS.', valueless: true },
        { name: 'require-trusted-types-for', label: 'require-trusted-types-for', description: 'Enforces Trusted Types DOM XSS sinks (use \'script\').' },
        { name: 'report-to', label: 'report-to', description: 'Modern Reporting API endpoint group name for CSP violations.' },
        { name: 'report-uri', label: 'report-uri', description: 'Legacy CSP violation reporting URL (pair with report-to).' },
    ];

export const RISKY_SCRIPT_BYPASS_DOMAINS: readonly string[] = [
    'googleapis.com',
    'ajax.googleapis.com',
    'cdnjs.cloudflare.com',
    'unpkg.com',
    'cdn.jsdelivr.net',
    'raw.githubusercontent.com',
    'accounts.google.com',
    'translate.googleapis.com',
];

export const SERVICE_PRESETS: readonly ServicePreset[] = [
    {
        id: 'strict_zero_trust',
        name: 'Strict Zero-Trust Baseline',
        category: 'Starter',
        description: 'OWASP A+ baseline with default-src self, object-src none, base-uri self, and frame-ancestors none.',
        directives: {
            'default-src': ["'self'"],
            'script-src': ["'self'"],
            'style-src': ["'self'"],
            'img-src': ["'self'", 'data:', 'blob:'],
            'font-src': ["'self'"],
            'connect-src': ["'self'"],
            'object-src': ["'none'"],
            'base-uri': ["'self'"],
            'form-action': ["'self'"],
            'frame-ancestors': ["'none'"],
            'upgrade-insecure-requests': [],
        },
    },
    {
        id: 'nextjs_app_router',
        name: 'Next.js App Router',
        category: 'Starter',
        description: 'Balanced baseline for Next.js static/SSR apps with blob/data images and self workers.',
        directives: {
            'default-src': ["'self'"],
            'script-src': ["'self'"],
            'style-src': ["'self'", "'unsafe-inline'"],
            'img-src': ["'self'", 'data:', 'blob:', 'https:'],
            'font-src': ["'self'", 'data:'],
            'connect-src': ["'self'"],
            'worker-src': ["'self'", 'blob:'],
            'object-src': ["'none'"],
            'base-uri': ["'self'"],
            'form-action': ["'self'"],
            'frame-ancestors': ["'none'"],
            'upgrade-insecure-requests': [],
        },
    },
    {
        id: 'google_analytics_4',
        name: 'Google Analytics 4 (GA4)',
        category: 'Analytics',
        description: 'Allows gtag.js and regional GA4 measurement endpoints.',
        directives: {
            'script-src': ['https://www.googletagmanager.com'],
            'img-src': ['https://www.google-analytics.com', 'https://*.google-analytics.com'],
            'connect-src': ['https://www.google-analytics.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com'],
        },
    },
    {
        id: 'google_adsense',
        name: 'Google AdSense',
        category: 'Payments & Ads',
        description: 'Allows Google AdSense ad scripts, frames, images, and funding choices.',
        directives: {
            'script-src': ['https://pagead2.googlesyndication.com', 'https://fundingchoicesmessages.google.com'],
            'frame-src': ['https://googleads.g.doubleclick.net', 'https://tpc.googlesyndication.com', 'https://fundingchoicesmessages.google.com'],
            'img-src': ['https://pagead2.googlesyndication.com', 'https://*.googleusercontent.com'],
            'connect-src': ['https://pagead2.googlesyndication.com', 'https://googleads.g.doubleclick.net'],
        },
    },
    {
        id: 'google_fonts',
        name: 'Google Fonts',
        category: 'Fonts & Media',
        description: 'Allows fonts.googleapis.com stylesheets and fonts.gstatic.com font binaries.',
        directives: {
            'style-src': ['https://fonts.googleapis.com'],
            'font-src': ['https://fonts.gstatic.com'],
        },
    },
    {
        id: 'stripe_js',
        name: 'Stripe.js & Checkout',
        category: 'Payments & Ads',
        description: 'Allows Stripe Elements, Checkout iframes, and API calls.',
        directives: {
            'script-src': ['https://js.stripe.com'],
            'frame-src': ['https://js.stripe.com', 'https://hooks.stripe.com', 'https://checkout.stripe.com'],
            'connect-src': ['https://api.stripe.com'],
        },
    },
    {
        id: 'cloudflare_turnstile',
        name: 'Cloudflare Turnstile & Insights',
        category: 'Auth & Cloud',
        description: 'Allows Cloudflare Turnstile CAPTCHA widget and Web Analytics beacon.',
        directives: {
            'script-src': ['https://challenges.cloudflare.com', 'https://static.cloudflareinsights.com'],
            'frame-src': ['https://challenges.cloudflare.com'],
            'connect-src': ['https://cloudflareinsights.com'],
        },
    },
    {
        id: 'youtube_embeds',
        name: 'YouTube Embeds',
        category: 'Fonts & Media',
        description: 'Allows privacy-enhanced YouTube video embeds and thumbnails.',
        directives: {
            'frame-src': ['https://www.youtube.com', 'https://www.youtube-nocookie.com'],
            'img-src': ['https://i.ytimg.com'],
        },
    },
    {
        id: 'sentry',
        name: 'Sentry Error Monitoring',
        category: 'Analytics',
        description: 'Allows Sentry ingestion endpoints for browser crash telemetry.',
        directives: {
            'connect-src': ['https://*.ingest.sentry.io', 'https://*.ingest.us.sentry.io', 'https://*.ingest.de.sentry.io'],
        },
    },
    {
        id: 'supabase',
        name: 'Supabase Auth & Realtime',
        category: 'Auth & Cloud',
        description: 'Allows HTTPS and WebSocket connections to Supabase project endpoints.',
        directives: {
            'connect-src': ['https://*.supabase.co', 'wss://*.supabase.co'],
        },
    },
    {
        id: 'posthog',
        name: 'PostHog Analytics',
        category: 'Analytics',
        description: 'Allows PostHog US/EU ingestion and asset hosts.',
        directives: {
            'script-src': ['https://us-assets.i.posthog.com', 'https://eu-assets.i.posthog.com'],
            'connect-src': ['https://us.i.posthog.com', 'https://eu.i.posthog.com'],
        },
    },
    {
        id: 'auth0',
        name: 'Auth0 Identity',
        category: 'Auth & Cloud',
        description: 'Allows Auth0 OIDC token exchange and silent auth frames.',
        directives: {
            'connect-src': ['https://*.auth0.com'],
            'frame-src': ['https://*.auth0.com'],
        },
    },
    {
        id: 'clerk_auth',
        name: 'Clerk Authentication',
        category: 'Auth & Cloud',
        description: 'Allows Clerk frontend API, accounts portal, and CAPTCHA widgets.',
        directives: {
            'script-src': ['https://*.clerk.accounts.dev', 'https://challenges.cloudflare.com'],
            'connect-src': ['https://*.clerk.accounts.dev', 'https://clerk-telemetry.com'],
            'img-src': ['https://img.clerk.com'],
            'worker-src': ["'self'", 'blob:'],
        },
    },
    {
        id: 'firebase',
        name: 'Firebase Auth & Firestore',
        category: 'Auth & Cloud',
        description: 'Allows Firebase Auth, Firestore, and Identity Toolkit APIs.',
        directives: {
            'connect-src': ['https://*.googleapis.com', 'https://*.firebaseio.com', 'wss://*.firebaseio.com', 'https://identitytoolkit.googleapis.com'],
            'frame-src': ['https://*.firebaseapp.com'],
        },
    },
    {
        id: 'google_tag_manager',
        name: 'Google Tag Manager (GTM)',
        category: 'Analytics',
        description: 'Allows GTM container script and preview frames.',
        directives: {
            'script-src': ['https://www.googletagmanager.com'],
            'img-src': ['https://www.googletagmanager.com'],
            'connect-src': ['https://www.googletagmanager.com'],
        },
    },
    {
        id: 'intercom',
        name: 'Intercom Messenger',
        category: 'Payments & Ads',
        description: 'Allows Intercom live chat widget scripts, WebSockets, and media.',
        directives: {
            'script-src': ['https://widget.intercom.io', 'https://js.intercomcdn.com'],
            'connect-src': ['https://api-iam.intercom.io', 'wss://nexus-websocket-a.intercom.io'],
            'img-src': ['https://static.intercomassets.com', 'https://downloads.intercomcdn.com'],
            'font-src': ['https://js.intercomcdn.com'],
        },
    },
];

export function createDefaultSecurityHeadersConfig(): SecurityHeadersConfig {
    return {
        cspEnabled: true,
        cspReportOnly: false,
        cspDirectives: {
            'default-src': ["'self'"],
            'script-src': ["'self'"],
            'style-src': ["'self'"],
            'img-src': ["'self'", 'data:', 'blob:'],
            'font-src': ["'self'"],
            'connect-src': ["'self'"],
            'object-src': ["'none'"],
            'base-uri': ["'self'"],
            'form-action': ["'self'"],
            'frame-ancestors': ["'none'"],
            'upgrade-insecure-requests': [],
        },
        hsts: {
            enabled: true,
            maxAge: 63072000, // 2 years (hstspreload.org compliant)
            includeSubDomains: true,
            preload: true,
        },
        xFrameOptions: 'DENY',
        xContentTypeOptions: true,
        referrerPolicy: 'strict-origin-when-cross-origin',
        permissionsPolicy: {
            camera: 'none',
            microphone: 'none',
            geolocation: 'none',
            payment: 'self',
            usb: 'none',
            autoplay: 'self',
            fullscreen: 'self',
            'interest-cohort': 'none',
            accelerometer: 'none',
            gyroscope: 'none',
        },
        coop: 'same-origin',
        coep: 'OMIT',
        corp: 'same-origin',
        xDnsPrefetchControl: 'off',
    };
}

// ============================================================================
// 3. CSP SERIALIZER, REVERSE PARSER & PRESET MERGER
// ============================================================================

const CSP_QUOTED_KEYWORDS = new Set([
    'self',
    'none',
    'unsafe-inline',
    'unsafe-eval',
    'strict-dynamic',
    'wasm-unsafe-eval',
    'unsafe-hashes',
    'report-sample',
    'script',
]);

/**
 * Normalizes a CSP source token (auto-quoting keywords like self -> 'self'
 * and stripping dangerous CR/LF header injection characters).
 */
export function normalizeCspToken(raw: string): string {
    const clean = raw.replace(/[\r\n;]/g, '').trim();
    if (!clean) return '';
    const strippedQuotes = clean.replace(/^['"]|['"]$/g, '');
    const lower = strippedQuotes.toLowerCase();

    if (CSP_QUOTED_KEYWORDS.has(lower)) {
        return `'${lower}'`;
    }
    if (/^(nonce-|sha256-|sha384-|sha512-)/i.test(strippedQuotes)) {
        return `'${strippedQuotes}'`;
    }
    return clean;
}

/**
 * Serializes CSP directive map into a canonical RFC/W3C Content-Security-Policy string.
 */
export function serializeCsp(directives: Partial<Record<CspDirectiveName, string[]>>): string {
    const parts: string[] = [];
    const orderedNames = ALL_CSP_DIRECTIVES.map((d) => d.name);
    const extraNames = (Object.keys(directives) as CspDirectiveName[]).filter(
        (k) => !orderedNames.includes(k)
    );

    for (const name of [...orderedNames, ...extraNames]) {
        if (!(name in directives)) continue;
        const rawValues = directives[name];
        if (rawValues === undefined) continue;

        if (VALUELESS_CSP_DIRECTIVES.includes(name)) {
            parts.push(name);
            continue;
        }

        const deduped: string[] = [];
        const seen = new Set<string>();
        for (const v of rawValues) {
            const norm = normalizeCspToken(v);
            if (!norm || seen.has(norm)) continue;
            seen.add(norm);
            deduped.push(norm);
        }

        if (deduped.length > 0) {
            parts.push(`${name} ${deduped.join(' ')}`);
        }
    }

    return parts.join('; ');
}

/**
 * Parses a raw CSP header string (or full HTTP response header block) back into
 * structured directives for auditing and visual editing.
 */
export function parseCspString(rawInput: string): Partial<Record<CspDirectiveName, string[]>> {
    const result: Partial<Record<CspDirectiveName, string[]>> = {};
    if (!rawInput || !rawInput.trim()) return result;

    // Strip leading header name if user pasted "Content-Security-Policy: ..."
    let body = rawInput.trim();
    const headerPrefix = body.match(/^content-security-policy(?:-report-only)?\s*:\s*/i);
    if (headerPrefix) {
        body = body.slice(headerPrefix[0].length).trim();
    }

    const knownSet = new Set<string>(ALL_CSP_DIRECTIVES.map((d) => d.name));
    knownSet.add('child-src');
    knownSet.add('block-all-mixed-content');
    knownSet.add('trusted-types');
    knownSet.add('script-src-elem');
    knownSet.add('script-src-attr');
    knownSet.add('style-src-elem');
    knownSet.add('style-src-attr');
    knownSet.add('sandbox');

    const segments = body.split(';');
    for (const seg of segments) {
        const trimmed = seg.trim();
        if (!trimmed) continue;
        const tokens = trimmed.split(/\s+/).filter(Boolean);
        if (tokens.length === 0) continue;

        const dirName = tokens[0].toLowerCase() as CspDirectiveName;
        if (!knownSet.has(dirName)) continue;

        if (VALUELESS_CSP_DIRECTIVES.includes(dirName)) {
            result[dirName] = [];
        } else {
            const vals = tokens.slice(1).map(normalizeCspToken).filter(Boolean);
            // W3C CSP spec: duplicate directives are ignored after the first occurrence
            if (!(dirName in result)) {
                result[dirName] = Array.from(new Set(vals));
            }
        }
    }
    return result;
}

/**
 * Parses a multi-line raw HTTP response headers block (e.g. copied from curl -I or DevTools)
 * into a complete SecurityHeadersConfig for instant auditing.
 */
export function parseRawHttpHeadersBlock(rawBlock: string): SecurityHeadersConfig {
    const cfg = createDefaultSecurityHeadersConfig();
    // Reset to blank baseline so missing headers are accurately audited!
    cfg.cspEnabled = false;
    cfg.cspReportOnly = false;
    cfg.cspDirectives = {};
    cfg.hsts.enabled = false;
    cfg.xFrameOptions = 'OMIT';
    cfg.xContentTypeOptions = false;
    cfg.referrerPolicy = 'OMIT';
    cfg.coop = 'OMIT';
    cfg.coep = 'OMIT';
    cfg.corp = 'OMIT';
    cfg.xDnsPrefetchControl = 'OMIT';
    (Object.keys(cfg.permissionsPolicy) as PermissionsPolicyFeature[]).forEach((k) => {
        cfg.permissionsPolicy[k] = 'omit';
    });

    const lines = rawBlock.split(/\r?\n/);
    for (const rawLine of lines) {
        const idx = rawLine.indexOf(':');
        if (idx <= 0) continue;
        const name = rawLine.slice(0, idx).trim().toLowerCase();
        const val = rawLine.slice(idx + 1).trim();
        if (!val) continue;

        if (name === 'content-security-policy') {
            cfg.cspEnabled = true;
            cfg.cspReportOnly = false;
            cfg.cspDirectives = parseCspString(val);
        } else if (name === 'content-security-policy-report-only') {
            if (!cfg.cspEnabled || cfg.cspReportOnly) {
                cfg.cspEnabled = true;
                cfg.cspReportOnly = true;
                cfg.cspDirectives = parseCspString(val);
            }
        } else if (name === 'strict-transport-security') {
            cfg.hsts.enabled = true;
            const ma = val.match(/max-age\s*=\s*(\d+)/i);
            cfg.hsts.maxAge = ma ? parseInt(ma[1], 10) : 0;
            cfg.hsts.includeSubDomains = /\bincludesubdomains\b/i.test(val);
            cfg.hsts.preload = /\bpreload\b/i.test(val);
        } else if (name === 'x-frame-options') {
            const upper = val.toUpperCase();
            if (upper === 'DENY' || upper === 'SAMEORIGIN') cfg.xFrameOptions = upper;
        } else if (name === 'x-content-type-options') {
            cfg.xContentTypeOptions = val.toLowerCase() === 'nosniff';
        } else if (name === 'referrer-policy') {
            const validRefs: ReadonlySet<string> = new Set([
                'no-referrer',
                'no-referrer-when-downgrade',
                'origin',
                'origin-when-cross-origin',
                'same-origin',
                'strict-origin',
                'strict-origin-when-cross-origin',
                'unsafe-url',
            ]);
            const lowRef = val.split(',')[0].trim().toLowerCase();
            if (validRefs.has(lowRef)) {
                cfg.referrerPolicy = lowRef as ReferrerPolicyValue;
            }
        } else if (name === 'cross-origin-opener-policy') {
            const low = val.toLowerCase();
            if (low === 'same-origin' || low === 'same-origin-allow-popups' || low === 'unsafe-none') {
                cfg.coop = low;
            }
        } else if (name === 'cross-origin-embedder-policy') {
            const low = val.toLowerCase();
            if (low === 'require-corp' || low === 'credentialless' || low === 'unsafe-none') {
                cfg.coep = low;
            }
        } else if (name === 'cross-origin-resource-policy') {
            const low = val.toLowerCase();
            if (low === 'same-origin' || low === 'same-site' || low === 'cross-origin') {
                cfg.corp = low;
            }
        } else if (name === 'x-dns-prefetch-control') {
            const low = val.toLowerCase();
            if (low === 'off' || low === 'on') cfg.xDnsPrefetchControl = low;
        } else if (name === 'permissions-policy') {
            const entries = val.split(',');
            for (const e of entries) {
                const m = e.trim().match(/^([a-z-]+)\s*=\s*(.+)$/i);
                if (!m) continue;
                const feat = m[1].toLowerCase() as PermissionsPolicyFeature;
                if (!(feat in cfg.permissionsPolicy)) continue;
                const rhs = m[2].trim();
                if (rhs === '()') cfg.permissionsPolicy[feat] = 'none';
                else if (rhs === '(self)') cfg.permissionsPolicy[feat] = 'self';
                else if (rhs === '*') cfg.permissionsPolicy[feat] = 'all';
            }
        }
    }

    return cfg;
}

/**
 * Merges a service preset cleanly into an existing CSP directive map without duplicates.
 * Automatically removes 'none' when real origins are added to a directive.
 */
/**
 * Merges CSP tokens cleanly while enforcing W3C mutual exclusion for 'none'.
 * Adding 'none' replaces all other tokens; adding real origins strips 'none'.
 */
export function mergeCspTokens(existing: string[], added: string[]): string[] {
    const normAdded = added.map(normalizeCspToken).filter(Boolean);
    if (normAdded.length === 0) return existing;
    if (normAdded.includes("'none'")) return ["'none'"];
    const base = existing.filter((x) => x !== "'none'");
    return Array.from(new Set([...base, ...normAdded]));
}

export function mergeServicePreset(
    current: Partial<Record<CspDirectiveName, string[]>>,
    preset: ServicePreset,
    replaceStarter = false
): Partial<Record<CspDirectiveName, string[]>> {
    if (replaceStarter) {
        const cloned: Partial<Record<CspDirectiveName, string[]>> = {};
        for (const [k, v] of Object.entries(preset.directives)) {
            cloned[k as CspDirectiveName] = [...(v || [])];
        }
        return cloned;
    }

    const next: Partial<Record<CspDirectiveName, string[]>> = {};
    for (const [k, v] of Object.entries(current)) {
        next[k as CspDirectiveName] = [...(v || [])];
    }

    for (const [dirKey, addVals] of Object.entries(preset.directives)) {
        const dir = dirKey as CspDirectiveName;
        if (VALUELESS_CSP_DIRECTIVES.includes(dir)) {
            next[dir] = [];
            continue;
        }
        const existing = (next[dir] || []).filter((x) => x !== "'none'");
        const merged = Array.from(new Set([...existing, ...(addVals || []).map(normalizeCspToken)]));
        next[dir] = merged;
    }
    return next;
}

// ============================================================================
// 4. HEADER BUILDER & 18-RULE OWASP / CSP EVALUATOR LINTER
// ============================================================================

export function buildPermissionsPolicyHeader(
    pp: Record<PermissionsPolicyFeature, PermissionsPolicyMode>
): string {
    const parts: string[] = [];
    for (const [feat, mode] of Object.entries(pp)) {
        if (mode === 'omit') continue;
        if (mode === 'none') parts.push(`${feat}=()`);
        else if (mode === 'self') parts.push(`${feat}=(self)`);
        else if (mode === 'all') parts.push(`${feat}=*`);
    }
    return parts.join(', ');
}

export function buildHeaderEntries(config: SecurityHeadersConfig): HeaderEntry[] {
    const headers: HeaderEntry[] = [];

    if (config.cspEnabled) {
        const cspVal = serializeCsp(config.cspDirectives);
        if (cspVal) {
            headers.push({
                name: config.cspReportOnly
                    ? 'Content-Security-Policy-Report-Only'
                    : 'Content-Security-Policy',
                value: cspVal,
            });
        }
    }

    if (config.hsts.enabled) {
        let val = `max-age=${Math.max(0, Math.floor(config.hsts.maxAge))}`;
        if (config.hsts.includeSubDomains) val += '; includeSubDomains';
        if (config.hsts.preload) val += '; preload';
        headers.push({ name: 'Strict-Transport-Security', value: val });
    }

    if (config.xFrameOptions !== 'OMIT') {
        headers.push({ name: 'X-Frame-Options', value: config.xFrameOptions });
    }

    if (config.xContentTypeOptions) {
        headers.push({ name: 'X-Content-Type-Options', value: 'nosniff' });
    }

    if (config.referrerPolicy !== 'OMIT') {
        headers.push({ name: 'Referrer-Policy', value: config.referrerPolicy });
    }

    const ppVal = buildPermissionsPolicyHeader(config.permissionsPolicy);
    if (ppVal) {
        headers.push({ name: 'Permissions-Policy', value: ppVal });
    }

    if (config.coop !== 'OMIT') {
        headers.push({ name: 'Cross-Origin-Opener-Policy', value: config.coop });
    }

    if (config.coep !== 'OMIT') {
        headers.push({ name: 'Cross-Origin-Embedder-Policy', value: config.coep });
    }

    if (config.corp !== 'OMIT') {
        headers.push({ name: 'Cross-Origin-Resource-Policy', value: config.corp });
    }

    if (config.xDnsPrefetchControl !== 'OMIT') {
        headers.push({ name: 'X-DNS-Prefetch-Control', value: config.xDnsPrefetchControl });
    }

    return headers;
}

/**
 * Audits the complete security header configuration against 18 OWASP & Google CSP Evaluator rules.
 */
export function auditSecurityHeaders(config: SecurityHeadersConfig): SecurityAuditReport {
    const findings: SecurityFinding[] = [];
    const passedChecks: string[] = [];
    let score = 100;

    const addFinding = (f: Omit<SecurityFinding, 'id'>) => {
        findings.push({ id: `${f.ruleCode}_${findings.length + 1}`, ...f });
        score -= f.penalty;
    };

    const cspStr = config.cspEnabled ? serializeCsp(config.cspDirectives) : '';
    const d = config.cspDirectives;

    // Rule 1: Missing or Report-Only CSP
    if (!config.cspEnabled || !cspStr) {
        addFinding({
            ruleCode: 'CSP-001',
            severity: 'critical',
            header: 'Content-Security-Policy',
            title: 'Missing Content-Security-Policy Header',
            detail: 'No active CSP header is configured, leaving the site exposed to XSS and data-injection attacks.',
            remediation: 'Enable Content-Security-Policy with at least default-src \'self\', object-src \'none\', and base-uri \'self\'.',
            penalty: 30,
        });
    } else {
        if (config.cspReportOnly) {
            addFinding({
                ruleCode: 'CSP-002',
                severity: 'medium',
                header: 'Content-Security-Policy-Report-Only',
                title: 'CSP Is in Report-Only Mode (Not Enforced)',
                detail: 'Report-Only monitors violations but does not block malicious scripts.',
                remediation: 'Switch to enforcing Content-Security-Policy once violation reports are clean.',
                penalty: 10,
            });
        } else {
            passedChecks.push('Enforcing Content-Security-Policy header is active');
        }

        // Rule 3: Missing default-src
        const defaultSrc = d['default-src'] || [];
        if (defaultSrc.length === 0) {
            addFinding({
                ruleCode: 'CSP-003',
                severity: 'high',
                header: 'Content-Security-Policy',
                directive: 'default-src',
                title: 'Missing default-src Fallback Directive',
                detail: 'Without default-src, any omitted fetch directive defaults to unrestricted (*).',
                remediation: 'Add default-src \'self\' (or \'none\') as a secure fallback.',
                penalty: 12,
            });
        } else {
            passedChecks.push('default-src fallback directive is defined');
        }

        // Effective script-src (falls back to default-src)
        const effectiveScriptSrc = (d['script-src'] && d['script-src'].length > 0) ? d['script-src'] : defaultSrc;
        const hasNonceOrHash = effectiveScriptSrc.some((t) => /^'(nonce-|sha256-|sha384-|sha512-)/i.test(t));
        const hasStrictDynamic = effectiveScriptSrc.includes("'strict-dynamic'");

        // Rule 4: unsafe-inline in script-src (ignored by modern browsers ONLY when nonce/hash is present)
        if (effectiveScriptSrc.includes("'unsafe-inline'") && !hasNonceOrHash) {
            addFinding({
                ruleCode: 'CSP-004',
                severity: 'critical',
                header: 'Content-Security-Policy',
                directive: 'script-src',
                title: '\'unsafe-inline\' in script-src Allows Arbitrary XSS Execution',
                detail: 'Allowing \'unsafe-inline\' without a nonce or SHA hash defeats CSP\'s primary protection against inline script injection.',
                remediation: 'Remove \'unsafe-inline\' from script-src and use a cryptographic nonce or SHA-256 hash instead.',
                penalty: 22,
            });
        } else {
            passedChecks.push('script-src blocks unauthenticated inline XSS scripts');
        }

        // Rule 5: unsafe-eval in script-src
        if (effectiveScriptSrc.includes("'unsafe-eval'")) {
            addFinding({
                ruleCode: 'CSP-005',
                severity: 'high',
                header: 'Content-Security-Policy',
                directive: 'script-src',
                title: '\'unsafe-eval\' Permits Dynamic Code Evaluation',
                detail: 'Enables eval(), new Function(), and string-based setTimeout(), widening DOM-XSS impact.',
                remediation: 'Remove \'unsafe-eval\' from script-src (use \'wasm-unsafe-eval\' if only WebAssembly is required).',
                penalty: 14,
            });
        }

        // Rule 6: Wildcard or broad scheme in script-src
        const broadTokens = effectiveScriptSrc.filter((t) => ['*', 'http:', 'https:', 'data:'].includes(t.toLowerCase()));
        if (broadTokens.length > 0 && !hasStrictDynamic) {
            addFinding({
                ruleCode: 'CSP-006',
                severity: 'critical',
                header: 'Content-Security-Policy',
                directive: 'script-src',
                title: `Overly Broad Script Source (${broadTokens.join(', ')})`,
                detail: 'Wildcard or scheme-wide script sources allow attackers to load malicious JavaScript from attacker-controlled origins.',
                remediation: 'Replace wildcards/schemes with explicit trusted origins or \'strict-dynamic\' + nonces.',
                penalty: 20,
            });
        }

        // Rule 7: Known JSONP / CDN bypass hosts in script-src without strict-dynamic
        if (!hasStrictDynamic) {
            const riskyHosts = effectiveScriptSrc.filter((t) =>
                RISKY_SCRIPT_BYPASS_DOMAINS.some((host) => t.toLowerCase().includes(host))
            );
            if (riskyHosts.length > 0) {
                addFinding({
                    ruleCode: 'CSP-007',
                    severity: 'medium',
                    header: 'Content-Security-Policy',
                    directive: 'script-src',
                    title: `Public CDN / JSONP Bypass Risk (${riskyHosts.join(', ')})`,
                    detail: 'Shared script CDNs host legacy libraries (e.g. AngularJS) or JSONP endpoints that attackers can abuse to bypass host-based CSP.',
                    remediation: 'Adopt \'strict-dynamic\' with nonces/hashes, or pin exact script paths with Subresource Integrity (SRI).',
                    penalty: 8,
                });
            }
        }

        // Rule 8: Missing object-src 'none'
        const objSrc = d['object-src'] || [];
        if (!objSrc.includes("'none'")) {
            addFinding({
                ruleCode: 'CSP-008',
                severity: 'high',
                header: 'Content-Security-Policy',
                directive: 'object-src',
                title: 'Missing object-src \'none\'',
                detail: 'Allows legacy plugin execution (<object>, <embed>) which can bypass script restrictions.',
                remediation: 'Explicitly set object-src \'none\'.',
                penalty: 10,
            });
        } else {
            passedChecks.push('object-src \'none\' blocks plugin-based XSS');
        }

        // Rule 9: Missing base-uri
        const baseUri = d['base-uri'] || [];
        if (baseUri.length === 0) {
            addFinding({
                ruleCode: 'CSP-009',
                severity: 'medium',
                header: 'Content-Security-Policy',
                directive: 'base-uri',
                title: 'Missing base-uri Directive',
                detail: 'Attackers can inject a <base href="https://evil.com/"> tag to hijack relative script URLs.',
                remediation: 'Set base-uri \'self\' or base-uri \'none\'.',
                penalty: 7,
            });
        } else {
            passedChecks.push('base-uri restricts relative URL hijacking');
        }

        // Rule 10: Clickjacking defense (frame-ancestors or X-Frame-Options)
        const frameAncestors = d['frame-ancestors'] || [];
        if (frameAncestors.length === 0 && config.xFrameOptions === 'OMIT') {
            addFinding({
                ruleCode: 'CSP-010',
                severity: 'high',
                header: 'Content-Security-Policy',
                directive: 'frame-ancestors',
                title: 'No Clickjacking Protection (Missing frame-ancestors & X-Frame-Options)',
                detail: 'Any third-party site can embed your pages inside an invisible iframe for clickjacking attacks.',
                remediation: 'Add frame-ancestors \'none\' (or \'self\') and X-Frame-Options: DENY.',
                penalty: 10,
            });
        } else {
            passedChecks.push('Clickjacking protection active (frame-ancestors / X-Frame-Options)');
        }

        // Rule 11: Missing form-action
        const formAction = d['form-action'] || [];
        if (formAction.length === 0) {
            addFinding({
                ruleCode: 'CSP-011',
                severity: 'low',
                header: 'Content-Security-Policy',
                directive: 'form-action',
                title: 'Missing form-action Directive',
                detail: 'HTML forms are not restricted from submitting credentials or PII to external attacker endpoints.',
                remediation: 'Add form-action \'self\' (plus any trusted payment checkout domains).',
                penalty: 4,
            });
        } else {
            passedChecks.push('form-action restricts form submission targets');
        }

        // Rule 12: Deprecated block-all-mixed-content
        if ('block-all-mixed-content' in d) {
            addFinding({
                ruleCode: 'CSP-012',
                severity: 'info',
                header: 'Content-Security-Policy',
                directive: 'block-all-mixed-content',
                title: 'Deprecated Directive: block-all-mixed-content',
                detail: 'Modern browsers enforce mixed-content blocking by default; upgrade-insecure-requests is preferred.',
                remediation: 'Replace block-all-mixed-content with upgrade-insecure-requests.',
                penalty: 1,
            });
        }
    }

    // Rule 13 & 14: HSTS
    const hstsPreloadEligible =
        config.hsts.enabled &&
        config.hsts.maxAge >= 31536000 &&
        config.hsts.includeSubDomains &&
        config.hsts.preload;

    if (!config.hsts.enabled) {
        addFinding({
            ruleCode: 'HDR-001',
            severity: 'high',
            header: 'Strict-Transport-Security',
            title: 'Missing HSTS (Strict-Transport-Security)',
            detail: 'Without HSTS, first-time HTTP requests remain vulnerable to SSL-stripping MITM attacks.',
            remediation: 'Enable Strict-Transport-Security with max-age=63072000; includeSubDomains; preload.',
            penalty: 12,
        });
    } else if (config.hsts.maxAge < 31536000) {
        addFinding({
            ruleCode: 'HDR-002',
            severity: 'medium',
            header: 'Strict-Transport-Security',
            title: `HSTS max-age Too Short (${config.hsts.maxAge}s)`,
            detail: 'hstspreload.org and OWASP require at least 1 year (31536000 seconds); 2 years (63072000) is recommended.',
            remediation: 'Increase HSTS max-age to 31536000 or 63072000 seconds.',
            penalty: 6,
        });
    } else {
        passedChecks.push('HSTS enforces HTTPS with >= 1 year max-age');
    }

    // Rule 15: X-Content-Type-Options
    if (!config.xContentTypeOptions) {
        addFinding({
            ruleCode: 'HDR-003',
            severity: 'medium',
            header: 'X-Content-Type-Options',
            title: 'Missing X-Content-Type-Options: nosniff',
            detail: 'Browsers may MIME-sniff uploaded text/image files as executable JavaScript.',
            remediation: 'Enable X-Content-Type-Options: nosniff.',
            penalty: 8,
        });
    } else {
        passedChecks.push('X-Content-Type-Options: nosniff prevents MIME sniffing');
    }

    // Rule 16: Referrer-Policy
    if (config.referrerPolicy === 'OMIT' || config.referrerPolicy === 'unsafe-url') {
        addFinding({
            ruleCode: 'HDR-004',
            severity: 'medium',
            header: 'Referrer-Policy',
            title: config.referrerPolicy === 'unsafe-url' ? 'Insecure Referrer-Policy: unsafe-url' : 'Missing Referrer-Policy',
            detail: 'Full URL paths and query parameters (including session/reset tokens) may leak to third-party sites.',
            remediation: 'Set Referrer-Policy to strict-origin-when-cross-origin or no-referrer.',
            penalty: 6,
        });
    } else {
        passedChecks.push(`Referrer-Policy (${config.referrerPolicy}) protects URL query privacy`);
    }

    // Rule 17: Permissions-Policy
    const ppVal = buildPermissionsPolicyHeader(config.permissionsPolicy);
    if (!ppVal) {
        addFinding({
            ruleCode: 'HDR-005',
            severity: 'low',
            header: 'Permissions-Policy',
            title: 'Missing Permissions-Policy Header',
            detail: 'Embedded third-party scripts or iframes are not explicitly blocked from requesting camera, microphone, or geolocation.',
            remediation: 'Restrict sensitive browser APIs (camera=(), microphone=(), geolocation=()).',
            penalty: 4,
        });
    } else {
        passedChecks.push('Permissions-Policy restricts sensitive browser hardware APIs');
    }

    // Rule 18: Cross-Origin Isolation (COOP / CORP)
    const crossOriginIsolatedReady =
        config.coop === 'same-origin' &&
        (config.coep === 'require-corp' || config.coep === 'credentialless');

    if (config.coop === 'OMIT') {
        addFinding({
            ruleCode: 'HDR-006',
            severity: 'low',
            header: 'Cross-Origin-Opener-Policy',
            title: 'Missing Cross-Origin-Opener-Policy (COOP)',
            detail: 'Cross-origin popups may share browsing context groups, increasing Spectre/XS-Leak exposure.',
            remediation: 'Set Cross-Origin-Opener-Policy: same-origin (or same-origin-allow-popups if using OAuth popups).',
            penalty: 3,
        });
    } else {
        passedChecks.push(`COOP (${config.coop}) isolates browsing context`);
    }

    score = Math.max(0, Math.min(100, score));

    let grade: SecurityGrade = 'F';
    if (score >= 95 && findings.every((f) => f.severity !== 'critical' && f.severity !== 'high')) grade = 'A+';
    else if (score >= 88) grade = 'A';
    else if (score >= 75) grade = 'B';
    else if (score >= 60) grade = 'C';
    else if (score >= 40) grade = 'D';
    else grade = 'F';

    return {
        score,
        grade,
        findings,
        passedChecks,
        crossOriginIsolatedReady,
        hstsPreloadEligible,
        cspByteLength: new TextEncoder().encode(cspStr).byteLength,
    };
}

/**
 * 1-Click Auto-Harden: fixes missing OWASP baseline directives and security headers
 * without erasing the user's custom trusted domains.
 */
export function autoHardenSecurityHeaders(config: SecurityHeadersConfig): SecurityHeadersConfig {
    const next: SecurityHeadersConfig = {
        ...config,
        cspEnabled: true,
        cspReportOnly: false,
        cspDirectives: { ...config.cspDirectives },
        hsts: {
            enabled: true,
            maxAge: Math.max(63072000, config.hsts.maxAge || 0),
            includeSubDomains: true,
            preload: true,
        },
        xFrameOptions: config.xFrameOptions === 'OMIT' ? 'DENY' : config.xFrameOptions,
        xContentTypeOptions: true,
        referrerPolicy:
            config.referrerPolicy === 'OMIT' || config.referrerPolicy === 'unsafe-url'
                ? 'strict-origin-when-cross-origin'
                : config.referrerPolicy,
        permissionsPolicy: { ...config.permissionsPolicy },
        coop: config.coop === 'OMIT' ? 'same-origin' : config.coop,
        corp: config.corp === 'OMIT' ? 'same-origin' : config.corp,
        xDnsPrefetchControl: config.xDnsPrefetchControl === 'OMIT' ? 'off' : config.xDnsPrefetchControl,
    };

    const d = next.cspDirectives;
    const unsafeScriptTokens = new Set(["'unsafe-inline'", "'unsafe-eval'", '*', 'http:', 'https:', 'data:']);
    if (!d['default-src'] || d['default-src'].length === 0) {
        d['default-src'] = ["'self'"];
    } else {
        d['default-src'] = d['default-src'].filter((t) => !unsafeScriptTokens.has(t.toLowerCase()));
        if (d['default-src'].length === 0) d['default-src'] = ["'self'"];
    }
    if (!d['object-src'] || !d['object-src'].includes("'none'")) d['object-src'] = ["'none'"];
    if (!d['base-uri'] || d['base-uri'].length === 0) d['base-uri'] = ["'self'"];
    if (!d['frame-ancestors'] || d['frame-ancestors'].length === 0) d['frame-ancestors'] = ["'none'"];
    if (!d['form-action'] || d['form-action'].length === 0) d['form-action'] = ["'self'"];
    if (d['script-src']) {
        d['script-src'] = d['script-src'].filter((t) => !unsafeScriptTokens.has(t.toLowerCase()));
        if (d['script-src'].length === 0) d['script-src'] = ["'self'"];
    }
    delete d['block-all-mixed-content'];
    d['upgrade-insecure-requests'] = [];

    if (!buildPermissionsPolicyHeader(next.permissionsPolicy)) {
        next.permissionsPolicy.camera = 'none';
        next.permissionsPolicy.microphone = 'none';
        next.permissionsPolicy.geolocation = 'none';
    }

    return next;
}

// ============================================================================
// 5. CRYPTOGRAPHIC INLINE SCRIPT HASH & NONCE GENERATOR
// ============================================================================

function bytesToBase64(bytes: Uint8Array): string {
    if (typeof Buffer !== 'undefined') {
        return Buffer.from(bytes).toString('base64');
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
}

/**
 * Generates a 128-bit (16-byte) cryptographically secure Base64 CSP nonce token.
 */
export function generateCspNonce(): string {
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
    } else {
        for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return `'nonce-${bytesToBase64(bytes)}'`;
}

/**
 * Computes W3C CSP Level 3 inline script/style cryptographic hashes
 * ('sha256-...', 'sha384-...', 'sha512-...') locally via Web Crypto API.
 */
export async function computeCspInlineHashes(snippet: string): Promise<{
    sha256: string;
    sha384: string;
    sha512: string;
}> {
    // Normalize CRLF -> LF per HTML spec for inline script hashing
    const normalized = snippet.replace(/\r\n/g, '\n');
    const data = new TextEncoder().encode(normalized);

    const subtle =
        typeof globalThis !== 'undefined' && globalThis.crypto?.subtle
            ? globalThis.crypto.subtle
            : null;

    if (subtle && typeof subtle.digest === 'function') {
        const buf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
        const [d256, d384, d512] = await Promise.all([
            subtle.digest('SHA-256', buf),
            subtle.digest('SHA-384', buf),
            subtle.digest('SHA-512', buf),
        ]);
        return {
            sha256: `'sha256-${bytesToBase64(new Uint8Array(d256))}'`,
            sha384: `'sha384-${bytesToBase64(new Uint8Array(d384))}'`,
            sha512: `'sha512-${bytesToBase64(new Uint8Array(d512))}'`,
        };
    }

    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this environment.');
}

// ============================================================================
// 6. 10 PRODUCTION DEPLOYMENT CONFIG EXPORTERS
// ============================================================================

export function exportDeploymentConfig(
    config: SecurityHeadersConfig,
    target: ExportTargetId
): { fileName: string; language: string; code: string } {
    const headers = buildHeaderEntries(config);
    const escDouble = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    switch (target) {
        case 'raw_http': {
            const code = headers.map((h) => `${h.name}: ${h.value}`).join('\n');
            return { fileName: 'security-headers.txt', language: 'http', code };
        }

        case 'nextjs_config': {
            const rows = headers
                .map(
                    (h) =>
                        `          {\n            key: '${h.name}',\n            value: "${escDouble(h.value)}",\n          },`
                )
                .join('\n');
            const code = `// next.config.ts — Generated by KivaroTools CSP & Security Headers Builder
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
${rows}
        ],
      },
    ];
  },
};

export default nextConfig;`;
            return { fileName: 'next.config.ts', language: 'typescript', code };
        }

        case 'nextjs_middleware': {
            const otherHeaders = headers
                .filter((h) => h.name !== 'Content-Security-Policy' && h.name !== 'Content-Security-Policy-Report-Only')
                .map((h) => `  response.headers.set('${h.name}', "${escDouble(h.value)}");`)
                .join('\n');

            if (!config.cspEnabled) {
                const code = `// middleware.ts (Next.js App Router Security Headers) — Generated by KivaroTools
import { NextResponse, type NextRequest } from 'next/server';

export function middleware(_request: NextRequest) {
  const response = NextResponse.next();
${otherHeaders}
  return response;
}

export const config = {
  matcher: [{ source: '/((?!api|_next/static|_next/image|favicon.ico).*)' }],
};`;
                return { fileName: 'middleware.ts', language: 'typescript', code };
            }

            const mwDirs: Partial<Record<CspDirectiveName, string[]>> = {};
            for (const [k, v] of Object.entries(config.cspDirectives)) {
                mwDirs[k as CspDirectiveName] = [...(v || [])];
            }
            const baseScripts = (mwDirs['script-src'] || ["'self'"]).filter(
                (t) => t !== "'unsafe-inline'" && t !== "'none'" && !/^'nonce-/i.test(t)
            );
            mwDirs['script-src'] = Array.from(new Set([...baseScripts, "'nonce-${nonce}'", "'strict-dynamic'"]));
            const cspTemplate = serializeCsp(mwDirs).replace(/`/g, '\\`');
            const cspHeaderName = config.cspReportOnly
                ? 'Content-Security-Policy-Report-Only'
                : 'Content-Security-Policy';
            const code = `// middleware.ts (Next.js App Router Per-Request Nonce CSP) — Generated by KivaroTools
import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const cspHeader = \`${cspTemplate}\`;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('${cspHeaderName}', cspHeader);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('${cspHeaderName}', cspHeader);
${otherHeaders}
  return response;
}

export const config = {
  matcher: [{ source: '/((?!api|_next/static|_next/image|favicon.ico).*)' }],
};`;
            return { fileName: 'middleware.ts', language: 'typescript', code };
        }

        case 'cloudflare_headers': {
            const rows = headers.map((h) => `  ${h.name}: ${h.value}`).join('\n');
            const code = `# public/_headers (Cloudflare Pages) — Generated by KivaroTools
/*
${rows}`;
            return { fileName: '_headers', language: 'text', code };
        }

        case 'cloudflare_worker': {
            const rows = headers
                .map((h) => `    newHeaders.set('${h.name}', "${escDouble(h.value)}");`)
                .join('\n');
            const code = `// Cloudflare Worker Security Headers Middleware — Generated by KivaroTools
export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    const response = await fetch(request);
    const newHeaders = new Headers(response.headers);
${rows}
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  },
};`;
            return { fileName: 'worker-security-headers.ts', language: 'typescript', code };
        }

        case 'nginx': {
            const rows = headers
                .map((h) => `add_header ${h.name} "${escDouble(h.value)}" always;`)
                .join('\n');
            const code = `# Nginx server {} block — Generated by KivaroTools\n${rows}`;
            return { fileName: 'security-headers.conf', language: 'nginx', code };
        }

        case 'apache_htaccess': {
            const rows = headers
                .map((h) => `  Header always set ${h.name} "${escDouble(h.value)}"`)
                .join('\n');
            const code = `# Apache .htaccess (requires mod_headers) — Generated by KivaroTools\n<IfModule mod_headers.c>\n${rows}\n</IfModule>`;
            return { fileName: '.htaccess', language: 'apache', code };
        }

        case 'vercel_json': {
            const obj = {
                headers: [
                    {
                        source: '/(.*)',
                        headers: headers.map((h) => ({ key: h.name, value: h.value })),
                    },
                ],
            };
            return { fileName: 'vercel.json', language: 'json', code: JSON.stringify(obj, null, 2) };
        }

        case 'netlify_toml': {
            const rows = headers.map((h) => `    ${h.name} = "${escDouble(h.value)}"`).join('\n');
            const code = `# netlify.toml — Generated by KivaroTools\n[[headers]]\n  for = "/*"\n  [headers.values]\n${rows}`;
            return { fileName: 'netlify.toml', language: 'toml', code };
        }

        case 'express_helmet': {
            const directivesObj: Record<string, string[] | null> = {};
            for (const [k, v] of Object.entries(config.cspDirectives)) {
                if (VALUELESS_CSP_DIRECTIVES.includes(k as CspDirectiveName)) {
                    directivesObj[k] = [];
                } else if (v && v.length > 0) {
                    directivesObj[k] = v;
                }
            }
            const helmetConfig = {
                contentSecurityPolicy: config.cspEnabled
                    ? {
                        useDefaults: false,
                        reportOnly: config.cspReportOnly,
                        directives: directivesObj,
                    }
                    : false,
                strictTransportSecurity: config.hsts.enabled
                    ? {
                        maxAge: config.hsts.maxAge,
                        includeSubDomains: config.hsts.includeSubDomains,
                        preload: config.hsts.preload,
                    }
                    : false,
                xFrameOptions: config.xFrameOptions === 'OMIT' ? false : { action: config.xFrameOptions.toLowerCase() },
                xContentTypeOptions: config.xContentTypeOptions,
                referrerPolicy: config.referrerPolicy === 'OMIT' ? false : { policy: config.referrerPolicy },
                crossOriginOpenerPolicy: config.coop === 'OMIT' ? false : { policy: config.coop },
                crossOriginEmbedderPolicy: config.coep === 'OMIT' ? false : { policy: config.coep },
                crossOriginResourcePolicy: config.corp === 'OMIT' ? false : { policy: config.corp },
                xDnsPrefetchControl: config.xDnsPrefetchControl === 'OMIT' ? false : { allow: config.xDnsPrefetchControl === 'on' },
            };
            const ppVal = buildPermissionsPolicyHeader(config.permissionsPolicy);
            const ppSnippet = ppVal
                ? `\n\n// Helmet does not set Permissions-Policy natively; attach via middleware:\napp.use((_req, res, next) => {\n  res.setHeader('Permissions-Policy', "${escDouble(ppVal)}");\n  next();\n});`
                : '';
            const code = `// Express.js Helmet v8+ — Generated by KivaroTools\nimport helmet from 'helmet';\n\napp.use(\n  helmet(${JSON.stringify(helmetConfig, null, 2)})\n);${ppSnippet}`;
            return { fileName: 'helmet-security.ts', language: 'typescript', code };
        }

        case 'html_meta': {
            const metaOnlyDirs: Partial<Record<CspDirectiveName, string[]>> = {};
            const ignoredInMeta: string[] = [];
            for (const [k, v] of Object.entries(config.cspDirectives)) {
                if (k === 'frame-ancestors' || k === 'report-uri' || k === 'report-to' || k === 'sandbox') {
                    ignoredInMeta.push(k);
                } else {
                    metaOnlyDirs[k as CspDirectiveName] = v;
                }
            }
            const metaCsp = serializeCsp(metaOnlyDirs);
            const notes: string[] = [];
            if (ignoredInMeta.length > 0) {
                notes.push(`Browsers ignore ${ignoredInMeta.join(', ')} inside <meta> tags; set those via HTTP response headers instead.`);
            }
            if (config.cspReportOnly) {
                notes.push('Browsers ignore Content-Security-Policy-Report-Only inside <meta> tags; use an HTTP response header for Report-Only mode.');
            }
            const warnComment = notes.length > 0 ? `<!-- NOTE: ${notes.join(' ')} -->\n` : '';
            const code = `${warnComment}<meta http-equiv="Content-Security-Policy" content="${escDouble(metaCsp)}">`;
            return { fileName: 'csp-meta-tag.html', language: 'html', code };
        }

        case 'aws_cloudfront': {
            const cfPolicy = {
                Name: 'KivaroTools-Enterprise-SecurityHeadersPolicy',
                Comment: 'Generated locally by KivaroTools CSP & Security Headers Builder',
                SecurityHeadersConfig: {
                    ...(config.cspEnabled && !config.cspReportOnly
                        ? {
                            ContentSecurityPolicy: {
                                ContentSecurityPolicy: serializeCsp(config.cspDirectives),
                                Override: true,
                            },
                        }
                        : {}),
                    ...(config.hsts.enabled
                        ? {
                            StrictTransportSecurity: {
                                AccessControlMaxAgeSec: config.hsts.maxAge,
                                IncludeSubdomains: config.hsts.includeSubDomains,
                                Preload: config.hsts.preload,
                                Override: true,
                            },
                        }
                        : {}),
                    ...(config.xFrameOptions !== 'OMIT'
                        ? { FrameOptions: { FrameOption: config.xFrameOptions, Override: true } }
                        : {}),
                    ...(config.xContentTypeOptions ? { ContentTypeOptions: { Override: true } } : {}),
                    ...(config.referrerPolicy !== 'OMIT'
                        ? { ReferrerPolicy: { ReferrerPolicy: config.referrerPolicy, Override: true } }
                        : {}),
                },
                CustomHeadersConfig: {
                    Items: headers
                        .filter((h) =>
                            [
                                'Permissions-Policy',
                                'Cross-Origin-Opener-Policy',
                                'Cross-Origin-Embedder-Policy',
                                'Cross-Origin-Resource-Policy',
                                'X-DNS-Prefetch-Control',
                                'Content-Security-Policy-Report-Only',
                            ].includes(h.name)
                        )
                        .map((h) => ({ Header: h.name, Value: h.value, Override: true })),
                },
            };
            return {
                fileName: 'cloudfront-response-headers-policy.json',
                language: 'json',
                code: JSON.stringify(cfPolicy, null, 2),
            };
        }
    }
}


// ============================================================================
// 7. CSP VIOLATION JSON ANALYZER, BEFORE/AFTER DIFF & SHAREABLE URL CODEC
// ============================================================================

/**
 * Parses legacy report-uri ({ "csp-report": {...} }) or modern W3C Reporting API
 * ([{ "type": "csp-violation", "body": {...} }]) JSON payloads and recommends
 * exact directive fixes without encouraging unsafe-inline.
 */
export function analyzeCspViolationReport(rawJson: string): CspViolationRecommendation[] {
    const parsed = JSON.parse(rawJson);
    const items: Array<Record<string, unknown>> = [];

    if (Array.isArray(parsed)) {
        for (const entry of parsed) {
            if (entry && typeof entry === 'object') {
                const rec = entry as Record<string, unknown>;
                if (rec.body && typeof rec.body === 'object') items.push(rec.body as Record<string, unknown>);
                else if (rec['csp-report'] && typeof rec['csp-report'] === 'object') items.push(rec['csp-report'] as Record<string, unknown>);
                else items.push(rec);
            }
        }
    } else if (parsed && typeof parsed === 'object') {
        const rec = parsed as Record<string, unknown>;
        if (rec['csp-report'] && typeof rec['csp-report'] === 'object') {
            items.push(rec['csp-report'] as Record<string, unknown>);
        } else if (rec.body && typeof rec.body === 'object') {
            items.push(rec.body as Record<string, unknown>);
        } else {
            items.push(rec);
        }
    }

    const knownDirs = new Set<string>(ALL_CSP_DIRECTIVES.map((d) => d.name));
    const recommendations: CspViolationRecommendation[] = [];

    for (const item of items) {
        const rawDir = String(
            item['effective-directive'] ||
            item.effectiveDirective ||
            item['violated-directive'] ||
            item.violatedDirective ||
            'default-src'
        )
            .split(/\s+/)[0]
            .toLowerCase();

        const directive: CspDirectiveName = knownDirs.has(rawDir)
            ? (rawDir as CspDirectiveName)
            : 'default-src';

        const blockedUri = String(
            item['blocked-uri'] || item.blockedURL || item.blockedUri || ''
        ).trim();

        if (!blockedUri) continue;

        const lowerUri = blockedUri.toLowerCase();
        if (lowerUri === 'inline' || lowerUri === 'eval' || lowerUri === 'wasm-eval') {
            recommendations.push({
                directive,
                blockedUri,
                recommendedToken: null,
                isInlineViolation: true,
                explanation: `Browser blocked an ${lowerUri} execution under ${directive}.`,
                warning:
                    lowerUri === 'inline'
                        ? "Do NOT add 'unsafe-inline'. Use the SHA Hash & Nonce Studio tab to whitelist this exact inline script/style safely."
                        : "Avoid 'unsafe-eval'. Refactor eval()/new Function() or use 'wasm-unsafe-eval' if only WebAssembly needs compilation.",
            });
            continue;
        }

        if (lowerUri === 'data' || lowerUri.startsWith('data:')) {
            recommendations.push({
                directive,
                blockedUri,
                recommendedToken: 'data:',
                isInlineViolation: false,
                explanation: `Add data: scheme to ${directive} to allow base64/data URI assets.`,
                warning: directive === 'script-src' ? 'Allowing data: in script-src creates an XSS risk.' : undefined,
            });
            continue;
        }

        if (lowerUri === 'blob' || lowerUri.startsWith('blob:')) {
            recommendations.push({
                directive,
                blockedUri,
                recommendedToken: 'blob:',
                isInlineViolation: false,
                explanation: `Add blob: scheme to ${directive} to allow browser Blob URLs.`,
            });
            continue;
        }

        let originToken = blockedUri;
        try {
            const u = new URL(blockedUri);
            originToken = u.origin;
        } catch {
            originToken = normalizeCspToken(blockedUri);
        }

        recommendations.push({
            directive,
            blockedUri,
            recommendedToken: originToken,
            isInlineViolation: false,
            explanation: `Browser blocked ${originToken} under ${directive}. Whitelist this exact origin to resolve the violation.`,
        });
    }

    return recommendations;
}

/**
 * Computes a header-by-header Before/After diff and OWASP score delta
 * (ideal for 1-Click Auto-Harden previews and PR security audits).
 */
export function computeHardeningDiff(
    beforeConfig: SecurityHeadersConfig,
    afterConfig: SecurityHeadersConfig
): HardeningDiffReport {
    const beforeAudit = auditSecurityHeaders(beforeConfig);
    const afterAudit = auditSecurityHeaders(afterConfig);
    const beforeMap = new Map(buildHeaderEntries(beforeConfig).map((h) => [h.name, h.value]));
    const afterMap = new Map(buildHeaderEntries(afterConfig).map((h) => [h.name, h.value]));

    const allNames = Array.from(new Set([...beforeMap.keys(), ...afterMap.keys()]));
    const items: HeaderDiffItem[] = allNames.map((name) => {
        const b = beforeMap.get(name) ?? null;
        const a = afterMap.get(name) ?? null;
        let status: HeaderDiffItem['status'] = 'unchanged';
        if (b === null && a !== null) status = 'added';
        else if (b !== null && a === null) status = 'removed';
        else if (b !== a) status = 'modified';
        return { header: name, status, before: b, after: a };
    });

    return {
        scoreBefore: beforeAudit.score,
        scoreAfter: afterAudit.score,
        gradeBefore: beforeAudit.grade,
        gradeAfter: afterAudit.grade,
        scoreDelta: afterAudit.score - beforeAudit.score,
        items,
    };
}

/**
 * Encodes a SecurityHeadersConfig into a compact URL-safe Base64 string for
 * zero-backend shareable team links.
 */
export function encodeConfigToShareToken(config: SecurityHeadersConfig): string {
    const json = JSON.stringify(config);
    const bytes = new TextEncoder().encode(json);
    return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * Decodes a shareable URL token back into a validated SecurityHeadersConfig.
 */
export function decodeConfigFromShareToken(token: string): SecurityHeadersConfig | null {
    try {
        const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
        const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
        const full = b64 + pad;
        let json = '';
        if (typeof Buffer !== 'undefined') {
            json = Buffer.from(full, 'base64').toString('utf-8');
        } else {
            const bin = atob(full);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            json = new TextDecoder().decode(bytes);
        }
        const parsed = JSON.parse(json) as Partial<SecurityHeadersConfig>;
        if (!parsed || typeof parsed !== 'object' || !parsed.cspDirectives) return null;
        const baseCfg = createDefaultSecurityHeadersConfig();
        return {
            ...baseCfg,
            ...parsed,
            hsts: { ...baseCfg.hsts, ...(parsed.hsts || {}) },
            permissionsPolicy: { ...baseCfg.permissionsPolicy, ...(parsed.permissionsPolicy || {}) },
        };
    } catch {
        return null;
    }
}

// ============================================================================
// 8. LIVE CSP RESOURCE URL ALLOW / BLOCK SIMULATOR
// ============================================================================

const RESOURCE_FALLBACK_CHAIN: Record<CspResourceType, CspDirectiveName[]> = {
    script: ['script-src-elem', 'script-src', 'default-src'],
    style: ['style-src-elem', 'style-src', 'default-src'],
    img: ['img-src', 'default-src'],
    font: ['font-src', 'default-src'],
    connect: ['connect-src', 'default-src'],
    frame: ['frame-src', 'child-src', 'default-src'],
    media: ['media-src', 'default-src'],
    worker: ['worker-src', 'child-src', 'script-src', 'default-src'],
    form: ['form-action'], // W3C CSP spec: form-action does NOT fall back to default-src
};

function tokenMatchesUrl(token: string, targetUrl: URL, siteOrigin: URL): boolean {
    const low = token.toLowerCase();
    if (low === "'none'") return false;
    if (low === "'self'") return targetUrl.origin === siteOrigin.origin;
    if (low === '*') {
        return ['http:', 'https:', 'ws:', 'wss:'].includes(targetUrl.protocol);
    }
    // Scheme source (e.g. https:, data:, blob:, wss:)
    if (/^[a-z][a-z0-9+.-]*:$/.test(low)) {
        return targetUrl.protocol === low;
    }
    // Host / wildcard / origin / path source
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(token);
    try {
        const candidate = hasScheme ? token : `${siteOrigin.protocol}//${token}`;
        // Handle wildcard subdomain like https://*.google-analytics.com
        const wildMatch = candidate.match(/^([a-z][a-z0-9+.-]*):\/\/\*\.([^/:]+)(?::(\d+|\*))?(\/.*)?$/i);
        if (wildMatch) {
            const [, proto, baseHost, port, pathPrefix] = wildMatch;
            if (hasScheme && targetUrl.protocol !== `${proto.toLowerCase()}:`) return false;
            const hostLow = targetUrl.hostname.toLowerCase();
            const baseLow = baseHost.toLowerCase();
            if (!hostLow.endsWith(`.${baseLow}`)) return false;
            if (port && port !== '*' && targetUrl.port !== port) return false;
            if (pathPrefix && pathPrefix !== '/' && !targetUrl.pathname.startsWith(pathPrefix)) return false;
            return true;
        }
        const parsedTok = new URL(candidate);
        if (hasScheme && targetUrl.protocol !== parsedTok.protocol) return false;
        if (targetUrl.hostname.toLowerCase() !== parsedTok.hostname.toLowerCase()) return false;
        if (parsedTok.port && targetUrl.port !== parsedTok.port) return false;
        if (parsedTok.pathname && parsedTok.pathname !== '/') {
            if (parsedTok.pathname.endsWith('/')) {
                return targetUrl.pathname.startsWith(parsedTok.pathname);
            }
            return targetUrl.pathname === parsedTok.pathname;
        }
        return true;
    } catch {
        return false;
    }
}

/**
 * Simulates whether a browser would ALLOW or BLOCK loading `resourceUrl` as `resourceType`
 * under the current SecurityHeadersConfig (including W3C directive fallback rules).
 */
export function simulateCspResourceCheck(
    config: SecurityHeadersConfig,
    resourceUrl: string,
    resourceType: CspResourceType,
    siteOriginStr = 'https://app.example.com'
): CspSimulationResult {
    const chain = RESOURCE_FALLBACK_CHAIN[resourceType];
    const primaryDir = chain[0] === 'script-src-elem' ? 'script-src' : chain[0] === 'style-src-elem' ? 'style-src' : chain[0];

    if (!config.cspEnabled) {
        return {
            allowed: true,
            effectiveDirective: 'unrestricted',
            matchedToken: null,
            reason: 'CSP is currently disabled — all resources are allowed.',
            suggestedToken: null,
            suggestedDirective: primaryDir,
        };
    }

    const rawUrl = resourceUrl.trim();
    let targetUrl: URL;
    let siteOrigin: URL;
    try {
        siteOrigin = new URL(siteOriginStr);
        targetUrl = new URL(rawUrl, siteOrigin);
    } catch {
        return {
            allowed: false,
            effectiveDirective: primaryDir,
            matchedToken: null,
            reason: 'Invalid URL format. Enter a full URL (e.g. https://js.stripe.com/v3/) or data:/blob: URI.',
            suggestedToken: null,
            suggestedDirective: primaryDir,
        };
    }

    let effectiveDirective: CspDirectiveName | 'unrestricted' = 'unrestricted';
    let tokens: string[] = [];
    for (const dir of chain) {
        const vals = config.cspDirectives[dir];
        if (vals && vals.length > 0) {
            effectiveDirective = dir;
            tokens = vals;
            break;
        }
    }

    if (effectiveDirective === 'unrestricted') {
        return {
            allowed: true,
            effectiveDirective: 'unrestricted',
            matchedToken: null,
            reason: `No ${chain.join(' / ')} directive is configured — browser allows this request by default.`,
            suggestedToken: null,
            suggestedDirective: primaryDir,
        };
    }

    for (const tok of tokens) {
        if (tokenMatchesUrl(tok, targetUrl, siteOrigin)) {
            return {
                allowed: true,
                effectiveDirective,
                matchedToken: tok,
                reason: `ALLOWED by ${effectiveDirective} via token ${tok}.`,
                suggestedToken: null,
                suggestedDirective: primaryDir,
            };
        }
    }

    const suggestedToken =
        targetUrl.protocol === 'data:' || targetUrl.protocol === 'blob:'
            ? targetUrl.protocol
            : targetUrl.origin === siteOrigin.origin
                ? "'self'"
                : targetUrl.origin;

    return {
        allowed: false,
        effectiveDirective,
        matchedToken: null,
        reason: `BLOCKED by ${effectiveDirective} (none of [${tokens.join(' ')}] matched ${targetUrl.href}).`,
        suggestedToken,
        suggestedDirective: primaryDir,
    };
}