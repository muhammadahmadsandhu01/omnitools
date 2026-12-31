'use client';

import {
  AlertTriangle,
  ArrowRightLeft,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export * from './cryptoConverterEngine';
import {
  type RateMap,
  type NormalizedRatesPayload,
  type HistoricalChartPoint,
  type SpreadMode,
  TOP_FIAT_CURRENCIES,
  TOP_CRYPTO_CURRENCIES,
  QUICK_CURRENCY_CODES,
  POPULAR_PAIRS,
  classifyCurrencyCode,
  isCryptoCurrency,
  calculateConversion,
  generateCalculationAudit,
  formatCurrencyAmount,
  validateAmountInput,
  getConsolidatedMarketRates,
  getHistoricalChartData,
} from './cryptoConverterEngine';

/* =========================================================================
   REACT COMPONENT UI LAYER
   ========================================================================= */

export default function CryptoConverter() {
  const [ratesPayload, setRatesPayload] = useState<NormalizedRatesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusNotification, setStatusNotification] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // User input states
  const [amountStr, setAmountStr] = useState('1');
  const [debouncedAmount, setDebouncedAmount] = useState(1);
  const [fromCur, setFromCur] = useState('USD');
  const [toCur, setToCur] = useState('PKR');

  // Commercial markup & fee simulator states
  const [includeMarkup, setIncludeMarkup] = useState(false);
  const [spreadMode, setSpreadMode] = useState<SpreadMode>('deduct');
  const [markupOption, setMarkupOption] = useState('2');
  const [customMarkup, setCustomMarkup] = useState('4');
  const [fixedFeeStr, setFixedFeeStr] = useState('0');

  // Audit breakdown accordion state
  const [showAuditPanel, setShowAuditPanel] = useState(false);

  // Chart states
  const [chartPoints, setChartPoints] = useState<HistoricalChartPoint[]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartMessage, setChartMessage] = useState('');

  const [copied, setCopied] = useState(false);

  // Active rate map
  const rateMap: RateMap = useMemo(() => {
    return ratesPayload?.rates || {};
  }, [ratesPayload]);

  // Cleanly separate additional currencies returned by APIs into Fiat, Crypto, and Metals/SDR
  const { additionalFiatCodes, additionalCryptoCodes, additionalMetalCodes } = useMemo(() => {
    const topCodes = new Set([
      ...TOP_FIAT_CURRENCIES.map((c) => c.code),
      ...TOP_CRYPTO_CURRENCIES.map((c) => c.code),
    ]);

    const fiat: string[] = [];
    const crypto: string[] = [];
    const metal: string[] = [];

    Object.keys(rateMap)
      .filter((code) => !topCodes.has(code))
      .sort()
      .forEach((code) => {
        const group = classifyCurrencyCode(code);
        if (group === 'crypto') crypto.push(code);
        else if (group === 'metal') metal.push(code);
        else fiat.push(code);
      });

    return {
      additionalFiatCodes: fiat,
      additionalCryptoCodes: crypto,
      additionalMetalCodes: metal,
    };
  }, [rateMap]);

  // Primary market rate data fetcher
  const loadMarketRates = useCallback(async (forceRefresh = false) => {
    setRefreshing(true);
    setErrorMessage(null);

    try {
      const result = await getConsolidatedMarketRates(forceRefresh);
      setRatesPayload(result.payload);

      if (result.errorMessage) {
        setErrorMessage(result.errorMessage);
      } else if (result.warningMessage) {
        setStatusNotification(result.warningMessage);
      } else {
        setStatusNotification(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to synchronize market rates.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initialize from URL parameters or timezone locale
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window === 'undefined') return;

      const params = new URLSearchParams(window.location.search);
      const urlAmt = params.get('amount');
      const urlFrom = params.get('from')?.toUpperCase().trim();
      const urlTo = params.get('to')?.toUpperCase().trim();
      const urlMarkup = params.get('markup');
      const urlMode = params.get('mode')?.toLowerCase().trim();
      const urlFee = params.get('fee');

      if (urlAmt) {
        const validated = validateAmountInput(urlAmt);
        if (validated.isValid && validated.parsedValue > 0) {
          setAmountStr(urlAmt);
          setDebouncedAmount(validated.parsedValue);
        }
      }

      if (urlFrom && urlFrom.length >= 3) {
        setFromCur(urlFrom);
      }

      if (urlTo && urlTo.length >= 3) {
        setToCur(urlTo);
      } else {
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
          if (tz.includes('Karachi')) setToCur('PKR');
          else if (tz.includes('Kolkata')) setToCur('INR');
          else if (tz.includes('London')) setToCur('GBP');
          else if (tz.includes('Dubai')) setToCur('AED');
          else if (tz.includes('Riyadh')) setToCur('SAR');
          else if (tz.includes('Sydney')) setToCur('AUD');
          else if (tz.includes('Lagos')) setToCur('NGN');
          else if (tz.includes('Manila')) setToCur('PHP');
          else if (tz.includes('Johannesburg')) setToCur('ZAR');
        } catch { }
      }

      if (urlMode === 'add' || urlMode === 'deduct') {
        setSpreadMode(urlMode);
      }

      if (urlMarkup) {
        const numMarkup = Number(urlMarkup);
        if (Number.isFinite(numMarkup) && numMarkup > 0) {
          setIncludeMarkup(true);
          if (['0.5', '1', '2', '3'].includes(urlMarkup)) {
            setMarkupOption(urlMarkup);
          } else {
            setMarkupOption('custom');
            setCustomMarkup(urlMarkup);
          }
        }
      }

      if (urlFee) {
        const numFee = Number(urlFee);
        if (Number.isFinite(numFee) && numFee > 0) {
          setIncludeMarkup(true);
          setFixedFeeStr(urlFee);
        }
      }

      void loadMarketRates(false);
    }, 0);

    return () => clearTimeout(timer);
  }, [loadMarketRates]);

  // Debounce amount input and synchronize shareable URL
  const isFirstSyncRef = useRef(true);
  useEffect(() => {
    const handler = setTimeout(() => {
      const validated = validateAmountInput(amountStr);
      setDebouncedAmount(validated.isValid ? validated.parsedValue : 0);

      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);

        if (amountStr.trim() && amountStr.trim() !== '1') {
          url.searchParams.set('amount', amountStr.trim());
        } else {
          url.searchParams.delete('amount');
        }

        url.searchParams.set('from', fromCur);
        url.searchParams.set('to', toCur);

        if (includeMarkup) {
          const effectivePct = markupOption === 'custom' ? customMarkup : markupOption;
          url.searchParams.set('markup', effectivePct);
          if (spreadMode !== 'deduct') {
            url.searchParams.set('mode', spreadMode);
          } else {
            url.searchParams.delete('mode');
          }
          const numFee = Number(fixedFeeStr);
          if (Number.isFinite(numFee) && numFee > 0) {
            url.searchParams.set('fee', fixedFeeStr.trim());
          } else {
            url.searchParams.delete('fee');
          }
        } else {
          url.searchParams.delete('markup');
          url.searchParams.delete('mode');
          url.searchParams.delete('fee');
        }

        if (!isFirstSyncRef.current) {
          window.history.replaceState({}, '', url.toString());
        } else {
          isFirstSyncRef.current = false;
        }
      }
    }, 280);

    return () => clearTimeout(handler);
  }, [amountStr, fromCur, toCur, includeMarkup, markupOption, customMarkup, spreadMode, fixedFeeStr]);

  // Compute active markup percentage and fixed fee
  const activeMarkupPercent = useMemo(() => {
    if (!includeMarkup) return 0;
    if (markupOption === 'custom') {
      const val = Number(customMarkup);
      return Number.isFinite(val) && val >= 0 ? Math.min(100, val) : 0;
    }
    return Number(markupOption) || 0;
  }, [includeMarkup, markupOption, customMarkup]);

  const activeFixedFee = useMemo(() => {
    if (!includeMarkup) return 0;
    const val = Number(fixedFeeStr);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [includeMarkup, fixedFeeStr]);

  // Primary conversion calculation using canonical engine
  const conversionResult = useMemo(() => {
    return calculateConversion({
      amount: debouncedAmount,
      fromCur,
      toCur,
      rateMap,
      markupPercent: activeMarkupPercent,
      fixedFee: activeFixedFee,
      spreadMode,
    });
  }, [debouncedAmount, fromCur, toCur, rateMap, activeMarkupPercent, activeFixedFee, spreadMode]);

  // Audit breakdown derived from canonical result
  const calculationAudit = useMemo(() => {
    return generateCalculationAudit(conversionResult);
  }, [conversionResult]);

  // Load 30-day historical chart points for fiat pairs
  const loadChartData = useCallback(async () => {
    const isFromCrypto = isCryptoCurrency(fromCur);
    const isToCrypto = isCryptoCurrency(toCur);

    if (isFromCrypto || isToCrypto) {
      setChartPoints([]);
      setChartMessage(
        '30-day historical trend charts are powered by ECB fiat reference data. Live CoinGecko 24-hour market movement is displayed below for cryptocurrencies.'
      );
      return;
    }

    if (fromCur === toCur) {
      setChartPoints([]);
      setChartMessage('Identical base and target currency selected.');
      return;
    }

    setChartLoading(true);
    setChartMessage('');

    try {
      const result = await getHistoricalChartData(fromCur, toCur);
      setChartPoints(result.points);
      if (result.message && result.points.length === 0) {
        setChartMessage(result.message);
      }
    } catch {
      setChartPoints([]);
      setChartMessage('Historical market trend is temporarily unavailable.');
    } finally {
      setChartLoading(false);
    }
  }, [fromCur, toCur]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loading && Object.keys(rateMap).length > 0) {
        void loadChartData();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [loading, fromCur, toCur, rateMap, loadChartData]);

  // Swap currencies with mathematical inversion
  const handleSwap = () => {
    setFromCur(toCur);
    setToCur(fromCur);
  };

  // Copy result to clipboard
  const handleCopy = async () => {
    if (!conversionResult.isValid || conversionResult.rawConvertedAmount === null) return;

    const fromFormatted = formatCurrencyAmount(debouncedAmount, fromCur, isCryptoCurrency(fromCur));
    const toFormatted = formatCurrencyAmount(
      conversionResult.rawConvertedAmount,
      toCur,
      isCryptoCurrency(toCur)
    );
    const text = `${fromFormatted} ${fromCur} = ${toFormatted} ${toCur}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  // Crypto market stats
  const activeCryptoInfo = useMemo(() => {
    const cryptoCur = isCryptoCurrency(fromCur)
      ? fromCur
      : isCryptoCurrency(toCur)
        ? toCur
        : null;
    if (!cryptoCur || !ratesPayload?.cryptoInfo[cryptoCur]) return null;
    return {
      code: cryptoCur,
      ...ratesPayload.cryptoInfo[cryptoCur],
    };
  }, [fromCur, toCur, ratesPayload]);

  // Freshness metadata helpers
  const freshnessLabel = useMemo(() => {
    const state = ratesPayload?.freshness || 'UNAVAILABLE';
    switch (state) {
      case 'LIVE':
        return {
          text: 'LATEST RATES',
          color:
            'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
        };
      case 'FRESH_CACHE':
        return {
          text: 'CACHED (FRESH)',
          color:
            'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
        };
      case 'STALE_CACHE':
        return {
          text: 'CACHED (STALE)',
          color:
            'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
        };
      case 'OFFLINE':
        return {
          text: 'OFFLINE MODE',
          color:
            'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-800',
        };
      default:
        return {
          text: 'RATES UNAVAILABLE',
          color:
            'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
        };
    }
  }, [ratesPayload]);

  const sourceName = useMemo(() => {
    if (!ratesPayload) return 'Reference data';
    if (ratesPayload.fiatSource === 'frankfurter') return 'Frankfurter (ECB Daily Reference FX)';
    if (ratesPayload.fiatSource === 'exchangerate-api')
      return 'ExchangeRate-API (Secondary Fallback)';
    return 'Cached Market Data';
  }, [ratesPayload]);

  const formatTimestamp = (ts: number | null | undefined) => {
    if (!ts) return 'N/A';
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(ts);
  };

  const renderCurrencyOptgroups = (prefix: string) => (
    <>
      <optgroup label="Major Fiat Currencies">
        {TOP_FIAT_CURRENCIES.map((c) => (
          <option key={`${prefix}-${c.code}`} value={c.code}>
            {c.code} — {c.name} ({c.symbol})
          </option>
        ))}
      </optgroup>
      <optgroup label="Major Cryptocurrencies (8)">
        {TOP_CRYPTO_CURRENCIES.map((c) => (
          <option key={`${prefix}-${c.code}`} value={c.code}>
            {c.code} — {c.name} ({c.symbol})
          </option>
        ))}
      </optgroup>
      {additionalCryptoCodes.length > 0 && (
        <optgroup label="Additional Cryptocurrencies">
          {additionalCryptoCodes.map((code) => (
            <option key={`${prefix}-${code}`} value={code}>
              {code}
            </option>
          ))}
        </optgroup>
      )}
      {additionalMetalCodes.length > 0 && (
        <optgroup label="Precious Metals & Special Units">
          {additionalMetalCodes.map((code) => (
            <option key={`${prefix}-${code}`} value={code}>
              {code}
            </option>
          ))}
        </optgroup>
      )}
      {additionalFiatCodes.length > 0 && (
        <optgroup label="Additional World Currencies">
          {additionalFiatCodes.map((code) => (
            <option key={`${prefix}-${code}`} value={code}>
              {code}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );

  const validation = validateAmountInput(amountStr);
  const isTargetCrypto = isCryptoCurrency(toCur);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1240px] rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#070b14] shadow-sm">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin text-blue-600 dark:text-blue-400 mb-3" />
        <p role="status" className="text-base font-bold text-slate-900 dark:text-white">
          Synchronizing Market Rates...
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Connecting to ECB Frankfurter &amp; CoinGecko public rate feeds.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] min-w-0 space-y-5 text-slate-900 dark:text-slate-100">
      {/* Status & Provider Notifications */}
      {statusNotification && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{statusNotification}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Input Form & Controls (5 Cols) */}
        <section aria-label="Currency and Crypto Conversion Controls" className="space-y-5 lg:col-span-5 min-w-0">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#070b14] shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Calculator className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Conversion Parameters
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${freshnessLabel.color}`}
              >
                {freshnessLabel.text}
              </span>
            </div>

            {/* Amount Input */}
            <div>
              <label
                htmlFor="currency-amount"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Conversion Amount
              </label>
              <div className="relative">
                <input
                  id="currency-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="1.00"
                  aria-invalid={!validation.isValid}
                  aria-describedby={!validation.isValid ? 'currency-amount-error' : undefined}
                  className={`w-full rounded-2xl border px-4 py-3.5 pr-16 text-xl font-mono font-bold tracking-tight outline-none transition ${!validation.isValid
                      ? 'border-rose-500 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200 focus:ring-4 focus:ring-rose-500/10'
                      : 'border-slate-300 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-950 text-slate-950 dark:text-white hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                    }`}
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                  {fromCur}
                </span>
              </div>
              {!validation.isValid && (
                <p
                  id="currency-amount-error"
                  role="alert"
                  className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                >
                  {validation.errorMessage}
                </p>
              )}
            </div>

            {/* From & To Currency Selectors with Dedicated Swap Button */}
            <div className="flex flex-col gap-2.5 min-w-0">
              <div>
                <label
                  htmlFor="currency-from"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  From (Source Currency)
                </label>
                <select
                  id="currency-from"
                  value={fromCur}
                  onChange={(e) => setFromCur(e.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 dark:border-slate-700/80 dark:bg-slate-950 dark:text-slate-100 outline-none hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                >
                  {renderCurrencyOptgroups('from')}
                </select>
              </div>

              {/* Central Swap Action Button */}
              <div className="flex justify-center -my-1 z-10">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label={`Swap ${fromCur} and ${toCur}`}
                  title="Swap currencies"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600 shadow-sm transition hover:scale-105 hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800"
                >
                  <ArrowRightLeft className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="currency-to"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  To (Target Currency)
                </label>
                <select
                  id="currency-to"
                  value={toCur}
                  onChange={(e) => setToCur(e.target.value)}
                  className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 dark:border-slate-700/80 dark:bg-slate-950 dark:text-slate-100 outline-none hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                >
                  {renderCurrencyOptgroups('to')}
                </select>
              </div>
            </div>

            {/* Quick Popular Currency Pair Selectors */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Popular Currency &amp; Crypto Pairs
              </span>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_PAIRS.map((pair) => {
                  const isSelected = fromCur === pair.from && toCur === pair.to;
                  return (
                    <button
                      key={`${pair.from}-${pair.to}`}
                      type="button"
                      onClick={() => {
                        setFromCur(pair.from);
                        setToCur(pair.to);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${isSelected
                          ? 'bg-blue-600 text-white shadow-xs dark:bg-blue-500'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-slate-800'
                        }`}
                    >
                      {pair.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Commercial Spread / Bank Fee Simulator */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50 space-y-3.5 min-w-0">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMarkup}
                  onChange={(e) => setIncludeMarkup(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    Simulate Bank Spread, Card FTF &amp; Wire Fee
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Model percentage markups and flat wire/ATM fees over the mid-market rate.
                  </span>
                </div>
              </label>

              {includeMarkup && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
                  {/* Spread Direction Toggle (Fixes Buy vs. Sell Sign Clarity) */}
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                      Fee Direction
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Fee calculation direction"
                      className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={spreadMode === 'deduct'}
                        onClick={() => setSpreadMode('deduct')}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${spreadMode === 'deduct'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                      >
                        Net Proceeds (&minus; Fee)
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={spreadMode === 'add'}
                        onClick={() => setSpreadMode('add')}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${spreadMode === 'add'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                      >
                        Total Cost (+ Fee)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 w-full">
                      <label
                        htmlFor="spread-select"
                        className="block text-[10px] font-bold uppercase text-slate-500 mb-1 leading-tight break-words"
                      >
                        Exchange Markup Spread
                      </label>
                      <div className="flex items-center gap-2 w-full min-w-0">
                        <select
                          id="spread-select"
                          value={markupOption}
                          onChange={(e) => setMarkupOption(e.target.value)}
                          className="flex-1 min-w-0 w-full max-w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 outline-none focus:border-blue-500"
                        >
                          <option value="0.5">0.5% (Neobank / Online FX)</option>
                          <option value="1">1% (Low-Fee Card)</option>
                          <option value="2">2% (Typical Card FTF)</option>
                          <option value="3">3% (Commercial Bank FX)</option>
                          <option value="custom">Custom %</option>
                        </select>
                        {markupOption === 'custom' && (
                          <div className="relative shrink-0 w-16 min-w-0 max-w-[40%]">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              aria-label="Custom markup percentage"
                              value={customMarkup}
                              onChange={(e) => setCustomMarkup(e.target.value)}
                              placeholder="0.0"
                              className="w-full min-w-0 max-w-full rounded-xl border border-slate-300 bg-white px-2 py-2 pr-4 text-xs text-right font-mono dark:border-slate-700 dark:bg-slate-900 outline-none focus:border-blue-500"
                            />
                            <span className="pointer-events-none absolute right-1.5 top-2 text-[10px] text-slate-400">
                              %
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 w-full">
                      <label
                        htmlFor="fixed-fee-input"
                        className="block text-[10px] font-bold uppercase text-slate-500 mb-1 leading-tight break-words"
                      >
                        Fixed Wire / ATM Fee ({toCur})
                      </label>
                      <input
                        id="fixed-fee-input"
                        type="number"
                        min="0"
                        step="any"
                        value={fixedFeeStr}
                        onChange={(e) => setFixedFeeStr(e.target.value)}
                        placeholder="0.00"
                        className="w-full min-w-0 max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => void loadMarketRates(true)}
              disabled={refreshing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-200 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Synchronizing Rates...' : 'Refresh Market Exchange Rates'}
            </button>
          </div>
        </section>

        {/* Right Column: Hero Result, Audit Breakdown, Charts & Quick Rates (7 Cols) */}
        <section aria-label="Conversion Output and Market Charts" className="space-y-5 lg:col-span-7 min-w-0">
          {/* Main Converted Output Hero Card */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 sm:p-8 text-white shadow-lg">
            <TrendingUp className="pointer-events-none absolute -right-6 -bottom-6 h-40 w-40 text-white/10" />

            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
                  {includeMarkup
                    ? spreadMode === 'deduct'
                      ? 'Estimated Net Proceeds (After Fees)'
                      : 'Estimated Total Cost (Including Fees)'
                    : 'Mid-Market Converted Value'}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {toCur}
                </span>
              </div>

              {/* Converted Amount Primary Display */}
              <div
                aria-live="polite"
                className="text-3xl sm:text-5xl font-extrabold tracking-tight font-mono whitespace-nowrap overflow-x-auto py-1 overscroll-x-contain"
              >
                {conversionResult.isValid && conversionResult.rawConvertedAmount !== null ? (
                  formatCurrencyAmount(
                    conversionResult.rawConvertedAmount,
                    toCur,
                    isTargetCrypto
                  )
                ) : (
                  <span className="text-white/60 text-2xl font-sans">—</span>
                )}
              </div>

              {/* Conversion Reference & Copy Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="inline-flex items-center gap-2 rounded-full bg-black/25 px-3.5 py-1.5 text-xs font-mono font-medium backdrop-blur-md">
                  <Info className="h-3.5 w-3.5 shrink-0 text-blue-200" />
                  <span>
                    1 {fromCur} ={' '}
                    {conversionResult.effectiveRate !== null
                      ? formatCurrencyAmount(
                        conversionResult.effectiveRate,
                        toCur,
                        isTargetCrypto
                      )
                      : '—'}{' '}
                    {toCur}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  disabled={!conversionResult.isValid}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/30 disabled:opacity-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Clipboard className="h-3.5 w-3.5" />
                      Copy Pair
                    </>
                  )}
                </button>
              </div>

              {includeMarkup && calculationAudit && (
                <p className="text-[11px] text-blue-100/95 pt-1 leading-relaxed">
                  {spreadMode === 'deduct' ? 'Deducting' : 'Adding'} {activeMarkupPercent}% spread
                  ({spreadMode === 'deduct' ? '−' : '+'}
                  {formatCurrencyAmount(calculationAudit.markupCost, toCur, isTargetCrypto)} {toCur})
                  {activeFixedFee > 0
                    ? ` and ${spreadMode === 'deduct' ? '−' : '+'}${formatCurrencyAmount(
                      activeFixedFee,
                      toCur,
                      isTargetCrypto
                    )} ${toCur} fixed fee`
                    : ''}{' '}
                  vs. mid-market base (
                  {formatCurrencyAmount(calculationAudit.baseAmount, toCur, isTargetCrypto)} {toCur}).
                </p>
              )}
            </div>
          </div>

          {/* Calculation Audit / Breakdown Panel */}
          <div className="rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#070b14] shadow-sm overflow-hidden min-w-0">
            <button
              type="button"
              onClick={() => setShowAuditPanel((prev) => !prev)}
              aria-expanded={showAuditPanel}
              className="flex w-full items-center justify-between p-4 sm:px-6 text-left text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Transparent Calculation Breakdown &amp; Audit</span>
              </div>
              {showAuditPanel ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {showAuditPanel && calculationAudit && (
              <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-6 bg-slate-50/50 dark:bg-slate-950/40 space-y-3 font-mono text-xs">
                <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <span>Input Principal:</span>
                  <span className="text-right text-slate-900 dark:text-white font-bold">
                    {formatCurrencyAmount(
                      calculationAudit.amount,
                      calculationAudit.fromCur,
                      isCryptoCurrency(calculationAudit.fromCur)
                    )}{' '}
                    {calculationAudit.fromCur}
                  </span>

                  <span>Mid-Market Base Rate:</span>
                  <span className="text-right text-slate-900 dark:text-white font-bold">
                    1 {fromCur} ={' '}
                    {formatCurrencyAmount(calculationAudit.referenceRate, toCur, isTargetCrypto, {
                      maxDecimals: isTargetCrypto ? 8 : 6,
                      minDecimals: isTargetCrypto ? 8 : 4,
                    })}{' '}
                    {toCur}
                  </span>

                  <span>Pure Mid-Market Value:</span>
                  <span className="text-right text-slate-900 dark:text-white font-bold">
                    {formatCurrencyAmount(calculationAudit.baseAmount, toCur, isTargetCrypto)}{' '}
                    {toCur}
                  </span>

                  <span>
                    Applied Spread ({calculationAudit.spreadMode === 'deduct' ? 'Deduct' : 'Add'}):
                  </span>
                  <span className="text-right text-amber-600 dark:text-amber-400 font-bold">
                    {calculationAudit.spreadMode === 'deduct' ? '−' : '+'}
                    {calculationAudit.markupPercent.toFixed(2)}% (
                    {calculationAudit.spreadMode === 'deduct' ? '−' : '+'}
                    {formatCurrencyAmount(calculationAudit.markupCost, toCur, isTargetCrypto)}{' '}
                    {toCur})
                  </span>

                  {calculationAudit.fixedFee > 0 && (
                    <>
                      <span>Fixed Transaction Fee:</span>
                      <span className="text-right text-rose-600 dark:text-rose-400 font-bold">
                        {calculationAudit.spreadMode === 'deduct' ? '−' : '+'}
                        {formatCurrencyAmount(calculationAudit.fixedFee, toCur, isTargetCrypto)}{' '}
                        {toCur}
                      </span>
                    </>
                  )}

                  <span>Effective Client Rate:</span>
                  <span className="text-right text-blue-600 dark:text-blue-400 font-bold">
                    1 {fromCur} ={' '}
                    {formatCurrencyAmount(calculationAudit.effectiveRate, toCur, isTargetCrypto, {
                      maxDecimals: isTargetCrypto ? 8 : 6,
                      minDecimals: isTargetCrypto ? 8 : 4,
                    })}{' '}
                    {toCur}
                  </span>

                  <span>
                    {calculationAudit.spreadMode === 'deduct'
                      ? 'Net Converted Amount:'
                      : 'Total Cost Amount:'}
                  </span>
                  <span className="text-right text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                    {formatCurrencyAmount(calculationAudit.finalAmount, toCur, isTargetCrypto)}{' '}
                    {toCur}
                  </span>
                </div>

                <div className="pt-1 text-[11px] text-slate-500 font-sans break-all">
                  <strong>Auditable Formula:</strong> <code>{calculationAudit.formula}</code>
                </div>
              </div>
            )}
          </div>

          {/* Historical Trend / Crypto Market Movement Chart Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#070b14] shadow-sm space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TrendingUp className="h-4 w-4 shrink-0 text-blue-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isCryptoCurrency(fromCur) || isCryptoCurrency(toCur)
                    ? 'Crypto Market Movement (24h)'
                    : `30-Day FX Historical Trend (${fromCur}/${toCur})`}
                </h3>
              </div>
              <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                {chartLoading ? 'Loading data...' : 'Reference Feed'}
              </span>
            </div>

            {chartPoints.length > 0 ? (
              <div className="h-48 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartPoints}>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={['auto', 'auto']} hide />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontFamily: 'monospace',
                      }}
                      formatter={(val: unknown) => [
                        `${Number(val).toFixed(4)} ${toCur}`,
                        `${fromCur}/${toCur}`,
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="rate"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-xs text-slate-500">
                {chartMessage || 'No chart data available for this selection.'}
              </div>
            )}

            {/* Crypto 24h market stats banner */}
            {activeCryptoInfo && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3 text-xs">
                <div>
                  <span className="text-slate-500">{activeCryptoInfo.code} 24h Change: </span>
                  <span
                    className={`font-mono font-bold ${(activeCryptoInfo.change24h ?? 0) >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                      }`}
                  >
                    {(activeCryptoInfo.change24h ?? 0) >= 0 ? '+' : ''}
                    {activeCryptoInfo.change24h !== null
                      ? activeCryptoInfo.change24h.toFixed(2)
                      : '0.00'}
                    %
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Last update: {formatTimestamp(activeCryptoInfo.lastUpdatedAt)}
                </div>
              </div>
            )}
          </div>

          {/* Quick Conversion Cards (Canonical Engine Powered) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#070b14] shadow-sm space-y-3 min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quick Conversions ({formatCurrencyAmount(debouncedAmount, fromCur, isCryptoCurrency(fromCur))} {fromCur})
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {QUICK_CURRENCY_CODES.map((code) => {
                if (code === fromCur || !rateMap[code]) return null;

                const quickResult = calculateConversion({
                  amount: debouncedAmount,
                  fromCur,
                  toCur: code,
                  rateMap,
                  markupPercent: activeMarkupPercent,
                  fixedFee: 0,
                  spreadMode,
                });

                if (!quickResult.isValid || quickResult.rawConvertedAmount === null) return null;

                return (
                  <button
                    key={`quick-${code}`}
                    type="button"
                    onClick={() => setToCur(code)}
                    className="flex flex-col text-left rounded-xl border border-slate-200 bg-slate-50 p-2.5 transition hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-700 min-w-0"
                  >
                    <span className="text-[10px] font-bold text-slate-500">{code}</span>
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate w-full">
                      {formatCurrencyAmount(
                        quickResult.rawConvertedAmount,
                        code,
                        isCryptoCurrency(code)
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Provenance & Privacy Disclosure Footer (Honest Local Calculations + Live Quote API) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-blue-500" />
                <span>Data Provenance &amp; Local Calculation Notice</span>
              </div>
              <span className="rounded-full bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                Local Calculations &bull; Live Quote API
              </span>
            </div>
            <p>
              Primary FX Source: <strong>{sourceName}</strong> &middot; Last sync:{' '}
              {formatTimestamp(ratesPayload?.timestamp)}.
            </p>
            <p>
              Fiat rates reflect institutional reference feeds (24/5 ECB business days); crypto quotes
              reflect CoinGecko volume-weighted spot prices (24/7). Quotes are informational only
              and not binding execution rates.
            </p>
            <p className="text-emerald-700 dark:text-emerald-400 font-medium">
              Privacy Note: Your conversion amounts and fee settings are calculated locally in your
              browser and are never sent to KivaroTools servers. Your browser fetches public rate
              tables directly from Frankfurter, ExchangeRate-API, and CoinGecko via standard HTTP
              requests.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}