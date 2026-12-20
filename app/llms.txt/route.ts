import { SITE_URL } from '@/config/site';
import { categories, tools } from '@/config/toolsData';

const COUNTRY_SLUGS = [
  { slug: 'united-states', name: 'United States (IRS Federal, FICA & 50-State Payroll)' },
  { slug: 'united-kingdom', name: 'United Kingdom (HMRC PAYE, Personal Allowance Taper & Class 1 NI)' },
  { slug: 'germany', name: 'Germany (BMF EStG, Steuerklasse I–VI, Soli & Sozialversicherung)' },
  { slug: 'india', name: 'India (CBDT Section 115BAC New & Old Tax Regimes + Section 87A Rebate)' },
  { slug: 'pakistan', name: 'Pakistan (FBR Salaried Income Tax Slabs & EOBI Contributions)' },
  { slug: 'canada', name: 'Canada (CRA Federal Tax, BPA, CPP, EI & Provincial Benchmarks)' },
  { slug: 'australia', name: 'Australia (ATO Stage 3 Tax Brackets, LITO, Medicare & Super Guarantee)' },
  { slug: 'singapore', name: 'Singapore (IRAS Progressive Tax & CPF Ordinary Wage Ceilings)' },
  { slug: 'united-arab-emirates', name: 'United Arab Emirates (0% PIT, GPSSA Nationals & Expat Gratuity)' },
  { slug: 'saudi-arabia', name: 'Saudi Arabia (0% PIT, GOSI Nationals & SANED Unemployment)' },
  { slug: 'france', name: 'France (DGFiP Barème Progressif IR & URSSAF Social Charges)' },
  { slug: 'japan', name: 'Japan (NTA Shotokuzei, Juminzei Resident Tax & Shakai Hoken)' },
  { slug: 'switzerland', name: 'Switzerland (ESTV Direct Federal Tax, Cantonal Benchmarks & AHV/ALV/BVG)' },
  { slug: 'netherlands', name: 'Netherlands (Belastingdienst Box 1, AHK, Arbeidskorting & 30% Ruling)' },
  { slug: 'ireland', name: 'Ireland (Revenue PAYE, Universal Social Charge USC & PRSI Class A)' },
  { slug: 'new-zealand', name: 'New Zealand (IRD PAYE Brackets, ACC Earners Levy & KiwiSaver)' },
  { slug: 'spain', name: 'Spain (AEAT Dual State/Autonomous IRPF & Seguridad Social)' },
  { slug: 'italy', name: 'Italy (Agenzia delle Entrate 3-Bracket IRPEF, Addizionali & INPS)' },
  { slug: 'south-africa', name: 'South Africa (SARS Progressive PAYE, Primary Rebate & UIF)' },
  { slug: 'brazil', name: 'Brazil (Receita Federal IRPF, Progressive CLT INSS & FGTS)' },
  { slug: 'mexico', name: 'Mexico (SAT Art. 152 Annual ISR Tariff & IMSS Cuotas)' },
  { slug: 'south-korea', name: 'South Korea (NTS Progressive Income Tax & 4 Major Social Insurances)' },
];

export async function GET() {
  const publishedCount = tools.filter((t) => t.status === 'published' && !t.hidden).length;
  const totalCount = publishedCount + COUNTRY_SLUGS.length;

  let markdown = `# KivaroTools — Browser-Local Web Utilities

`;
  markdown += `> Powerful Tools. Private by Design. KivaroTools (${SITE_URL}) provides ${publishedCount} free online tools and ${COUNTRY_SLUGS.length} statutory country salary calculators (${totalCount} total specialized utilities). File conversions, binary database inspections, cryptographic token debugging, PDF redaction/signing/Bates stamping, code formatting, and financial calculations execute locally in the user's browser with no registration walls; a few optional URL-inspection tools send only the public URL you enter.

`;

  markdown += `## Core Architecture & Privacy Guarantees

`;
  markdown += `- **Browser-Local Processing:** Built on Web Workers, Web Cryptography API, HTML5 Canvas, OffscreenCanvas, and WebAssembly so file processing and calculations run locally in client memory.
`;
  markdown += `- **Minimal Data Handling:** Uploaded files (PDF contracts, bank statements, SQLite/DuckDB databases, Apache Parquet/Avro/Feather files, HAR network captures, JWT/PASETO/SAML tokens, OpenAPI specs, HEIC/AVIF photos, Word/Excel/PowerPoint OpenXML archives, and salary figures) stay on your device. Optional URL-lookup tools fetch only the public URL you submit and never store page content.
`;
  markdown += `- **Deterministic & Standards-Compliant:** Implements ISO 32000-1 PDF 1.7 (/Type /Sig /ByteRange & 12-surface Deep CDR redaction), ECMA-376 OpenXML (.docx, .xlsx, .pptx), RFC 8259 (JSON), RFC 7519/7516/9901 (JWT/JWE/SD-JWT), OASIS SAML 2.0, PASETO v1–v4, SQLite 3 B-Tree, Apache Parquet/Avro/Arrow IPC, RFC 4180 (CSV with CWE-1236 formula injection defense), ISO 4217 (160+ currencies), and 2026–2027 statutory tax schedules.

`;

  for (const cat of categories.filter((c) => !c.hidden)) {
    markdown += `## ${cat.name} (${SITE_URL}/${cat.id})

`;
    const catTools = tools.filter((t) => t.categoryId === cat.id && t.status === 'published' && !t.hidden);
    for (const tool of catTools) {
      const topKws = tool.keywords && tool.keywords.length > 0 ? ` (Keywords: ${tool.keywords.slice(0, 6).join(', ')})` : '';
      markdown += `- [${tool.name}](${SITE_URL}/${tool.categoryId}/${tool.slug}): ${tool.description}${topKws}
`;
    }
    markdown += `
`;
  }

  markdown += `## 22 Statutory Country Salary & Take-Home Pay Calculators (${SITE_URL}/finance/salary-calculator)

`;
  for (const c of COUNTRY_SLUGS) {
    markdown += `- [${c.name}](${SITE_URL}/finance/salary-calculator/${c.slug})
`;
  }

  markdown += `
## Company & Legal Documentation

`;
  markdown += `- [About KivaroTools](${SITE_URL}/about)
`;
  markdown += `- [Contact & Support](${SITE_URL}/contact)
`;
  markdown += `- [Privacy Policy](${SITE_URL}/privacy)
`;
  markdown += `- [Terms of Service](${SITE_URL}/terms)
`;
  markdown += `- [XML Sitemap](${SITE_URL}/sitemap.xml)
`;

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'X-Robots-Tag': 'noindex',
    },
  });
}