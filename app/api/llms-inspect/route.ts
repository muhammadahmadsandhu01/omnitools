/**
 * /api/llms-inspect — Hardened Live Site Inspector & Auto-Fill Draft Endpoint
 *
 * Security controls:
 * - SSRF guard (`validatePublicFetchUrl`) on the initial URL and on EVERY redirect hop (max 3 hops).
 * - Strict 8s per-fetch timeout, 1.5 MB response byte cap, content-type enforcement, per-IP rate limit,
 *   5-minute Cache-Control / edge cache, zero remote-content logging, and full URL/text sanitization.
 * - Same-host self-fetch guard (prevents Cloudflare Workers same-zone HTTP 522 subrequest loops).
 * - DNS-rebinding / runtime limitation (documented): Cloudflare Workers / Web Fetch API does not expose
 *   low-level DNS resolution (`dns.lookup`) prior to `fetch()`, so hostnames that resolve dynamically to
 *   private IPs (such as `127.0.0.1.nip.io` or DNS-rebinding domains) cannot be resolved-then-checked inside
 *   the Worker isolate itself. In production on Cloudflare Workers, Cloudflare's egress network layer blocks
 *   requests to RFC 1918 / loopback / link-local / cloud metadata IPs at the network boundary, and literal
 *   private IPv4/IPv6/decimal/hex/octal/localhost hostnames are rejected in `validatePublicFetchUrl`.
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  LlmsInspectError,
  safeFetchPublicText,
  validatePublicFetchUrl,
  validateLlmsTxtContentType,
  sanitizeSingleLineText,
  sanitizeSummaryBlockquote,
  sanitizeSafeHttpUrl,
  classifyUrlIntoLlmsSection,
  createEmptyGeoWorkspace,
  generateLinkId,
  getDefaultAiCrawlerBots,
  normalizeUrlPreservingPathCase,
  parseExistingLlmsTxt,
  parseExistingRobotsTxt,
  parseSitemapXmlOrUrlListWithMeta,
  validateGeoWorkspace,
  verifyRobotsTxtRfc9309Safety,
  type LlmsLinkItem,
} from '@/lib/llmsTxtGeneratorEngine';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const CACHE_TTL_SECONDS = 300; // ~5 minutes
const MAX_CHILD_SITEMAPS = 5;
const MAX_SITEMAP_CANDIDATES = 500;
const MAX_ENRICHED_PAGES = 20;
const ENRICH_CONCURRENCY = 5;
const MAX_LINK_REACHABILITY_CHECKS = 10;

// In-isolate fallback rate limiter (paired with optional Cloudflare KV or WAF Rate Limiting in production)
const isolateRateMap = new Map<string, { count: number; resetAt: number }>();

function checkIsolateRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = isolateRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    isolateRateMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function normalizeHostForSelfCheck(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaRefreshTarget(html: string): string | null {
  const refreshMatch =
    html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s;>]+)[^"']*["']/i) ||
    html.match(/<meta[^>]+content=["'][^"']*url=([^"'\s;>]+)[^"']*["'][^>]+http-equiv=["']?refresh["']?/i);
  if (!refreshMatch) return null;
  const raw = decodeHtmlEntities(refreshMatch[1]).replace(/^['"]|['"]$/g, '').trim();
  return raw || null;
}

function extractPageMeta(html: string): { title: string; description: string; links: string[] } {
  const titleMatch =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ||
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')) : '';

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i) ||
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([\s\S]*?)["']/i);
  const description = descMatch ? decodeHtmlEntities(descMatch[1]) : '';

  const links: string[] = [];
  const hrefRegex = /<a\b[^>]*href=["']([^"'#]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRegex.exec(html)) !== null && links.length < 100) {
    links.push(m[1].trim());
  }

  return { title, description, links };
}

function rankCandidateScore(url: string, priorityScore?: number): { score: number; reason: string } {
  const parsed = new URL(url);
  const depth = parsed.pathname.split('/').filter(Boolean).length;
  const section = classifyUrlIntoLlmsSection(url);
  let score = typeof priorityScore === 'number' ? priorityScore : 0.6;
  const reasons: string[] = [];

  if (depth <= 1) {
    score += 0.35;
    reasons.push('top-level page');
  } else if (depth === 2) {
    score += 0.15;
    reasons.push('shallow depth');
  } else {
    score -= Math.min(0.3, (depth - 2) * 0.08);
  }

  if (section === 'Core Documentation' || section === 'API & SDK Reference') {
    score += 0.25;
    reasons.push(`${section.toLowerCase()} path`);
  } else if (section === 'Guides & Tutorials' || section === 'Product & Pricing') {
    score += 0.15;
    reasons.push(`${section.toLowerCase()} path`);
  } else if (section === 'Optional') {
    score -= 0.25;
    reasons.push('optional/legal path');
  }

  return { score, reason: reasons.join(', ') || 'discovered on site' };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;

  async function next() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  if (!checkIsolateRateLimit(clientIp)) {
    return NextResponse.json(
      { error: { code: 'rate-limited', message: 'Too many requests. Please wait a minute and try again.' } },
      { status: 429 }
    );
  }

  let body: { url?: string; mode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'invalid-url', message: 'Invalid JSON request body.' } },
      { status: 400 }
    );
  }

  if (body.mode !== undefined && body.mode !== 'draft' && body.mode !== 'validate') {
    return NextResponse.json(
      { error: { code: 'invalid-mode', message: 'Invalid inspection mode. Expected "draft" or "validate".' } },
      { status: 400 }
    );
  }

  const mode: 'draft' | 'validate' = body.mode === 'validate' ? 'validate' : 'draft';

  let originUrl: URL;
  try {
    originUrl = validatePublicFetchUrl(body.url || '');
  } catch (err) {
    if (err instanceof LlmsInspectError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.statusCode });
    }
    return NextResponse.json({ error: { code: 'invalid-url', message: 'Invalid URL.' } }, { status: 400 });
  }

  // Prevent Cloudflare Workers same-zone subrequest loop (HTTP 522) when inspecting the tool's own host
  const rawRequestHost = request.headers.get('host') || request.nextUrl?.hostname || '';
  const selfHost = normalizeHostForSelfCheck(rawRequestHost);
  const targetHost = normalizeHostForSelfCheck(originUrl.hostname);
  if (selfHost && targetHost && selfHost === targetHost) {
    return NextResponse.json(
      {
        error: {
          code: 'self-fetch-unsupported',
          message:
            'Live URL inspection cannot fetch the same host it runs on (Cloudflare Workers blocks same-zone subrequests). Paste your sitemap, HTML, or llms.txt directly in Paste/Upload mode instead.',
        },
      },
      { status: 400 }
    );
  }

  const baseOrigin = `${originUrl.protocol}//${originUrl.host}`;
  // Log hostname only for metrics — never log or store fetched content
  const cacheKeyUrl = `https://cache.kivarotools.internal/api/llms-inspect?mode=${mode}&host=${encodeURIComponent(baseOrigin)}`;

  // Check Cloudflare Edge Cache (~5 min TTL) when available
  const edgeCache = typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }).default : undefined;
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKeyUrl);
    if (cached) {
      return cached;
    }
  }

  try {
    let payload: unknown;

    if (mode === 'draft') {
      payload = await handleDraftMode(baseOrigin, originUrl.hostname);
    } else {
      payload = await handleValidateMode(baseOrigin);
    }

    const response = NextResponse.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
        'X-Kivaro-Inspect-Host': originUrl.hostname,
      },
    });

    if (edgeCache) {
      await edgeCache.put(cacheKeyUrl, response.clone()).catch(() => {});
    }

    return response;
  } catch (err) {
    if (err instanceof LlmsInspectError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: { code: 'network-error', message: 'Failed to inspect the target website.' } },
      { status: 502 }
    );
  }
}

export async function handleDraftMode(
  baseOrigin: string,
  hostname: string,
  fetchImpl: typeof fetch = fetch
) {
  const warnings: string[] = [];
  const candidateMap = new Map<string, { url: string; priorityScore?: number; reason: string }>();

  // 1. Fetch homepage (with 1-hop same-origin meta-refresh fallback for docs sites like Astro/Starlight)
  let siteTitle = sanitizeSingleLineText(hostname.replace(/^www\./i, ''), 120);
  let siteDescription = '';
  try {
    let homeRes = await safeFetchPublicText(baseOrigin, fetchImpl);
    if (homeRes.status >= 200 && homeRes.status < 300) {
      let meta = extractPageMeta(homeRes.body);
      if (meta.links.length === 0) {
        const refreshTarget = extractMetaRefreshTarget(homeRes.body);
        if (refreshTarget) {
          try {
            const refreshUrl = new URL(refreshTarget, baseOrigin);
            if (refreshUrl.origin === baseOrigin && refreshUrl.href !== `${baseOrigin}/`) {
              const refreshedRes = await safeFetchPublicText(refreshUrl.toString(), fetchImpl, { timeoutMs: 5_000 });
              if (refreshedRes.status >= 200 && refreshedRes.status < 300) {
                homeRes = refreshedRes;
                meta = extractPageMeta(homeRes.body);
              }
            }
          } catch {
            // Ignore invalid meta-refresh target
          }
        }
      }

      if (meta.title) {
        siteTitle = sanitizeSingleLineText(meta.title.split(/[|\-–—]/)[0], 120) || siteTitle;
      }
      siteDescription = sanitizeSummaryBlockquote(meta.description, 360);

      for (const href of meta.links) {
        try {
          if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !/^https?:/i.test(href)) continue;
          const abs = new URL(href, baseOrigin);
          if (abs.origin !== baseOrigin) continue;
          const cleanUrl = sanitizeSafeHttpUrl(`${abs.origin}${abs.pathname}`.replace(/\/+$/, '') || abs.origin);
          if (!cleanUrl) continue;
          const key = normalizeUrlPreservingPathCase(cleanUrl);
          if (!candidateMap.has(key) && candidateMap.size < MAX_SITEMAP_CANDIDATES) {
            const ranked = rankCandidateScore(cleanUrl);
            candidateMap.set(key, { url: cleanUrl, priorityScore: ranked.score, reason: `linked on homepage (${ranked.reason})` });
          }
        } catch {
          // Ignore malformed hrefs
        }
      }
    } else {
      warnings.push(`Homepage returned HTTP ${homeRes.status}.`);
    }
  } catch (err) {
    warnings.push(err instanceof LlmsInspectError ? err.message : 'Could not fetch homepage.');
  }

  // 2. Discover sitemaps from robots.txt + /sitemap.xml + /sitemap-index.xml
  const sitemapQueue: string[] = [`${baseOrigin}/sitemap.xml`, `${baseOrigin}/sitemap-index.xml`];
  try {
    const robotsRes = await safeFetchPublicText(`${baseOrigin}/robots.txt`, fetchImpl);
    if (robotsRes.status >= 200 && robotsRes.status < 300) {
      const sitemapLines = robotsRes.body.match(/^Sitemap:\s*(https?:\/\/\S+)/gim) || [];
      for (const line of sitemapLines) {
        const smUrl = line.replace(/^Sitemap:\s*/i, '').trim();
        if (smUrl && !sitemapQueue.includes(smUrl)) {
          sitemapQueue.unshift(smUrl);
        }
      }
    }
  } catch {
    // robots.txt is optional
  }

  let expandedCount = 0;
  const visitedSitemaps = new Set<string>();
  while (sitemapQueue.length > 0 && expandedCount < MAX_CHILD_SITEMAPS && candidateMap.size < MAX_SITEMAP_CANDIDATES) {
    const smUrl = sitemapQueue.shift()!;
    if (visitedSitemaps.has(smUrl)) continue;
    visitedSitemaps.add(smUrl);

    try {
      const smRes = await safeFetchPublicText(smUrl, fetchImpl);
      if (smRes.status < 200 || smRes.status >= 300) continue;
      expandedCount += 1;
      const parsed = parseSitemapXmlOrUrlListWithMeta(smRes.body, baseOrigin, siteTitle);
      if (parsed.isSitemapIndex && parsed.needsExpansion.length > 0) {
        for (const child of parsed.needsExpansion.slice(0, MAX_CHILD_SITEMAPS)) {
          if (!visitedSitemaps.has(child)) sitemapQueue.push(child);
        }
      } else {
        for (const link of parsed.links) {
          try {
            const parsedLink = new URL(link.url);
            if (parsedLink.origin !== baseOrigin) continue;
            const key = normalizeUrlPreservingPathCase(link.url);
            if (!candidateMap.has(key) && candidateMap.size < MAX_SITEMAP_CANDIDATES) {
              const ranked = rankCandidateScore(link.url, link.priorityScore);
              candidateMap.set(key, {
                url: link.url,
                priorityScore: ranked.score,
                reason: `listed in sitemap (${ranked.reason})`,
              });
            }
          } catch {
            // Skip invalid URL
          }
        }
      }
    } catch {
      // Ignore inaccessible individual sitemaps
    }
  }

  // 3. Rank top ~20 pages and fetch real <title> and <meta name="description"> (concurrency 5)
  const topCandidates = Array.from(candidateMap.values())
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0))
    .slice(0, MAX_ENRICHED_PAGES);

  const enriched = await runWithConcurrency(topCandidates, ENRICH_CONCURRENCY, async (cand) => {
    let title = '';
    let description = '';
    try {
      const pageRes = await safeFetchPublicText(cand.url, fetchImpl, { timeoutMs: 5_000 });
      if (pageRes.status >= 200 && pageRes.status < 300) {
        const meta = extractPageMeta(pageRes.body);
        title = meta.title;
        description = meta.description;
      }
    } catch {
      // Leave empty — never fabricate descriptions
    }

    const section = sanitizeSingleLineText(classifyUrlIntoLlmsSection(cand.url), 80) || 'Core Documentation';
    const fallbackTitle = new URL(cand.url).pathname.split('/').filter(Boolean).pop() || siteTitle;
    const finalTitle = sanitizeSingleLineText(title || fallbackTitle.replace(/[-_]+/g, ' '), 120) || 'Page';
    const safeDesc = sanitizeSingleLineText(description, 300);
    const safeUrl = sanitizeSafeHttpUrl(cand.url);

    const item: LlmsLinkItem & { suggestionReason: string } = {
      id: generateLinkId(),
      title: finalTitle,
      url: safeUrl || cand.url,
      description: safeDesc, // Intentionally empty if missing so UI flags it rather than fabricating copy
      section,
      includedInLlmsTxt: true,
      includedInFullTxt: section !== 'Optional',
      fullMarkdownContent: `### ${finalTitle}\n\nSource URL: ${safeUrl || cand.url}${safeDesc ? `\n\n${safeDesc}` : ''}`,
      priorityScore: Number((cand.priorityScore ?? 0.6).toFixed(2)),
      origin: 'remote',
      suggestionReason: sanitizeSingleLineText(cand.reason, 120),
    };
    return item;
  });

  if (enriched.length === 0) {
    warnings.push('No indexable pages were found on this site; add your key pages manually.');
  }
  const missingDescCount = enriched.filter((l) => !l.description.trim()).length;
  if (missingDescCount > 0) {
    warnings.push(`${missingDescCount} suggested page(s) had no meta description; add a short note before downloading.`);
  }

  return {
    mode: 'draft',
    siteUrl: baseOrigin,
    projectName: siteTitle,
    summaryBlockquote: siteDescription,
    links: enriched,
    warnings,
  };
}

export async function handleValidateMode(baseOrigin: string, fetchImpl: typeof fetch = fetch) {
  const llmsUrl = `${baseOrigin}/llms.txt`;
  const llmsFullUrl = `${baseOrigin}/llms-full.txt`;
  const robotsUrl = `${baseOrigin}/robots.txt`;

  const [llmsRes, llmsFullRes, robotsRes] = await Promise.all([
    safeFetchPublicText(llmsUrl, fetchImpl, { requireAllowedContentType: false }).catch((err) => err),
    safeFetchPublicText(llmsFullUrl, fetchImpl, { requireAllowedContentType: false }).catch((err) => err),
    safeFetchPublicText(robotsUrl, fetchImpl, { requireAllowedContentType: false }).catch((err) => err),
  ]);

  const llmsHttpOk = !(llmsRes instanceof Error) && llmsRes.status >= 200 && llmsRes.status < 300;
  const llmsFullOk = !(llmsFullRes instanceof Error) && llmsFullRes.status >= 200 && llmsFullRes.status < 300;
  const robotsOk = !(robotsRes instanceof Error) && robotsRes.status >= 200 && robotsRes.status < 300;

  const rawContentType = llmsHttpOk ? llmsRes.contentType : null;
  const ctCheck = llmsHttpOk ? validateLlmsTxtContentType(rawContentType) : null;
  const llmsOk = llmsHttpOk && Boolean(ctCheck && !ctCheck.isHtml);
  const contentType = rawContentType || '';
  const isTextOrMarkdown = Boolean(ctCheck && ctCheck.valid && !ctCheck.warning);

  let parsed = null;
  let validation = null;
  let linkChecks: { url: string; status: number | null; ok: boolean; error?: string }[] = [];
  let rfc9309 = null;
  let blockedAiSearchBots: string[] = [];

  if (llmsOk) {
    parsed = parseExistingLlmsTxt(llmsRes.body, baseOrigin);
    const ws = createEmptyGeoWorkspace();
    ws.projectName = parsed.projectName;
    ws.siteUrl = parsed.baseUrl || baseOrigin;
    ws.includeBaseUrlHeader = Boolean(parsed.baseUrl);
    ws.summaryBlockquote = parsed.summaryBlockquote;
    ws.overviewParagraphs = parsed.overviewParagraphs;
    ws.links = parsed.links;

    if (robotsOk) {
      const parsedRobots = parseExistingRobotsTxt(robotsRes.body, getDefaultAiCrawlerBots());
      ws.bots = parsedRobots.updatedBots;
      ws.globalDisallowPaths = parsedRobots.globalDisallowPaths;
      ws.deprecatedTokensDetected = parsedRobots.deprecatedTokensDetected;
      rfc9309 = verifyRobotsTxtRfc9309Safety(robotsRes.body, parsedRobots.globalDisallowPaths);

      blockedAiSearchBots = parsedRobots.updatedBots
        .filter(
          (b) =>
            (b.userAgent === 'OAI-SearchBot' ||
              b.userAgent === 'Claude-SearchBot' ||
              b.userAgent === 'PerplexityBot') &&
            b.permission === 'BLOCK'
        )
        .map((b) => b.userAgent);
    }

    validation = validateGeoWorkspace(ws);

    // Check reachability for up to 10 links (labeled clearly in UI)
    const linksToCheck = parsed.links.slice(0, MAX_LINK_REACHABILITY_CHECKS);
    linkChecks = await runWithConcurrency(linksToCheck, ENRICH_CONCURRENCY, async (item) => {
      try {
        const target = /^https?:\/\//i.test(item.url) ? item.url : new URL(item.url, baseOrigin).toString();
        const r = await safeFetchPublicText(target, fetchImpl, {
          timeoutMs: 5_000,
          maxBytes: 65_536,
          requireAllowedContentType: false,
        });
        return { url: target, status: r.status, ok: r.status >= 200 && r.status < 400 };
      } catch (err) {
        return {
          url: item.url,
          status: null,
          ok: false,
          error: err instanceof LlmsInspectError ? err.code : 'network-error',
        };
      }
    });
  }

  return {
    mode: 'validate',
    siteUrl: baseOrigin,
    llmsTxt: llmsOk
      ? {
          found: true,
          status: llmsRes.status,
          finalUrl: llmsRes.finalUrl,
          redirects: llmsRes.redirects,
          contentType,
          isTextOrMarkdown,
          contentTypeWarning: ctCheck?.warning || null,
          byteLength: llmsRes.byteLength,
          hasUtf8Bom: llmsRes.hasUtf8Bom,
          rawText: llmsRes.body,
        }
      : llmsHttpOk && ctCheck?.isHtml
      ? {
          found: false,
          status: llmsRes.status,
          finalUrl: llmsRes.finalUrl,
          redirects: llmsRes.redirects,
          contentType,
          isTextOrMarkdown: false,
          error: 'invalid-content-type',
          contentTypeError: ctCheck.error,
        }
      : {
          found: false,
          status: llmsRes instanceof Error ? null : llmsRes.status,
          error: llmsRes instanceof LlmsInspectError ? llmsRes.code : 'not-found',
        },
    llmsFullTxt: {
      found: llmsFullOk,
      status: llmsFullRes instanceof Error ? null : llmsFullRes.status,
      byteLength: llmsFullOk ? llmsFullRes.byteLength : 0,
    },
    robotsTxt: {
      found: robotsOk,
      status: robotsRes instanceof Error ? null : robotsRes.status,
      blockedAiSearchBots,
      rfc9309,
    },
    validation,
    linkChecks,
    linkCheckLimit: MAX_LINK_REACHABILITY_CHECKS,
    totalLinksFound: parsed?.links.length ?? 0,
  };
}
// END OF FILE: app/api/llms-inspect/route.ts