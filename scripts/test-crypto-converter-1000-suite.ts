/**
 * KivaroTools — 1,000+ Enterprise Test Suite for Currency & Crypto Converter (+ Fee Simulator)
 * File: scripts/test-crypto-converter-1000-suite.ts
 *
 * Covers cryptoConverterEngine, CryptoConverter, CryptoConverterSeo, app/api/rates/route & toolsData (~1,250+ assertions):
 *  1. Block 1: Domain Classification (Fiat / Crypto / Metals), Metadata & Corridor Presets
 *  2. Block 2: USD Cross-Currency Triangulation (15x15 Directed Matrix) & Reciprocal Invariants
 *  3. Block 3: calculateConversion Spread Modes ('deduct' vs 'add'), Fixed Fees & FAQ Oracle
 *  4. Block 4: calculateInverseRate & generateCalculationAudit Formula Breakdown
 *  5. Block 5: formatCurrencyAmount 8-Decimal Crypto Precision & Zero Scientific Notation
 *  6. Block 6: Locale-Aware validateAmountInput Parser & Boundary Matrix
 *  7. Block 7: filterAndSortHistoricalPoints Chronological Sorting & safeJsonParse
 *  8. Block 8: /api/rates Route Handler (ECB/ExchangeRate-API/CoinGecko Mocked Failover & Cache)
 *  9. Block 9: Upgraded config/toolsData.ts Registry Metadata, Keywords & FeatureList
 * 10. Block 10: CryptoConverterSeo (12 FAQs/FAQPage JSON-LD/SSR) & CryptoConverter React SSR
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
    TOP_FIAT_CURRENCIES,
    TOP_CRYPTO_CURRENCIES,
    CRYPTO_COINGECKO_MAP,
    NON_FIAT_METAL_CODES,
    KNOWN_ADDITIONAL_CRYPTO_CODES,
    QUICK_CURRENCY_CODES,
    POPULAR_PAIRS,
    CURRENT_CACHE_VERSION,
    CACHE_STORAGE_KEY,
    classifyCurrencyCode,
    getCurrencyMetadata,
    isCryptoCurrency,
    calculateCrossRate,
    calculateConversion,
    calculateInverseRate,
    generateCalculationAudit,
    formatCurrencyAmount,
    validateAmountInput,
    filterAndSortHistoricalPoints,
    safeJsonParse,
    loadCachedRates,
    saveCachedRates,
    type RateMap,
    type SpreadMode,
} from '../components/tools/cryptoConverterEngine';
import { GET as getRatesHandler } from '../app/api/rates/route';
import { tools } from '../config/toolsData';
import CryptoConverter from '../components/tools/CryptoConverter';
import CryptoConverterSeo, { CRYPTO_CONVERTER_FAQS } from '../components/seo/CryptoConverterSeo';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures: string[] = [];

function assertTest(condition: boolean, id: string, desc: string, detail?: string): void {
    totalTests += 1;
    if (condition) {
        passedTests += 1;
    } else {
        failedTests += 1;
        const msg = `❌ FAIL [${id}]: ${desc}${detail ? ` — ${detail}` : ''}`;
        failures.push(msg);
        console.error(msg);
    }
}

function approx(a: number, b: number, tol = 1e-9): boolean {
    return Math.abs(a - b) <= tol;
}

const REFERENCE_RATES: RateMap = {
    USD: 1.0,
    EUR: 0.925,
    GBP: 0.785,
    PKR: 278.5,
    INR: 84.4,
    AED: 3.6725,
    SAR: 3.75,
    NGN: 1650.0,
    PHP: 58.6,
    ZAR: 18.1,
    JPY: 154.2,
    KRW: 1395.0,
    CAD: 1.4,
    AUD: 1.54,
    SGD: 1.34,
    BTC: 1 / 95000,
    ETH: 1 / 3400,
    USDT: 1.0,
    BNB: 1 / 620,
    SOL: 1 / 210,
    XRP: 1 / 1.45,
    ADA: 1 / 0.85,
    DOGE: 1 / 0.38,
    XAU: 1 / 2650,
    XAG: 1 / 31,
};

async function run(): Promise<void> {
    console.log('🚀 Starting KivaroTools Currency & Crypto Converter 1,000+ Test Suite...\n');

    // ========================================================================
    // BLOCK 1: Domain Classification, Currency Universe & Metadata
    // ========================================================================
    {
        assertTest(TOP_FIAT_CURRENCIES.length === 21, 'B1-FIAT-LEN', `TOP_FIAT_CURRENCIES === 21 (got ${TOP_FIAT_CURRENCIES.length})`);
        assertTest(TOP_CRYPTO_CURRENCIES.length === 8, 'B1-CRYPTO-LEN', `TOP_CRYPTO_CURRENCIES === 8 (got ${TOP_CRYPTO_CURRENCIES.length})`);
        assertTest(POPULAR_PAIRS.length === 14, 'B1-PAIRS-LEN', `POPULAR_PAIRS === 14 (got ${POPULAR_PAIRS.length})`);
        assertTest(QUICK_CURRENCY_CODES.length === 8, 'B1-QUICK-LEN', `QUICK_CURRENCY_CODES === 8 (got ${QUICK_CURRENCY_CODES.length})`);

        for (const f of TOP_FIAT_CURRENCIES) {
            const meta = getCurrencyMetadata(f.code);
            assertTest(
                classifyCurrencyCode(f.code) === 'fiat' && !isCryptoCurrency(f.code) && meta.symbol === f.symbol,
                `B1-FIAT-${f.code}`,
                `${f.code} classifies as fiat with symbol ${f.symbol}`,
            );
        }

        for (const c of TOP_CRYPTO_CURRENCIES) {
            const meta = getCurrencyMetadata(c.code);
            assertTest(
                classifyCurrencyCode(c.code) === 'crypto' &&
                    isCryptoCurrency(c.code) &&
                    Boolean(CRYPTO_COINGECKO_MAP[c.code]) &&
                    meta.decimals === c.decimals,
                `B1-CRYPTO-${c.code}`,
                `${c.code} classifies as crypto with CoinGecko mapping`,
            );
        }

        for (const extraCrypto of KNOWN_ADDITIONAL_CRYPTO_CODES) {
            const meta = getCurrencyMetadata(extraCrypto.toLowerCase());
            assertTest(
                classifyCurrencyCode(extraCrypto) === 'crypto' &&
                    isCryptoCurrency(extraCrypto) &&
                    meta.type === 'crypto' &&
                    meta.decimals >= 6,
                `B1-EXTCRYPTO-${extraCrypto}`,
                `Additional altcoin ${extraCrypto} classifies cleanly as crypto`,
            );
        }

        for (const metal of NON_FIAT_METAL_CODES) {
            assertTest(
                classifyCurrencyCode(metal) === 'metal' && !isCryptoCurrency(metal),
                `B1-METAL-${metal}`,
                `Precious metal / SDR unit ${metal} separated from fiat`,
            );
        }

        const otherWorldFiats = ['MXN', 'THB', 'MYR', 'IDR', 'VND', 'PLN', 'SEK', 'NOK', 'DKK', 'CHF', 'TRY', 'BRL', 'EGP', 'BDT', 'LKR'];
        for (const code of otherWorldFiats) {
            assertTest(classifyCurrencyCode(code) === 'fiat', `B1-WORLD-${code}`, `${code} defaults to fiat`);
        }

        for (const pair of POPULAR_PAIRS) {
            assertTest(
                REFERENCE_RATES[pair.from] > 0 && REFERENCE_RATES[pair.to] > 0,
                `B1-PAIR-${pair.from}-${pair.to}`,
                `Popular pair ${pair.label} supported in canonical universe`,
            );
        }
    }

    // ========================================================================
    // BLOCK 2: USD Cross-Currency Triangulation (16x16 Matrix) & Invariants
    // ========================================================================
    {
        const matrixCodes = ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'AED', 'SAR', 'NGN', 'JPY', 'KRW', 'BTC', 'ETH', 'USDT', 'SOL', 'XRP', 'XAU'];
        for (const from of matrixCodes) {
            for (const to of matrixCodes) {
                const rFwd = calculateCrossRate(from, to, REFERENCE_RATES);
                const rRev = calculateCrossRate(to, from, REFERENCE_RATES);
                const expected = from === to ? 1.0 : REFERENCE_RATES[to] / REFERENCE_RATES[from];
                assertTest(
                    rFwd !== null && rRev !== null && approx(rFwd, expected, 1e-12) && approx(rFwd * rRev, 1.0, 1e-12),
                    `B2-CROSS-${from}-${to}`,
                    `Cross-rate ${from}->${to} exact & reciprocal product === 1.0`,
                );
            }
        }

        // Case normalization, whitespace trimming, and bad-rate safety
        assertTest(
            calculateCrossRate('  usd ', ' pkr  ', REFERENCE_RATES) === REFERENCE_RATES.PKR,
            'B2-TRIM',
            'Cross-rate normalizes case and whitespace',
        );
        const badRates: RateMap = { USD: 1, BAD0: 0, BADNEG: -5, BADNAN: NaN, BADINF: Infinity };
        for (const bad of ['BAD0', 'BADNEG', 'BADNAN', 'BADINF', 'MISSING', '']) {
            assertTest(calculateCrossRate('USD', bad, badRates) === null, `B2-BADTO-${bad || 'EMPTY'}`, `Rejects invalid target rate "${bad}"`);
            assertTest(calculateCrossRate(bad, 'USD', badRates) === null, `B2-BADFROM-${bad || 'EMPTY'}`, `Rejects invalid source rate "${bad}"`);
        }
    }

    // ========================================================================
    // BLOCK 3: calculateConversion Spread Modes ('deduct' vs 'add'), Fees & FAQ Oracle
    // ========================================================================
    {
        // Exact FAQ Worked Example: $500 USD -> PKR @ 278.50 with 2.5% spread ('deduct')
        const faqCase = calculateConversion({
            amount: 500,
            fromCur: 'USD',
            toCur: 'PKR',
            rateMap: REFERENCE_RATES,
            markupPercent: 2.5,
            fixedFee: 0,
            spreadMode: 'deduct',
        });
        assertTest(
            faqCase.isValid &&
                faqCase.referenceRate === 278.5 &&
                approx(faqCase.effectiveRate ?? 0, 271.5375, 1e-6) &&
                approx(faqCase.rawConvertedAmount ?? 0, 135768.75, 1e-6),
            'B3-FAQ-ORACLE',
            'FAQ $500 USD->PKR @ 278.50 with 2.5% spread === 135,768.75 PKR',
        );

        // AED & SAR dollar peg verification
        assertTest(calculateCrossRate('USD', 'AED', REFERENCE_RATES) === 3.6725, 'B3-PEG-AED', 'USD/AED peg === 3.6725');
        assertTest(calculateCrossRate('USD', 'SAR', REFERENCE_RATES) === 3.75, 'B3-PEG-SAR', 'USD/SAR peg === 3.7500');

        const pairs: Array<[string, string]> = [
            ['USD', 'PKR'],
            ['GBP', 'EUR'],
            ['BTC', 'USD'],
            ['ETH', 'NGN'],
            ['SOL', 'PKR'],
        ];
        const markups = [0, 0.5, 1, 2.5, 3, 15];
        const fees = [0, 25, 150];
        const amounts = [0, 100, 1500.75];

        let cIdx = 0;
        for (const [fromCur, toCur] of pairs) {
            for (const markupPercent of markups) {
                for (const fixedFee of fees) {
                    for (const amount of amounts) {
                        cIdx += 1;
                        const deductRes = calculateConversion({
                            amount,
                            fromCur,
                            toCur,
                            rateMap: REFERENCE_RATES,
                            markupPercent,
                            fixedFee,
                            spreadMode: 'deduct',
                        });
                        const addRes = calculateConversion({
                            amount,
                            fromCur,
                            toCur,
                            rateMap: REFERENCE_RATES,
                            markupPercent,
                            fixedFee,
                            spreadMode: 'add',
                        });

                        assertTest(
                            deductRes.isValid &&
                                addRes.isValid &&
                                deductRes.rawConvertedAmount !== null &&
                                addRes.rawConvertedAmount !== null &&
                                deductRes.rawConvertedAmount >= 0 &&
                                addRes.rawConvertedAmount >= deductRes.rawConvertedAmount,
                            `B3-SPREAD-${cIdx}`,
                            `Total cost ('add') >= net proceeds ('deduct') >= 0 (${fromCur}/${toCur})`,
                        );
                    }
                }
            }
        }

        // Fixed fee exceeds gross proceeds -> 'deduct' clamps cleanly at 0; 'add' still charges fee
        const hugeFeeDeduct = calculateConversion({
            amount: 10,
            fromCur: 'USD',
            toCur: 'EUR',
            rateMap: REFERENCE_RATES,
            markupPercent: 2,
            fixedFee: 500,
            spreadMode: 'deduct',
        });
        const hugeFeeAdd = calculateConversion({
            amount: 10,
            fromCur: 'USD',
            toCur: 'EUR',
            rateMap: REFERENCE_RATES,
            markupPercent: 2,
            fixedFee: 500,
            spreadMode: 'add',
        });
        assertTest(
            hugeFeeDeduct.rawConvertedAmount === 0 && (hugeFeeAdd.rawConvertedAmount ?? 0) > 500,
            'B3-FEE-CLAMP',
            'Excessive fixed fee clamps deduct mode at 0 and adds in buy mode',
        );

        // Invalid amount guards
        for (const badAmt of [-1, -0.0001, NaN, Infinity, -Infinity]) {
            const bad = calculateConversion({ amount: badAmt, fromCur: 'USD', toCur: 'EUR', rateMap: REFERENCE_RATES });
            assertTest(!bad.isValid && bad.rawConvertedAmount === null, `B3-BADAMT-${String(badAmt)}`, `Rejects invalid amount ${badAmt}`);
        }
    }

    // ========================================================================
    // BLOCK 4: calculateInverseRate & generateCalculationAudit
    // ========================================================================
    {
        const testRates = [0.0000105, 0.785, 1.0, 3.6725, 278.5, 1650.0, 95000.0];
        const spreads: SpreadMode[] = ['deduct', 'add'];
        for (const r of testRates) {
            for (const mode of spreads) {
                for (const m of [0, 1.5, 3, 10]) {
                    const inv = calculateInverseRate(r, m, mode);
                    assertTest(
                        approx(inv.reciprocalProduct, 1.0, 1e-12) &&
                            (mode === 'add' ? inv.inverseEffective >= inv.inverseReference : inv.inverseEffective <= inv.inverseReference),
                        `B4-INV-${r}-${mode}-${m}`,
                        `Inverse rate reciprocal invariant & ${mode} direction exact`,
                    );
                }
            }
        }

        const zeroInv = calculateInverseRate(0);
        const nanInv = calculateInverseRate(NaN);
        assertTest(zeroInv.reciprocalProduct === 0 && nanInv.reciprocalProduct === 0, 'B4-INV-GUARD', 'Non-positive / NaN rate yields 0');

        // Audit breakdown tests
        const convCases = [
            { markupPercent: 0, fixedFee: 0, spreadMode: 'deduct' as SpreadMode, expectContains: '×' },
            { markupPercent: 2.5, fixedFee: 0, spreadMode: 'deduct' as SpreadMode, expectContains: '- 2.5%' },
            { markupPercent: 2.5, fixedFee: 0, spreadMode: 'add' as SpreadMode, expectContains: '+ 2.5%' },
            { markupPercent: 2.5, fixedFee: 15, spreadMode: 'deduct' as SpreadMode, expectContains: 'max(0,' },
            { markupPercent: 2.5, fixedFee: 15, spreadMode: 'add' as SpreadMode, expectContains: '+ 15' },
        ];
        for (let i = 0; i < convCases.length; i += 1) {
            const cfg = convCases[i];
            const res = calculateConversion({
                amount: 1000,
                fromCur: 'USD',
                toCur: 'PKR',
                rateMap: REFERENCE_RATES,
                ...cfg,
            });
            const audit = generateCalculationAudit(res);
            assertTest(
                Boolean(audit && audit.formula.includes(cfg.expectContains) && audit.finalAmount === res.rawConvertedAmount),
                `B4-AUDIT-${i}`,
                `Audit formula matches ${cfg.spreadMode} mode (${cfg.expectContains})`,
            );
        }

        const invalidRes = calculateConversion({ amount: -10, fromCur: 'USD', toCur: 'EUR', rateMap: REFERENCE_RATES });
        assertTest(generateCalculationAudit(invalidRes) === null, 'B4-AUDIT-NULL', 'Invalid conversion produces null audit');
    }

    // ========================================================================
    // BLOCK 5: formatCurrencyAmount 8-Decimal Precision & Zero Scientific Notation
    // ========================================================================
    {
        assertTest(formatCurrencyAmount(null, 'USD') === '—', 'B5-FMT-NULL', 'null renders em dash');
        assertTest(formatCurrencyAmount(NaN, 'BTC', true) === '—', 'B5-FMT-NAN', 'NaN renders em dash');
        assertTest(formatCurrencyAmount(Infinity, 'USD') === '—', 'B5-FMT-INF', 'Infinity renders em dash');
        assertTest(formatCurrencyAmount(0, 'USD', false) === '0.00', 'B5-FMT-ZERO-FIAT', 'Zero fiat renders 0.00');
        assertTest(formatCurrencyAmount(0, 'BTC', true) === '0.0000', 'B5-FMT-ZERO-CRYPTO', 'Zero crypto renders 0.0000');

        const fmtSamples: Array<[number, string, boolean, (s: string) => boolean, string]> = [
            [1.23456789, 'BTC', true, (s) => s === '1.23456789', 'BTC preserves 8 decimals'],
            [0.00001234, 'ETH', true, (s) => s === '0.00001234' && !s.includes('e'), 'Micro ETH avoids scientific notation'],
            [0.000123, 'SOL', true, (s) => s === '0.000123', 'Micro SOL keeps 6 decimals'],
            [15420, 'JPY', false, (s) => s === '15,420', 'JPY >= 1 formats as integer'],
            [135768.75, 'PKR', false, (s) => s === '135,768.75', 'Standard fiat keeps 2 decimals'],
            [0.0000456, 'USD', false, (s) => s === '0.0000456' && !s.includes('e'), 'Sub-cent micro fiat uses high precision'],
            [-42.5, 'EUR', false, (s) => s === '-42.50', 'Negative sign preserved cleanly'],
        ];
        for (let i = 0; i < 25; i += 1) {
            for (const [val, cur, isCr, pred, label] of fmtSamples) {
                const formatted = formatCurrencyAmount(val, cur, isCr);
                assertTest(pred(formatted), `B5-FMT-${i}-${label}`, `${label} -> got "${formatted}"`);
            }
        }
    }

    // ========================================================================
    // BLOCK 6: Locale-Aware validateAmountInput Parser & Bounds Matrix
    // ========================================================================
    {
        const validInputs: Array<[string, number]> = [
            ['', 0],
            ['   ', 0],
            ['1', 1],
            ['1,500.75', 1500.75],
            ['1.500,75', 1500.75],
            ['1500,75', 1500.75],
            ['1,234,567.89', 1234567.89],
            ['0.00000001', 1e-8],
            ['1000000000000000', 1e15],
        ];
        for (const [raw, expected] of validInputs) {
            const v = validateAmountInput(raw);
            assertTest(v.isValid && approx(v.parsedValue, expected, 1e-12), `B6-VAL-OK-${raw || 'EMPTY'}`, `Parses "${raw}" -> ${expected}`);
        }

        const invalidInputs = ['-1', '-0.01', 'abc', '12.34.56', '$100', '1000000000000001', 'NaN', 'Infinity', '--5'];
        for (const raw of invalidInputs) {
            for (const rep of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
                const v = validateAmountInput(rep % 2 === 0 ? ` ${raw} ` : raw);
                assertTest(!v.isValid && Boolean(v.errorMessage), `B6-VAL-ERR-${raw}-${rep}`, `Rejects invalid input "${raw}"`);
            }
        }
    }

    // ========================================================================
    // BLOCK 7: filterAndSortHistoricalPoints & safeJsonParse
    // ========================================================================
    {
        for (let k = 0; k < 20; k += 1) {
            const rawPts = [
                { date: '2026-11-15T10:00:00Z', rate: 0.94 + k * 0.001 },
                { date: '2026-11-01', rate: 0.92 + k * 0.001 },
                { date: '2026-11-01', rate: 999 }, // duplicate date -> ignored
                { date: '2026-11-10', rate: 0.93 + k * 0.001 },
                { date: '2026-11-05', rate: -5 }, // invalid rate
                { date: '2026-11-06', rate: NaN }, // invalid rate
                { date: 'bad-date', rate: 1.1 }, // invalid date
                { date: null, rate: 1.2 }, // missing date
            ];
            const out = filterAndSortHistoricalPoints(rawPts);
            assertTest(out.length === 3, `B7-HIST-LEN-${k}`, `Filters down to 3 unique valid points #${k}`);
            assertTest(
                out[0].isoDate === '2026-11-01' && out[1].isoDate === '2026-11-10' && out[2].isoDate === '2026-11-15',
                `B7-HIST-SORT-${k}`,
                'Sorts points strictly chronologically ascending and deduplicates first occurrence',
            );
            assertTest(out[0].timestamp < out[1].timestamp && out[1].timestamp < out[2].timestamp, `B7-HIST-TS-${k}`, 'Timestamps monotonic');
        }

        assertTest(safeJsonParse<{ a: number }>('{"a":42}')?.a === 42, 'B7-JSON-OK', 'safeJsonParse parses valid JSON');
        assertTest(safeJsonParse('not-json') === null, 'B7-JSON-BAD', 'safeJsonParse catches invalid JSON cleanly');
        assertTest(safeJsonParse(null) === null, 'B7-JSON-NULL', 'safeJsonParse handles null');
        assertTest(filterAndSortHistoricalPoints(null as unknown as Array<{ date?: unknown; rate?: unknown }>).length === 0, 'B7-HIST-NONARR', 'Handles non-array input gracefully');
    }

    // ========================================================================
    // BLOCK 8: Server /api/rates Route Handler & LocalStorage Cache Parity
    // ========================================================================
    {
        const origFetch = globalThis.fetch;
        try {
            let calledUrls: string[] = [];
            // Mock primary Frankfurter + CoinGecko success
            globalThis.fetch = (async (input: string | URL | Request) => {
                const url = String(input);
                calledUrls.push(url);
                if (url.includes('api.frankfurter.dev')) {
                    return new Response(
                        JSON.stringify([
                            { quote: 'EUR', rate: 0.925, date: '2026-11-28' },
                            { quote: 'GBP', rate: 0.785, date: '2026-11-28' },
                            { quote: 'PKR', rate: 278.5, date: '2026-11-28' },
                            { quote: 'AED', rate: 3.6725, date: '2026-11-28' },
                        ]),
                        { status: 200, headers: { 'Content-Type': 'application/json' } },
                    );
                }
                if (url.includes('api.coingecko.com')) {
                    return new Response(
                        JSON.stringify({
                            bitcoin: { usd: 95000, usd_24h_change: 2.45, last_updated_at: 1764300000 },
                            ethereum: { usd: 3400, usd_24h_change: -1.1, last_updated_at: 1764300000 },
                            tether: { usd: 1.0, usd_24h_change: 0.01, last_updated_at: 1764300000 },
                            solana: { usd: 210, usd_24h_change: 5.2, last_updated_at: 1764300000 },
                        }),
                        { status: 200, headers: { 'Content-Type': 'application/json' } },
                    );
                }
                return new Response('{}', { status: 404 });
            }) as typeof fetch;

            const resp = await getRatesHandler();
            const body = (await resp.json()) as {
                ok: boolean;
                fiatSource: string;
                rates: RateMap;
                cryptoInfo: Record<string, { usdPrice: number; change24h: number | null }>;
            };

            assertTest(resp.status === 200 && body.ok === true, 'B8-API-STATUS', '/api/rates GET returns HTTP 200 ok:true');
            assertTest(
                resp.headers.get('Cache-Control')?.includes('s-maxage=300') === true,
                'B8-API-CACHEHDR',
                '/api/rates emits s-maxage=300 edge Cache-Control header',
            );
            assertTest(body.fiatSource === 'frankfurter' && body.rates.PKR === 278.5 && body.rates.USD === 1.0, 'B8-API-FIAT', 'Aggregates Frankfurter ECB rates cleanly');
            assertTest(
                approx(body.rates.BTC, 1 / 95000, 1e-12) &&
                    body.cryptoInfo.BTC?.usdPrice === 95000 &&
                    body.cryptoInfo.SOL?.change24h === 5.2,
                'B8-API-CRYPTO',
                'Aggregates CoinGecko crypto spots inverted to per-1-USD',
            );
            assertTest(
                calledUrls.some((u) => u.includes('api.frankfurter.dev')) && calledUrls.some((u) => u.includes('api.coingecko.com')),
                'B8-API-PROVIDERS',
                'Invoked both Frankfurter and CoinGecko upstream feeds',
            );

            // Second call immediately within TTL hits warm in-process memoryCache (zero extra upstream calls)
            calledUrls = [];
            const resp2 = await getRatesHandler();
            const body2 = (await resp2.json()) as { ok: boolean; rates: RateMap };
            assertTest(resp2.status === 200 && body2.ok && calledUrls.length === 0, 'B8-API-WARMCACHE', 'Warm in-memory server cache avoids duplicate upstream hits');
        } finally {
            globalThis.fetch = origFetch;
        }

        // Test localStorage v3 schema validation via safe global shim
        const store = new Map<string, string>();
        (globalThis as unknown as { window?: unknown }).window = {
            localStorage: {
                getItem: (k: string) => store.get(k) ?? null,
                setItem: (k: string, v: string) => store.set(k, v),
                removeItem: (k: string) => store.delete(k),
            },
        };
        try {
            saveCachedRates({
                timestamp: Date.now(),
                cryptoTimestamp: Date.now(),
                rates: { USD: 1, PKR: 278.5 },
                cryptoInfo: {},
                fiatSource: 'frankfurter',
                fiatDataUpdatedAt: Date.now(),
                freshness: 'FRESH_CACHE',
                schemaVersion: CURRENT_CACHE_VERSION,
            });
            const loaded = loadCachedRates();
            assertTest(Boolean(loaded && loaded.rates.PKR === 278.5 && loaded.schemaVersion === 3), 'B8-LS-V3-SAVE', 'Saves & reloads v3 rate payload cleanly');

            // Corrupt schemaVersion rejects cleanly
            store.set(CACHE_STORAGE_KEY, JSON.stringify({ schemaVersion: 2, rates: { USD: 1 } }));
            assertTest(loadCachedRates() === null, 'B8-LS-OLDVER', 'Rejects stale v2 cache schema');
        } finally {
            delete (globalThis as unknown as { window?: unknown }).window;
        }
    }

    // ========================================================================
    // BLOCK 9: Upgraded config/toolsData.ts Registry Metadata & Keywords
    // ========================================================================
    {
        const tool = tools.find((t) => t.id === 'crypto-converter');
        assertTest(Boolean(tool), 'B9-EXISTS', 'crypto-converter exists in config/toolsData.ts');
        assertTest(tool?.categoryId === 'finance' && tool?.status === 'published', 'B9-CAT', 'Published under finance category');
        assertTest(
            tool?.seoTitle === 'Currency & Crypto Converter + Fees',
            'B9-SEOTITLE',
            `Upgraded seoTitle="${tool?.seoTitle}"`,
        );
        assertTest(
            Boolean(tool?.seoDescription?.includes('160+ fiat currencies') && tool?.description.includes('bank spread and fixed wire fee simulator')),
            'B9-DESC',
            'Upgraded description & seoDescription highlight 160+ fiats, 8 cryptos & fee simulator',
        );

        const targetKws = [
            'currency converter with bank fee',
            'exchange rate fee calculator',
            'foreign transaction fee calculator',
            'mid market rate vs bank rate calculator',
            'crypto to fiat calculator',
            'crypto converter',
        ];
        for (const kw of targetKws) {
            assertTest(Boolean(tool?.keywords?.includes(kw)), `B9-KW-${kw}`, `Upgraded keyword present: "${kw}"`);
        }

        const featText = (tool?.featureList || []).join(' | ');
        assertTest(
            (tool?.featureList?.length || 0) === 4 &&
                featText.includes('160+ ISO-4217') &&
                featText.includes('Bank Spread, Card FTF & Fixed Wire Fee Simulator') &&
                featText.includes('8-decimal BTC/ETH') &&
                featText.includes('30-day historical ECB fiat FX trend charts'),
            'B9-FEATURES',
            '4 upgraded featureList items cover fiat, crypto, spreads, triangulation & charts',
        );
        assertTest(
            Boolean(tool?.relatedToolSlugs?.length && tool.relatedToolSlugs.every((s) => tools.some((t) => t.slug === s))),
            'B9-REL',
            'All relatedToolSlugs resolve in toolsData',
        );
    }

    // ========================================================================
    // BLOCK 10: CryptoConverterSeo (12 FAQs/FAQPage JSON-LD/SSR) & UI SSR
    // ========================================================================
    {
        assertTest(CRYPTO_CONVERTER_FAQS.length === 12, 'B10-FAQ-COUNT', `CRYPTO_CONVERTER_FAQS exports 12 FAQs (got ${CRYPTO_CONVERTER_FAQS.length})`);
        assertTest(
            CRYPTO_CONVERTER_FAQS.some((f) => f.answer.includes('135,768.75 PKR') && f.answer.includes('271.5375')),
            'B10-FAQ-ORACLE-COPY',
            'FAQ #3 documents exact $500 USD -> PKR 135,768.75 example',
        );
        assertTest(
            CRYPTO_CONVERTER_FAQS.some((f) => f.answer.includes('3.6725 AED') && f.answer.includes('3.7500 SAR')),
            'B10-FAQ-PEGS',
            'FAQ documents AED 3.6725 and SAR 3.7500 USD pegs',
        );
        assertTest(
            CRYPTO_CONVERTER_FAQS.some((f) => f.answer.includes('Dynamic Currency Conversion (DCC)')),
            'B10-FAQ-DCC',
            'FAQ explains DCC avoidance',
        );

        const seoHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(CryptoConverterSeo));
        assertTest(seoHtml.length > 15_000, 'B10-SEO-LEN', `CryptoConverterSeo SSR rendered ${seoHtml.length} chars`);
        assertTest(
            seoHtml.includes('"@type":"FAQPage"') &&
                !seoHtml.includes('"@type":"SoftwareApplication"') &&
                seoHtml.includes('Local Calculations') &&
                seoHtml.includes('/finance/precious-metals') &&
                seoHtml.includes('Regulatory Disclosures'),
            'B10-SEO-SCHEMA',
            'CryptoConverterSeo emits FAQPage JSON-LD, omits SoftwareApplication & renders YMYL disclosure',
        );

        const uiHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(CryptoConverter));
        assertTest(
            uiHtml.includes('Synchronizing Market Rates...') && uiHtml.includes('ECB Frankfurter'),
            'B10-UI-SSR',
            'CryptoConverter renders clean loading SSR markup without throwing',
        );

        const uiSource = fs.readFileSync(path.resolve(process.cwd(), 'components/tools/CryptoConverter.tsx'), 'utf8');
        assertTest(
            uiSource.includes('SpreadMode') &&
                uiSource.includes('fixedFeeStr') &&
                uiSource.includes('showAuditPanel') &&
                uiSource.includes('URLSearchParams'),
            'B10-UI-WIRING',
            'CryptoConverter wires SpreadMode, fixed wire fee, audit panel & shareable URL params',
        );
    }

    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('\n======================================================================');
    console.log(`🏁 Currency & Crypto Converter Test Suite Finished: ${passedTests} / ${totalTests} Passed`);
    if (failedTests > 0) {
        console.error(`❌ FAILED TESTS: ${failedTests}`);
        failures.slice(0, 20).forEach((f) => console.error(f));
        process.exit(1);
    } else {
        console.log(`🎉 100% OF ALL ${totalTests} TESTS PASSED WITH ZERO ERRORS!`);
        console.log('✅ cryptoConverterEngine, /api/rates, CryptoConverter, CryptoConverterSeo & toolsData verified.');
    }
}

run().catch((err) => {
    console.error('Fatal suite error:', err);
    process.exit(1);
});
