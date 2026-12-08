'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
    ShieldCheck,
    ShieldAlert,
    Sparkles,
    Copy,
    Check,
    Download,
    Plus,
    X,
    Wrench,
    KeyRound,
    FileCode2,
    Sliders,
    AlertTriangle,
    CheckCircle2,
    RotateCcw,
    ClipboardPaste,
    Share2,
    Bug,
    Globe,
} from 'lucide-react';
import {
    ALL_CSP_DIRECTIVES,
    analyzeCspViolationReport,
    computeHardeningDiff,
    decodeConfigFromShareToken,
    encodeConfigToShareToken,
    SERVICE_PRESETS,
    auditSecurityHeaders,
    autoHardenSecurityHeaders,
    computeCspInlineHashes,
    createDefaultSecurityHeadersConfig,
    exportDeploymentConfig,
    generateCspNonce,
    mergeCspTokens,
    mergeServicePreset,
    normalizeCspToken,
    simulateCspResourceCheck,
    parseCspString,
    parseRawHttpHeadersBlock,
    serializeCsp,
    type CspDirectiveName,
    type CspResourceType,
    type CspViolationRecommendation,
    type HardeningDiffReport,
    type ExportTargetId,
    type PermissionsPolicyFeature,
    type PermissionsPolicyMode,
    type ReferrerPolicyValue,
    type SecurityHeadersConfig,
} from '@/lib/cspSecurityHeadersEngine';

const EXPORT_TARGETS: Array<{ id: ExportTargetId; label: string }> = [
    { id: 'nextjs_config', label: 'Next.js (next.config.ts)' },
    { id: 'nextjs_middleware', label: 'Next.js Middleware (Nonce)' },
    { id: 'cloudflare_headers', label: 'Cloudflare Pages (_headers)' },
    { id: 'cloudflare_worker', label: 'Cloudflare Worker' },
    { id: 'nginx', label: 'Nginx (nginx.conf)' },
    { id: 'apache_htaccess', label: 'Apache (.htaccess)' },
    { id: 'vercel_json', label: 'Vercel (vercel.json)' },
    { id: 'netlify_toml', label: 'Netlify (netlify.toml)' },
    { id: 'express_helmet', label: 'Express (Helmet v8)' },
    { id: 'aws_cloudfront', label: 'AWS CloudFront JSON' },
    { id: 'html_meta', label: 'HTML <meta> Tag' },
    { id: 'raw_http', label: 'Raw HTTP Headers' },
];

const PERMISSIONS_FEATURES: PermissionsPolicyFeature[] = [
    'camera',
    'microphone',
    'geolocation',
    'payment',
    'usb',
    'autoplay',
    'fullscreen',
    'interest-cohort',
    'accelerometer',
    'gyroscope',
];

const GRADE_STYLE: Record<string, string> = {
    'A+': 'bg-emerald-600 text-white',
    A: 'bg-emerald-500 text-white',
    B: 'bg-blue-600 text-white',
    C: 'bg-amber-500 text-white',
    D: 'bg-orange-600 text-white',
    F: 'bg-rose-600 text-white',
};

const SEVERITY_STYLE: Record<string, string> = {
    critical: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
    medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    low: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
    info: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function CspSecurityHeadersBuilder() {
    const [config, setConfig] = useState<SecurityHeadersConfig>(() =>
        createDefaultSecurityHeadersConfig()
    );
    const [activeTab, setActiveTab] = useState<'csp' | 'headers' | 'audit' | 'crypto' | 'violations'>('csp');
    const [exportTarget, setExportTarget] = useState<ExportTargetId>('nextjs_config');
    const [copiedCode, setCopiedCode] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string>('');

    // Custom token inputs per CSP directive
    const [tokenInputs, setTokenInputs] = useState<Partial<Record<CspDirectiveName, string>>>({});

    // Paste & Audit existing headers panel
    const [showImportPanel, setShowImportPanel] = useState<boolean>(false);
    const [rawImportText, setRawImportText] = useState<string>('');

    // Inline Script Hash & Nonce Studio
    const [inlineSnippet, setInlineSnippet] = useState<string>("console.log('KivaroTools CSP verified');");
    const [computedHashes, setComputedHashes] = useState<{
        sha256: string;
        sha384: string;
        sha512: string;
    } | null>(null);
    const [generatedNonce, setGeneratedNonce] = useState<string>('');
    const [copiedShare, setCopiedShare] = useState<boolean>(false);
    const [hardeningDiff, setHardeningDiff] = useState<HardeningDiffReport | null>(null);
    const [violationJson, setViolationJson] = useState<string>(
        JSON.stringify(
            {
                'csp-report': {
                    'document-uri': 'https://app.example.com/checkout',
                    'violated-directive': 'connect-src',
                    'effective-directive': 'connect-src',
                    'blocked-uri': 'https://api.stripe.com/v1/tokens',
                },
            },
            null,
            2
        )
    );
    const [violationRecs, setViolationRecs] = useState<CspViolationRecommendation[]>([]);
    const [violationError, setViolationError] = useState<string | null>(null);
    const [simUrl, setSimUrl] = useState<string>('https://js.stripe.com/v3/');
    const [simType, setSimType] = useState<CspResourceType>('script');
    const [simOrigin, setSimOrigin] = useState<string>('https://app.example.com');

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const hash = window.location.hash;
        if (hash.startsWith('#cfg=')) {
            const decoded = decodeConfigFromShareToken(hash.slice(5));
            if (decoded) {
                setConfig(decoded);
                setStatusMessage('Loaded shared security headers configuration from URL.');
            }
        }
    }, []);

    const audit = useMemo(() => auditSecurityHeaders(config), [config]);
    const cspPreview = useMemo(() => serializeCsp(config.cspDirectives), [config.cspDirectives]);
    const exported = useMemo(
        () => exportDeploymentConfig(config, exportTarget),
        [config, exportTarget]
    );
    const simResult = useMemo(
        () => simulateCspResourceCheck(config, simUrl, simType, simOrigin),
        [config, simUrl, simType, simOrigin]
    );

    const handleApplyPreset = (presetId: string) => {
        const preset = SERVICE_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        const isStarter = preset.category === 'Starter';
        setConfig((prev) => ({
            ...prev,
            cspEnabled: true,
            cspDirectives: mergeServicePreset(prev.cspDirectives, preset, isStarter),
        }));
        setStatusMessage(`Applied ${preset.name} preset.`);
    };

    const handleAutoHarden = () => {
        setConfig((prev) => {
            const next = autoHardenSecurityHeaders(prev);
            setHardeningDiff(computeHardeningDiff(prev, next));
            return next;
        });
        setStatusMessage('Auto-hardened CSP directives and HTTP security headers to OWASP A+ baseline.');
    };

    const handleCopyShareLink = async () => {
        try {
            const token = encodeConfigToShareToken(config);
            const url = `${window.location.origin}${window.location.pathname}#cfg=${token}`;
            await navigator.clipboard.writeText(url);
            setCopiedShare(true);
            setStatusMessage('Copied shareable policy URL to clipboard.');
            setTimeout(() => setCopiedShare(false), 2000);
        } catch {
            setStatusMessage('Clipboard permission blocked — copy the URL from your address bar.');
        }
    };

    const handleAnalyzeViolation = () => {
        setViolationError(null);
        try {
            const recs = analyzeCspViolationReport(violationJson);
            setViolationRecs(recs);
            if (recs.length === 0) {
                setViolationError('No blocked-uri or CSP violation fields found in the pasted JSON.');
            } else {
                setStatusMessage(`Analyzed ${recs.length} CSP violation record(s).`);
            }
        } catch {
            setViolationError('Invalid JSON payload. Paste a valid report-uri or Reporting API JSON object/array.');
        }
    };

    const handleReset = () => {
        setConfig(createDefaultSecurityHeadersConfig());
        setTokenInputs({});
        setRawImportText('');
        setStatusMessage('Reset configuration to strict A+ default.');
    };

    const handleAddToken = (dir: CspDirectiveName, rawToken?: string) => {
        const input = rawToken ?? tokenInputs[dir] ?? '';
        const tokens = input
            .split(/\s+/)
            .map(normalizeCspToken)
            .filter(Boolean);
        if (tokens.length === 0) return;

        setConfig((prev) => {
            const existing = prev.cspDirectives[dir] || [];
            const merged = mergeCspTokens(existing, tokens);
            return {
                ...prev,
                cspDirectives: {
                    ...prev.cspDirectives,
                    [dir]: merged,
                },
            };
        });
        if (!rawToken) {
            setTokenInputs((prev) => ({ ...prev, [dir]: '' }));
        }
    };

    const handleRemoveToken = (dir: CspDirectiveName, token: string) => {
        setConfig((prev) => {
            const existing = prev.cspDirectives[dir] || [];
            const nextVals = existing.filter((t) => t !== token);
            const nextDirs = { ...prev.cspDirectives };
            if (nextVals.length === 0) {
                delete nextDirs[dir];
            } else {
                nextDirs[dir] = nextVals;
            }
            return { ...prev, cspDirectives: nextDirs };
        });
    };

    const handleToggleValueless = (dir: CspDirectiveName) => {
        setConfig((prev) => {
            const nextDirs = { ...prev.cspDirectives };
            if (dir in nextDirs) {
                delete nextDirs[dir];
            } else {
                nextDirs[dir] = [];
            }
            return { ...prev, cspDirectives: nextDirs };
        });
    };

    const handleImportExisting = () => {
        const trimmed = rawImportText.trim();
        if (!trimmed) return;
        const looksLikeMultiHeader =
            trimmed.includes('\n') &&
            /(strict-transport-security|x-frame-options|x-content-type-options|referrer-policy|permissions-policy|cross-origin-opener-policy|cross-origin-embedder-policy|cross-origin-resource-policy|x-dns-prefetch-control|content-security-policy-report-only)/i.test(
                trimmed
            );
        if (looksLikeMultiHeader) {
            setConfig(parseRawHttpHeadersBlock(trimmed));
            setStatusMessage('Imported full HTTP headers block and ran 18-rule OWASP audit.');
        } else {
            const parsedDirs = parseCspString(trimmed);
            setConfig((prev) => ({
                ...prev,
                cspEnabled: true,
                cspDirectives: parsedDirs,
            }));
            setStatusMessage('Imported Content-Security-Policy string into visual builder.');
        }
        setShowImportPanel(false);
        setActiveTab('audit');
    };

    const handleComputeHashes = async () => {
        try {
            const hashes = await computeCspInlineHashes(inlineSnippet);
            setComputedHashes(hashes);
            setStatusMessage('Computed SHA-256, SHA-384, and SHA-512 inline hashes locally.');
        } catch {
            setStatusMessage('Web Crypto API unavailable in this browser.');
        }
    };

    const handleGenerateNonce = () => {
        const nonce = generateCspNonce();
        setGeneratedNonce(nonce);
        setStatusMessage('Generated 128-bit CSPRNG CSP nonce.');
    };

    const handleCopyExport = async () => {
        try {
            await navigator.clipboard.writeText(exported.code);
            setCopiedCode(true);
            setStatusMessage(`Copied ${exported.fileName} to clipboard.`);
            setTimeout(() => setCopiedCode(false), 2000);
        } catch {
            setStatusMessage('Clipboard permission blocked — use the Download button instead.');
        }
    };

    const handleDownloadExport = () => {
        const blob = new Blob([exported.code], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exported.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy & Quick Action Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Browser-Local DevSecOps Workbench:</strong> Build, reverse-parse, lint, and hash CSP &amp; HTTP security headers locally with zero telemetry.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setShowImportPanel((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition"
                    >
                        <ClipboardPaste className="w-3.5 h-3.5" />
                        Import &amp; Audit Existing Headers
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleCopyShareLink()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                    >
                        {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                        {copiedShare ? 'Link Copied' : 'Share Policy Link'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset A+
                    </button>
                </div>
            </div>

            {/* Paste & Audit Existing Headers Panel */}
            {showImportPanel && (
                <div className="rounded-3xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                            Paste Raw CSP String or Full HTTP Response Headers (<code className="font-mono">curl -I</code>)
                        </h2>
                        <button
                            type="button"
                            onClick={() => setShowImportPanel(false)}
                            aria-label="Close import panel"
                            className="text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <textarea
                        rows={5}
                        value={rawImportText}
                        onChange={(e) => setRawImportText(e.target.value)}
                        placeholder={`Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net\nStrict-Transport-Security: max-age=3600`}
                        className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleImportExisting}
                            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                        >
                            Parse &amp; Run 18-Rule OWASP Audit
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setRawImportText(
                                    "Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com\nStrict-Transport-Security: max-age=86400\nReferrer-Policy: unsafe-url"
                                )
                            }
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                            Load Vulnerable Sample
                        </button>
                    </div>
                </div>
            )}

            {/* Live Security Grade & Score Banner */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div
                            className={`flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black shadow-sm shrink-0 ${GRADE_STYLE[audit.grade] || 'bg-slate-700 text-white'
                                }`}
                        >
                            {audit.grade}
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-lg font-bold text-slate-900 dark:text-white">
                                    OWASP Security Score: {audit.score} / 100
                                </span>
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                    {audit.findings.length} issue(s) · {audit.passedChecks.length} passed
                                </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                                <span
                                    className={`rounded-full px-2.5 py-0.5 font-semibold ${audit.hstsPreloadEligible
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                        }`}
                                >
                                    HSTS Preload: {audit.hstsPreloadEligible ? 'Eligible' : 'Not Eligible'}
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 font-semibold ${audit.crossOriginIsolatedReady
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                        }`}
                                >
                                    crossOriginIsolated: {audit.crossOriginIsolatedReady ? 'Ready' : 'Standard'}
                                </span>
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 font-mono text-slate-600 dark:text-slate-300">
                                    CSP Size: {audit.cspByteLength} B
                                </span>
                            </div>
                        </div>
                    </div>

                    {audit.findings.length > 0 && (
                        <button
                            type="button"
                            onClick={handleAutoHarden}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition"
                        >
                            <Wrench className="w-4 h-4" />
                            1-Click Auto-Harden to A+
                        </button>
                    )}
                </div>

                {/* Service Presets Quick Drawer */}
                <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        1-Click Service Presets (Merge Safe)
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {SERVICE_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                title={preset.description}
                                onClick={() => handleApplyPreset(preset.id)}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                            >
                                + {preset.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>


            {/* Before / After Auto-Harden Diff Card */}
            {hardeningDiff && (
                <div className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>
                                Auto-Harden Diff: {hardeningDiff.gradeBefore} ({hardeningDiff.scoreBefore}) →{' '}
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    {hardeningDiff.gradeAfter} ({hardeningDiff.scoreAfter})
                                </span>
                            </span>
                            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] text-white">
                                +{hardeningDiff.scoreDelta} pts
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setHardeningDiff(null)}
                            aria-label="Dismiss hardening diff"
                            className="text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {hardeningDiff.items
                            .filter((it) => it.status !== 'unchanged')
                            .map((it) => (
                                <div
                                    key={it.header}
                                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono font-bold text-slate-900 dark:text-white">{it.header}</span>
                                        <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                                            {it.status}
                                        </span>
                                    </div>
                                    {it.before && (
                                        <div className="font-mono text-[11px] text-rose-600 dark:text-rose-400 line-through break-all">
                                            − {it.before}
                                        </div>
                                    )}
                                    {it.after && (
                                        <div className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300 break-all">
                                            + {it.after}
                                        </div>
                                    )}
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* Main 5-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                ['csp', 'CSP Directives', Sliders],
                                ['headers', 'HTTP & Permissions Headers', ShieldCheck],
                                ['audit', `OWASP Audit (${audit.findings.length})`, ShieldAlert],
                                ['crypto', 'SHA Hash & Nonce Studio', KeyRound],
                                ['violations', 'URL Simulator & Violation Debugger', Bug],
                            ] as const
                        ).map(([tabId, label, Icon]) => (
                            <button
                                key={tabId}
                                type="button"
                                onClick={() => setActiveTab(tabId)}
                                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === tabId
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={config.cspEnabled}
                                onChange={(e) => setConfig((p) => ({ ...p, cspEnabled: e.target.checked }))}
                                className="rounded text-blue-600"
                            />
                            <span className="font-semibold text-slate-700 dark:text-slate-200">Enable CSP</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={config.cspReportOnly}
                                onChange={(e) => setConfig((p) => ({ ...p, cspReportOnly: e.target.checked }))}
                                className="rounded text-amber-600"
                            />
                            <span className="font-semibold text-slate-700 dark:text-slate-200">Report-Only</span>
                        </label>
                    </div>
                </div>

                {/* TAB 1: CSP Directives Visual Builder */}
                {activeTab === 'csp' && (
                    <div className="p-5 space-y-4">
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0a0f1a] p-3.5">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                Live {config.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy'} Preview
                            </div>
                            <p className="font-mono text-xs text-slate-800 dark:text-emerald-300 break-all leading-relaxed">
                                {cspPreview || '(Empty CSP — add directives below)'}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {ALL_CSP_DIRECTIVES.map((dir) => {
                                const isValueless = Boolean(dir.valueless);
                                const isActive = dir.name in config.cspDirectives;
                                const values = config.cspDirectives[dir.name] || [];

                                return (
                                    <div
                                        key={dir.name}
                                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 space-y-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                                                    {dir.label}
                                                </div>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">{dir.description}</p>
                                            </div>
                                            {isValueless && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleValueless(dir.name)}
                                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${isActive
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                                        }`}
                                                >
                                                    {isActive ? 'Enabled' : 'Disabled'}
                                                </button>
                                            )}
                                        </div>

                                        {!isValueless && (
                                            <>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {values.map((tok) => (
                                                        <span
                                                            key={tok}
                                                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold ${tok === "'unsafe-inline'" || tok === "'unsafe-eval'" || tok === '*'
                                                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                                                : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                                                }`}
                                                        >
                                                            {tok}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveToken(dir.name, tok)}
                                                                aria-label={`Remove ${tok} from ${dir.name}`}
                                                                className="hover:text-rose-600"
                                                            >
                                                                <X className="w-3 h-3" />
                                                            </button>
                                                        </span>
                                                    ))}
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="text"
                                                        value={tokenInputs[dir.name] || ''}
                                                        onChange={(e) =>
                                                            setTokenInputs((prev) => ({ ...prev, [dir.name]: e.target.value }))
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                                e.preventDefault();
                                                                handleAddToken(dir.name);
                                                            }
                                                        }}
                                                        placeholder="Add origin or keyword (e.g. 'self', https://api.site.com)"
                                                        className="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAddToken(dir.name)}
                                                        aria-label={`Add token to ${dir.name}`}
                                                        className="rounded-xl bg-blue-600 hover:bg-blue-700 p-1.5 text-white transition"
                                                    >
                                                        <Plus className="w-4 h-4" />
                                                    </button>
                                                </div>

                                                <div className="flex flex-wrap gap-1 text-[10px]">
                                                    {["'self'", "'none'", 'https:', 'data:', 'blob:', "'strict-dynamic'"].map((quick) => (
                                                        <button
                                                            key={quick}
                                                            type="button"
                                                            onClick={() => handleAddToken(dir.name, quick)}
                                                            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-slate-600 dark:text-slate-300 hover:border-blue-500"
                                                        >
                                                            +{quick}
                                                        </button>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 2: HTTP Security Headers & Permissions-Policy */}
                {activeTab === 'headers' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Core HTTP Security Headers (OWASP)
                            </h3>

                            {/* HSTS */}
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                                        Strict-Transport-Security (HSTS)
                                    </span>
                                    <input
                                        type="checkbox"
                                        aria-label="Enable HSTS"
                                        checked={config.hsts.enabled}
                                        onChange={(e) =>
                                            setConfig((p) => ({ ...p, hsts: { ...p.hsts, enabled: e.target.checked } }))
                                        }
                                        className="rounded text-blue-600"
                                    />
                                </div>
                                {config.hsts.enabled && (
                                    <div className="flex flex-wrap items-center gap-3 text-xs">
                                        <label className="flex items-center gap-1.5">
                                            <span className="text-slate-500">max-age:</span>
                                            <input
                                                type="number"
                                                min={0}
                                                value={config.hsts.maxAge}
                                                onChange={(e) =>
                                                    setConfig((p) => ({
                                                        ...p,
                                                        hsts: { ...p.hsts, maxAge: Math.max(0, Number(e.target.value) || 0) },
                                                    }))
                                                }
                                                className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                                            />
                                        </label>
                                        <label className="inline-flex items-center gap-1.5">
                                            <input
                                                type="checkbox"
                                                checked={config.hsts.includeSubDomains}
                                                onChange={(e) =>
                                                    setConfig((p) => ({
                                                        ...p,
                                                        hsts: { ...p.hsts, includeSubDomains: e.target.checked },
                                                    }))
                                                }
                                            />
                                            includeSubDomains
                                        </label>
                                        <label className="inline-flex items-center gap-1.5">
                                            <input
                                                type="checkbox"
                                                checked={config.hsts.preload}
                                                onChange={(e) =>
                                                    setConfig((p) => ({
                                                        ...p,
                                                        hsts: { ...p.hsts, preload: e.target.checked },
                                                    }))
                                                }
                                            />
                                            preload
                                        </label>
                                    </div>
                                )}
                            </div>

                            {/* Selectable Headers */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        X-Frame-Options
                                    </span>
                                    <select
                                        value={config.xFrameOptions}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                xFrameOptions: e.target.value as SecurityHeadersConfig['xFrameOptions'],
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="DENY">DENY</option>
                                        <option value="SAMEORIGIN">SAMEORIGIN</option>
                                        <option value="OMIT">Omit Header</option>
                                    </select>
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        Referrer-Policy
                                    </span>
                                    <select
                                        value={config.referrerPolicy}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                referrerPolicy: e.target.value as ReferrerPolicyValue | 'OMIT',
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="strict-origin-when-cross-origin">strict-origin-when-cross-origin</option>
                                        <option value="no-referrer">no-referrer</option>
                                        <option value="same-origin">same-origin</option>
                                        <option value="strict-origin">strict-origin</option>
                                        <option value="origin-when-cross-origin">origin-when-cross-origin</option>
                                        <option value="origin">origin</option>
                                        <option value="no-referrer-when-downgrade">no-referrer-when-downgrade</option>
                                        <option value="unsafe-url">unsafe-url (Insecure)</option>
                                        <option value="OMIT">Omit Header</option>
                                    </select>
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        Cross-Origin-Opener-Policy
                                    </span>
                                    <select
                                        value={config.coop}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                coop: e.target.value as SecurityHeadersConfig['coop'],
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="same-origin">same-origin</option>
                                        <option value="same-origin-allow-popups">same-origin-allow-popups</option>
                                        <option value="unsafe-none">unsafe-none</option>
                                        <option value="OMIT">Omit Header</option>
                                    </select>
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        Cross-Origin-Embedder-Policy
                                    </span>
                                    <select
                                        value={config.coep}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                coep: e.target.value as SecurityHeadersConfig['coep'],
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="OMIT">Omit Header</option>
                                        <option value="require-corp">require-corp (SharedArrayBuffer)</option>
                                        <option value="credentialless">credentialless</option>
                                        <option value="unsafe-none">unsafe-none</option>
                                    </select>
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        Cross-Origin-Resource-Policy
                                    </span>
                                    <select
                                        value={config.corp}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                corp: e.target.value as SecurityHeadersConfig['corp'],
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="same-origin">same-origin</option>
                                        <option value="same-site">same-site</option>
                                        <option value="cross-origin">cross-origin</option>
                                        <option value="OMIT">Omit Header</option>
                                    </select>
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between cursor-pointer">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                                        X-Content-Type-Options: nosniff
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={config.xContentTypeOptions}
                                        onChange={(e) =>
                                            setConfig((p) => ({ ...p, xContentTypeOptions: e.target.checked }))
                                        }
                                        className="rounded text-blue-600"
                                    />
                                </label>

                                <label className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 block sm:col-span-2">
                                    <span className="font-mono font-bold text-slate-900 dark:text-white block">
                                        X-DNS-Prefetch-Control
                                    </span>
                                    <select
                                        value={config.xDnsPrefetchControl}
                                        onChange={(e) =>
                                            setConfig((p) => ({
                                                ...p,
                                                xDnsPrefetchControl: e.target.value as SecurityHeadersConfig['xDnsPrefetchControl'],
                                            }))
                                        }
                                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                                    >
                                        <option value="off">off (Block speculative DNS prefetch)</option>
                                        <option value="on">on (Allow DNS prefetch)</option>
                                        <option value="OMIT">Omit Header</option>
                                    </select>
                                </label>
                            </div>
                        </div>

                        {/* Permissions-Policy Matrix */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Permissions-Policy Browser API Controls
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                {PERMISSIONS_FEATURES.map((feat) => (
                                    <div
                                        key={feat}
                                        className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2"
                                    >
                                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                                            {feat}
                                        </span>
                                        <select
                                            aria-label={`Permissions-Policy for ${feat}`}
                                            value={config.permissionsPolicy[feat]}
                                            onChange={(e) =>
                                                setConfig((p) => ({
                                                    ...p,
                                                    permissionsPolicy: {
                                                        ...p.permissionsPolicy,
                                                        [feat]: e.target.value as PermissionsPolicyMode,
                                                    },
                                                }))
                                            }
                                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px]"
                                        >
                                            <option value="none">() — Block All</option>
                                            <option value="self">(self) — Same Origin</option>
                                            <option value="all">* — Allow All</option>
                                            <option value="omit">Omit</option>
                                        </select>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: 18-Rule OWASP Audit Report */}
                {activeTab === 'audit' && (
                    <div className="p-5 space-y-5">
                        {audit.findings.length === 0 ? (
                            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                <div>
                                    <div className="font-bold text-sm">Zero Vulnerabilities Detected — OWASP Grade {audit.grade}</div>
                                    <p className="text-xs opacity-90">
                                        All 18 CSP Level 3 and HTTP Security Header checks passed with zero high or critical risks.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {audit.findings.map((f) => (
                                    <div
                                        key={f.id}
                                        className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${SEVERITY_STYLE[f.severity]
                                                        }`}
                                                >
                                                    {f.severity}
                                                </span>
                                                <span className="font-mono text-[11px] text-slate-400">{f.ruleCode}</span>
                                                <span className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {f.title}
                                                </span>
                                            </div>
                                            <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400">
                                                -{f.penalty} pts
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-400">{f.detail}</p>
                                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                                            Fix: {f.remediation}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="space-y-2">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Passed Security Checks ({audit.passedChecks.length})
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {audit.passedChecks.map((chk, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center gap-2 rounded-xl border border-emerald-200/60 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>{chk}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: Inline Script SHA-256/384/512 Hash & CSPRNG Nonce Studio */}
                {activeTab === 'crypto' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Inline Script / Style Cryptographic Hash Generator
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Paste exact inner text of an inline &lt;script&gt; or &lt;style&gt; tag (excluding the tags themselves) to replace &apos;unsafe-inline&apos; with a W3C CSP hash.
                            </p>
                            <textarea
                                rows={4}
                                value={inlineSnippet}
                                onChange={(e) => setInlineSnippet(e.target.value)}
                                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => void handleComputeHashes()}
                                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                            >
                                Compute SHA-256 / SHA-384 / SHA-512 Hashes
                            </button>

                            {computedHashes && (
                                <div className="space-y-2 pt-2">
                                    {(
                                        [
                                            ['SHA-256', computedHashes.sha256],
                                            ['SHA-384', computedHashes.sha384],
                                            ['SHA-512', computedHashes.sha512],
                                        ] as const
                                    ).map(([alg, hashVal]) => (
                                        <div
                                            key={alg}
                                            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2.5 flex flex-wrap items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="text-[10px] font-bold text-slate-500">{alg}</div>
                                                <div className="font-mono text-[11px] text-slate-900 dark:text-emerald-300 truncate">
                                                    {hashVal}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddToken('script-src', hashVal)}
                                                    className="rounded-lg bg-blue-600/10 hover:bg-blue-600 hover:text-white px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 transition"
                                                >
                                                    + script-src
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddToken('style-src', hashVal)}
                                                    className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition"
                                                >
                                                    + style-src
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                128-Bit CSPRNG Nonce Generator
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Generate a cryptographically random Base64 nonce using <code className="text-[11px]">crypto.getRandomValues()</code> for per-request SSR headers.
                            </p>
                            <button
                                type="button"
                                onClick={handleGenerateNonce}
                                className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2 text-xs font-bold transition"
                            >
                                Generate Fresh CSP Nonce
                            </button>

                            {generatedNonce && (
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2.5">
                                    <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 break-all">
                                        {generatedNonce}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleAddToken('script-src', generatedNonce)}
                                            className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white"
                                        >
                                            + Add to script-src
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleAddToken('style-src', generatedNonce)}
                                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                                        >
                                            + Add to style-src
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 5: Live CSP Resource URL Simulator & Violation JSON Debugger */}
                {activeTab === 'violations' && (
                    <div className="p-5 space-y-6">
                        {/* Live CSP Resource URL Allow / Block Simulator */}
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <Globe className="w-4 h-4 text-blue-600" />
                                    Live CSP Resource URL Simulator (Test Allow / Block Before Deploying)
                                </h3>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${simResult.allowed
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                        }`}
                                >
                                    {simResult.allowed ? 'ALLOWED' : 'BLOCKED'}
                                </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
                                <select
                                    aria-label="Resource Type"
                                    value={simType}
                                    onChange={(e) => setSimType(e.target.value as CspResourceType)}
                                    className="md:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-semibold"
                                >
                                    <option value="script">Script (&lt;script&gt;)</option>
                                    <option value="style">Stylesheet (&lt;link&gt;)</option>
                                    <option value="img">Image (&lt;img&gt;)</option>
                                    <option value="font">Web Font (@font-face)</option>
                                    <option value="connect">Fetch / XHR / WS</option>
                                    <option value="frame">Iframe (&lt;iframe&gt;)</option>
                                    <option value="media">Audio / Video</option>
                                    <option value="worker">Web Worker</option>
                                    <option value="form">Form Action</option>
                                </select>
                                <input
                                    type="text"
                                    aria-label="Resource URL to test"
                                    value={simUrl}
                                    onChange={(e) => setSimUrl(e.target.value)}
                                    placeholder="https://js.stripe.com/v3/"
                                    className="md:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono"
                                />
                                <input
                                    type="text"
                                    aria-label="Your Site Origin"
                                    value={simOrigin}
                                    onChange={(e) => setSimOrigin(e.target.value)}
                                    placeholder="https://app.example.com"
                                    className="md:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono"
                                />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                    {simResult.reason}
                                </p>
                                {!simResult.allowed && simResult.suggestedToken && (
                                    <button
                                        type="button"
                                        onClick={() => handleAddToken(simResult.suggestedDirective, simResult.suggestedToken || undefined)}
                                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white transition"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Allow {simResult.suggestedToken} in {simResult.suggestedDirective}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Paste CSP Violation Report JSON (report-uri or Reporting API)
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Paste violation payloads from browser DevTools, Sentry, or Cloudflare Logs to get exact safe directive fixes in 1 click.
                                </p>
                                <textarea
                                    rows={8}
                                    value={violationJson}
                                    onChange={(e) => setViolationJson(e.target.value)}
                                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white"
                                />
                                <button
                                    type="button"
                                    onClick={handleAnalyzeViolation}
                                    className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                                >
                                    Analyze Violation &amp; Suggest Fix
                                </button>
                                {violationError && (
                                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{violationError}</p>
                                )}
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Recommended Directive Fixes ({violationRecs.length})
                                </h3>
                                {violationRecs.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                                        Click &ldquo;Analyze Violation &amp; Suggest Fix&rdquo; to inspect blocked origins and apply safe fixes.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {violationRecs.map((rec, idx) => (
                                            <div
                                                key={idx}
                                                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                                                        {rec.directive}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-slate-500 break-all">
                                                        blocked: {rec.blockedUri}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-700 dark:text-slate-300">{rec.explanation}</p>
                                                {rec.warning && (
                                                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                                                        ⚠ {rec.warning}
                                                    </p>
                                                )}
                                                {rec.recommendedToken && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAddToken(rec.directive, rec.recommendedToken || undefined)}
                                                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition"
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                        Apply: Add {rec.recommendedToken} to {rec.directive}
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 12-Target Production Deployment Config Exporter */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <FileCode2 className="w-4 h-4 text-blue-600" />
                            Production Deployment Config Exporter (12 Targets)
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Drop-in configuration ready for edge networks, Node.js, and reverse proxies.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void handleCopyExport()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                        >
                            {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedCode ? 'Copied!' : 'Copy Config'}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadExport}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Download {exported.fileName}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {EXPORT_TARGETS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setExportTarget(t.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${exportTarget === t.id
                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <pre className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed">
                    <code>{exported.code}</code>
                </pre>

                {audit.findings.some((f) => f.severity === 'critical' || f.severity === 'high') && (
                    <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                            Notice: Your current config has critical/high OWASP findings. Click <strong>1-Click Auto-Harden to A+</strong> above before deploying to production.
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}