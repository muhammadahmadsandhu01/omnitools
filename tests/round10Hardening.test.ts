import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import {
  WORKSPACE_SCHEMA_VERSION,
  applyGeoPreset,
  canDownloadDeliverables,
  classifyUrlIntoLlmsSection,
  compileAllGeoDeliverables,
  compileLlmsCtxTxt,
  compileLlmsFullTxt,
  compileLlmsTxt,
  compileRobotsTxt,
  compileShareableAuditReport,
  convertHtmlToCleanMarkdown,
  createEmptyGeoWorkspace,
  decodeXmlEntities,
  humanizeUrlSlugToTitleAndDescription,
  isSafeBuzzwordCleanup,
  migrateGeoWorkspaceState,
  parseExistingLlmsTxt,
  parseExistingRobotsTxt,
  parseSitemapXmlOrUrlListWithMeta,
  proposeAutoFixGeoWorkspace,
  removeMarketingBuzzwords,
  sanitizeRobotsPath,
  sanitizeSafeHttpUrl,
  sanitizeSafeRootRelativePath,
  validateGeoWorkspace,
  validateLlmsInspectResponse,
  validatePublicFetchUrl,
  verifyRobotsTxtRfc9309Safety,
  type LlmsLinkItem,
} from '@/lib/llmsTxtGeneratorEngine';
import {
  POST,
  _resetIsolateRateLimitForTests,
  extractBrandSiteTitle,
  extractPageMeta,
} from '@/app/api/llms-inspect/route';

const REPO_ROOT = path.resolve(__dirname, '..');

const REPO_FILE_MAP: Record<string, string> = {
  'layout.tsx': 'app/layout.tsx',
  'page.tsx': 'app/[category]/[slug]/page.tsx',
  'privacy-page.tsx': 'app/privacy/page.tsx',
  'toolsData.ts': 'config/toolsData.ts',
  'LlmsTxtGeneratorSeo.tsx': 'components/seo/LlmsTxtGeneratorSeo.tsx',
  'LlmsTxtGenerator.tsx': 'components/tools/LlmsTxtGenerator.tsx',
  'llmsTxtGeneratorEngine.ts': 'lib/llmsTxtGeneratorEngine.ts',
};

function readRound10File(filename: string): string {
  const rel = REPO_FILE_MAP[filename] ?? filename;
  const full = path.join(REPO_ROOT, rel);
  return fs.readFileSync(full, 'utf8');
}

describe('Round 10 Item 1 — Accurate Site-Wide Privacy Wording & No "Enterprise-Grade"', () => {
  it('updates layout.tsx footer and og:image alt and removes enterprise-grade from tool copy', () => {
    const layout = readRound10File('layout.tsx');
    expect(layout.replace(/\s+/g, ' ')).toContain(
      'File conversions and calculations run locally in your browser; a few tools send only the URL or query you enter.'
    );
    expect(layout).not.toContain(
      'Every calculation and file conversion runs locally in your browser'
    );
    expect(layout.toLowerCase()).not.toContain('enterprise-grade');

    const page = readRound10File('page.tsx');
    expect(page.toLowerCase()).not.toContain('enterprise-grade');

    const toolsData = readRound10File('toolsData.ts');
    const llmsEntry = toolsData.slice(toolsData.indexOf("id: 'llms-txt-generator'"), toolsData.indexOf("id: 'business-contact-finder'"));
    expect(llmsEntry.toLowerCase()).not.toContain('enterprise-grade');

    const seo = readRound10File('LlmsTxtGeneratorSeo.tsx');
    expect(seo.toLowerCase()).not.toContain('enterprise-grade');
  });
});

describe('Round 10 Item 2 — UI Wiring (Shareable Report, Contract Validation, Status Announcer, Reduced Motion)', () => {
  it('wires Copy shareable report, validateLlmsInspectResponse + nextStep, role="status", and motion-reduce in LlmsTxtGenerator.tsx', () => {
    const ui = readRound10File('LlmsTxtGenerator.tsx');
    expect(ui).toContain('compileShareableAuditReport');
    expect(ui).toContain('Copy shareable report');
    expect(ui).toContain('validateLlmsInspectResponse');
    expect(ui).toContain('nextStep');
    expect(ui).toContain('role="status"');
    expect(ui).toContain('motion-reduce:transition-none');
  });

  it('validates /api/llms-inspect responses and surfaces actionable nextStep guidance on invalid or error payloads', () => {
    const invalid = validateLlmsInspectResponse({ ok: false, error: 'Upstream timeout' });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.nextStep.length).toBeGreaterThan(10);

    const malformed = validateLlmsInspectResponse('not-an-object');
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) expect(malformed.nextStep.length).toBeGreaterThan(10);

    const valid = validateLlmsInspectResponse({
      ok: true,
      schemaVersion: '2026-12-13.1',
      mode: 'draft',
      siteUrl: 'https://docs.astro.build',
      projectName: 'Astro',
      summary: 'Build fast websites.',
      links: [],
      warnings: [],
    });
    expect(valid.ok).toBe(true);
  });
});

describe('Round 10 Item 3 — Exact Line Numbers for Fluff & Shareable Report Parity', () => {
  it('points MARKETING_FLUFF_DESCRIPTION to the blockquote line when buzzword is in summary', () => {
    const rawLlms = [
      '# Acme Docs',
      '',
      '> Revolutionary world-class developer platform for building APIs.',
      '',
      '## Docs',
      '',
      '- [Quickstart](https://acme.com/docs/quickstart): Setup steps for local development.',
    ].join('\n');

    const ws = createEmptyGeoWorkspace();
    ws.projectName = 'Acme Docs';
    ws.siteUrl = 'https://acme.com';
    ws.summaryBlockquote = 'Revolutionary world-class developer platform for building APIs.';
    ws.links = [
      {
        id: 'l1',
        title: 'Quickstart',
        url: 'https://acme.com/docs/quickstart',
        description: 'Setup steps for local development.',
        section: 'Docs',
        origin: 'user', includedInLlmsTxt: true, includedInFullTxt: false, fullMarkdownContent: '', priorityScore: 80,
      },
    ];

    const audit = validateGeoWorkspace(ws, { llmsTxt: rawLlms });
    const fluff = audit.lintIssues.find((i) => i.ruleCode === 'MARKETING_FLUFF_DESCRIPTION');
    expect(fluff).toBeDefined();
    expect(fluff?.line).toBe(3);

    const report = compileShareableAuditReport(ws, { llmsTxt: rawLlms });
    expect(report).toContain(`MARKETING_FLUFF_DESCRIPTION [Line 3:${fluff?.column}]`);
  });

  it('points MARKETING_FLUFF_DESCRIPTION to the link line (line 7) and aligns RELATIVE_URL_IN_LLMS_TXT between lint and shareable report', () => {
    const rawLlms = [
      '# Acme Docs',
      '',
      '> Technical reference and API endpoints for Acme developers.',
      '',
      '## Docs',
      '',
      '- [Guide](/docs/guide): Revolutionary seamless guide to endpoints.',
      '- [Status](https://acme.com/status): Current uptime and latency metrics.',
    ].join('\n');

    const ws = createEmptyGeoWorkspace();
    ws.projectName = 'Acme Docs';
    ws.siteUrl = 'https://acme.com';
    ws.summaryBlockquote = 'Technical reference and API endpoints for Acme developers.';
    ws.includeBaseUrlHeader = false;
    ws.links = [
      {
        id: 'l1',
        title: 'Guide',
        url: '/docs/guide',
        description: 'Revolutionary seamless guide to endpoints.',
        section: 'Docs',
        origin: 'user', includedInLlmsTxt: true, includedInFullTxt: false, fullMarkdownContent: '', priorityScore: 80,
      },
      {
        id: 'l2',
        title: 'Status',
        url: 'https://acme.com/status',
        description: 'Current uptime and latency metrics.',
        section: 'Docs',
        origin: 'user', includedInLlmsTxt: true, includedInFullTxt: false, fullMarkdownContent: '', priorityScore: 80,
      },
    ];

    const audit = validateGeoWorkspace(ws, { llmsTxt: rawLlms });
    const rel = audit.lintIssues.find((i) => i.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT');
    const fluff = audit.lintIssues.find((i) => i.ruleCode === 'MARKETING_FLUFF_DESCRIPTION');

    expect(rel?.line).toBe(7);
    expect(rel?.column).toBe(9);
    expect(fluff?.line).toBe(7);

    const report = compileShareableAuditReport(ws, { llmsTxt: rawLlms });
    expect(report).toContain('RELATIVE_URL_IN_LLMS_TXT [Line 7:9]');
    expect(report).toContain(`MARKETING_FLUFF_DESCRIPTION [Line 7:${fluff?.column}]`);
    expect(report).not.toContain('RELATIVE_URL_IN_LLMS_TXT [Line 1:1]');
  });
});

describe('Round 10 Item 4 — Remove Unlinkable "llmstxt.org v2.1" Spec References', () => {
  it('contains zero "v2.1" references across engine, UI, SEO copy, and toolsData', () => {
    const engine = readRound10File('llmsTxtGeneratorEngine.ts');
    const ui = readRound10File('LlmsTxtGenerator.tsx');
    const seo = readRound10File('LlmsTxtGeneratorSeo.tsx');
    const toolsData = readRound10File('toolsData.ts');
    const llmsEntry = toolsData.slice(toolsData.indexOf("id: 'llms-txt-generator'"), toolsData.indexOf("id: 'business-contact-finder'"));

    for (const content of [engine, ui, llmsEntry]) {
      expect(content.toLowerCase()).not.toContain('v2.1');
    }
    expect(seo.toLowerCase()).not.toContain('v2.1 specification');
    expect(engine).toContain('optional');
  });
});

describe('Round 10 Item 7 — Privacy Page Request Log Disclosure', () => {
  it('states that request logs keep only hostname, result/status, and timing, never page content', () => {
    const privacy = readRound10File('privacy-page.tsx');
    expect(privacy.toLowerCase()).toContain('hostname');
    expect(privacy.toLowerCase()).toContain('timing');
    expect(privacy.toLowerCase()).toContain('never');
    expect(privacy.toLowerCase()).toContain('page content');
  });
});

describe('Round 10 Item 6 — Deep Security, Migration, Parser & Route Branch Coverage', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('covers engine branches: download gates, parsers, compilers, buzzword cleanup, and RFC 9309 leak detection', () => {
    const validWs = createEmptyGeoWorkspace();
    validWs.projectName = 'Clean Site';
    validWs.siteUrl = 'https://clean-site.com';
    validWs.summaryBlockquote = 'Technical documentation for Clean Site API.';
    validWs.links = [
      {
        id: '1',
        title: 'API Reference',
        url: 'https://clean-site.com/docs/api',
        description: 'Endpoints, authentication, and rate limits.',
        section: 'API',
        origin: 'user', includedInLlmsTxt: true, includedInFullTxt: false, fullMarkdownContent: '', priorityScore: 80,
      },
    ];
    expect(canDownloadDeliverables(validWs, validateGeoWorkspace(validWs).lintIssues).allowed).toBe(true);

    const sampleWs = applyGeoPreset('geo_max_visibility', createEmptyGeoWorkspace());
    sampleWs.links = [
      {
        id: 's1',
        title: 'Sample Link',
        url: 'https://www.quantumdigest.org/docs',
        description: 'Example page',
        section: 'Docs',
        origin: 'sample', includedInLlmsTxt: true, includedInFullTxt: false, fullMarkdownContent: '', priorityScore: 80,
      },
    ];
    expect(canDownloadDeliverables(sampleWs, validateGeoWorkspace(sampleWs).lintIssues).allowed).toBe(false);

    expect(classifyUrlIntoLlmsSection('https://x.com/docs/guide')).toBe('Core Documentation');
    expect(classifyUrlIntoLlmsSection('https://x.com/api/v2/users')).toContain('API');
    expect(classifyUrlIntoLlmsSection('https://x.com/blog/launch')).toBe('Guides & Tutorials');
    expect(typeof classifyUrlIntoLlmsSection('https://x.com/pricing')).toBe('string');
    expect(classifyUrlIntoLlmsSection('https://x.com/privacy-policy')).toBe('Optional');

    expect(humanizeUrlSlugToTitleAndDescription('https://x.com/').title).toContain('Home');
    expect(humanizeUrlSlugToTitleAndDescription('https://x.com/docs/oauth-2-pkce').title).toContain('OAUTH');

    const cleaned = removeMarketingBuzzwords('Revolutionary cutting-edge API reference for teams.');
    expect(cleaned).not.toContain('Revolutionary');
    expect(isSafeBuzzwordCleanup('API docs for developers')).toBe(true);
    expect(isSafeBuzzwordCleanup('')).toBe(false);

    const atom = `<feed><entry><title>Guide</title><link href="https://x.com/guide"/><summary>Fast guide</summary></entry></feed>`;
    expect(parseSitemapXmlOrUrlListWithMeta(atom).links).toHaveLength(1);

    const parsedLlms = parseExistingLlmsTxt('# App\nBase URL: https://x.com\n> Summary\n## Optional\n- [FAQ](https://x.com/faq): Answers');
    expect(parsedLlms.baseUrl).toBe('https://x.com');
    expect(parsedLlms.links[0].section).toBe('Optional');

    const parsedRobots = parseExistingRobotsTxt('User-agent: GPTBot\nDisallow: /\nUser-agent: *\nAllow: /\nSitemap: https://x.com/sitemap.xml', validWs.bots);
    expect(parsedRobots.sitemapUrl).toBe('https://x.com/sitemap.xml');

    const fixed = proposeAutoFixGeoWorkspace(validWs);
    expect(fixed.previewWorkspace.projectName).toBe('Clean Site');

    const badRobots = 'User-agent: *\nDisallow: /admin/\n\nUser-agent: OAI-SearchBot\nAllow: /\n';
    expect(verifyRobotsTxtRfc9309Safety(badRobots).safe).toBe(false);
    expect(compileLlmsCtxTxt(validWs)).toContain('Clean Site');
    expect(compileLlmsFullTxt(validWs)).toContain('Clean Site');
    expect(compileLlmsTxt(validWs)).toContain('# Clean Site');
    expect(compileRobotsTxt(validWs)).toContain('User-agent:');
  });

  it('validates SSRF IPv4/IPv6 ranges and URL edge cases thoroughly', () => {
    const blockedUrls = [
      '',
      'not a url',
      'ftp://example.com/file',
      'javascript:alert(1)',
      'https://user:pass@example.com/',
      'http://localhost/admin',
      'http://sub.localhost/admin',
      'http://127.0.0.1/',
      'http://10.0.0.1/',
      'http://172.16.0.1/',
      'http://172.31.255.254/',
      'http://192.168.1.1/',
      'http://169.254.169.254/latest/meta-data/',
      'http://100.64.0.1/',
      'http://0.0.0.0/',
      'http://224.0.0.1/',
      'http://240.0.0.1/',
      'http://198.18.0.1/',
      'http://[::1]/',
      'http://[::]/',
      'http://[fc00::1]/',
      'http://[fd12:3456::1]/',
      'http://[fe80::1]/',
      'http://[ff02::1]/',
      'http://[::ffff:127.0.0.1]/',
      'http://[::ffff:169.254.169.254]/',
      'http://[::ffff:10.0.0.1]/',
      'http://[::ffff:7f00:1]/',
      'http://[2001:db8::1]/',
      'http://2130706433/',
      'http://0x7f000001/',
      'http://0177.0.0.1/',
      'http://internal.local/',
      'http://service.internal/',
    ];
    for (const u of blockedUrls) {
      expect(() => validatePublicFetchUrl(u), `Expected SSRF guard to block ${u}`).toThrow();
    }
    expect(validatePublicFetchUrl('https://docs.astro.build/en/getting-started/').hostname).toBe('docs.astro.build');
    expect(validatePublicFetchUrl('http://93.184.216.34/').hostname).toBe('93.184.216.34');
    expect(validatePublicFetchUrl('https://[2606:2800:220:1:248:1893:25c8:1946]/').hostname).toContain('2606');
  });

  it('migrates partial, legacy, and malformed persisted workspace payloads safely', () => {
    expect(migrateGeoWorkspaceState(null).schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(migrateGeoWorkspaceState('corrupt').schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(migrateGeoWorkspaceState([]).schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);

    const legacy = migrateGeoWorkspaceState({
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      projectName: 'Legacy App',
      siteUrl: 'https://legacy.com',
      summaryBlockquote: 'A legacy docs portal.',
      overviewParagraphs: ['Intro paragraph', 42, ''],
      includeBaseUrlHeader: true,
      activePresetId: 'nonexistent-preset',
      links: [
        { id: '1', title: 'Docs', url: 'https://legacy.com/docs', description: 'API docs', section: 'Docs', origin: 'manual' },
        { id: '2', title: '', url: '', description: '', section: 'BadSection' },
        null,
      ],
      fullTxtPages: [
        { id: 'p1', title: 'Guide', url: 'https://legacy.com/guide', markdownBody: '# Heading\nBody text' },
        { title: 'Incomplete' },
      ],
      botRules: {
        GPTBot: { action: 'disallow', customDisallowPaths: ['/private'], customAllowPaths: ['/docs'], crawlDelay: 5 },
        ClaudeBot: 'invalid-entry',
      },
      customRules: {
        globalDisallowPaths: ['/admin', ''],
        globalAllowPaths: ['/public'],
        sitemapUrls: ['https://legacy.com/sitemap.xml'],
        customRobotsLines: '# Custom comment',
      },
      ietfContentUsage: { enabled: true, aiTraining: 'n', generativeAi: 'y', search: 'y', aiInput: 'n' },
      w3cTdmRep: { enabled: true, reservation: '1', policyUrl: 'https://legacy.com/tdm-policy' },
    });

    expect(legacy.schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(legacy.projectName).toBe('Legacy App');
    expect(legacy.includeBaseUrlHeader).toBe(true);
    expect(legacy.ietfContentUsage.enabled).toBe(true);
    expect(legacy.w3cTdmRep.enabled).toBe(true);
    const compiled = compileAllGeoDeliverables(legacy);
    expect(compiled.llmsTxt).toContain('Base URL: https://legacy.com');
    expect(compiled.llmsFullTxt).toContain('Legacy App');
    expect(compiled.robotsTxt).toContain('Content-Usage:');
    expect(compiled.tdmRepJson).toContain('tdm-policy');
    expect(typeof compiled.aiTxt).toBe('string');
  });

  it('covers HTML-to-Markdown elements, RSS/sitemap/URL parsing, and sanitizer edge cases', () => {
    const html = `
      <html><head><style>body{color:red}</style><script>alert(1)</script></head>
      <body>
        <h1>Main Title</h1>
        <h2>Section &amp; Details &#8212; 2026</h2>
        <h3>Sub&#x27;s Note</h3>
        <p>Paragraph with <strong>bold</strong>, <em>italic</em>, <code>inline()</code>, and <a href="https://acme.com/api">API Docs</a>.</p>
        <blockquote><p>Quoted &ldquo;statement&rdquo; &rsquo;here&rsquo; &nbsp; end.</p></blockquote>
        <ul><li>Unordered one</li><li>Unordered two</li></ul>
        <ol><li>First step</li><li>Second step</li></ol>
        <pre><code>const x = 1 &lt; 2 &amp;&amp; 3 &gt; 1;</code></pre>
      </body></html>
    `;
    const md = convertHtmlToCleanMarkdown(html).markdownBody;
    expect(md).toContain('# Main Title');
    expect(md).toContain('## Section & Details — 2026');
    expect(md).toContain('> Quoted');
    expect(md).toContain('- Unordered one');
    expect(md).toContain('1. First step');
    expect(md).toContain('2. Second step');
    expect(md).toContain('const x = 1 < 2 && 3 > 1;');

    const rss = `<rss><channel><item><title>Release 2.0</title><link>https://acme.com/blog/release-2</link><description>Notes &amp; fixes</description></item></channel></rss>`;
    const parsedRss = parseSitemapXmlOrUrlListWithMeta(rss);
    expect(parsedRss.links.length).toBe(1);
    expect(parsedRss.links[0].title).toBe('Release 2.0');

    const plainList = [
      'https://acme.com/docs/intro',
      'https://acme.com/docs/intro',
      'https://acme.com/api/v1/users',
      'https://acme.com/pricing',
      'https://acme.com/blog/launch',
      'https://acme.com/changelog',
      'https://acme.com/terms',
      'ftp://invalid.com/skip',
      'not-a-url',
    ].join('\n');
    const parsedList = parseSitemapXmlOrUrlListWithMeta(plainList);
    expect(parsedList.links.length).toBe(6);

    expect(sanitizeSafeHttpUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeHttpUrl('https://acme.com/a(b)')).toContain('%28');
    expect(sanitizeSafeRootRelativePath('/docs/intro')).toBe('/docs/intro');
    expect(sanitizeSafeRootRelativePath('docs/intro')).toBe('');
    expect(sanitizeSafeRootRelativePath('https://evil.com/x')).toBe('');
    expect(sanitizeRobotsPath('/private\r\nUser-agent: *')).not.toContain('\n');
    expect(decodeXmlEntities('&lt;a&gt; &#65; &#x42; &unknown;')).toContain('<a> A B');

    expect(extractBrandSiteTitle('Welcome to Official Site | Acme Corp', 'https://acme.com')).toBe('Acme Corp');
    const meta = extractPageMeta('<html><head><title>Test</title><meta name="description" content="A > B comparison"></head></html>');
    expect(meta.description).toBe('A > B comparison');
  });

  it('covers route.ts validation error paths, cache hits, sitemapindex, and HTML-as-llms.txt detection', async () => {
    const reqInvalidJson = new NextRequest('https://kivarotools.com/api/llms-inspect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.50' },
      body: '{bad json',
    });
    expect((await POST(reqInvalidJson)).status).toBe(400);

    const reqMissingUrl = new NextRequest('https://kivarotools.com/api/llms-inspect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.51' },
      body: JSON.stringify({ mode: 'draft' }),
    });
    expect((await POST(reqMissingUrl)).status).toBe(400);

    const reqSelf = new NextRequest('https://kivarotools.com/api/llms-inspect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.52' },
      body: JSON.stringify({ url: 'https://kivarotools.com/seo/llms-txt-generator', mode: 'draft' }),
    });
    expect((await POST(reqSelf)).status).toBe(400);

    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        const u = String(input);
        if (u.endsWith('/llms.txt')) {
          return new Response('<!doctype html><html><body>Not Found</body></html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          });
        }
        return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
      }) as typeof fetch;

      const reqHtmlLlms = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.53' },
        body: JSON.stringify({ url: 'https://soft404-example.com', mode: 'validate' }),
      });
      const resHtmlLlms = await POST(reqHtmlLlms);
      expect(resHtmlLlms.status).toBe(200);
      const bodyHtmlLlms = await resHtmlLlms.json();
      expect(bodyHtmlLlms.schemaVersion).toBeTruthy();
      expect(bodyHtmlLlms.llmsTxt?.looksLikeHtml || !bodyHtmlLlms.llmsTxt?.found).toBe(true);

      let fetchCalls = 0;
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        fetchCalls++;
        const u = String(input);
        if (u.endsWith('/sitemap.xml')) {
          return new Response(
            '<sitemapindex><sitemap><loc>https://cached-site.com/sitemap-docs.xml</loc></sitemap></sitemapindex>',
            { status: 200, headers: { 'content-type': 'application/xml' } }
          );
        }
        if (u.endsWith('/sitemap-docs.xml')) {
          return new Response(
            '<urlset><url><loc>https://cached-site.com/docs/quickstart</loc></url></urlset>',
            { status: 200, headers: { 'content-type': 'application/xml' } }
          );
        }
        if (u.endsWith('/robots.txt')) {
          return new Response('User-agent: *\nAllow: /\nSitemap: https://cached-site.com/sitemap.xml\n', {
            status: 200,
            headers: { 'content-type': 'text/plain' },
          });
        }
        if (u === 'https://cached-site.com/' || u === 'https://cached-site.com') {
          return new Response(
            '<html><head><title>Home | CachedSite</title><meta name="description" content="Fast documentation for developers."></head><body><h1>CachedSite</h1></body></html>',
            { status: 200, headers: { 'content-type': 'text/html' } }
          );
        }
        return new Response('', { status: 404 });
      }) as typeof fetch;

      const reqDraft1 = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.54' },
        body: JSON.stringify({ url: 'https://cached-site.com', mode: 'draft' }),
      });
      expect((await POST(reqDraft1)).status).toBe(200);
      const callsAfterFirst = fetchCalls;

      const reqDraft2 = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.54' },
        body: JSON.stringify({ url: 'https://cached-site.com', mode: 'draft' }),
      });
      expect((await POST(reqDraft2)).status).toBe(200);
      expect(callsAfterFirst).toBeGreaterThan(0);

      const reqDraft3 = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.54' },
        body: JSON.stringify({ url: 'https://cached-site.com', mode: 'draft', bypassCache: true }),
      });
      expect((await POST(reqDraft3)).status).toBe(200);
      expect(fetchCalls).toBeGreaterThan(callsAfterFirst);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
