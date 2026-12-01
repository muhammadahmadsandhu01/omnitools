import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';
import AdUnit from '@/components/ads/AdUnit';
import { SITE_URL, DEFAULT_OG_IMAGE } from '@/config/site';
import SchemaMarkup from '@/components/SchemaMarkup';

// 22 Country Calculators
import PakistanSalaryCalculator from '@/components/tools/salary/PakistanSalaryCalculator';
import UnitedStatesSalaryCalculator from '@/components/tools/salary/UnitedStatesSalaryCalculator';
import UnitedKingdomSalaryCalculator from '@/components/tools/salary/UnitedKingdomSalaryCalculator';
import GermanySalaryCalculator from '@/components/tools/salary/GermanySalaryCalculator';
import IndiaSalaryCalculator from '@/components/tools/salary/IndiaSalaryCalculator';
import CanadaSalaryCalculator from '@/components/tools/salary/CanadaSalaryCalculator';
import AustraliaSalaryCalculator from '@/components/tools/salary/AustraliaSalaryCalculator';
import SingaporeSalaryCalculator from '@/components/tools/salary/SingaporeSalaryCalculator';
import UnitedArabEmiratesSalaryCalculator from '@/components/tools/salary/UnitedArabEmiratesSalaryCalculator';
import SaudiArabiaSalaryCalculator from '@/components/tools/salary/SaudiArabiaSalaryCalculator';
import FranceSalaryCalculator from '@/components/tools/salary/FranceSalaryCalculator';
import JapanSalaryCalculator from '@/components/tools/salary/JapanSalaryCalculator';
import SwitzerlandSalaryCalculator from '@/components/tools/salary/SwitzerlandSalaryCalculator';
import NetherlandsSalaryCalculator from '@/components/tools/salary/NetherlandsSalaryCalculator';
import IrelandSalaryCalculator from '@/components/tools/salary/IrelandSalaryCalculator';
import NewZealandSalaryCalculator from '@/components/tools/salary/NewZealandSalaryCalculator';
import SpainSalaryCalculator from '@/components/tools/salary/SpainSalaryCalculator';
import ItalySalaryCalculator from '@/components/tools/salary/ItalySalaryCalculator';
import SouthAfricaSalaryCalculator from '@/components/tools/salary/SouthAfricaSalaryCalculator';
import BrazilSalaryCalculator from '@/components/tools/salary/BrazilSalaryCalculator';
import MexicoSalaryCalculator from '@/components/tools/salary/MexicoSalaryCalculator';
import SouthKoreaSalaryCalculator from '@/components/tools/salary/SouthKoreaSalaryCalculator';

// 22 Country SEO Companions
import PakistanSalaryCalculatorSeo from '@/components/seo/salary/PakistanSalaryCalculatorSeo';
import UnitedStatesSalaryCalculatorSeo from '@/components/seo/salary/UnitedStatesSalaryCalculatorSeo';
import UnitedKingdomSalaryCalculatorSeo from '@/components/seo/salary/UnitedKingdomSalaryCalculatorSeo';
import GermanySalaryCalculatorSeo from '@/components/seo/salary/GermanySalaryCalculatorSeo';
import IndiaSalaryCalculatorSeo from '@/components/seo/salary/IndiaSalaryCalculatorSeo';
import CanadaSalaryCalculatorSeo from '@/components/seo/salary/CanadaSalaryCalculatorSeo';
import AustraliaSalaryCalculatorSeo from '@/components/seo/salary/AustraliaSalaryCalculatorSeo';
import SingaporeSalaryCalculatorSeo from '@/components/seo/salary/SingaporeSalaryCalculatorSeo';
import UnitedArabEmiratesSalaryCalculatorSeo from '@/components/seo/salary/UnitedArabEmiratesSalaryCalculatorSeo';
import SaudiArabiaSalaryCalculatorSeo from '@/components/seo/salary/SaudiArabiaSalaryCalculatorSeo';
import FranceSalaryCalculatorSeo from '@/components/seo/salary/FranceSalaryCalculatorSeo';
import JapanSalaryCalculatorSeo from '@/components/seo/salary/JapanSalaryCalculatorSeo';
import SwitzerlandSalaryCalculatorSeo from '@/components/seo/salary/SwitzerlandSalaryCalculatorSeo';
import NetherlandsSalaryCalculatorSeo from '@/components/seo/salary/NetherlandsSalaryCalculatorSeo';
import IrelandSalaryCalculatorSeo from '@/components/seo/salary/IrelandSalaryCalculatorSeo';
import NewZealandSalaryCalculatorSeo from '@/components/seo/salary/NewZealandSalaryCalculatorSeo';
import SpainSalaryCalculatorSeo from '@/components/seo/salary/SpainSalaryCalculatorSeo';
import ItalySalaryCalculatorSeo from '@/components/seo/salary/ItalySalaryCalculatorSeo';
import SouthAfricaSalaryCalculatorSeo from '@/components/seo/salary/SouthAfricaSalaryCalculatorSeo';
import BrazilSalaryCalculatorSeo from '@/components/seo/salary/BrazilSalaryCalculatorSeo';
import MexicoSalaryCalculatorSeo from '@/components/seo/salary/MexicoSalaryCalculatorSeo';
import SouthKoreaSalaryCalculatorSeo from '@/components/seo/salary/SouthKoreaSalaryCalculatorSeo';

export interface CountryMetadata {
  code: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  defaultTaxYear: string;
  rulesetId: string;
  sourceAuthority: string;
}

export const COUNTRY_METADATA: Record<string, CountryMetadata> = {
  PK: {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    currency: 'PKR',
    symbol: '₨',
    defaultTaxYear: '2026-2027',
    rulesetId: 'PK-FBR-2026.3',
    sourceAuthority: 'Federal Board of Revenue (FBR) & EOBI',
  },
  US: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'USD',
    symbol: '$',
    defaultTaxYear: '2026',
    rulesetId: 'US-FED-2026.3',
    sourceAuthority: 'Internal Revenue Service (IRS), SSA & State Revenue Agencies',
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    symbol: '£',
    defaultTaxYear: '2026-2027',
    rulesetId: 'UK-HMRC-2026.2',
    sourceAuthority: 'HM Revenue & Customs (HMRC)',
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'DE-BMF-2026.2',
    sourceAuthority: 'Bundesministerium der Finanzen (BMF)',
  },
  IN: {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    currency: 'INR',
    symbol: '₹',
    defaultTaxYear: 'FY 2026-27 (AY 2027-28)',
    rulesetId: 'IN-CBDT-2026.3',
    sourceAuthority: 'Income Tax Department of India (CBDT)',
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CAD',
    symbol: '$',
    defaultTaxYear: '2026',
    rulesetId: 'CA-CRA-2026.3',
    sourceAuthority: 'Canada Revenue Agency (CRA) & Revenu Québec',
  },
  AU: {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AUD',
    symbol: '$',
    defaultTaxYear: '2026-2027',
    rulesetId: 'AU-ATO-2026.2',
    sourceAuthority: 'Australian Taxation Office (ATO)',
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    currency: 'SGD',
    symbol: '$',
    defaultTaxYear: '2026',
    rulesetId: 'SG-IRAS-2026.2',
    sourceAuthority: 'Inland Revenue Authority of Singapore (IRAS) & CPF Board',
  },
  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    currency: 'AED',
    symbol: 'AED',
    defaultTaxYear: '2026',
    rulesetId: 'AE-MOHRE-2026.1',
    sourceAuthority: 'Ministry of Human Resources & Emiratisation (MOHRE) & GPSSA',
  },
  SA: {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    currency: 'SAR',
    symbol: 'SR',
    defaultTaxYear: '2026',
    rulesetId: 'SA-GOSI-2026.1',
    sourceAuthority: 'General Organization for Social Insurance (GOSI) & ZATCA',
  },
  FR: {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'FR-DGFIP-2026.2',
    sourceAuthority: 'Direction Générale des Finances Publiques (DGFiP) & URSSAF',
  },
  JP: {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    currency: 'JPY',
    symbol: '¥',
    defaultTaxYear: '2026',
    rulesetId: 'JP-NTA-2026.2',
    sourceAuthority: 'National Tax Agency (NTA) & MHLW / Kyokai Kenpo',
  },
  CH: {
    code: 'CH',
    name: 'Switzerland',
    flag: '🇨🇭',
    currency: 'CHF',
    symbol: 'CHF',
    defaultTaxYear: '2026',
    rulesetId: 'CH-ESTV-2026.2',
    sourceAuthority: 'Federal Tax Administration (ESTV) & Federal Social Insurance Office (BSV)',
  },
  NL: {
    code: 'NL',
    name: 'Netherlands',
    flag: '🇳🇱',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'NL-BELASTING-2026.2',
    sourceAuthority: 'Belastingdienst (Tax and Customs Administration)',
  },
  IE: {
    code: 'IE',
    name: 'Ireland',
    flag: '🇮🇪',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'IE-REV-2026.2',
    sourceAuthority: 'Revenue Commissioners & Department of Social Protection',
  },
  NZ: {
    code: 'NZ',
    name: 'New Zealand',
    flag: '🇳🇿',
    currency: 'NZD',
    symbol: '$',
    defaultTaxYear: '2026-2027',
    rulesetId: 'NZ-IRD-2026.2',
    sourceAuthority: 'Inland Revenue (Te Tari Taake)',
  },
  ES: {
    code: 'ES',
    name: 'Spain',
    flag: '🇪🇸',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'ES-AEAT-2026.2',
    sourceAuthority: 'Agencia Tributaria (AEAT) & Seguridad Social',
  },
  IT: {
    code: 'IT',
    name: 'Italy',
    flag: '🇮🇹',
    currency: 'EUR',
    symbol: '€',
    defaultTaxYear: '2026',
    rulesetId: 'IT-ADE-2026.2',
    sourceAuthority: 'Agenzia delle Entrate & INPS',
  },
  ZA: {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    currency: 'ZAR',
    symbol: 'R',
    defaultTaxYear: '2026-2027',
    rulesetId: 'ZA-SARS-2027.1',
    sourceAuthority: 'South African Revenue Service (SARS)',
  },
  BR: {
    code: 'BR',
    name: 'Brazil',
    flag: '🇧🇷',
    currency: 'BRL',
    symbol: 'R$',
    defaultTaxYear: '2026',
    rulesetId: 'BR-RFB-2026.2',
    sourceAuthority: 'Receita Federal do Brasil (RFB) & Previdência Social',
  },
  MX: {
    code: 'MX',
    name: 'Mexico',
    flag: '🇲🇽',
    currency: 'MXN',
    symbol: '$',
    defaultTaxYear: '2026',
    rulesetId: 'MX-SAT-2026.2',
    sourceAuthority: 'Servicio de Administración Tributaria (SAT), IMSS & INEGI',
  },
  KR: {
    code: 'KR',
    name: 'South Korea',
    flag: '🇰🇷',
    currency: 'KRW',
    symbol: '₩',
    defaultTaxYear: '2026',
    rulesetId: 'KR-NTS-2026.2',
    sourceAuthority: 'National Tax Service (NTS), NPS & NHIS',
  },
};

interface CountryConfig {
  code: string;
  name: string;
  slug: string;
  tool: React.ComponentType;
  seo: React.ComponentType;
  meta: CountryMetadata;
}

export const COUNTRY_REGISTRY: Record<string, CountryConfig> = {
  'pakistan': {
    code: 'PK',
    name: 'Pakistan',
    slug: 'pakistan',
    tool: PakistanSalaryCalculator,
    seo: PakistanSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.PK,
  },
  'united-states': {
    code: 'US',
    name: 'United States',
    slug: 'united-states',
    tool: UnitedStatesSalaryCalculator,
    seo: UnitedStatesSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.US,
  },
  'united-kingdom': {
    code: 'GB',
    name: 'United Kingdom',
    slug: 'united-kingdom',
    tool: UnitedKingdomSalaryCalculator,
    seo: UnitedKingdomSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.GB,
  },
  'germany': {
    code: 'DE',
    name: 'Germany',
    slug: 'germany',
    tool: GermanySalaryCalculator,
    seo: GermanySalaryCalculatorSeo,
    meta: COUNTRY_METADATA.DE,
  },
  'india': {
    code: 'IN',
    name: 'India',
    slug: 'india',
    tool: IndiaSalaryCalculator,
    seo: IndiaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.IN,
  },
  'canada': {
    code: 'CA',
    name: 'Canada',
    slug: 'canada',
    tool: CanadaSalaryCalculator,
    seo: CanadaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.CA,
  },
  'australia': {
    code: 'AU',
    name: 'Australia',
    slug: 'australia',
    tool: AustraliaSalaryCalculator,
    seo: AustraliaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.AU,
  },
  'singapore': {
    code: 'SG',
    name: 'Singapore',
    slug: 'singapore',
    tool: SingaporeSalaryCalculator,
    seo: SingaporeSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.SG,
  },
  'united-arab-emirates': {
    code: 'AE',
    name: 'United Arab Emirates',
    slug: 'united-arab-emirates',
    tool: UnitedArabEmiratesSalaryCalculator,
    seo: UnitedArabEmiratesSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.AE,
  },
  'saudi-arabia': {
    code: 'SA',
    name: 'Saudi Arabia',
    slug: 'saudi-arabia',
    tool: SaudiArabiaSalaryCalculator,
    seo: SaudiArabiaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.SA,
  },
  'france': {
    code: 'FR',
    name: 'France',
    slug: 'france',
    tool: FranceSalaryCalculator,
    seo: FranceSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.FR,
  },
  'japan': {
    code: 'JP',
    name: 'Japan',
    slug: 'japan',
    tool: JapanSalaryCalculator,
    seo: JapanSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.JP,
  },
  'switzerland': {
    code: 'CH',
    name: 'Switzerland',
    slug: 'switzerland',
    tool: SwitzerlandSalaryCalculator,
    seo: SwitzerlandSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.CH,
  },
  'netherlands': {
    code: 'NL',
    name: 'Netherlands',
    slug: 'netherlands',
    tool: NetherlandsSalaryCalculator,
    seo: NetherlandsSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.NL,
  },
  'ireland': {
    code: 'IE',
    name: 'Ireland',
    slug: 'ireland',
    tool: IrelandSalaryCalculator,
    seo: IrelandSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.IE,
  },
  'new-zealand': {
    code: 'NZ',
    name: 'New Zealand',
    slug: 'new-zealand',
    tool: NewZealandSalaryCalculator,
    seo: NewZealandSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.NZ,
  },
  'spain': {
    code: 'ES',
    name: 'Spain',
    slug: 'spain',
    tool: SpainSalaryCalculator,
    seo: SpainSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.ES,
  },
  'italy': {
    code: 'IT',
    name: 'Italy',
    slug: 'italy',
    tool: ItalySalaryCalculator,
    seo: ItalySalaryCalculatorSeo,
    meta: COUNTRY_METADATA.IT,
  },
  'south-africa': {
    code: 'ZA',
    name: 'South Africa',
    slug: 'south-africa',
    tool: SouthAfricaSalaryCalculator,
    seo: SouthAfricaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.ZA,
  },
  'brazil': {
    code: 'BR',
    name: 'Brazil',
    slug: 'brazil',
    tool: BrazilSalaryCalculator,
    seo: BrazilSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.BR,
  },
  'mexico': {
    code: 'MX',
    name: 'Mexico',
    slug: 'mexico',
    tool: MexicoSalaryCalculator,
    seo: MexicoSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.MX,
  },
  'south-korea': {
    code: 'KR',
    name: 'South Korea',
    slug: 'south-korea',
    tool: SouthKoreaSalaryCalculator,
    seo: SouthKoreaSalaryCalculatorSeo,
    meta: COUNTRY_METADATA.KR,
  },
};

type PageProps = {
  params: Promise<{
    category: string;
    slug: string;
    country: string;
  }>;
};

const DEFAULT_TAX_YEARS: Record<string, string> = {
  PK: '2026-2027',
  US: '2026',
  GB: '2026-2027',
  DE: '2026',
  IN: 'FY 2025-2026 (AY 2026-2027)',
  CA: '2026',
  AU: '2026-2027',
  SG: 'YA 2026',
  AE: '2026',
  SA: '2026',
  FR: '2026',
  JP: '2026',
  CH: '2026',
  NL: '2026',
  IE: '2026',
  NZ: '2026-2027',
  ES: '2026',
  IT: '2026',
  ZA: '2026-2027',
  BR: '2026',
  MX: '2026',
  KR: '2026',
};

export function buildCountryProgrammaticKeywords(
  countryName = '',
  currency = '',
  taxYear = '',
  authority = '',
  rulesetId = ''
): string[] {
  const lower = String(countryName || '').toLowerCase();
  const curLower = String(currency || '').toLowerCase();
  const cleanAuth = String(authority || '').replace(/[()]/g, '').trim().slice(0, 18);
  return [
    `${countryName} salary calculator`,
    `${countryName} take home pay ${taxYear}`,
    `${countryName} income tax calculator`,
    `${currency} net salary calculator`,
    `${lower} income tax calculator`,
    `${lower} gross to net salary ${currency}`,
    `${lower} paycheck tax calculator`,
    `${lower} payroll cost calculator`,
    `${lower} take home pay ${taxYear}`,
    `${lower} gross to net ${curLower}`,
    `${lower} net salary after tax`,
    `${lower} monthly biweekly paycheck`,
    `${lower} employer cost ctc calculator`,
    `${lower} marginal vs effective tax`,
    `${lower} payroll ledger ${rulesetId.toLowerCase()}`,
    `${lower} salary tax ${currency} ${cleanAuth.toLowerCase()}`,
    `net take home pay in ${lower}`,
    `${lower} social security tax calculator`,
    `${lower} annual to monthly net wage`,
    `${lower} tax brackets ${taxYear}`,
    `free ${lower} salary tax calculator`,
    `${lower} expat net salary ${currency}`,
    `${lower} job offer paycheck estimator`,
    `${lower} biweekly vs monthly pay`,
    `${lower} hourly rate 2080 hours tax`,
    `${lower} income tax table csv export`,
  ];
}

export function generateStaticParams() {
  return Object.keys(COUNTRY_REGISTRY).map((country) => ({
    category: 'finance',
    slug: 'salary-calculator',
    country,
  }));
}

export const COUNTRY_SEO_META: Record<string, { title: string; description: string }> = {
  'pakistan': {
    title: 'Pakistan Salary Tax Calculator 2026–27 (FBR)',
    description: 'Calculate 2026-27 Pakistan take-home pay with Finance Act 2026 FBR slabs, 10% medical exemption, Zakat/PF, EOBI, reverse solver, and CSV export.',
  },
  'united-states': {
    title: 'US Salary Calculator 2026 — Net Pay, FICA & State',
    description: 'Calculate 2026 US take-home pay across 50 states + DC with IRS brackets, $184,500 Social Security cap, 401(k)/HSA, reverse solver, and CSV export.',
  },
  'united-kingdom': {
    title: 'UK Salary Calculator 2026/27',
    description: 'Calculate 2026/27 UK take-home pay, reverse net-to-gross salary, 15% Employer NI (>£5k), Scottish bands, Student Loans, and £100k taper. CSV export.',
  },
  'germany': {
    title: 'Germany Salary Calculator 2026',
    description: 'Calculate 2026 Germany net salary (Brutto-Netto), reverse net-to-gross pay, Steuerklasse I–VI, 2026 BBG caps, employer cost & CSV export. Free.',
  },
  'india': {
    title: 'India Salary Calculator FY 2026-27',
    description: 'Calculate India FY 2026-27 net salary under New vs Old Tax Regime, ₹12.75L zero-tax rebate, and reverse in-hand-to-gross pay with instant CSV export.',
  },
  'canada': {
    title: 'Canada Net to Gross & Salary Calculator 2026',
    description: 'Calculate 2026 Canada take-home pay & reverse net-to-gross salary across all 13 provinces with CRA 14% tax brackets, CPP2 ($85k), EI, QPP, QPIP & CSV.',
  },
  'australia': {
    title: 'Australia Salary Calculator 2026–27',
    description: 'Calculate 2026-27 Australian take-home pay, ATO income tax, LITO, 2% Medicare levy, and 12% super. Includes net-to-gross solver and CSV export.',
  },
  'singapore': {
    title: 'Singapore Salary & CPF Calculator 2026 (SGD)',
    description: 'Calculate 2026 Singapore net take-home pay, IRAS income tax, S$8,000 CPF ceiling, employer CPF cost, SRS relief & 6 pay periods with CSV export.',
  },
  'united-arab-emirates': {
    title: 'UAE & Dubai Salary Calculator 2026',
    description: 'Calculate 2026 UAE and Dubai net take-home pay in AED with 0% income tax, GPSSA pension toggle, 9 pay periods, reverse solver, and CSV export.',
  },
  'saudi-arabia': {
    title: 'Saudi Arabia Salary & GOSI Calculator 2026',
    description: 'Calculate 2026 Saudi Arabia net salary, GOSI deductions, employer cost & reverse net-to-gross pay for expats and Saudi nationals. Free CSV export.',
  },
  'france': {
    title: 'France Salary Calculator 2026 (Brut to Net)',
    description: 'Calculate 2026 France net salary (Brut en Net), DGFiP income tax, 10% abattement, URSSAF charges, PER relief, employer cost & reverse net-to-gross.',
  },
  'japan': {
    title: 'Japan Salary Calculator 2026 (JPY)',
    description: 'Calculate 2026 Japan net take-home pay (Tedori), NTA income tax, 10% resident tax, Shakai Hoken, employer cost, iDeCo & 6 pay periods with CSV.',
  },
  'switzerland': {
    title: 'Switzerland Salary Calculator 2026',
    description: 'Calculate 2026 Swiss net salary, reverse net-to-gross, and employer cost in CHF across 7 cantons (Zurich, Zug, Geneva) with AHV/BVG & CSV export.',
  },
  'netherlands': {
    title: 'Netherlands Salary Calculator 2026',
    description: 'Calculate 2026 Netherlands net salary with Box 1 tax, 30% ruling, pre-tax pension (pensioenpremie), reverse net-to-gross, employer cost, and CSV.',
  },
  'ireland': {
    title: 'Ireland Salary Calculator 2026 (EUR)',
    description: 'Calculate 2026 Ireland net salary in EUR with PAYE, USC (€28,700 band), Oct 2026 PRSI (4.35% / 11.4%), reverse net-to-gross solver, employer cost & CSV.',
  },
  'new-zealand': {
    title: 'NZ PAYE Salary Calculator 2026/27',
    description: 'Calculate New Zealand 2026/27 take-home pay in NZD with IRD PAYE brackets, 1.75% ACC levy, 3.5% KiwiSaver, reverse net-to-gross, and CSV export.',
  },
  'spain': {
    title: 'Spain Salary Calculator 2026 (EUR)',
    description: 'Calculate 2026 Spain net salary in EUR with regional IRPF (Madrid, Catalonia), 6.5% Social Security, reverse net-to-gross solver, employer cost, and CSV.',
  },
  'italy': {
    title: 'Italy Salary Calculator 2026 (EUR)',
    description: 'Calculate 2026 Italy net salary (RAL to netto) in EUR with 23/33/43% IRPEF, INPS, regional surtax, reverse net-to-gross solver, employer cost, and CSV.',
  },
  'south-africa': {
    title: 'South Africa Salary & PAYE Calculator 2026/27',
    description: 'Calculate South Africa take-home pay, SARS 2026/2027 PAYE brackets, UIF, 1% SDL employer cost, and reverse net-to-gross salary with CSV export.',
  },
  'brazil': {
    title: 'Brazil Salary Calculator 2026 (BRL)',
    description: 'Calculate 2026 Brazil CLT net salary in BRL with Lei 15.270 IRPF exemption, progressive INSS, reverse net-to-gross solver, employer cost, and CSV export.',
  },
  'mexico': {
    title: 'Mexico Salary Calculator 2026 (MXN)',
    description: 'Calculate 2026 Mexico net salary (Bruto a Neto), SAT Anexo 8 ISR brackets, 25 UMA IMSS cap, employer Infonavit cost, PPR relief & 7 periods CSV.',
  },
  'south-korea': {
    title: 'South Korea Salary Calculator 2026',
    description: 'Calculate 2026 South Korea take-home pay in KRW with NTS brackets, 9.5% NPS, 4 Major Insurances, reverse net-to-gross, employer cost, and CSV.',
  },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, slug, country } = await params;

  if (category !== 'finance' || slug !== 'salary-calculator') {
    return {
      title: 'Not Found',
      description: 'The requested salary calculator could not be found.',
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const entry = COUNTRY_REGISTRY[country];
  if (!entry) {
    return {
      title: 'Jurisdiction Not Found',
      description: 'The requested country salary calculator is not supported.',
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const taxYear = (entry.meta && entry.meta.defaultTaxYear) || DEFAULT_TAX_YEARS[entry.code] || '2026';
  const seoEntry = COUNTRY_SEO_META[entry.slug];
  const title = seoEntry?.title || `${entry.name} Salary Calculator ${taxYear} — Take-Home Pay`;
  const description =
    seoEntry?.description ||
    `Calculate ${entry.name} salary take-home pay in ${entry.meta.currency} using ${taxYear} statutory income tax brackets, employee social contributions, and employer payroll cost.`;
  const canonicalUrl = `${SITE_URL}/finance/salary-calculator/${entry.slug}`;

  return {
    title,
    description,
    keywords: buildCountryProgrammaticKeywords(
      entry.name,
      entry.meta.currency,
      taxYear,
      String(entry.meta.sourceAuthority || ''),
      String(entry.meta.rulesetId || entry.code)
    ),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: `${title} — KivaroTools`,
      description,
      url: canonicalUrl,
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@kivarotools',
      creator: '@kivarotools',
      title: `${title} — KivaroTools`,
      description,
      images: [`${SITE_URL}/og-image.png`],
    },
  };
}

export default async function CountrySalaryCalculatorPage({ params }: PageProps) {
  const { category, slug, country } = await params;

  if (category !== 'finance' || slug !== 'salary-calculator') {
    notFound();
  }

  const entry = COUNTRY_REGISTRY[country];
  if (!entry) {
    notFound();
  }

  const ToolComponent = entry.tool;
  const SeoComponent = entry.seo;
  const taxYear = (entry.meta && entry.meta.defaultTaxYear) || DEFAULT_TAX_YEARS[entry.code] || '2026';
  const toolName = `${entry.name} Salary Calculator ${taxYear}`;
  const toolDescription = `Calculate ${entry.name} salary take-home pay in ${entry.meta.currency} using applicable ${taxYear} statutory income tax, employee contributions, and payroll rules. See gross pay, deductions, net salary, and employer cost.`;
  const canonicalUrl = `${SITE_URL}/finance/salary-calculator/${entry.slug}`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Finance & Calculators', item: `${SITE_URL}/finance` },
      { '@type': 'ListItem', position: 3, name: 'Salary Calculator', item: `${SITE_URL}/finance/salary-calculator` },
      { '@type': 'ListItem', position: 4, name: entry.name, item: canonicalUrl },
    ],
  };

  return (
    <>
      <div className="min-h-screen bg-slate-50 dark:bg-[#0b1120] py-8 sm:py-12 transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Structured Data (GEO / AEO) */}
          <SchemaMarkup
            name={toolName}
            description={toolDescription}
            category="finance"
            applicationCategory="FinanceApplication"
            url={canonicalUrl}
            featureList={[
              `${entry.name} ${taxYear} statutory income tax bracket calculation (${entry.meta.currency})`,
              `Employee social security and mandatory statutory contribution breakdown`,
              `Annual, Monthly, Biweekly, Weekly, Daily, and Hourly pay period normalization`,
              `Total Employer Cost of Employment reconciliation and CSV payroll export`,
            ]}
            keywords={buildCountryProgrammaticKeywords(
              entry.name,
              entry.meta.currency,
              taxYear,
              String(entry.meta.sourceAuthority || ''),
              String(entry.meta.rulesetId || entry.code)
            )}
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

              <li>
                <Link
                  href="/finance"
                  className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Finance
                </Link>
              </li>

              <li aria-hidden="true">
                <ChevronRight className="h-4 w-4" />
              </li>

              <li>
                <Link
                  href="/finance/salary-calculator"
                  className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Salary Calculator
                </Link>
              </li>

              <li aria-hidden="true">
                <ChevronRight className="h-4 w-4" />
              </li>

              <li aria-current="page" className="text-slate-800 dark:text-slate-200 font-semibold">
                {entry.name}
              </li>
            </ol>
          </nav>

          {/* Top Advertisement */}
          <AdUnit slotId={process.env.NEXT_PUBLIC_ADSENSE_TOP_SLOT || ''} />

          {/* Page Header */}
          <header className="mx-auto my-8 max-w-4xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
              {entry.name} Salary Calculator {taxYear}
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
              Calculate {entry.name} net take-home pay, statutory deductions, income tax, and employer contributions in {entry.meta.currency} for {taxYear}.
            </p>
          </header>

          {/* Main Country Tool Component */}
          <main className="mb-12">
            <h2 className="sr-only">{toolName} Interactive Workspace</h2>
            <ToolComponent />
          </main>

          {/* Bottom Advertisement */}
          <AdUnit slotId={process.env.NEXT_PUBLIC_ADSENSE_BOTTOM_SLOT || ''} />

          {/* Server-Rendered Statutory Jurisdiction Summary (Boosts SSR Text-to-HTML Ratio & AI Search Indexing) */}
          <section
            aria-labelledby="statutory-jurisdiction-summary-heading"
            className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2
                id="statutory-jurisdiction-summary-heading"
                className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl"
              >
                {entry.meta.flag} {entry.name} ({entry.meta.currency}) Statutory Payroll &amp; Tax Engine Specification ({taxYear})
              </h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-mono font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                Ruleset: {entry.meta.rulesetId}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
              The <strong>KivaroTools {entry.name} Salary Calculator ({taxYear})</strong> computes exact gross-to-net take-home pay in{' '}
              <strong>{entry.meta.currency} ({entry.meta.symbol})</strong> using statutory income tax brackets, personal tax-free allowances, employee social security caps, and employer payroll surcharges codified from the{' '}
              <strong>{entry.meta.sourceAuthority}</strong>. All calculations execute 100% client-side in your browser across 7 synchronized pay frequencies: Annual (1), Monthly (12), Semi-Monthly (24), Biweekly (26), Weekly (52), Daily (260 working days), and Hourly (2,080 hours).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="font-semibold text-slate-900 dark:text-white">Tax Authority</div>
                <div className="mt-1 text-slate-600 dark:text-slate-400">{entry.meta.sourceAuthority}</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="font-semibold text-slate-900 dark:text-white">Currency &amp; Symbol</div>
                <div className="mt-1 text-slate-600 dark:text-slate-400">{entry.meta.currency} ({entry.meta.symbol}) • ISO 4217</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="font-semibold text-slate-900 dark:text-white">Statutory Tax Year</div>
                <div className="mt-1 text-slate-600 dark:text-slate-400">{taxYear} ({entry.meta.rulesetId})</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="font-semibold text-slate-900 dark:text-white">Execution Privacy</div>
                <div className="mt-1 text-emerald-600 dark:text-emerald-400 font-medium">100% In-Browser • Zero Upload</div>
              </div>
            </div>
          </section>

          {/* Country SEO & Educational Methodology Component */}
          <section className="mt-12" aria-label="Statutory Methodology and Ruleset Documentation">
            <SeoComponent />
          </section>

          {/* Explore All 22 Country Salary & Tax Calculators */}
          <section className="mt-16 border-t border-slate-200 dark:border-slate-800 pt-10" aria-label="Global Salary & Tax Calculators">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl mb-4">
              Explore All 22 Country Salary &amp; Tax Calculators
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Compare take-home pay, statutory income tax brackets, social contributions, and payroll overhead across global jurisdictions:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {Object.values(COUNTRY_REGISTRY).map((item) => (
                <Link
                  key={item.slug}
                  href={`/finance/salary-calculator/${item.slug}`}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-all ${item.slug === entry.slug
                    ? 'border-blue-600 bg-blue-50/50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/30 dark:text-blue-400 font-semibold shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400'
                    }`}
                >
                  <span className="text-base leading-none">{item.meta.flag}</span>
                  <span className="truncate">{item.name}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}