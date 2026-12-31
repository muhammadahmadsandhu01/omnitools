import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  applyGeoPreset,
  autoFixGeoWorkspace,
  calculateTokenBudget,
  compileAllGeoDeliverables,
  compileEdgeHeadersConfig,
  compileNextJsRoutesCode,
  compileSingleDeliverable,
  createEmptyGeoWorkspace,
  estimateTextTokens,
  generateSampleGeoProject,
  parseExistingRobotsTxt,
  proposeAutoFixGeoWorkspace,
  safeFetchPublicText,
  validateGeoWorkspace,
  LLMS_INSPECT_ERROR_CODES,
  getNextStepForInspectError,
  migrateGeoWorkspaceState,
  validateLlmsInspectResponse,
  type GeoDeliverableKey,
  type GeoWorkspaceState,
  type LlmsLinkItem,
} from '@/lib/llmsTxtGeneratorEngine';
import {
  POST,
  _resetIsolateRateLimitForTests,
  extractBrandSiteTitle,
  extractPageMeta,
} from '@/app/api/llms-inspect/route';

function makeLink(id: string, title: string, url: string, description: string, section = 'Core Documentation'): LlmsLinkItem {
  return {
    id,
    title,
    url,
    description,
    section,
    includedInLlmsTxt: true,
    includedInFullTxt: false,
    fullMarkdownContent: '',
    priorityScore: 80,
    origin: 'user',
  };
}

describe('Round 10 Item 6 — Additional Meaningful Branch Coverage (Engine & Route)', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('exercises all 6 presets, all 10 compilers, token budgets, oversized index lint, cross-domain, deprecated bots, and auto-fix branches', () => {
    const presets = [
      'geo_max_visibility',
      'open_source_max_reach',
      'strict_copyright_shield',
      'total_ai_lockdown',
      'ecommerce_saas_funnel_guard',
      'eu_dsm_ietf_compliance',
    ] as const;

    for (const preset of presets) {
      const ws = applyGeoPreset(preset, createEmptyGeoWorkspace());
      ws.projectName = `Project ${preset}`;
      ws.siteUrl = 'https://docs.example-real.com';
      ws.summaryBlockquote = 'Technical reference for developers.';
      ws.links = [
        makeLink('1', 'Getting Started', 'https://docs.example-real.com/start', 'Install the CLI and run your first build.'),
      ];
      const out = compileAllGeoDeliverables(ws);
      expect(out.llmsTxt).toContain(`# Project ${preset}`);
      expect(out.robotsTxt).toContain('User-agent:');
    }

    // Exercise sample workspaces + all single-deliverable compilers
    for (const kind of ['saas_dev_platform', 'ecommerce_storefront', 'media_research_publisher'] as const) {
      const sample = generateSampleGeoProject(kind);
      const keys: GeoDeliverableKey[] = [
        'llmsTxt',
        'llmsFullTxt',
        'llmsCtxTxt',
        'robotsTxt',
        'aiTxt',
        'tdmRepJson',
        'nextJsRoutesTs',
      ];
      for (const k of keys) {
        expect(typeof compileSingleDeliverable(sample, k)).toBe('string');
      }
      expect(compileNextJsRoutesCode(sample)).toContain('robots');
      expect(compileEdgeHeadersConfig(sample)).toContain('Link:');
    }

    // Exercise oversized index (>50 links), cross-domain link, duplicate link, vague title,
    // long blockquote, relative URL, robots blocking /llms.txt, deprecated bots, and auto-fix
    const messy: GeoWorkspaceState = createEmptyGeoWorkspace();
    messy.projectName = '';
    messy.siteUrl = 'https://acme-real.com';
    messy.summaryBlockquote = 'A'.repeat(420);
    messy.includeBaseUrlHeader = false;
    messy.globalDisallowPaths = ['/llms.txt', '/admin/'];
    messy.enforceRfc9309InheritanceGuard = false;
    messy.deprecatedTokensDetected = ['anthropic-ai', 'Claude-Web'];
    messy.ietfContentUsage = { ...messy.ietfContentUsage, enabled: true };
    messy.w3cTdmRep = { ...messy.w3cTdmRep, enabled: true, reservation: 1, policyUrl: 'https://acme-real.com/tdm' };

    const manyLinks: LlmsLinkItem[] = [];
    for (let i = 0; i < 55; i++) {
      manyLinks.push(
        makeLink(
          `l-${i}`,
          i === 0 ? 'Click Here' : `Endpoint ${i}`,
          i === 1 ? '/relative/path' : i === 2 ? 'https://other-domain.net/doc' : `https://acme-real.com/docs/p${i}`,
          i === 3 ? 'Revolutionary cutting-edge guide.' : `Documentation for endpoint ${i}.`,
          'Core Documentation'
        )
      );
    }
    manyLinks.push(makeLink('dup', 'Dup', 'https://acme-real.com/docs/p4', 'Duplicate link.'));
    messy.links = manyLinks;

    const audit = validateGeoWorkspace(messy);
    const codes = new Set(audit.lintIssues.map((i) => i.ruleCode));
    expect(codes.has('MISSING_OR_MULTIPLE_H1')).toBe(true);
    expect(codes.has('MISSING_OR_LONG_BLOCKQUOTE')).toBe(true);
    expect(codes.has('RELATIVE_URL_IN_LLMS_TXT')).toBe(true);
    expect(codes.has('DUPLICATE_LINK_URL')).toBe(true);
    expect(codes.has('VAGUE_LINK_TITLE')).toBe(true);
    expect(codes.has('OVERSIZED_LLMS_INDEX')).toBe(true);
    expect(codes.has('CROSS_DOMAIN_LINKS')).toBe(true);
    expect(codes.has('ROBOTS_BLOCKS_LLMS_TXT_PATH')).toBe(true);
    expect(codes.has('DEPRECATED_BOT_USER_AGENT')).toBe(true);

    const proposal = proposeAutoFixGeoWorkspace(messy);
    expect(proposal.changes.length).toBeGreaterThan(3);
    const autoFixed = autoFixGeoWorkspace(messy);
    expect(autoFixed.summaryBlockquote.length).toBeLessThanOrEqual(360);

    // Token budget tiers
    expect(estimateTextTokens('short text')).toBeGreaterThan(0);
    expect(estimateTextTokens('word '.repeat(50000))).toBeGreaterThan(30000);
    const budget = calculateTokenBudget(messy, 'a '.repeat(2000), 'b '.repeat(60000), 'c '.repeat(1000), 5);
    expect(budget.llmsTxtTokens).toBeGreaterThan(0);
    expect(budget.llmsFullTxtTokens).toBeGreaterThan(10000);

    // Robots parser with comments, allow, disallow, crawl-delay, deprecated tokens
    const parsedRobots = parseExistingRobotsTxt(
      [
        '# comment',
        'User-agent: anthropic-ai',
        'Disallow: /',
        'User-agent: GPTBot',
        'Disallow: /private/',
        'Allow: /docs/',
        'User-agent: *',
        'Disallow: /admin/',
        'Sitemap: https://acme-real.com/sitemap.xml',
      ].join('\n'),
      messy.bots
    );
    expect(parsedRobots.deprecatedTokensDetected).toContain('anthropic-ai');
    expect(parsedRobots.globalDisallowPaths).toContain('/admin/');
  });

  it('covers route.ts extractBrandSiteTitle, extractPageMeta, rate limiting (429), bad modes, redirect SSRF, and upstream errors', async () => {
    expect(extractBrandSiteTitle('Home | Acme Corp', 'acme.com')).toBe('Acme Corp');
    expect(extractBrandSiteTitle('Pricing - Acme', 'acme.com')).toBe('Acme');
    expect(extractBrandSiteTitle('Docs — Acme Cloud', 'acme.com')).toBe('Acme Cloud');
    expect(extractBrandSiteTitle('Getting Started – Official Website', 'mywidget.io')).toBe('Mywidget');
    expect(extractBrandSiteTitle('', 'stripe.com')).toBe('Stripe');
    expect(extractBrandSiteTitle('Welcome to NovaDB', 'novadb.dev')).toBe('NovaDB');

    const meta1 = extractPageMeta(
      '<html><head><meta property="og:title" content="OG > Title"><meta property="og:description" content="OG > Desc"></head><body><h1>Body H1</h1></body></html>'
    );
    expect(meta1.title).toContain('OG > Title');
    expect(meta1.description).toContain('OG > Desc');

    const meta2 = extractPageMeta(
      '<html><head><meta name="twitter:description" content="Tw Desc"></head><body><h1>Fallback H1</h1><p>First paragraph text.</p></body></html>'
    );
    expect(meta2.description).toBe('Tw Desc');

    const badModeReq = new NextRequest('https://kivarotools.com/api/llms-inspect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.20' },
      body: JSON.stringify({ url: 'acme.com', mode: 'invalid-mode' }),
    });
    expect((await POST(badModeReq)).status).toBe(400);

    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async () =>
        new Response('# Acme\n\n> Docs\n\n## Docs\n\n- [Home](https://rate-test.com/): Home\n', {
          status: 200,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        })) as typeof fetch;

      let saw429 = false;
      for (let i = 0; i < 35; i++) {
        const r = await POST(
          new NextRequest('https://kivarotools.com/api/llms-inspect', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.77' },
            body: JSON.stringify({ url: 'https://rate-test.com', mode: 'validate' }),
          })
        );
        if (r.status === 429) {
          saw429 = true;
          expect((await r.json()).error).toBeTruthy();
          break;
        }
      }
      expect(saw429).toBe(true);

      _resetIsolateRateLimitForTests();
      globalThis.fetch = (async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'http://127.0.0.1/secret' },
        })) as typeof fetch;

      const reqRedir = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.88' },
        body: JSON.stringify({ url: 'https://redir-evil.com', mode: 'draft' }),
      });
      const resRedir = await POST(reqRedir);
      expect([200, 400, 502]).toContain(resRedir.status);

      globalThis.fetch = (async () => {
        throw new Error('ECONNREFUSED');
      }) as typeof fetch;
      const reqErr = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.89' },
        body: JSON.stringify({ url: 'https://down-site.com', mode: 'validate' }),
      });
      const resErr = await POST(reqErr);
      expect([200, 502]).toContain(resErr.status);
      // Streamed body exceeding maxBytes without content-length header
      globalThis.fetch = (async () =>
        new Response('y'.repeat(2048), { status: 200, headers: { 'content-type': 'text/plain' } })) as typeof fetch;
      await expect(safeFetchPublicText('https://stream-big.example-real.com/file', globalThis.fetch, { maxRedirects: 2, timeoutMs: 2000, maxBytes: 512 })).rejects.toThrow(/maximum allowed size/i);

      // 302 without location header
      globalThis.fetch = (async () =>
        new Response('moved', { status: 302, headers: { 'content-type': 'text/plain' } })) as typeof fetch;
      await expect(safeFetchPublicText('https://noloc.example-real.com/file', globalThis.fetch, { maxRedirects: 2, timeoutMs: 2000, maxBytes: 1024 })).rejects.toThrow(/missing Location/i);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('covers safeFetchPublicText size/redirect/error guards and custom bot rules in robots.txt', async () => {
    const ws = createEmptyGeoWorkspace();
    ws.projectName = 'CustomBot Co';
    ws.siteUrl = 'https://custombot.com';
    ws.summaryBlockquote = 'Custom bot rules test.';
    ws.bots = ws.bots.map((b, idx) =>
      idx === 0
        ? { ...b, permission: 'CUSTOM_PATHS' as const, customAllowPaths: ['/docs/'], customDisallowPaths: ['/secret/'] }
        : idx === 1
          ? { ...b, permission: 'BLOCK' as const }
          : b
    );
    ws.links = [
      {
        id: 'c1',
        title: 'Full Guide',
        url: 'https://custombot.com/docs/guide',
        description: 'Complete reference.',
        section: 'Optional',
        includedInLlmsTxt: true,
        includedInFullTxt: true,
        fullMarkdownContent: '# Full Guide\n\nDetailed markdown body.',
        priorityScore: 40,
        origin: 'user',
      },
    ];
    const out = compileAllGeoDeliverables(ws);
    expect(out.robotsTxt).toContain('Disallow: /secret/');
    expect(out.llmsFullTxt).toContain('Detailed markdown body.');
    expect(out.llmsCtxTxt).toContain('<document');

    // Exercise validateLlmsInspectResponse for validate mode + error codes + missing fields
    expect(validateLlmsInspectResponse({
      ok: true,
      schemaVersion: '2026-12-13.1',
      mode: 'validate',
      siteUrl: 'https://custombot.com',
      llmsTxt: { found: true, status: 200, contentType: 'text/plain', bytes: 100, text: '# A' },
      robotsTxt: { found: true, status: 200, text: 'User-agent: *\nAllow: /' },
      linkChecks: [],
    }).ok).toBe(true);
    expect(validateLlmsInspectResponse({ ok: false, code: 'rate-limited', error: 'Too many requests' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'blocked-host', error: 'Private IP' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'self-fetch-unsupported', error: 'Self' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'timeout', error: 'Timed out' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'too-large', error: 'Big' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: true, mode: 'unknown' }).ok).toBe(false);

    for (const code of [...LLMS_INSPECT_ERROR_CODES, 'unknown-code']) {
      expect(getNextStepForInspectError(code).length).toBeGreaterThan(10);
    }
    const migratedFull = migrateGeoWorkspaceState({
      globalAllowPaths: ['/docs/'],
      enforceRfc9309InheritanceGuard: false,
      explicitlyAllowLlmsTxtInRobots: false,
      crawlDelaySeconds: 5,
      deprecatedTokensDetected: ['Claude-Web'],
    });
    expect(migratedFull.crawlDelaySeconds).toBe(5);
    expect(migratedFull.deprecatedTokensDetected).toContain('Claude-Web');




    // Exercise validateLlmsInspectResponse for validate mode + error codes + missing fields
    expect(validateLlmsInspectResponse({
      ok: true,
      schemaVersion: '2026-12-13.1',
      mode: 'validate',
      siteUrl: 'https://custombot.com',
      llmsTxt: { found: true, status: 200, contentType: 'text/plain', bytes: 100, text: '# A' },
      robotsTxt: { found: true, status: 200, text: 'User-agent: *\nAllow: /' },
      linkChecks: [],
    }).ok).toBe(true);
    expect(validateLlmsInspectResponse({ ok: false, code: 'rate-limited', error: 'Too many requests' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'blocked-host', error: 'Private IP' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: false, code: 'self-fetch-unsupported', error: 'Self' }).ok).toBe(false);
    expect(validateLlmsInspectResponse({ ok: true, mode: 'unknown' }).ok).toBe(false);

    const origFetch = globalThis.fetch;
    try {
      // Redirect loop (> maxHops)
      globalThis.fetch = (async () =>
        new Response(null, { status: 301, headers: { location: 'https://loop.example-real.com/next' } })) as typeof fetch;
      await expect(safeFetchPublicText('https://loop.example-real.com/start', globalThis.fetch, { maxRedirects: 2, timeoutMs: 2000, maxBytes: 1024 })).rejects.toThrow();

      // Oversized body truncation / rejection
      globalThis.fetch = (async () =>
        new Response('x'.repeat(4096), { status: 200, headers: { 'content-type': 'text/plain', 'content-length': '4096' } })) as typeof fetch;
      await expect(safeFetchPublicText('https://big.example-real.com/file', globalThis.fetch, { maxRedirects: 2, timeoutMs: 2000, maxBytes: 512 })).rejects.toThrow(/maximum allowed size/i);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

describe('safeFetchPublicText & migration edge branches (v8 >= 80%)', () => {
  it('covers non-streaming res.text(), too-large, AbortError, and reader failure paths', async () => {
    // 1. Non-streaming response (body: null) — ok & too-large
    const noBodyOk: typeof fetch = async () =>
      ({
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        body: null,
        text: async () => 'hello world',
      }) as unknown as Response;
    const r1 = await safeFetchPublicText('https://example.com/llms.txt', noBodyOk, { maxBytes: 100 });
    expect(r1.body).toBe('hello world');

    const noBodyTooLarge: typeof fetch = async () =>
      ({
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        body: null,
        text: async () => 'x'.repeat(200),
      }) as unknown as Response;
    await expect(
      safeFetchPublicText('https://example.com/llms.txt', noBodyTooLarge, { maxBytes: 50 }),
    ).rejects.toThrow(/exceeds maximum/);

    // 2. AbortError during fetch & during res.text()
    const abortErr = Object.assign(new Error('aborted'), { name: 'AbortError' });
    await expect(
      safeFetchPublicText(
        'https://example.com/llms.txt',
        async () => {
          throw abortErr;
        },
      ),
    ).rejects.toThrow(/timed out/i);

    const noBodyAbort: typeof fetch = async () =>
      ({
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        body: null,
        text: async () => {
          throw abortErr;
        },
      }) as unknown as Response;
    await expect(
      safeFetchPublicText('https://example.com/llms.txt', noBodyAbort),
    ).rejects.toThrow(/timed out/i);

    const noBodyBoom: typeof fetch = async () =>
      ({
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        body: null,
        text: async () => {
          throw new Error('text read boom');
        },
      }) as unknown as Response;
    await expect(
      safeFetchPublicText('https://example.com/llms.txt', noBodyBoom),
    ).rejects.toThrow(/Failed while reading/);

    // 3. Stream reader throws non-Abort error & AbortError
    const failingStream = (err: Error): typeof fetch => async () =>
      ({
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        body: {
          getReader: () => ({
            read: async () => {
              throw err;
            },
            cancel: async () => {},
          }),
        },
      }) as unknown as Response;
    await expect(
      safeFetchPublicText('https://example.com/llms.txt', failingStream(new Error('boom'))),
    ).rejects.toThrow(/Failed while reading/);
    await expect(
      safeFetchPublicText('https://example.com/llms.txt', failingStream(abortErr)),
    ).rejects.toThrow(/timed out/i);

    // 4. Unsupported content-type rejection when requireAllowedContentType is true
    const binaryRes: typeof fetch = async () =>
      new Response('binary', { status: 200, headers: { 'content-type': 'application/octet-stream' } });
    await expect(
      safeFetchPublicText('https://example.com/file.bin', binaryRes, { requireAllowedContentType: true }),
    ).rejects.toThrow(/Unsupported content type/);

    // 5. Migration branch coverage for bot custom paths, links, & global path filters
    const migrated = migrateGeoWorkspaceState({
      bots: [
        {
          userAgent: 'GPTBot',
          permission: 'CUSTOM_PATHS',
          customAllowPaths: ['/docs/', 123],
          customDisallowPaths: ['/private/', null],
        },
        {
          userAgent: 'ClaudeBot',
          permission: 'INVALID_PERM',
          customAllowPaths: 'not-array',
          customDisallowPaths: 'not-array',
        },
      ],
      globalDisallowPaths: ['/admin/', 42],
      globalAllowPaths: ['/public/', false],
      overviewParagraphs: ['Valid paragraph', 99],
      links: [
        { id: '', title: 123, url: null, description: null, section: '', origin: 'unknown' },
        { id: 'ok-1', title: 'Docs', url: 'https://example.com/docs', description: 'Ref', section: 'Core', includedInLlmsTxt: false, includedInFullTxt: true, fullMarkdownContent: '# Docs', priorityScore: 0.9, lastModified: '2026-01-01', origin: 'remote' },
      ],
    });
    expect(migrated.globalDisallowPaths).toEqual(['/admin/']);
    expect(migrated.globalAllowPaths).toEqual(['/public/']);
    expect(migrated.links[0]?.title).toBe('Untitled Page');
    expect(migrated.links[1]?.origin).toBe('remote');
  });
});