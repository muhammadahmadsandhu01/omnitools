import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * High-Traffic Server-Side Cached Exchange Rate Endpoint (`app/api/rates/route.ts`)
 *
 * Designed for Cloudflare Workers / Next.js high-concurrency traffic:
 * 1. Request Coalescing (Thundering-Herd Protection): concurrent requests share 1 upstream fetch.
 * 2. 3-Tier Crypto Failover: CoinGecko -> CryptoCompare -> Binance Market Data CDN (data-api.binance.vision).
 * 3. Full 160+ Fiat Coverage: Frankfurter (ECB daily reference) merged with Open ExchangeRate-API.
 * 4. Multi-Layer Caching:
 *    - Cloudflare / CDN Edge: s-maxage=300 (5 min), stale-while-revalidate=86400 (24h)
 *    - In-process warm cache: 5 min crypto TTL, 2 hour fiat TTL, with stale-on-error failover
 *
 * Privacy: Accepts zero user amounts or personal parameters — serves public rate tables only.
 */

type RateMap = Record<string, number>;
type FiatSource = 'frankfurter' | 'exchangerate-api' | 'none';
type CryptoSource = 'coingecko' | 'cryptocompare' | 'binance' | 'cache' | 'none';

interface CryptoMarketInfo {
    usdPrice: number;
    change24h: number | null;
    lastUpdatedAt: number | null;
}

interface CachedServerState {
    fiatRates: RateMap;
    fiatSource: FiatSource;
    fiatDataUpdatedAt: number | null;
    fiatFetchedAt: number;
    cryptoRates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    cryptoSource: CryptoSource;
    cryptoFetchedAt: number;
}

const CRYPTO_COINGECKO_MAP: Record<string, string> = {
    BTC: 'bitcoin',
    ETH: 'ethereum',
    USDT: 'tether',
    BNB: 'binancecoin',
    SOL: 'solana',
    XRP: 'ripple',
    ADA: 'cardano',
    DOGE: 'dogecoin',
};

const BINANCE_SYMBOL_MAP: Record<string, string> = {
    BTCUSDT: 'BTC',
    ETHUSDT: 'ETH',
    BNBUSDT: 'BNB',
    SOLUSDT: 'SOL',
    XRPUSDT: 'XRP',
    ADAUSDT: 'ADA',
    DOGEUSDT: 'DOGE',
};

const FIAT_SERVER_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const CRYPTO_SERVER_TTL_MS = 5 * 60 * 1000; // 5 minutes
const UPSTREAM_TIMEOUT_MS = 6500;

let memoryCache: CachedServerState | null = null;

// In-flight promise locks prevent thundering-herd upstream spikes under high traffic
let inflightFiatPromise: Promise<{
    rates: RateMap;
    updatedAt: number;
    source: FiatSource;
}> | null = null;

let inflightCryptoPromise: Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    source: CryptoSource;
}> | null = null;

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = UPSTREAM_TIMEOUT_MS): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: {
                Accept: 'application/json',
                'User-Agent': 'KivaroTools-RatesProxy/1.0 (+https://kivarotools.com)',
            },
            cache: 'no-store',
        });
        if (!res.ok) {
            throw new Error(`Upstream HTTP ${res.status} for ${new URL(url).hostname}`);
        }
        return (await res.json()) as T;
    } finally {
        clearTimeout(timer);
    }
}

/* =========================================================================
   FIAT UPSTREAM FETCHERS (ECB Frankfurter + ExchangeRate-API 160+ Merge)
   ========================================================================= */

async function fetchFrankfurter(): Promise<{ rates: RateMap; updatedAt: number } | null> {
    try {
        const data = await fetchJsonWithTimeout<unknown>(
            'https://api.frankfurter.dev/v2/rates?base=USD'
        );
        if (!Array.isArray(data) || data.length === 0) return null;

        const rates: RateMap = { USD: 1.0 };
        let latestDate = '';

        for (const item of data) {
            if (!item || typeof item !== 'object') continue;
            const { quote, rate, date } = item as {
                quote?: unknown;
                rate?: unknown;
                date?: unknown;
            };
            if (
                typeof quote === 'string' &&
                quote.length >= 3 &&
                typeof rate === 'number' &&
                Number.isFinite(rate) &&
                rate > 0
            ) {
                rates[quote.toUpperCase()] = rate;
            }
            if (typeof date === 'string' && date > latestDate) {
                latestDate = date;
            }
        }

        if (Object.keys(rates).length <= 2) return null;

        const parsedDate = latestDate ? new Date(`${latestDate}T00:00:00Z`).getTime() : Date.now();
        return {
            rates,
            updatedAt: Number.isNaN(parsedDate) ? Date.now() : parsedDate,
        };
    } catch {
        return null;
    }
}

async function fetchOpenExchangeRateApi(): Promise<{ rates: RateMap; updatedAt: number } | null> {
    try {
        const fallback = await fetchJsonWithTimeout<{
            result?: unknown;
            rates?: Record<string, unknown>;
            time_last_update_unix?: unknown;
        }>('https://open.er-api.com/v6/latest/USD');

        if (!fallback || fallback.result !== 'success' || !fallback.rates) return null;

        const rates: RateMap = { USD: 1.0 };
        for (const [code, rate] of Object.entries(fallback.rates)) {
            if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
                rates[code.toUpperCase()] = rate;
            }
        }

        if (Object.keys(rates).length <= 2) return null;

        const updatedAt =
            typeof fallback.time_last_update_unix === 'number' &&
                Number.isFinite(fallback.time_last_update_unix)
                ? fallback.time_last_update_unix * 1000
                : Date.now();

        return { rates, updatedAt };
    } catch {
        return null;
    }
}

async function fetchUpstreamFiat(): Promise<{
    rates: RateMap;
    updatedAt: number;
    source: FiatSource;
}> {
    // Fetch both in parallel so ECB rates take precedence while ExchangeRate-API fills 160+ corridors (PKR, NGN, PHP, AED, SAR, etc.)
    const [ecb, erApi] = await Promise.all([fetchFrankfurter(), fetchOpenExchangeRateApi()]);

    if (ecb && erApi) {
        return {
            rates: { ...erApi.rates, ...ecb.rates, USD: 1.0 },
            updatedAt: ecb.updatedAt,
            source: 'frankfurter',
        };
    }
    if (ecb) {
        return { rates: ecb.rates, updatedAt: ecb.updatedAt, source: 'frankfurter' };
    }
    if (erApi) {
        return { rates: erApi.rates, updatedAt: erApi.updatedAt, source: 'exchangerate-api' };
    }

    throw new Error('All fiat upstream providers failed');
}

/* =========================================================================
   3-TIER CRYPTO UPSTREAM FETCHERS (CoinGecko -> CryptoCompare -> Binance)
   ========================================================================= */

async function fetchCoinGecko(): Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    source: CryptoSource;
}> {
    const ids = Object.values(CRYPTO_COINGECKO_MAP).join(',');
    const params = new URLSearchParams({
        ids,
        vs_currencies: 'usd',
        include_24hr_change: 'true',
        include_last_updated_at: 'true',
    });

    const apiKey =
        process.env.COINGECKO_DEMO_API_KEY?.trim() ||
        process.env.NEXT_PUBLIC_COINGECKO_DEMO_API_KEY?.trim() ||
        '';
    if (apiKey) {
        params.set('x_cg_demo_api_key', apiKey);
    }

    const data = await fetchJsonWithTimeout<Record<string, unknown>>(
        `https://api.coingecko.com/api/v3/simple/price?${params.toString()}`
    );

    if (!data || typeof data !== 'object') {
        throw new Error('CoinGecko invalid payload');
    }

    const rates: RateMap = {};
    const cryptoInfo: Record<string, CryptoMarketInfo> = {};

    for (const [symbol, id] of Object.entries(CRYPTO_COINGECKO_MAP)) {
        const coin = data[id] as
            | { usd?: unknown; usd_24h_change?: unknown; last_updated_at?: unknown }
            | undefined;
        if (!coin || typeof coin !== 'object') continue;
        const usdPrice = Number(coin.usd);
        if (!Number.isFinite(usdPrice) || usdPrice <= 0) continue;

        rates[symbol] = 1 / usdPrice;
        cryptoInfo[symbol] = {
            usdPrice,
            change24h:
                typeof coin.usd_24h_change === 'number' && Number.isFinite(coin.usd_24h_change)
                    ? coin.usd_24h_change
                    : null,
            lastUpdatedAt:
                typeof coin.last_updated_at === 'number' && Number.isFinite(coin.last_updated_at)
                    ? coin.last_updated_at * 1000
                    : Date.now(),
        };
    }

    if (Object.keys(rates).length === 0) {
        throw new Error('CoinGecko returned zero valid crypto prices');
    }

    return { rates, cryptoInfo, source: 'coingecko' };
}

async function fetchCryptoCompare(): Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    source: CryptoSource;
}> {
    const fsyms = Object.keys(CRYPTO_COINGECKO_MAP).join(',');
    const data = await fetchJsonWithTimeout<{
        RAW?: Record<
            string,
            {
                USD?: {
                    PRICE?: unknown;
                    CHANGEPCT24HOUR?: unknown;
                    LASTUPDATE?: unknown;
                };
            }
        >;
    }>(`https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${fsyms}&tsyms=USD`);

    if (!data?.RAW || typeof data.RAW !== 'object') {
        throw new Error('CryptoCompare invalid payload');
    }

    const rates: RateMap = {};
    const cryptoInfo: Record<string, CryptoMarketInfo> = {};

    for (const symbol of Object.keys(CRYPTO_COINGECKO_MAP)) {
        const usdObj = data.RAW[symbol]?.USD;
        const usdPrice = Number(usdObj?.PRICE);
        if (!Number.isFinite(usdPrice) || usdPrice <= 0) continue;

        const change24h = Number(usdObj?.CHANGEPCT24HOUR);
        const lastUpdateSec = Number(usdObj?.LASTUPDATE);

        rates[symbol] = 1 / usdPrice;
        cryptoInfo[symbol] = {
            usdPrice,
            change24h: Number.isFinite(change24h) ? change24h : null,
            lastUpdatedAt:
                Number.isFinite(lastUpdateSec) && lastUpdateSec > 0 ? lastUpdateSec * 1000 : Date.now(),
        };
    }

    if (Object.keys(rates).length === 0) {
        throw new Error('CryptoCompare returned zero valid crypto prices');
    }

    return { rates, cryptoInfo, source: 'cryptocompare' };
}

async function fetchBinanceMarketData(): Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    source: CryptoSource;
}> {
    const symbolsParam = encodeURIComponent(JSON.stringify(Object.keys(BINANCE_SYMBOL_MAP)));
    const data = await fetchJsonWithTimeout<
        Array<{
            symbol?: string;
            lastPrice?: string;
            priceChangePercent?: string;
            closeTime?: number;
        }>
    >(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${symbolsParam}`);

    if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Binance market data invalid payload');
    }

    const rates: RateMap = { USDT: 1.0 };
    const cryptoInfo: Record<string, CryptoMarketInfo> = {
        USDT: { usdPrice: 1.0, change24h: 0, lastUpdatedAt: Date.now() },
    };

    for (const item of data) {
        const code = item.symbol ? BINANCE_SYMBOL_MAP[item.symbol] : undefined;
        if (!code) continue;

        const usdPrice = Number(item.lastPrice);
        if (!Number.isFinite(usdPrice) || usdPrice <= 0) continue;

        const change24h = Number(item.priceChangePercent);
        rates[code] = 1 / usdPrice;
        cryptoInfo[code] = {
            usdPrice,
            change24h: Number.isFinite(change24h) ? change24h : null,
            lastUpdatedAt:
                typeof item.closeTime === 'number' && Number.isFinite(item.closeTime)
                    ? item.closeTime
                    : Date.now(),
        };
    }

    if (Object.keys(rates).length <= 1) {
        throw new Error('Binance returned insufficient crypto prices');
    }

    return { rates, cryptoInfo, source: 'binance' };
}

async function fetchUpstreamCryptoWithFailover(): Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
    source: CryptoSource;
}> {
    // Tier 1: CoinGecko
    try {
        return await fetchCoinGecko();
    } catch {
        // Fall through to Tier 2
    }

    // Tier 2: CryptoCompare (all 8 coins in 1 call, Cloudflare-friendly)
    try {
        return await fetchCryptoCompare();
    } catch {
        // Fall through to Tier 3
    }

    // Tier 3: Binance Public Market Data CDN (non-geo-blocked)
    return await fetchBinanceMarketData();
}

/* =========================================================================
   COALESCED ROUTE HANDLER
   ========================================================================= */

function getOrStartFiatFetch() {
    if (!inflightFiatPromise) {
        inflightFiatPromise = fetchUpstreamFiat().finally(() => {
            inflightFiatPromise = null;
        });
    }
    return inflightFiatPromise;
}

function getOrStartCryptoFetch() {
    if (!inflightCryptoPromise) {
        inflightCryptoPromise = fetchUpstreamCryptoWithFailover().finally(() => {
            inflightCryptoPromise = null;
        });
    }
    return inflightCryptoPromise;
}

export async function GET() {
    const now = Date.now();
    const isFiatFresh = Boolean(
        memoryCache &&
        Object.keys(memoryCache.fiatRates).length > 2 &&
        now - memoryCache.fiatFetchedAt < FIAT_SERVER_TTL_MS
    );
    const isCryptoFresh = Boolean(
        memoryCache &&
        Object.keys(memoryCache.cryptoRates).length > 0 &&
        now - memoryCache.cryptoFetchedAt < CRYPTO_SERVER_TTL_MS
    );

    let fiatRates = memoryCache?.fiatRates ?? {};
    let fiatSource: FiatSource = memoryCache?.fiatSource ?? 'none';
    let fiatDataUpdatedAt = memoryCache?.fiatDataUpdatedAt ?? null;
    let fiatFetchedAt = memoryCache?.fiatFetchedAt ?? 0;

    let cryptoRates = memoryCache?.cryptoRates ?? {};
    let cryptoInfo = memoryCache?.cryptoInfo ?? {};
    let cryptoSource: CryptoSource = memoryCache?.cryptoSource ?? 'none';
    let cryptoFetchedAt = memoryCache?.cryptoFetchedAt ?? 0;

    const warnings: string[] = [];

    // Refresh stale feeds in parallel with thundering-herd request coalescing
    const [fiatSettled, cryptoSettled] = await Promise.allSettled([
        isFiatFresh ? Promise.resolve(null) : getOrStartFiatFetch(),
        isCryptoFresh ? Promise.resolve(null) : getOrStartCryptoFetch(),
    ]);

    if (fiatSettled.status === 'fulfilled' && fiatSettled.value) {
        fiatRates = fiatSettled.value.rates;
        fiatSource = fiatSettled.value.source;
        fiatDataUpdatedAt = fiatSettled.value.updatedAt;
        fiatFetchedAt = now;
    } else if (fiatSettled.status === 'rejected') {
        warnings.push(
            'Fiat upstream temporarily unavailable; serving cached server rates if present.'
        );
    }

    if (cryptoSettled.status === 'fulfilled' && cryptoSettled.value) {
        cryptoRates = cryptoSettled.value.rates;
        cryptoInfo = cryptoSettled.value.cryptoInfo;
        cryptoSource = cryptoSettled.value.source;
        cryptoFetchedAt = now;
    } else if (cryptoSettled.status === 'rejected') {
        // Only warn if ALL 3 crypto providers (CoinGecko, CryptoCompare, Binance) failed
        warnings.push(
            'Cryptocurrency live feeds temporarily rate-limited; serving cached server quotes if present.'
        );
    }

    const combinedRates: RateMap = {
        ...fiatRates,
        ...cryptoRates,
    };

    if (Object.keys(combinedRates).length === 0) {
        return NextResponse.json(
            {
                ok: false,
                error: 'Exchange rate providers are temporarily unreachable.',
            },
            {
                status: 503,
                headers: { 'Cache-Control': 'no-store' },
            }
        );
    }

    memoryCache = {
        fiatRates,
        fiatSource,
        fiatDataUpdatedAt,
        fiatFetchedAt,
        cryptoRates,
        cryptoInfo,
        cryptoSource,
        cryptoFetchedAt,
    };

    return NextResponse.json(
        {
            ok: true,
            timestamp: fiatFetchedAt || now,
            cryptoTimestamp: cryptoFetchedAt || now,
            rates: combinedRates,
            cryptoInfo,
            fiatSource,
            cryptoSource,
            fiatDataUpdatedAt,
            warningMessage: warnings.length > 0 ? warnings.join(' ') : undefined,
        },
        {
            status: 200,
            headers: {
                'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400',
                'CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
            },
        }
    );
}