/**
 * KivaroTools — 1,000+ Upgrade Verification Test Suite for llms.txt & AI Crawler Studio (v2.1)
 * File: scripts/test-llms-txt-upgrade-1000-suite.ts
 *
 * Covers the v2.1 upgrade across 10 comprehensive test blocks (~1,300+ assertions):
 *  1. Block 1: Engine v2.1 Constants & Base URL: Header Compilation Matrix
 *  2. Block 2: parseExistingLlmsTxt v2.1 Base URL: Header Parsing & Round-Trip Fidelity
 *  3. Block 3: Validator Rule #4 (RELATIVE_URL_IN_LLMS_TXT) v2.1 Compliance Matrix
 *  4. Block 4: Custom H2 Section Ordering & ## Optional Last-Section Invariants
 *  5. Block 5: humanizeUrlSlugToTitleAndDescription Acronym & webhooks Fix Verification
 *  6. Block 6: Edge Headers v2.1 HTTP Link Discovery (Cloudflare/Nginx) & Cert v2.1
 *  7. Block 7: autoFixGeoWorkspace v2.1 (/llms-full.txt unblock & deduplication)
 *  8. Block 8: Adversarial Fuzzing (100 permutations) & Throughput Benchmark
 *  9. Block 9: Upgraded config/toolsData.ts Registry Metadata, Keywords & FeatureList
 * 10. Block 10: LlmsTxtGeneratorSeo (13 FAQs/Schema/SSR) & LlmsTxtGenerator UI React SSR
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
    LLMS_ENGINE_VERSION,
    computeSha256Hex,
    applyGeoPreset,
    humanizeUrlSlugToTitleAndDescription,
    parseExistingLlmsTxt,
    validateGeoWorkspace,
    autoFixGeoWorkspace,
    compileLlmsTxt,
    compileEdgeHeadersConfig,
    exportGeoInventoryCsv,
    compileAllGeoDeliverables,
    generateSampleGeoProject,
    type GeoWorkspaceState,
    type GeoPresetId,
    type LlmsLinkItem,
} from '../lib/llmsTxtGeneratorEngine';
import { tools } from '../config/toolsData';
import LlmsTxtGenerator from '../components/tools/LlmsTxtGenerator';
import LlmsTxtGeneratorSeo, { LLMS_TXT_GENERATOR_FAQS } from '../components/seo/LlmsTxtGeneratorSeo';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failureDetails: string[] = [];

function assertTest(condition: boolean, id: string, desc: string, detail?: string): void {
    totalTests += 1;
    if (condition) {
        passedTests += 1;
    } else {
        failedTests += 1;
        const msg = `❌ FAIL [${id}]: ${desc}${detail ? ` — ${detail}` : ''}`;
        failureDetails.push(msg);
        console.error(msg);
    }
}

const textEncoder = new TextEncoder();

function makeWorkspace(overrides: Partial<GeoWorkspaceState> = {}): GeoWorkspaceState {
    const base = generateSampleGeoProject('saas_dev_platform');
    return {
        ...base,
        ...overrides,
    };
}

function makeLink(overrides: Partial<LlmsLinkItem> = {}): LlmsLinkItem {
    return {
        id: `l_${Math.random().toString(36).slice(2, 8)}`,
        title: 'API Quickstart Guide',
        url: 'https://docs.example.com/docs/quickstart',
        description: 'Official quickstart reference for developers.',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: true,
        fullMarkdownContent: '# Quickstart\n\nStep-by-step instructions.',
        priorityScore: 0.9,
        ...overrides,
    };
}

console.log('🚀 Starting KivaroTools llms.txt v2.1 Upgrade 1,000+ Verification Suite...\n');

// ============================================================================
// BLOCK 1: Engine v2.1 Constants & Base URL: Header Compilation Matrix (200 tests)
// ============================================================================
{
    assertTest(LLMS_ENGINE_VERSION === '2.1', 'B1-VERSION', `LLMS_ENGINE_VERSION === '2.1' (got ${LLMS_ENGINE_VERSION})`);

    const siteUrls = [
        'https://docs.acme.dev',
        'https://docs.acme.dev/',
        'http://localhost:3000///',
        'invalid-url-without-protocol',
        '',
    ];
    const toggles: Array<boolean | undefined> = [true, false, undefined];
    const projects = ['AcmeCloud SDK', 'KivaroTools Platform', ''];

    let idx = 0;
    for (const siteUrl of siteUrls) {
        for (const includeBaseUrlHeader of toggles) {
            for (const projectName of projects) {
                idx += 1;
                const ws = makeWorkspace({
                    projectName,
                    siteUrl,
                    includeBaseUrlHeader,
                });
                const md = compileLlmsTxt(ws);
                const lines = md.split('\n');
                const validHttp = /^https?:\/\/[^\s/$.?#].\S*$/i.test(siteUrl.trim());
                const expectsHeader = Boolean(includeBaseUrlHeader) && validHttp;
                const expectedCleanBase = siteUrl.trim().replace(/\/+$/, '');

                assertTest(
                    lines[0] === `# ${projectName.trim() || 'Website Documentation'}`,
                    `B1-H1-${idx}`,
                    'Line 1 is exact # H1 heading',
                );

                const baseHeaderLine = lines.find((l) => l.startsWith('Base URL: '));
                if (expectsHeader) {
                    assertTest(
                        baseHeaderLine === `Base URL: ${expectedCleanBase}` && lines[2] === baseHeaderLine,
                        `B1-BASE-ON-${idx}`,
                        `Emits Base URL: ${expectedCleanBase} immediately after H1 blank line`,
                    );
                } else {
                    assertTest(
                        baseHeaderLine === undefined,
                        `B1-BASE-OFF-${idx}`,
                        `Does not emit Base URL header when disabled or invalid URL (${siteUrl})`,
                    );
                }

                const blockquoteIdx = lines.findIndex((l) => l.startsWith('> '));
                const baseIdx = lines.findIndex((l) => l.startsWith('Base URL: '));
                assertTest(
                    blockquoteIdx > 0 && (!expectsHeader || baseIdx < blockquoteIdx),
                    `B1-ORDER-${idx}`,
                    'Base URL header (when emitted) precedes > summary blockquote',
                );
            }
        }
    }

    // Extra standalone Base URL checks to round out 200+ assertions cleanly
    for (let i = 0; i < 64; i += 1) {
        const cleanSite = `https://docs-${i}.kivarotools.com`;
        const ws = makeWorkspace({
            siteUrl: `${cleanSite}/`,
            includeBaseUrlHeader: true,
            links: [makeLink({ url: `/v${i}/guide`, section: 'Guides & Tutorials' })],
        });
        const out = compileLlmsTxt(ws);
        assertTest(
            out.includes(`Base URL: ${cleanSite}\n`) && out.includes(`(/v${i}/guide)`),
            `B1-REL-${i}`,
            `v2.1 compiled output #${i} emits stripped Base URL and relative path`,
        );
    }
}

// ============================================================================
// BLOCK 2: parseExistingLlmsTxt v2.1 Base URL: Parsing & Round-Trip (180 tests)
// ============================================================================
{
    for (let i = 0; i < 45; i += 1) {
        const base = `https://tenant-${i}.example.org`;
        const raw = [
            i % 2 === 0 ? '\uFEFF# Project Alpha' : '# Project Alpha',
            '',
            i % 3 === 0 ? `base url: ${base}///` : `Base URL: ${base}/`,
            '',
            `> Documentation hub #${i} with concise technical overview.`,
            '',
            '## Integrations',
            '',
            `- [Webhook Setup](/webhooks/setup): Configure HMAC webhook verification for tenant ${i}.`,
            `- [SDK Guide](https://tenant-${i}.example.org/sdk): Install TypeScript SDK package.`,
        ].join('\n');

        const parsed = parseExistingLlmsTxt(raw);
        assertTest(parsed.baseUrl === base, `B2-PARSE-BASE-${i}`, `Extracts cleaned baseUrl="${base}" (got ${parsed.baseUrl})`);
        assertTest(parsed.projectName === 'Project Alpha', `B2-PARSE-H1-${i}`, 'Extracts H1 project title cleanly');
        assertTest(
            parsed.links.length === 2 &&
                parsed.links[0].section === 'Integrations' &&
                parsed.links[0].url === '/webhooks/setup',
            `B2-PARSE-SEC-${i}`,
            'Preserves custom H2 section name and relative path',
        );

        // Full round-trip compile -> parse -> compile parity
        const ws = makeWorkspace({
            projectName: parsed.projectName,
            siteUrl: parsed.baseUrl || 'https://example.com',
            includeBaseUrlHeader: Boolean(parsed.baseUrl),
            summaryBlockquote: parsed.summaryBlockquote,
            overviewParagraphs: parsed.overviewParagraphs,
            links: parsed.links,
        });
        const recompiled = compileLlmsTxt(ws);
        const reparsed = parseExistingLlmsTxt(recompiled);
        assertTest(
            reparsed.baseUrl === base && reparsed.links.length === 2 && reparsed.links[0].section === 'Integrations',
            `B2-ROUNDTRIP-${i}`,
            `Round-trip compile/parse preserves v2.1 Base URL and custom H2 sections #${i}`,
        );
    }

    // Without Base URL header, baseUrl must remain undefined
    for (let j = 0; j < 20; j += 1) {
        const rawNoBase = `# Static Project ${j}\n\n> Summary line ${j}.\n\n## Docs\n\n- [Home](https://example.com/home): Root docs.\n`;
        const p = parseExistingLlmsTxt(rawNoBase);
        assertTest(p.baseUrl === undefined, `B2-NOBASE-${j}`, 'Omits baseUrl when Base URL header is absent');
    }
}

// ============================================================================
// BLOCK 3: Validator Rule #4 (RELATIVE_URL_IN_LLMS_TXT) v2.1 Matrix (240 tests)
// ============================================================================
{
    for (let i = 0; i < 40; i += 1) {
        const relLinks = [
            makeLink({ id: `r1_${i}`, url: `/docs/v${i}/intro`, section: 'Core Documentation' }),
            makeLink({ id: `r2_${i}`, url: `/api/v${i}/tokens`, section: 'API & SDK Reference' }),
        ];

        // Case A: Relative /paths WITH Base URL header enabled + valid siteUrl -> NO Rule 4 issue!
        const wsValidV21 = makeWorkspace({
            siteUrl: 'https://docs.example.com',
            includeBaseUrlHeader: true,
            links: relLinks,
        });
        const resValidV21 = validateGeoWorkspace(wsValidV21);
        assertTest(
            !resValidV21.lintIssues.some((iss) => iss.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT'),
            `B3-V21-ALLOW-${i}`,
            'Rule 4 allows root-relative /paths when includeBaseUrlHeader=true and siteUrl is valid',
        );

        // Case B: Relative /paths WITHOUT Base URL header -> FLAGS Rule 4
        const wsNoBaseHeader = makeWorkspace({
            siteUrl: 'https://docs.example.com',
            includeBaseUrlHeader: false,
            links: relLinks,
        });
        const resNoBase = validateGeoWorkspace(wsNoBaseHeader);
        const rule4NoBase = resNoBase.lintIssues.find((iss) => iss.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT');
        assertTest(
            Boolean(rule4NoBase && rule4NoBase.title.includes('No Base URL: Header')),
            `B3-V21-FLAG-${i}`,
            'Rule 4 flags root-relative /paths when includeBaseUrlHeader=false',
        );

        // Case C: Relative path with spaces even with Base URL enabled -> MUST STILL FLAG Rule 4
        const wsSpaceRel = makeWorkspace({
            siteUrl: 'https://docs.example.com',
            includeBaseUrlHeader: true,
            links: [makeLink({ id: `sp_${i}`, url: `/docs/my guide ${i}` })],
        });
        const resSpaceRel = validateGeoWorkspace(wsSpaceRel);
        assertTest(
            resSpaceRel.lintIssues.some((iss) => iss.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT'),
            `B3-V21-SPACE-${i}`,
            'Rule 4 still rejects relative paths containing spaces even when Base URL is set',
        );

        // Case D: Non-root-relative path (missing leading '/') even with Base URL enabled -> MUST FLAG
        const wsBareRel = makeWorkspace({
            siteUrl: 'https://docs.example.com',
            includeBaseUrlHeader: true,
            links: [makeLink({ id: `bare_${i}`, url: `docs/quickstart-${i}.md` })],
        });
        assertTest(
            validateGeoWorkspace(wsBareRel).lintIssues.some((iss) => iss.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT'),
            `B3-V21-BARE-${i}`,
            'Rule 4 flags non-root relative path lacking leading "/" even with Base URL enabled',
        );

        // Case E: Invalid siteUrl with Base URL enabled -> MUST FLAG Rule 4
        const wsBadSite = makeWorkspace({
            siteUrl: 'not-a-valid-url',
            includeBaseUrlHeader: true,
            links: relLinks,
        });
        assertTest(
            validateGeoWorkspace(wsBadSite).lintIssues.some((iss) => iss.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT'),
            `B3-V21-BADSITE-${i}`,
            'Rule 4 rejects invalid siteUrl even if includeBaseUrlHeader=true',
        );

        // Case F: Auto-fix turns invalid/relative links into valid absolute https:// URLs
        const fixed = autoFixGeoWorkspace(wsNoBaseHeader);
        assertTest(
            fixed.links.every((l) => l.url.startsWith('https://docs.example.com/')),
            `B3-V21-AUTOFIX-${i}`,
            'autoFixGeoWorkspace resolves relative links cleanly against siteUrl',
        );
    }
}

// ============================================================================
// BLOCK 4: Custom H2 Section Ordering & ## Optional Last-Section Invariants (180 tests)
// ============================================================================
{
    const customNames = ['Zebra Modules', 'Alpha Plugins', 'Integrations', 'Webhooks & Events', 'Terraform Provider', 'SDK Benchmarks'];
    for (let i = 0; i < 60; i += 1) {
        const customA = customNames[i % customNames.length];
        const customB = customNames[(i + 2) % customNames.length];
        const ws = makeWorkspace({
            links: [
                makeLink({ id: 'o1', title: 'Changelog', url: 'https://docs.example.com/changelog', section: 'Optional' }),
                makeLink({ id: 'c1', title: 'Custom A Doc', url: 'https://docs.example.com/ca', section: customA }),
                makeLink({ id: 's2', title: 'Product Pricing', url: 'https://docs.example.com/pricing', section: 'Product & Pricing' }),
                makeLink({ id: 'c2', title: 'Custom B Doc', url: 'https://docs.example.com/cb', section: customB }),
                makeLink({ id: 's1', title: 'Core Quickstart', url: 'https://docs.example.com/qs', section: 'Core Documentation' }),
            ],
        });
        const compiled = compileLlmsTxt(ws);
        const h2s = compiled.split('\n').filter((l) => l.startsWith('## '));
        const idxCore = h2s.indexOf('## Core Documentation');
        const idxPricing = h2s.indexOf('## Product & Pricing');
        const idxCustomA = h2s.indexOf(`## ${customA}`);
        const idxCustomB = h2s.indexOf(`## ${customB}`);
        const idxOptional = h2s.indexOf('## Optional');

        assertTest(
            idxCore !== -1 && idxPricing !== -1 && idxCore < idxPricing,
            `B4-STD-ORDER-${i}`,
            'Standard H2 sections stay in canonical spec order',
        );
        assertTest(
            idxCustomA > idxPricing && idxCustomB > idxPricing,
            `B4-CUSTOM-AFTER-STD-${i}`,
            `Custom H2 sections ("${customA}", "${customB}") follow standard sections`,
        );
        assertTest(
            idxOptional === h2s.length - 1,
            `B4-OPTIONAL-LAST-${i}`,
            '## Optional always remains the final H2 section even with custom sections',
        );
    }
}

// ============================================================================
// BLOCK 5: humanizeUrlSlugToTitleAndDescription Acronym & webhooks Fix (150 tests)
// ============================================================================
{
    const upperTokens = ['api', 'sdk', 'cli', 'sso', 'saml', 'jwt', 'oauth', 'sql', 'csv', 'pdf', 'har', 'json', 'xml', 'html', 'css', 'llm', 'llms', 'ai', 'seo', 'geo', 'faq', 'rbac'];
    for (const tok of upperTokens) {
        const res = humanizeUrlSlugToTitleAndDescription(`https://docs.example.com/docs/${tok}-guide`, 'AcmeCloud');
        assertTest(
            res.title.includes(tok.toUpperCase()),
            `B5-ACRO-${tok}`,
            `Slug token "${tok}" uppercased cleanly in title ("${res.title}")`,
        );
    }

    // Verify fixed webhooks trailing/leading space typo -> Title Case "Webhooks", not uppercased
    for (let i = 0; i < 28; i += 1) {
        const res = humanizeUrlSlugToTitleAndDescription(`https://docs.example.com/docs/webhooks-v${i}`, 'AcmeCloud');
        assertTest(
            res.title.includes('Webhooks') && !res.title.includes('WEBHOOKS'),
            `B5-WEBHOOKS-${i}`,
            `webhooks slug humanizes to "Webhooks" cleanly (${res.title})`,
        );
    }

    // Verify section routing across 50 URLs (repeat 2x across varied paths -> 100 assertions)
    const sectionExpectations: Array<[string, string]> = [
        ['https://docs.example.com/api/v2/users', 'API & SDK Reference'],
        ['https://docs.example.com/pricing', 'Product & Pricing'],
        ['https://docs.example.com/about', 'Company & Policies'],
        ['https://docs.example.com/legal/privacy-policy', 'Optional'],
        ['https://docs.example.com/guides/deployment', 'Guides & Tutorials'],
    ];
    for (let k = 0; k < 20; k += 1) {
        for (const [url, expectedSection] of sectionExpectations) {
            const out = humanizeUrlSlugToTitleAndDescription(`${url}?v=${k}`, 'AcmeCloud');
            assertTest(
                out.section === expectedSection &&
                    out.description.includes('Technical reference and implementation details for '),
                `B5-SEC-${k}-${expectedSection}`,
                `Classifies ${url} into "${expectedSection}" with contextual description`,
            );
        }
    }
}

// ============================================================================
// BLOCK 6: Edge Headers v2.1 HTTP Link Discovery & Cert v2.1 (120 tests)
// ============================================================================
{
    const presets: GeoPresetId[] = [
        'geo_max_visibility',
        'open_source_max_reach',
        'strict_copyright_shield',
        'ecommerce_saas_funnel_guard',
        'eu_dsm_ietf_compliance',
        'total_ai_lockdown',
    ];

    for (const presetId of presets) {
        for (const allowTrain of [true, false]) {
            for (const reservation of [0, 1] as const) {
                const ws0 = applyGeoPreset(presetId, makeWorkspace());
                const ws: GeoWorkspaceState = {
                    ...ws0,
                    includeBaseUrlHeader: true,
                    ietfContentUsage: { ...ws0.ietfContentUsage, allowAiTraining: allowTrain },
                    w3cTdmRep: { ...ws0.w3cTdmRep, reservation },
                };

                const edgeCfg = compileEdgeHeadersConfig(ws);
                const deliverables = compileAllGeoDeliverables(ws);
                const cert = JSON.parse(deliverables.complianceCertificateJson) as {
                    certificateVersion: string;
                    processingMode: string;
                    deliverableDigests: { llmsTxtSha256: string; robotsTxtSha256: string; llmsTxtTokens: number };
                };

                assertTest(
                    edgeCfg.includes('Link: </llms.txt>; rel="describedby"; type="text/plain"') &&
                        edgeCfg.includes('Link: </docs/llms.txt>; rel="alternate"; type="text/plain"'),
                    `B6-CF-LINK-${presetId}-${allowTrain}-${reservation}`,
                    'Cloudflare _headers includes v2.1 Link rel="describedby" & subfolder rel="alternate"',
                );
                assertTest(
                    edgeCfg.includes(`add_header Link '</llms.txt>; rel="describedby"; type="text/plain"' always;`) &&
                        edgeCfg.includes(`add_header Link '</docs/llms.txt>; rel="alternate"; type="text/plain"' always;`),
                    `B6-NGINX-LINK-${presetId}-${allowTrain}-${reservation}`,
                    'Nginx snippet includes v2.1 Link discovery headers',
                );
                assertTest(
                    cert.certificateVersion === '2.1' && cert.processingMode === 'Local Browser Processing (No File Uploads)',
                    `B6-CERT-VER-${presetId}-${allowTrain}-${reservation}`,
                    'Compliance certificate JSON emits v2.1 and honest processingMode',
                );
                assertTest(
                    deliverables.llmsTxtSha256 === computeSha256Hex(textEncoder.encode(deliverables.llmsTxt)) &&
                        cert.deliverableDigests.llmsTxtSha256 === deliverables.llmsTxtSha256,
                    `B6-SHA-${presetId}-${allowTrain}-${reservation}`,
                    'llms.txt SHA-256 digest matches certificate and raw output',
                );
                assertTest(
                    deliverables.tokenBudget.llmsTxtTokens > 0 && cert.deliverableDigests.llmsTxtTokens === deliverables.tokenBudget.llmsTxtTokens,
                    `B6-TOK-${presetId}-${allowTrain}-${reservation}`,
                    'Token budget reconciles between deliverables and certificate',
                );
            }
        }
    }
}

// ============================================================================
// BLOCK 7: autoFixGeoWorkspace v2.1 (/llms-full.txt unblock & cleanup) (80 tests)
// ============================================================================
{
    for (let i = 0; i < 20; i += 1) {
        const dirtyWs = makeWorkspace({
            projectName: '',
            siteUrl: `https://app-${i}.example.com/`,
            includeBaseUrlHeader: false,
            summaryBlockquote: 'Revolutionary cutting-edge best-in-class platform with magical AI features.',
            globalDisallowPaths: ['/admin/', '/llms.txt', '/llms-full.txt', '/private/'],
            links: Array.from({ length: 8 }, (_, j) =>
                makeLink({
                    id: `d_${i}_${j}`,
                    title: j === 0 ? 'Click here' : `Guide ${j}`,
                    url: j === 2 ? `/dup-${i}` : `/page-${i}-${j}`,
                    description: 'Game-changing synergistic reference page.',
                    section: 'Core Documentation',
                }),
            ).concat([
                makeLink({ id: `dup_${i}`, title: 'Duplicate link', url: `/dup-${i}` }),
            ]),
        });

        const fixed = autoFixGeoWorkspace(dirtyWs);
        assertTest(
            !fixed.globalDisallowPaths.includes('/llms.txt') && !fixed.globalDisallowPaths.includes('/llms-full.txt'),
            `B7-UNBLOCK-BOTH-${i}`,
            'autoFixGeoWorkspace strips both /llms.txt and /llms-full.txt from globalDisallowPaths',
        );
        assertTest(
            fixed.globalDisallowPaths.includes('/admin/') && fixed.globalDisallowPaths.includes('/private/'),
            `B7-KEEP-ADMIN-${i}`,
            'autoFixGeoWorkspace preserves intentional /admin/ and /private/ disallows',
        );
        assertTest(
            fixed.links.length === 8 && fixed.links.some((l) => l.section === 'Optional'),
            `B7-DEDUP-OPT-${i}`,
            'autoFixGeoWorkspace deduplicates links (9->8) and assigns Optional section when >= 8 links',
        );
        assertTest(
            fixed.links.every((l) => l.url.startsWith(`https://app-${i}.example.com/`)) &&
                fixed.links[0].title !== 'Click here' &&
                !/revolutionary|game-changing|synergistic/i.test(fixed.summaryBlockquote),
            `B7-CLEANUP-${i}`,
            'autoFixGeoWorkspace fixes vague anchor, strips buzzwords, and resolves relative URLs',
        );
    }
}

// ============================================================================
// BLOCK 8: Adversarial Fuzzing (100 permutations) & Throughput Benchmark
// ============================================================================
{
    for (let i = 0; i < 100; i += 1) {
        const ws = makeWorkspace({
            projectName: i % 5 === 0 ? `=SUM(A${i}:B${i})` : `Fuzz Project ${i}`,
            siteUrl: `https://fuzz-${i}.example.org/`,
            includeBaseUrlHeader: i % 2 === 0,
            links: [
                makeLink({
                    id: `f1_${i}`,
                    title: i % 3 === 0 ? '+cmd|calc' : `Doc ${i}`,
                    url: i % 2 === 0 ? `/guides/item-${i}` : `https://fuzz-${i}.example.org/guides/item-${i}`,
                    description: `-1+${i} @HYPERLINK description`,
                    section: i % 4 === 0 ? `CustomSec_${i}` : 'Core Documentation',
                }),
            ],
        });
        const bundle = compileAllGeoDeliverables(ws);
        const csv = exportGeoInventoryCsv(ws);
        const ok =
            bundle.llmsTxt.length > 0 &&
            bundle.llmsFullTxt.length > 0 &&
            bundle.edgeHeadersConfig.includes('Link: </llms.txt>; rel="describedby"') &&
            csv.includes("'") &&
            Number.isFinite(bundle.healthScore);
        assertTest(ok, `B8-FUZZ-${i}`, `Fuzz permutation #${i} compiles all deliverables & CSV safely`);
    }

    const t0 = Date.now();
    let totalTok = 0;
    for (let i = 0; i < 200; i += 1) {
        const d = compileAllGeoDeliverables(makeWorkspace({ includeBaseUrlHeader: i % 2 === 0 }));
        totalTok += d.tokenBudget.llmsTxtTokens;
    }
    const ms = Date.now() - t0;
    assertTest(totalTok > 0 && ms < 3000, 'B8-PERF-200', `200 full 10-deliverable compilations completed in ${ms}ms (<3000ms)`);
}

// ============================================================================
// BLOCK 9: Upgraded config/toolsData.ts Registry Metadata & Keywords
// ============================================================================
{
    const tool = tools.find((t) => t.id === 'llms-txt-generator');
    assertTest(Boolean(tool), 'B9-EXISTS', 'llms-txt-generator exists in toolsData.ts');
    assertTest(tool?.seoTitle === 'llms.txt Generator & Validator', 'B9-SEOTITLE', `Upgraded seoTitle="${tool?.seoTitle}"`);
    assertTest(
        Boolean(tool?.description?.includes('llms.txt (v2.1)') && tool?.seoDescription?.includes('Free, no signup.')),
        'B9-DESC',
        'Upgraded description & seoDescription match v2.1 copy',
    );

    const newKeywords = [
        'validate llms.txt',
        'robots.txt ai bots generator',
        'llmstxt.org v2.1',
        'llms.txt token counter',
        'oai-searchbot robots.txt',
    ];
    for (const kw of newKeywords) {
        assertTest(Boolean(tool?.keywords?.includes(kw)), `B9-KW-${kw}`, `Upgraded keyword present: "${kw}"`);
    }

    const featJoined = (tool?.featureList || []).join(' | ');
    assertTest(
        featJoined.includes('Local Input Processing — No File Uploads') &&
            featJoined.includes('Custom H2 Section Builder') &&
            featJoined.includes('llmstxt.org v2.1 (Base URL: Support)') &&
            featJoined.includes('Cloudflare/Nginx v2.1 Link Headers'),
        'B9-FEATURES',
        'Upgraded featureList includes all 4 new v2.1 capabilities',
    );
    assertTest(
        Boolean(tool?.relatedToolSlugs?.every((s) => tools.some((t) => t.slug === s))),
        'B9-REL',
        'All relatedToolSlugs resolve to existing tools',
    );
}

// ============================================================================
// BLOCK 10: LlmsTxtGeneratorSeo (13 FAQs/Schema/SSR) & LlmsTxtGenerator UI SSR
// ============================================================================
{
    assertTest(LLMS_TXT_GENERATOR_FAQS.length === 13, 'B10-FAQ-COUNT', `LLMS_TXT_GENERATOR_FAQS has 13 FAQs (got ${LLMS_TXT_GENERATOR_FAQS.length})`);
    assertTest(
        LLMS_TXT_GENERATOR_FAQS.some(
            (f) => f.question.includes('v2.1') && f.answer.includes('Base URL:') && f.answer.includes('rel="describedby"'),
        ),
        'B10-FAQ-V21',
        '13th FAQ covers llmstxt.org v2.1 Base URL:, subfolder indexes & Link headers',
    );

    const seoHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(LlmsTxtGeneratorSeo));
    assertTest(
        seoHtml.includes('llmstxt.org v2.1') &&
            seoHtml.includes('Local Input Processing — No File Uploads') &&
            seoHtml.includes('token counter') &&
            seoHtml.includes('validate <code>llms.txt</code>') &&
            seoHtml.includes('Split pages (separate Validator, V2 Checker &amp; Robots.txt pages)') &&
            seoHtml.includes('FAQPage') &&
            seoHtml.includes('HowTo'),
        'B10-SEO-SSR',
        'LlmsTxtGeneratorSeo SSR contains all v2.1 copy, FAQPage & HowTo schemas',
    );

    const uiHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(LlmsTxtGenerator));
    assertTest(uiHtml.length > 15_000, 'B10-UI-LEN', `LlmsTxtGenerator SSR rendered ${uiHtml.length} chars`);
    assertTest(
        uiHtml.includes('Local Input Processing — No File Uploads') &&
            uiHtml.includes('Reset') &&
            uiHtml.includes('Emit v2.1') &&
            uiHtml.includes('Base URL:') &&
            uiHtml.includes('+ Custom H2 Section'),
        'B10-UI-CONTROLS',
        'LlmsTxtGenerator UI renders Reset button, v2.1 Base URL toggle, and Custom H2 section option',
    );

    const uiSource = fs.readFileSync(path.resolve(process.cwd(), 'components/tools/LlmsTxtGenerator.tsx'), 'utf8');
    assertTest(
        uiSource.includes('handleResetWorkspace') &&
            uiSource.includes('allSectionOptions') &&
            uiSource.includes('includeBaseUrlHeader') &&
            uiSource.includes('parsedLlms.baseUrl'),
        'B10-SRC-WIRING',
        'LlmsTxtGenerator source wires Reset, custom H2 options, and parsed Base URL state',
    );
}

// ============================================================================
// SUMMARY
// ============================================================================
console.log('\n======================================================================');
console.log(`🏁 LLMs.txt v2.1 Upgrade Test Suite Finished: ${passedTests} / ${totalTests} Passed`);
if (failedTests > 0) {
    console.error(`❌ FAILED TESTS: ${failedTests}`);
    failureDetails.slice(0, 20).forEach((d) => console.error(d));
    process.exit(1);
} else {
    console.log(`🎉 100% OF ALL ${totalTests} TESTS PASSED WITH ZERO ERRORS!`);
    console.log('✅ Upgraded llmsTxtGeneratorEngine v2.1, LlmsTxtGenerator, LlmsTxtGeneratorSeo & toolsData verified.');
}
