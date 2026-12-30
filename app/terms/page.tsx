import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ChevronRight,
  Home,
  FileCheck,
  AlertTriangle,
  Scale,
  ShieldAlert,
  HelpCircle,
  Globe,
  Ban,
  CheckCircle,
} from 'lucide-react';
import { SITE_URL, CONTACT_EMAIL, OPERATOR_LOCATION, DEFAULT_OG_IMAGE } from '@/config/site';
import { getPublicTools } from '@/config/toolsData';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';

const TOOL_COUNT = getPublicTools().length;
const COUNTRY_COUNT = SALARY_COUNTRIES.length;

export const metadata: Metadata = {
  title: 'Terms of Service & Usage Disclaimers',
  description:
    'Review the KivaroTools Terms of Service governing our free browser-based developer tools, financial & tax calculators, and PDF/image conversion utilities.',
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
  openGraph: {
    title: 'Terms of Service & Usage Disclaimers | KivaroTools',
    description:
      'Review the KivaroTools Terms of Service governing our free browser-based developer tools, financial & tax calculators, and PDF/image conversion utilities.',
    url: `${SITE_URL}/terms`,
    type: 'website',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@kivarotools',
    creator: '@kivarotools',
    title: 'Terms of Service & Usage Disclaimers | KivaroTools',
    description:
      'Review the KivaroTools Terms of Service governing our free browser-based developer tools, financial & tax calculators, and PDF/image conversion utilities.',
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function TermsOfServicePage() {
  const termsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${SITE_URL}/terms#webpage`,
    name: 'Terms of Service — KivaroTools',
    url: `${SITE_URL}/terms`,
    description:
      'Terms of Service and professional usage disclaimers governing KivaroTools client-side financial, tax, legal PDF, and developer web applications.',
    inLanguage: 'en',
    datePublished: '2026-01-15',
    dateModified: '2026-12-31',
    publisher: {
      '@type': 'Organization',
      name: 'KivaroTools',
      url: SITE_URL,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Terms of Service', item: `${SITE_URL}/terms` },
    ],
  };

  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(termsSchema),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbSchema),
          }}
        />

        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            <li>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-blue-600 dark:hover:text-blue-400"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Home</span>
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-4 w-4" />
            </li>
            <li aria-current="page" className="text-slate-800 dark:text-slate-200">
              Terms of Service
            </li>
          </ol>
        </nav>

        {/* Header */}
        <header className="mb-12 border-b border-slate-200 pb-10 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
            <Scale className="h-4 w-4" />
            User Agreement &amp; Disclaimers
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
            Terms of Service
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span>Last Updated: December 2026</span>
            <span>•</span>
            <span>Effective Date: November 2026</span>
          </div>

          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
            Welcome to KivaroTools (<strong>{SITE_URL}</strong>). These Terms of Service (&ldquo;Terms&rdquo;) govern your
            access to and use of the KivaroTools website and our {TOOL_COUNT} browser-based web applications and {COUNTRY_COUNT} country salary
            calculators. By accessing or using our website, you acknowledge that you have read, understood, and agreed to
            be bound by these Terms.
          </p>
        </header>

        {/* Article Body */}
        <article className="prose prose-slate dark:prose-invert max-w-none space-y-10 text-slate-700 dark:text-slate-300">

          {/* Section 1 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Globe className="h-6 w-6 text-blue-600" />
              1. Nature of the Service &amp; Global Access
            </h2>
            <p>
              KivaroTools is an independent digital utility suite developed and operated in {OPERATOR_LOCATION}, provided
              free of charge for a worldwide audience. The platform offers browser-based financial and payroll calculators, database and columnar file inspectors, PDF signing, watermarking, Bates stamping, and redaction utilities, image converters, and developer tools. Files are processed in your browser; tools marked Uses network contact a server only for their labeled lookup features.
            </p>
            <p>
              We reserve the right to modify, update, suspend, or discontinue any feature, tool, statutory ruleset, or
              calculation engine at any time without prior notice.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
              2. Educational &amp; Informational Disclaimer (Non-Advisory)
            </h2>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-200 mb-2">
                IMPORTANT: Not Professional Financial, Tax, Accounting, Investment, or Legal Advice
              </p>
              <p className="text-xs leading-6 text-amber-900 dark:text-amber-300">
                All tools on KivaroTools—including our 22 Country Salary Calculators, Universal Contractor vs. Full-Time Employee
                (W-2 / 1099 / S-Corp / IR35) Calculator, SaaS Burn Rate, Cash Runway &amp; SAFE Cap Table Dilution Calculator,
                Mortgage Amortization Calculator, Loan EMI Calculator, Compound Interest &amp; SIP Projection Engines, Invoice
                Generator, Precious Metals Melt Value Tracker, PDF Signer, Watermark &amp; Bates Stamper, and PDF Bank Statement /
                Invoice PII Scrubber—are provided strictly for <strong>educational estimation, preliminary modeling, and
                  informational planning purposes</strong>.
              </p>
            </div>
            <ul className="list-disc pl-6 space-y-2 text-sm">
              <li>
                <strong>Tax, Payroll &amp; Worker Classification Estimates:</strong> While our statutory salary and contractor
                models codify published official tax schedules (such as IRS, HMRC PAYE &amp; Off-Payroll IR35, BMF, CBDT Sec 115BAC &amp;
                44ADA, FBR, CRA T4/CCPC, and ATO brackets), actual payroll withholdings, S-Corp reasonable compensation, and worker
                classification determinations depend on individual facts, employment contracts, localized municipal levies, and
                personal tax elections.
              </li>
              <li>
                <strong>Startup Runway, Cap Table Dilution, Loans &amp; Interest:</strong> SaaS cash runway, Post-Money SAFE
                conversions, Series A option pool shuffles, and loan/mortgage schedules are mathematical simulations and do not
                constitute investment advice, securities valuation, or a formal Truth in Lending Act (TILA) disclosure.
              </li>
              <li>
                <strong>Document Signing, Bates Stamping &amp; PII Redaction:</strong> Our PDF Signer, Watermark &amp; Bates Stamper (which adds visual signatures and a local SHA-256 edit-detection seal, not a CA/PKI digital certificate signature) and PDF/HAR/SQLite PII Scrubbers execute automated local transformations. They do not
                constitute legal representation or guaranteed regulatory compliance; you must independently inspect and verify
                every signed, Bates-numbered, or redacted file before court filing, eDiscovery production, or third-party sharing.
              </li>
              <li>
                <strong>Professional Consultation:</strong> You should consult a qualified CPA, chartered accountant, certified tax
                advisor, financial planner, or legal counsel in your respective jurisdiction before making financial commitments,
                executing financing documents, classifying workers, or filing statutory tax returns.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <CheckCircle className="h-6 w-6 text-blue-600" />
              3. User Responsibilities &amp; Acceptable Use
            </h2>
            <p>
              Because KivaroTools executes file transformations and calculations locally in your browser,
              you retain sole responsibility for your use of the platform:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-sm">
              <li>
                <strong>Output &amp; Redaction Verification:</strong> You are solely responsible for verifying the accuracy,
                completeness, and suitability of any converted images, redacted or Bates-stamped PDFs, generated TypeScript/Zod
                schemas, Cron schedules, SQL queries, invoices, or numerical calculations before deploying or submitting them in
                production, legal, or commercial environments.
              </li>
              <li>
                <strong>Credential &amp; Secret Hygiene:</strong> When using our JWT/PASETO/SAML 2.0 Debugger, HAR Secret
                Sanitizer, or Password Generator, you remain solely responsible for rotating compromised production credentials
                and enforcing organizational security policies.
              </li>
              <li>
                <strong>Lawful Content:</strong> You agree not to use our tools to process, encode, sign, or format material that
                is unlawful, fraudulent, infringing on intellectual property rights, or harmful.
              </li>
              <li>
                <strong>Platform Integrity:</strong> You agree not to attempt to interfere with our hosting network, launch
                denial-of-service attacks, bypass rate limits on inspection APIs, or engage in automated scraping that degrades
                the service for other visitors.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <FileCheck className="h-6 w-6 text-blue-600" />
              4. Intellectual Property Rights
            </h2>
            <p className="text-sm">
              The KivaroTools name, branding, visual design, custom layouts, and original software code are the intellectual property
              of the operator and are protected by applicable copyright and intellectual property standards.
            </p>
            <p className="text-sm">
              <strong>Your Content Remains Yours:</strong> We claim no intellectual property or proprietary rights over any text,
              images, PDF documents, SQLite/Parquet datasets, OpenAPI specs, code snippets, or financial numbers you input, convert,
              or export through our browser-based tools.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <ShieldAlert className="h-6 w-6 text-blue-600" />
              5. Disclaimer of Warranties
            </h2>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-900/50 text-xs leading-6 uppercase text-slate-600 dark:text-slate-400">
              KivaroTools is provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis, without warranties of any kind,
              either express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose,
              non-infringement, uninterrupted availability, or complete freedom from mathematical, parsing, or programming errors. We do not
              warrant that calculation or redaction results will meet your specific accounting, legal, or compliance requirements or that
              the site will remain error-free.
            </div>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Ban className="h-6 w-6 text-blue-600" />
              6. Limitation of Liability
            </h2>
            <p className="text-sm leading-6">
              To the maximum extent permitted by applicable law, in no event shall the operator of KivaroTools be liable for any indirect,
              incidental, special, consequential, or punitive damages, or any loss of profits, revenue, data, goodwill, or business
              opportunities arising out of or related to your use of, or inability to use, our website, file processors, or calculation
              tools, even if advised of the possibility of such damages.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <Scale className="h-6 w-6 text-blue-600" />
              7. Governing Law &amp; Dispute Resolution
            </h2>
            <div className="rounded-2xl border border-slate-200 p-5 dark:border-slate-800 text-sm leading-6 text-slate-600 dark:text-slate-400 space-y-3">
              <p>
                KivaroTools is operated from {OPERATOR_LOCATION}. To the extent permitted by law, these Terms are governed by
                and construed in accordance with the laws of {OPERATOR_LOCATION}, without regard to conflict of law principles.
              </p>
              <p>
                <strong>Worldwide Consumer Rights Notice:</strong> Because KivaroTools serves a worldwide audience, nothing in these
                Terms excludes, restricts, limits, or modifies any non-waivable statutory rights, consumer guarantees, or legal remedies
                that you are entitled to under the mandatory consumer protection laws of your country or jurisdiction of habitual
                residence (such as mandatory consumer rights under European Union, United Kingdom, or other local consumer protection legislation).
              </p>
              <p>
                Before seeking formal dispute resolution, we encourage you to contact us directly to resolve any concerns informally
                and amicably.
              </p>
            </div>
          </section>

          {/* Section 8 */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              <HelpCircle className="h-6 w-6 text-blue-600" />
              8. Contact Regarding Terms
            </h2>
            <p className="text-sm">
              If you have questions regarding these Terms of Service, please visit our{' '}
              <Link href="/contact" className="underline font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400">
                Contact Page
              </Link>
              {CONTACT_EMAIL ? (
                <span>
                  {' '}or reach out via email at{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="underline font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </span>
              ) : null}
              .
            </p>
          </section>

        </article>
      </div>
    </main>
  );
}