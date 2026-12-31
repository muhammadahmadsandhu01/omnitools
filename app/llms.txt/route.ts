import { SITE_URL } from '@/config/site';
import { categories, tools } from '@/config/toolsData';
import { isHybridTool } from '@/config/toolPresentation';

const COUNTRY_SLUGS = [
  { slug: 'united-states', name: 'United States (IRS Federal, FICA & 50-State Payroll)' },
  { slug: 'united-kingdom', name: 'United Kingdom (HMRC PAYE, Personal Allowance Taper & Class 1 NI)' },
  { slug: 'germany', name: 'Germany (BMF EStG, Steuerklasse I\u2013VI, Soli & Sozialversicherung)' },
  { slug: 'india', name: 'India (CBDT Section 115BAC New & Old Tax Regimes + Section 87A Rebate)' },
  { slug: 'pakistan', name: 'Pakistan (FBR Salaried Income Tax Slabs & EOBI Contributions)' },
  { slug: 'canada', name: 'Canada (CRA Federal Tax, BPA, CPP, EI & Provincial Benchmarks)' },
  { slug: 'australia', name: 'Australia (ATO Stage 3 Tax Brackets, LITO, Medicare & Super Guarantee)' },
  { slug: 'singapore', name: 'Singapore (IRAS Progressive Tax & CPF Ordinary Wage Ceilings)' },
  { slug: 'united-arab-emirates', name: 'United Arab Emirates (0% PIT, GPSSA Nationals & Expat Gratuity)' },
  { slug: 'saudi-arabia', name: 'Saudi Arabia (0% PIT, GOSI Nationals & SANED Unemployment)' },
  { slug: 'france', name: 'France (DGFiP Bar\u00e8me Progressif IR & URSSAF Social Charges)' },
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
  const publishedTools = tools.filter((t) => t.status === 'published' && !t.hidden);
  const networkTools = publishedTools.filter((t) => isHybridTool(t));
  const localCount = publishedTools.length - networkTools.length;
  const totalCount = publishedTools.length + COUNTRY_SLUGS.length;

  let markdown = '# KivaroTools \u2014 Browser-Local Web Utilities\n\n';
  markdown += `> KivaroTools (${SITE_URL}) provides ${publishedTools.length} free browser tools and ${COUNTRY_SLUGS.length} country salary calculators (${totalCount} utilities total) with no account required. ${localCount} tools run entirely in the browser with no file uploads, while ${networkTools.length} tools marked "Uses network" contact a server only for live market quotes, public URL inspection, or an optional 5-character SHA-1 password breach check.\n\n`;

  markdown += '## Architecture & Data Handling\n\n';
  markdown += `- **Browser-Local Processing (${localCount} tools):** File conversions, PDF merging/compression/redaction/visual signing/Bates stamping, SQLite/DuckDB/Parquet inspection, code formatting, and financial calculators run in browser memory without uploading user files.\n`;
  markdown += `- **Network Lookups (${networkTools.length} tools):** Precious Metals Calculator and Currency & Crypto FX fetch live market quotes; llms.txt & AI Robots Studio and Meta Tags & SEO Auditor inspect a public URL only when submitted; Password & Secret Generator offers an optional Have I Been Pwned k-anonymity 5-character SHA-1 prefix check.\n`;
  markdown += `- **Analytics & Ads:** Standard web analytics and Google AdSense ads load on the site. See ${SITE_URL}/privacy for full disclosures and DevTools verification steps.\n\n`;

  for (const cat of categories.filter((c) => !c.hidden)) {
    markdown += `## ${cat.name} (${SITE_URL}/${cat.id})\n\n`;
    const catTools = publishedTools.filter((t) => t.categoryId === cat.id);
    for (const tool of catTools) {
      const netTag = isHybridTool(tool) ? ' [Uses network]' : '';
      markdown += `- [${tool.name}](${SITE_URL}/${tool.categoryId}/${tool.slug})${netTag}: ${tool.description}\n`;
    }
    markdown += '\n';
  }

  markdown += `## ${COUNTRY_SLUGS.length} Country Salary & Take-Home Pay Calculators (${SITE_URL}/finance/salary-calculator)\n\n`;
  for (const c of COUNTRY_SLUGS) {
    markdown += `- [${c.name}](${SITE_URL}/finance/salary-calculator/${c.slug})\n`;
  }

  markdown += '\n## Company & Legal Documentation\n\n';
  markdown += `- [About KivaroTools](${SITE_URL}/about)\n`;
  markdown += `- [Contact & Support](${SITE_URL}/contact)\n`;
  markdown += `- [Privacy Policy](${SITE_URL}/privacy)\n`;
  markdown += `- [Terms of Service](${SITE_URL}/terms)\n`;
  markdown += `- [XML Sitemap](${SITE_URL}/sitemap.xml)\n`;

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'X-Robots-Tag': 'noindex',
    },
  });
}
