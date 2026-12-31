import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  autoFixGeoWorkspace,
  compileSingleDeliverable,
  calculateTokenBudget,
  compileLlmsTxt,
  convertHtmlToCleanMarkdown,
  createEmptyGeoWorkspace,
  parseSitemapXmlOrUrlListWithMeta,
  decodeXmlEntities,
  escapeXmlText,
  safeFetchPublicText,
  validateGeoWorkspace,
  getDefaultAiCrawlerBots,
  getNextStepForInspectError,
  isAllowedContentType,
  isPrivateOrReservedIpv4,
  isPrivateOrReservedIpv6,
  LLMS_INSPECT_ERROR_CODES,
  parseExistingRobotsTxt,
  parseSitemapXmlOrUrlList,
  sanitizeSafeRootRelativePath,
  validateLlmsInspectResponse,
  validatePublicFetchUrl,
  type GeoDeliverableKey,
} from '@/lib/llmsTxtGeneratorEngine';
import {
  POST,
  _resetIsolateRateLimitForTests,
  checkIsolateRateLimit,
  getRegistrableDomain,
} from '@/app/api/llms-inspect/route';

describe('Coverage & Edge Branch Completeness (Engine >= 90%, Route >= 85%)', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('exercises compileSingleDeliverable across all deliverable keys and autoFixGeoWorkspace', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://cov.example';
    ws.projectName = '';
    ws.summaryBlockquote = '';
    ws.links = [
      {
        id: '1',
        title: 'Click here',
        url: '/docs/start',
        description: 'Revolutionary synergy guide',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: true,
        fullMarkdownContent: '# Start\nHello world',
        priorityScore: 0.9,
        origin: 'user',
      },
    ];
    const fixed = autoFixGeoWorkspace(ws);
    expect(fixed.links[0].url).toBe('https://cov.example/docs/start');

    const keys: GeoDeliverableKey[] = [
      'llmsTxt',
      'llmsFullTxt',
      'llmsCtxTxt',
      'robotsTxt',
      'aiTxt',
      'tdmRepJson',
      'nextJsRoutesTs',
      'edgeHeadersConfig',
      'markdownImplementationGuide',
      'complianceCertificateJson',
    ];
    for (const key of keys) {
      const out = compileSingleDeliverable(fixed, key);
      expect(typeof out).toBe('string');
      expect(out.length).toBeGreaterThan(0);
    }
  });

  it('exercises parseExistingRobotsTxt, parseSitemapXmlOrUrlList, and URL/IP guards', () => {
    const robots = [
      'User-agent: *',
      'Disallow: /admin/',
      'Allow: /llms.txt',
      'Crawl-delay: 5',
      'User-agent: GPTBot',
      'Disallow: /',
      'User-agent: anthropic-ai',
      'Disallow: /',
      'Sitemap: https://cov.example/sitemap.xml',
    ].join('\n');
    const parsed = parseExistingRobotsTxt(robots, getDefaultAiCrawlerBots());
    expect(parsed.globalDisallowPaths).toContain('/admin/');
    expect(parsed.deprecatedTokensDetected).toContain('anthropic-ai');

    const rss = `<rss><channel><item><title>Post 1</title><link>https://cov.example/blog/1</link><description>Summary 1</description></item></channel></rss>`;
    const rssLinks = parseSitemapXmlOrUrlList(rss, 'https://cov.example', 'Cov');
    expect(rssLinks).toHaveLength(1);

    expect(sanitizeSafeRootRelativePath('/docs/api')).toBe('/docs/api');
    expect(sanitizeSafeRootRelativePath('javascript:alert(1)')).toBe('');
    expect(isPrivateOrReservedIpv4([10, 0, 0, 1])).toBe(true);
    expect(isPrivateOrReservedIpv4([172, 16, 0, 1])).toBe(true);
    expect(isPrivateOrReservedIpv4([192, 168, 1, 1])).toBe(true);
    expect(isPrivateOrReservedIpv4([169, 254, 169, 254])).toBe(true);
    expect(isPrivateOrReservedIpv4([93, 184, 216, 34])).toBe(false);
    expect(isPrivateOrReservedIpv6('::1')).toBe(true);
    expect(isPrivateOrReservedIpv6('fe80::1')).toBe(true);
    expect(isPrivateOrReservedIpv6('fc00::1')).toBe(true);
    expect(isPrivateOrReservedIpv6('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIpv6('2606:2800:220:1:248:1893:25c8:1946')).toBe(false);
    expect(isAllowedContentType('text/plain; charset=utf-8')).toBe(true);
    expect(isAllowedContentType('application/octet-stream')).toBe(false);
    expect(() => validatePublicFetchUrl('http://user:pass@example.com')).toThrow();
    expect(() => validatePublicFetchUrl('https://example.com:8443/')).toThrow();
    expect(() => validatePublicFetchUrl('https://internal.local/')).toThrow();
    expect(getRegistrableDomain('docs.site.co.uk')).toBe('site.co.uk');
    expect(getRegistrableDomain('example.com')).toBe('example.com');

    for (const code of LLMS_INSPECT_ERROR_CODES) {
      expect(getNextStepForInspectError(code).length).toBeGreaterThan(10);
    }
    expect(validateLlmsInspectResponse(null).ok).toBe(false);
    expect(validateLlmsInspectResponse({ foo: 'bar' }).ok).toBe(false);
  });

  it('exercises route.ts error branches, meta-refresh fallback, and 429 rate-limit response', async () => {
    // 1. Invalid JSON body
    const badJson = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.31' },
        body: '{invalid-json',
      })
    );
    expect(badJson.status).toBe(400);

    // 2. Invalid mode
    const badMode = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.32' },
        body: JSON.stringify({ url: 'https://example.com', mode: 'bogus' }),
      })
    );
    expect(badMode.status).toBe(400);

    // 3. Self-fetch blocked cleanly
    const selfRes = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { host: 'kivarotools.com', 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.33' },
        body: JSON.stringify({ url: 'https://www.kivarotools.com', mode: 'validate' }),
      })
    );
    expect(selfRes.status).toBe(400);
    expect((await selfRes.json()).error.code).toBe('self-fetch-unsupported');

    // 4. Meta-refresh fallback in draft mode
    const refreshFetch: typeof fetch = async (input) => {
      const u = String(input);
      if (u === 'https://refresh.example/' || u === 'https://refresh.example') {
        return new Response('<html><head><meta http-equiv="refresh" content="0; url=/en/docs"></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      if (u === 'https://refresh.example/en/docs') {
        return new Response('<html><head><title>RefreshDocs</title><meta name="description" content="Docs after meta refresh."></head><body><a href="/en/docs/api">API</a></body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      if (u === 'https://refresh.example/en/docs/api') {
        return new Response('<html><head><title>API | RefreshDocs</title><meta name="description" content="API ref."></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      return new Response('Not Found', { status: 404 });
    };
    const refreshRes = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.34' },
        body: JSON.stringify({ url: 'https://refresh.example', mode: 'draft' }),
      }),
      refreshFetch
    );
    expect(refreshRes.status).toBe(200);
    const refreshJson = await refreshRes.json();
    expect(refreshJson.projectName).toBe('RefreshDocs');

    // 5. Rate-limit 429 response
    for (let i = 0; i < 20; i++) {
      expect(checkIsolateRateLimit('198.51.100.99')).toBe(true);
    }
    const limited = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.99' },
        body: JSON.stringify({ url: 'https://refresh.example', mode: 'validate' }),
      }),
      refreshFetch
    );
    expect(limited.status).toBe(429);
  });

  it('exercises calculateTokenBudget and remaining lint rules (oversized, cross-domain, placeholder, missing optional)', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://cov.example';
    ws.projectName = 'Cov Project';
    ws.summaryBlockquote = 'A'.repeat(420); // triggers long blockquote
    ws.links = [
      ...Array.from({ length: 55 }, (_, i) => ({
        id: `big-${i}`,
        title: `Doc Page ${i}`,
        url: i === 0 ? 'https://other-domain.org/ext' : i === 1 ? 'https://example.com/demo' : `https://cov.example/docs/p-${i}`,
        description: `Technical page ${i}`,
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: i < 2,
        fullMarkdownContent: i < 2 ? '# Heading\nBody text here.' : '',
        priorityScore: 0.7,
        origin: 'user' as const,
      })),
    ];
    const res = validateGeoWorkspace(ws);
    const codes = new Set(res.lintIssues.map((x) => x.ruleCode));
    expect(codes.has('OVERSIZED_LLMS_INDEX')).toBe(true);
    expect(codes.has('CROSS_DOMAIN_LINKS')).toBe(true);
    expect(codes.has('PLACEHOLDER_DOMAIN_IN_OUTPUT')).toBe(true);
    expect(codes.has('MISSING_OPTIONAL_SECTION_FOR_LARGE_INDEX')).toBe(true);

    const budget = calculateTokenBudget(ws, compileLlmsTxt(ws), '# Full\nText', '<project/>', 3.0);
    expect(budget.llmsTxtTokens).toBeGreaterThan(100);
    expect(budget.sectionBreakdown.length).toBeGreaterThan(0);
  });

  it('exercises XML helpers, redirect-loop cap, and bad-content-type guard', async () => {
    expect(decodeXmlEntities('&amp;&lt;&gt;&quot;&apos;&#x27;&#8211;')).toContain('–');
    expect(escapeXmlText('a < b & c > "d"')).toBe('a &lt; b &amp; c &gt; &quot;d&quot;');
    const idxParsed = parseSitemapXmlOrUrlListWithMeta('<sitemapindex><sitemap><loc>https://cov.example/s1.xml</loc></sitemap></sitemapindex>');
    expect(idxParsed.isSitemapIndex).toBe(true);
    const htmlMd = convertHtmlToCleanMarkdown('<h2>Sub</h2><ul><li>A</li><li>B</li></ul><pre><code>const x = 1;</code></pre><p>Visit <a href="https://cov.example">home</a></p>');
    expect(htmlMd.markdownBody).toContain('- A');

    const loopFetch: typeof fetch = async () =>
      new Response(null, { status: 302, headers: { location: 'https://loop.example/next' } });
    await expect(safeFetchPublicText('https://loop.example/start', loopFetch)).rejects.toMatchObject({
      code: 'too-many-redirects',
    });

    const binFetch: typeof fetch = async () =>
      new Response('PNGDATA', { status: 200, headers: { 'content-type': 'image/png' } });
    await expect(safeFetchPublicText('https://loop.example/img.png', binFetch)).rejects.toMatchObject({
      code: 'unsupported-content-type',
    });
  });
});
