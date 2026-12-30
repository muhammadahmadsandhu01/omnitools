import { getPublicTools } from '@/config/toolsData';
import { getToolShortName, isHybridTool } from '@/config/toolPresentation';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';

export interface HomeFaqItem {
  question: string;
  answer: string;
}

const publishedTools = getPublicTools();
const networkTools = publishedTools.filter((tool) => isHybridTool(tool));
const localToolCount = publishedTools.length - networkTools.length;
const networkNames = networkTools.map((tool) => getToolShortName(tool)).join(', ');

export const HOME_FAQS: HomeFaqItem[] = [
  {
    question: 'Are KivaroTools utilities free to use without creating an account?',
    answer: `Yes. All ${publishedTools.length} utilities and ${SALARY_COUNTRIES.length} country salary calculators are free to use in your browser with no account registration, no subscription tiers, and no watermarks on exported files.`,
  },
  {
    question: 'Which tools run locally in my browser, and which ones use the network?',
    answer: `${localToolCount} of ${publishedTools.length} tools run entirely in your browser memory without uploading files. ${networkTools.length} tools marked "Uses network" (${networkNames}) send only the query, public URL, or 5-character SHA-1 breach-check prefix needed for their lookup. The site also loads web analytics and Google AdSense ads.`,
  },
  {
    question: 'What file size limits apply to browser-based tools?',
    answer:
      'Because file processing runs locally in browser RAM, practical limits depend on your device memory and the specific tool (for example, up to 25 MB for JSON formatting, 50 MB for JSON-to-Excel conversion, and multi-file PDF or image batches on desktop hardware).',
  },
  {
    question: 'Are financial and salary tax calculator results binding advice?',
    answer: `No. All financial calculators and the ${SALARY_COUNTRIES.length} country salary models are deterministic estimates for planning and educational use. Verify binding loan terms, tax filings, and financial decisions with a qualified professional.`,
  },
];
