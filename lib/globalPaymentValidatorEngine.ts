/**
 * KivaroTools Global IBAN, SWIFT/BIC, VAT ID & Routing Number Validator + Batch Cleaner Engine (v2.0)
 *
 * 100% browser-local financial identifier validation, normalization & batch hygiene engine:
 * - IBAN (ISO 13616): 89 official countries (100% Mod-97 verified examples), streaming ISO 7064 Mod-97-10
 *   checksum, National BBAN Checksums (FR RIB, IT CIN, ES DC, NL 11-proef, BE Mod-97, PT Mod-97, NO Mod-11),
 *   SEPA detection, anatomy breakdown, electronic/print/XML formatting, and check-digit repair hints
 * - SWIFT / BIC (ISO 9362): 8/11-char validation, 240+ ISO 3166-1 countries, Head Office vs. Branch,
 *   Test/Training BIC ('0') fraud alert & Passive BIC ('1') detection
 * - Global VAT / GST / Tax IDs (36+ countries): EU-27 + UK (algorithmic checksums for AT, BE, DE, DK, EL,
 *   ES, FI, FR, GB, IT, LU, NL, PL, PT, SE, SK), India GSTIN (Luhn Mod-36 + 38 states + PAN entity),
 *   Australia ABN (Mod-89), US EIN (valid IRS prefixes), UAE/Saudi TRN, South Africa VAT, Canada BN (Luhn),
 *   Switzerland UID (Mod-11), Singapore GST / UEN
 * - 6 Global Domestic Routing Rails: US ABA RTN (Fed Reserve Mod-10 + District), UK Sort Code,
 *   Australia BSB (bank group), India IFSC (bank code), Canada EFT Transit, New Zealand Bank Account
 * - Enterprise Batch Cleaner & SEPA pain.001 XML Auditor: Auto-detects mixed lists, parses ISO 20022
 *   SEPA pain.001 XML payment files, deduplicates normalized IDs, cross-checks IBAN vs. SWIFT country
 *   mismatch (BEC/wire fraud check), and exports 3-sheet Excel (.xlsx), ERP-ready Clean CSV, Full Audit
 *   CSV, and JSON (all CWE-1236 formula-injection safe)
 *
 * Zero server uploads. Zero React dependencies. Deterministic math.
 */

// SheetJS ('xlsx') is loaded dynamically inside exportBatchValidation when format === 'xlsx'.

export const MAX_BATCH_FILE_BYTES = 25 * 1024 * 1024; // 25 MB pre-read safety cap
export const MAX_BATCH_ROWS = 50_000; // Hard row cap for browser memory safety

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type IdentifierKind =
    | 'auto'
    | 'iban'
    | 'swift_bic'
    | 'vat_tax_id'
    | 'us_aba'
    | 'uk_sort_code'
    | 'au_bsb'
    | 'in_ifsc'
    | 'ca_eft'
    | 'nz_bank';

export type ResolvedIdentifierKind = Exclude<IdentifierKind, 'auto'> | 'unknown';

export interface AnatomySegment {
    label: string;
    value: string;
    detail: string;
    tone?: 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose';
}

export interface ValidationResult {
    raw: string;
    cleaned: string; // Electronic normalized format (uppercase, no spaces/hyphens)
    formatted: string; // Human/print readable format
    kind: ResolvedIdentifierKind;
    kindLabel: string;
    isValid: boolean;
    countryCode: string | null;
    countryName: string | null;
    checksumVerified: boolean;
    bbanChecksumStatus?: 'verified' | 'failed' | 'not_applicable';
    bbanChecksumDetail?: string;
    sepaMember?: boolean;
    warnings: string[];
    errors: string[];
    repairSuggestion?: string;
    anatomy: AnatomySegment[];
    metadata: Record<string, string>;
}

export interface BatchRowInput {
    rowNumber: number;
    rawValue: string;
    secondarySwiftOrIban?: string;
    label?: string;
    amount?: string;
}

export interface BatchRowResult extends ValidationResult {
    rowNumber: number;
    label?: string;
    amount?: string;
    isDuplicate: boolean;
    duplicateOfRow?: number;
    crossCheckStatus: 'none' | 'match' | 'mismatch';
    crossCheckNote?: string;
}

export interface BatchValidationSummary {
    totalRows: number;
    validCount: number;
    invalidCount: number;
    warningCount: number;
    duplicateCount: number;
    crossCheckMismatchCount: number;
    byKind: Record<string, number>;
    elapsedMs: number;
    rows: BatchRowResult[];
}

export interface IbanMod97Trace {
    electronic: string;
    rearranged: string;
    numericExpanded: string;
    remainder: number;
    isValid: boolean;
}

export interface SepaPain001ParseResult {
    messageId?: string;
    creationDateTime?: string;
    initiatingParty?: string;
    controlSum?: string;
    declaredTransactionCount?: number;
    computedControlSum?: number;
    controlSumStatus?: 'match' | 'mismatch' | 'unavailable';
    transactionCountMatches?: boolean;
    transactionCount: number;
    rows: BatchRowInput[];
}

export interface IbanCountrySpec {
    code: string;
    name: string;
    length: number;
    sepa: boolean;
    bankLen: number;
    branchLen: number;
    example: string;
}

export interface VatReferenceEntry {
    prefix: string;
    country: string;
    pattern: string;
    checksumAlgo: string;
    example: string;
}

export interface RoutingReferenceEntry {
    kind: Exclude<IdentifierKind, 'auto' | 'iban' | 'swift_bic' | 'vat_tax_id'>;
    country: string;
    railName: string;
    format: string;
    checksum: string;
    example: string;
}

// ============================================================================
// 2. 89 OFFICIAL IBAN COUNTRIES REGISTRY (ISO 13616 — 100% MOD-97 VERIFIED)
// ============================================================================

export const IBAN_COUNTRIES: Record<string, IbanCountrySpec> = {
    AD: { code: 'AD', name: 'Andorra', length: 24, sepa: true, bankLen: 4, branchLen: 4, example: 'AD1200012030200359100100' },
    AE: { code: 'AE', name: 'United Arab Emirates', length: 23, sepa: false, bankLen: 3, branchLen: 0, example: 'AE070331234567890123456' },
    AL: { code: 'AL', name: 'Albania', length: 28, sepa: true, bankLen: 3, branchLen: 4, example: 'AL47212110090000000235698741' },
    AT: { code: 'AT', name: 'Austria', length: 20, sepa: true, bankLen: 5, branchLen: 0, example: 'AT611904300234573201' },
    AZ: { code: 'AZ', name: 'Azerbaijan', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'AZ21NABZ00000000137010001944' },
    BA: { code: 'BA', name: 'Bosnia and Herzegovina', length: 20, sepa: false, bankLen: 3, branchLen: 3, example: 'BA391290079401028494' },
    BE: { code: 'BE', name: 'Belgium', length: 16, sepa: true, bankLen: 3, branchLen: 0, example: 'BE68539007547034' },
    BG: { code: 'BG', name: 'Bulgaria', length: 22, sepa: true, bankLen: 4, branchLen: 4, example: 'BG80BNBG96611020345678' },
    BH: { code: 'BH', name: 'Bahrain', length: 22, sepa: false, bankLen: 4, branchLen: 0, example: 'BH67BMAG00001299123456' },
    BI: { code: 'BI', name: 'Burundi', length: 27, sepa: false, bankLen: 5, branchLen: 5, example: 'BI1320001100010000123456789' },
    BR: { code: 'BR', name: 'Brazil', length: 29, sepa: false, bankLen: 8, branchLen: 5, example: 'BR9700360305000010009795493P1' },
    BY: { code: 'BY', name: 'Belarus', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'BY86AKBB10100000002966000000' },
    CH: { code: 'CH', name: 'Switzerland', length: 21, sepa: true, bankLen: 5, branchLen: 0, example: 'CH9300762011623852957' },
    CR: { code: 'CR', name: 'Costa Rica', length: 22, sepa: false, bankLen: 4, branchLen: 0, example: 'CR05015202001026284066' },
    CY: { code: 'CY', name: 'Cyprus', length: 28, sepa: true, bankLen: 3, branchLen: 5, example: 'CY17002001280000001200527600' },
    CZ: { code: 'CZ', name: 'Czechia', length: 24, sepa: true, bankLen: 4, branchLen: 6, example: 'CZ6508000000192000145399' },
    DE: { code: 'DE', name: 'Germany', length: 22, sepa: true, bankLen: 8, branchLen: 0, example: 'DE89370400440532013000' },
    DJ: { code: 'DJ', name: 'Djibouti', length: 27, sepa: false, bankLen: 5, branchLen: 5, example: 'DJ2110002010010409943020008' },
    DK: { code: 'DK', name: 'Denmark', length: 18, sepa: true, bankLen: 4, branchLen: 0, example: 'DK5000400440116243' },
    DO: { code: 'DO', name: 'Dominican Republic', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'DO28BAGR00000001212453611324' },
    EE: { code: 'EE', name: 'Estonia', length: 20, sepa: true, bankLen: 2, branchLen: 2, example: 'EE382200221020145685' },
    EG: { code: 'EG', name: 'Egypt', length: 29, sepa: false, bankLen: 4, branchLen: 4, example: 'EG380019000500000000263180002' },
    ES: { code: 'ES', name: 'Spain', length: 24, sepa: true, bankLen: 4, branchLen: 4, example: 'ES9121000418450200051332' },
    FI: { code: 'FI', name: 'Finland', length: 18, sepa: true, bankLen: 6, branchLen: 0, example: 'FI2112345600000785' },
    FK: { code: 'FK', name: 'Falkland Islands', length: 18, sepa: false, bankLen: 2, branchLen: 0, example: 'FK88SC123456789012' },
    FO: { code: 'FO', name: 'Faroe Islands', length: 18, sepa: false, bankLen: 4, branchLen: 0, example: 'FO6264600001631634' },
    FR: { code: 'FR', name: 'France', length: 27, sepa: true, bankLen: 5, branchLen: 5, example: 'FR7630006000011234567890189' },
    GB: { code: 'GB', name: 'United Kingdom', length: 22, sepa: true, bankLen: 4, branchLen: 6, example: 'GB29NWBK60161331926819' },
    GE: { code: 'GE', name: 'Georgia', length: 22, sepa: false, bankLen: 2, branchLen: 0, example: 'GE29NB0000000101904917' },
    GI: { code: 'GI', name: 'Gibraltar', length: 23, sepa: true, bankLen: 4, branchLen: 0, example: 'GI75NWBK000000007099453' },
    GL: { code: 'GL', name: 'Greenland', length: 18, sepa: false, bankLen: 4, branchLen: 0, example: 'GL8964710001000206' },
    GR: { code: 'GR', name: 'Greece', length: 27, sepa: true, bankLen: 3, branchLen: 4, example: 'GR1601101250000000012300695' },
    GT: { code: 'GT', name: 'Guatemala', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'GT82TRAJ01020000001210029690' },
    HN: { code: 'HN', name: 'Honduras', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'HN54PISA00000000000000123124' },
    HR: { code: 'HR', name: 'Croatia', length: 21, sepa: true, bankLen: 7, branchLen: 0, example: 'HR1210010051863000160' },
    HU: { code: 'HU', name: 'Hungary', length: 28, sepa: true, bankLen: 3, branchLen: 4, example: 'HU42117730161111101800000000' },
    IE: { code: 'IE', name: 'Ireland', length: 22, sepa: true, bankLen: 4, branchLen: 6, example: 'IE29AIBK93115212345678' },
    IL: { code: 'IL', name: 'Israel', length: 23, sepa: false, bankLen: 3, branchLen: 3, example: 'IL620108000000099999999' },
    IQ: { code: 'IQ', name: 'Iraq', length: 23, sepa: false, bankLen: 4, branchLen: 3, example: 'IQ38NBIQ850100000012345' },
    IS: { code: 'IS', name: 'Iceland', length: 26, sepa: true, bankLen: 4, branchLen: 2, example: 'IS140159260076545510730339' },
    IT: { code: 'IT', name: 'Italy', length: 27, sepa: true, bankLen: 5, branchLen: 5, example: 'IT60X0542811101000000123456' },
    JO: { code: 'JO', name: 'Jordan', length: 30, sepa: false, bankLen: 4, branchLen: 4, example: 'JO94CBJO0010000000000131000302' },
    KW: { code: 'KW', name: 'Kuwait', length: 30, sepa: false, bankLen: 4, branchLen: 0, example: 'KW81CBKU0000000000001234560101' },
    KZ: { code: 'KZ', name: 'Kazakhstan', length: 20, sepa: false, bankLen: 3, branchLen: 0, example: 'KZ86125KZT5004100100' },
    LB: { code: 'LB', name: 'Lebanon', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'LB62099900000001001901229114' },
    LC: { code: 'LC', name: 'Saint Lucia', length: 32, sepa: false, bankLen: 4, branchLen: 0, example: 'LC55HEMM000100010012001200023015' },
    LI: { code: 'LI', name: 'Liechtenstein', length: 21, sepa: true, bankLen: 5, branchLen: 0, example: 'LI21088100002324013AA' },
    LT: { code: 'LT', name: 'Lithuania', length: 20, sepa: true, bankLen: 5, branchLen: 0, example: 'LT121000011101001000' },
    LU: { code: 'LU', name: 'Luxembourg', length: 20, sepa: true, bankLen: 3, branchLen: 0, example: 'LU280019400644750000' },
    LV: { code: 'LV', name: 'Latvia', length: 21, sepa: true, bankLen: 4, branchLen: 0, example: 'LV80BANK0000435195001' },
    LY: { code: 'LY', name: 'Libya', length: 25, sepa: false, bankLen: 3, branchLen: 3, example: 'LY83002048000020100120361' },
    MC: { code: 'MC', name: 'Monaco', length: 27, sepa: true, bankLen: 5, branchLen: 5, example: 'MC5811222000010123456789030' },
    MD: { code: 'MD', name: 'Moldova', length: 24, sepa: true, bankLen: 2, branchLen: 0, example: 'MD24AG000225100013104168' },
    ME: { code: 'ME', name: 'Montenegro', length: 22, sepa: true, bankLen: 3, branchLen: 0, example: 'ME25505000012345678951' },
    MK: { code: 'MK', name: 'North Macedonia', length: 19, sepa: true, bankLen: 3, branchLen: 0, example: 'MK07250120000058984' },
    MN: { code: 'MN', name: 'Mongolia', length: 20, sepa: false, bankLen: 4, branchLen: 0, example: 'MN110005001234567890' },
    MR: { code: 'MR', name: 'Mauritania', length: 27, sepa: false, bankLen: 5, branchLen: 5, example: 'MR1300020001010000123456753' },
    MT: { code: 'MT', name: 'Malta', length: 31, sepa: true, bankLen: 4, branchLen: 5, example: 'MT84MALT011000012345MTLCAST001S' },
    MU: { code: 'MU', name: 'Mauritius', length: 30, sepa: false, bankLen: 6, branchLen: 2, example: 'MU17BOMM0101101030300200000MUR' },
    NI: { code: 'NI', name: 'Nicaragua', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'NI84BAMC00000000000000000312' },
    NL: { code: 'NL', name: 'Netherlands', length: 18, sepa: true, bankLen: 4, branchLen: 0, example: 'NL91ABNA0417164300' },
    NO: { code: 'NO', name: 'Norway', length: 15, sepa: true, bankLen: 4, branchLen: 0, example: 'NO9386011117947' },
    OM: { code: 'OM', name: 'Oman', length: 23, sepa: false, bankLen: 3, branchLen: 0, example: 'OM590010000000000012345' },
    PK: { code: 'PK', name: 'Pakistan', length: 24, sepa: false, bankLen: 4, branchLen: 0, example: 'PK36SCBL0000001123456702' },
    PL: { code: 'PL', name: 'Poland', length: 28, sepa: true, bankLen: 8, branchLen: 0, example: 'PL61109010140000071219812874' },
    PS: { code: 'PS', name: 'Palestine', length: 29, sepa: false, bankLen: 4, branchLen: 0, example: 'PS92PALS000000000400123456702' },
    PT: { code: 'PT', name: 'Portugal', length: 25, sepa: true, bankLen: 4, branchLen: 4, example: 'PT50000201231234567890154' },
    QA: { code: 'QA', name: 'Qatar', length: 29, sepa: false, bankLen: 4, branchLen: 0, example: 'QA58DOHB00001234567890ABCDEFG' },
    RO: { code: 'RO', name: 'Romania', length: 24, sepa: true, bankLen: 4, branchLen: 0, example: 'RO49AAAA1B31007593840000' },
    RS: { code: 'RS', name: 'Serbia', length: 22, sepa: false, bankLen: 3, branchLen: 0, example: 'RS35260005601001611379' },
    RU: { code: 'RU', name: 'Russia', length: 33, sepa: false, bankLen: 9, branchLen: 5, example: 'RU0204452560040702810412345678901' },
    SA: { code: 'SA', name: 'Saudi Arabia', length: 24, sepa: false, bankLen: 2, branchLen: 0, example: 'SA0380000000608010167519' },
    SC: { code: 'SC', name: 'Seychelles', length: 31, sepa: false, bankLen: 4, branchLen: 4, example: 'SC18SSCB11010000000000001497USD' },
    SD: { code: 'SD', name: 'Sudan', length: 18, sepa: false, bankLen: 2, branchLen: 0, example: 'SD5600100000123456' },
    SE: { code: 'SE', name: 'Sweden', length: 24, sepa: true, bankLen: 3, branchLen: 0, example: 'SE4550000000058398257466' },
    SI: { code: 'SI', name: 'Slovenia', length: 19, sepa: true, bankLen: 5, branchLen: 0, example: 'SI56263300012039086' },
    SK: { code: 'SK', name: 'Slovakia', length: 24, sepa: true, bankLen: 4, branchLen: 6, example: 'SK3112000000198742637541' },
    SM: { code: 'SM', name: 'San Marino', length: 27, sepa: true, bankLen: 5, branchLen: 5, example: 'SM86U0322509800000000270100' },
    SO: { code: 'SO', name: 'Somalia', length: 23, sepa: false, bankLen: 4, branchLen: 3, example: 'SO271000001001000012345' },
    ST: { code: 'ST', name: 'Sao Tome and Principe', length: 25, sepa: false, bankLen: 4, branchLen: 4, example: 'ST68000100010051845310112' },
    SV: { code: 'SV', name: 'El Salvador', length: 28, sepa: false, bankLen: 4, branchLen: 0, example: 'SV62CENR00000000000000700025' },
    TL: { code: 'TL', name: 'Timor-Leste', length: 23, sepa: false, bankLen: 3, branchLen: 0, example: 'TL380080012345678910157' },
    TN: { code: 'TN', name: 'Tunisia', length: 24, sepa: false, bankLen: 2, branchLen: 3, example: 'TN5910006035183598478831' },
    TR: { code: 'TR', name: 'Turkey', length: 26, sepa: false, bankLen: 5, branchLen: 0, example: 'TR330006100519786457841326' },
    UA: { code: 'UA', name: 'Ukraine', length: 29, sepa: false, bankLen: 6, branchLen: 0, example: 'UA213223130000026007233566001' },
    VA: { code: 'VA', name: 'Vatican City', length: 22, sepa: true, bankLen: 3, branchLen: 0, example: 'VA59001123000012345678' },
    VG: { code: 'VG', name: 'British Virgin Islands', length: 24, sepa: false, bankLen: 4, branchLen: 0, example: 'VG96VPVG0000012345678901' },
    XK: { code: 'XK', name: 'Kosovo', length: 20, sepa: false, bankLen: 4, branchLen: 0, example: 'XK051212012345678906' },
    YE: { code: 'YE', name: 'Yemen', length: 30, sepa: false, bankLen: 4, branchLen: 4, example: 'YE18CBEY0001000000000000123456' },
};

// Official ISO 3166-1 alpha-2 country names (240+ codes for SWIFT/BIC validation)
export const ISO_COUNTRY_NAMES: Record<string, string> = {
    AD: 'Andorra', AE: 'United Arab Emirates', AF: 'Afghanistan', AG: 'Antigua and Barbuda', AI: 'Anguilla',
    AL: 'Albania', AM: 'Armenia', AO: 'Angola', AR: 'Argentina', AS: 'American Samoa', AT: 'Austria',
    AU: 'Australia', AW: 'Aruba', AX: 'Aland Islands', AZ: 'Azerbaijan', BA: 'Bosnia and Herzegovina',
    BB: 'Barbados', BD: 'Bangladesh', BE: 'Belgium', BF: 'Burkina Faso', BG: 'Bulgaria', BH: 'Bahrain',
    BI: 'Burundi', BJ: 'Benin', BL: 'Saint Barthelemy', BM: 'Bermuda', BN: 'Brunei', BO: 'Bolivia',
    BQ: 'Caribbean Netherlands', BR: 'Brazil', BS: 'Bahamas', BT: 'Bhutan', BW: 'Botswana', BY: 'Belarus',
    BZ: 'Belize', CA: 'Canada', CC: 'Cocos Islands', CD: 'DR Congo', CF: 'Central African Republic',
    CG: 'Republic of the Congo', CH: 'Switzerland', CI: 'Cote d\'Ivoire', CK: 'Cook Islands', CL: 'Chile',
    CM: 'Cameroon', CN: 'China', CO: 'Colombia', CR: 'Costa Rica', CU: 'Cuba', CV: 'Cabo Verde',
    CW: 'Curacao', CX: 'Christmas Island', CY: 'Cyprus', CZ: 'Czechia', DE: 'Germany', DJ: 'Djibouti',
    DK: 'Denmark', DM: 'Dominica', DO: 'Dominican Republic', DZ: 'Algeria', EC: 'Ecuador', EE: 'Estonia',
    EG: 'Egypt', EH: 'Western Sahara', ER: 'Eritrea', ES: 'Spain', ET: 'Ethiopia', FI: 'Finland',
    FJ: 'Fiji', FK: 'Falkland Islands', FM: 'Micronesia', FO: 'Faroe Islands', FR: 'France', GA: 'Gabon',
    GB: 'United Kingdom', GD: 'Grenada', GE: 'Georgia', GF: 'French Guiana', GG: 'Guernsey', GH: 'Ghana',
    GI: 'Gibraltar', GL: 'Greenland', GM: 'Gambia', GN: 'Guinea', GP: 'Guadeloupe', GQ: 'Equatorial Guinea',
    GR: 'Greece', GT: 'Guatemala', GU: 'Guam', GW: 'Guinea-Bissau', GY: 'Guyana', HK: 'Hong Kong',
    HN: 'Honduras', HR: 'Croatia', HT: 'Haiti', HU: 'Hungary', ID: 'Indonesia', IE: 'Ireland', IL: 'Israel',
    IM: 'Isle of Man', IN: 'India', IO: 'British Indian Ocean Territory', IQ: 'Iraq', IR: 'Iran',
    IS: 'Iceland', IT: 'Italy', JE: 'Jersey', JM: 'Jamaica', JO: 'Jordan', JP: 'Japan', KE: 'Kenya',
    KG: 'Kyrgyzstan', KH: 'Cambodia', KI: 'Kiribati', KM: 'Comoros', KN: 'Saint Kitts and Nevis',
    KP: 'North Korea', KR: 'South Korea', KW: 'Kuwait', KY: 'Cayman Islands', KZ: 'Kazakhstan', LA: 'Laos',
    LB: 'Lebanon', LC: 'Saint Lucia', LI: 'Liechtenstein', LK: 'Sri Lanka', LR: 'Liberia', LS: 'Lesotho',
    LT: 'Lithuania', LU: 'Luxembourg', LV: 'Latvia', LY: 'Libya', MA: 'Morocco', MC: 'Monaco', MD: 'Moldova',
    ME: 'Montenegro', MF: 'Saint Martin', MG: 'Madagascar', MH: 'Marshall Islands', MK: 'North Macedonia',
    ML: 'Mali', MM: 'Myanmar', MN: 'Mongolia', MO: 'Macao', MP: 'Northern Mariana Islands', MQ: 'Martinique',
    MR: 'Mauritania', MS: 'Montserrat', MT: 'Malta', MU: 'Mauritius', MV: 'Maldives', MW: 'Malawi',
    MX: 'Mexico', MY: 'Malaysia', MZ: 'Mozambique', NA: 'Namibia', NC: 'New Caledonia', NE: 'Niger',
    NF: 'Norfolk Island', NG: 'Nigeria', NI: 'Nicaragua', NL: 'Netherlands', NO: 'Norway', NP: 'Nepal',
    NR: 'Nauru', NU: 'Niue', NZ: 'New Zealand', OM: 'Oman', PA: 'Panama', PE: 'Peru', PF: 'French Polynesia',
    PG: 'Papua New Guinea', PH: 'Philippines', PK: 'Pakistan', PL: 'Poland', PM: 'Saint Pierre and Miquelon',
    PR: 'Puerto Rico', PS: 'Palestine', PT: 'Portugal', PW: 'Palau', PY: 'Paraguay', QA: 'Qatar',
    RE: 'Reunion', RO: 'Romania', RS: 'Serbia', RU: 'Russia', RW: 'Rwanda', SA: 'Saudi Arabia',
    SB: 'Solomon Islands', SC: 'Seychelles', SD: 'Sudan', SE: 'Sweden', SG: 'Singapore', SH: 'Saint Helena',
    SI: 'Slovenia', SK: 'Slovakia', SL: 'Sierra Leone', SM: 'San Marino', SN: 'Senegal', SO: 'Somalia',
    SR: 'Suriname', SS: 'South Sudan', ST: 'Sao Tome and Principe', SV: 'El Salvador', SX: 'Sint Maarten',
    SY: 'Syria', SZ: 'Eswatini', TC: 'Turks and Caicos Islands', TD: 'Chad', TG: 'Togo', TH: 'Thailand',
    TJ: 'Tajikistan', TK: 'Tokelau', TL: 'Timor-Leste', TM: 'Turkmenistan', TN: 'Tunisia', TO: 'Tonga',
    TR: 'Turkey', TT: 'Trinidad and Tobago', TV: 'Tuvalu', TW: 'Taiwan', TZ: 'Tanzania', UA: 'Ukraine',
    UG: 'Uganda', US: 'United States', UY: 'Uruguay', UZ: 'Uzbekistan', VA: 'Vatican City',
    VC: 'Saint Vincent and the Grenadines', VE: 'Venezuela', VG: 'British Virgin Islands',
    VI: 'US Virgin Islands', VN: 'Vietnam', VU: 'Vanuatu', WF: 'Wallis and Futuna', WS: 'Samoa',
    XK: 'Kosovo', YE: 'Yemen', YT: 'Mayotte', ZA: 'South Africa', ZM: 'Zambia', ZW: 'Zimbabwe',
};

const INDIA_GST_STATES: Record<string, string> = {
    '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
    '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
    '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
    '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
    '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
    '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '28': 'Andhra Pradesh (Old)',
    '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
    '34': 'Puducherry', '35': 'Andaman & Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh',
    '38': 'Ladakh', '97': 'Other Territory', '99': 'Centre Jurisdiction',
};

const INDIA_PAN_ENTITY: Record<string, string> = {
    C: 'Company', P: 'Individual / Person', H: 'Hindu Undivided Family (HUF)', F: 'Partnership Firm / LLP',
    A: 'Association of Persons (AOP)', T: 'Trust', B: 'Body of Individuals (BOI)', L: 'Local Authority',
    J: 'Artificial Juridical Person', G: 'Government',
};

const AU_BSB_BANKS: Record<string, string> = {
    '01': 'ANZ Bank', '03': 'Westpac', '06': 'Commonwealth Bank (CBA)', '08': 'National Australia Bank (NAB)',
    '11': 'St.George Bank', '12': 'Bank of Queensland', '18': 'Macquarie Bank', '30': 'Bankwest',
    '48': 'Suncorp Bank', '63': 'Bendigo Bank', '73': 'Westpac', '80': 'Credit Unions / Mutuals', '92': 'ING Australia',
};

const IN_IFSC_BANKS: Record<string, string> = {
    SBIN: 'State Bank of India', HDFC: 'HDFC Bank', ICIC: 'ICICI Bank', UTIB: 'Axis Bank',
    KKBK: 'Kotak Mahindra Bank', PUNB: 'Punjab National Bank', BARB: 'Bank of Baroda',
    CNRB: 'Canara Bank', UBIN: 'Union Bank of India', YESB: 'Yes Bank', IDFB: 'IDFC First Bank',
    INDB: 'IndusInd Bank', HSBC: 'HSBC India', CITI: 'Citibank India',
};

const CA_INSTITUTIONS: Record<string, string> = {
    '001': 'Bank of Montreal (BMO)', '002': 'Scotiabank', '003': 'Royal Bank of Canada (RBC)',
    '004': 'TD Canada Trust', '006': 'National Bank of Canada', '010': 'CIBC',
    '016': 'HSBC Bank Canada', '219': 'ATB Financial', '614': 'Tangerine Bank', '815': 'Desjardins',
};

const NZ_BANKS: Record<string, string> = {
    '01': 'ANZ Bank New Zealand',
    '02': 'Bank of New Zealand (BNZ)',
    '03': 'Westpac New Zealand',
    '06': 'ANZ Bank (formerly National Bank)',
    '11': 'ANZ Bank (formerly PostBank)',
    '12': 'ASB Bank',
    '15': 'TSB Bank',
    '25': 'ANZ Bank',
    '30': 'HSBC New Zealand',
    '38': 'Kiwibank',
};

// ============================================================================
// 3. NORMALIZATION & CWE-1236 SANITIZER
// ============================================================================

export function normalizeRawCode(raw: string): string {
    return String(raw ?? '')
        .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '') // Strip invisible BOM / zero-width / NBSP
        .replace(/[\s\-./_]/g, '')
        .toUpperCase();
}

export function sanitizeCsvCell(val: string | number | boolean | null | undefined): string {
    const s = String(val ?? '').trim();
    if (!s) return '';
    if (/^-[$€£¥₹₨₩]?\s*[\d.,]+%?$/.test(s)) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
}

// ============================================================================
// 4. IBAN VALIDATOR (ISO 13616 + MOD-97-10 + NATIONAL BBAN CHECKSUMS + REPAIR)
// ============================================================================

function mod97NumericString(numStr: string): number {
    let rem = 0;
    for (let i = 0; i < numStr.length; i++) {
        rem = (rem * 10 + (numStr.charCodeAt(i) - 48)) % 97;
    }
    return rem;
}

export function computeIbanMod97(electronicIban: string): number {
    const rearranged = electronicIban.slice(4) + electronicIban.slice(0, 4);
    let numericStr = '';
    for (let i = 0; i < rearranged.length; i++) {
        const code = rearranged.charCodeAt(i);
        if (code >= 65 && code <= 90) {
            numericStr += String(code - 55);
        } else if (code >= 48 && code <= 57) {
            numericStr += rearranged[i];
        } else {
            return -1;
        }
    }
    return mod97NumericString(numericStr);
}

/** Step-by-step ISO 7064 Mod-97-10 trace for transparency & audit inspection */
export function explainIbanMod97(rawOrElectronic: string): IbanMod97Trace | null {
    const electronic = normalizeRawCode(rawOrElectronic);
    if (electronic.length < 5 || !/^[A-Z0-9]+$/.test(electronic)) return null;
    const rearranged = electronic.slice(4) + electronic.slice(0, 4);
    let numericExpanded = '';
    for (let i = 0; i < rearranged.length; i++) {
        const code = rearranged.charCodeAt(i);
        if (code >= 65 && code <= 90) {
            numericExpanded += String(code - 55);
        } else if (code >= 48 && code <= 57) {
            numericExpanded += rearranged[i];
        } else {
            return null;
        }
    }
    const remainder = mod97NumericString(numericExpanded);
    return {
        electronic,
        rearranged,
        numericExpanded,
        remainder,
        isValid: remainder === 1,
    };
}

/**
 * National BBAN Checksum Verifier for major European banking rails:
 * - FR (France): RIB Key Mod-97
 * - IT (Italy): CIN Mod-26
 * - ES (Spain): 2-digit DC Mod-11
 * - NL (Netherlands): 11-proef Mod-11
 * - BE (Belgium): Account Mod-97
 * - PT (Portugal): ISO 7064 Mod-97-10 on 19-digit BBAN
 * - NO (Norway): Mod-11 check digit
 */
export function verifyNationalBbanChecksum(
    cc: string,
    bban: string
): { status: 'verified' | 'failed' | 'not_applicable'; detail: string } {
    if (cc === 'FR' && bban.length === 23) {
        const letterMap: Record<string, string> = {
            A: '1', J: '1', B: '2', K: '2', S: '2', C: '3', L: '3', T: '3',
            D: '4', M: '4', U: '4', E: '5', N: '5', V: '5', F: '6', O: '6', W: '6',
            G: '7', P: '7', X: '7', H: '8', Q: '8', Y: '8', I: '9', R: '9', Z: '9',
        };
        const toDigits = (s: string) => s.replace(/[A-Z]/g, (ch) => letterMap[ch] || '0');
        const bank = Number(toDigits(bban.slice(0, 5)));
        const branch = Number(toDigits(bban.slice(5, 10)));
        const acctStr = toDigits(bban.slice(10, 21));
        const ribKey = Number(bban.slice(21, 23));
        if (!/^\d{2}$/.test(bban.slice(21, 23)) || !/^\d{11}$/.test(acctStr)) {
            return { status: 'failed', detail: 'France RIB key must be 2 digits.' };
        }
        const acctMod = mod97NumericString(acctStr);
        const expected = 97 - ((89 * bank + 15 * branch + 3 * acctMod) % 97);
        return expected === ribKey
            ? { status: 'verified', detail: 'France RIB Mod-97 Verified' }
            : { status: 'failed', detail: `France RIB Mod-97 failed (expected key ${String(expected).padStart(2, '0')}, got ${bban.slice(21, 23)})` };
    }

    if (cc === 'IT' && bban.length === 23) {
        const cin = bban[0];
        const rest = bban.slice(1);
        const oddMap: Record<string, number> = {
            '0': 1, '1': 0, '2': 5, '3': 7, '4': 9, '5': 13, '6': 15, '7': 17, '8': 19, '9': 21,
            A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18,
            N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23,
        };
        const evenMap: Record<string, number> = {
            '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
            A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 6, H: 7, I: 8, J: 9, K: 10, L: 11, M: 12,
            N: 13, O: 14, P: 15, Q: 16, R: 17, S: 18, T: 19, U: 20, V: 21, W: 22, X: 23, Y: 24, Z: 25,
        };
        let sum = 0;
        for (let i = 0; i < rest.length; i++) {
            const ch = rest[i];
            const val = i % 2 === 0 ? oddMap[ch] : evenMap[ch];
            if (val === undefined) return { status: 'failed', detail: 'Invalid character in Italy BBAN.' };
            sum += val;
        }
        const expectedCin = String.fromCharCode(65 + (sum % 26));
        return cin === expectedCin
            ? { status: 'verified', detail: 'Italy CIN Mod-26 Verified' }
            : { status: 'failed', detail: `Italy CIN check letter failed (expected "${expectedCin}", got "${cin}")` };
    }

    if (cc === 'ES' && bban.length === 20 && /^\d{20}$/.test(bban)) {
        const w = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
        const calcDc = (tenDigits: string) => {
            let s = 0;
            for (let i = 0; i < 10; i++) s += Number(tenDigits[i]) * w[i];
            const r = 11 - (s % 11);
            return r === 11 ? 0 : r === 10 ? 1 : r;
        };
        const dc1 = calcDc('00' + bban.slice(0, 8));
        const dc2 = calcDc(bban.slice(10, 20));
        const actual = bban.slice(8, 10);
        const expected = `${dc1}${dc2}`;
        return actual === expected
            ? { status: 'verified', detail: 'Spain DC Mod-11 Verified' }
            : { status: 'failed', detail: `Spain DC check digits failed (expected "${expected}", got "${actual}")` };
    }

    if (cc === 'NL' && bban.length === 14 && /^[A-Z]{4}\d{10}$/.test(bban)) {
        const bank = bban.slice(0, 4);
        const acct = bban.slice(4);
        // Legacy ING/Postbank short accounts (padded with 3+ leading zeros) are exempt from 11-proef
        if (bank === 'INGB' && acct.startsWith('000')) {
            return { status: 'not_applicable', detail: 'ING legacy account (exempt from 11-proef)' };
        }
        let s = 0;
        for (let i = 0; i < 10; i++) s += Number(acct[i]) * (10 - i);
        return s % 11 === 0
            ? { status: 'verified', detail: 'Netherlands 11-proef Verified' }
            : { status: 'failed', detail: 'Netherlands 11-proef account checksum failed' };
    }

    if (cc === 'BE' && bban.length === 12 && /^\d{12}$/.test(bban)) {
        const rem = mod97NumericString(bban.slice(0, 10));
        const expected = rem === 0 ? 97 : rem;
        const actual = Number(bban.slice(10, 12));
        return actual === expected
            ? { status: 'verified', detail: 'Belgium BBAN Mod-97 Verified' }
            : { status: 'failed', detail: `Belgium BBAN Mod-97 failed (expected ${String(expected).padStart(2, '0')}, got ${bban.slice(10, 12)})` };
    }

    if (cc === 'PT' && bban.length === 21 && /^\d{21}$/.test(bban)) {
        const rem = mod97NumericString(bban.slice(0, 19) + '00');
        const expected = 98 - rem;
        const actual = Number(bban.slice(19, 21));
        return actual === expected
            ? { status: 'verified', detail: 'Portugal NIB Mod-97 Verified' }
            : { status: 'failed', detail: `Portugal NIB Mod-97 failed (expected ${String(expected).padStart(2, '0')}, got ${bban.slice(19, 21)})` };
    }

    if (cc === 'NO' && bban.length === 11 && /^\d{11}$/.test(bban)) {
        const w = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
        let s = 0;
        for (let i = 0; i < 10; i++) s += Number(bban[i]) * w[i];
        const rem = 11 - (s % 11);
        const expected = rem === 11 ? 0 : rem;
        return expected !== 10 && expected === Number(bban[10])
            ? { status: 'verified', detail: 'Norway BBAN Mod-11 Verified' }
            : { status: 'failed', detail: 'Norway BBAN Mod-11 check digit failed' };
    }

    return { status: 'not_applicable', detail: 'ISO 7064 Mod-97 primary check' };
}

export function formatIbanPrint(electronic: string): string {
    return electronic.replace(/(.{4})/g, '$1 ').trim();
}

export function validateIban(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const warnings: string[] = [];
    const errors: string[] = [];
    let repairSuggestion: string | undefined;

    if (cleaned.length < 15 || cleaned.length > 34) {
        errors.push(`Invalid IBAN length (${cleaned.length} chars; ISO 13616 requires 15–34 characters).`);
    }
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(cleaned)) {
        errors.push('IBAN must start with 2 letters (Country), 2 digits (Check Digits), followed by alphanumeric BBAN.');
    }

    const cc = cleaned.slice(0, 2);
    const checkDigits = cleaned.slice(2, 4);
    const bban = cleaned.slice(4);
    const spec = IBAN_COUNTRIES[cc];

    if (!spec) {
        errors.push(`Country code "${cc}" is not an official ISO 13616 IBAN country.`);
    } else if (cleaned.length !== spec.length) {
        errors.push(`${spec.name} (${cc}) IBAN must be exactly ${spec.length} characters (found ${cleaned.length}).`);
    }

    const mod97 = errors.length === 0 ? computeIbanMod97(cleaned) : -1;
    const checksumOk = mod97 === 1;

    if (errors.length === 0 && !checksumOk) {
        errors.push(`ISO 7064 Mod-97-10 checksum failed (remainder = ${mod97}, expected 1).`);
        const zeroCheck = `${cc}00${bban}`;
        const zeroRem = computeIbanMod97(zeroCheck);
        if (zeroRem >= 0) {
            const expectedCd = String(98 - zeroRem).padStart(2, '0');
            if (expectedCd !== checkDigits) {
                repairSuggestion = `${cc}${expectedCd}${bban}`;
                warnings.push(`If only the check digits were mistyped, expected check digits for this BBAN are "${expectedCd}" → ${formatIbanPrint(repairSuggestion)}.`);
            }
        }
    }

    // National BBAN checksum (when structure & Mod-97 pass)
    const bbanCheck =
        errors.length === 0 && checksumOk
            ? verifyNationalBbanChecksum(cc, bban)
            : { status: 'not_applicable' as const, detail: 'ISO 7064 Mod-97 primary check' };

    if (bbanCheck.status === 'failed') {
        errors.push(`National BBAN Checksum Failed: ${bbanCheck.detail}.`);
    }

    const anatomy: AnatomySegment[] = [
        { label: 'Country', value: cc || '??', detail: spec ? spec.name : 'Unknown Country', tone: spec ? 'blue' : 'rose' },
        { label: 'Check Digits', value: checkDigits || '??', detail: checksumOk ? 'Mod-97 Verified (= 1)' : 'Checksum Failed', tone: checksumOk ? 'emerald' : 'rose' },
    ];

    if (spec && bban.length >= spec.bankLen) {
        const bankPart = bban.slice(0, spec.bankLen);
        const branchPart = spec.branchLen > 0 ? bban.slice(spec.bankLen, spec.bankLen + spec.branchLen) : '';
        const acctPart = bban.slice(spec.bankLen + spec.branchLen);
        anatomy.push({ label: 'Bank Code', value: bankPart, detail: `${spec.bankLen}-char national bank ID`, tone: 'neutral' });
        if (branchPart) {
            anatomy.push({ label: 'Branch / Sort', value: branchPart, detail: `${spec.branchLen}-char branch/sort code`, tone: 'neutral' });
        }
        if (acctPart) {
            anatomy.push({
                label: 'Account Number',
                value: acctPart,
                detail: bbanCheck.status === 'verified' ? bbanCheck.detail : `${acctPart.length}-char account identifier`,
                tone: bbanCheck.status === 'verified' ? 'emerald' : bbanCheck.status === 'failed' ? 'rose' : 'neutral',
            });
        }
    } else if (bban) {
        anatomy.push({ label: 'BBAN', value: bban, detail: 'Basic Bank Account Number', tone: 'neutral' });
    }

    return {
        raw,
        cleaned,
        formatted: formatIbanPrint(cleaned),
        kind: 'iban',
        kindLabel: 'IBAN (ISO 13616)',
        isValid: errors.length === 0 && checksumOk && bbanCheck.status !== 'failed',
        countryCode: spec ? spec.code : cc || null,
        countryName: spec ? spec.name : ISO_COUNTRY_NAMES[cc] || null,
        checksumVerified: checksumOk && bbanCheck.status !== 'failed',
        bbanChecksumStatus: bbanCheck.status,
        bbanChecksumDetail: bbanCheck.detail,
        sepaMember: spec?.sepa ?? false,
        warnings,
        errors,
        repairSuggestion,
        anatomy,
        metadata: {
            electronicFormat: cleaned,
            printFormat: formatIbanPrint(cleaned),
            xmlTag: `<IBAN>${cleaned}</IBAN>`,
            sepaEligible: spec?.sepa ? 'Yes (SEPA)' : 'No (International Wire)',
            expectedLength: spec ? String(spec.length) : 'Unknown',
            bbanChecksum: bbanCheck.detail,
        },
    };
}

// ============================================================================
// 5. SWIFT / BIC VALIDATOR (ISO 9362 + TEST/PASSIVE BIC ALERTS)
// ============================================================================

export function validateSwiftBic(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const warnings: string[] = [];
    const errors: string[] = [];

    if (cleaned.length !== 8 && cleaned.length !== 11) {
        errors.push(`SWIFT/BIC must be exactly 8 or 11 characters (found ${cleaned.length}).`);
    }
    if (!/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(cleaned)) {
        errors.push('Invalid ISO 9362 format: 4 letters (Bank) + 2 letters (Country) + 2 alphanumeric (Location) + optional 3 alphanumeric (Branch).');
    }

    const bankCode = cleaned.slice(0, 4);
    const cc = cleaned.slice(4, 6);
    const location = cleaned.slice(6, 8);
    const branch = cleaned.length === 11 ? cleaned.slice(8, 11) : 'XXX';
    const countryName = ISO_COUNTRY_NAMES[cc] || null;

    if (cc && !countryName) {
        errors.push(`"${cc}" is not a valid ISO 3166-1 alpha-2 country code.`);
    }

    if (location.length === 2 && location[1] === '0') {
        warnings.push('TEST / TRAINING BIC DETECTED (8th character is "0"): Cannot route live payments — high fraud/typo red flag.');
    } else if (location.length === 2 && location[1] === '1') {
        warnings.push('Passive SWIFT Participant (8th character is "1"): Bank is not directly connected to live SWIFT messaging.');
    }

    const isHeadOffice = cleaned.length === 8 || branch === 'XXX';
    const formatted = cleaned.length === 11
        ? `${bankCode} ${cc} ${location} ${branch}`
        : `${bankCode} ${cc} ${location}`;

    return {
        raw,
        cleaned,
        formatted: formatted.trim(),
        kind: 'swift_bic',
        kindLabel: 'SWIFT / BIC (ISO 9362)',
        isValid: errors.length === 0,
        countryCode: countryName ? cc : null,
        countryName,
        checksumVerified: false,
        warnings,
        errors,
        anatomy: [
            { label: 'Bank Code', value: bankCode || '????', detail: '4-letter institution code', tone: 'blue' },
            { label: 'Country', value: cc || '??', detail: countryName || 'Invalid ISO country', tone: countryName ? 'emerald' : 'rose' },
            {
                label: 'Location',
                value: location || '??',
                detail: location[1] === '0' ? 'Test/Training Code (Non-Live!)' : location[1] === '1' ? 'Passive Participant' : 'Active Location Code',
                tone: location[1] === '0' ? 'rose' : location[1] === '1' ? 'amber' : 'neutral',
            },
            {
                label: 'Branch',
                value: cleaned.length === 11 ? branch : 'XXX (Implied)',
                detail: isHeadOffice ? 'Primary / Head Office' : 'Specific Branch Office',
                tone: 'neutral',
            },
        ],
        metadata: {
            bic8: cleaned.slice(0, 8),
            bic11: cleaned.length === 8 ? `${cleaned}XXX` : cleaned,
            officeType: isHeadOffice ? 'Head Office' : `Branch (${branch})`,
            note: 'Format & ISO country verified offline (live registration requires licensed SWIFT directory).',
        },
    };
}

// ============================================================================
// 6. GLOBAL VAT / GST / TAX ID VALIDATOR (36+ COUNTRIES + REAL CHECKSUMS)
// ============================================================================

function checkLuhnDigits(digits: string): boolean {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
        let n = digits.charCodeAt(i) - 48;
        if (alt) {
            n *= 2;
            if (n > 9) n -= 9;
        }
        sum += n;
        alt = !alt;
    }
    return sum % 10 === 0;
}

/** India GSTIN Luhn Mod-36 checksum (official GSTN algorithm) */
export function verifyIndiaGstinChecksum(gstin: string): boolean {
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)) return false;
    const charset = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let sum = 0;
    for (let i = 0; i < 14; i++) {
        const codePoint = charset.indexOf(gstin[i]);
        if (codePoint < 0) return false;
        const factor = i % 2 === 0 ? 1 : 2;
        const product = codePoint * factor;
        sum += Math.floor(product / 36) + (product % 36);
    }
    const checkCodePoint = (36 - (sum % 36)) % 36;
    return gstin[14] === charset[checkCodePoint];
}

/** Australia ABN Weighted Mod-89 checksum (official ATO algorithm) */
export function verifyAustraliaAbnChecksum(abn: string): boolean {
    if (!/^\d{11}$/.test(abn)) return false;
    const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    let sum = 0;
    for (let i = 0; i < 11; i++) {
        const d = (abn.charCodeAt(i) - 48) - (i === 0 ? 1 : 0);
        sum += d * weights[i];
    }
    return sum % 89 === 0;
}

/** Austria AT UID (U + 8 digits) Mod-10 checksum */
export function verifyAtVatChecksum(body: string): boolean {
    if (!/^U\d{8}$/.test(body)) return false;
    const digits = body.slice(1);
    const weights = [1, 2, 1, 2, 1, 2, 1];
    let sum = 0;
    for (let i = 0; i < 7; i++) {
        const p = Number(digits[i]) * weights[i];
        sum += Math.floor(p / 10) + (p % 10);
    }
    const check = (10 - ((sum + 4) % 10)) % 10;
    return check === Number(digits[7]);
}

/** Spain ES VAT (NIF / NIE / CIF) official check-character algorithm */
export function verifyEsVatChecksum(body: string): boolean {
    if (body.length !== 9) return false;
    const nifLetters = 'TRWAGMYFPDXBNJZSQVHLCKE';
    // 1. Personal NIF (8 digits + letter)
    if (/^\d{8}[A-Z]$/.test(body)) {
        return nifLetters[Number(body.slice(0, 8)) % 23] === body[8];
    }
    // 2. Foreigner NIE (X/Y/Z + 7 digits + letter)
    if (/^[XYZ]\d{7}[A-Z]$/.test(body)) {
        const prefixMap: Record<string, string> = { X: '0', Y: '1', Z: '2' };
        const num = Number(prefixMap[body[0]] + body.slice(1, 8));
        return nifLetters[num % 23] === body[8];
    }
    // 3. Legal Entity CIF (Letter + 7 digits + control digit or letter)
    if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(body)) {
        const first = body[0];
        const digits = body.slice(1, 8);
        let evenSum = 0;
        let oddSum = 0;
        for (let i = 0; i < 7; i++) {
            const d = Number(digits[i]);
            if (i % 2 === 0) {
                const p = d * 2;
                oddSum += Math.floor(p / 10) + (p % 10);
            } else {
                evenSum += d;
            }
        }
        const total = evenSum + oddSum;
        const unit = total % 10;
        const control = unit === 0 ? 0 : 10 - unit;
        const controlLetter = 'JABCDEFGHI'[control];
        const actual = body[8];
        if ('NPQRSW'.includes(first)) return actual === controlLetter;
        if ('ABEH'.includes(first)) return actual === String(control);
        return actual === String(control) || actual === controlLetter;
    }
    return false;
}

/** Germany DE VAT ISO 7064 Mod 11,10 checksum */
function verifyDeVatChecksum(nineDigits: string): boolean {
    let product = 10;
    for (let i = 0; i < 8; i++) {
        let sum = (Number(nineDigits[i]) + product) % 10;
        if (sum === 0) sum = 10;
        product = (2 * sum) % 11;
    }
    const check = (11 - product) % 10;
    return check === Number(nineDigits[8]);
}

/** UK GB 9-digit VAT Mod-97 checksum (standard + 55 rule) */
function verifyGbVatChecksum(nineDigits: string): boolean {
    const weights = [8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += Number(nineDigits[i]) * weights[i];
    const lastTwo = Number(nineDigits.slice(7, 9));
    const check1 = (sum + lastTwo) % 97 === 0;
    const check2 = (sum + lastTwo + 55) % 97 === 0;
    return check1 || check2;
}

/** Belgium BE 10-digit Mod-97 checksum */
function verifyBeVatChecksum(tenDigits: string): boolean {
    const base = Number(tenDigits.slice(0, 8));
    const check = Number(tenDigits.slice(8, 10));
    return 97 - (base % 97) === check;
}

/** Poland PL 10-digit NIP weighted Mod-11 checksum */
function verifyPlVatChecksum(tenDigits: string): boolean {
    const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    let s = 0;
    for (let i = 0; i < 9; i++) s += Number(tenDigits[i]) * w[i];
    return s % 11 === Number(tenDigits[9]);
}

/** France FR numeric key Mod-97 checksum */
function verifyFrVatChecksum(elevenChars: string): boolean {
    const key = elevenChars.slice(0, 2);
    const siren = elevenChars.slice(2);
    if (!/^\d{9}$/.test(siren)) return false;
    if (/^\d{2}$/.test(key)) {
        const expected = (12 + 3 * (Number(siren) % 97)) % 97;
        return Number(key) === expected;
    }
    return /^[A-HJ-NP-Z0-9]{2}$/.test(key);
}

/** Netherlands NL Mod-97 (new 2020+ BTW-id) or legacy Mod-11 */
function verifyNlVatChecksum(body: string): boolean {
    if (!/^\d{9}B\d{2}$/.test(body)) return false;
    let sum = 0;
    for (let i = 0; i < 8; i++) sum += Number(body[i]) * (9 - i);
    sum -= Number(body[8]);
    if (sum % 11 === 0) return true;
    const full = 'NL' + body;
    let numStr = '';
    for (let i = 0; i < full.length; i++) {
        const c = full.charCodeAt(i);
        numStr += c >= 65 && c <= 90 ? String(c - 55) : full[i];
    }
    return mod97NumericString(numStr) === 1;
}

/** Switzerland CHE UID Mod-11 checksum */
function verifyChUidChecksum(nineDigits: string): boolean {
    const w = [5, 4, 3, 2, 7, 6, 5, 4];
    let s = 0;
    for (let i = 0; i < 8; i++) s += Number(nineDigits[i]) * w[i];
    const rem = 11 - (s % 11);
    const expected = rem === 11 ? 0 : rem;
    return expected !== 10 && expected === Number(nineDigits[8]);
}

interface EuVatRule {
    country: string;
    iso: string;
    regex: RegExp;
    desc: string;
    checksum?: (body: string) => boolean;
}

const EU_UK_VAT_RULES: Record<string, EuVatRule> = {
    AT: { country: 'Austria', iso: 'AT', regex: /^U\d{8}$/, desc: 'ATU + 8 digits', checksum: verifyAtVatChecksum },
    BE: { country: 'Belgium', iso: 'BE', regex: /^[01]\d{9}$/, desc: 'BE + 10 digits (leading 0 or 1)', checksum: verifyBeVatChecksum },
    BG: { country: 'Bulgaria', iso: 'BG', regex: /^\d{9,10}$/, desc: 'BG + 9 or 10 digits' },
    CY: { country: 'Cyprus', iso: 'CY', regex: /^\d{8}[A-Z]$/, desc: 'CY + 8 digits + 1 letter' },
    CZ: { country: 'Czechia', iso: 'CZ', regex: /^\d{8,10}$/, desc: 'CZ + 8, 9 or 10 digits' },
    DE: { country: 'Germany', iso: 'DE', regex: /^\d{9}$/, desc: 'DE + 9 digits', checksum: verifyDeVatChecksum },
    DK: {
        country: 'Denmark', iso: 'DK', regex: /^\d{8}$/, desc: 'DK + 8 digits', checksum: (b) => {
            const w = [2, 7, 6, 5, 4, 3, 2, 1];
            return w.reduce((acc, wt, i) => acc + Number(b[i]) * wt, 0) % 11 === 0;
        },
    },
    EE: { country: 'Estonia', iso: 'EE', regex: /^\d{9}$/, desc: 'EE + 9 digits' },
    EL: {
        country: 'Greece', iso: 'GR', regex: /^\d{9}$/, desc: 'EL (Greece VAT prefix) + 9 digits', checksum: (b) => {
            let s = 0;
            for (let i = 0; i < 8; i++) s += Number(b[i]) * Math.pow(2, 8 - i);
            return (s % 11) % 10 === Number(b[8]);
        },
    },
    ES: { country: 'Spain', iso: 'ES', regex: /^[A-Z0-9]\d{7}[A-Z0-9]$/, desc: 'ES + NIF/NIE/CIF (9 chars)', checksum: verifyEsVatChecksum },
    FI: {
        country: 'Finland', iso: 'FI', regex: /^\d{8}$/, desc: 'FI + 8 digits', checksum: (b) => {
            const w = [7, 9, 10, 5, 8, 4, 2];
            const r = 11 - (w.reduce((a, wt, i) => a + Number(b[i]) * wt, 0) % 11);
            return r !== 10 && (r === 11 ? 0 : r) === Number(b[7]);
        },
    },
    FR: { country: 'France', iso: 'FR', regex: /^[A-HJ-NP-Z0-9]{2}\d{9}$/, desc: 'FR + 2 chars + 9-digit SIREN', checksum: verifyFrVatChecksum },
    GB: { country: 'United Kingdom', iso: 'GB', regex: /^(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/, desc: 'GB + 9 or 12 digits (or GD/HA)', checksum: (b) => (/^\d{9}$/.test(b) ? verifyGbVatChecksum(b) : /^\d{12}$/.test(b) ? verifyGbVatChecksum(b.slice(0, 9)) : true) },
    HR: { country: 'Croatia', iso: 'HR', regex: /^\d{11}$/, desc: 'HR + 11 digits' },
    HU: { country: 'Hungary', iso: 'HU', regex: /^\d{8}$/, desc: 'HU + 8 digits' },
    IE: { country: 'Ireland', iso: 'IE', regex: /^(\d{7}[A-W]{1,2}|\d[A-Z+*]\d{5}[A-W])$/, desc: 'IE + 8 or 9 chars' },
    IT: { country: 'Italy', iso: 'IT', regex: /^\d{11}$/, desc: 'IT + 11 digits', checksum: checkLuhnDigits },
    LT: { country: 'Lithuania', iso: 'LT', regex: /^(\d{9}|\d{12})$/, desc: 'LT + 9 or 12 digits' },
    LU: { country: 'Luxembourg', iso: 'LU', regex: /^\d{8}$/, desc: 'LU + 8 digits', checksum: (b) => Number(b.slice(0, 6)) % 89 === Number(b.slice(6, 8)) },
    LV: { country: 'Latvia', iso: 'LV', regex: /^\d{11}$/, desc: 'LV + 11 digits' },
    MT: { country: 'Malta', iso: 'MT', regex: /^\d{8}$/, desc: 'MT + 8 digits' },
    NL: { country: 'Netherlands', iso: 'NL', regex: /^\d{9}B\d{2}$/, desc: 'NL + 9 digits + B + 2 digits', checksum: verifyNlVatChecksum },
    PL: { country: 'Poland', iso: 'PL', regex: /^\d{10}$/, desc: 'PL + 10-digit NIP', checksum: verifyPlVatChecksum },
    PT: {
        country: 'Portugal', iso: 'PT', regex: /^\d{9}$/, desc: 'PT + 9-digit NIF', checksum: (b) => {
            let s = 0;
            for (let i = 0; i < 8; i++) s += Number(b[i]) * (9 - i);
            const r = 11 - (s % 11);
            return (r >= 10 ? 0 : r) === Number(b[8]);
        },
    },
    RO: { country: 'Romania', iso: 'RO', regex: /^\d{2,10}$/, desc: 'RO + 2 to 10 digits' },
    SE: { country: 'Sweden', iso: 'SE', regex: /^\d{10}01$/, desc: 'SE + 10 digits + 01', checksum: (b) => checkLuhnDigits(b.slice(0, 10)) },
    SI: { country: 'Slovenia', iso: 'SI', regex: /^\d{8}$/, desc: 'SI + 8 digits' },
    SK: { country: 'Slovakia', iso: 'SK', regex: /^\d{10}$/, desc: 'SK + 10 digits', checksum: (b) => Number(b) % 11 === 0 },
};

const VALID_US_EIN_PREFIXES = new Set([
    '01', '02', '03', '04', '05', '06', '10', '11', '12', '13', '14', '15', '16', '20', '21', '22', '23', '24', '25', '26', '27',
    '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '50', '51',
    '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62', '63', '64', '65', '66', '67', '68', '71', '72', '73', '74',
    '75', '76', '77', '80', '81', '82', '83', '84', '85', '86', '87', '88', '90', '91', '92', '93', '94', '95', '98', '99',
]);

export function validateGlobalVatTaxId(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const warnings: string[] = [];
    const errors: string[] = [];

    // 1. India GSTIN (15-char: 2-digit state + 10-char PAN + reg + Z + checksum)
    if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(cleaned)) {
        const stateCode = cleaned.slice(0, 2);
        const pan = cleaned.slice(2, 12);
        const entityChar = cleaned[5];
        const checksumOk = verifyIndiaGstinChecksum(cleaned);
        const stateName = INDIA_GST_STATES[stateCode];
        if (!stateName) errors.push(`Unknown India GST State/UT code "${stateCode}".`);
        if (!checksumOk) errors.push('India GSTIN Luhn Mod-36 check digit failed.');

        return {
            raw,
            cleaned,
            formatted: `${stateCode}-${pan}-${cleaned.slice(12)}`,
            kind: 'vat_tax_id',
            kindLabel: 'India GSTIN (Tax ID)',
            isValid: errors.length === 0 && checksumOk,
            countryCode: 'IN',
            countryName: 'India',
            checksumVerified: checksumOk,
            warnings,
            errors,
            anatomy: [
                { label: 'State / UT', value: stateCode, detail: stateName || 'Invalid State Code', tone: stateName ? 'blue' : 'rose' },
                { label: 'PAN', value: pan, detail: `Entity: ${INDIA_PAN_ENTITY[entityChar] || 'Business'}`, tone: 'neutral' },
                { label: 'Reg # / Z', value: cleaned.slice(12, 14), detail: 'Registration index + fixed Z', tone: 'neutral' },
                { label: 'Check Digit', value: cleaned[14], detail: checksumOk ? 'Luhn Mod-36 Verified' : 'Checksum Failed', tone: checksumOk ? 'emerald' : 'rose' },
            ],
            metadata: {
                state: stateName || 'Unknown',
                entityType: INDIA_PAN_ENTITY[entityChar] || 'Unknown',
            },
        };
    }

    // 2. Switzerland UID (CHE + 9 digits + optional MWST/TVA/IVA)
    const chMatch = cleaned.match(/^CHE(\d{9})(MWST|TVA|IVA)?$/);
    if (chMatch) {
        const digits = chMatch[1];
        const suffix = chMatch[2] || 'MWST';
        const checksumOk = verifyChUidChecksum(digits);
        if (!checksumOk) errors.push('Switzerland CHE-UID Mod-11 check digit failed.');
        return {
            raw,
            cleaned,
            formatted: `CHE-${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)} ${suffix}`,
            kind: 'vat_tax_id',
            kindLabel: 'Switzerland UID / MWST',
            isValid: checksumOk,
            countryCode: 'CH',
            countryName: 'Switzerland',
            checksumVerified: checksumOk,
            warnings,
            errors,
            anatomy: [
                { label: 'Prefix', value: 'CHE', detail: 'Swiss Federal UID', tone: 'blue' },
                { label: 'UID Digits', value: digits, detail: checksumOk ? 'Mod-11 Verified' : 'Checksum Failed', tone: checksumOk ? 'emerald' : 'rose' },
                { label: 'VAT Suffix', value: suffix, detail: 'MWST / TVA / IVA', tone: 'neutral' },
            ],
            metadata: { authority: 'Swiss Federal Statistical Office (UID)' },
        };
    }

    // 3. Singapore GST / UEN (M2/M9 + 7 digits + letter, or SG + 19/20YY + 5 digits + letter, or TYY + 2 letters + 4 digits + letter)
    const sgBody = cleaned.startsWith('SG') ? cleaned.slice(2) : cleaned;
    const isSgGst =
        /^M[29]\d{7}[A-Z]$/.test(sgBody) ||
        /^(19|20)\d{7}[A-Z]$/.test(sgBody) ||
        /^T\d{2}[A-Z]{2}\d{4}[A-Z]$/.test(sgBody) ||
        (cleaned.startsWith('SG') && /^\d{8}[A-Z]$/.test(sgBody));
    if (isSgGst) {
        const regType = sgBody.startsWith('M')
            ? 'IRAS GST Registration (M-Prefix)'
            : sgBody.startsWith('T')
                ? 'Singapore UEN (Entity Type)'
                : 'Singapore ACRA UEN / GST';
        return {
            raw,
            cleaned: sgBody,
            formatted: sgBody.startsWith('M') ? `${sgBody.slice(0, 2)}-${sgBody.slice(2, 9)}-${sgBody[9]}` : sgBody,
            kind: 'vat_tax_id',
            kindLabel: 'Singapore GST / UEN',
            isValid: true,
            countryCode: 'SG',
            countryName: 'Singapore',
            checksumVerified: false,
            warnings: ['Format verified offline; confirm live GST registration on IRAS myTax Portal.'],
            errors: [],
            anatomy: [
                { label: 'Jurisdiction', value: 'SG', detail: 'Singapore (IRAS / ACRA)', tone: 'blue' },
                { label: 'GST / UEN ID', value: sgBody, detail: regType, tone: 'emerald' },
            ],
            metadata: { authority: 'Inland Revenue Authority of Singapore (IRAS)', registrationType: regType },
        };
    }

    // 4. Australia ABN (11 digits, optionally prefixed with ABN)
    const abnBody = cleaned.startsWith('ABN') ? cleaned.slice(3) : cleaned;
    if (/^\d{11}$/.test(abnBody)) {
        const checksumOk = verifyAustraliaAbnChecksum(abnBody);
        if (!checksumOk) errors.push('Australia ABN Weighted Mod-89 checksum failed.');
        return {
            raw,
            cleaned: abnBody,
            formatted: `${abnBody.slice(0, 2)} ${abnBody.slice(2, 5)} ${abnBody.slice(5, 8)} ${abnBody.slice(8, 11)}`,
            kind: 'vat_tax_id',
            kindLabel: 'Australia ABN (Tax ID)',
            isValid: checksumOk,
            countryCode: 'AU',
            countryName: 'Australia',
            checksumVerified: checksumOk,
            warnings,
            errors,
            anatomy: [
                { label: 'Check Prefix', value: abnBody.slice(0, 2), detail: 'Mod-89 check digits', tone: checksumOk ? 'emerald' : 'rose' },
                { label: 'Entity Number', value: abnBody.slice(2), detail: '9-digit ATO business identifier', tone: 'blue' },
            ],
            metadata: { authority: 'Australian Taxation Office (ATO)' },
        };
    }

    // 5. US EIN (XX-XXXXXXX or EIN prefixed)
    const einMatch = raw.trim().match(/^(?:EIN[\s:-]*)?(\d{2})-(\d{7})$/i);
    if (einMatch) {
        const prefix = einMatch[1];
        const body = einMatch[2];
        const validPrefix = VALID_US_EIN_PREFIXES.has(prefix);
        if (!validPrefix) errors.push(`IRS EIN prefix "${prefix}" is not an assigned campus prefix.`);
        return {
            raw,
            cleaned: `${prefix}${body}`,
            formatted: `${prefix}-${body}`,
            kind: 'vat_tax_id',
            kindLabel: 'US IRS EIN (Tax ID)',
            isValid: validPrefix,
            countryCode: 'US',
            countryName: 'United States',
            checksumVerified: false,
            warnings,
            errors,
            anatomy: [
                { label: 'IRS Prefix', value: prefix, detail: validPrefix ? 'Valid IRS Campus Prefix' : 'Unassigned Prefix', tone: validPrefix ? 'emerald' : 'rose' },
                { label: 'Serial', value: body, detail: '7-digit employer identifier', tone: 'blue' },
            ],
            metadata: { authority: 'Internal Revenue Service (IRS)' },
        };
    }

    // 6. GCC TRN (UAE 15 digits starting 100, Saudi 15 digits starting 3)
    const trnBody = cleaned.replace(/^(TRN|AE|SA)/, '');
    if (/^(100\d{12}|3\d{14})$/.test(trnBody)) {
        const isUae = trnBody.startsWith('100');
        return {
            raw,
            cleaned: trnBody,
            formatted: `${trnBody.slice(0, 3)} ${trnBody.slice(3, 7)} ${trnBody.slice(7, 11)} ${trnBody.slice(11)}`,
            kind: 'vat_tax_id',
            kindLabel: isUae ? 'UAE VAT TRN (15-Digit)' : 'Saudi ZATCA VAT TRN (15-Digit)',
            isValid: true,
            countryCode: isUae ? 'AE' : 'SA',
            countryName: isUae ? 'United Arab Emirates' : 'Saudi Arabia',
            checksumVerified: false,
            warnings: ['Format verified offline; confirm live registration on FTA (UAE) or ZATCA (KSA).'],
            errors: [],
            anatomy: [
                { label: 'GCC Prefix', value: trnBody.slice(0, 3), detail: isUae ? 'UAE FTA Prefix (100)' : 'Saudi ZATCA Prefix (3xx)', tone: 'blue' },
                { label: 'Taxpayer Serial', value: trnBody.slice(3), detail: '12-digit TRN body', tone: 'neutral' },
            ],
            metadata: { authority: isUae ? 'UAE Federal Tax Authority (FTA)' : 'Saudi ZATCA' },
        };
    }

    // 7. Canada BN / GST (9 digits + RT + 4 digits)
    const caBnMatch = cleaned.match(/^(\d{9})RT(\d{4})$/);
    if (caBnMatch) {
        const luhnOk = checkLuhnDigits(caBnMatch[1]);
        if (!luhnOk) errors.push('Canada Business Number (first 9 digits) failed Luhn checksum.');
        return {
            raw,
            cleaned,
            formatted: `${caBnMatch[1]} RT ${caBnMatch[2]}`,
            kind: 'vat_tax_id',
            kindLabel: 'Canada GST/HST Business Number',
            isValid: luhnOk,
            countryCode: 'CA',
            countryName: 'Canada',
            checksumVerified: luhnOk,
            warnings,
            errors,
            anatomy: [
                { label: 'BN (9-Digit)', value: caBnMatch[1], detail: luhnOk ? 'Luhn Verified' : 'Luhn Failed', tone: luhnOk ? 'emerald' : 'rose' },
                { label: 'Program', value: 'RT', detail: 'GST/HST Account', tone: 'blue' },
                { label: 'Ref #', value: caBnMatch[2], detail: '4-digit program reference', tone: 'neutral' },
            ],
            metadata: { authority: 'Canada Revenue Agency (CRA)' },
        };
    }

    // 8. South Africa VAT (ZA + 10 digits starting with 4)
    const zaMatch = cleaned.match(/^ZA(4\d{9})$/);
    if (zaMatch) {
        return {
            raw,
            cleaned: `ZA${zaMatch[1]}`,
            formatted: `ZA ${zaMatch[1]}`,
            kind: 'vat_tax_id',
            kindLabel: 'South Africa SARS VAT Number',
            isValid: true,
            countryCode: 'ZA',
            countryName: 'South Africa',
            checksumVerified: false,
            warnings: ['Format verified offline; confirm live status on SARS eFiling.'],
            errors: [],
            anatomy: [
                { label: 'Country', value: 'ZA', detail: 'South Africa', tone: 'blue' },
                { label: 'VAT Number', value: zaMatch[1], detail: '10-digit SARS VAT (starts with 4)', tone: 'emerald' },
            ],
            metadata: { authority: 'South African Revenue Service (SARS)' },
        };
    }

    // 9. EU-27 + UK VAT Numbers
    const prefix = cleaned.slice(0, 2);
    const body = cleaned.slice(2);
    if (prefix === 'GR') {
        warnings.push('Greece uses VAT prefix "EL" (not ISO "GR"). Checked using EL rules.');
    }
    const effectivePrefix = prefix === 'GR' ? 'EL' : prefix;
    const rule = EU_UK_VAT_RULES[effectivePrefix];

    if (!rule) {
        return {
            raw,
            cleaned,
            formatted: cleaned,
            kind: 'vat_tax_id',
            kindLabel: 'VAT / Tax ID',
            isValid: false,
            countryCode: null,
            countryName: null,
            checksumVerified: false,
            warnings,
            errors: [`Unrecognized VAT/Tax ID prefix "${prefix}". Supported: EU-27, UK (GB), India GSTIN, Australia ABN, US EIN, UAE/KSA TRN, Switzerland CHE, Canada BN, South Africa ZA, Singapore GST.`],
            anatomy: [{ label: 'Input', value: cleaned || raw, detail: 'Unrecognized tax ID format', tone: 'rose' }],
            metadata: {},
        };
    }

    const isAllZeroDigits = /^0+$/.test(body.replace(/[^0-9]/g, ''));
    const formatOk = rule.regex.test(body) && !isAllZeroDigits;
    if (!formatOk) {
        errors.push(
            isAllZeroDigits
                ? `${rule.country} (${effectivePrefix}) VAT number cannot be all zeros.`
                : `Invalid ${rule.country} VAT format. Expected: ${rule.desc}.`
        );
    }
    const hasChecksum = Boolean(rule.checksum);
    const checksumOk = formatOk && rule.checksum ? rule.checksum(body) : false;
    if (formatOk && hasChecksum && !checksumOk) {
        errors.push(`${rule.country} (${effectivePrefix}) VAT algorithmic check digit failed.`);
    }
    if (effectivePrefix === 'GB') {
        warnings.push('Post-Brexit UK VAT numbers are verified via HMRC (not EU VIES).');
    }

    return {
        raw,
        cleaned: `${effectivePrefix}${body}`,
        formatted: `${effectivePrefix} ${body}`,
        kind: 'vat_tax_id',
        kindLabel: `${rule.country} VAT ID`,
        isValid: formatOk && (!hasChecksum || checksumOk),
        countryCode: rule.iso,
        countryName: rule.country,
        checksumVerified: hasChecksum ? checksumOk : false,
        warnings,
        errors,
        anatomy: [
            { label: 'VAT Prefix', value: effectivePrefix, detail: rule.country, tone: 'blue' },
            {
                label: 'Registration Body',
                value: body || '—',
                detail: !formatOk ? `Expected: ${rule.desc}` : hasChecksum ? (checksumOk ? 'Format + Checksum Verified' : 'Checksum Failed') : 'Official Format Verified',
                tone: !formatOk || (hasChecksum && !checksumOk) ? 'rose' : 'emerald',
            },
        ],
        metadata: {
            expectedPattern: rule.desc,
            verificationNote: 'Offline structure & check-digit validation (live registration requires VIES / HMRC).',
        },
    };
}

// ============================================================================
// 7. 6 GLOBAL DOMESTIC BANK ROUTING VALIDATORS
//    (US ABA, UK SORT, AU BSB, IN IFSC, CA EFT, NZ BANK ACCOUNT)
// ============================================================================

export function validateUsAbaRouting(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!/^\d{9}$/.test(cleaned)) {
        errors.push(`US ABA Routing Number must be exactly 9 digits (found ${cleaned.length}).`);
    }

    const d = cleaned.split('').map(Number);
    const districtNum = Number(cleaned.slice(0, 2));
    const validDistrict =
        (districtNum >= 1 && districtNum <= 12) ||
        (districtNum >= 21 && districtNum <= 32) ||
        (districtNum >= 61 && districtNum <= 72) ||
        districtNum === 80;

    if (cleaned.length === 9 && !validDistrict) {
        errors.push(`Invalid Federal Reserve District prefix "${cleaned.slice(0, 2)}" (must be 01–12, 21–32, 61–72, or 80).`);
    }

    const weightedSum =
        cleaned.length === 9
            ? 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])
            : -1;
    const checksumOk = weightedSum >= 0 && weightedSum % 10 === 0;
    if (cleaned.length === 9 && !checksumOk) {
        errors.push('Federal Reserve Weighted Mod-10 checksum failed.');
    }

    const railType =
        districtNum >= 1 && districtNum <= 12
            ? 'Primary Federal Reserve Bank'
            : districtNum >= 21 && districtNum <= 32
                ? 'Thrift / Credit Union'
                : districtNum >= 61 && districtNum <= 72
                    ? 'Electronic / ACH Processing'
                    : districtNum === 80
                        ? 'Traveler\'s Check'
                        : 'Unknown District';

    return {
        raw,
        cleaned,
        formatted: cleaned.length === 9 ? `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned[8]}` : cleaned,
        kind: 'us_aba',
        kindLabel: 'US ABA Routing Number (RTN)',
        isValid: errors.length === 0 && checksumOk,
        countryCode: 'US',
        countryName: 'United States',
        checksumVerified: checksumOk,
        warnings,
        errors,
        anatomy: [
            { label: 'Fed Reserve', value: cleaned.slice(0, 4), detail: railType, tone: validDistrict ? 'blue' : 'rose' },
            { label: 'ABA Bank ID', value: cleaned.slice(4, 8), detail: 'Institution identifier', tone: 'neutral' },
            { label: 'Check Digit', value: cleaned[8] || '?', detail: checksumOk ? 'Fed Mod-10 Verified' : 'Checksum Failed', tone: checksumOk ? 'emerald' : 'rose' },
        ],
        metadata: { fedDistrictType: railType },
    };
}

export function validateUkSortCode(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const valid = /^\d{6}$/.test(cleaned);
    return {
        raw,
        cleaned,
        formatted: valid ? `${cleaned.slice(0, 2)}-${cleaned.slice(2, 4)}-${cleaned.slice(4, 6)}` : cleaned,
        kind: 'uk_sort_code',
        kindLabel: 'UK Bank Sort Code',
        isValid: valid,
        countryCode: 'GB',
        countryName: 'United Kingdom',
        checksumVerified: false,
        warnings: [],
        errors: valid ? [] : ['UK Sort Code must be exactly 6 digits (XX-XX-XX).'],
        anatomy: [
            { label: 'Bank Prefix', value: cleaned.slice(0, 2), detail: 'UK clearing bank identifier', tone: 'blue' },
            { label: 'Branch Code', value: cleaned.slice(2, 6), detail: '4-digit branch routing code', tone: 'neutral' },
        ],
        metadata: { rail: 'Faster Payments / BACS / CHAPS' },
    };
}

export function validateAuBsb(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const valid = /^\d{6}$/.test(cleaned);
    const bankPrefix = cleaned.slice(0, 2);
    const bankName = AU_BSB_BANKS[bankPrefix] || 'Australian Financial Institution';
    return {
        raw,
        cleaned,
        formatted: valid ? `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}` : cleaned,
        kind: 'au_bsb',
        kindLabel: 'Australia BSB Number',
        isValid: valid,
        countryCode: 'AU',
        countryName: 'Australia',
        checksumVerified: false,
        warnings: [],
        errors: valid ? [] : ['Australia BSB must be exactly 6 digits (XXX-XXX).'],
        anatomy: [
            { label: 'Bank Group', value: bankPrefix, detail: bankName, tone: 'blue' },
            { label: 'State', value: cleaned[2] || '?', detail: 'State / Territory code', tone: 'neutral' },
            { label: 'Branch', value: cleaned.slice(3, 6), detail: '3-digit branch code', tone: 'neutral' },
        ],
        metadata: { inferredBank: bankName },
    };
}

export function validateIndiaIfsc(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const valid = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleaned);
    const bankCode = cleaned.slice(0, 4);
    const bankName = IN_IFSC_BANKS[bankCode] || `${bankCode} (Indian Bank)`;
    const errors: string[] = [];
    if (cleaned.length !== 11) errors.push(`India IFSC must be 11 characters (found ${cleaned.length}).`);
    else if (cleaned[4] !== '0') errors.push('The 5th character of an India IFSC code must always be "0" (zero).');
    else if (!valid) errors.push('Invalid IFSC format: 4 letters (Bank) + "0" + 6 alphanumeric (Branch).');

    return {
        raw,
        cleaned,
        formatted: valid ? `${bankCode}-0-${cleaned.slice(5)}` : cleaned,
        kind: 'in_ifsc',
        kindLabel: 'India IFSC Code (NEFT/RTGS/IMPS)',
        isValid: valid,
        countryCode: 'IN',
        countryName: 'India',
        checksumVerified: false,
        warnings: [],
        errors,
        anatomy: [
            { label: 'Bank Code', value: bankCode, detail: bankName, tone: 'blue' },
            { label: 'Reserved', value: cleaned[4] || '?', detail: cleaned[4] === '0' ? 'Fixed Zero (Valid)' : 'Must be 0', tone: cleaned[4] === '0' ? 'emerald' : 'rose' },
            { label: 'Branch', value: cleaned.slice(5), detail: '6-char RBI branch code', tone: 'neutral' },
        ],
        metadata: { bankName },
    };
}

export function validateCanadaEft(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const match = cleaned.match(/^0?(\d{3})(\d{5})$/);
    const valid = Boolean(match);
    const inst = match ? match[1] : '';
    const transit = match ? match[2] : '';
    const bankName = CA_INSTITUTIONS[inst] || 'Canadian Financial Institution';

    return {
        raw,
        cleaned: valid ? `0${inst}${transit}` : cleaned,
        formatted: valid ? `0-${inst}-${transit}` : cleaned,
        kind: 'ca_eft',
        kindLabel: 'Canada EFT Routing (Institution + Transit)',
        isValid: valid,
        countryCode: 'CA',
        countryName: 'Canada',
        checksumVerified: false,
        warnings: [],
        errors: valid ? [] : ['Canada EFT routing must be 8 digits (III-TTTTT) or 9 digits (0-III-TTTTT).'],
        anatomy: [
            { label: 'Institution', value: inst || '???', detail: bankName, tone: 'blue' },
            { label: 'Transit #', value: transit || '?????', detail: '5-digit branch transit number', tone: 'neutral' },
        ],
        metadata: { bankName },
    };
}

export function validateNzBankAccount(raw: string): ValidationResult {
    const cleaned = normalizeRawCode(raw);
    const match = cleaned.match(/^(\d{2})(\d{4})(\d{7})(\d{2,3})$/);
    const valid = Boolean(match);
    const bankId = match ? match[1] : cleaned.slice(0, 2);
    const branch = match ? match[2] : '';
    const base = match ? match[3] : '';
    const suffix = match ? match[4] : '';
    const bankName = NZ_BANKS[bankId] || 'New Zealand Financial Institution';

    return {
        raw,
        cleaned,
        formatted: valid ? `${bankId}-${branch}-${base}-${suffix}` : cleaned,
        kind: 'nz_bank',
        kindLabel: 'New Zealand Bank Account (Payments NZ)',
        isValid: valid,
        countryCode: 'NZ',
        countryName: 'New Zealand',
        checksumVerified: false,
        warnings: [],
        errors: valid ? [] : ['New Zealand bank account must be 15 or 16 digits (BB-bbbb-AAAAAAA-SS/SSS).'],
        anatomy: [
            { label: 'Bank ID', value: bankId || '??', detail: bankName, tone: 'blue' },
            { label: 'Branch', value: branch || '????', detail: '4-digit branch code', tone: 'neutral' },
            { label: 'Base Account', value: base || '???????', detail: '7-digit account base', tone: 'neutral' },
            { label: 'Suffix', value: suffix || '??', detail: '2–3 digit account suffix', tone: 'neutral' },
        ],
        metadata: { bankName, rail: 'Payments NZ / Direct Credit' },
    };
}

// ============================================================================
// 8. SMART AUTO-DETECTOR & UNIFIED ENTRY POINT
// ============================================================================

export function detectIdentifierKind(raw: string): ResolvedIdentifierKind {
    const trimmed = String(raw ?? '').trim();
    const c = normalizeRawCode(trimmed);
    if (!c) return 'unknown';

    // 1. IBAN: starts with known 2-letter IBAN country + 2 digits and length >= 15
    if (c.length >= 15 && c.length <= 34 && /^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(c) && IBAN_COUNTRIES[c.slice(0, 2)]) {
        return 'iban';
    }

    // 2. India GSTIN (15 chars)
    if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(c)) return 'vat_tax_id';

    // 3. India IFSC (11 chars: 4 letters + '0' + 6 alnum)
    if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(c)) return 'in_ifsc';

    // 4. Switzerland UID
    if (/^CHE\d{9}(MWST|TVA|IVA)?$/.test(c)) return 'vat_tax_id';

    // 5. Singapore GST / UEN (M2/M9 + 7 digits + letter, or SG prefix, or 19/20YY + 5 digits + letter, or TYY + 2 letters + 4 digits + letter)
    if (
        /^(?:SG)?M[29]\d{7}[A-Z]$/.test(c) ||
        /^SG(?:(19|20)\d{7}[A-Z]|T\d{2}[A-Z]{2}\d{4}[A-Z]|\d{8}[A-Z])$/.test(c) ||
        /^(19|20)\d{7}[A-Z]$/.test(c) ||
        /^T\d{2}[A-Z]{2}\d{4}[A-Z]$/.test(c)
    ) {
        return 'vat_tax_id';
    }

    // 6. Canada BN/GST
    if (/^\d{9}RT\d{4}$/.test(c)) return 'vat_tax_id';

    // 7. US EIN (explicit hyphenated XX-XXXXXXX)
    if (/^(?:EIN[\s:-]*)?\d{2}-\d{7}$/i.test(trimmed)) return 'vat_tax_id';

    // 8. EU/UK/ZA VAT IDs vs. short-typo IBAN disambiguation
    const p2 = c.slice(0, 2);
    const vatRuleForP2 = EU_UK_VAT_RULES[p2 === 'GR' ? 'EL' : p2];
    if (
        c.length >= 12 &&
        c.length < 15 &&
        /^[A-Z]{2}\d{2}[A-Z0-9]{8,10}$/.test(c) &&
        IBAN_COUNTRIES[p2] &&
        !(vatRuleForP2 && vatRuleForP2.regex.test(c.slice(2)))
    ) {
        return 'iban';
    }
    if ((EU_UK_VAT_RULES[p2] || p2 === 'GR' || p2 === 'ZA') && c.length >= 4 && c.length <= 15) {
        if (!(/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(c) && ISO_COUNTRY_NAMES[c.slice(4, 6)])) {
            return 'vat_tax_id';
        }
    }

    // 9. SWIFT / BIC (8 or 11 chars)
    if ((c.length === 8 || c.length === 11) && /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(c) && ISO_COUNTRY_NAMES[c.slice(4, 6)]) {
        return 'swift_bic';
    }

    // 10. New Zealand Bank Account (BB-bbbb-AAAAAAA-SS/SSS)
    if (/^\d{2}-\d{4}-\d{7}-\d{2,3}$/.test(trimmed)) return 'nz_bank';

    // 11. GCC TRN (15 digits starting 100 or 3)
    if (/^(?:TRN|AE|SA)?(100\d{12}|3\d{14})$/.test(c)) return 'vat_tax_id';

    // 12. Australia ABN (11 digits or ABN prefix)
    if (/^(?:ABN)?\d{11}$/.test(c)) return 'vat_tax_id';

    // 13. UK Sort Code (XX-XX-XX) vs Australia BSB (XXX-XXX)
    if (/^\d{2}-\d{2}-\d{2}$/.test(trimmed)) return 'uk_sort_code';
    if (/^\d{3}-\d{3}$/.test(trimmed)) return 'au_bsb';

    // 14. Canada EFT (0-III-TTTTT or III-TTTTT)
    if (/^0-\d{3}-\d{5}$/.test(trimmed) || /^\d{3}-\d{5}$/.test(trimmed)) return 'ca_eft';
    if (/^00\d{7}$/.test(c)) return 'ca_eft';

    // 15. US ABA Routing (9 digits)
    if (/^\d{9}$/.test(c)) return 'us_aba';

    // 16. 6 digits without dashes default to UK Sort Code
    if (/^\d{6}$/.test(c)) return 'uk_sort_code';

    // 17. Fallback IBAN check if starts with 2 letters + 2 digits
    if (/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(c)) return 'iban';

    return 'unknown';
}

export function validateIdentifier(raw: string, mode: IdentifierKind = 'auto'): ValidationResult {
    const resolved = mode === 'auto' ? detectIdentifierKind(raw) : mode;
    switch (resolved) {
        case 'iban':
            return validateIban(raw);
        case 'swift_bic':
            return validateSwiftBic(raw);
        case 'vat_tax_id':
            return validateGlobalVatTaxId(raw);
        case 'us_aba':
            return validateUsAbaRouting(raw);
        case 'uk_sort_code':
            return validateUkSortCode(raw);
        case 'au_bsb':
            return validateAuBsb(raw);
        case 'in_ifsc':
            return validateIndiaIfsc(raw);
        case 'ca_eft':
            return validateCanadaEft(raw);
        case 'nz_bank':
            return validateNzBankAccount(raw);
        default: {
            const cleaned = normalizeRawCode(raw);
            return {
                raw,
                cleaned,
                formatted: cleaned,
                kind: 'unknown',
                kindLabel: 'Unrecognized Format',
                isValid: false,
                countryCode: null,
                countryName: null,
                checksumVerified: false,
                warnings: [],
                errors: ['Could not auto-detect format. Select a specific rail (IBAN, SWIFT/BIC, VAT ID, US ABA, UK Sort, AU BSB, India IFSC, CA EFT, or NZ Bank) or check for missing characters.'],
                anatomy: [{ label: 'Input', value: cleaned || '(empty)', detail: 'Unknown structure', tone: 'rose' }],
                metadata: {},
            };
        }
    }
}

// ============================================================================
// 9. SEPA ISO 20022 pain.001 XML PAYMENT FILE PARSER
// ============================================================================

function decodeXmlEntities(s: string): string {
    return s
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .trim();
}

function extractXmlTag(block: string, tagName: string): string | undefined {
    const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tagName}>`, 'i');
    const m = block.match(re);
    return m ? decodeXmlEntities(m[1]) : undefined;
}

/**
 * Extracts all creditor payment instructions (<CdtTrfTxInf>) from an ISO 20022
 * SEPA Credit Transfer XML file (pain.001.001.03 through pain.001.001.09).
 */
export function parseSepaPain001Xml(xmlText: string): SepaPain001ParseResult {
    // Strip XML comments so commented-out transactions are never audited as live payments
    const cleanXml = xmlText.replace(/<!--[\s\S]*?-->/g, '');
    const grpHdr = extractXmlTag(cleanXml, 'GrpHdr') || '';
    const messageId = extractXmlTag(grpHdr, 'MsgId');
    const creationDateTime = extractXmlTag(grpHdr, 'CreDtTm');
    const initgPtyBlock = extractXmlTag(grpHdr, 'InitgPty') || '';
    const initiatingParty = extractXmlTag(initgPtyBlock, 'Nm');
    const controlSum = extractXmlTag(grpHdr, 'CtrlSum');
    const nbOfTxsRaw = extractXmlTag(grpHdr, 'NbOfTxs');
    const declaredTransactionCount = nbOfTxsRaw && /^\d+$/.test(nbOfTxsRaw.trim()) ? Number(nbOfTxsRaw.trim()) : undefined;

    const txRegex = /<(?:[a-zA-Z0-9_-]+:)?CdtTrfTxInf(?:\s[^>]*)?>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?CdtTrfTxInf>/gi;
    const rows: BatchRowInput[] = [];
    let match: RegExpExecArray | null;
    let idx = 0;
    let computedCents = 0;
    let numericAmountCount = 0;

    while ((match = txRegex.exec(cleanXml)) !== null) {
        idx++;
        const tx = match[1];
        const cdtrBlock = extractXmlTag(tx, 'Cdtr') || '';
        const cdtrName = extractXmlTag(cdtrBlock, 'Nm') || `Transaction #${idx}`;
        const cdtrAcctBlock = extractXmlTag(tx, 'CdtrAcct') || '';
        const iban = extractXmlTag(cdtrAcctBlock, 'IBAN') || '';
        const cdtrAgtBlock = extractXmlTag(tx, 'CdtrAgt') || '';
        const bic = extractXmlTag(cdtrAgtBlock, 'BICFI') || extractXmlTag(cdtrAgtBlock, 'BIC') || '';

        const amtMatch = tx.match(/<(?:[a-zA-Z0-9_-]+:)?InstdAmt[^>]*Ccy=["']([^"']+)["'][^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?InstdAmt>/i);
        const rawAmtNumStr = amtMatch ? amtMatch[2].trim() : extractXmlTag(tx, 'InstdAmt');
        const amount = amtMatch ? `${amtMatch[1]} ${amtMatch[2].trim()}` : rawAmtNumStr;

        if (rawAmtNumStr) {
            const parsedAmt = Number(rawAmtNumStr.replace(/,/g, ''));
            if (Number.isFinite(parsedAmt)) {
                computedCents += Math.round(parsedAmt * 100);
                numericAmountCount++;
            }
        }

        if (iban || bic) {
            rows.push({
                rowNumber: idx,
                rawValue: iban || bic,
                secondarySwiftOrIban: iban && bic ? bic : undefined,
                label: cdtrName,
                amount,
            });
        }
    }

    const computedControlSum = numericAmountCount > 0 ? Math.round(computedCents) / 100 : undefined;
    let controlSumStatus: SepaPain001ParseResult['controlSumStatus'] = 'unavailable';
    if (controlSum && computedControlSum !== undefined) {
        const declaredNum = Number(controlSum.replace(/,/g, '').trim());
        if (Number.isFinite(declaredNum)) {
            const declaredCents = Math.round(declaredNum * 100);
            controlSumStatus = declaredCents === computedCents ? 'match' : 'mismatch';
        }
    }
    const transactionCountMatches =
        declaredTransactionCount !== undefined ? declaredTransactionCount === rows.length : undefined;

    return {
        messageId,
        creationDateTime,
        initiatingParty,
        controlSum,
        declaredTransactionCount,
        computedControlSum,
        controlSumStatus,
        transactionCountMatches,
        transactionCount: rows.length,
        rows,
    };
}

// ============================================================================
// 10. SMART HEADER DETECTOR (CSV + EXCEL)
// ============================================================================

export function looksLikeHeaderRow(firstRow: string[], totalRows: number): boolean {
    if (totalRows <= 1 || firstRow.length === 0) return false;
    // If any cell in row 0 already parses as a valid payment identifier, it's DATA, not a header!
    const hasRealIdentifier = firstRow.some((cell) => {
        const trimmed = cell.trim();
        if (trimmed.length < 6) return false;
        const kind = detectIdentifierKind(trimmed);
        return kind !== 'unknown' && validateIdentifier(trimmed, kind).isValid;
    });
    if (hasRealIdentifier) return false;

    return firstRow.some((c) =>
        /^(iban|swift|bic|vat|tax|gst|abn|ein|routing|aba|sort|bsb|ifsc|code|id|identifier|vendor|name|company|payee|creditor|account|bank|amount|currency|label|secondary)/i.test(
            c.trim()
        )
    );
}

// ============================================================================
// 11. ENTERPRISE BATCH CLEANER + IBAN/SWIFT CROSS-CHECK + 4 EXPORTERS
// ============================================================================

interface BatchAccumulator {
    seen: Map<string, number>;
    byKind: Record<string, number>;
    validCount: number;
    invalidCount: number;
    warningCount: number;
    duplicateCount: number;
    crossCheckMismatchCount: number;
}

function evaluateBatchRow(
    item: BatchRowInput,
    mode: IdentifierKind,
    acc: BatchAccumulator
): BatchRowResult {
    const res = validateIdentifier(item.rawValue, mode);
    const dedupKey = res.cleaned ? `${res.kind}:${res.cleaned}` : '';
    let isDuplicate = false;
    let duplicateOfRow: number | undefined;

    if (dedupKey) {
        const firstRow = acc.seen.get(dedupKey);
        if (firstRow !== undefined) {
            isDuplicate = true;
            duplicateOfRow = firstRow;
            acc.duplicateCount++;
        } else {
            acc.seen.set(dedupKey, item.rowNumber);
        }
    }

    let crossCheckStatus: BatchRowResult['crossCheckStatus'] = 'none';
    let crossCheckNote: string | undefined;
    if (item.secondarySwiftOrIban && item.secondarySwiftOrIban.trim()) {
        const sec = validateIdentifier(item.secondarySwiftOrIban, 'auto');
        if (!sec.isValid) {
            crossCheckStatus = 'mismatch';
            crossCheckNote = `Secondary code "${item.secondarySwiftOrIban.trim()}" is invalid: ${sec.errors[0] || 'unrecognized format'}`;
            res.warnings.push(crossCheckNote);
        } else {
            if (sec.warnings.length > 0) {
                res.warnings.push(`Secondary ${sec.kindLabel}: ${sec.warnings[0]}`);
            }
            if (res.countryCode && sec.countryCode) {
                if (res.countryCode === sec.countryCode) {
                    crossCheckStatus = 'match';
                    crossCheckNote = `Country match (${res.countryCode})`;
                } else {
                    crossCheckStatus = 'mismatch';
                    crossCheckNote = `COUNTRY MISMATCH: Primary is ${res.countryCode} (${res.countryName}) vs. Secondary ${sec.kindLabel} is ${sec.countryCode} (${sec.countryName})`;
                    res.warnings.push(crossCheckNote);
                    acc.crossCheckMismatchCount++;
                }
            }
        }
    }

    if (res.isValid) acc.validCount++;
    else acc.invalidCount++;
    if (res.warnings.length > 0) acc.warningCount++;
    acc.byKind[res.kindLabel] = (acc.byKind[res.kindLabel] || 0) + 1;

    return {
        ...res,
        rowNumber: item.rowNumber,
        label: item.label,
        amount: item.amount,
        isDuplicate,
        duplicateOfRow,
        crossCheckStatus,
        crossCheckNote,
    };
}

export function runBatchValidation(
    inputs: BatchRowInput[],
    mode: IdentifierKind = 'auto'
): BatchValidationSummary {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const acc: BatchAccumulator = {
        seen: new Map<string, number>(),
        byKind: {},
        validCount: 0,
        invalidCount: 0,
        warningCount: 0,
        duplicateCount: 0,
        crossCheckMismatchCount: 0,
    };

    const rows: BatchRowResult[] = inputs.map((item) => evaluateBatchRow(item, mode, acc));
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
        totalRows: rows.length,
        validCount: acc.validCount,
        invalidCount: acc.invalidCount,
        warningCount: acc.warningCount,
        duplicateCount: acc.duplicateCount,
        crossCheckMismatchCount: acc.crossCheckMismatchCount,
        byKind: acc.byKind,
        elapsedMs: Math.round((t1 - t0) * 100) / 100,
        rows,
    };
}

/**
 * Non-blocking chunked batch runner for large spreadsheets (500–50,000 rows)
 * so the browser UI stays responsive with live progress feedback.
 */
export async function runBatchValidationChunked(
    inputs: BatchRowInput[],
    mode: IdentifierKind = 'auto',
    onProgress?: (processed: number, total: number) => void,
    chunkSize = 1500
): Promise<BatchValidationSummary> {
    if (inputs.length <= chunkSize) {
        const summary = runBatchValidation(inputs, mode);
        onProgress?.(inputs.length, inputs.length);
        return summary;
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const acc: BatchAccumulator = {
        seen: new Map<string, number>(),
        byKind: {},
        validCount: 0,
        invalidCount: 0,
        warningCount: 0,
        duplicateCount: 0,
        crossCheckMismatchCount: 0,
    };
    const rows: BatchRowResult[] = new Array(inputs.length);

    for (let start = 0; start < inputs.length; start += chunkSize) {
        const end = Math.min(start + chunkSize, inputs.length);
        for (let i = start; i < end; i++) {
            rows[i] = evaluateBatchRow(inputs[i], mode, acc);
        }
        onProgress?.(end, inputs.length);
        await new Promise((resolve) => setTimeout(resolve, 0));
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
        totalRows: rows.length,
        validCount: acc.validCount,
        invalidCount: acc.invalidCount,
        warningCount: acc.warningCount,
        duplicateCount: acc.duplicateCount,
        crossCheckMismatchCount: acc.crossCheckMismatchCount,
        byKind: acc.byKind,
        elapsedMs: Math.round((t1 - t0) * 100) / 100,
        rows,
    };
}

function formatCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
    return cells
        .map((c) => {
            const safe = sanitizeCsvCell(c);
            if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
            return safe;
        })
        .join(',');
}

export async function exportBatchValidation(
    summary: BatchValidationSummary,
    format: 'xlsx' | 'clean_csv' | 'audit_csv' | 'json'
): Promise<{ fileName: string; mimeType: string; textContent?: string; binaryContent?: Uint8Array }> {
    if (format === 'json') {
        return {
            fileName: 'global_payment_validation_audit.json',
            mimeType: 'application/json;charset=utf-8;',
            textContent: JSON.stringify(summary, null, 2),
        };
    }

    if (format === 'clean_csv') {
        const validUnique = summary.rows.filter((r) => r.isValid && !r.isDuplicate);
        const header = ['Row', 'Label', 'Amount', 'Cleaned_Electronic', 'Print_Formatted', 'Type', 'Country', 'SEPA', 'BBAN_Check', 'Cross_Check'];
        const lines = [
            formatCsvRow(header),
            ...validUnique.map((r) =>
                formatCsvRow([
                    r.rowNumber,
                    r.label || '',
                    r.amount || '',
                    r.cleaned,
                    r.formatted,
                    r.kindLabel,
                    r.countryCode || '',
                    r.sepaMember ? 'Yes' : 'No',
                    r.bbanChecksumStatus || 'not_applicable',
                    r.crossCheckStatus,
                ])
            ),
        ];
        return {
            fileName: 'clean_payment_ready_rows.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    if (format === 'audit_csv') {
        const header = [
            'Row', 'Label', 'Amount', 'Original', 'Cleaned_Electronic', 'Print_Formatted',
            'Type', 'Country', 'Status', 'Checksum_Verified', 'BBAN_Check', 'Duplicate',
            'Cross_Check', 'Errors', 'Warnings', 'Repair_Suggestion',
        ];
        const lines = [
            formatCsvRow(header),
            ...summary.rows.map((r) =>
                formatCsvRow([
                    r.rowNumber,
                    r.label || '',
                    r.amount || '',
                    r.raw,
                    r.cleaned,
                    r.formatted,
                    r.kindLabel,
                    r.countryCode || '',
                    r.isValid ? 'VALID' : 'INVALID',
                    r.checksumVerified ? 'Yes' : 'Format-Only',
                    r.bbanChecksumStatus || 'not_applicable',
                    r.isDuplicate ? `Duplicate of #${r.duplicateOfRow}` : 'No',
                    r.crossCheckNote || r.crossCheckStatus,
                    r.errors.join(' | '),
                    r.warnings.join(' | '),
                    r.repairSuggestion || '',
                ])
            ),
        ];
        return {
            fileName: 'full_payment_validation_audit.csv',
            mimeType: 'text/csv;charset=utf-8;',
            textContent: '\uFEFF' + lines.join('\r\n'),
        };
    }

    // 3-Sheet Enterprise Excel (.xlsx) — dynamically imported on demand
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const cleanRows = summary.rows.filter((r) => r.isValid && !r.isDuplicate);
    const wsClean = XLSX.utils.aoa_to_sheet([
        ['Row', 'Label', 'Amount', 'Cleaned Electronic', 'Print Formatted', 'Type', 'Country', 'SEPA', 'BBAN Check', 'Cross-Check'],
        ...cleanRows.map((r) => [
            r.rowNumber,
            sanitizeCsvCell(r.label || ''),
            sanitizeCsvCell(r.amount || ''),
            sanitizeCsvCell(r.cleaned),
            sanitizeCsvCell(r.formatted),
            r.kindLabel,
            r.countryCode || '',
            r.sepaMember ? 'Yes' : 'No',
            r.bbanChecksumStatus || 'not_applicable',
            r.crossCheckStatus,
        ]),
    ]);
    wsClean['!cols'] = [{ wch: 8 }, { wch: 20 }, { wch: 14 }, { wch: 30 }, { wch: 34 }, { wch: 24 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsClean, 'Validated_Cleaned_Rows');

    const issueRows = summary.rows.filter((r) => !r.isValid || r.isDuplicate || r.warnings.length > 0);
    const wsErrors = XLSX.utils.aoa_to_sheet([
        ['Row', 'Label', 'Amount', 'Original Input', 'Type', 'Status', 'Duplicate', 'Errors', 'Warnings', 'Repair Suggestion'],
        ...issueRows.map((r) => [
            r.rowNumber,
            sanitizeCsvCell(r.label || ''),
            sanitizeCsvCell(r.amount || ''),
            sanitizeCsvCell(r.raw),
            r.kindLabel,
            r.isValid ? 'VALID (WARNING)' : 'INVALID',
            r.isDuplicate ? `Dup of #${r.duplicateOfRow}` : 'No',
            sanitizeCsvCell(r.errors.join(' | ')),
            sanitizeCsvCell(r.warnings.join(' | ')),
            sanitizeCsvCell(r.repairSuggestion || ''),
        ]),
    ]);
    wsErrors['!cols'] = [{ wch: 8 }, { wch: 18 }, { wch: 14 }, { wch: 30 }, { wch: 22 }, { wch: 16 }, { wch: 14 }, { wch: 42 }, { wch: 42 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, wsErrors, 'Errors_And_Duplicates');

    const wsSummary = XLSX.utils.aoa_to_sheet([
        ['Batch Audit Metric', 'Value'],
        ['Total Rows Processed', summary.totalRows],
        ['Valid Rows', summary.validCount],
        ['Invalid Rows', summary.invalidCount],
        ['Rows with Warnings / Fraud Alerts', summary.warningCount],
        ['Duplicate Entries Flagged', summary.duplicateCount],
        ['IBAN vs. SWIFT Country Mismatches', summary.crossCheckMismatchCount],
        ['Processing Time (ms)', summary.elapsedMs],
        ['', ''],
        ['Breakdown by Identifier Type', 'Count'],
        ...Object.entries(summary.byKind).map(([k, v]) => [k, v]),
    ]);
    wsSummary['!cols'] = [{ wch: 38 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Batch_Audit_Summary');

    const rawOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return {
        fileName: 'global_payment_batch_audit.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        binaryContent: new Uint8Array(rawOut),
    };
}

// ============================================================================
// 12. REFERENCE DIRECTORIES (VAT/TAX + 6 DOMESTIC ROUTING RAILS)
// ============================================================================

export const GLOBAL_VAT_REFERENCE: ReadonlyArray<VatReferenceEntry> = [
    { prefix: 'AT', country: 'Austria', pattern: 'ATU + 8 digits', checksumAlgo: 'Mod-10 UID', example: 'ATU13585627' },
    { prefix: 'BE', country: 'Belgium', pattern: 'BE + 10 digits', checksumAlgo: 'Mod-97', example: 'BE0403019261' },
    { prefix: 'DE', country: 'Germany', pattern: 'DE + 9 digits', checksumAlgo: 'ISO 7064 Mod 11,10', example: 'DE136695976' },
    { prefix: 'DK', country: 'Denmark', pattern: 'DK + 8 digits', checksumAlgo: 'Weighted Mod-11', example: 'DK13585628' },
    { prefix: 'EL', country: 'Greece', pattern: 'EL + 9 digits', checksumAlgo: 'Weighted Mod-11', example: 'EL094259216' },
    { prefix: 'ES', country: 'Spain', pattern: 'ES + NIF/NIE/CIF', checksumAlgo: 'Mod-23 / CIF Mod-10', example: 'ESA58818501' },
    { prefix: 'FI', country: 'Finland', pattern: 'FI + 8 digits', checksumAlgo: 'Weighted Mod-11', example: 'FI20774740' },
    { prefix: 'FR', country: 'France', pattern: 'FR + 2 chars + SIREN', checksumAlgo: 'Mod-97 SIREN', example: 'FR40303265045' },
    { prefix: 'GB', country: 'United Kingdom', pattern: 'GB + 9 or 12 digits', checksumAlgo: 'HMRC Mod-97', example: 'GB999999973' },
    { prefix: 'IT', country: 'Italy', pattern: 'IT + 11 digits', checksumAlgo: 'Luhn Mod-10', example: 'IT00743110157' },
    { prefix: 'LU', country: 'Luxembourg', pattern: 'LU + 8 digits', checksumAlgo: 'Mod-89', example: 'LU26375245' },
    { prefix: 'NL', country: 'Netherlands', pattern: 'NL + 9 digits + B + 2', checksumAlgo: 'Mod-97 / 11-proef', example: 'NL004495445B01' },
    { prefix: 'PL', country: 'Poland', pattern: 'PL + 10-digit NIP', checksumAlgo: 'Weighted Mod-11', example: 'PL5260250995' },
    { prefix: 'PT', country: 'Portugal', pattern: 'PT + 9-digit NIF', checksumAlgo: 'Weighted Mod-11', example: 'PT501964843' },
    { prefix: 'SE', country: 'Sweden', pattern: 'SE + 10 digits + 01', checksumAlgo: 'Luhn Mod-10', example: 'SE556016068001' },
    { prefix: 'SK', country: 'Slovakia', pattern: 'SK + 10 digits', checksumAlgo: 'Mod-11', example: 'SK2022749619' },
    { prefix: 'BG', country: 'Bulgaria', pattern: 'BG + 9 or 10 digits', checksumAlgo: 'EU Format Verified', example: 'BG175074752' },
    { prefix: 'CY', country: 'Cyprus', pattern: 'CY + 8 digits + 1 letter', checksumAlgo: 'EU Format Verified', example: 'CY10259033P' },
    { prefix: 'CZ', country: 'Czechia', pattern: 'CZ + 8, 9 or 10 digits', checksumAlgo: 'EU Format Verified', example: 'CZ25123891' },
    { prefix: 'EE', country: 'Estonia', pattern: 'EE + 9 digits', checksumAlgo: 'EU Format Verified', example: 'EE100247019' },
    { prefix: 'HR', country: 'Croatia', pattern: 'HR + 11 digits', checksumAlgo: 'EU Format Verified', example: 'HR33392005961' },
    { prefix: 'HU', country: 'Hungary', pattern: 'HU + 8 digits', checksumAlgo: 'EU Format Verified', example: 'HU12892312' },
    { prefix: 'IE', country: 'Ireland', pattern: 'IE + 8 or 9 chars', checksumAlgo: 'EU Format Verified', example: 'IE6388047V' },
    { prefix: 'LT', country: 'Lithuania', pattern: 'LT + 9 or 12 digits', checksumAlgo: 'EU Format Verified', example: 'LT119511515' },
    { prefix: 'LV', country: 'Latvia', pattern: 'LV + 11 digits', checksumAlgo: 'EU Format Verified', example: 'LV40003009497' },
    { prefix: 'MT', country: 'Malta', pattern: 'MT + 8 digits', checksumAlgo: 'EU Format Verified', example: 'MT11679112' },
    { prefix: 'RO', country: 'Romania', pattern: 'RO + 2 to 10 digits', checksumAlgo: 'EU Format Verified', example: 'RO18547290' },
    { prefix: 'SI', country: 'Slovenia', pattern: 'SI + 8 digits', checksumAlgo: 'EU Format Verified', example: 'SI50223054' },
    { prefix: 'IN', country: 'India GSTIN', pattern: '15-char State+PAN+Z+C', checksumAlgo: 'Luhn Mod-36', example: '27AAPFU0939F1ZV' },
    { prefix: 'AU', country: 'Australia ABN', pattern: '11 digits', checksumAlgo: 'ATO Weighted Mod-89', example: '51 824 753 556' },
    { prefix: 'CH', country: 'Switzerland UID', pattern: 'CHE-XXX.XXX.XXX MWST', checksumAlgo: 'Mod-11', example: 'CHE-105.805.649 MWST' },
    { prefix: 'CA', country: 'Canada BN/GST', pattern: '9 digits + RT + 4', checksumAlgo: 'Luhn Mod-10', example: '123456782RT0001' },
    { prefix: 'US', country: 'United States EIN', pattern: 'XX-XXXXXXX', checksumAlgo: 'IRS Campus Prefix', example: '12-3456789' },
    { prefix: 'SG', country: 'Singapore GST/UEN', pattern: 'M2/M9 + 7d + A / UEN', checksumAlgo: 'IRAS / ACRA Format', example: 'M2-1234567-A' },
    { prefix: 'AE', country: 'UAE VAT TRN', pattern: '100 + 12 digits', checksumAlgo: 'FTA 15-Digit Format', example: '100123456789012' },
    { prefix: 'SA', country: 'Saudi ZATCA TRN', pattern: '3 + 14 digits', checksumAlgo: 'ZATCA 15-Digit Format', example: '300123456789003' },
    { prefix: 'ZA', country: 'South Africa VAT', pattern: 'ZA + 4 + 9 digits', checksumAlgo: 'SARS 10-Digit Format', example: 'ZA4123456789' },
];

export const DOMESTIC_ROUTING_REFERENCE: ReadonlyArray<RoutingReferenceEntry> = [
    { kind: 'us_aba', country: 'United States', railName: 'ABA Routing Transit Number (ACH / Fedwire)', format: '9 digits (XXXX-XXXX-C)', checksum: 'Fed Reserve Weighted Mod-10 + District', example: '021000021' },
    { kind: 'uk_sort_code', country: 'United Kingdom', railName: 'UK Sort Code (Faster Payments / BACS / CHAPS)', format: '6 digits (XX-XX-XX)', checksum: '6-Digit Clearing Structure', example: '20-00-00' },
    { kind: 'au_bsb', country: 'Australia', railName: 'BSB Number (NPP / BECS)', format: '6 digits (XXX-XXX)', checksum: 'Bank Group + State + Branch', example: '062-000' },
    { kind: 'in_ifsc', country: 'India', railName: 'IFSC Code (NEFT / RTGS / IMPS)', format: '11 chars (AAAA-0-BBBBBB)', checksum: 'RBI Fixed-Zero + Bank Code', example: 'SBIN0000691' },
    { kind: 'ca_eft', country: 'Canada', railName: 'EFT Routing (Institution + Transit)', format: '8–9 digits (0-III-TTTTT)', checksum: 'Institution Directory + 5-Digit Transit', example: '0-003-00012' },
    { kind: 'nz_bank', country: 'New Zealand', railName: 'Payments NZ Bank Account', format: '15–16 digits (BB-bbbb-AAAAAAA-SS)', checksum: 'NZ Bank ID + Branch + Base + Suffix', example: '01-0123-0123456-00' },
];

// ============================================================================
// 13. GLOBAL 1-CLICK SAMPLE PRESETS & SAMPLE SEPA pain.001 XML
// ============================================================================

export const GLOBAL_VALIDATOR_SAMPLES: ReadonlyArray<{ label: string; value: string; note: string }> = [
    { label: 'DE IBAN (SEPA)', value: 'DE89 3704 0044 0532 0130 00', note: 'Germany Mod-97 Valid' },
    { label: 'FR IBAN + RIB', value: 'FR76 3000 6000 0112 3456 7890 189', note: 'Mod-97 + France National RIB Checksum' },
    { label: 'PK IBAN', value: 'PK36 SCBL 0000 0011 2345 6702', note: 'Pakistan Standard Chartered' },
    { label: 'IBAN Typo Repair', value: 'DE00 3704 0044 0532 0130 00', note: 'Auto-calculates check digits' },
    { label: 'SWIFT Live', value: 'DEUTDEFF500', note: 'Deutsche Bank Frankfurt' },
    { label: 'SWIFT Test Alert', value: 'DEUTDE00XXX', note: 'Triggers Test-BIC fraud alert' },
    { label: 'AT VAT (Mod-10)', value: 'ATU13585627', note: 'Austria UID Checksum' },
    { label: 'ES VAT (CIF)', value: 'ESA58818501', note: 'Spain CIF Control Checksum' },
    { label: 'India GSTIN', value: '27AAPFU0939F1ZV', note: 'Maharashtra + Luhn Mod-36' },
    { label: 'SG GST / UEN', value: 'M2-1234567-A', note: 'Singapore IRAS GST Format' },
    { label: 'Australia ABN', value: '51 824 753 556', note: 'ATO Weighted Mod-89' },
    { label: 'US ABA Routing', value: '021000021', note: 'JPMorgan Chase Fed Mod-10' },
    { label: 'India IFSC', value: 'SBIN0000691', note: 'State Bank of India' },
    { label: 'NZ Bank Rail', value: '01-0123-0123456-00', note: 'ANZ New Zealand' },
];

export const SAMPLE_BATCH_CSV = `Vendor_Name,Identifier,Secondary_SWIFT
Berlin Cloud GmbH,de89 3704 0044 0532 0130 00,DEUTDEFF500
Paris Logistics SAS,FR76 3000 6000 0112 3456 7890 189,BNPAFRPP
Fraud Test Vendor,DE89370400440532013000,BOFAUS3N
Karachi Dev Studio,PK36 SCBL 0000 0011 2345 6702,SCBLPKKX
Broken Checkdigit Co,DE00 3704 0044 0532 0130 00,DEUTDEFF
Mumbai Tech Pvt Ltd,27AAPFU0939F1ZV,
Singapore SaaS Pte,M2-1234567-A,
Sydney Design Pty,51 824 753 556,
US Payroll Bank,021000021,
Auckland Studio NZ,01-0123-0123456-00,
Test SWIFT Red Flag,TESTGB20XXX,
Duplicate Berlin,DE89370400440532013000,DEUTDEFF500`;

export const SAMPLE_SEPA_PAIN001_XML = `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.001.001.03">
  <CstmrCdtTrfInitn>
    <GrpHdr>
      <MsgId>MSG-2026-TREASURY-001</MsgId>
      <CreDtTm>2026-12-08T09:30:00Z</CreDtTm>
      <NbOfTxs>4</NbOfTxs>
      <CtrlSum>28450.00</CtrlSum>
      <InitgPty><Nm>Kivaro Europe GmbH</Nm></InitgPty>
    </GrpHdr>
    <PmtInf>
      <CdtTrfTxInf>
        <Amt><InstdAmt Ccy="EUR">12500.00</InstdAmt></Amt>
        <CdtrAgt><FinInstnId><BIC>DEUTDEFF500</BIC></FinInstnId></CdtrAgt>
        <Cdtr><Nm>Berlin Cloud GmbH</Nm></Cdtr>
        <CdtrAcct><Id><IBAN>DE89370400440532013000</IBAN></Id></CdtrAcct>
      </CdtTrfTxInf>
      <CdtTrfTxInf>
        <Amt><InstdAmt Ccy="EUR">8400.00</InstdAmt></Amt>
        <CdtrAgt><FinInstnId><BIC>BNPAFRPP</BIC></FinInstnId></CdtrAgt>
        <Cdtr><Nm>Paris Logistics SAS</Nm></Cdtr>
        <CdtrAcct><Id><IBAN>FR7630006000011234567890189</IBAN></Id></CdtrAcct>
      </CdtTrfTxInf>
      <CdtTrfTxInf>
        <Amt><InstdAmt Ccy="EUR">4950.00</InstdAmt></Amt>
        <CdtrAgt><FinInstnId><BIC>BOFAUS3N</BIC></FinInstnId></CdtrAgt>
        <Cdtr><Nm>Suspicious BEC Wire Vendor</Nm></Cdtr>
        <CdtrAcct><Id><IBAN>NL91ABNA0417164300</IBAN></Id></CdtrAcct>
      </CdtTrfTxInf>
      <CdtTrfTxInf>
        <Amt><InstdAmt Ccy="EUR">2600.00</InstdAmt></Amt>
        <CdtrAgt><FinInstnId><BIC>BBVAESMM</BIC></FinInstnId></CdtrAgt>
        <Cdtr><Nm>Madrid Typo Vendor SL</Nm></Cdtr>
        <CdtrAcct><Id><IBAN>ES0021000418450200051332</IBAN></Id></CdtrAcct>
      </CdtTrfTxInf>
    </PmtInf>
  </CstmrCdtTrfInitn>
</Document>`;

// END OF FILE: lib/globalPaymentValidatorEngine.ts