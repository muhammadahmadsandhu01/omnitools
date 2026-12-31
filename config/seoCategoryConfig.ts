import { tools, type Tool } from '@/config/toolsData';

export interface SeoSubtopicGroup {
  id: string;
  label: string;
  heading: string;
  description: string;
  slugs: readonly string[];
}

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoWorkflowStep {
  step: string;
  title: string;
  detail: string;
  href: string;
  toolLabel: string;
}

export interface SeoComparisonRow {
  criterion: string;
  kivaroClientSide: string;
  legacyAndGatedSites: string;
}

export interface AdjacentSeoLink {
  categoryId: 'developer';
  slug: string;
  hubLabel: string;
}

export function getPublishedSeoTools(): Tool[] {
  return tools.filter(
    (tool) =>
      tool.categoryId === 'seo' &&
      tool.status === 'published' &&
      !tool.hidden
  );
}

export const SEO_SUBTOPIC_GROUPS: readonly SeoSubtopicGroup[] = [
  {
    id: 'technical-geo-seo',
    label: 'Technical SEO & GEO',
    heading: 'Technical SEO & AI Crawlers',
    description: 'Build and validate llms.txt, AI robots.txt rules, and HTML/Open Graph metadata.',
    slugs: ['llms-txt-generator', 'meta-generator'],
  },
  {
    id: 'editorial-text-utilities',
    label: 'Editorial & Text',
    heading: 'Editorial & Text Tools',
    description: 'Analyze word count, readability, grammar, and convert text across 15 cases.',
    slugs: ['text-analyzer', 'text-case-converter'],
  },
  {
    id: 'publishing-marketing-utilities',
    label: 'Static QR',
    heading: 'Static QR Publishing',
    description: 'Generate non-expiring vector SVG and A4 PDF QR codes.',
    slugs: ['qr-generator'],
  },
] as const;

export const SEO_TOOL_SPECS: Record<string, string> = {};
export const ADJACENT_SEO_TOOL_REFS: readonly AdjacentSeoLink[] = [];
export const SEO_WORKFLOW_STEPS: readonly SeoWorkflowStep[] = [];
export const SEO_ARCHITECTURE_COMPARISON: readonly SeoComparisonRow[] = [];

export function resolveSeoToolGroups(seoTools: Tool[]) {
  const bySlug = new Map(seoTools.map((tool) => [tool.slug, tool]));
  const assignedSlugs = new Set<string>();

  const groups = SEO_SUBTOPIC_GROUPS.map((group) => {
    const resolvedTools = group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((tool): tool is Tool => Boolean(tool));
    resolvedTools.forEach((tool) => assignedSlugs.add(tool.slug));
    return { ...group, tools: resolvedTools };
  }).filter((group) => group.tools.length > 0);

  const unassigned = seoTools.filter((t) => !assignedSlugs.has(t.slug));
  if (unassigned.length > 0) {
    groups.push({
      id: 'additional-seo-tools',
      label: 'More SEO & Text Tools',
      heading: 'Additional SEO & Text Tools',
      description: 'Recently published SEO and text utilities.',
      slugs: unassigned.map((t) => t.slug),
      tools: unassigned,
    });
  }
  return groups;
}

export function getSeoCategoryStats(
  seoTools: Tool[] = getPublishedSeoTools()
) {
  const totalTools = seoTools.length;
  const networkTools = seoTools.filter((t) => t.processingMode === 'hybrid').length;
  return {
    totalTools,
    networkTools,
    localTools: totalTools - networkTools,
    groupCount: resolveSeoToolGroups(seoTools).length,
  };
}

export function getSeoCategorySeo(
  seoTools: Tool[] = getPublishedSeoTools()
) {
  const { totalTools } = getSeoCategoryStats(seoTools);
  return {
    seoTitle: 'Free SEO, GEO & Text Tools',
    seoDescription: `Use ${totalTools} free SEO, GEO & text tools with no signup: llms.txt & AI robots.txt, Meta/OG auditor, Word Counter, Case Converter & static QR codes.`,
    h1Primary: 'SEO & Text Tools',
    h1Accent: '',
    heroLead: `${totalTools} utilities for llms.txt and AI crawler rules, page metadata, readability audits, text case conversion, and static QR codes.`,
    keywords: [
      'free seo tools',
      'llms.txt generator',
      'online text tools',
    ],
  } as const;
}

export function getSeoCategoryFaqs(
  seoTools: Tool[] = getPublishedSeoTools()
): readonly SeoFaqItem[] {
  const { totalTools, localTools, networkTools } = getSeoCategoryStats(seoTools);

  return [
    {
      question: 'What is llms.txt and how does it work with robots.txt?',
      answer:
        'llms.txt is a Markdown index file that points AI assistants to key documentation pages, while robots.txt sets crawl directives per user agent. The studio lets you validate live files and generate both together.',
    },
    {
      question: 'Are these SEO and text tools free without signup?',
      answer: `Yes. All ${totalTools} tools are free to use with no accounts, no email gates, and no watermarks on exported files.`,
    },
    {
      question: 'Which SEO tools run locally and which ones use the network?',
      answer: `${localTools} tools (Word Counter, Text Case Converter, and QR Code Generator) run entirely in your browser. ${networkTools} tools marked Uses network (llms.txt & AI Robots Studio and Meta Tags & SEO Auditor) only make a server request when you enter a public URL to inspect; pasted drafts stay in your browser.`,
    },
    {
      question: 'Do static QR codes expire or track scans?',
      answer:
        'No. The QR Code Generator encodes your payload directly into the QR matrix with no redirect server, so exported SVG and PDF codes do not expire.',
    },
  ] as const;
}

export const SEO_CATEGORY_SEO = getSeoCategorySeo();
export const SEO_CATEGORY_FAQS = getSeoCategoryFaqs();
