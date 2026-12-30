import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import Link from 'next/link';
import {
  Calculator,
  Code2,
  FileText,
  Image as ImageIcon,
  Info,
  Mail,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';

import './globals.css';

import Navbar from '@/components/layout/Navbar';
import { ThemeProvider } from '@/components/ThemeProvider';
import { SITE_URL, DEFAULT_OG_IMAGE } from '@/config/site';
import { KtMonogram } from '@/components/brand/KivaroLogo';
import { getPublicTools } from '@/config/toolsData';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-inter',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-jetbrains',
});

const adsenseId = process.env.NEXT_PUBLIC_ADSENSE_ID;

const PUBLIC_TOOLS = getPublicTools();
const PUBLISHED_TOOL_COUNT = PUBLIC_TOOLS.length;
const COUNTRY_COUNT = SALARY_COUNTRIES.length;
const SITE_META_DESCRIPTION = `Use ${PUBLISHED_TOOL_COUNT} free browser tools and ${COUNTRY_COUNT} country salary calculators with no signup. Format JSON & SQL, inspect Parquet & SQLite, edit PDFs, and model taxes.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: 'Free Online Tools — PDF, JSON, Finance & SEO | KivaroTools',
    template: '%s | KivaroTools',
  },

  description: SITE_META_DESCRIPTION,

  applicationName: 'KivaroTools',

  keywords: [
    'online tools',
    'free web tools',
    'developer tools',
    'financial calculators',
    'salary calculator take home pay',
    'mortgage calculator PITI PMI',
    'loan EMI calculator',
    'compound interest calculator',
    'SIP calculator',
    'JSON formatter validator',
    'JSON to CSV Excel converter',
    'SQL formatter linter',
    'Regex tester debugger',
    'SVG optimizer',
    'PDF merge split',
    'image to PDF converter',
    'image compressor 20kb 50kb',
    'WebP to JPG PNG converter',
    'QR code generator with logo',
    'word counter readability grammar checker',
    'text case converter',
    'meta tag open graph generator',
    'llms.txt generator',
    'ai crawler robots.txt generator',
    'llms-full.txt generator',
    'llms.txt & ai crawler generator',
    'har file analyzer',
    'har file analyzer and viewer online free',
    'har file scrubber',
    'pdf scrubber',
    'parquet, avro & feather viewer',
    'parquet, avro & feather inspector',
    'parquet, avro & feather converter',
  ],

  authors: [
    {
      name: 'KivaroTools',
      url: SITE_URL,
    },
  ],

  creator: 'KivaroTools',
  publisher: 'KivaroTools',

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'KivaroTools',
    title: 'Free Online Tools — PDF, JSON, Finance & SEO | KivaroTools',
    description: SITE_META_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        ...DEFAULT_OG_IMAGE,
        alt: 'KivaroTools — Free Browser-Local Online Tools',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    site: '@kivarotools',
    creator: '@kivarotools',
    title: 'Free Online Tools — PDF, JSON, Finance & SEO | KivaroTools',
    description: SITE_META_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'KivaroTools — Free Browser-Local Online Tools',
      },
    ],
  },

  icons: {
    icon: [
      { url: '/kivaro-logo-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/kivaro-logo-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/kivaro-logo-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/kivaro-logo-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
    ],
    shortcut: ['/kivaro-logo-48.png'],
    apple: [
      { url: '/kivaro-apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },

  verification: {
    google: [
      'XmdHQQlKLYufqU-aZ50nGfT5BQkGJNvQCWaUsTA06yw',
      '_ouivC-YA-UT_rTiGPnWkZBsDyN7imgIjWFVWrTNL0I',
    ],
    other: {
      'msvalidate.01': '7E84D5AEA17F465BC45D70FAE5117606',
      'gridinsoft-key': 'ipguy8rm3ru7m3g8pwzf13fls6a93wn2lfvrp6syhuxcpvj8pmh19fcpohjk92nz',
    },
  },
};

const footerCategories = [
  { id: 'document', name: 'Document & PDF', href: '/document', icon: FileText },
  { id: 'developer', name: 'Developer Tools', href: '/developer', icon: Code2 },
  { id: 'finance', name: 'Finance & Tax', href: '/finance', icon: Calculator },
  { id: 'media', name: 'Media & Images', href: '/media', icon: ImageIcon },
  { id: 'seo', name: 'SEO & Text', href: '/seo', icon: Search },
] as const;

const featuredFooterTools = [
  { name: 'Compress PDF', href: '/document/compress-pdf' },
  { name: 'PDF Merge & Split', href: '/document/pdf-merge-split' },
  { name: 'PDF PII Scrubber', href: '/document/pdf-scrubber' },
  { name: 'PDF Sign & Bates Stamper', href: '/document/pdf-signer-bates-stamper' },
  { name: 'SQLite & DuckDB Studio', href: '/developer/sqlite-viewer' },
  { name: 'Parquet, Avro & Feather', href: '/developer/parquet-viewer' },
  { name: 'JSON Formatter & Tree', href: '/developer/json-formatter' },
  { name: 'HAR Analyzer & Sanitizer', href: '/developer/har-analyzer' },
  { name: 'JWT, PASETO & SAML Debugger', href: '/developer/jwt-debugger' },
  { name: 'Global Salary Calculator', href: '/finance/salary-calculator' },
  { name: 'Mortgage Calculator', href: '/finance/mortgage-calculator' },
  { name: 'PDF Invoice Generator', href: '/finance/invoice-generator' },
  { name: 'HEIC & AVIF Converter', href: '/media/heic-to-jpg' },
  { name: 'llms.txt & AI Robots Studio', href: '/seo/llms-txt-generator' },
];

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

const officialSocialLinks = [
  { name: 'GitHub', href: 'https://github.com/kivarotools', ariaLabel: 'KivaroTools on GitHub', icon: GitHubIcon },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/kivarotools', ariaLabel: 'KivaroTools on LinkedIn', icon: LinkedInIcon },
  { name: 'X', href: 'https://x.com/kivarotools', ariaLabel: 'KivaroTools on X', icon: XIcon },
  { name: 'Instagram', href: 'https://www.instagram.com/kivaro_tools/', ariaLabel: 'KivaroTools on Instagram', icon: InstagramIcon },
  { name: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61595701754284', ariaLabel: 'KivaroTools on Facebook', icon: FacebookIcon },
];

function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="sr-only">Site Footer Navigation</h2>

        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Privacy Architecture */}
          <div className="lg:col-span-5">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            >
              <KtMonogram className="h-8 w-8 shrink-0" />
              <span className="font-display text-xl font-extrabold tracking-tight">
                <span className="text-[var(--ink-primary)]">Kivaro</span>
                <span className="text-[var(--accent-primary)]">Tools</span>
              </span>
            </Link>

            <p className="mt-2 font-mono text-[11px] font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              PRIVATE BY DESIGN · BROWSER-LOCAL WEB UTILITIES
            </p>

            <p className="mt-3 max-w-md text-sm leading-6 text-[var(--ink-secondary)]">
              Free online tools for software engineers, financial planners, creators, and global
              businesses. File conversions and calculations run locally in your browser; a few tools
              send only the URL or query you enter.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--signal-local-border)] bg-[var(--signal-local-bg)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--signal-local-ink)]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Browser-local processing · Optional live URL fetches where noted</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {officialSocialLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="me noopener noreferrer"
                    aria-label={item.ariaLabel}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] motion-reduce:transition-none"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.name}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Hubs
            </h3>
            <ul className="mt-4 space-y-2.5">
              {footerCategories.map((category) => {
                const Icon = category.icon;
                const count = PUBLIC_TOOLS.filter((t) => t.categoryId === category.id).length;
                return (
                  <li key={category.href}>
                    <Link
                      href={category.href}
                      className="group inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>{category.name}</span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">{count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Popular Tools (2 compact sub-columns on desktop) */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Popular Tools
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
              {featuredFooterTools.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  href="/about"
                  className="group inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <Info className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)]" aria-hidden="true" />
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="group inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <Mail className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)]" aria-hidden="true" />
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="group inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <ShieldCheck className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)]" aria-hidden="true" />
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="group inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  <Scale className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)]" aria-hidden="true" />
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/llms.txt"
                  className="inline-flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)] transition-colors hover:text-[var(--accent-primary)] motion-reduce:transition-none"
                >
                  /llms.txt
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="my-8 border-t border-[var(--border-subtle)]" />

        <div className="flex flex-col gap-3 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} KivaroTools. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/about" className="transition-colors hover:text-[var(--accent-primary)]">About</Link>
            <Link href="/privacy" className="transition-colors hover:text-[var(--accent-primary)]">Privacy</Link>
            <Link href="/terms" className="transition-colors hover:text-[var(--accent-primary)]">Terms</Link>
            <Link href="/contact" className="transition-colors hover:text-[var(--accent-primary)]">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Google tag (gtag.js) */}
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-263WZKH2LL"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-263WZKH2LL');`,
          }}
        />
        <script
          src="https://analytics.ahrefs.com/analytics.js"
          data-key="twpg3hiqDH4n7rhyfDlD2Q"
          async
        ></script>
        {/* Google AdSense — placed directly in <head> for instant site verification */}
        {adsenseId && /^ca-pub-\d{10,20}$/.test(adsenseId.trim()) && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId.trim()}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="min-h-screen bg-[var(--surface-canvas)] font-sans text-[var(--ink-primary)] antialiased transition-colors duration-200">
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="w-full min-w-0 flex-1 overflow-x-clip">
              {children}
            </div>
            <SiteFooter />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
