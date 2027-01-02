import {
  AU, BR, CA, CH, DE, ES, FR, GB, IE, IN, IT,
  JP, KR, MX, NL, NZ, PK, SA, SG, US, ZA, AE,
  type FlagComponent,
} from 'country-flag-icons/react/3x2';

const FLAG_BY_SLUG: Record<string, FlagComponent> = {
  'united-states': US,
  'united-kingdom': GB,
  canada: CA,
  australia: AU,
  germany: DE,
  france: FR,
  india: IN,
  pakistan: PK,
  'united-arab-emirates': AE,
  'saudi-arabia': SA,
  singapore: SG,
  netherlands: NL,
  ireland: IE,
  spain: ES,
  italy: IT,
  switzerland: CH,
  japan: JP,
  'south-korea': KR,
  'new-zealand': NZ,
  brazil: BR,
  mexico: MX,
  'south-africa': ZA,
};

export default function CountryFlag({
  slug,
  fallback,
}: {
  slug: string;
  fallback?: string;
}) {
  const FlagSvg = FLAG_BY_SLUG[slug];
  if (!FlagSvg) {
    return (
      <span className="text-base leading-none" aria-hidden="true">
        {fallback || ''}
      </span>
    );
  }
  return (
    <FlagSvg
      aria-hidden="true"
      className="h-4 w-6 shrink-0 rounded-[2px] border border-slate-200/70 object-cover dark:border-slate-700/70"
    />
  );
}
