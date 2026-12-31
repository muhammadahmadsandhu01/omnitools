import { tools, type Tool } from '@/config/toolsData';

export interface MediaSubtopicGroup {
  id: string;
  label: string;
  heading: string;
  description: string;
  slugs: readonly string[];
}

export interface MediaFaqItem {
  question: string;
  answer: string;
}

export interface MediaVerificationStep {
  step: string;
  title: string;
  detail: string;
}

export interface MediaComparisonRow {
  criterion: string;
  kivaroClientSide: string;
  cloudUploadSites: string;
}

export interface AdjacentMediaLink {
  categoryId: 'document' | 'developer';
  slug: string;
  hubLabel: string;
}

export function getPublishedMediaTools(): Tool[] {
  return tools.filter(
    (tool) =>
      tool.categoryId === 'media' &&
      tool.status === 'published' &&
      !tool.hidden
  );
}

export const MEDIA_SUBTOPIC_GROUPS: readonly MediaSubtopicGroup[] = [
  {
    id: 'format-conversion-exif',
    label: 'Format Conversion',
    heading: 'Format Conversion & EXIF Stripping',
    description: 'Convert HEIC, AVIF, and WebP images locally while removing GPS metadata.',
    slugs: ['heic-to-jpg', 'webp-to-jpg-png'],
  },
  {
    id: 'compression-target-kb',
    label: 'Compression',
    heading: 'Target-KB Compression',
    description: 'Compress JPG, PNG, WebP, AVIF, and HEIC images to exact file sizes.',
    slugs: ['image-compressor'],
  },
] as const;

export const MEDIA_TOOL_SPECS: Record<string, string> = {};
export const ADJACENT_MEDIA_TOOL_REFS: readonly AdjacentMediaLink[] = [];
export const MEDIA_ARCHITECTURE_COMPARISON: readonly MediaComparisonRow[] = [];
export const MEDIA_DEVTOOLS_VERIFICATION_STEPS: readonly MediaVerificationStep[] = [];

export function resolveMediaToolGroups(mediaTools: Tool[]) {
  const bySlug = new Map(mediaTools.map((tool) => [tool.slug, tool]));
  const assignedSlugs = new Set<string>();

  const groups = MEDIA_SUBTOPIC_GROUPS.map((group) => {
    const resolvedTools = group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((tool): tool is Tool => Boolean(tool));
    resolvedTools.forEach((tool) => assignedSlugs.add(tool.slug));
    return { ...group, tools: resolvedTools };
  }).filter((group) => group.tools.length > 0);

  const unassigned = mediaTools.filter((t) => !assignedSlugs.has(t.slug));
  if (unassigned.length > 0) {
    groups.push({
      id: 'additional-image-tools',
      label: 'More Image Tools',
      heading: 'Additional Image Tools',
      description: 'Recently published browser image utilities.',
      slugs: unassigned.map((t) => t.slug),
      tools: unassigned,
    });
  }
  return groups;
}

export function getMediaCategoryStats(
  mediaTools: Tool[] = getPublishedMediaTools()
) {
  return {
    totalTools: mediaTools.length,
    groupCount: resolveMediaToolGroups(mediaTools).length,
  };
}

export function getMediaCategorySeo(
  mediaTools: Tool[] = getPublishedMediaTools()
) {
  const { totalTools } = getMediaCategoryStats(mediaTools);
  return {
    seoTitle: 'Private Image Tools — No Upload',
    seoDescription: `Use ${totalTools} browser-local image utilities with no file uploads: convert HEIC, AVIF & WebP, strip EXIF/GPS, and compress photos to exact KB sizes.`,
    h1Primary: 'Media & Image Tools',
    h1Accent: '',
    heroLead: `${totalTools} browser-local image utilities to convert HEIC, AVIF, and WebP photos, strip EXIF metadata, and compress images to exact target sizes.`,
    keywords: [
      'no upload image tools',
      'client-side image tools',
      'private image tools',
    ],
  } as const;
}

export function getMediaCategoryFaqs(
  mediaTools: Tool[] = getPublishedMediaTools()
): readonly MediaFaqItem[] {
  const { totalTools } = getMediaCategoryStats(mediaTools);

  return [
    {
      question: 'Are my photos uploaded to a server when converting or compressing?',
      answer: `No. All ${totalTools} image utilities run in your browser memory without uploading image bytes to a server.`,
    },
    {
      question: 'Does conversion strip GPS location and camera EXIF metadata?',
      answer:
        'Yes. Image Compressor strips EXIF metadata automatically, and HEIC & AVIF Converter lets you strip all EXIF/GPS tags or keep camera tags while removing GPS coordinates.',
    },
    {
      question: 'Can I compress a photo to an exact target size like 50KB or 100KB?',
      answer:
        'Yes. Image Compressor uses a multi-pass target-KB solver (10 KB to 100 MB) with perceptual SSIM scoring for portal and form upload limits.',
    },
    {
      question: 'Are there watermarks, sign-up walls, or commercial-use restrictions?',
      answer:
        'No. All image utilities are free for personal and commercial use with no accounts or watermarks.',
    },
  ] as const;
}

export const MEDIA_CATEGORY_SEO = getMediaCategorySeo();
export const MEDIA_CATEGORY_FAQS = getMediaCategoryFaqs();
