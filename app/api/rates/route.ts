import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * Server-Side Cached Exchange Rate Endpoint (`app/api/rates/route.ts`)
 *
 * Aggregates public reference rate tables on the server / edge so client browsers
 * do not hit CoinGecko HTTP 429 IP rate limits or suffer static-render outages.
 *
 * Privacy: Accepts zero user amounts or personal parameters — serves public rate tables only.
 * Caching:
 * - CDN / Cloudflare Edge: s-maxage=300 (5 min), stale-while-revalidate=3600 (1 hour)
 * - In-process warm cache: 5 min crypto TTL, 2 hour fiat TTL, with stale-on-error failover
 */

type RateMap = Record<string, number>;
type FiatSource = 'frankfurter' | 'exchangerate-api' | 'none';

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

const FIAT_SERVER_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const CRYPTO_SERVER_TTL_MS = 5 * 60 * 1000; // 5 minutes
const UPSTREAM_TIMEOUT_MS = 8000;

let memoryCache: CachedServerState | null = null;

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = UPSTREAM_TIMEOUT_MS): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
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

async function fetchUpstreamFiat(): Promise<{
    rates: RateMap;
    updatedAt: number;
    source: FiatSource;
}> {
    // Primary: Frankfurter (ECB Daily Reference)
    try {
        const data = await fetchJsonWithTimeout<unknown>(
            'https://api.frankfurter.dev/v2/rates?base=USD'
        );
        if (Array.isArray(data) && data.length > 0) {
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
            if (Object.keys(rates).length > 2) {
                const parsedDate = latestDate ? new Date(`${latestDate}T00:00:00Z`).getTime() : Date.now();
                return {
                    rates,
                    updatedAt: Number.isNaN(parsedDate) ? Date.now() : parsedDate,
                    source: 'frankfurter',
                };
            }
        }
    } catch {
        // Fall through to ExchangeRate-API
    }

    // Secondary Fallback: Open ExchangeRate-API (160+ ISO-4217 currencies)
    const fallback = await fetchJsonWithTimeout<{
        result?: unknown;
        rates?: Record<string, unknown>;
        time_last_update_unix?: unknown;
    }>('https://open.er-api.com/v6/latest/USD');

    if (!fallback || fallback.result !== 'success' || !fallback.rates) {
        throw new Error('Both fiat upstream providers failed');
    }

    const rates: RateMap = { USD: 1.0 };
    for (const [code, rate] of Object.entries(fallback.rates)) {
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
            rates[code.toUpperCase()] = rate;
        }
    }

    const updatedAt =
        typeof fallback.time_last_update_unix === 'number' &&
            Number.isFinite(fallback.time_last_update_unix)
            ? fallback.time_last_update_unix * 1000
            : Date.now();

    return {
        rates,
        updatedAt,
        source: 'exchangerate-api',
    };
}

async function fetchUpstreamCrypto(): Promise<{
    rates: RateMap;
    cryptoInfo: Record<string, CryptoMarketInfo>;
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
        throw new Error('CoinGecko returned an invalid payload');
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
                    : null,
        };
    }

    if (Object.keys(rates).length === 0) {
        throw new Error('CoinGecko returned zero valid crypto prices');
    }

    return { rates, cryptoInfo };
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
    let cryptoFetchedAt = memoryCache?.cryptoFetchedAt ?? 0;

    const warnings: string[] = [];

    // Refresh stale feeds in parallel
    const [fiatSettled, cryptoSettled] = await Promise.allSettled([
        isFiatFresh ? Promise.resolve(null) : fetchUpstreamFiat(),
        isCryptoFresh ? Promise.resolve(null) : fetchUpstreamCrypto(),
    ]);

    if (fiatSettled.status === 'fulfilled' && fiatSettled.value) {
        fiatRates = fiatSettled.value.rates;
        fiatSource = fiatSettled.value.source;
        fiatDataUpdatedAt = fiatSettled.value.updatedAt;
        fiatFetchedAt = now;
    } else if (fiatSettled.status === 'rejected') {
        warnings.push('Fiat upstream temporarily unavailable; serving cached server rates if present.');
    }

    if (cryptoSettled.status === 'fulfilled' && cryptoSettled.value) {
        cryptoRates = cryptoSettled.value.rates;
        cryptoInfo = cryptoSettled.value.cryptoInfo;
        cryptoFetchedAt = now;
    } else if (cryptoSettled.status === 'rejected') {
        warnings.push(
            'Cryptocurrency upstream temporarily rate-limited; serving cached server quotes if present.'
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
            fiatDataUpdatedAt,
            warningMessage: warnings.length > 0 ? warnings.join(' ') : undefined,
        },
        {
            status: 200,
            headers: {
                'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
            },
        }
    );
}