import { tools, type Tool } from '@/config/toolsData';

export interface DeveloperSubtopicGroup {
  id: string;
  label: string;
  heading: string;
  description: string;
  slugs: readonly string[];
}

export interface DeveloperFaqItem {
  question: string;
  answer: string;
}

export function getPublishedDeveloperTools(): Tool[] {
  return tools.filter(
    (tool) =>
      tool.categoryId === 'developer' &&
      tool.status === 'published' &&
      !tool.hidden
  );
}

export function getDeveloperCategorySeo(
  developerTools: Tool[] = getPublishedDeveloperTools()
) {
  const totalTools = developerTools.length;
  return {
    seoTitle: 'Free Online Developer Tools',
    seoDescription: `Use ${totalTools} free browser developer tools with no signup: format JSON & SQL, inspect SQLite/Parquet/HAR, debug JWT/SAML, and test Regex.`,
    h1Primary: 'Developer Tools',
    h1Accent: '',
    heroLead: `${totalTools} browser-based utilities for JSON, SQL, SQLite, DuckDB, Parquet, HAR traces, tokens, regex, and cron schedules.`,
    keywords: [
      'free online developer tools',
      'browser developer tools',
      'client-side developer tools',
    ],
  } as const;
}

export const DEVELOPER_SUBTOPIC_GROUPS: readonly DeveloperSubtopicGroup[] = [
  {
    id: 'json-lakehouse',
    label: 'JSON & Data',
    heading: 'JSON & Columnar Data',
    description: 'Format JSON and inspect Parquet, Avro, and Feather datasets.',
    slugs: ['json-formatter', 'json-converter', 'parquet-viewer'],
  },
  {
    id: 'sql-databases',
    label: 'SQL & Databases',
    heading: 'SQL & Databases',
    description: 'Inspect SQLite and DuckDB files or format SQL across 19 dialects.',
    slugs: ['sqlite-viewer', 'sql-formatter'],
  },
  {
    id: 'auth-security-crypto',
    label: 'Auth & Security',
    heading: 'Auth & Security',
    description: 'Debug JWT, PASETO, and SAML tokens or generate passwords and secrets.',
    slugs: ['jwt-debugger', 'password-generator'],
  },
  {
    id: 'api-network-debugging',
    label: 'API & Network',
    heading: 'API & Network Debugging',
    description: 'Generate TypeScript/Zod from OpenAPI specs or inspect and sanitize HAR files.',
    slugs: ['openapi-to-typescript', 'har-analyzer'],
  },
  {
    id: 'encoding-regex-cron-svg',
    label: 'Encoding, Regex & Cron',
    heading: 'Encoding, Regex, Cron & SVG',
    description: 'Test regex patterns, simulate cron schedules, convert Base64, and optimize SVGs.',
    slugs: ['base64-encoder', 'regex-tester', 'cron-expression-generator', 'svg-optimizer'],
  },
] as const;

export const DEVELOPER_TOOL_SPECS: Record<string, string> = {};
export const DEVELOPER_ADJACENT_SEO_SLUGS: readonly string[] = [];
export const DEVELOPER_DEVTOOLS_VERIFICATION_STEPS: readonly { step: string; title: string; detail: string }[] = [];

export function resolveDeveloperToolGroups(developerTools: Tool[]) {
  const bySlug = new Map(developerTools.map((tool) => [tool.slug, tool]));
  const assignedSlugs = new Set<string>();

  const groups = DEVELOPER_SUBTOPIC_GROUPS.map((group) => {
    const resolvedTools = group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((tool): tool is Tool => Boolean(tool));
    resolvedTools.forEach((tool) => assignedSlugs.add(tool.slug));
    return { ...group, tools: resolvedTools };
  }).filter((group) => group.tools.length > 0);

  const unassigned = developerTools.filter((t) => !assignedSlugs.has(t.slug));
  if (unassigned.length > 0) {
    groups.push({
      id: 'additional-developer-tools',
      label: 'More Developer Tools',
      heading: 'Additional Developer Tools',
      description: 'Recently published developer utilities.',
      slugs: unassigned.map((t) => t.slug),
      tools: unassigned,
    });
  }
  return groups;
}

export function getDeveloperCategoryFaqs(
  developerTools: Tool[] = getPublishedDeveloperTools()
): readonly DeveloperFaqItem[] {
  const totalTools = developerTools.length;
  const networkCount = developerTools.filter((t) => t.processingMode === 'hybrid').length;
  const localCount = totalTools - networkCount;

  return [
    {
      question: 'Are these developer utilities free without creating an account?',
      answer: `Yes. All ${totalTools} developer tools run in your browser with no login, no usage paywalls, and no extensions required.`,
    },
    {
      question: 'Do my JSON payloads, tokens, HAR files, or databases leave my device?',
      answer: `No. ${localCount} of ${totalTools} developer tools run entirely in browser memory with no uploads. Only the Password Generator has an optional Have I Been Pwned breach check, which sends a 5-character SHA-1 hash prefix over the network.`,
    },
    {
      question: 'Can I inspect SQLite, DuckDB, and Parquet files directly in the browser?',
      answer:
        'Yes. SQLite & DuckDB Studio and the Parquet, Avro & Feather Viewer parse files locally in browser RAM, let you inspect schemas and rows, and export CSV or Excel files.',
    },
    {
      question: 'How can I verify that local developer tools do not upload my data?',
      answer:
        'Open your browser DevTools (F12) Network tab, clear the log after the page loads, and run any tool—step-by-step instructions are documented on our Privacy Policy page.',
    },
  ] as const;
}

export const DEVELOPER_CATEGORY_SEO = getDeveloperCategorySeo();
export const DEVELOPER_CATEGORY_FAQS = getDeveloperCategoryFaqs();
