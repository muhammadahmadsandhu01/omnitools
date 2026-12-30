import type { Tool } from '@/config/toolsData';

export interface ToolPresentation {
  shortName: string;
  summary: string;
}

/**
 * Concise, scannable display labels & truthful 1-sentence summaries for cards,
 * navigation search, workflow lanes, and footers. SEO titles & full names remain
 * untouched in config/toolsData.ts.
 */
export const TOOL_PRESENTATION: Record<string, ToolPresentation> = {
  // Finance (12)
  'precious-metals': {
    shortName: 'Precious Metals Calculator',
    summary: 'Estimate gold, silver, and platinum melt values using spot quotes, purity karats, and dealer spreads.',
  },
  'saas-burn-rate-calculator': {
    shortName: 'SaaS Burn & Dilution',
    summary: 'Model monthly burn rate, cash runway, default-alive milestones, and SAFE or priced-round dilution.',
  },
  'contractor-vs-employee-calculator': {
    shortName: 'Contractor vs. Employee',
    summary: 'Compare W-2, 1099, S-Corp, IR35, and T4 net pay after taxes, benefits, and overhead.',
  },
  'mortgage-calculator': {
    shortName: 'Mortgage Calculator',
    summary: 'Calculate monthly PITI payments, PMI removal dates, extra-payment savings, and amortization CSVs.',
  },
  'invoice-generator': {
    shortName: 'PDF Invoice Generator',
    summary: 'Create print-ready A4 PDF invoices with line items, taxes, and discounts—no signup or watermarks.',
  },
  'emi-calculator': {
    shortName: 'Loan EMI Calculator',
    summary: 'Compute monthly loan EMIs, total interest, prepayment savings, and full amortization schedules.',
  },
  'sa-provisional-tax-calculator': {
    shortName: 'SA Provisional Tax (IRP6)',
    summary: 'Estimate South African SARS IRP6 provisional tax payments, primary rebates, and medical credits.',
  },
  'compound-interest': {
    shortName: 'Compound Interest',
    summary: 'Project wealth accumulation and retirement drawdowns with recurring deposits and inflation.',
  },
  'take-home-pay-calculator': {
    shortName: 'Take-Home Pay (249 Countries)',
    summary: 'Estimate net pay across 249 ISO jurisdictions with custom brackets, deductions, and pay cycles.',
  },
  'sip-calculator': {
    shortName: 'SIP & Mutual Fund',
    summary: 'Forecast SIP returns with annual step-ups, expense ratios, inflation, and Monte Carlo ranges.',
  },
  'salary-calculator': {
    shortName: 'Global Salary Calculator',
    summary: 'Calculate statutory take-home pay and tax breakdowns across 22 major countries.',
  },
  'crypto-converter': {
    shortName: 'Currency & Crypto FX',
    summary: 'Convert fiat and crypto using live rates with bank spread and transfer fee comparisons.',
  },

  // Developer (13)
  'json-formatter': {
    shortName: 'JSON Formatter & Tree',
    summary: 'Format, validate, minify, and inspect large JSON documents in a virtualized tree view.',
  },
  'sqlite-viewer': {
    shortName: 'SQLite & DuckDB Studio',
    summary: 'Inspect SQLite and DuckDB files, run SQL queries, generate ERDs, and export clean tables.',
  },
  'openapi-to-typescript': {
    shortName: 'OpenAPI to TS & Zod',
    summary: 'Compile OpenAPI and Swagger specs into TypeScript types, Zod schemas, and mock handlers.',
  },
  'jwt-debugger': {
    shortName: 'JWT, PASETO & SAML Debugger',
    summary: 'Decode and lint JWT (JWS/JWE/SD-JWT), PASETO v1–v4, and SAML 2.0 tokens locally.',
  },
  'cron-expression-generator': {
    shortName: 'Cron Expression Studio',
    summary: 'Build, validate, and simulate schedules for POSIX, Quartz, AWS EventBridge, and Kubernetes cron.',
  },
  'svg-optimizer': {
    shortName: 'SVG Optimizer',
    summary: 'Strip editor bloat, clean redundant attributes, and minify SVG markup with live preview.',
  },
  'password-generator': {
    shortName: 'Password & Secret Generator',
    summary: 'Generate high-entropy passwords, passphrases, API secrets, and SHA hashes via Web Crypto.',
  },
  'har-analyzer': {
    shortName: 'HAR Analyzer & Sanitizer',
    summary: 'Inspect network waterfalls and strip auth tokens, cookies, and PII across 14 HAR surfaces.',
  },
  'json-converter': {
    shortName: 'JSON to CSV / Excel / YAML',
    summary: 'Convert nested JSON arrays into CSV, Excel (.xlsx), YAML, XML, or JSONL locally.',
  },
  'base64-encoder': {
    shortName: 'Base64 Encoder & Decoder',
    summary: 'Encode and decode UTF-8 text, Base64URL strings, Data URIs, and binary files in memory.',
  },
  'sql-formatter': {
    shortName: 'SQL Formatter & Linter',
    summary: 'Beautify, lint, and inspect SQL queries across 19 dialects including PostgreSQL and MySQL.',
  },
  'regex-tester': {
    shortName: 'Regex Tester & Debugger',
    summary: 'Test regular expressions with live match highlights, AST explanations, and code snippets.',
  },
  'parquet-viewer': {
    shortName: 'Parquet, Avro & Feather',
    summary: 'Inspect columnar schemas, row groups, and stats in browser RAM, then export to CSV or Excel.',
  },

  // Document / PDF (11)
  'pdf-merge-split': {
    shortName: 'PDF Merge & Split',
    summary: 'Combine up to 50 PDFs, reorder pages visually, or extract custom ranges into ZIP archives.',
  },
  'pdf-signer-bates-stamper': {
    shortName: 'PDF Sign, Watermark & Bates',
    summary: 'Add signatures, tiled watermarks, and sequential Bates numbers with SHA-256 audit sheets.',
  },
  'pdf-scrubber': {
    shortName: 'PDF PII Scrubber',
    summary: 'Permanently excise card numbers, IBANs, SSNs, and hidden metadata from sensitive PDFs.',
  },
  'image-to-pdf': {
    shortName: 'Image to PDF',
    summary: 'Combine up to 100 JPG, PNG, WebP, HEIC, or SVG images into sized, print-ready PDFs.',
  },
  'pdf-to-word': {
    shortName: 'PDF to Word (.DOCX)',
    summary: 'Convert PDFs into editable Word (.docx), Markdown, or plain text with a pre-download editor.',
  },
  'word-to-pdf': {
    shortName: 'Word to PDF',
    summary: 'Convert .docx, Markdown, and plain text files into clean, searchable vector PDFs.',
  },
  'pdf-to-excel': {
    shortName: 'PDF to Excel & CSV',
    summary: 'Extract PDF tables into multi-sheet Excel (.xlsx), CSV, or JSON using spatial layout recovery.',
  },
  'excel-to-pdf': {
    shortName: 'Excel to PDF',
    summary: 'Turn .xlsx and CSV spreadsheets into auto-fitted, paginated vector PDF tables.',
  },
  'pdf-to-ppt': {
    shortName: 'PDF to PowerPoint',
    summary: 'Convert PDF pages into 16:9 or 4:3 PowerPoint (.pptx) decks with editable text or crisp renders.',
  },
  'pdf-to-jpg': {
    shortName: 'PDF to JPG, PNG & WebP',
    summary: 'Render PDF pages to JPG, PNG, or WebP up to 600 DPI with batch ZIP download.',
  },
  'compress-pdf': {
    shortName: 'Compress PDF',
    summary: 'Shrink PDF file sizes to target KB presets (50KB–2MB) locally with a Never-Grow Guard.',
  },

  // Media (3)
  'heic-to-jpg': {
    shortName: 'HEIC & AVIF Converter',
    summary: 'Batch-convert Apple HEIC and AVIF photos to JPG, PNG, WebP, or PDF while stripping EXIF/GPS.',
  },
  'webp-to-jpg-png': {
    shortName: 'WebP to JPG & PNG',
    summary: 'Batch-transcode WebP images to JPG or PNG with custom alpha-matte background fills.',
  },
  'image-compressor': {
    shortName: 'Image Compressor',
    summary: 'Compress JPG, PNG, WebP, AVIF, and HEIC images to target sizes with side-by-side preview.',
  },

  // SEO & Text (5)
  'qr-generator': {
    shortName: 'QR Code Generator',
    summary: 'Create static, non-expiring QR codes for URLs, Wi-Fi, and vCards with SVG and A4 PDF export.',
  },
  'llms-txt-generator': {
    shortName: 'llms.txt & AI Robots Studio',
    summary: 'Validate live /llms.txt files, build llms-full.txt, and configure robots.txt for 45 AI crawlers.',
  },
  'text-analyzer': {
    shortName: 'Word Counter & Readability',
    summary: 'Measure word count, reading time, readability grades, keyword density, and writing clarity.',
  },
  'text-case-converter': {
    shortName: 'Text Case Converter',
    summary: 'Convert text across 15 editorial and developer cases including Title Case, camelCase, and snake_case.',
  },
  'meta-generator': {
    shortName: 'Meta Tags & SEO Auditor',
    summary: 'Generate Open Graph, Twitter, and Next.js metadata tags or audit a live public URL.',
  },
};

export function getToolShortName(tool: Pick<Tool, 'slug' | 'name' | 'shortName'>): string {
  return tool.shortName || TOOL_PRESENTATION[tool.slug]?.shortName || tool.name;
}

export function getToolSummary(tool: Pick<Tool, 'slug' | 'description' | 'summary'>): string {
  return tool.summary || TOOL_PRESENTATION[tool.slug]?.summary || tool.description;
}

export function isHybridTool(tool: { slug: string; processingMode?: Tool['processingMode'] }): boolean {
  return tool.processingMode === 'hybrid';
}
