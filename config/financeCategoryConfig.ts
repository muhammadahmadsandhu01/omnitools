import { tools, type Tool } from '@/config/toolsData';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';

export interface FinanceSubtopicGroup {
  id: string;
  label: string;
  heading: string;
  description: string;
  slugs: readonly string[];
}

export interface FinanceFaqItem {
  question: string;
  answer: string;
}

export interface FinanceArchitecturePillar {
  step: string;
  title: string;
  detail: string;
}

export const FINANCE_LIVE_API_SLUGS = new Set<string>([
  'precious-metals',
  'crypto-converter',
]);

export function getPublishedFinanceTools(): Tool[] {
  return tools.filter(
    (tool) =>
      tool.categoryId === 'finance' &&
      tool.status === 'published' &&
      !tool.hidden
  );
}

export const FINANCE_SUBTOPIC_GROUPS: readonly FinanceSubtopicGroup[] = [
  {
    id: 'loans-mortgages',
    label: 'Loans & Mortgages',
    heading: 'Loans & Mortgages',
    description: 'Mortgage PITI/PMI schedules and loan EMI calculators.',
    slugs: ['mortgage-calculator', 'emi-calculator'],
  },
  {
    id: 'salary-payroll-tax',
    label: 'Salary & Tax',
    heading: 'Salary & Tax',
    description: `Take-home pay across ${SALARY_COUNTRIES.length} countries, contractor vs. employee, and provisional tax.`,
    slugs: [
      'salary-calculator',
      'take-home-pay-calculator',
      'contractor-vs-employee-calculator',
      'sa-provisional-tax-calculator',
    ],
  },
  {
    id: 'investing-wealth',
    label: 'Investing & Planning',
    heading: 'Investing & Compound Growth',
    description: 'Compound interest, drawdown planning, and mutual fund SIPs.',
    slugs: ['compound-interest', 'sip-calculator'],
  },
  {
    id: 'startup-business-invoicing',
    label: 'Business & Invoicing',
    heading: 'Startup & Invoicing',
    description: 'SaaS runway, SAFE dilution, and watermark-free PDF invoices.',
    slugs: ['saas-burn-rate-calculator', 'invoice-generator'],
  },
  {
    id: 'metals-currency-fx',
    label: 'Metals & FX',
    heading: 'Metals & Currency FX',
    description: 'Precious metals melt values and live currency/crypto conversion.',
    slugs: ['precious-metals', 'crypto-converter'],
  },
] as const;

export const FINANCE_TOOL_SPECS: Record<string, string> = {};

export function resolveFinanceToolGroups(financeTools: Tool[]) {
  const bySlug = new Map(financeTools.map((tool) => [tool.slug, tool]));
  const assignedSlugs = new Set<string>();

  const groups = FINANCE_SUBTOPIC_GROUPS.map((group) => {
    const resolvedTools = group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((tool): tool is Tool => Boolean(tool));
    resolvedTools.forEach((tool) => assignedSlugs.add(tool.slug));
    return { ...group, tools: resolvedTools };
  }).filter((group) => group.tools.length > 0);

  const unassigned = financeTools.filter((t) => !assignedSlugs.has(t.slug));
  if (unassigned.length > 0) {
    groups.push({
      id: 'additional-finance-tools',
      label: 'More Finance Tools',
      heading: 'Additional Finance Tools',
      description: 'Recently published financial calculators.',
      slugs: unassigned.map((t) => t.slug),
      tools: unassigned,
    });
  }
  return groups;
}

export function getFinanceCategoryStats(
  financeTools: Tool[] = getPublishedFinanceTools()
) {
  const totalTools = financeTools.length;
  const liveApiTools = financeTools.filter((t) => t.processingMode === 'hybrid').length;
  const localTools = totalTools - liveApiTools;
  const countryCount = SALARY_COUNTRIES.length;
  const groupCount = resolveFinanceToolGroups(financeTools).length;
  return { totalTools, localTools, liveApiTools, countryCount, groupCount };
}

export function getFinanceCategorySeo(
  financeTools: Tool[] = getPublishedFinanceTools()
) {
  const { totalTools, countryCount } = getFinanceCategoryStats(financeTools);
  return {
    seoTitle: 'Free Online Financial Calculators',
    seoDescription: `Use ${totalTools} free financial calculators and ${countryCount} country salary tax models in your browser with no signup.`,
    h1Primary: 'Finance & Tax Calculators',
    h1Accent: '',
    heroLead: `${totalTools} financial calculators and ${countryCount} statutory country salary models for loans, taxes, investing, invoicing, and live FX.`,
    keywords: [
      'free financial calculators',
      'salary and tax calculators',
      'mortgage and loan calculators',
    ],
  } as const;
}

export function getFinanceArchitecturePillars(): readonly FinanceArchitecturePillar[] {
  return [];
}

export function getFinanceCategoryFaqs(
  financeTools: Tool[] = getPublishedFinanceTools()
): readonly FinanceFaqItem[] {
  const { totalTools, localTools, liveApiTools, countryCount } =
    getFinanceCategoryStats(financeTools);

  return [
    {
      question: 'Are these financial calculators free with no signup?',
      answer: `Yes. All ${totalTools} calculators and ${countryCount} country salary models are free to use with no account required and no watermarks on exported CSV or PDF files.`,
    },
    {
      question: 'Are my financial numbers sent to a server?',
      answer: `No. ${localTools} of ${totalTools} finance tools run entirely in your browser. The ${liveApiTools} tools marked Uses network (Precious Metals and Currency & Crypto FX) fetch public market rates only; your entered amounts stay local.`,
    },
    {
      question: 'Are calculator results official financial or tax advice?',
      answer:
        'No. All outputs are deterministic estimates for planning and comparison. Verify binding loan terms, tax filings, and financial decisions with a qualified professional.',
    },
    {
      question: 'Will using these calculators affect my credit score?',
      answer:
        'No. Modeling mortgages, loan EMIs, or salary scenarios runs locally in your browser and never triggers a credit inquiry.',
    },
  ] as const;
}

export const FINANCE_CATEGORY_SEO = getFinanceCategorySeo();
export const FINANCE_ARCHITECTURE_PILLARS = getFinanceArchitecturePillars();
export const FINANCE_CATEGORY_FAQS = getFinanceCategoryFaqs();
