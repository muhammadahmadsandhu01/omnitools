import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore
import { chromium, type Page } from 'playwright';

const BASE_URL = process.env.PARITY_BASE_URL || 'http://127.0.0.1:3000';
const BASELINE_PATH = path.resolve(process.cwd(), 'scripts/content-parity-baseline.json');

const ROUTES = ['/', '/finance', '/developer', '/document', '/media', '/seo'] as const;

interface LinkEntry {
  text: string;
  href: string;
}

interface MetaEntry {
  name?: string;
  property?: string;
  content: string;
}

interface PageSnapshot {
  route: string;
  title: string;
  canonical: string | null;
  metaTags: MetaEntry[];
  jsonLd: string[];
  textNodes: string[];
  links: LinkEntry[];
  imageAlts: string[];
  ariaLabels: string[];
  placeholders: string[];
  interactive: {
    tabStates: Record<string, string[]>;
    emptyStateText: string[];
    searchDialogText: string[];
    mobileMenuText: string[];
    recentlyUsedText: string[];
  };
}

type ParityBaseline = Record<string, PageSnapshot>;

function normalize(str: string): string {
  return str.replace(/\s+/g, ' ').trim();
}

const EXTRACT_DOM_SCRIPT = `(() => {
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();

  const detailsList = Array.from(document.querySelectorAll('details'));
  const prevOpenStates = detailsList.map((d) => d.open);
  detailsList.forEach((d) => { d.open = true; });

  const textNodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || parent.closest('[data-parity-allowed]')) {
        return NodeFilter.FILTER_REJECT;
      }
      return norm(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });

  let current;
  while ((current = walker.nextNode())) {
    const val = norm(current.textContent);
    if (val) textNodes.push(val);
  }

  const links = Array.from(document.querySelectorAll('a[href]')).filter((a) => !a.closest('[data-parity-allowed]')).map((a) => ({
    text: norm(a.textContent),
    href: a.getAttribute('href') || ''
  }));

  const imageAlts = Array.from(document.querySelectorAll('img'))
    .map((img) => img.getAttribute('alt') ?? '')
    .filter((alt) => alt.length > 0);

  const ariaLabels = Array.from(document.querySelectorAll('[aria-label]')).filter((el) => !el.closest('[data-parity-allowed]'))
    .map((el) => norm(el.getAttribute('aria-label')))
    .filter(Boolean);

  const placeholders = Array.from(document.querySelectorAll('[placeholder]'))
    .map((el) => norm(el.getAttribute('placeholder')))
    .filter(Boolean);

  const title = document.title;
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null;

  const metaTags = Array.from(document.querySelectorAll('meta'))
    .map((m) => ({
      name: m.getAttribute('name') || undefined,
      property: m.getAttribute('property') || undefined,
      content: m.getAttribute('content') || ''
    }))
    .filter((m) => (m.name || m.property) && m.content);

  const jsonLd = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .map((s) => {
      try {
        return JSON.stringify(JSON.parse(s.textContent || '{}'));
      } catch {
        return norm(s.textContent);
      }
    })
    .filter(Boolean);

  detailsList.forEach((d, i) => { d.open = prevOpenStates[i]; });

  return { title, canonical, metaTags, jsonLd, textNodes, links, imageAlts, ariaLabels, placeholders };
})()`;

async function extractDomData(page: Page) {
  return page.evaluate(EXTRACT_DOM_SCRIPT) as Promise<Omit<PageSnapshot, 'route' | 'interactive'>>;
}

async function capturePage(page: Page, route: string): Promise<PageSnapshot> {
  const url = `${BASE_URL}${route}`;
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });

  const base = await extractDomData(page);

  const tabStates: Record<string, string[]> = {};
  const tabs = page.locator('[role="tab"]');
  const tabCount = await tabs.count();
  for (let i = 0; i < tabCount; i++) {
    const tab = tabs.nth(i);
    const label = normalize((await tab.textContent()) || `tab-${i}`);
    await tab.click();
    const stateText = (await page.evaluate(
      `(document.querySelector('main')?.innerText || '').split('\\n').map(s => s.replace(/\\s+/g, ' ').trim()).filter(Boolean)`
    )) as string[];
    tabStates[label] = stateText;
  }
  if (tabCount > 0) {
    await tabs.first().click();
  }

  let emptyStateText: string[] = [];
  const dirSearch = page.locator('main input[type="search"]').first();
  if ((await dirSearch.count()) > 0) {
    await dirSearch.fill('__parity_empty_probe_xyz__');
    emptyStateText = (await page.evaluate(
      `(document.querySelector('main')?.innerText || '').split('\\n').map(s => s.replace(/\\s+/g, ' ').trim()).filter(Boolean)`
    )) as string[];
    await dirSearch.fill('');
  }

  let searchDialogText: string[] = [];
  const headerSearch = page.locator('header input[role="combobox"]').first();
  if ((await headerSearch.count()) > 0) {
    await headerSearch.fill('json');
    await page.waitForTimeout(150);
    searchDialogText = (await page.evaluate(
      `(document.getElementById('tool-search-results')?.innerText || '').split('\\n').map(s => s.replace(/\\s+/g, ' ').trim()).filter(Boolean)`
    )) as string[];
    await headerSearch.fill('');
    await page.keyboard.press('Escape');
  }

  let recentlyUsedText: string[] = [];
  if (route === '/') {
    await page.evaluate(
      `window.localStorage.setItem('kivarotools_recent_tools_v1', JSON.stringify([{ href: '/developer/json-formatter', name: 'JSON Formatter & Validator' }]))`
    );
    await page.reload({ waitUntil: 'load', timeout: 60000 });
    recentlyUsedText = (await page.evaluate(`(() => {
      const allText = (document.querySelector('main')?.innerText || '').split('\\n').map(s => s.replace(/\\s+/g, ' ').trim()).filter(Boolean);
      const idx = allText.findIndex(t => t.includes('Recent on this device'));
      return idx >= 0 ? allText.slice(idx, idx + 6) : [];
    })()`)) as string[];
    await page.evaluate(`window.localStorage.removeItem('kivarotools_recent_tools_v1')`);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'load', timeout: 60000 });
  let mobileMenuText: string[] = [];
  const menuBtn = page.locator('header button[aria-label*="navigation menu"]').first();
  if ((await menuBtn.count()) > 0) {
    await menuBtn.click();
    mobileMenuText = (await page.evaluate(
      `(document.querySelector('header')?.innerText || '').split('\\n').map(s => s.replace(/\\s+/g, ' ').trim()).filter(Boolean)`
    )) as string[];
    await page.keyboard.press('Escape');
  }

  return {
    route,
    ...base,
    interactive: {
      tabStates,
      emptyStateText,
      searchDialogText,
      mobileMenuText,
      recentlyUsedText,
    },
  };
}

function countBag(items: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item, (map.get(item) || 0) + 1);
  }
  return map;
}

function diffBags(label: string, expected: string[], actual: string[]): string[] {
  const eBag = countBag(expected);
  const aBag = countBag(actual);
  const diffs: string[] = [];

  for (const [key, count] of eBag.entries()) {
    const aCount = aBag.get(key) || 0;
    if (aCount !== count) {
      diffs.push(`[${label}] "${key}": expected ${count}, got ${aCount}`);
    }
  }
  for (const [key, count] of aBag.entries()) {
    if (!eBag.has(key)) {
      diffs.push(`[${label}] unexpected "${key}" (count ${count})`);
    }
  }
  return diffs;
}

async function main() {
  const mode = process.argv.includes('--compare') ? 'compare' : 'baseline';
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const snapshot: ParityBaseline = {};
  for (const route of ROUTES) {
    console.log(`Capturing ${route}...`);
    snapshot[route] = await capturePage(page, route);
  }

  await browser.close();

  if (mode === 'baseline') {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(snapshot, null, 2), 'utf-8');
    console.log(`Baseline saved to ${BASELINE_PATH}`);
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(`Baseline not found at ${BASELINE_PATH}. Run without --compare first.`);
    process.exit(1);
  }

  const baseline: ParityBaseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf-8'));
  let totalErrors = 0;

  for (const route of ROUTES) {
    const exp = baseline[route];
    const act = snapshot[route];
    const routeDiffs: string[] = [];

    if (exp.title !== act.title) {
      routeDiffs.push(`[title] expected "${exp.title}", got "${act.title}"`);
    }
    if (exp.canonical !== act.canonical) {
      routeDiffs.push(`[canonical] expected "${exp.canonical}", got "${act.canonical}"`);
    }
    routeDiffs.push(
      ...diffBags(
        'metaTags',
        exp.metaTags.map((m) => JSON.stringify(m)),
        act.metaTags.map((m) => JSON.stringify(m))
      )
    );
    routeDiffs.push(...diffBags('jsonLd', exp.jsonLd, act.jsonLd));
    routeDiffs.push(...diffBags('textNodes', exp.textNodes, act.textNodes));
    routeDiffs.push(
      ...diffBags(
        'links',
        exp.links.map((l) => `${l.href} :: ${l.text.replace(/\s+/g, "").split("").sort().join("")}`),
        act.links.map((l) => `${l.href} :: ${l.text.replace(/\s+/g, "").split("").sort().join("")}`)
      )
    );
    routeDiffs.push(...diffBags('imageAlts', exp.imageAlts, act.imageAlts));
    routeDiffs.push(...diffBags('ariaLabels', exp.ariaLabels, act.ariaLabels));
    routeDiffs.push(...diffBags('placeholders', exp.placeholders, act.placeholders));

    if (routeDiffs.length > 0) {
      totalErrors += routeDiffs.length;
      console.error(`\n❌ Parity differences on ${route} (${routeDiffs.length}):`);
      routeDiffs.slice(0, 30).forEach((d) => console.error(`  - ${d}`));
      if (routeDiffs.length > 30) {
        console.error(`  ...and ${routeDiffs.length - 30} more`);
      }
    } else {
      console.log(`✅ ${route}: 100% content parity`);
    }
  }

  if (totalErrors > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
