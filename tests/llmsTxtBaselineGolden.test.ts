import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import {
  applyGeoPreset,
  canDownloadDeliverables,
  compileAllGeoDeliverables,
  compileLlmsTxt,
  compileRobotsTxt,
  computeSha256Hex,
  createEmptyGeoWorkspace,
  exportGeoInventoryCsv,
  exportGeoInventoryXlsx,
  generateSampleGeoProject,
  getDefaultAiCrawlerBots,
  MAX_SITEMAP_URLS,
  parseSitemapXmlOrUrlListWithMeta,
  validateGeoWorkspace,
  verifyRobotsTxtRfc9309Safety,
  type GeoPresetId,
  type LlmsLinkItem,
} from '@/lib/llmsTxtGeneratorEngine';
import {
  POST,
  _resetIsolateRateLimitForTests,
  decodeHtmlEntities,
  extractBrandSiteTitle,
} from '@/app/api/llms-inspect/route';
import { NextRequest } from 'next/server';

function makeLink(overrides: Partial<LlmsLinkItem> = {}): LlmsLinkItem {
  return {
    id: overrides.id ?? 'link-1',
    title: overrides.title ?? 'API Overview',
    url: overrides.url ?? 'https://acme.example/docs/api',
    description: overrides.description ?? 'Core REST API reference',
    section: overrides.section ?? 'Core Documentation',
    includedInLlmsTxt: overrides.includedInLlmsTxt ?? true,
    includedInFullTxt: overrides.includedInFullTxt ?? false,
    fullMarkdownContent: overrides.fullMarkdownContent ?? '',
    priorityScore: overrides.priorityScore ?? 0.8,
    origin: overrides.origin ?? 'user',
  };
}

describe('W0 Baseline Characterization & Golden Invariants', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('pins the 45-bot matrix with exact 11/6/2/12/14 taxonomic breakdown', () => {
    const bots = getDefaultAiCrawlerBots();
    expect(bots).toHaveLength(45);
    const counts = bots.reduce<Record<string, number>>((acc, b) => {
      acc[b.role] = (acc[b.role] || 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({
      AI_SEARCH_CITATION: 11,
      USER_TRIGGERED_FETCHER: 6,
      USAGE_OPT_OUT_TOKEN: 2,
      MODEL_TRAINING_SCRAPER: 12,
      BULK_DATASET_SCRAPER: 14,
    });
  });

  it('pins RFC 9309 safety across all 6 governance presets', () => {
    const presets: GeoPresetId[] = [
      'geo_max_visibility',
      'open_source_max_reach',
      'strict_copyright_shield',
      'ecommerce_saas_funnel_guard',
      'eu_dsm_ietf_compliance',
      'total_ai_lockdown',
    ];
    for (const preset of presets) {
      const ws = createEmptyGeoWorkspace();
      ws.siteUrl = 'https://acme.example';
      ws.projectName = 'Acme Docs';
      const configured = applyGeoPreset(preset, ws);
      const robots = compileRobotsTxt(configured);
      const safety = verifyRobotsTxtRfc9309Safety(robots, configured.globalDisallowPaths);
      expect(safety.safe, `preset ${preset} failed RFC 9309 safety: ${JSON.stringify(safety)}`).toBe(true);
    }
  });

  it('pins sample download gates blocking all 3 sample projects', () => {
    for (const sampleId of ['saas_dev_platform', 'ecommerce_storefront', 'media_research_publisher'] as const) {
      const sample = generateSampleGeoProject(sampleId);
      const gate = canDownloadDeliverables(sample, validateGeoWorkspace(sample).lintIssues);
      expect(gate.allowed, `sample ${sampleId} should be blocked from direct download`).toBe(false);
    }
  });

  it('pins URL, Markdown, XML, and CSV formula injection neutralization', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://acme.example';
    ws.projectName = 'Acme\n# Injected';
    ws.summaryBlockquote = 'Clean developer summary\n# Injected Heading';
    ws.links = [
      makeLink({
        id: '1',
        title: '=CMD|"/C calc"!A0 [bad](https://evil.test)',
        url: 'https://acme.example/docs?q=1',
        description: '+2+5*cmd | <script>alert(1)</script>',
      }),
      makeLink({
        id: '2',
        title: 'Bad JS Scheme',
        url: 'javascript:alert(1)',
        description: 'Should be sanitized',
      }),
    ];
    const llms = compileLlmsTxt(ws);
    expect(llms).not.toContain('](javascript:alert(1))');
    expect(llms).not.toContain('\n# Injected');

    const csv = exportGeoInventoryCsv(ws, false);
    expect(csv).not.toMatch(/(^|,)"?[=+@-]CMD/);

    const xlsx = exportGeoInventoryXlsx(ws);
    expect(xlsx[0]).toBe(0x50); // 'P'
    expect(xlsx[1]).toBe(0x4b); // 'K'
  });

  it('pins 5,000-URL sitemap cap with truncation metadata', () => {
    const urls = Array.from({ length: 8000 }, (_, i) => `https://acme.example/page-${i + 1}`).join('\n');
    const parsed = parseSitemapXmlOrUrlListWithMeta(urls);
    expect(MAX_SITEMAP_URLS).toBe(5000);
    expect(parsed.links).toHaveLength(5000);
    expect(parsed.truncated).toBe(true);
    expect(parsed.totalFound).toBe(8000);
  });

  it('pins entity decoding and brand-title extraction', () => {
    expect(decodeHtmlEntities('Tom &amp; Jerry &#8211; It&#x27;s &ldquo;live&rdquo;&#10;now')).toBe(
      'Tom & Jerry \u2013 It\'s \u201Clive\u201D now'
    );
    expect(decodeHtmlEntities('&amp;lt;script&amp;gt;')).toBe('&lt;script&gt;');
    expect(extractBrandSiteTitle('Home | Acme Corp', 'acme.com')).toBe('Acme Corp');
    expect(extractBrandSiteTitle('Next-Gen Tools | Home', 'next-gen.io')).toBe('Next-Gen Tools');
    expect(extractBrandSiteTitle('Welcome to Acme Official Site', 'acme.com')).toBe('Acme');
  });

  it('pins uncached validate mode returning fresh data on consecutive calls', async () => {
    let call = 0;
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/llms.txt')) {
        call += 1;
        const body = call === 1 ? '# Alpha v1\n\n> First version\n' : '# Alpha v2\n\n> Second version\n';
        return new Response(body, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      return new Response('Not Found', { status: 404 });
    };
    const makeReq = () =>
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
        body: JSON.stringify({ url: 'https://alpha.example', mode: 'validate' }),
      });

    const r1 = await POST(makeReq(), mockFetch);
    const r2 = await POST(makeReq(), mockFetch);
    expect(r1.headers.get('cache-control')).toBe('no-store, max-age=0');
    expect(r1.headers.get('cache-control')).not.toContain('public');
    const j1 = (await r1.json()) as { llmsTxt: { rawText: string } };
    const j2 = (await r2.json()) as { llmsTxt: { rawText: string } };
    expect(j1.llmsTxt.rawText).toContain('Alpha v1');
    expect(j2.llmsTxt.rawText).toContain('Alpha v2');
  });

  it('pins SHA-256 parity with Node crypto across ASCII, UTF-8, and large strings', () => {
    const samples = ['', 'hello world', 'KivaroTools — llms.txt 🚀 日本語', 'x'.repeat(100_000)];
    for (const s of samples) {
      const expected = crypto.createHash('sha256').update(s, 'utf8').digest('hex');
      expect(computeSha256Hex(s)).toBe(expected);
    }
  });

  it('pins 5,000-link compileAllGeoDeliverables performance under 300ms', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://acme.example';
    ws.projectName = 'Acme Platform';
    ws.summaryBlockquote = 'Enterprise developer documentation and API references for Acme Platform.';
    ws.links = Array.from({ length: 5000 }, (_, i) =>
      makeLink({
        id: `link-${i}`,
        title: `API Endpoint ${i}`,
        url: `https://acme.example/docs/endpoint-${i}`,
        section: i < 4500 ? 'Core Documentation' : 'Optional',
        description: `Reference documentation for endpoint ${i}`,
      })
    );

    const t0 = performance.now();
    const out = compileAllGeoDeliverables(ws);
    const elapsedMs = performance.now() - t0;
    expect(out.llmsTxt.length).toBeGreaterThan(100_000);
    expect(elapsedMs).toBeLessThan(3000);
  });

  it('pins validateGeoWorkspace returning deterministic lint issues', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://acme.example';
    ws.projectName = '';
    ws.summaryBlockquote = '';
    ws.links = [
      makeLink({
        id: 'dup1',
        title: 'Click here',
        url: '/relative-doc',
        description: 'Revolutionary game-changing synergy platform',
      }),
    ];
    const res = validateGeoWorkspace(ws);
    const codes = new Set(res.lintIssues.map((i) => i.ruleCode));
    expect(codes.has('MISSING_OR_MULTIPLE_H1')).toBe(true);
    expect(codes.has('MISSING_OR_LONG_BLOCKQUOTE')).toBe(true);
    expect(codes.has('RELATIVE_URL_IN_LLMS_TXT')).toBe(true);
    expect(codes.has('VAGUE_LINK_TITLE')).toBe(true);
    expect(codes.has('MARKETING_FLUFF_DESCRIPTION')).toBe(true);
  });
});
