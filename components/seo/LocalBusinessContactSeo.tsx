import React from 'react';
import Link from 'next/link';
import {
  MapPin,
  Mail,
  Phone,
  Layers,
  Terminal,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Lightbulb,
  Scale,
} from 'lucide-react';

export interface SeoMetaConfig {
  title: string;
  description: string;
  slug: string;
  category: string;
  canonicalUrl: string;
  keywords: string[];
}

export const LOCAL_BUSINESS_CONTACT_SEO_META: SeoMetaConfig = {
  title: 'Local Business Contact Finder: Emails, Phones & CRM CSV',
  description:
    'Find local business emails, E.164 phones, and WhatsApp links across 60 cities and 36 professions. Verify MX in-browser and export Excel, CRM CSV, or vCard.',
  slug: 'business-contact-finder',
  category: 'seo',
  canonicalUrl: 'https://kivarotools.com/seo/business-contact-finder',
  keywords: [
    'local business contact finder',
    'extract business emails and phone numbers',
    'openstreetmap overpass business directory',
    'google maps copy paste contact parser',
    'e164 phone number normalizer whatsapp',
    'batch verify email domain mx records',
    'export business contacts to crm csv hubspot pipedrive',
    'bulk business contacts to mobile vcard vcf',
    '3-sheet excel xlsx business directory export',
  ],
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const LOCAL_BUSINESS_CONTACT_FAQS: FaqItem[] = [
  {
    question:
      'How does the Local Business Contact Finder discover businesses without an API key?',
    answer:
      'The tool pairs two browser-side engines. Engine 1 queries public, CORS-enabled OpenStreetMap Overpass API endpoints (overpass-api.de with automatic failover to overpass.private.coffee) across 60 built-in city presets—or any custom city resolved via OpenStreetMap Nominatim—and 36 professions within a 2 km to 40 km radius under the Open Database License (ODbL). Engine 2 parses text or files you copy-paste or upload (Google Search/Maps cards, directory pages, raw HTML with Schema.org JSON-LD, RFC 4180 CSV, or vCard .vcf files up to 15 MB) and merges them into the same filterable table.',
  },
  {
    question:
      'Why do some OpenStreetMap live results include a name, address, and phone but no email address?',
    answer:
      'OpenStreetMap is a community-maintained geospatial database. While mapped clinics, trades, and offices regularly include names, category tags, street addresses, GPS coordinates, and often phone or website tags, many smaller businesses do not publish an email tag on OpenStreetMap. Engine 2 (Google Search / Maps & Directory Paste Enricher) is built directly into the same workspace so you can paste public directory listings or website HTML to fill in missing emails and mobile numbers and merge them by email, E.164 phone, or business name plus city.',
  },
  {
    question:
      'What happens when I type a custom city name that is not in the 60 built-in city presets?',
    answer:
      'When you enter a custom city name in Engine 1 and click Fetch Live Businesses, the studio checks the 60 built-in presets first and, if no preset matches, queries the public OpenStreetMap Nominatim geocoding API (nominatim.openstreetmap.org) to resolve the city coordinates and country code before running the Overpass query. Exact 0 latitude or longitude coordinates (Equator and Prime Meridian) are preserved without falling back to a default city.',
  },
  {
    question:
      'Which country phone formats and regional landlines are normalized to E.164 and WhatsApp links?',
    answer:
      'The telecom normalizer supports 69 country dial plans in COUNTRY_DIAL_META, stripping international trunk (0) prefixes and trailing extensions (such as ext. 12) to produce ITU-T E.164 numbers and wa.me WhatsApp links. It handles regional edge cases including Pakistan (+92) mobile numbers, PTCL city landlines (such as 061, 042, 021, and 051), 111 Universal Access Numbers, 0800 toll-free lines, and Italian (+39) 6-to-11-digit landlines that retain their leading zero.',
  },
  {
    question:
      'What does the Batch Verify MX button actually check, and what does it not verify?',
    answer:
      'Clicking Batch Verify MX (or Verify MX on an individual email) sends lightweight DNS-over-HTTPS queries from your browser to Cloudflare (cloudflare-dns.com/dns-query?type=MX) for each unique email domain, with concurrency throttling and live progress tracking. A verified result confirms the domain publishes active Mail Exchange (MX) records capable of receiving mail; it does not connect via SMTP or confirm whether a specific individual mailbox exists.',
  },
  {
    question:
      'How does the email de-obfuscation engine avoid turning normal text or image filenames into fake emails?',
    answer:
      'Engine 2 decodes Cloudflare Email Address Obfuscation (data-cfemail XOR hex strings), HTML entities (&#64; and &#46;), URL-encoded %40 symbols, and bracketed patterns such as [at] and [dot]. It requires explicit obfuscation markers or valid domain boundaries and filters out static asset extensions (such as logo@2x.png) and plain prose sentences. You can also toggle Corporate Domain Emails Only to exclude 18 free webmail providers such as gmail.com, yahoo.com, outlook.com, icloud.com, and proton.me.',
  },
  {
    question:
      'What is the difference between the 6 export formats, and are spreadsheets protected against formula injection?',
    answer:
      'You can export your filtered view in 6 formats: Excel (.XLSX) builds a 3-sheet OpenXML workbook (Summary Metrics, Business Directory, and Emails and Phones Only) in browser RAM; CSV outputs all structured directory columns; CRM CSV maps records directly to HubSpot and Pipedrive import columns; Mobile vCard (.VCF) packages multi-contact vCard 3.0 entries for Android, iOS, macOS Contacts, and Outlook; GeoJSON exports WGS84 map points; and JSON exports the full structured payload. Every CSV, CRM CSV, and XLSX cell starting with =, +, -, @, Tab, or CR is prefixed with a single quote to mitigate Spreadsheet Formula Injection (CWE-1236).',
  },
  {
    question:
      'Are my pasted lead lists or uploaded CSV and vCard files sent to KivaroTools servers?',
    answer:
      'No. All text parsing, HTML and Schema.org JSON-LD extraction, email de-obfuscation, E.164 phone normalization, multi-index deduplication, filtering, and file generation run locally in your browser memory. Outbound requests happen directly from your browser only when you explicitly click Fetch Live Businesses (OpenStreetMap Overpass API and Nominatim) or Verify MX / Batch Verify MX (Cloudflare DNS-over-HTTPS).',
  },
];

export default function LocalBusinessContactSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: LOCAL_BUSINESS_CONTACT_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Find, Verify, and Export Local Business Contacts by City and Profession',
    description:
      'Four-step workflow to query OpenStreetMap businesses or enrich pasted directory listings, filter corporate emails or WhatsApp numbers, verify domain MX records, and export in 6 formats.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Query a City and Profession in Engine 1',
        text: 'Open Engine 1: Live City & Profession Finder (OpenStreetMap), choose one of 60 city presets or type any custom city name, pick from 36 professions, set a 2 km to 40 km radius, and click Fetch Live Businesses.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Enrich Missing Contacts via Engine 2 Smart Paste or Upload',
        text: 'Switch to Engine 2: Google Search / Maps & Directory Paste Enricher to paste copied search listings, directory pages, HTML source, CSV rows, or vCard (.vcf) files up to 15 MB and merge them into the active dataset.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Filter by Sector, Profession, and Contact Type',
        text: 'Filter by Industry Sector, Profession, City, or quick toggles (Has Email Only, Corporate Domain Emails Only, Mobile / WhatsApp Numbers Only), then switch between Complete Business Details, Emails Only, Phone Numbers & WhatsApp Only, or Overpass QL Query.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Verify Domain MX Records and Export in 6 Formats',
        text: 'Run Batch Verify MX (or Verify MX per email) via Cloudflare DNS-over-HTTPS, then export your filtered records to Excel (.XLSX), CSV, CRM CSV (HubSpot & Pipedrive), Mobile vCard (.VCF), GeoJSON, or JSON.',
      },
    ],
  };

  return (
    <article className="mt-16 w-full min-w-0 max-w-full overflow-x-hidden space-y-12 text-slate-700 dark:text-slate-300">
      {/* Structured Data Scripts (FAQPage & HowTo — < escaped) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(howToSchema).replace(/</g, '\\u003c'),
        }}
      />

      {/* ============================================================================
          SECTION 1: OVERVIEW & DIRECT ANSWER
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-finder-overview"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <h2
            id="business-contact-finder-overview"
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Local Business Contact Finder &amp; Enrichment Studio
          </h2>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 shrink-0">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Live Overpass API + Smart Paste + 6 Export Formats
          </span>
        </div>

        <p className="mt-3 w-full text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed break-words">
          This browser-based studio finds, cleans, and structures local business contact details—including{' '}
          <strong>
            business names, professions, official emails, ITU-T E.164 phone numbers, WhatsApp links, websites, and street addresses
          </strong>
          —across <strong>60 global city presets</strong> (or any custom city worldwide) and{' '}
          <strong>36 professions</strong>. Combine live OpenStreetMap Overpass queries with copy-pasted directory listings or uploaded CSV/HTML/vCard files, verify email domains via Cloudflare DNS-over-HTTPS, and export directly to{' '}
          <strong>
            3-Sheet Excel (<code>.xlsx</code>), CSV, CRM CSV (HubSpot &amp; Pipedrive), Mobile vCard (<code>.vcf</code>), GeoJSON, or JSON
          </strong>
          .
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              60 City Presets, Nominatim Geocoding &amp; 36 Professions
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Query mapped businesses across 60 preset cities or type any custom city worldwide (resolved via Nominatim, including exact <code>0, 0</code> Equator/Prime Meridian coordinates) across 6 macro industry sectors.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
              <Phone className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              69-Country E.164 Normalizer &amp; WhatsApp Links
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Normalizes mobile numbers, regional landlines (including PK PTCL, <code>111</code> UAN, <code>0800</code> toll-free, and Italian 6–11 digit landlines), strips trunk <code>(0)</code> prefixes and extensions, and generates <code>wa.me/</code> links.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              Batch MX Checks, CRM CSV &amp; 1-Click Field Views
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Switch between Complete Business Details, Emails Only, Phone Numbers &amp; WhatsApp Only, and Overpass QL Query; run Batch Verify MX; and export 6 CWE-1236-safe formats.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================================
          SECTION 2: HOW TO USE IT (4-STEP GUIDE MATCHING EXACT UI LABELS)
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-user-guide"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
      >
        <div>
          <h2
            id="business-contact-user-guide"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            How to Use the Local Business Contact Finder (4 Steps)
          </h2>
          <p className="mt-2 w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
            Use Engine 1 for live map discovery, Engine 2 to parse copied listings or files, or combine both into one deduplicated directory:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Step 1: Query a City and Profession in Engine 1
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Open <strong>Engine 1: Live City &amp; Profession Finder (OpenStreetMap)</strong>. Pick one of the <strong>60 built-in city presets</strong> or type any custom city name (auto-geocoded via Nominatim), select a target profession from <strong>36 presets</strong>, choose a search radius from <strong>2 km to 40 km</strong>, and click <strong>Fetch Live Businesses</strong>. Any initial sample dataset is cleared automatically once your first live query or paste runs.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Step 2: Enrich Missing Contacts via Engine 2 Smart Paste or Upload
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Switch to <strong>Engine 2: Google Search / Maps &amp; Directory Paste Enricher</strong> to paste copied listings from Google Search, Google Maps, regional directories, raw HTML source (including Schema.org JSON-LD), RFC 4180 CSV rows, or vCard (<code>.vcf</code>) contacts—or upload a file up to <strong>15 MB</strong>. Keep merge mode enabled to deduplicate and enrich existing Engine 1 rows automatically.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Step 3: Filter by Sector, Profession, and Contact Type
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Narrow results using the search bar, <strong>Industry Sector</strong>, <strong>Profession</strong>, <strong>City</strong>, and <strong>69-country</strong> dial-plan selectors, plus quick toggles for <strong>Has Email Only</strong>, <strong>Corporate Domain Emails Only</strong>, and <strong>Mobile / WhatsApp Numbers Only</strong>. Switch tabs between <strong>Complete Business Details</strong>, <strong>Emails Only</strong>, <strong>Phone Numbers &amp; WhatsApp Only</strong>, and <strong>Overpass QL Query</strong>.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Step 4: Verify Domain MX Records and Export in 6 Formats
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Click <strong>Batch Verify MX</strong> (or <strong>Verify MX</strong> on a single email) to check active mail exchange servers via Cloudflare DNS-over-HTTPS. Use the collapsible <strong>Data Quality &amp; Source Breakdown</strong> drawer to inspect completeness, exclude unwanted rows (reversible via <strong>Restore Excluded</strong>), and export to <strong>Excel (.XLSX)</strong>, <strong>CSV</strong>, <strong>CRM CSV</strong>, <strong>Mobile vCard (.VCF)</strong>, <strong>GeoJSON</strong>, or <strong>JSON</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================================
          SECTION 3: CORE FEATURES & 6-SECTOR TECHNICAL REFERENCE
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-features"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
      >
        <div>
          <h2
            id="business-contact-features"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Core Features &amp; 36-Profession OpenStreetMap Mapping
          </h2>
          <p className="mt-2 w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
            Engine <code>v3.1.0-global</code> combines structured OpenStreetMap tag selectors with landmark-immune keyword classification (weighting business titles 3x higher than street addresses so an address like <em>&quot;Near City Hospital&quot;</em> does not misclassify a plumbing shop as a hospital). Key workflow safeguards include non-destructive <strong>Clear All</strong> with <strong>Undo Clear</strong>, pagination (<code>Rows per page</code>, default 50), RFC 4180 multi-line quoted CSV parsing, and plain-CSV preservation of angle brackets (<code>&lt;...&gt;</code>) when no HTML markup is present.
          </p>
        </div>

        <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-[740px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
              <tr>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Industry Sector (6)
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Profession Presets (36 Total)
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  OpenStreetMap Overpass Selectors
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Extracted Contact &amp; Location Fields
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Healthcare, Doctors &amp; Dental
                </td>
                <td className="py-3 px-4">
                  Dental Clinics, Specialist Doctors &amp; Clinics, Hospitals, Pharmacies, Diagnostic Labs, Veterinary (6)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  amenity=dentist|doctors|clinic|hospital|pharmacy|veterinary, healthcare=*
                </td>
                <td className="py-3 px-4">
                  Official Email, Landline/UAN, Mobile WhatsApp, Opening Hours, GPS Pin
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Plumbers &amp; Home Trades
                </td>
                <td className="py-3 px-4">
                  Plumbers, Electricians &amp; Solar, AC &amp; HVAC Techs, Carpenters &amp; Woodwork, Auto Mechanics, Builders &amp; Architects, Pest &amp; Cleaning (7)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  craft=plumber|electrician|hvac|carpenter|builder|cleaning, shop=car_repair|electrical
                </td>
                <td className="py-3 px-4">
                  Mobile WhatsApp (<code>wa.me/</code>), Workshop Address, City Area Code, Trade Category
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Legal, Tax &amp; Real Estate
                </td>
                <td className="py-3 px-4">
                  Lawyers &amp; Advocates, Accountants &amp; Tax, Real Estate Agencies, Banks &amp; Exchange, Insurance &amp; Takaful, Marketing Agencies (6)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  office=lawyer|notary|accountant|tax_advisor|estate_agent|insurance|advertising_agency
                </td>
                <td className="py-3 px-4">
                  Corporate Domain Email, Office Landline, Street Address, Website URL
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Software Houses, IT &amp; Tech
                </td>
                <td className="py-3 px-4">
                  Software &amp; IT, Coworking &amp; Offices, Computers &amp; Mobile, Logistics &amp; Courier, CCTV &amp; Security, Printing &amp; Packaging (6)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  office=it|software|telecommunication|company|logistics, craft=locksmith|printer
                </td>
                <td className="py-3 px-4">
                  Corporate Email, Website, MX Verification Status, Coordinates
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Hospitality, Food &amp; Retail
                </td>
                <td className="py-3 px-4">
                  Restaurants &amp; Cafes, Hotels &amp; Lodging, Supermarkets, Clothing &amp; Textile, Hardware &amp; Sanitary, Jewelry &amp; Optics (6)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  amenity=restaurant|cafe|fast_food, tourism=hotel|guest_house, shop=supermarket|hardware
                </td>
                <td className="py-3 px-4">
                  Booking Phone, Delivery WhatsApp, Street Address, Google Maps Link
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  Education, Fitness &amp; Lifestyle
                </td>
                <td className="py-3 px-4">
                  Schools &amp; Colleges, Gyms &amp; Fitness, Salons &amp; Aesthetics, Travel &amp; Visa, Events &amp; Photo Studios (5)
                </td>
                <td className="py-3 px-4 font-mono text-[11px]">
                  amenity=school|college|university, leisure=fitness_centre, shop=beauty|travel_agency|photo
                </td>
                <td className="py-3 px-4">
                  Admissions/Info Email, Reception Phone, Campus Coordinates, Website
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ============================================================================
          SECTION 4: WORKED EXAMPLES (CLEARLY LABELED FICTIONAL SAMPLES)
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-worked-examples"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-8"
      >
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Terminal className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2
              id="business-contact-worked-examples"
              className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Worked Examples (Fictional Sample Inputs vs. Normalized Output)
            </h2>
          </div>
          <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
            All business names, emails, and phone numbers below are fictional sample data illustrating how the engine normalizes real-world formatting patterns:
          </p>
        </div>

        {/* Sample 1 */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Sample 1: Obfuscated Emails, Extensions &amp; Landmark-Immune Tagging
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-300 overflow-x-auto">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400 mb-2">
                Fictional Pasted Input (Before)
              </div>
              <pre className="whitespace-pre-wrap leading-relaxed">{`Northstar Dental Studio (Sample) | 14 Oak Ave, Austin | +1 (512) 555-0148 ext. 204 | care [at] northstardental-example [dot] com
Riverbend Master Plumbing (Sample) | Opposite Metro General Hospital, Milan | +39 02 555123 | dispatch&#64;riverbendplumbing-example&#46;it`}</pre>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                Normalized Studio Output (After)
              </div>
              <pre className="whitespace-pre-wrap leading-relaxed">{`1. Northstar Dental Studio (Sample) [Dental Clinics]
   • Email: care@northstardental-example.com (Corporate, [at]/[dot] decoded)
   • Phone: +15125550148 (ext. 204 stripped) | wa.me/15125550148

2. Riverbend Master Plumbing (Sample) [Plumbers — not misclassified as Hospital]
   • Email: dispatch@riverbendplumbing-example.it (Corporate, HTML entity decoded)
   • Phone: +3902555123 (Italian 8-digit landline with leading 0 preserved)`}</pre>
            </div>
          </div>
        </div>

        {/* Sample 2 */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Sample 2: Multi-Index Deduplication (Merging OSM Node + Pasted Snippet)
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-300 overflow-x-auto">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2">
                Two Separate Fictional Inputs (Engine 1 + Engine 2)
              </div>
              <pre className="whitespace-pre-wrap leading-relaxed">{`[Engine 1 — Sample OSM Node]
name="Harborview Tax Advisors (Sample)"
office="accountant", phone="+44 20 7946 0192"
lat=51.50720, lon=-0.12760 (No email tag on OSM)

[Engine 2 — Sample Pasted Directory Line]
Harborview Tax Advisors (Sample) | +44 (0) 20 7946 0192 | advisory@harborviewtax-example.co.uk`}</pre>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                Merged Single Canonical Record
              </div>
              <pre className="whitespace-pre-wrap leading-relaxed">{`Business Name: Harborview Tax Advisors (Sample)
Profession: Accountants & Tax (Legal, Tax & Real Estate)
Email: advisory@harborviewtax-example.co.uk (Corporate)
Phone: +442079460192 (Matched & deduplicated across sources; trunk (0) stripped)
Coordinates: 51.50720, -0.12760 (Google Maps pin preserved)`}</pre>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================================
          SECTION 5: PRIVACY, DATA SOURCING & 5-STAGE ARCHITECTURE
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-privacy-architecture"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2
            id="business-contact-privacy-architecture"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Privacy, Data Sourcing &amp; How It Works Locally
          </h2>
        </div>

        <p className="w-full text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
          All text parsing, HTML and JSON-LD extraction, email de-obfuscation, E.164 phone normalization, deduplication, and <code>.xlsx</code>/<code>.csv</code>/<code>.vcf</code>/<code>.geojson</code>/<code>.json</code> file creation run locally inside your browser memory—KivaroTools never receives or stores your pasted lists or uploaded files. Direct browser network calls occur only when you click <strong>Fetch Live Businesses</strong> (querying public{' '}
          <a
            href="https://wiki.openstreetmap.org/wiki/Overpass_API"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            OpenStreetMap Overpass API
          </a>{' '}
          endpoints <code>overpass-api.de</code> / <code>overpass.private.coffee</code> and{' '}
          <a
            href="https://wiki.openstreetmap.org/wiki/Nominatim"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            Nominatim
          </a>{' '}
          under ODbL) or <strong>Verify MX / Batch Verify MX</strong> (querying <code>cloudflare-dns.com</code> DNS-over-HTTPS).
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
              1
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Geocode &amp; Parse
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Compiles deduplicated Overpass QL queries or parses pasted cards, RFC 4180 multi-line CSVs, Schema.org JSON-LD blocks, and vCard 3.0 <code>GEO:</code> entries.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              2
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Email De-Obfuscation
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Decodes Cloudflare <code>data-cfemail</code> hex, HTML entities, <code>%40</code>, and bracketed <code>[at]</code>/<code>[dot]</code> patterns while rejecting asset filenames.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-purple-600 text-xs font-bold text-white">
              3
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              69-Country E.164
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Strips trunk <code>(0)</code> prefixes and extensions, classifies mobile, landline, or UAN/toll-free lines across 69 dial plans, and builds <code>wa.me</code> links.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-600 text-xs font-bold text-white">
              4
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Tag &amp; Deduplicate
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Assigns 36 professions with 3x title weighting and merges overlapping records across canonical Email, E.164 Phone, and Name+City keys.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
              5
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Verify &amp; Export
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Runs optional Cloudflare DoH MX verification and generates CWE-1236-safe <code>.xlsx</code>, <code>.csv</code>, CRM CSV, <code>.vcf</code>, <code>.geojson</code>, and <code>.json</code> files.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================================
          SECTION 6: PERFORMANCE, LIMITS & HONEST CAVEATS
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-limits"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <h2
            id="business-contact-limits"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Performance, Limits &amp; Honest Caveats
          </h2>
        </div>

        <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400 list-disc pl-5 leading-relaxed">
          <li>
            <strong>15 MB client paste and upload cap (<code>MAX_SAFE_PASTE_BYTES</code>):</strong> Pasted text and uploaded <code>.txt</code>, <code>.html</code>, <code>.csv</code>, <code>.tsv</code>, and <code>.vcf</code> files are capped at 15 MB so browser tabs remain responsive. Parsing and rendering speed depend on your device CPU and available browser RAM.
          </li>
          <li>
            <strong>OpenStreetMap coverage varies by city:</strong> OpenStreetMap is community-mapped; major commercial corridors often have rich POI coverage, whereas smaller businesses may list a name and location without an email tag. Pairing Engine 1 with Engine 2 paste enrichment fills those gaps.
          </li>
          <li>
            <strong>Public Overpass &amp; Nominatim rate limits:</strong> Wide 40 km queries in dense metro areas can take longer or hit temporary public Overpass throttling; the studio automatically fails over from <code>overpass-api.de</code> to <code>overpass.private.coffee</code>, and narrowing your radius (e.g., 5 km to 15 km) improves reliability.
          </li>
          <li>
            <strong>MX verification is domain-level, not mailbox-level:</strong> <strong>Verify MX</strong> and <strong>Batch Verify MX</strong> confirm whether a domain publishes active MX records via Cloudflare DNS-over-HTTPS—they do not perform SMTP handshakes or guarantee that a specific address will not bounce.
          </li>
          <li>
            <strong>No automated Google scraping:</strong> Because Google Search and Google Maps enforce CORS restrictions and Terms of Service limits against client-side scraping, Engine 2 processes only text or files you explicitly paste or upload.
          </li>
        </ul>
      </section>

      {/* ============================================================================
          SECTION 7: PRACTICAL TIPS & COMMON MISTAKES
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-tips"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Lightbulb className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="business-contact-tips"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Practical Tips &amp; Common Mistakes to Avoid
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Start with a 5–15 km radius in dense cities
            </h3>
            <p className="leading-relaxed">
              Querying a 40 km radius across a megacity can return thousands of nodes or trigger Overpass timeouts. Start with 5 km to 15 km around your target neighborhood and expand only if needed.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Set the default country before pasting local numbers
            </h3>
            <p className="leading-relaxed">
              Numbers without a leading <code>+</code> code (such as <code>02 555123</code> or <code>061-6524819</code>) rely on the selected dial-plan country to normalize accurately to E.164 and <code>wa.me/</code> links.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Use CRM CSV for HubSpot/Pipedrive, Excel (.XLSX) for audits
            </h3>
            <p className="leading-relaxed">
              Choose <strong>CRM CSV</strong> when importing directly into HubSpot or Pipedrive field schemas, and <strong>Excel (.XLSX)</strong> when you want the 3-sheet workbook with sector summary metrics and a separate outreach sheet.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Recover accidental clears or exclusions instantly
            </h3>
            <p className="leading-relaxed">
              If you click <strong>Clear All</strong> by mistake, use the inline <strong>Undo Clear</strong> button in the status banner to restore your dataset; similarly, excluded rows can be brought back with <strong>Restore Excluded</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================================
          SECTION 8: NEUTRAL TOOL COMPARISON (VERIFIED SOURCES ONLY)
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-competitor-matrix"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Scale className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="business-contact-competitor-matrix"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            How KivaroTools Compares to Cloud Scrapers &amp; OSM Query Tools
          </h2>
        </div>
        <p className="w-full text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
          Choose the tool that fits your workflow: cloud scrapers automate large Google Maps jobs on remote servers, Overpass turbo offers full raw Overpass QL authoring, and KivaroTools runs browser-local OSM discovery plus directory paste enrichment with built-in phone/email normalization.
        </p>

        <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-[780px] w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white">
              <tr>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Attribute
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400">
                  KivaroTools Studio
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Outscraper Google Maps Scraper
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Apify Google Maps Scraper
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  PhantomBuster Google Maps Export
                </th>
                <th className="py-3 px-4 font-bold border-b border-slate-200 dark:border-slate-700">
                  Overpass turbo (OSM)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              <tr>
                <td className="py-3 px-4 font-semibold">Pricing Model</td>
                <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                  Free; no account or API key
                </td>
                <td className="py-3 px-4">
                  Pay-as-you-go; no monthly fee ($3/1,000 records for 501–100k; $1/1,000 after 100k)
                </td>
                <td className="py-3 px-4">
                  Usage-based from $1.50/1,000 scraped places (paid add-ons for extra enrichment)
                </td>
                <td className="py-3 px-4">
                  Subscription + free trial (account required)
                </td>
                <td className="py-3 px-4">Free &amp; open source (MIT License)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Free Tier / Limit</td>
                <td className="py-3 px-4">
                  No row paywall; 15 MB browser paste/upload cap
                </td>
                <td className="py-3 px-4">First 500 businesses free</td>
                <td className="py-3 px-4">Free trial available</td>
                <td className="py-3 px-4">Free trial available</td>
                <td className="py-3 px-4">Free (public Overpass API limits apply)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Where Processing Runs</td>
                <td className="py-3 px-4">
                  Browser RAM (direct calls to Overpass, Nominatim, Cloudflare DoH on click)
                </td>
                <td className="py-3 px-4">Outscraper cloud servers</td>
                <td className="py-3 px-4">Apify cloud platform</td>
                <td className="py-3 px-4">PhantomBuster cloud servers</td>
                <td className="py-3 px-4">Browser querying public Overpass API</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Data Sources</td>
                <td className="py-3 px-4">
                  OpenStreetMap Overpass API + user-pasted/uploaded text, HTML, JSON-LD, CSV, vCard
                </td>
                <td className="py-3 px-4">
                  Google Maps (+ optional website email enrichment)
                </td>
                <td className="py-3 px-4">
                  Google Maps (+ optional website/social/Impressum add-ons)
                </td>
                <td className="py-3 px-4">
                  Google Maps (+ separate Data Scraping Crawler Phantom)
                </td>
                <td className="py-3 px-4">OpenStreetMap via Overpass QL / Wizard</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Export Formats</td>
                <td className="py-3 px-4">
                  3-Sheet Excel (.xlsx), CSV, CRM CSV, Mobile vCard (.vcf), GeoJSON, JSON
                </td>
                <td className="py-3 px-4">CSV, Excel, Parquet, JSON</td>
                <td className="py-3 px-4">JSON, CSV, Excel, XML, HTML</td>
                <td className="py-3 px-4">CSV, JSON</td>
                <td className="py-3 px-4">GeoJSON, GPX, raw OSM XML/JSON, PNG</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold">Built-In E.164 &amp; MX Check</td>
                <td className="py-3 px-4">
                  69-country E.164, <code>wa.me/</code> links, single + Batch Verify MX
                </td>
                <td className="py-3 px-4">
                  Separate Email Validator &amp; Phone Lookup services
                </td>
                <td className="py-3 px-4">Contact extraction via paid add-ons</td>
                <td className="py-3 px-4">Separate enrichment Phantoms</td>
                <td className="py-3 px-4">Raw OSM tags only</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ============================================================================
          SECTION 9: FREQUENTLY ASKED QUESTIONS (8 FAQS — SYNCED 1:1 WITH JSON-LD)
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-faq-heading"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5 mb-6">
          <HelpCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="business-contact-faq-heading"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {LOCAL_BUSINESS_CONTACT_FAQS.map((faq, index) => (
            <details
              key={index}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
            >
              <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <span
                  aria-hidden="true"
                  className="ml-2 text-slate-500 dark:text-slate-400 group-open:rotate-180 transition-transform shrink-0"
                >
                  &#9662;
                </span>
              </summary>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 break-words">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ============================================================================
          SECTION 10: RELATED KIVAROTOOLS UTILITIES (6 VERIFIED INTERNAL LINKS)
         ============================================================================ */}
      <section
        aria-labelledby="business-contact-related-tools"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 md:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2 mb-2">
          <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="business-contact-related-tools"
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Related Browser-Local Tools on KivaroTools
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Continue inspecting, cleaning, or analyzing your exported business contact files with these client-side utilities:
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/developer/sqlite-viewer"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              SQLite &amp; DuckDB Wasm Database Viewer →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Run local SQL queries and joins on exported lead CSVs and SQLite databases directly in browser memory.
            </p>
          </Link>

          <Link
            href="/developer/parquet-viewer"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              Parquet, Avro, Feather &amp; ORC Viewer →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Inspect columnar datasets and convert between Parquet, CSV, and JSON without uploading files.
            </p>
          </Link>

          <Link
            href="/developer/json-formatter"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              JSON Formatter &amp; GeoJSON Inspector →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Validate and pretty-print exported GeoJSON feature collections and JSON contact payloads locally.
            </p>
          </Link>

          <Link
            href="/document/pdf-scrubber"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              PDF Bank Statement &amp; Invoice Data Scrubber →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Redact sensitive client invoices, statements, and PDF metadata locally before external sharing.
            </p>
          </Link>

          <Link
            href="/finance/contractor-vs-employee-calculator"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              Universal Contractor vs. Employee Calculator →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Compare B2B contractor rates against salaried roles across US, UK, Canada, Australia, Germany, and UAE.
            </p>
          </Link>

          <Link
            href="/seo/llms-txt-generator"
            className="group rounded-2xl border border-slate-200/80 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-blue-700 min-w-0"
          >
            <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
              llms.txt &amp; AI Crawler (robots.txt) Studio →
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Configure <code>llms.txt</code> and <code>robots.txt</code> crawler policies for your business website.
            </p>
          </Link>
        </div>
      </section>
    </article>
  );
}
// END OF FILE: components/seo/LocalBusinessContactSeo.tsx