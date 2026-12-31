import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  LLMS_INSPECT_SCHEMA_VERSION,
  safeFetchPublicText,
  validateLlmsInspectResponse,
} from '@/lib/llmsTxtGeneratorEngine';
import {
  POST,
  _getIsolateRateLimitSizeForTests,
  _resetIsolateRateLimitForTests,
  checkIsolateRateLimit,
  extractBrandSiteTitle,
  extractPageMeta,
  handleDraftMode,
  resolveClientIp,
} from '@/app/api/llms-inspect/route';

describe('D2 — Fail-Closed In-Isolate Rate Limiter & Client IP Resolution', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('fails closed (returns false) when the map is full of active entries', () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < 1000; i++) {
      expect(checkIsolateRateLimit(`198.51.100.${i}`, now)).toBe(true);
    }
    expect(_getIsolateRateLimitSizeForTests()).toBe(1000);
    // 1001st distinct IP while all 1000 entries are active MUST fail closed
    expect(checkIsolateRateLimit('203.0.113.250', now + 1000)).toBe(false);
    expect(_getIsolateRateLimitSizeForTests()).toBe(1000);

    // Once entries expire after 60s window, map prunes and allows again
    expect(checkIsolateRateLimit('203.0.113.250', now + 61_000)).toBe(true);
    expect(_getIsolateRateLimitSizeForTests()).toBe(1);
  });

  it('ignores x-forwarded-for in production when cf-connecting-ip is absent', () => {
    const prevEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    try {
      const req = new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.77' },
      });
      expect(resolveClientIp(req)).toBe('unknown-edge-client');
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });
});

describe('W3 — API Contract, schemaVersion, Client Validator & Edge Cases', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('returns schemaVersion on draft, validate, and error responses and passes client-side runtime validation', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const u = String(input);
      if (u.endsWith('/llms.txt')) {
        return new Response('# Acme\n\n> API docs\n\n## Docs\n- [API](https://acme.example/api): Reference\n- [GitHub](https://github.com/acme/repo): Repo\n', {
          status: 200,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        });
      }
      if (u.endsWith('/robots.txt')) {
        return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
      }
      if (u === 'https://acme.example/api') {
        return new Response('<html><title>API | Acme</title></html>', { status: 200, headers: { 'content-type': 'text/html' } });
      }
      return new Response('Not Found', { status: 404 });
    };

    const valRes = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.5' },
        body: JSON.stringify({ url: 'https://acme.example', mode: 'validate' }),
      }),
      mockFetch
    );
    expect(valRes.status).toBe(200);
    expect(valRes.headers.get('cache-control')).toBe('no-store, max-age=0');
    const valJson = await valRes.json();
    expect(valJson.schemaVersion).toBe(LLMS_INSPECT_SCHEMA_VERSION);
    const validated = validateLlmsInspectResponse(valJson);
    expect(validated.ok).toBe(true);
    // Same-site link checked; off-domain link marked not checked (other domain)
    expect(valJson.linkChecks.some((c: { url: string; reason?: string }) => c.url.includes('github.com') && c.reason?.includes('other domain'))).toBe(true);

    // Error response contract
    const errRes = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.5' },
        body: JSON.stringify({ url: 'http://127.0.0.1/secret', mode: 'validate' }),
      }),
      mockFetch
    );
    expect(errRes.status).toBe(403);
    const errJson = await errRes.json();
    expect(errJson.schemaVersion).toBe(LLMS_INSPECT_SCHEMA_VERSION);
    const errValidated = validateLlmsInspectResponse(errJson);
    expect(errValidated.ok).toBe(false);
    if (!errValidated.ok) {
      expect(errValidated.errorCode).toBe('blocked-host');
      expect(errValidated.nextStep).toContain('Paste/Upload');
    }
  });

  it('blocks redirects to private IP, rejects oversize responses, and aborts slow-drip streams on timeout', async () => {
    // 1. Redirect to private IP
    const redirectFetch: typeof fetch = async () =>
      new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/latest/meta-data/' } });
    await expect(safeFetchPublicText('https://public.example/', redirectFetch)).rejects.toMatchObject({ code: 'blocked-host' });

    // 2. Oversize response
    const bigFetch: typeof fetch = async () =>
      new Response('A'.repeat(2_000_000), { status: 200, headers: { 'content-type': 'text/plain' } });
    await expect(safeFetchPublicText('https://public.example/huge.txt', bigFetch, { maxBytes: 1024 })).rejects.toMatchObject({ code: 'too-large' });

    // 3. Slow-drip ReadableStream body timeout
    const slowFetch: typeof fetch = async () => {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('chunk-1'));
        },
      });
      return new Response(stream, { status: 200, headers: { 'content-type': 'text/plain' } });
    };
    await expect(safeFetchPublicText('https://public.example/slow', slowFetch, { timeoutMs: 120 })).rejects.toMatchObject({ code: 'timeout' });
  });

  it('handles HTML returned for /llms.txt, sitemap-index.xml, 0 links, and tricky meta quotes/entities', async () => {
    const meta = extractPageMeta(
      `<html><head><title>Next-Gen Tools | Home</title><meta content="Don't miss 2 > 1 &mdash; [link](https://x.test)&#10;today" name="description"></head></html>`
    );
    expect(meta.title).toBe('Next-Gen Tools | Home');
    expect(meta.description).toBe("Don't miss 2 > 1 \u2014 link today");
    expect(extractBrandSiteTitle(meta.title, 'next-gen.io')).toBe('Next-Gen Tools');

    // Sitemap index discovery
    const sitemapFetch: typeof fetch = async (input) => {
      const u = String(input);
      if (u === 'https://astro-like.example/') {
        return new Response('<html><head><title>Getting Started | AstroDocs</title><meta name="description" content="Build fast content sites."></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      if (u === 'https://astro-like.example/sitemap-index.xml') {
        return new Response('<sitemapindex><sitemap><loc>https://astro-like.example/sitemap-0.xml</loc></sitemap></sitemapindex>', {
          status: 200,
          headers: { 'content-type': 'application/xml' },
        });
      }
      if (u === 'https://astro-like.example/sitemap-0.xml') {
        return new Response('<urlset><url><loc>https://astro-like.example/docs/intro</loc></url></urlset>', {
          status: 200,
          headers: { 'content-type': 'application/xml' },
        });
      }
      if (u === 'https://astro-like.example/docs/intro') {
        return new Response('<html><head><title>Introduction | AstroDocs</title><meta name="description" content="Start building."></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      return new Response('Not Found', { status: 404 });
    };
    const draft = await handleDraftMode('https://astro-like.example', 'astro-like.example', sitemapFetch);
    expect(draft.projectName).toBe('AstroDocs');
    expect(draft.links.length).toBeGreaterThanOrEqual(1);

    // HTML returned for /llms.txt in validate mode
    const htmlLlmsFetch: typeof fetch = async (input) => {
      const u = String(input);
      if (u.endsWith('/llms.txt')) {
        return new Response('<!doctype html><html><body>404 SPA fallback</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      return new Response('Not Found', { status: 404 });
    };
    const htmlRes = await POST(
      new NextRequest('https://kivarotools.com/api/llms-inspect', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.9' },
        body: JSON.stringify({ url: 'https://spa.example', mode: 'validate' }),
      }),
      htmlLlmsFetch
    );
    const htmlJson = await htmlRes.json();
    expect(htmlJson.llmsTxt.found).toBe(false);
    expect(htmlJson.llmsTxt.error).toBe('invalid-content-type');
  });
});

describe('W9 — 22-Site Diverse Auto-Fill Quality Benchmark (Saved Fixtures)', () => {
  interface SiteFixture {
    category: 'WordPress' | 'Next.js' | 'Docs' | 'Shopify' | 'Static';
    host: string;
    homeHtml: string;
    sitemapXml: string;
    expectedBrand: string;
    expectedDescSubstring: string;
  }

  const fixtures: SiteFixture[] = [
    // WordPress (5)
    {
      category: 'WordPress',
      host: 'wpbakery-blog.example',
      homeHtml: `<html><head><title>Home &#8211; WPBakery Blog</title><meta name="description" content="Practical WordPress tutorials &amp; guides &#8212; don&#x27;t miss a release."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://wpbakery-blog.example/guides/caching</loc></url><url><loc>https://wpbakery-blog.example/guides/security</loc></url></urlset>`,
      expectedBrand: 'WPBakery Blog',
      expectedDescSubstring: "don't miss",
    },
    {
      category: 'WordPress',
      host: 'nordic-roasters.example',
      homeHtml: `<html><head><title>Welcome to Nordic Roasters | Official Site</title><meta property="og:description" content="Small-batch specialty coffee roasted in Oslo &rsquo;26."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://nordic-roasters.example/beans/ethiopia</loc></url></urlset>`,
      expectedBrand: 'Nordic Roasters',
      expectedDescSubstring: 'Oslo',
    },
    {
      category: 'WordPress',
      host: 'pixel-craft.example',
      homeHtml: `<html><head><title>Pixel-Craft | WordPress Design Studio</title><meta content="Custom themes &amp; Gutenberg blocks for editorial teams." name="description"></head></html>`,
      sitemapXml: `<urlset><url><loc>https://pixel-craft.example/services</loc></url></urlset>`,
      expectedBrand: 'Pixel-Craft',
      expectedDescSubstring: 'Gutenberg blocks',
    },
    {
      category: 'WordPress',
      host: 'dev-journal.example',
      homeHtml: `<html><head><title>Blog — Dev-Journal</title><meta name="description" content='We write "honest" benchmarks &amp; deep dives.'></head></html>`,
      sitemapXml: `<urlset><url><loc>https://dev-journal.example/benchmarks/postgres</loc></url></urlset>`,
      expectedBrand: 'Dev-Journal',
      expectedDescSubstring: '"honest" benchmarks',
    },
    {
      category: 'WordPress',
      host: 'greenleaf-health.example',
      homeHtml: `<html><head><title>Greenleaf Health - Official Website</title><meta name="description" content="Evidence-based nutrition articles &amp; clinic locations."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://greenleaf-health.example/articles/fiber</loc></url></urlset>`,
      expectedBrand: 'Greenleaf Health',
      expectedDescSubstring: 'Evidence-based nutrition',
    },
    // Next.js / SaaS (5)
    {
      category: 'Next.js',
      host: 'linear-flow.example',
      homeHtml: `<html><head><title>Linear-Flow | Issue Tracking</title><meta name="description" content="Fast issue tracking &amp; sprint planning for software teams."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://linear-flow.example/docs/api</loc></url><url><loc>https://linear-flow.example/pricing</loc></url></urlset>`,
      expectedBrand: 'Linear-Flow',
      expectedDescSubstring: 'sprint planning',
    },
    {
      category: 'Next.js',
      host: 'verge-cloud.example',
      homeHtml: `<html><head><title>Pricing | Verge Cloud</title><meta name="description" content="Deploy edge functions in 30+ regions with zero config."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://verge-cloud.example/docs/edge</loc></url></urlset>`,
      expectedBrand: 'Verge Cloud',
      expectedDescSubstring: 'edge functions',
    },
    {
      category: 'Next.js',
      host: 'pulsemetrics.example',
      homeHtml: `<html><head><title>PulseMetrics — Real-Time Analytics</title><meta name="description" content="Sub-second funnel analytics with privacy-first cookies."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://pulsemetrics.example/docs/sdk</loc></url></urlset>`,
      expectedBrand: 'PulseMetrics',
      expectedDescSubstring: 'Sub-second funnel',
    },
    {
      category: 'Next.js',
      host: 'authvault.example',
      homeHtml: `<html><head><title>AuthVault</title><meta name="description" content="Passkeys, OAuth 2.1, and enterprise SAML SSO in 5 minutes."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://authvault.example/docs/saml</loc></url></urlset>`,
      expectedBrand: 'AuthVault',
      expectedDescSubstring: 'OAuth 2.1',
    },
    {
      category: 'Next.js',
      host: 'queuekit.example',
      homeHtml: `<html><head><title>Home - QueueKit</title><meta name="twitter:description" content="Serverless background jobs &amp; cron queues for TypeScript."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://queuekit.example/docs/jobs</loc></url></urlset>`,
      expectedBrand: 'QueueKit',
      expectedDescSubstring: 'background jobs',
    },
    // Docs Platforms (5)
    {
      category: 'Docs',
      host: 'docs.hyperdb.example',
      homeHtml: `<html><head><title>Getting Started - HyperDB Docs</title><meta name="description" content="Distributed SQL documentation, CLI flags, and migrations."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://docs.hyperdb.example/cli</loc></url></urlset>`,
      expectedBrand: 'HyperDB Docs',
      expectedDescSubstring: 'Distributed SQL',
    },
    {
      category: 'Docs',
      host: 'docs.kestrel.example',
      homeHtml: `<html><head><title>Documentation | Kestrel SDK</title><meta name="description" content="Type-safe SDK reference for Node.js, Python, and Go."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://docs.kestrel.example/reference/node</loc></url></urlset>`,
      expectedBrand: 'Kestrel SDK',
      expectedDescSubstring: 'Type-safe SDK',
    },
    {
      category: 'Docs',
      host: 'docs.orbit-ui.example',
      homeHtml: `<html><head><title>Overview — Orbit-UI</title><meta name="description" content="Accessible React primitives with WCAG 2.2 AA compliance."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://docs.orbit-ui.example/components/dialog</loc></url></urlset>`,
      expectedBrand: 'Orbit-UI',
      expectedDescSubstring: 'WCAG 2.2 AA',
    },
    {
      category: 'Docs',
      host: 'docs.vectorly.example',
      homeHtml: `<html><head><title>Introduction | Vectorly</title><meta name="description" content="Hybrid BM25 + vector search index documentation."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://docs.vectorly.example/indexing</loc></url></urlset>`,
      expectedBrand: 'Vectorly',
      expectedDescSubstring: 'Hybrid BM25',
    },
    {
      category: 'Docs',
      host: 'docs.pyforge.example',
      homeHtml: `<html><head><title>PyForge Documentation</title><meta name="description" content="Python packaging, wheel builds, and lockfile resolution."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://docs.pyforge.example/lockfiles</loc></url></urlset>`,
      expectedBrand: 'PyForge Documentation',
      expectedDescSubstring: 'lockfile resolution',
    },
    // Shopify / E-commerce (4)
    {
      category: 'Shopify',
      host: 'ridge-gear.example',
      homeHtml: `<html><head><title>Ridge-Gear | Ultralight Packs</title><meta name="description" content="Durable waterproof backpacks built for multi-day alpine treks."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://ridge-gear.example/products/alpine-40l</loc></url></urlset>`,
      expectedBrand: 'Ridge-Gear',
      expectedDescSubstring: 'waterproof backpacks',
    },
    {
      category: 'Shopify',
      host: 'solaris-audio.example',
      homeHtml: `<html><head><title>Home | Solaris Audio</title><meta name="description" content="Studio monitors &amp; DACs engineered for mastering rooms."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://solaris-audio.example/products/dac-pro</loc></url></urlset>`,
      expectedBrand: 'Solaris Audio',
      expectedDescSubstring: 'Studio monitors',
    },
    {
      category: 'Shopify',
      host: 'terracotta-home.example',
      homeHtml: `<html><head><title>Welcome to Terracotta Home</title><meta property="og:description" content="Hand-thrown ceramic tableware shipped plastic-free."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://terracotta-home.example/collections/bowls</loc></url></urlset>`,
      expectedBrand: 'Terracotta Home',
      expectedDescSubstring: 'ceramic tableware',
    },
    {
      category: 'Shopify',
      host: 'velox-bikes.example',
      homeHtml: `<html><head><title>Velox Bikes — Official Site</title><meta name="description" content="Carbon gravel bikes &amp; wheelsets with lifetime frame warranty."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://velox-bikes.example/bikes/gravel</loc></url></urlset>`,
      expectedBrand: 'Velox Bikes',
      expectedDescSubstring: 'Carbon gravel bikes',
    },
    // Static / Docs / News (3)
    {
      category: 'Static',
      host: 'sqlite-notes.example',
      homeHtml: `<html><head><title>SQLite-Notes | About</title><meta name="description" content="Field notes on WAL mode, FTS5, and embedded databases."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://sqlite-notes.example/wal-mode</loc></url></urlset>`,
      expectedBrand: 'SQLite-Notes',
      expectedDescSubstring: 'WAL mode',
    },
    {
      category: 'Static',
      host: 'civic-data.example',
      homeHtml: `<html><head><title>Civic Data Portal</title><meta name="description" content="Open municipal transit, budget, and air-quality CSV datasets."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://civic-data.example/datasets/transit</loc></url></urlset>`,
      expectedBrand: 'Civic Data Portal',
      expectedDescSubstring: 'municipal transit',
    },
    {
      category: 'Static',
      host: 'rust-cookbook.example',
      homeHtml: `<html><head><title>Rust-Cookbook — Examples</title><meta name="description" content="Idiomatic Rust recipes for async I/O, parsing, and crypto."></head></html>`,
      sitemapXml: `<urlset><url><loc>https://rust-cookbook.example/async</loc></url></urlset>`,
      expectedBrand: 'Rust-Cookbook',
      expectedDescSubstring: 'Idiomatic Rust',
    },
  ];

  it('achieves >= 90% H1 brand correctness and description fidelity across 22 diverse site fixtures', async () => {
    let brandCorrect = 0;
    let descCorrect = 0;
    let linksFound = 0;
    const failures: string[] = [];

    for (const fx of fixtures) {
      const origin = `https://${fx.host}`;
      const mockFetch: typeof fetch = async (input) => {
        const u = String(input);
        if (u === `${origin}/` || u === origin) {
          return new Response(fx.homeHtml, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
        }
        if (u === `${origin}/sitemap.xml`) {
          return new Response(fx.sitemapXml, { status: 200, headers: { 'content-type': 'application/xml' } });
        }
        return new Response(`<html><head><title>Page | ${fx.expectedBrand}</title><meta name="description" content="Details on ${fx.expectedBrand}."></head></html>`, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      };

      const res = await handleDraftMode(origin, fx.host, mockFetch);
      const h1Ok = res.projectName === fx.expectedBrand;
      const descOk =
        res.summaryBlockquote.includes(fx.expectedDescSubstring) &&
        !/&(?:#\d+|#x[0-9a-f]+|amp|rsquo|mdash|ndash);/i.test(res.summaryBlockquote);
      const linkOk = res.links.length >= 1;

      if (h1Ok) brandCorrect += 1;
      else failures.push(`H1 mismatch on ${fx.host}: got "${res.projectName}", expected "${fx.expectedBrand}"`);
      if (descOk) descCorrect += 1;
      else failures.push(`Desc mismatch on ${fx.host}: got "${res.summaryBlockquote}"`);
      if (linkOk) linksFound += 1;
    }

    const brandPct = (brandCorrect / fixtures.length) * 100;
    const descPct = (descCorrect / fixtures.length) * 100;
    expect(failures).toEqual([]);
    expect(brandPct).toBeGreaterThanOrEqual(90);
    expect(descPct).toBeGreaterThanOrEqual(90);
    expect(linksFound).toBe(fixtures.length);
  });
});
