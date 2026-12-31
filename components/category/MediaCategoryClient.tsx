'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import CategoryHubLayout from '@/components/category/CategoryHubLayout';
import {
  getMediaCategoryFaqs,
  getMediaCategorySeo,
  getPublishedMediaTools,
  resolveMediaToolGroups,
} from '@/config/mediaCategoryConfig';

export default function MediaCategoryClient() {
  const mediaTools = useMemo(() => getPublishedMediaTools(), []);
  const seo = useMemo(() => getMediaCategorySeo(mediaTools), [mediaTools]);
  const groups = useMemo(() => resolveMediaToolGroups(mediaTools), [mediaTools]);
  const faqs = useMemo(() => getMediaCategoryFaqs(mediaTools), [mediaTools]);

  return (
    <CategoryHubLayout
      breadcrumbLabel="Media"
      h1={seo.h1Primary}
      lead={seo.heroLead}
      groups={groups}
      localNote={
        <>
          All {mediaTools.length} image tools process photos locally in your browser without
          uploading image bytes—see our{' '}
          <Link
            href="/privacy#verify-local-processing"
            className="font-medium text-[var(--accent-primary)] underline underline-offset-2"
          >
            Privacy Policy
          </Link>{' '}
          for DevTools verification steps.
        </>
      }
      faqs={faqs}
    />
  );
}
