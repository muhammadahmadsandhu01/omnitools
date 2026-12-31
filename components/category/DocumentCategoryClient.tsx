'use client';

import { useMemo } from 'react';
import Link from 'next/link';

import CategoryHubLayout from '@/components/category/CategoryHubLayout';
import {
  getDocumentCategoryFaqs,
  getDocumentCategorySeo,
  getPublishedDocumentTools,
  resolveDocumentToolGroups,
} from '@/config/documentCategoryConfig';

export default function DocumentCategoryClient() {
  const documentTools = useMemo(() => getPublishedDocumentTools(), []);
  const seo = useMemo(() => getDocumentCategorySeo(documentTools), [documentTools]);
  const groups = useMemo(() => resolveDocumentToolGroups(documentTools), [documentTools]);
  const faqs = useMemo(() => getDocumentCategoryFaqs(documentTools), [documentTools]);

  return (
    <CategoryHubLayout
      breadcrumbLabel="Document & PDF"
      h1={seo.h1Primary}
      lead={seo.heroLead}
      groups={groups}
      localNote={
        <>
          All {documentTools.length} PDF tools process files locally in your browser without
          uploading document bytes—see our{' '}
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
