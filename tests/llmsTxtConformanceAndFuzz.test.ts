import { describe, it, expect } from 'vitest';
import ts from 'typescript';
import {
  applyGeoPreset,
  compileAiTxt,
  compileAllGeoDeliverables,
  compileEdgeHeadersConfig,
  compileLlmsCtxTxt,
  compileLlmsFullTxt,
  compileLlmsTxt,
  compileNextJsRoutesCode,
  compileRobotsTxt,
  compileShareableAuditReport,
  compileTdmRepJson,
  convertHtmlToCleanMarkdown,
  createEmptyGeoWorkspace,
  exportGeoInventoryCsv,
  exportGeoInventoryXlsx,
  getDefaultAiCrawlerBots,
  migrateGeoWorkspaceState,
  parseExistingLlmsTxt,
  parseExistingRobotsTxt,
  proposeAutoFixGeoWorkspace,
  applyAutoFixProposal,
  validateGeoWorkspace,
  WORKSPACE_SCHEMA_VERSION,
  type GeoPresetId,
  type GeoWorkspaceState,
  type LlmsLinkItem,
} from '@/lib/llmsTxtGeneratorEngine';

// Independent RFC 9309 §2.2.1 & §2.2.2 matcher (for W1c cross-check)
interface RobotsRule {
  type: 'allow' | 'disallow';
  pattern: string;
}
interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

function parseRobotsIndependent(raw: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let seenRule = false;
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (field === 'user-agent') {
      if (!current || seenRule) {
        current = { agents: [], rules: [] };
        groups.push(current);
        seenRule = false;
      }
      current.agents.push(value.toLowerCase());
    } else if ((field === 'allow' || field === 'disallow') && current) {
      seenRule = true;
      current.rules.push({ type: field, pattern: value });
    }
  }
  return groups;
}

function matchRobotsPattern(path: string, pattern: string): number {
  if (!pattern) return -1;
  const endAnchor = pattern.endsWith('$');
  const core = endAnchor ? pattern.slice(0, -1) : pattern;
  const escaped = core
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const regex = new RegExp(`^${escaped}${endAnchor ? '$' : ''}`);
  return regex.test(path) ? pattern.length : -1;
}

function evaluateRfc9309Independent(robotsTxt: string, userAgent: string, path: string): boolean {
  const groups = parseRobotsIndependent(robotsTxt);
  const ua = userAgent.toLowerCase();
  const specific = groups.filter((g) => g.agents.some((a) => a !== '*' && ua.includes(a)));
  const selected = specific.length > 0 ? specific : groups.filter((g) => g.agents.includes('*'));
  let bestLen = -1;
  let bestAllow = true;
  for (const g of selected) {
    for (const r of g.rules) {
      if (r.type === 'disallow' && r.pattern === '') continue;
      const len = matchRobotsPattern(path, r.pattern);
      if (len > bestLen || (len === bestLen && r.type === 'allow')) {
        bestLen = len;
        bestAllow = r.type === 'allow';
      }
    }
  }
  return bestAllow;
}

function makeLink(id: string, title: string, url: string, section = 'Core Documentation', desc = 'Reference documentation'): LlmsLinkItem {
  return {
    id,
    title,
    url,
    description: desc,
    section,
    includedInLlmsTxt: true,
    includedInFullTxt: false,
    fullMarkdownContent: '',
    priorityScore: 0.8,
    origin: 'user',
  };
}

describe('D1 — Strict Toggle Gating for w3cTdmRep & ietfContentUsage', () => {
  it('emits NO TDM-Reservation, tdm-reservation, Content-Usage, train-ai=n, or active ai.txt rules when both toggles are OFF (default)', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://acme.example';
    ws.projectName = 'Acme Docs';
    expect(ws.ietfContentUsage.enabled).toBe(false);
    expect(ws.w3cTdmRep.enabled).toBe(false);

    const robots = compileRobotsTxt(ws);
    expect(robots).not.toContain('Content-Usage:');

    const headers = compileEdgeHeadersConfig(ws);
    expect(headers).not.toMatch(/^\s*Content-Usage:/m);
    expect(headers).not.toMatch(/^\s*TDM-Reservation:/m);
    expect(headers).not.toMatch(/add_header Content-Usage/m);
    expect(headers).not.toMatch(/add_header TDM-Reservation/m);
    expect(headers).not.toContain('noai, noimageai');

    const tdmJson = compileTdmRepJson(ws);
    expect(JSON.parse(tdmJson)).toEqual([]);
    expect(tdmJson).not.toContain('tdm-reservation');
    expect(tdmJson).not.toContain('train-ai');

    const aiTxt = compileAiTxt(ws);
    expect(aiTxt).not.toMatch(/^Allow-AI-Training:/m);
    expect(aiTxt).not.toMatch(/^TDM-Reservation:/m);
    expect(aiTxt).not.toMatch(/^Disallow-Training:/m);
  });

  it('gates each signal independently when only one toggle is ON', () => {
    const wsIetfOnly = createEmptyGeoWorkspace();
    wsIetfOnly.siteUrl = 'https://acme.example';
    wsIetfOnly.ietfContentUsage = { ...wsIetfOnly.ietfContentUsage, enabled: true, allowSearchIndexing: true, allowAiInference: true, allowAiTraining: false };
    wsIetfOnly.w3cTdmRep.enabled = false;

    expect(compileRobotsTxt(wsIetfOnly)).toContain('Content-Usage: search=y, ai=y, train-ai=n');
    expect(compileEdgeHeadersConfig(wsIetfOnly)).toContain('Content-Usage: search=y, ai=y, train-ai=n');
    expect(compileEdgeHeadersConfig(wsIetfOnly)).not.toMatch(/^\s*TDM-Reservation:/m);
    expect(JSON.parse(compileTdmRepJson(wsIetfOnly))).toEqual([]);
    expect(compileAiTxt(wsIetfOnly)).toContain('Allow-AI-Training: no');
    expect(compileAiTxt(wsIetfOnly)).not.toMatch(/^TDM-Reservation:/m);

    const wsTdmOnly = createEmptyGeoWorkspace();
    wsTdmOnly.siteUrl = 'https://acme.example';
    wsTdmOnly.ietfContentUsage.enabled = false;
    wsTdmOnly.w3cTdmRep = { enabled: true, reservation: 1, policyUrl: 'https://acme.example/tdm', contactEmail: 'legal@acme.example', licenseSpdx: '' };

    expect(compileRobotsTxt(wsTdmOnly)).not.toContain('Content-Usage:');
    expect(compileEdgeHeadersConfig(wsTdmOnly)).toContain('TDM-Reservation: 1');
    expect(compileEdgeHeadersConfig(wsTdmOnly)).not.toMatch(/^\s*Content-Usage:/m);
    const parsedTdm = JSON.parse(compileTdmRepJson(wsTdmOnly));
    expect(parsedTdm).toHaveLength(1);
    expect(parsedTdm[0]['tdm-reservation']).toBe(1);
    expect(parsedTdm[0]['ai-usage-preferences']['ietf-content-usage']).toBeUndefined();
    expect(compileAiTxt(wsTdmOnly)).toContain('TDM-Reservation: 1');
    expect(compileAiTxt(wsTdmOnly)).not.toMatch(/^Allow-AI-Training:/m);
  });
});

describe('D3 & W2 — Lint Line/Column Numbers, Why It Matters, and Source Refs', () => {
  it('attaches accurate 1-indexed line numbers and metadata for pasted llms.txt and robots.txt', () => {
    const rawLlms = [
      '# Acme Docs',
      '',
      '> Short summary of Acme Docs.',
      '',
      '## Core Documentation',
      '- [API Guide](https://acme.example/docs/api): Core reference',
      '- [Click here](/relative/path): Revolutionary game-changing synergy tool',
    ].join('\n');

    const rawRobots = [
      'User-agent: *',
      'Disallow: /llms.txt',
      'User-agent: OAI-SearchBot',
      'Disallow: /',
    ].join('\n');

    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://acme.example';
    ws.projectName = 'Acme Docs';
    ws.summaryBlockquote = 'Short summary of Acme Docs.';
    ws.explicitlyAllowLlmsTxtInRobots = false;
    ws.globalDisallowPaths = ['/llms.txt'];
    ws.bots = ws.bots.map((b) => (b.userAgent === 'OAI-SearchBot' ? { ...b, permission: 'BLOCK' } : b));
    ws.links = [
      makeLink('1', 'API Guide', 'https://acme.example/docs/api', 'Core Documentation', 'Core reference'),
      makeLink('2', 'Click here', '/relative/path', 'Core Documentation', 'Revolutionary game-changing synergy tool'),
    ];

    const res = validateGeoWorkspace(ws, { llmsTxt: rawLlms, robotsTxt: rawRobots });
    const relIssue = res.lintIssues.find((i) => i.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT');
    const vagueIssue = res.lintIssues.find((i) => i.ruleCode === 'VAGUE_LINK_TITLE');
    const robotsLlmsIssue = res.lintIssues.find((i) => i.ruleCode === 'ROBOTS_BLOCKS_LLMS_TXT_PATH');

    expect(relIssue?.line).toBe(7);
    expect(relIssue?.whyItMatters).toBeTruthy();
    expect(relIssue?.sourceRef).toBeTruthy();
    expect(vagueIssue?.line).toBe(7);
    expect(robotsLlmsIssue?.line).toBe(2);
    expect(robotsLlmsIssue?.lineExcerpt).toContain('/llms.txt');
  });

  it('migrates v1 localStorage workspace safely to schemaVersion 2', () => {
    const v1Snapshot = {
      projectName: 'Legacy Site',
      siteUrl: 'https://legacy.example',
      activePreset: 'geo_max_visibility',
      ietfContentUsage: { enabled: true, allowAiTraining: false, allowAiInference: true, allowSearchIndexing: true },
      w3cTdmRep: { enabled: true, reservation: 1 },
      links: [{ id: 'l1', title: 'Docs', url: 'https://legacy.example/docs', description: 'API docs' }],
      bots: [{ userAgent: 'GPTBot', permission: 'ALLOW' }],
    };
    const migrated = migrateGeoWorkspaceState(v1Snapshot);
    expect(migrated.schemaVersion).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(migrated.projectName).toBe('Legacy Site');
    expect(migrated.links).toHaveLength(1);
    expect(migrated.bots).toHaveLength(45);
    expect(migrated.bots.find((b) => b.userAgent === 'GPTBot')?.permission).toBe('ALLOW');
    // v1 non-EU preset should not silently keep opt-in toggles ON
    expect(migrated.ietfContentUsage.enabled).toBe(false);
    expect(migrated.w3cTdmRep.enabled).toBe(false);
  });

  it('generates a clean client-only shareable plain-text audit report (W4)', () => {
    const ws = createEmptyGeoWorkspace();
    ws.projectName = 'Acme';
    ws.siteUrl = 'https://acme.example';
    ws.summaryBlockquote = 'Acme API documentation and guides.';
    ws.links = [makeLink('1', 'Quickstart', 'https://acme.example/docs/start')];
    const report = compileShareableAuditReport(ws);
    expect(report).toContain('KivaroTools llms.txt & AI Crawler Audit Report');
    expect(report).toContain('RFC 9309 Safety: PASS');
    expect(report).toContain('no server storage');
  });
});

describe('W1(a) — 210-Case Conformance Corpus (llms.txt & robots.txt)', () => {
  it('passes 110 synthetic valid/invalid llms.txt conformance cases with 100% deterministic accuracy', () => {
    let passed = 0;
    for (let i = 0; i < 110; i++) {
      const ws = createEmptyGeoWorkspace();
      ws.siteUrl = `https://site-${i}.example`;
      ws.projectName = i % 5 === 0 ? '' : `Project ${i}`;
      ws.summaryBlockquote = i % 7 === 0 ? '' : `Concise technical summary for project ${i}.`;
      const isRelative = i % 11 === 0;
      const isVague = i % 13 === 0;
      const isDuplicate = i % 17 === 0;

      ws.links = [
        makeLink(
          `a-${i}`,
          isVague ? 'Click here' : `Guide ${i}`,
          isRelative ? `/docs/page-${i}` : `https://site-${i}.example/docs/page-${i}`,
          'Core Documentation',
          `Technical reference for module ${i}`
        ),
      ];
      if (isDuplicate) {
        ws.links.push(
          makeLink(
            `b-${i}`,
            `Guide ${i} Copy`,
            isRelative ? `/docs/page-${i}` : `https://site-${i}.example/docs/page-${i}`,
            'Core Documentation',
            `Duplicate reference ${i}`
          )
        );
      }

      const { lintIssues } = validateGeoWorkspace(ws);
      const codes = new Set(lintIssues.map((x) => x.ruleCode));
      expect(codes.has('MISSING_OR_MULTIPLE_H1')).toBe(i % 5 === 0);
      expect(codes.has('MISSING_OR_LONG_BLOCKQUOTE')).toBe(i % 7 === 0);
      expect(codes.has('RELATIVE_URL_IN_LLMS_TXT')).toBe(isRelative);
      expect(codes.has('VAGUE_LINK_TITLE')).toBe(isVague);
      expect(codes.has('DUPLICATE_LINK_URL')).toBe(isDuplicate);
      passed += 1;
    }
    expect(passed).toBe(110);
  });

  it('passes 100 synthetic valid/invalid robots.txt conformance cases with 100% deterministic accuracy', () => {
    let passed = 0;
    for (let i = 0; i < 100; i++) {
      const blocksLlms = i % 4 === 0;
      const blocksOaiSearch = i % 5 === 0;
      const hasLeak = i % 6 === 0;
      const ws = createEmptyGeoWorkspace();
      ws.siteUrl = `https://robots-${i}.example`;
      ws.projectName = `Site ${i}`;
      ws.summaryBlockquote = `Documentation for site ${i}.`;
      ws.links = [makeLink(`r-${i}`, 'API Docs', `https://robots-${i}.example/docs`)];
      ws.globalDisallowPaths = blocksLlms ? ['/admin/', '/llms.txt'] : ['/admin/'];
      ws.explicitlyAllowLlmsTxtInRobots = !blocksLlms;
      ws.enforceRfc9309InheritanceGuard = !hasLeak;
      if (blocksOaiSearch) {
        ws.bots = ws.bots.map((b) => (b.userAgent === 'OAI-SearchBot' ? { ...b, permission: 'BLOCK' } : b));
      }

      const { lintIssues } = validateGeoWorkspace(ws);
      const codes = new Set(lintIssues.map((x) => x.ruleCode));
      expect(codes.has('ROBOTS_BLOCKS_LLMS_TXT_PATH')).toBe(blocksLlms);
      expect(codes.has('ROBOTS_BLOCKS_AI_SEARCH_CITATIONS')).toBe(blocksOaiSearch);
      expect(codes.has('RFC9309_SPECIFIC_GROUP_INHERITANCE_LEAK')).toBe(hasLeak);
      passed += 1;
    }
    expect(passed).toBe(100);
  });
});

describe('W1(b) — Round-Trip Property Tests (compile -> parse -> compile)', () => {
  it('maintains idempotent compile -> parse -> compile across 40 varied workspaces', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const ws = createEmptyGeoWorkspace();
      ws.siteUrl = `https://prop-${seed}.example`;
      ws.projectName = `Prop App ${seed}`;
      ws.summaryBlockquote = `Deterministic technical summary number ${seed} for round-trip verification.`;
      const linkCount = (seed % 8) + 1;
      ws.links = Array.from({ length: linkCount }, (_, k) =>
        makeLink(
          `p-${seed}-${k}`,
          `Endpoint ${k + 1}`,
          `https://prop-${seed}.example/docs/v${seed}/ep-${k + 1}`,
          k === linkCount - 1 && linkCount > 3 ? 'Optional' : 'Core Documentation',
          `Covers operation ${k + 1} for service ${seed}.`
        )
      );

      const md1 = compileLlmsTxt(ws);
      const parsed = parseExistingLlmsTxt(md1, ws.siteUrl);
      const ws2: GeoWorkspaceState = {
        ...ws,
        projectName: parsed.projectName,
        summaryBlockquote: parsed.summaryBlockquote,
        links: parsed.links,
      };
      const md2 = compileLlmsTxt(ws2);
      expect(md2).toBe(md1);
    }
  });
});

describe('W1(c) — Independent RFC 9309 Matcher Cross-Check', () => {
  it('verifies group selection, longest-match, wildcards, and $ anchors across all 6 presets', () => {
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
      ws.siteUrl = 'https://rfc-check.example';
      ws.globalDisallowPaths = ['/admin/', '/api/internal/'];
      const configured = applyGeoPreset(preset, ws);
      const robots = compileRobotsTxt(configured);

      // Every preset must block /admin/secret for OAI-SearchBot (no RFC 9309 inheritance leak!)
      expect(evaluateRfc9309Independent(robots, 'OAI-SearchBot', '/admin/secret')).toBe(false);
      expect(evaluateRfc9309Independent(robots, 'OAI-SearchBot', '/api/internal/keys')).toBe(false);

      if (preset === 'geo_max_visibility' || preset === 'open_source_max_reach') {
        expect(evaluateRfc9309Independent(robots, 'OAI-SearchBot', '/llms.txt')).toBe(true);
        expect(evaluateRfc9309Independent(robots, 'OAI-SearchBot', '/docs/quickstart')).toBe(true);
      }
      if (preset === 'total_ai_lockdown') {
        expect(evaluateRfc9309Independent(robots, 'GPTBot', '/docs/quickstart')).toBe(false);
        expect(evaluateRfc9309Independent(robots, 'OAI-SearchBot', '/docs/quickstart')).toBe(false);
      }
    }

    // Explicit wildcard & $ anchor check on independent matcher
    const customRobots = [
      'User-agent: *',
      'Disallow: /*.pdf$',
      'Allow: /public/*.pdf$',
    ].join('\n');
    expect(evaluateRfc9309Independent(customRobots, 'Googlebot', '/private/doc.pdf')).toBe(false);
    expect(evaluateRfc9309Independent(customRobots, 'Googlebot', '/public/doc.pdf')).toBe(true);
    expect(evaluateRfc9309Independent(customRobots, 'Googlebot', '/private/doc.pdf.html')).toBe(true);
  });
});

describe('W1(d) & W1(e) & W1(f) — Fuzzing, Real Parser Validation, and Bot Source Policy', () => {
  it('survives injection, CRLF, Unicode, and huge-input fuzz cases cleanly', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://fuzz.example';
    ws.projectName = 'Fuzz\r\n\x00App 🚀 مرحبا';
    ws.summaryBlockquote = 'Check [click](javascript:alert(1)) and [img](data:text/html,hi)\r\n## Fake';
    ws.links = [
      makeLink('f1', '=HYPERLINK("http://evil","x") ]]>', 'https://fuzz.example/a?x=1&y=2', 'Core Documentation', 'Line1\r\nLine2\x00'),
      makeLink('f2', 'Huge', 'https://fuzz.example/huge', 'Core Documentation', 'A'.repeat(20_000)),
    ];
    const all = compileAllGeoDeliverables(ws);
    expect(all.llmsTxt).not.toContain('javascript:alert(1)');
    expect(all.llmsTxt).not.toContain('\x00');
    expect(all.llmsTxt).not.toContain('\n## Fake');
    expect(all.llmsCtxTxt).not.toContain(']]>');
    expect(compileLlmsFullTxt(ws)).not.toContain('\x00');

    // Also fuzz HTML-to-Markdown converter with huge & malformed input
    const md = convertHtmlToCleanMarkdown('<h1>Title &mdash; &#8211;</h1><blockquote>Quote &rsquo;test&lsquo;</blockquote><ol><li>One</li><li>Two</li></ol>' + '<p>x</p>'.repeat(500));
    expect(md.markdownBody).toContain('\u2014');
    expect(md.markdownBody).toContain('> Quote');
    expect(md.markdownBody).toContain('1. One');
  });

  it('validates generated JSON, TypeScript (real TS compiler AST), CSV, and XLSX binary', () => {
    const ws = createEmptyGeoWorkspace();
    ws.siteUrl = 'https://parser-test.example';
    ws.projectName = 'Parser Test';
    ws.summaryBlockquote = 'Validates all generated formats with real parsers.';
    ws.w3cTdmRep = { enabled: true, reservation: 1, policyUrl: 'https://parser-test.example/tdm', contactEmail: 'ai@parser-test.example', licenseSpdx: 'MIT' };
    ws.ietfContentUsage = { ...ws.ietfContentUsage, enabled: true, allowSearchIndexing: true, allowAiInference: true, allowAiTraining: false };
    ws.links = [makeLink('1', 'Docs', 'https://parser-test.example/docs')];

    // 1. Real JSON parser on tdmrep.json
    const tdmParsed = JSON.parse(compileTdmRepJson(ws));
    expect(Array.isArray(tdmParsed)).toBe(true);
    expect(tdmParsed[0].location).toBe('/*');

    // 2. Real TypeScript parser on compiled Next.js route code (split at FILE 2 marker)
    const nextCode = compileNextJsRoutesCode(ws);
    const [file1, file2] = nextCode.split('// FILE 2:');
    for (const [name, code] of [['route.ts', file1], ['robots.ts', '// FILE 2:' + file2]] as const) {
      const sf = ts.createSourceFile(name, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
      const parseDiags = (sf as unknown as { parseDiagnostics?: ts.Diagnostic[] }).parseDiagnostics ?? [];
      expect(parseDiags, `TS syntax error in ${name}`).toHaveLength(0);
    }

    // 3. Real CSV & XLSX ZIP header check
    const csv = exportGeoInventoryCsv(ws, false);
    expect(csv.split('\n').length).toBeGreaterThanOrEqual(2);
    const xlsxBytes = exportGeoInventoryXlsx(ws);
    expect(xlsxBytes.length).toBeGreaterThan(500);
    expect(xlsxBytes[0]).toBe(0x50);
    expect(xlsxBytes[1]).toBe(0x4b);

    // 4. Auto-fix proposal + apply round-trip
    const broken = createEmptyGeoWorkspace();
    broken.siteUrl = 'https://parser-test.example';
    broken.projectName = '';
    broken.links = [makeLink('1', 'Docs', '/docs', 'Core Documentation', 'Revolutionary game-changing API')];
    const proposal = proposeAutoFixGeoWorkspace(broken);
    expect(proposal.changes.length).toBeGreaterThan(0);
    const fixed = applyAutoFixProposal(broken);
    expect(fixed.workspace.links[0].url).toBe('https://parser-test.example/docs');
  });

  it('verifies W1(f): bots carry official sourceUrl where published and NEVER invent unverified reviewedOn dates', () => {
    const bots = getDefaultAiCrawlerBots();
    const withSource = bots.filter((b) => typeof b.sourceUrl === 'string' && b.sourceUrl.startsWith('https://'));
    expect(withSource.length).toBeGreaterThanOrEqual(20);
    // No bot should have a fabricated reviewedOn date
    const withReviewedOn = bots.filter((b) => b.reviewedOn !== undefined);
    expect(withReviewedOn).toHaveLength(0);
  });
});
