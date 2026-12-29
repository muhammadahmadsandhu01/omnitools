import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(process.argv[2] || 'docs/upgrade-2026/baseline');
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
const CHROME_PATH =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const TARGET_PAGES = [
  { key: 'home', path: '/' },
  { key: 'hub-finance', path: '/finance' },
  { key: 'hub-developer', path: '/developer' },
  { key: 'hub-document', path: '/document' },
  { key: 'hub-media', path: '/media' },
  { key: 'hub-seo', path: '/seo' },
  { key: 'tool-sqlite-viewer', path: '/developer/sqlite-viewer' },
  { key: 'tool-sql-formatter', path: '/developer/sql-formatter' },
  { key: 'tool-heic-to-jpg', path: '/media/heic-to-jpg' },
];

fs.mkdirSync(SHOT_DIR, { recursive: true });

if (!fs.existsSync(path.resolve('.next/BUILD_ID'))) {
  console.error('Missing .next/BUILD_ID. Run `npm run build` first.');
  process.exit(1);
}

function decodeHtml(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaDescription(html) {
  const m1 = html.match(/<meta\b[^>]*\bname=["']description["'][^>]*\bcontent=["']([^"']*)["'][^>]*>/i);
  if (m1) return decodeHtml(m1[1]);
  const m2 = html.match(/<meta\b[^>]*\bcontent=["']([^"']*)["'][^>]*\bname=["']description["'][^>]*>/i);
  return m2 ? decodeHtml(m2[1]) : '';
}

function extractCanonical(html) {
  const m1 = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']*)["'][^>]*>/i);
  if (m1) return decodeHtml(m1[1]);
  const m2 = html.match(/<link\b[^>]*\bhref=["']([^"']*)["'][^>]*\brel=["']canonical["'][^>]*>/i);
  return m2 ? decodeHtml(m2[1]) : '';
}

function extractH1s(html) {
  const h1s = [];
  const re = /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    h1s.push(decodeHtml(m[1].replace(/<[^>]+>/g, ' ')));
  }
  return h1s;
}

function extractJsonLdTypes(html) {
  const types = [];
  const errors = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1]);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed['@graph'])
          ? parsed['@graph']
          : [parsed];
      for (const item of items) {
        if (item && item['@type']) {
          if (Array.isArray(item['@type'])) types.push(...item['@type']);
          else types.push(String(item['@type']));
        }
      }
    } catch (err) {
      errors.push(String(err));
    }
  }
  return { types, errors };
}

function extractInternalLinks(html) {
  const set = new Set();
  const re = /<a\b[^>]*\bhref=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const raw = m[1].trim();
    let pathname = null;
    if (raw.startsWith('/') && !raw.startsWith('//')) {
      pathname = raw.split(/[?#]/)[0];
    } else if (raw.startsWith('https://kivarotools.com')) {
      pathname = raw.replace('https://kivarotools.com', '').split(/[?#]/)[0] || '/';
    }
    if (pathname) {
      if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
      set.add(pathname);
    }
  }
  return [...set].sort();
}

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

function collectBundleStats() {
  const staticDir = path.resolve('.next/static');
  const files = walkFiles(staticDir).filter((f) => /\.(js|css)$/.test(f));
  const jsFiles = [];
  const cssFiles = [];
  for (const file of files) {
    const buf = fs.readFileSync(file);
    const gz = zlib.gzipSync(buf).length;
    const rel = path.relative(staticDir, file).replace(/\\/g, '/');
    const item = { file: rel, bytes: buf.length, gzipBytes: gz };
    if (file.endsWith('.js')) jsFiles.push(item);
    else cssFiles.push(item);
  }
  jsFiles.sort((a, b) => b.bytes - a.bytes);
  cssFiles.sort((a, b) => b.bytes - a.bytes);
  const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
  return {
    jsCount: jsFiles.length,
    jsTotalBytes: sum(jsFiles, 'bytes'),
    jsTotalGzipBytes: sum(jsFiles, 'gzipBytes'),
    cssCount: cssFiles.length,
    cssTotalBytes: sum(cssFiles, 'bytes'),
    cssTotalGzipBytes: sum(cssFiles, 'gzipBytes'),
    top25JsChunks: jsFiles.slice(0, 25),
    cssChunks: cssFiles,
  };
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const nextBin = path.resolve('node_modules/next/dist/bin/next');
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'production' },
});

try {
  await waitForServer(`${BASE_URL}/`);
  console.log(`Server ready on ${BASE_URL}`);

  // 1. Discover routes from sitemap.xml
  const sitemapXml = await (await fetch(`${BASE_URL}/sitemap.xml`)).text();
  const locMatches = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const routeSet = new Set(['/', '/about', '/contact', '/privacy', '/terms']);
  for (const loc of locMatches) {
    const u = new URL(loc);
    const p = u.pathname.length > 1 && u.pathname.endsWith('/') ? u.pathname.slice(0, -1) : u.pathname;
    routeSet.add(p);
  }
  const allRoutes = [...routeSet].sort();
  console.log(`Auditing ${allRoutes.length} routes...`);

  const routeAudit = [];
  for (const route of allRoutes) {
    const res = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' });
    const html = await res.text();
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeHtml(titleMatch[1]) : '';
    const description = extractMetaDescription(html);
    const canonical = extractCanonical(html);
    const h1s = extractH1s(html);
    const { types: jsonLdTypes, errors: jsonLdErrors } = extractJsonLdTypes(html);
    const internalLinks = extractInternalLinks(html);
    routeAudit.push({
      route,
      status: res.status,
      htmlBytes: Buffer.byteLength(html, 'utf8'),
      title,
      description,
      canonical,
      h1Count: h1s.length,
      h1s,
      jsonLdTypes,
      jsonLdErrors,
      internalLinkCount: internalLinks.length,
      internalLinks,
    });
  }

  // Check special endpoints
  const specialEndpoints = {};
  for (const ep of ['/ads.txt', '/robots.txt', '/sitemap.xml', '/llms.txt']) {
    const r = await fetch(`${BASE_URL}${ep}`, { redirect: 'manual' });
    specialEndpoints[ep] = { status: r.status, contentType: r.headers.get('content-type') };
  }

  // 2. Bundle stats
  const bundles = collectBundleStats();

  // 3. Screenshots (375px & 1440px, light & dark) + console/page error capture
  console.log('Capturing 36 screenshots (9 pages x 2 viewports x 2 themes)...');
  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    channel: fs.existsSync(CHROME_PATH) ? undefined : 'chrome',
    headless: true,
  });

  const viewports = [
    { label: '375', width: 375, height: 812 },
    { label: '1440', width: 1440, height: 900 },
  ];
  const themes = ['light', 'dark'];
  const pageDiagnostics = [];

  for (const theme of themes) {
    for (const vp of viewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: theme,
      });
      await context.addInitScript((t) => {
        try {
          window.localStorage.setItem('theme', t);
        } catch {}
      }, theme);
      const page = await context.newPage();

      // Block third-party ad/analytics hosts during deterministic local screenshot capture
      await page.route('**/*', (routeReq) => {
        const url = routeReq.request().url();
        if (
          url.includes('googletagmanager.com') ||
          url.includes('google-analytics.com') ||
          url.includes('googlesyndication.com') ||
          url.includes('analytics.ahrefs.com')
        ) {
          return routeReq.abort();
        }
        return routeReq.continue();
      });

      for (const target of TARGET_PAGES) {
        const consoleErrors = [];
        const pageErrors = [];
        const onConsole = (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        };
        const onPageErr = (err) => pageErrors.push(String(err));
        page.on('console', onConsole);
        page.on('pageerror', onPageErr);

        await page.goto(`${BASE_URL}${target.path}`, { waitUntil: 'load', timeout: 30000 });
        await page.evaluate(async () => {
          if (document.fonts && document.fonts.ready) await document.fonts.ready;
        });
        await page.waitForTimeout(450);

        const isDarkClass = await page.evaluate(() =>
          document.documentElement.classList.contains('dark')
        );
        const shotFile = `${target.key}-${vp.label}-${theme}.png`;
        await page.screenshot({
          path: path.join(SHOT_DIR, shotFile),
          fullPage: true,
          animations: 'disabled',
        });

        if (vp.label === '1440' && theme === 'light') {
          pageDiagnostics.push({
            path: target.path,
            consoleErrors,
            pageErrors,
          });
        }
        if (theme === 'dark' && !isDarkClass) {
          console.warn(`WARN: dark class not active on ${target.path} (${vp.label})`);
        }

        page.off('console', onConsole);
        page.off('pageerror', onPageErr);
      }
      await context.close();
    }
  }
  await browser.close();

  // 4. Mobile Lighthouse for 9 target pages
  console.log('Running mobile Lighthouse on 9 pages...');
  const lighthouseResults = [];
  const tmpLhPath = path.join(OUT_DIR, '_tmp-lh.json');

  for (let i = 0; i < TARGET_PAGES.length; i++) {
    const target = TARGET_PAGES[i];
    console.log(`  [${i + 1}/${TARGET_PAGES.length}] Lighthouse mobile: ${target.path}`);
    if (fs.existsSync(tmpLhPath)) fs.unlinkSync(tmpLhPath);

    const cmd = `npx --yes lighthouse "${BASE_URL}${target.path}" --output=json --output-path="${tmpLhPath}" --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --no-sandbox --disable-gpu" --quiet`;
    const run = spawnSync(cmd, {
      shell: true,
      encoding: 'utf8',
      env: { ...process.env, CHROME_PATH },
      timeout: 180000,
    });

    if (run.status !== 0 || !fs.existsSync(tmpLhPath)) {
      lighthouseResults.push({
        path: target.path,
        error: (run.stderr || run.stdout || 'Lighthouse failed').slice(0, 400),
      });
      continue;
    }

    const report = JSON.parse(fs.readFileSync(tmpLhPath, 'utf8'));
    const cat = (k) => Math.round((report.categories?.[k]?.score ?? 0) * 100);
    const num = (k) => Math.round(report.audits?.[k]?.numericValue ?? 0);
    const cls = Number((report.audits?.['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4));
    const totalBytes = Math.round(report.audits?.['total-byte-weight']?.numericValue ?? 0);
    const scriptBytes = Math.round(
      (report.audits?.['resource-summary']?.details?.items || []).find((x) => x.resourceType === 'script')?.transferSize ?? 0
    );

    lighthouseResults.push({
      path: target.path,
      performance: cat('performance'),
      accessibility: cat('accessibility'),
      bestPractices: cat('best-practices'),
      seo: cat('seo'),
      fcpMs: num('first-contentful-paint'),
      lcpMs: num('largest-contentful-paint'),
      tbtMs: num('total-blocking-time'),
      cls,
      siMs: num('speed-index'),
      totalTransferBytes: totalBytes,
      scriptTransferBytes: scriptBytes,
    });
  }
  if (fs.existsSync(tmpLhPath)) fs.unlinkSync(tmpLhPath);

  // 5. Write baseline artifacts
  fs.writeFileSync(
    path.join(OUT_DIR, 'routes-metadata.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), routeCount: routeAudit.length, specialEndpoints, routes: routeAudit }, null, 2),
    'utf8'
  );
  fs.writeFileSync(
    path.join(OUT_DIR, 'bundles.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), ...bundles }, null, 2),
    'utf8'
  );
  fs.writeFileSync(
    path.join(OUT_DIR, 'lighthouse-mobile.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), pages: lighthouseResults }, null, 2),
    'utf8'
  );
  fs.writeFileSync(
    path.join(OUT_DIR, 'console-diagnostics.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), pages: pageDiagnostics }, null, 2),
    'utf8'
  );

  // Print compact console summary
  console.log('\n=== BASELINE SUMMARY ===');
  console.log('Routes audited:', routeAudit.length);
  console.log('Non-200 routes:', routeAudit.filter((r) => r.status !== 200).map((r) => `${r.route}:${r.status}`));
  console.log('Routes with h1Count !== 1:', routeAudit.filter((r) => r.h1Count !== 1).map((r) => `${r.route}:${r.h1Count}`));
  console.log('Routes with JSON-LD errors:', routeAudit.filter((r) => r.jsonLdErrors.length > 0).map((r) => r.route));
  console.log('Special endpoints:', specialEndpoints);
  console.log(
    `Static JS: ${bundles.jsCount} chunks | ${(bundles.jsTotalBytes / 1024).toFixed(1)} kB raw | ${(bundles.jsTotalGzipBytes / 1024).toFixed(1)} kB gzip`
  );
  console.log(
    `Static CSS: ${bundles.cssCount} files | ${(bundles.cssTotalBytes / 1024).toFixed(1)} kB raw | ${(bundles.cssTotalGzipBytes / 1024).toFixed(1)} kB gzip`
  );
  console.log('\nTop 10 Largest JS Chunks:');
  console.table(bundles.top25JsChunks.slice(0, 10).map((c) => ({
    file: c.file,
    kB: (c.bytes / 1024).toFixed(1),
    gzipKB: (c.gzipBytes / 1024).toFixed(1),
  })));
  console.log('\nMobile Lighthouse Results:');
  console.table(lighthouseResults);
  console.log('\nScreenshots saved:', fs.readdirSync(SHOT_DIR).length);
  console.log('Console/Page errors on 9 target pages:');
  console.table(pageDiagnostics.map((d) => ({
    path: d.path,
    consoleErrors: d.consoleErrors.length,
    pageErrors: d.pageErrors.length,
  })));
} finally {
  server.kill();
}