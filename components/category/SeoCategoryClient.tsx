'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import CategoryHubLayout from '@/components/category/CategoryHubLayout';
import {
  getPublishedSeoTools,
  getSeoCategoryFaqs,
  getSeoCategorySeo,
  resolveSeoToolGroups,
} from '@/config/seoCategoryConfig';
import { getToolShortName, isHybridTool } from '@/config/toolPresentation';

export default function SeoCategoryClient() {
  const seoTools = useMemo(() => getPublishedSeoTools(), []);
  const seo = useMemo(() => getSeoCategorySeo(seoTools), [seoTools]);
  const groups = useMemo(() => resolveSeoToolGroups(seoTools), [seoTools]);
  const faqs = useMemo(() => getSeoCategoryFaqs(seoTools), [seoTools]);

  const networkTools = useMemo(
    () => seoTools.filter((t) => isHybridTool(t)),
    [seoTools]
  );
  const localCount = seoTools.length - networkTools.length;
  const networkNames = networkTools.map((t) => getToolShortName(t)).join(' and ');

  return (
    <CategoryHubLayout
      breadcrumbLabel="SEO & Text"
      h1={seo.h1Primary}
      lead={seo.heroLead}
      groups={groups}
      localNote={
        <>
          {localCount} of {seoTools.length} tools run entirely in your browser, while{' '}
          {networkTools.length} tools marked Uses network ({networkNames}) make server requests
          only when inspecting a public URL you enter—see our{' '}
          <Link
            href="/privacy#verify-local-processing"
            className="font-medium text-[var(--accent-primary)] underline underline-offset-2"
          >
            Privacy Policy
          </Link>{' '}
          for details.
        </>
      }
      faqs={faqs}
    />
  );
}
