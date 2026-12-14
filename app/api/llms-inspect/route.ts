/**
 * /api/llms-inspect — Hardened Live Site Inspector & Auto-Fill Draft Endpoint
 *
 * Security controls:
 * - SSRF guard (`validatePublicFetchUrl`) on the initial URL and on EVERY redirect hop (max 3 hops).
 * - Strict 8s per-fetch timeout covering both headers AND body streaming, 1.5 MB response byte cap,
 *   content-type enforcement, Cloudflare WAF Rate Limiting as primary production layer (rule expression:
 *   `(http.request.uri.path eq "/api/llms-inspect" and http.request.method eq "POST")`, 20 requests / 60s
 *   per IP, action: Block HTTP 429; bounded in-isolate Map kept strictly as fallback), zero remote-content
 *   logging, and full URL/text sanitization.
 * - Same-host self-fetch guard (prevents Cloudflare Workers same-zone HTTP 522 subrequest loops).
 * - Validate mode is never cached (`Cache-Control: no-store, max-age=0`); POST responses never send
 *   `Cache-Control: public`.
 * - DNS-based hostname limitation (documented): Edge runtimes using the Web Fetch API do not expose
 *   pre-connect DNS resolution (`dns.lookup`). Literal private/loopback/link-local/metadata IPv4/IPv6
 *   addresses and `localhost` hostnames are rejected in `validatePublicFetchUrl`, but public hostnames
 *   that dynamically resolve via DNS to private IPs (such as `127.0.0.1.nip.io` or DNS-rebinding domains)
 *   cannot be pre-resolved or verified in application code before `fetch()`.
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  LLMS_INSPECT_SCHEMA_VERSION,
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
const MAX_RATE_LIMIT_ENTRIES = 1_000;
const DRAFT_CACHE_TTL_SECONDS = 120; // Short internal edge cache for draft mode only
const MAX_CHILD_SITEMAPS = 5;
const MAX_SITEMAP_CANDIDATES = 500;
const MAX_ENRICHED_PAGES = 20;
const ENRICH_CONCURRENCY = 5;
const MAX_LINK_REACHABILITY_CHECKS = 10;

// Common multi-part public suffixes for registrable-domain comparison (same-site link probing)
const MULTI_PART_PUBLIC_SUFFIXES = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'gov.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.nz',
  'co.jp',
  'ne.jp',
  'or.jp',
  'com.br',
  'com.mx',
  'com.ar',
  'co.za',
  'com.pk',
  'co.in',
  'com.sg',
  'com.hk',
  'com.tw',
  'co.kr',
  'com.tr',
  'com.cn',
]);

// Bounded in-isolate fallback rate limiter.
// Primary production enforcement should be a Cloudflare WAF Rate Limiting rule (or KV/Durable Object binding).
const isolateRateMap = new Map<string, { count: number; resetAt: number }>();

export function _resetIsolateRateLimitForTests(): void {
  isolateRateMap.clear();
}

export function _getIsolateRateLimitSizeForTests(): number {
  return isolateRateMap.size;
}

export function resolveClientIp(request: NextRequest): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  // Never trust x-forwarded-for in production when cf-connecting-ip is absent
  if (process.env.NODE_ENV !== 'production') {
    const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (xff) return xff;
  }

  return 'unknown-edge-client';
}

export function checkIsolateRateLimit(ip: string, now: number = Date.now()): boolean {
  // Prune expired entries whenever map grows
  if (isolateRateMap.size >= Math.floor(MAX_RATE_LIMIT_ENTRIES / 2)) {
    for (const [key, entry] of isolateRateMap.entries()) {
      if (entry.resetAt <= now) {
        isolateRateMap.delete(key);
      }
    }
  }

  const entry = isolateRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    // D2: Prune all expired entries first; if the map is STILL at capacity, FAIL CLOSED (429)
    // rather than evicting active entries and allowing unbounded abuse.
    if (isolateRateMap.size >= MAX_RATE_LIMIT_ENTRIES) {
      for (const [key, val] of isolateRateMap.entries()) {
        if (val.resetAt <= now) {
          isolateRateMap.delete(key);
        }
      }
      if (isolateRateMap.size >= MAX_RATE_LIMIT_ENTRIES) {
        return false;
      }
    }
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

export function getRegistrableDomain(hostname: string): string {
  const clean = hostname.trim().toLowerCase().replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo) && parts.length >= 3) {
    return `${parts[parts.length - 3]}.${lastTwo}`;
  }
  return lastTwo;
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201D',
  ldquo: '\u201C',
  ndash: '\u2013',
  mdash: '\u2014',
  hellip: '\u2026',
  copy: '\u00A9',
  reg: '\u00AE',
  trade: '\u2122',
};

/**
 * Single-pass HTML entity decoder (never double-decodes).
 * Supports numeric decimal (&#8211; &#10;), hex (&#x27;), and common named entities.
 * Control characters (e.g. &#10;, &#13;, &#9;) are normalized to spaces and whitespace is collapsed.
 */
export function decodeHtmlEntities(str: string): string {
  const decoded = str.replace(/&(?:#x([0-9a-fA-F]+)|#(\d+)|([a-zA-Z]+));/g, (match, hex, dec, named) => {
    if (hex || dec) {
      const cp = hex ? Number.parseInt(hex, 16) : Number.parseInt(dec, 10);
      if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return match;
      // Surrogate range is invalid in UTF-16 code points
      if (cp >= 0xd800 && cp <= 0xdfff) return ' ';
      // Normalize ASCII/C1 control characters (including &#10;, &#13;, &#9;) to a space
      if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f)) return ' ';
      try {
        return String.fromCodePoint(cp);
      } catch {
        return ' ';
      }
    }
    if (named) {
      const key = named.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, key)) {
        return NAMED_HTML_ENTITIES[key];
      }
    }
    return match;
  });

  return decoded
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips markdown link/image syntax (`[label](url)` -> `label`) from untrusted remote descriptions/summaries.
 */
export function stripMarkdownLinks(str: string): string {
  return str
    .replace(/!?\[([^\]]*)\]\((?:[^()\\]|\\.)*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC_TITLE_SEGMENTS = new Set([
  'home',
  'homepage',
  'welcome',
  'official site',
  'official website',
  'docs',
  'documentation',
  'pricing',
  'getting started',
  'blog',
  'about',
  'about us',
  'overview',
  'index',
  'start',
  'introduction',
  'help',
  'support',
]);

function capitalizeHostnameLabel(hostname?: string): string {
  if (!hostname) return '';
  const base = hostname
    .trim()
    .toLowerCase()
    .replace(/^www\./, '')
    .split('.')[0];
  if (!base) return '';
  return base
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('-');
}

/**
 * Extracts the brand/site name from a page `<title>` by splitting on `" | "`, `" - "`, `" – "`, `" — "`
 * (or `|`), scoring each segment against the site's hostname label and penalizing generic page titles
 * (`Home`, `Pricing`, `Docs`, `Getting Started`, etc.). Picks the best non-generic segment, or falls back
 * to the capitalised hostname label. Never splits on bare hyphens inside hyphenated brand names.
 */
export function extractBrandSiteTitle(rawTitle: string, hostname?: string): string {
  const cleaned = decodeHtmlEntities(rawTitle);
  const hostFallback = capitalizeHostnameLabel(hostname);
  if (!cleaned) return hostFallback;

  const segments = cleaned
    .split(/(?:\s*\|\s*|\s+[-–—]\s+)/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) return hostFallback;

  const hostLabel = (hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^www\./, '')
    .split('.')[0]
    .replace(/[^a-z0-9]/g, '');

  let bestSegment = '';
  let bestScore = -Infinity;

  const stripTitleBoilerplate = (s: string): string =>
    s
      .replace(/^welcome\s+to\s+/i, '')
      .replace(/\b(?:official\s+website|official\s+site)\b/gi, '')
      .replace(/^[\s\-–—:|]+|[\s\-–—:|]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  for (let i = 0; i < segments.length; i++) {
    const rawSeg = segments[i];
    const seg = stripTitleBoilerplate(rawSeg);
    if (!seg) continue;
    const segLower = seg.toLowerCase();
    const isGeneric = GENERIC_TITLE_SEGMENTS.has(segLower);
    if (isGeneric) continue;

    let score = 10;
    const segAlnum = segLower.replace(/[^a-z0-9]/g, '');

    if (hostLabel.length >= 2 && segAlnum.length >= 2) {
      if (segAlnum === hostLabel) {
        score += 20;
      } else if (segAlnum.includes(hostLabel) || hostLabel.includes(segAlnum)) {
        score += 14;
      } else {
        // Shared letter overlap with hostname label
        const hostChars = new Set(hostLabel.split(''));
        let shared = 0;
        for (const ch of new Set(segAlnum.split(''))) {
          if (hostChars.has(ch)) shared += 1;
        }
        const ratio = shared / Math.max(1, hostChars.size);
        if (ratio >= 0.6) score += 5;
      }
    }

    // Prefer concise brand names and preserve slight preference for earlier segments on exact tie
    if (seg.length >= 2 && seg.length <= 40) score += 2;
    score -= i * 0.1;

    if (score > bestScore) {
      bestScore = score;
      bestSegment = seg;
    }
  }

  return bestSegment || hostFallback || segments[0];
}

/**
 * Quote-aware HTML tag tokenizer: scans for `<tagName ...>` while respecting single- and double-quoted
 * attribute values so a literal `>` inside `content="..."` or `content='...'` does not prematurely end the tag.
 */
export function extractHtmlTags(html: string, tagName: string, limit = 200): string[] {
  const tags: string[] = [];
  const lower = html.toLowerCase();
  const needle = `<${tagName.toLowerCase()}`;
  let pos = 0;

  while (pos < html.length && tags.length < limit) {
    const start = lower.indexOf(needle, pos);
    if (start === -1) break;
    const afterName = html[start + needle.length];
    if (afterName && !/[\s/>]/.test(afterName)) {
      pos = start + needle.length;
      continue;
    }

    let i = start + needle.length;
    let quote: '"' | "'" | null = null;
    while (i < html.length) {
      const ch = html[i];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        tags.push(html.slice(start, i + 1));
        i += 1;
        break;
      }
      i += 1;
    }
    pos = i;
  }

  return tags;
}

function parseTagAttributes(tagText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  // Separate patterns for double-quoted, single-quoted, and unquoted attribute values
  // so apostrophes inside "...", double quotes inside '...', and literal `>` inside quotes are preserved intact.
  const attrRegex = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(tagText)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : (m[4] ?? '');
    attrs[name] = val;
  }
  return attrs;
}

function extractMetaRefreshTarget(html: string): string | null {
  for (const tag of extractHtmlTags(html, 'meta', 100)) {
    const attrs = parseTagAttributes(tag);
    if (attrs['http-equiv']?.toLowerCase() === 'refresh' && attrs.content) {
      const urlMatch = attrs.content.match(/url\s*=\s*['"]?([^'"\s;]+)['"]?/i);
      if (urlMatch && urlMatch[1]) {
        const raw = decodeHtmlEntities(urlMatch[1]).trim();
        if (raw) return raw;
      }
    }
  }
  return null;
}

export function extractPageMeta(html: string): { title: string; description: string; links: string[] } {
  let metaDescription = '';
  let ogDescription = '';
  let twitterDescription = '';
  let ogTitle = '';

  for (const tag of extractHtmlTags(html, 'meta', 200)) {
    const attrs = parseTagAttributes(tag);
    const content = attrs.content;
    if (content === undefined) continue;
    const name = attrs.name?.toLowerCase();
    const prop = attrs.property?.toLowerCase();

    if (name === 'description' && !metaDescription) {
      metaDescription = content;
    } else if ((prop === 'og:description' || name === 'og:description') && !ogDescription) {
      ogDescription = content;
    } else if (name === 'twitter:description' && !twitterDescription) {
      twitterDescription = content;
    } else if ((prop === 'og:title' || name === 'og:title') && !ogTitle) {
      ogTitle = content;
    }
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const rawTitle = titleMatch
    ? titleMatch[1].replace(/<[^>]+>/g, '')
    : ogTitle || (h1Match ? h1Match[1].replace(/<[^>]+>/g, '') : '');
  const title = stripMarkdownLinks(decodeHtmlEntities(rawTitle));

  const rawDescription = metaDescription || ogDescription || twitterDescription;
  const description = stripMarkdownLinks(decodeHtmlEntities(rawDescription));

  const links: string[] = [];
  for (const tag of extractHtmlTags(html, 'a', 150)) {
    if (links.length >= 100) break;
    const attrs = parseTagAttributes(tag);
    const href = attrs.href?.trim();
    if (href && !href.startsWith('#')) {
      links.push(href);
    }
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


export interface InspectTelemetryRecord {
  event: 'llms_inspect';
  schemaVersion: string;
  mode: 'draft' | 'validate' | 'unknown';
  hostname: string;
  status: number;
  latencyMs: number;
  cacheHit: boolean;
  errorCode?: string;
}

function emitStructuredInspectLog(record: Omit<InspectTelemetryRecord, 'event' | 'schemaVersion'>): void {
  // Strictly content-free telemetry: logs only hostname, status, latency, cacheHit, and errorCode.
  // Never logs fetched bodies, titles, descriptions, or query strings.
  if (process.env.NODE_ENV === 'test') return;
  try {
    const entry: InspectTelemetryRecord = {
      event: 'llms_inspect',
      schemaVersion: LLMS_INSPECT_SCHEMA_VERSION,
      ...record,
    };
    console.info(JSON.stringify(entry));
  } catch {
    // Telemetry must never break request handling
  }
}

const MAX_REQUEST_BODY_BYTES = 2048;
const MAX_REQUEST_URL_CHARS = 2048;

const SECURITY_RESPONSE_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function resolveExpectedOrigin(request: NextRequest): string | null {
  try {
    if (request.nextUrl?.origin && request.nextUrl.origin !== 'null') {
      return request.nextUrl.origin.toLowerCase();
    }
  } catch {
    // ignore
  }
  try {
    if (request.url) {
      const u = new URL(request.url);
      if (u.origin && u.origin !== 'null') return u.origin.toLowerCase();
    }
  } catch {
    // ignore
  }
  const host = request.headers.get('host');
  if (host) {
    const proto = (request.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim();
    return `${proto}://${host.trim()}`.toLowerCase();
  }
  return null;
}

class RequestBodyTooLargeError extends Error {
  constructor() {
    super('Request body exceeds the 2 KB limit.');
    this.name = 'RequestBodyTooLargeError';
  }
}

async function readRequestBodyWithLimit(request: NextRequest, maxBytes: number): Promise<string> {
  const bodyStream = request.body;
  if (bodyStream && typeof bodyStream.getReader === 'function') {
    const reader = bodyStream.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel().catch(() => {});
            throw new RequestBodyTooLargeError();
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }
    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(merged);
  }
  const rawText = await request.text();
  const byteLen = new TextEncoder().encode(rawText).byteLength;
  if (byteLen > maxBytes) {
    throw new RequestBodyTooLargeError();
  }
  return rawText;
}

export async function POST(request: NextRequest, contextOrFetch?: unknown) {
  const startedAt = Date.now();
  const fetchImpl: typeof fetch = typeof contextOrFetch === 'function' ? (contextOrFetch as typeof fetch) : fetch;
  const clientIp = resolveClientIp(request);

  const errorResponse = (
    code: string,
    message: string,
    status: number,
    mode: 'draft' | 'validate' | 'unknown' = 'unknown',
    hostname = ''
  ) => {
    emitStructuredInspectLog({
      mode,
      hostname,
      status,
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
      errorCode: code,
    });
    return NextResponse.json(
      { schemaVersion: LLMS_INSPECT_SCHEMA_VERSION, error: { code, message } },
      { status, headers: { 'Cache-Control': 'no-store, max-age=0', ...SECURITY_RESPONSE_HEADERS } }
    );
  };

  // F1: Enforce Content-Type: application/json (415 otherwise)
  const rawContentType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (rawContentType !== 'application/json') {
    return errorResponse(
      'unsupported-media-type',
      'Content-Type must be application/json.',
      415
    );
  }

  // F1: Reject cross-site requests via Sec-Fetch-Site and Origin
  const secFetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return errorResponse('cross-site-forbidden', 'Cross-site requests are not allowed.', 403);
  }
  const originHeader = request.headers.get('origin');
  if (originHeader) {
    const expectedOrigin = resolveExpectedOrigin(request);
    if (!expectedOrigin || originHeader.trim().toLowerCase() !== expectedOrigin) {
      return errorResponse('cross-site-forbidden', 'Cross-origin requests are not allowed.', 403);
    }
  }

  // F2: Check Content-Length header before reading body (cap at 2 KB)
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader.trim());
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BODY_BYTES) {
      return errorResponse('payload-too-large', 'Request body exceeds the 2 KB limit.', 413);
    }
  }

  if (!checkIsolateRateLimit(clientIp)) {
    return errorResponse('rate-limited', 'Too many requests. Please wait a minute and try again.', 429);
  }

  // F2: Cap actual body read at 2 KB (2048 bytes)
  let rawBodyText: string;
  try {
    rawBodyText = await readRequestBodyWithLimit(request, MAX_REQUEST_BODY_BYTES);
  } catch (err) {
    if (err instanceof RequestBodyTooLargeError) {
      return errorResponse('payload-too-large', 'Request body exceeds the 2 KB limit.', 413);
    }
    return errorResponse('invalid-url', 'Could not read request body.', 400);
  }

  let body: { url?: unknown; mode?: unknown; bypassCache?: boolean };
  try {
    const parsed = JSON.parse(rawBodyText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return errorResponse('invalid-url', 'Request body must be a JSON object.', 400);
    }
    body = parsed as { url?: unknown; mode?: unknown; bypassCache?: boolean };
  } catch {
    return errorResponse('invalid-url', 'Invalid JSON request body.', 400);
  }

  // F3: Require an explicit mode of "draft" or "validate" (no silent default)
  if (body.mode !== 'draft' && body.mode !== 'validate') {
    return errorResponse(
      'invalid-mode',
      'Explicit inspection mode is required. Expected "draft" or "validate".',
      400
    );
  }
  const mode: 'draft' | 'validate' = body.mode;

  // F2: Cap url length at 2048 characters
  if (typeof body.url !== 'string' || !body.url.trim()) {
    return errorResponse('invalid-url', 'A valid public http(s) URL is required.', 400, mode);
  }
  if (body.url.length > MAX_REQUEST_URL_CHARS) {
    return errorResponse('url-too-long', 'URL exceeds the 2048-character limit.', 400, mode);
  }

  let originUrl: URL;
  try {
    originUrl = validatePublicFetchUrl(body.url);
  } catch (err) {
    if (err instanceof LlmsInspectError) {
      return errorResponse(err.code, err.message, err.statusCode, mode);
    }
    return errorResponse('invalid-url', 'Invalid URL.', 400, mode);
  }

  // Prevent Cloudflare Workers same-zone subrequest loop (HTTP 522) when inspecting the tool's own host
  const rawRequestHost = request.headers.get('host') || request.nextUrl?.hostname || '';
  const selfHost = normalizeHostForSelfCheck(rawRequestHost);
  const targetHost = normalizeHostForSelfCheck(originUrl.hostname);
  if (selfHost && targetHost && selfHost === targetHost) {
    return errorResponse(
      'self-fetch-unsupported',
      'Live URL inspection cannot fetch the same host it runs on (Cloudflare Workers blocks same-zone subrequests). Paste your sitemap, HTML, or llms.txt directly in Paste/Upload mode instead.',
      400,
      mode,
      originUrl.hostname
    );
  }

  const baseOrigin = `${originUrl.protocol}//${originUrl.host}`;
  // Log hostname only for metrics — never log or store fetched content
  const cacheKeyUrl = `https://cache.kivarotools.internal/api/llms-inspect?mode=draft&host=${encodeURIComponent(baseOrigin)}`;

  // Only draft mode may use short internal edge caching; validate mode is NEVER cached.
  const edgeCache =
    mode === 'draft' && !body.bypassCache && typeof caches !== 'undefined'
      ? (caches as unknown as { default?: Cache }).default
      : undefined;

  if (edgeCache) {
    const cached = await edgeCache.match(cacheKeyUrl);
    if (cached) {
      emitStructuredInspectLog({
        mode,
        hostname: originUrl.hostname,
        status: 200,
        latencyMs: Date.now() - startedAt,
        cacheHit: true,
      });
      const cachedHeaders = new Headers(cached.headers);
      cachedHeaders.set('X-Content-Type-Options', 'nosniff');
      cachedHeaders.set('Referrer-Policy', 'no-referrer');
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: cachedHeaders,
      });
    }
  }

  try {
    let rawPayload: Record<string, unknown>;

    if (mode === 'draft') {
      rawPayload = (await handleDraftMode(baseOrigin, originUrl.hostname, fetchImpl)) as unknown as Record<string, unknown>;
    } else {
      rawPayload = (await handleValidateMode(baseOrigin, fetchImpl)) as unknown as Record<string, unknown>;
    }

    const payload = {
      schemaVersion: LLMS_INSPECT_SCHEMA_VERSION,
      ...rawPayload,
    };

    // Never send `Cache-Control: public` on a POST response.
    // Validate mode strictly uses `no-store, max-age=0`; draft mode uses `private, no-store` on HTTP response.
    const responseHeaders: Record<string, string> = {
      'Cache-Control': mode === 'validate' ? 'no-store, max-age=0' : 'private, no-store',
      'X-Kivaro-Inspect-Host': originUrl.hostname,
      'X-Kivaro-Schema-Version': LLMS_INSPECT_SCHEMA_VERSION,
      ...SECURITY_RESPONSE_HEADERS,
    };

    emitStructuredInspectLog({
      mode,
      hostname: originUrl.hostname,
      status: 200,
      latencyMs: Date.now() - startedAt,
      cacheHit: false,
    });

    const response = NextResponse.json(payload, {
      status: 200,
      headers: responseHeaders,
    });

    if (edgeCache && mode === 'draft') {
      const cacheableCopy = NextResponse.json(payload, {
        status: 200,
        headers: {
          'Cache-Control': `private, max-age=${DRAFT_CACHE_TTL_SECONDS}`,
          'X-Kivaro-Inspect-Host': originUrl.hostname,
          ...SECURITY_RESPONSE_HEADERS,
        },
      });
      await edgeCache.put(cacheKeyUrl, cacheableCopy).catch(() => {});
    }

    return response;
  } catch (err) {
    if (err instanceof LlmsInspectError) {
      return errorResponse(err.code, err.message, err.statusCode, mode, originUrl.hostname);
    }
    return errorResponse('network-error', 'Failed to inspect the target website.', 502, mode, originUrl.hostname);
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
        siteTitle = sanitizeSingleLineText(extractBrandSiteTitle(meta.title, hostname), 120) || siteTitle;
      }
      siteDescription = sanitizeSummaryBlockquote(stripMarkdownLinks(meta.description), 360);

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
    const safeDesc = sanitizeSingleLineText(stripMarkdownLinks(description), 300);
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
  let linkChecks: {
    url: string;
    status: number | null;
    ok: boolean;
    skipped?: boolean;
    reason?: string;
    error?: string;
  }[] = [];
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

    validation = validateGeoWorkspace(ws, {
      llmsTxt: llmsRes.body,
      robotsTxt: robotsOk ? robotsRes.body : undefined,
    });

    // Check reachability for up to 10 links — probe ONLY links on the same registrable domain
    const baseRegistrableDomain = getRegistrableDomain(new URL(baseOrigin).hostname);
    const linksToCheck = parsed.links.slice(0, MAX_LINK_REACHABILITY_CHECKS);
    linkChecks = await runWithConcurrency(linksToCheck, ENRICH_CONCURRENCY, async (item) => {
      let targetUrl: URL;
      try {
        const targetStr = /^https?:\/\//i.test(item.url) ? item.url : new URL(item.url, baseOrigin).toString();
        targetUrl = new URL(targetStr);
      } catch {
        return {
          url: item.url,
          status: null,
          ok: false,
          error: 'invalid-url',
        };
      }

      if (getRegistrableDomain(targetUrl.hostname) !== baseRegistrableDomain) {
        return {
          url: targetUrl.toString(),
          status: null,
          ok: false,
          skipped: true,
          reason: 'not checked (other domain)',
        };
      }

      try {
        const r = await safeFetchPublicText(targetUrl.toString(), fetchImpl, {
          timeoutMs: 5_000,
          maxBytes: 65_536,
          requireAllowedContentType: false,
        });
        return { url: targetUrl.toString(), status: r.status, ok: r.status >= 200 && r.status < 400 };
      } catch (err) {
        return {
          url: targetUrl.toString(),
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
      ...(robotsOk ? { rawText: robotsRes.body } : {}),
    },
    validation,
    linkChecks,
    linkCheckLimit: MAX_LINK_REACHABILITY_CHECKS,
    totalLinksFound: parsed?.links.length ?? 0,
  };
}
// END OF FILE: app/api/llms-inspect/route.ts