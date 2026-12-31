import { tools, type Tool } from '@/config/toolsData';

export interface DocumentSubtopicGroup {
  id: string;
  label: string;
  heading: string;
  description: string;
  slugs: readonly string[];
}

export interface DocumentFaqItem {
  question: string;
  answer: string;
}

export interface DocumentVerificationStep {
  step: string;
  title: string;
  detail: string;
}

export interface DocumentComparisonRow {
  criterion: string;
  kivaroClientSide: string;
  cloudUploadSites: string;
}

export interface AdjacentDocumentLink {
  categoryId: 'finance' | 'media';
  slug: string;
  hubLabel: string;
}

export function getPublishedDocumentTools(): Tool[] {
  return tools.filter(
    (tool) =>
      tool.categoryId === 'document' &&
      tool.status === 'published' &&
      !tool.hidden
  );
}

export const DOCUMENT_SUBTOPIC_GROUPS: readonly DocumentSubtopicGroup[] = [
  {
    id: 'organize-compress-pdfs',
    label: 'Organize & Compress',
    heading: 'Organize & Compress PDFs',
    description:
      'Combine up to 50 PDFs, extract custom page ranges to ZIP, or reduce file size locally using target-KB presets.',
    slugs: ['pdf-merge-split', 'compress-pdf'],
  },
  {
    id: 'convert-from-pdf',
    label: 'Convert From PDF',
    heading: 'Convert From PDF',
    description:
      'Extract editable Word (.DOCX), multi-sheet Excel (.XLSX) and CSV tables, PowerPoint (.PPTX) decks, and high-DPI images.',
    slugs: ['pdf-to-word', 'pdf-to-excel', 'pdf-to-ppt', 'pdf-to-jpg'],
  },
  {
    id: 'convert-to-pdf',
    label: 'Convert To PDF',
    heading: 'Convert To PDF',
    description:
      'Convert .DOCX, Markdown, .XLSX/.CSV spreadsheets, and image batches into searchable PDF documents.',
    slugs: ['word-to-pdf', 'excel-to-pdf', 'image-to-pdf'],
  },
  {
    id: 'sign-watermark-redact',
    label: 'Sign, Bates & Redact',
    heading: 'Sign, Watermark, Bates-Stamp & Redact',
    description:
      'Apply drawn or typed signatures, tiled watermarks, sequential Bates numbers, or permanent PII and metadata removal.',
    slugs: ['pdf-signer-bates-stamper', 'pdf-scrubber'],
  },
] as const;

export const DOCUMENT_TOOL_SPECS: Record<string, string> = {
  'pdf-merge-split': 'Up to 50 PDFs · 750 MB',
  'compress-pdf': 'Target KB · 4 Modes',
  'pdf-to-word': 'DOCX · MD · TXT',
  'pdf-to-excel': 'XLSX · CSV · JSON',
  'pdf-to-ppt': 'PPTX · 16:9 & 4:3',
  'pdf-to-jpg': 'Up to 600 DPI · ZIP',
  'word-to-pdf': 'DOCX / MD → PDF',
  'excel-to-pdf': 'XLSX / CSV → PDF',
  'image-to-pdf': 'Up to 100 Images',
  'pdf-signer-bates-stamper': 'Sign · Bates · Watermark',
  'pdf-scrubber': 'Deep CDR · 8-Region PII',
};

export const ADJACENT_DOCUMENT_TOOL_REFS: readonly AdjacentDocumentLink[] = [
  {
    categoryId: 'finance',
    slug: 'invoice-generator',
    hubLabel: 'Finance',
  },
  {
    categoryId: 'media',
    slug: 'heic-to-jpg',
    hubLabel: 'Media',
  },
] as const;

export function resolveDocumentToolGroups(documentTools: Tool[]) {
  const bySlug = new Map(documentTools.map((tool) => [tool.slug, tool]));
  const assignedSlugs = new Set<string>();

  const groups = DOCUMENT_SUBTOPIC_GROUPS.map((group) => {
    const resolvedTools = group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((tool): tool is Tool => Boolean(tool));

    resolvedTools.forEach((tool) => assignedSlugs.add(tool.slug));

    return {
      ...group,
      tools: resolvedTools,
    };
  }).filter((group) => group.tools.length > 0);

  const unassignedTools = documentTools.filter(
    (tool) => !assignedSlugs.has(tool.slug)
  );

  if (unassignedTools.length > 0) {
    groups.push({
      id: 'additional-document-tools',
      label: 'More PDF Tools',
      heading: 'Additional PDF & Document Utilities',
      description: 'Recently published PDF and document utilities.',
      slugs: unassignedTools.map((t) => t.slug),
      tools: unassignedTools,
    });
  }

  return groups;
}

export function getDocumentCategoryStats(
  documentTools: Tool[] = getPublishedDocumentTools()
) {
  const totalTools = documentTools.length;
  const groupCount = resolveDocumentToolGroups(documentTools).length;
  return { totalTools, groupCount };
}

export function getDocumentCategorySeo(
  documentTools: Tool[] = getPublishedDocumentTools()
) {
  const { totalTools, groupCount } = getDocumentCategoryStats(documentTools);

  return {
    seoTitle: 'Free Online PDF Tools — No Upload',
    seoDescription: `Use ${totalTools} free online PDF tools with no file uploads: merge, split, compress to target KB, convert Word/Excel/PPT/JPG, sign, Bates-stamp & redact PII.`,
    h1Primary: 'PDF & Document Tools',
    h1Accent: '',
    heroLead: `${totalTools} browser-local PDF utilities across ${groupCount} workflows. Merge, compress, convert, sign, and redact documents without uploading files.`,
    keywords: [
      'free online pdf tools',
      'no upload pdf tools',
      'client-side pdf tools',
      'browser pdf tools',
    ],
  } as const;
}

export const DOCUMENT_ARCHITECTURE_COMPARISON: readonly DocumentComparisonRow[] = [
  {
    criterion: 'Document Processing',
    kivaroClientSide:
      'Runs in browser RAM using pdf-lib, pdf.js, SheetJS, and HTML5 Canvas—no document bytes uploaded.',
    cloudUploadSites:
      'Uploads PDF, Word, Excel, or image files to remote cloud servers for processing.',
  },
  {
    criterion: 'Server Retention',
    kivaroClientSide:
      'Nothing stored on remote servers; files stay in local browser memory until you close the tab.',
    cloudUploadSites:
      'Files reside temporarily on third-party storage subject to timed deletion policies.',
  },
  {
    criterion: 'Signup & Watermarks',
    kivaroClientSide:
      'No account walls, no forced branding watermarks, and no cloud task paywalls.',
    cloudUploadSites:
      'Often gated by daily file limits, sign-in walls, or paid subscriptions for batch jobs.',
  },
  {
    criterion: 'Auditability',
    kivaroClientSide:
      'Verifiable in your browser DevTools (F12) Network tab before loading confidential files.',
    cloudUploadSites:
      'Requires trusting server-side privacy policies without direct client inspection.',
  },
] as const;

export const DOCUMENT_DEVTOOLS_VERIFICATION_STEPS: readonly DocumentVerificationStep[] = [
  {
    step: '01',
    title: 'Open Network Tab',
    detail: 'Open any PDF tool, press F12 (or Cmd+Opt+I), open Network, and enable Preserve log.',
  },
  {
    step: '02',
    title: 'Clear & Load File',
    detail: 'Click Clear after the page loads, then drop your local PDF, DOCX, XLSX, or image.',
  },
  {
    step: '03',
    title: 'Confirm No Upload',
    detail: 'Run the tool. Static parser scripts (such as pdf.js) may load once, while no POST/PUT sends your file bytes.',
  },
  {
    step: '04',
    title: 'Download Locally',
    detail: 'The result is generated as a local Blob URL and saved to disk; closing the tab clears RAM.',
  },
] as const;

export function getDocumentCategoryFaqs(
  documentTools: Tool[] = getPublishedDocumentTools()
): readonly DocumentFaqItem[] {
  const { totalTools } = getDocumentCategoryStats(documentTools);

  return [
    {
      question: 'Are these PDF tools free with no signup or watermarks?',
      answer: `Yes. All ${totalTools} PDF utilities in this directory are free to use with no account registration and no forced watermarks.`,
    },
    {
      question: 'Do KivaroTools PDF utilities upload my files to a server?',
      answer:
        'No. Your PDF, Word, Excel, PowerPoint, and image files are processed locally inside your browser memory. Static application and parser scripts (such as pdf.js) load when you open a tool, while no POST or PUT request transmits your document bytes.',
    },
    {
      question: 'Can I compress a PDF to an exact target size like 100KB or 200KB?',
      answer:
        'Yes. Compress PDF includes a multi-pass Target-KB solver with presets from 50KB to 2MB alongside Balanced, Extreme, and Lossless modes, plus a guard so output files never grow larger than the input.',
    },
    {
      question: 'How does the PDF PII Scrubber redact sensitive data?',
      answer:
        'Rather than covering text with removable black boxes, the PDF Scrubber excises matched content streams and strips hidden metadata surfaces across 8 regional ID, card, and bank-account validators.',
    },
  ] as const;
}

export const DOCUMENT_CATEGORY_SEO = getDocumentCategorySeo();
export const DOCUMENT_CATEGORY_FAQS = getDocumentCategoryFaqs();
