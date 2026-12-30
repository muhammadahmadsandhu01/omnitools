'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import CategoryHubLayout from '@/components/category/CategoryHubLayout';
import {
  getDeveloperCategoryFaqs,
  getDeveloperCategorySeo,
  getPublishedDeveloperTools,
  resolveDeveloperToolGroups,
} from '@/config/developerCategoryConfig';
import { isHybridTool } from '@/config/toolPresentation';

export default function DeveloperCategoryClient() {
  const developerTools = useMemo(() => getPublishedDeveloperTools(), []);
  const seo = useMemo(() => getDeveloperCategorySeo(developerTools), [developerTools]);
  const groups = useMemo(() => resolveDeveloperToolGroups(developerTools), [developerTools]);
  const faqs = useMemo(() => getDeveloperCategoryFaqs(developerTools), [developerTools]);
  const networkCount = useMemo(
    () => developerTools.filter((t) => isHybridTool(t)).length,
    [developerTools]
  );
  const localCount = developerTools.length - networkCount;

  return (
    <CategoryHubLayout
      breadcrumbLabel="Developer"
      h1={seo.h1Primary}
      lead={seo.heroLead}
      groups={groups}
      localNote={
        <>
          {localCount} of {developerTools.length} developer tools run entirely in your browser
          without uploads, while {networkCount} tool marked Uses network (Password &amp; Secret
          Generator) offers an optional k-anonymity breach check—see our{' '}
          <Link
            href="/privacy#verify-local-processing"
            className="font-medium text-[var(--accent-primary)] underline underline-offset-2"
          >
            Privacy Policy
          </Link>{' '}
          to verify local execution.
        </>
      }
      faqs={faqs}
    />
  );
}
