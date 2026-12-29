import type { Metadata } from 'next';
import HomeClient from '@/components/home/HomeClient';
import { HOME_FAQS } from '@/config/homeFaqs';
import { SITE_URL, CONTACT_EMAIL, OFFICIAL_SOCIAL_LINKS, DEFAULT_OG_IMAGE } from '@/config/site';
import { getPublicTools } from '@/config/toolsData';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';

const TOOL_COUNT = getPublicTools().length;
const COUNTRY_COUNT = SALARY_COUNTRIES.length;

export const metadata: Metadata = {
  title: 'Free Online Tools — PDF, JSON, Finance & SEO',
  description:
    `Use ${TOOL_COUNT} free browser tools and ${COUNTRY_COUNT} country salary calculators with no signup. Format JSON & SQL, inspect Parquet & SQLite, edit PDFs, and model taxes.`,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'Free Online Tools — PDF, JSON, Finance & SEO | KivaroTools',
    description:
      `Use ${TOOL_COUNT} free browser tools and ${COUNTRY_COUNT} country salary calculators with no signup. Format JSON & SQL, inspect Parquet & SQLite, edit PDFs, and model taxes.`,
    url: SITE_URL,
    type: 'website',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@kivarotools',
    creator: '@kivarotools',
    title: 'Free Online Tools — PDF, JSON, Finance & SEO | KivaroTools',
    description:
      `Use ${TOOL_COUNT} free browser tools and ${COUNTRY_COUNT} country salary calculators with no signup. Format JSON & SQL, inspect Parquet & SQLite, edit PDFs, and model taxes.`,
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function HomePage() {
  const publicTools = getPublicTools();

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'KivaroTools',
    url: SITE_URL,
    description:
      'Free browser-based utilities for software developers, document workflows, media conversion, SEO, and international salary/finance calculations.',
    inLanguage: 'en',
  };

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'KivaroTools',
    legalName: 'KivaroTools',
    url: SITE_URL,
    foundingDate: '2026',
    founder: {
      '@type': 'Person',
      name: 'Muhammad Ahmad',
      jobTitle: 'Founder & Lead Software Architect',
      url: 'https://www.linkedin.com/in/muhammad-ahmad-b81794291/',
    },
    disambiguatingDescription:
      `KivaroTools (https://kivarotools.com) is an independent, free browser-based utility platform founded by software engineer Muhammad Ahmad, providing ${TOOL_COUNT} developer, financial, PDF, media, and SEO tools plus ${COUNTRY_COUNT} country salary calculators with zero user registration. KivaroTools operates independently and is not affiliated with Kivaro Tech, Kivaro AI, or Kivaro Home.`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/kivaro-logo-512.png`,
      width: 512,
      height: 512,
    },
    image: `${SITE_URL}/og-image.png`,
    sameAs: OFFICIAL_SOCIAL_LINKS,
    contactPoint: {
      '@type': 'ContactPoint',
      email: CONTACT_EMAIL,
      contactType: 'customer support',
      availableLanguage: ['English'],
    },
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'KivaroTools Browser Utility Suite',
    numberOfItems: publicTools.length,
    itemListElement: publicTools.map((tool, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: tool.name,
      description: tool.description,
      url: `${SITE_URL}/${tool.categoryId}/${tool.slug}`,
    })),
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HomeClient />
    </>
  );
}
