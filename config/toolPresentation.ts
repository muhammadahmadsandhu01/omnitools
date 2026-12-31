import type { Tool } from '@/config/toolsData';

export interface ToolPresentation {
  shortName: string;
  summary: string;
}

/**
 * Concise display labels and short 1-sentence summaries shown in full on cards
 * without truncation. Full SEO names and descriptions remain in config/toolsData.ts.
 */
export const TOOL_PRESENTATION: Record<string, ToolPresentation> = {
  // Finance (12)
  'precious-metals': {
    shortName: 'Precious Metals Calculator',
    summary: 'Estimate gold, silver, and platinum melt value from live spot quotes.',
  },
  'saas-burn-rate-calculator': {
    shortName: 'SaaS Burn & Dilution',
    summary: 'Model monthly burn, runway, and SAFE or priced-round equity dilution.',
  },
  'contractor-vs-employee-calculator': {
    shortName: 'Contractor vs. Employee',
    summary: 'Compare W-2, 1099, S-Corp, IR35, and T4 take-home pay after taxes.',
  },
  'mortgage-calculator': {
    shortName: 'Mortgage Calculator',
    summary: 'Calculate monthly PITI payments, PMI drop-off, and extra payments.',
  },
  'invoice-generator': {
    shortName: 'PDF Invoice Generator',
    summary: 'Create print-ready A4 PDF invoices with taxes, discounts, and no watermark.',
  },
  'emi-calculator': {
    shortName: 'Loan EMI Calculator',
    summary: 'Compute monthly loan EMIs, total interest, and prepayment savings.',
  },
  'sa-provisional-tax-calculator': {
    shortName: 'SA Provisional Tax (IRP6)',
    summary: 'Estimate South African SARS IRP6 provisional tax, rebates, and credits.',
  },
  'compound-interest': {
    shortName: 'Compound Interest',
    summary: 'Project wealth growth and retirement drawdowns with inflation.',
  },
  'take-home-pay-calculator': {
    shortName: 'Take-Home Pay (249 Countries)',
    summary: 'Estimate net pay across 249 jurisdictions with custom tax brackets.',
  },
  'sip-calculator': {
    shortName: 'SIP & Mutual Fund',
    summary: 'Forecast SIP returns with annual step-ups, fees, and Monte Carlo ranges.',
  },
  'salary-calculator': {
    shortName: 'Global Salary Calculator',
    summary: 'Calculate statutory take-home pay and tax breakdowns across 22 countries.',
  },
  'crypto-converter': {
    shortName: 'Currency & Crypto FX',
    summary: 'Convert fiat and crypto with live rates and bank spread comparisons.',
  },

  // Developer (13)
  'json-formatter': {
    shortName: 'JSON Formatter & Tree',
    summary: 'Format, validate, minify, and inspect large JSON files in a tree view.',
  },
  'sqlite-viewer': {
    shortName: 'SQLite & DuckDB Studio',
    summary: 'Query SQLite and DuckDB files, inspect schemas, and export tables.',
  },
  'openapi-to-typescript': {
    shortName: 'OpenAPI to TS & Zod',
    summary: 'Generate TypeScript types, Zod schemas, and mocks from OpenAPI specs.',
  },
  'jwt-debugger': {
    shortName: 'JWT, PASETO & SAML Debugger',
    summary: 'Decode and lint JWT, PASETO, and SAML 2.0 tokens in your browser.',
  },
  'cron-expression-generator': {
    shortName: 'Cron Expression Studio',
    summary: 'Build, validate, and simulate POSIX, Quartz, AWS, and Kubernetes cron.',
  },
  'svg-optimizer': {
    shortName: 'SVG Optimizer',
    summary: 'Clean editor metadata and minify SVG markup with live preview.',
  },
  'password-generator': {
    shortName: 'Password & Secret Generator',
    summary: 'Generate passwords, passphrases, API keys, and optional breach checks.',
  },
  'har-analyzer': {
    shortName: 'HAR Analyzer & Sanitizer',
    summary: 'Inspect network waterfalls and strip tokens, cookies, and PII from HAR files.',
  },
  'json-converter': {
    shortName: 'JSON to CSV / Excel / YAML',
    summary: 'Convert nested JSON arrays into CSV, Excel, YAML, XML, or JSONL.',
  },
  'base64-encoder': {
    shortName: 'Base64 Encoder & Decoder',
    summary: 'Encode and decode UTF-8 text, Base64URL strings, Data URIs, and files.',
  },
  'sql-formatter': {
    shortName: 'SQL Formatter & Linter',
    summary: 'Format, lint, and inspect SQL queries across 19 database dialects.',
  },
  'regex-tester': {
    shortName: 'Regex Tester & Debugger',
    summary: 'Test regular expressions with live matches, AST notes, and code output.',
  },
  'parquet-viewer': {
    shortName: 'Parquet, Avro & Feather',
    summary: 'Inspect columnar schemas and row groups, then export to CSV or Excel.',
  },

  // Document / PDF (11)
  'pdf-merge-split': {
    shortName: 'PDF Merge & Split',
    summary: 'Combine up to 50 PDFs, reorder pages, or extract ranges into a ZIP.',
  },
  'pdf-signer-bates-stamper': {
    shortName: 'PDF Sign, Watermark & Bates',
    summary: 'Add signatures, tiled watermarks, and sequential Bates stamps.',
  },
  'pdf-scrubber': {
    shortName: 'PDF PII Scrubber',
    summary: 'Excise card numbers, IBANs, SSNs, and hidden metadata from PDFs.',
  },
  'image-to-pdf': {
    shortName: 'Image to PDF',
    summary: 'Combine JPG, PNG, WebP, HEIC, or SVG images into print-ready PDFs.',
  },
  'pdf-to-word': {
    shortName: 'PDF to Word (.DOCX)',
    summary: 'Convert PDFs into editable Word, Markdown, or plain text files.',
  },
  'word-to-pdf': {
    shortName: 'Word to PDF',
    summary: 'Convert .docx, Markdown, and plain text into searchable PDFs.',
  },
  'pdf-to-excel': {
    shortName: 'PDF to Excel & CSV',
    summary: 'Extract PDF tables into multi-sheet Excel (.xlsx), CSV, or JSON.',
  },
  'excel-to-pdf': {
    shortName: 'Excel to PDF',
    summary: 'Turn .xlsx and CSV spreadsheets into auto-fitted PDF tables.',
  },
  'pdf-to-ppt': {
    shortName: 'PDF to PowerPoint',
    summary: 'Convert PDF pages into 16:9 or 4:3 PowerPoint (.pptx) slide decks.',
  },
  'pdf-to-jpg': {
    shortName: 'PDF to JPG, PNG & WebP',
    summary: 'Render PDF pages as JPG, PNG, or WebP images up to 600 DPI.',
  },
  'compress-pdf': {
    shortName: 'Compress PDF',
    summary: 'Shrink PDFs to target KB presets locally without growing small files.',
  },

  // Media (3)
  'heic-to-jpg': {
    shortName: 'HEIC & AVIF Converter',
    summary: 'Convert HEIC and AVIF photos to JPG, PNG, WebP, or PDF and strip EXIF.',
  },
  'webp-to-jpg-png': {
    shortName: 'WebP to JPG & PNG',
    summary: 'Batch-convert WebP images to JPG or PNG with custom background fill.',
  },
  'image-compressor': {
    shortName: 'Image Compressor',
    summary: 'Compress JPG, PNG, WebP, AVIF, and HEIC photos to exact target KB.',
  },

  // SEO & Text (5)
  'qr-generator': {
    shortName: 'QR Code Generator',
    summary: 'Create static QR codes for URLs, Wi-Fi, and vCards in SVG or PDF.',
  },
  'llms-txt-generator': {
    shortName: 'llms.txt & AI Robots Studio',
    summary: 'Validate live /llms.txt files and build AI crawler robots.txt rules.',
  },
  'text-analyzer': {
    shortName: 'Word Counter & Readability',
    summary: 'Check word count, readability scores, keyword density, and grammar.',
  },
  'text-case-converter': {
    shortName: 'Text Case Converter',
    summary: 'Convert text across 15 editorial and developer identifier cases.',
  },
  'meta-generator': {
    shortName: 'Meta Tags & SEO Auditor',
    summary: 'Build Open Graph and Next.js metadata or inspect a live public URL.',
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
