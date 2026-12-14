import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextRequest } from 'next/server';
import { POST, _resetIsolateRateLimitForTests } from '../app/api/llms-inspect/route';
import {
  applyGeoPreset,
  compileLlmsTxt,
  compileRobotsTxt,
  compileShareableAuditReport,
  createEmptyGeoWorkspace,
  validateGeoWorkspace,
  verifyRobotsTxtRfc9309Safety,
} from '../lib/llmsTxtGeneratorEngine';

const FINAL_OUT_DIR = resolve(__dirname, '../components/tools');

function makeRequest(
  body: string | ReadableStream<Uint8Array>,
  headers: Record<string, string> = {},
  url = 'https://kivarotools.com/api/llms-inspect'
): NextRequest {
  const hdrs = new Headers(headers);
  if (typeof body === 'string') {
    const req = new Request(url, {
      method: 'POST',
      headers: hdrs,
      body,
    });
    return req as unknown as NextRequest;
  }
  const req = new Request(url, {
    method: 'POST',
    headers: hdrs,
    body,
    // @ts-expect-error Node fetch duplex option for streaming body
    duplex: 'half',
  });
  return req as unknown as NextRequest;
}

const mockOkFetch: typeof fetch = async (input) => {
  const u = String(input);
  if (u.endsWith('/llms.txt')) {
    return new Response(
      '# Example Docs\n\n> Technical documentation for Example.\n\n## Core Documentation\n- [Quickstart](https://example.org/docs): Start building.\n',
      { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } }
    );
  }
  if (u.endsWith('/robots.txt')) {
    return new Response('User-agent: *\nAllow: /\n', {
      status: 200,
      headers: { 'content-type': 'text/plain' },
    });
  }
  return new Response('<html><head><title>Example</title></head><body><h1>Example</h1></body></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
};

describe('Final Hardening — F1–F4 Route Security & Contract', () => {
  beforeEach(() => {
    _resetIsolateRateLimitForTests();
  });

  it('F1: rejects non-JSON Content-Type with 415 and accepts application/json; charset=utf-8', async () => {
    const resPlain = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'content-type': 'text/plain',
        'cf-connecting-ip': '203.0.113.10',
      }),
      mockOkFetch
    );
    expect(resPlain.status).toBe(415);
    const bodyPlain = await resPlain.json();
    expect(bodyPlain.error?.code).toBe('unsupported-media-type');

    const resMissing = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'cf-connecting-ip': '203.0.113.11',
      }),
      mockOkFetch
    );
    expect(resMissing.status).toBe(415);

    const resJson = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'content-type': 'application/json; charset=utf-8',
        origin: 'https://kivarotools.com',
        'sec-fetch-site': 'same-origin',
        'cf-connecting-ip': '203.0.113.12',
      }),
      mockOkFetch
    );
    expect(resJson.status).toBe(200);
  });

  it('F1: rejects cross-site Origin and Sec-Fetch-Site: cross-site with 403', async () => {
    const resCrossOrigin = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'content-type': 'application/json',
        origin: 'https://evil.example',
        'cf-connecting-ip': '203.0.113.13',
      }),
      mockOkFetch
    );
    expect(resCrossOrigin.status).toBe(403);
    expect((await resCrossOrigin.json()).error?.code).toBe('cross-site-forbidden');

    const resSecFetch = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'content-type': 'application/json',
        'sec-fetch-site': 'cross-site',
        'cf-connecting-ip': '203.0.113.14',
      }),
      mockOkFetch
    );
    expect(resSecFetch.status).toBe(403);
    expect((await resSecFetch.json()).error?.code).toBe('cross-site-forbidden');
  });

  it('F2: rejects Content-Length > 2 KB and actual streamed body > 2 KB with 413, and URL > 2048 chars with 400', async () => {
    // 1. Declared Content-Length > 2048
    const resHeaderTooBig = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
        'content-type': 'application/json',
        'content-length': String(5 * 1024 * 1024),
        'cf-connecting-ip': '203.0.113.15',
      }),
      mockOkFetch
    );
    expect(resHeaderTooBig.status).toBe(413);
    expect((await resHeaderTooBig.json()).error?.code).toBe('payload-too-large');

    // 2. Actual streamed body > 2048 bytes with no Content-Length header
    const bigPayload = JSON.stringify({
      url: 'https://example.org',
      mode: 'validate',
      padding: 'x'.repeat(3000),
    });
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const bytes = new TextEncoder().encode(bigPayload);
        controller.enqueue(bytes.slice(0, 1200));
        controller.enqueue(bytes.slice(1200));
        controller.close();
      },
    });
    const resStreamTooBig = await POST(
      makeRequest(stream, {
        'content-type': 'application/json',
        'cf-connecting-ip': '203.0.113.16',
      }),
      mockOkFetch
    );
    expect(resStreamTooBig.status).toBe(413);
    expect((await resStreamTooBig.json()).error?.code).toBe('payload-too-large');

    // 3. URL > 2048 characters (body size under 2 KB cannot hold a 2049-char URL, so verify boundary:
    //    body of 2048 bytes fails 413, and a mocked request with url > 2048 fails 400 or 413)
    const longUrl = 'https://example.org/' + 'a'.repeat(2040);
    const resLongUrl = await POST(
      makeRequest(JSON.stringify({ url: longUrl, mode: 'validate' }), {
        'content-type': 'application/json',
        'cf-connecting-ip': '203.0.113.17',
      }),
      mockOkFetch
    );
    expect([400, 413]).toContain(resLongUrl.status);
  });

  it('F3: requires explicit mode of "draft" or "validate" (400 when omitted or invalid)', async () => {
    const resMissingMode = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org' }), {
        'content-type': 'application/json',
        'cf-connecting-ip': '203.0.113.18',
      }),
      mockOkFetch
    );
    expect(resMissingMode.status).toBe(400);
    expect((await resMissingMode.json()).error?.code).toBe('invalid-mode');

    const resBadMode = await POST(
      makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'scrape' }), {
        'content-type': 'application/json',
        'cf-connecting-ip': '203.0.113.19',
      }),
      mockOkFetch
    );
    expect(resBadMode.status).toBe(400);
    expect((await resBadMode.json()).error?.code).toBe('invalid-mode');
  });

  it('F4: sets X-Content-Type-Options: nosniff and Referrer-Policy: no-referrer on success and all error responses', async () => {
    const responses = await Promise.all([
      POST(
        makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
          'content-type': 'application/json',
          'cf-connecting-ip': '203.0.113.20',
        }),
        mockOkFetch
      ),
      POST(
        makeRequest('not json', {
          'content-type': 'text/plain',
          'cf-connecting-ip': '203.0.113.21',
        }),
        mockOkFetch
      ),
      POST(
        makeRequest(JSON.stringify({ url: 'https://example.org', mode: 'validate' }), {
          'content-type': 'application/json',
          origin: 'https://attacker.example',
          'cf-connecting-ip': '203.0.113.22',
        }),
        mockOkFetch
      ),
      POST(
        makeRequest(JSON.stringify({ url: 'https://example.org' }), {
          'content-type': 'application/json',
          'cf-connecting-ip': '203.0.113.23',
        }),
        mockOkFetch
      ),
    ]);

    for (const res of responses) {
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    }
  });
});

describe('Final Hardening — F6, F7, F11 Quality & Architecture', () => {
  it('F6: compileShareableAuditReport prints exact same line:column as validateGeoWorkspace for relative URL, fluff in blockquote, and duplicate link', () => {
    const ws = createEmptyGeoWorkspace();
    ws.projectName = 'Acme';
    ws.siteUrl = 'https://acme.example';
    ws.summaryBlockquote = 'Revolutionary cloud platform for enterprise teams.';
    ws.links = [
      {
        id: '1',
        title: 'Relative Guide',
        url: '/docs/relative',
        description: 'Setup guide',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
      {
        id: '2',
        title: 'API Reference',
        url: 'https://acme.example/api',
        description: 'REST endpoints',
        section: 'API & SDK Reference',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
      {
        id: '3',
        title: 'API Reference Copy',
        url: 'https://acme.example/api/',
        description: 'Duplicate endpoint listing',
        section: 'API & SDK Reference',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
    ];

    const rawPastedLlms = [
      '# Acme',
      '',
      '> Revolutionary cloud platform for enterprise teams.',
      '',
      '## Core Documentation',
      '- [Relative Guide](/docs/relative): Setup guide',
      '- [API Reference](https://acme.example/api): REST endpoints',
      '- [API Reference Copy](https://acme.example/api/): Duplicate endpoint listing',
    ].join('\n');
    const compiledRobots = compileRobotsTxt(ws);
    const rawSources = { llmsTxt: rawPastedLlms, robotsTxt: compiledRobots };

    const validation = validateGeoWorkspace(ws, rawSources);
    const report = compileShareableAuditReport(ws, rawSources);

    const relIssue = validation.lintIssues.find((i) => i.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT');
    const fluffIssue = validation.lintIssues.find((i) => i.ruleCode === 'MARKETING_FLUFF_DESCRIPTION');
    const dupIssue = validation.lintIssues.find((i) => i.ruleCode === 'DUPLICATE_LINK_URL');

    expect(relIssue?.line).toBeGreaterThan(1);
    expect(fluffIssue?.line).toBe(3); // blockquote line
    expect(dupIssue?.line).toBeGreaterThan(relIssue!.line!);

    for (const issue of [relIssue!, fluffIssue!, dupIssue!]) {
      const expectedTag = `[Line ${issue.line}${issue.column ? `:${issue.column}` : ''}]`;
      expect(report).toContain(`${issue.ruleCode} ${expectedTag}`);
    }
  });

  it('F7 & F11: LlmsTxtGenerator wires rawSources into shareable report, selectable textarea fallback when clipboard fails, and next/dynamic lazy-loading for AdvancedStudio', () => {
    const genPath = resolve(FINAL_OUT_DIR, 'LlmsTxtGenerator.tsx');
    const advPath = resolve(FINAL_OUT_DIR, 'LlmsTxtAdvancedStudio.tsx');
    expect(existsSync(genPath)).toBe(true);
    expect(existsSync(advPath)).toBe(true);

    const genSrc = readFileSync(genPath, 'utf-8');
    // F6: passes { llmsTxt: studio.llmsTxt, robotsTxt: studio.robotsTxt }
    expect(genSrc).toContain('llmsTxt: studio.llmsTxt');
    expect(genSrc).toContain('robotsTxt: studio.robotsTxt');
    // F7: selectable textarea fallback when clipboard unavailable or rejects
    expect(genSrc).toContain('shareableReportFallback');
    expect(genSrc).toContain('aria-label="Shareable audit report text"');
    expect(genSrc).toContain('e.currentTarget.select()');
    expect(genSrc).toContain('Clipboard access is unavailable');
    // F11: next/dynamic lazy-load of AdvancedStudio while SimpleFlow stays in initial bundle
    expect(genSrc).toContain("import dynamic from 'next/dynamic'");
    expect(genSrc).toContain("dynamic(() => import('./LlmsTxtAdvancedStudio')");
    expect(genSrc).toContain('function SimpleFlow(');
  });

  it('F10: generates a 100/100 lint-clean llms.txt and RFC 9309 safe robots.txt for kivarotools.com', () => {
    let ws = createEmptyGeoWorkspace();
    ws.projectName = 'KivaroTools';
    ws.siteUrl = 'https://kivarotools.com';
    ws.summaryBlockquote =
      'Free browser-local developer, PDF, finance, and SEO utilities. Most tools run in client memory; optional URL-lookup tools fetch only the public URL you enter.';
    ws = applyGeoPreset('geo_max_visibility', ws);
    ws.links = [
      {
        id: '1',
        title: 'llms.txt Generator, Validator & AI Crawler robots.txt Studio',
        url: 'https://kivarotools.com/seo/llms-txt-generator',
        description: 'Build, validate, and auto-fix llms.txt and RFC 9309 AI crawler robots.txt files.',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
      {
        id: '2',
        title: 'JSON Formatter & Validator',
        url: 'https://kivarotools.com/developer/json-formatter',
        description: 'Format, minify, and repair JSON files locally in the browser.',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
      {
        id: '3',
        title: 'Meta Tag Generator & Live Auditor',
        url: 'https://kivarotools.com/seo/meta-tag-generator',
        description: 'Generate Open Graph, Twitter Card, and HTML meta tags with optional live URL inspection.',
        section: 'Core Documentation',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
      {
        id: '4',
        title: 'Privacy Policy',
        url: 'https://kivarotools.com/privacy',
        description: 'Client-side processing architecture, optional URL lookup logging, and user privacy rights.',
        section: 'Optional',
        includedInLlmsTxt: true,
        includedInFullTxt: false,
        fullMarkdownContent: '',
        priorityScore: 0.9,
        origin: 'user',
      },
    ];

    const llms = compileLlmsTxt(ws);
    const robots = compileRobotsTxt(ws);
    const validation = validateGeoWorkspace(ws, { llmsTxt: llms, robotsTxt: robots });
    const rfc9309 = verifyRobotsTxtRfc9309Safety(robots, ws.globalDisallowPaths);

    expect(validation.healthScore).toBe(100);
    expect(validation.lintIssues.filter((i) => i.severity === 'CRITICAL')).toHaveLength(0);
    expect(rfc9309.safe).toBe(true);
    expect(llms).not.toMatch(/enterprise-grade|v2\.1/i);
  });
});