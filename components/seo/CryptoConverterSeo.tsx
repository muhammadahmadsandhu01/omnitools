import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const CRYPTO_CONVERTER_FAQS: FaqItem[] = [
  {
    question: 'What is the mid-market exchange rate, and how do I calculate my bank’s hidden markup?',
    answer:
      'The mid-market exchange rate (interbank spot rate) is the midpoint between global wholesale buy and sell prices for a currency pair. Commercial banks and card issuers rarely give retail customers the mid-market rate; instead, they add a 1% to 4% spread markup plus possible wire or ATM fees. You can calculate hidden markup with (Mid-Market Rate − Bank Rate) ÷ Mid-Market Rate × 100, or enable our Bank Spread & Fee Simulator to compare pure mid-market values against net proceeds after fees.',
  },
  {
    question: 'How does the Bank Spread, Card FTF & Fixed Wire Fee Simulator work?',
    answer:
      'Toggle the simulator on, choose whether you want to calculate Net Proceeds (− Fee, when receiving or converting out) or Total Cost (+ Fee, when buying a foreign currency or estimating card billing), select a preset markup (0.5%, 1%, 2%, 3%) or enter a custom percentage, and optionally add a fixed wire or ATM fee in the target currency. The engine computes the mid-market baseline, applies the spread and flat fee with matching signs, and displays the full step-by-step formula in the expandable Audit Breakdown.',
  },
  {
    question: 'How much does a 2% to 3% credit card foreign transaction fee (FTF) actually cost?',
    answer:
      'On a $500.00 USD to PKR conversion at a benchmark spot rate of 278.50 PKR/USD, a 2.5% retail spread deducts 3,481.25 PKR ($12.50 USD), reducing your effective rate to 271.5375 PKR/USD and net proceeds to 135,768.75 PKR. Entering your card issuer’s exact FTF percentage and any flat ATM or wire fee lets you see the exact dollar and local-currency impact before you transact.',
  },
  {
    question: 'What is a fair travel exchange markup, and how do I avoid Dynamic Currency Conversion (DCC)?',
    answer:
      'Online FX brokers and neobanks typically charge 0.3% to 0.8%, standard consumer credit cards charge 1.5% to 3.0% in foreign transaction fees, traditional bank wires run 2.0% to 4.5% plus $25–$50 fixed wire fees, and airport exchange kiosks often charge 8% to 15%. Always decline Dynamic Currency Conversion (DCC) at foreign ATMs and card terminals—choose to be billed in the local currency so you avoid unregulated 6% to 12% merchant terminal markups.',
  },
  {
    question: 'Does a standard crypto converter like CoinMarketCap, CoinGecko, or Xe include bank or wire fees?',
    answer:
      'No. Standard price trackers explicitly display raw mid-market reference rates without brokerage spreads or withdrawal fees, while FX transfer sites like Wise and Xe focus on fiat corridors rather than unified fiat + crypto with custom user-entered wire fees. KivaroTools combines 160+ ISO-4217 fiat currencies, 8 major cryptocurrencies, a custom percentage spread input, and a fixed wire/ATM fee field in one browser workspace.',
  },
  {
    question: 'How many fiat currencies and cryptocurrencies are supported?',
    answer:
      'KivaroTools supports 160+ world fiat currencies (sourced from European Central Bank reference rates via Frankfurter with automatic ExchangeRate-API failover—including USD, EUR, GBP, PKR, INR, AED, SAR, NGN, PHP, ZAR, AUD, and CAD) alongside 8 major cryptocurrencies from CoinGecko: Bitcoin (BTC), Ethereum (ETH), Tether (USDT), BNB, Solana (SOL), XRP, Cardano (ADA), and Dogecoin (DOGE).',
  },
  {
    question: 'How often do fiat and cryptocurrency rates update, and why do fiat rates pause on weekends?',
    answer:
      'Sovereign foreign exchange markets trade 24/5 and close over the weekend; ECB reference rates via Frankfurter publish once per TARGET business day around 16:00 CET. Cryptocurrencies trade continuously 24/7/365 via CoinGecko spot feeds. To stay fast while avoiding API rate limits, the browser caches fiat reference rates for up to 4 hours (30 minutes on fallback) and refreshes crypto prices every 10 minutes, with a status badge showing whether rates are Latest, Fresh Cache, or Stale Cache.',
  },
  {
    question: 'Why does the 30-day historical chart appear for fiat pairs while crypto pairs show 24-hour movement?',
    answer:
      'The 30-day historical trend line is powered by European Central Bank daily fiat reference series via Frankfurter, which covers sovereign currency pairs (such as USD/EUR or GBP/USD). When either side of your pair is a cryptocurrency (such as BTC/USD or ETH/PKR), the chart panel switches to display CoinGecko’s live 24-hour percentage change and latest update timestamp.',
  },
  {
    question: 'How does USD cross-currency triangulation compute non-USD pairs like GBP to PKR?',
    answer:
      'Because most currency pairs do not maintain direct interbank order books, all loaded rates are normalized against 1 US Dollar (USD = 1.0) and crossed using Rate(A → B) = Rate(USD → B) ÷ Rate(USD → A). All intermediate division runs in full double-precision floating-point math before formatting, preserving reciprocal integrity so Rate(A → B) × Rate(B → A) = 1.0.',
  },
  {
    question: 'Are UAE Dirham (AED) and Saudi Riyal (SAR) pegged to the US Dollar?',
    answer:
      'Yes. Both currencies maintain official central bank pegs to the US Dollar: 1 USD = 3.6725 AED and 1 USD = 3.7500 SAR. Even though their official central bank reference rates stay fixed, commercial banks and money changers still apply small retail buy/sell spreads that you can model with the spread simulator.',
  },
  {
    question: 'Can I share a pre-filled currency pair, amount, and bank fee calculation via URL?',
    answer:
      'Yes. Adjusting the amount, source/target currency, spread percentage, fee direction, or fixed fee automatically updates the browser URL query parameters (for example, ?amount=500&from=USD&to=PKR&markup=2.5). You can share that link directly or click Copy Pair to copy the formatted conversion result.',
  },
  {
    question: 'Why does KivaroTools call external APIs if calculations run locally, and are quotes binding?',
    answer:
      'All conversion math, spread modeling, and audit breakdowns execute locally in your browser memory—your amounts are never uploaded to KivaroTools servers. To display current exchange rates, your browser fetches public reference rate tables directly from Frankfurter, ExchangeRate-API, and CoinGecko via standard HTTP requests. All displayed values are informational reference estimates only and are not binding execution quotes or financial advice.',
  },
];

export default function CryptoConverterSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CRYPTO_CONVERTER_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-6 sm:p-10 rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
      {/* Verified FAQPage JSON-LD (100% parity with visible FAQs below) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* H2 Section 1: Unified Fiat & Crypto Converter */}
      <section aria-labelledby="unified-fiat-crypto-converter" className="mb-10">
        <h2
          id="unified-fiat-crypto-converter"
          className="text-2xl sm:text-3xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Convert 160+ Fiat Currencies &amp; 8 Major Cryptocurrencies in One Place
        </h2>
        <div className="p-4 my-4 bg-blue-50 border-l-4 border-blue-600 rounded-r-xl dark:bg-slate-800/80 not-prose">
          <p className="text-sm text-slate-700 dark:text-slate-300 m-0 leading-relaxed">
            <strong>Local Calculations &bull; Live Quote API:</strong> Your conversion amounts,
            fee settings, and audit breakdowns stay in your browser and are never sent to
            KivaroTools servers. Your browser fetches public exchange rate tables from Frankfurter
            (ECB), ExchangeRate-API, and CoinGecko via standard HTTP requests.
          </p>
        </div>
        <p className="leading-relaxed text-slate-600 dark:text-slate-400 text-sm sm:text-base">
          Most travelers, international freelancers, and crypto holders juggle two separate tools:
          a foreign exchange site for national currencies and a coin tracker for digital assets.
          This unified <strong>currency and crypto converter</strong> brings 160+ ISO-4217 world
          fiat currencies together with 8 major cryptocurrencies (BTC, ETH, USDT, BNB, SOL, XRP,
          ADA, and DOGE) in a single browser workspace with no account wall or app install.
        </p>
        <p className="leading-relaxed text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-3">
          Use the 14 one-click popular pair chips—covering major remittance and trading corridors
          including USD/EUR, USD/PKR, GBP/PKR, USD/INR, USD/AED, BTC/USD, ETH/USD, SOL/USD,
          BTC/PKR, BTC/NGN, USDT/NGN, BTC/PHP, and BTC/ZAR—or scan the 8-currency Quick Conversions
          grid to compare EUR, GBP, PKR, INR, BTC, ETH, AED, and SAR simultaneously.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6 not-prose">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-slate-900/40">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-2">
              Sovereign Fiat Currencies (24/5 Market)
            </h3>
            <ul className="text-xs space-y-1.5 text-slate-600 dark:text-slate-400 list-disc pl-4">
              <li>
                <strong>Rate Source:</strong> European Central Bank (ECB) daily reference rates via
                Frankfurter, with automatic failover to ExchangeRate-API.
              </li>
              <li>
                <strong>Market Cadence:</strong> Active Monday through Friday; official ECB
                reference rates publish around 16:00 CET on TARGET business days and remain static
                over weekends.
              </li>
              <li>
                <strong>Pegged Corridors:</strong> Supports USD-pegged Gulf currencies including
                AED (3.6725/USD) and SAR (3.7500/USD).
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-slate-900/40">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-2">
              8 Major Cryptocurrencies (24/7 Spot)
            </h3>
            <ul className="text-xs space-y-1.5 text-slate-600 dark:text-slate-400 list-disc pl-4">
              <li>
                <strong>Supported Assets:</strong> Bitcoin (BTC), Ethereum (ETH), Tether (USDT),
                BNB, Solana (SOL), XRP, Cardano (ADA), and Dogecoin (DOGE).
              </li>
              <li>
                <strong>Rate Source:</strong> CoinGecko volume-weighted spot prices refreshed on a
                10-minute client TTL with 24-hour percentage change.
              </li>
              <li>
                <strong>Decimal Precision:</strong> Formats BTC and ETH up to 8 decimal places
                (0.00000001 BTC = 1 satoshi) so small amounts never round to zero.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* H2 Section 2: Bank Spread, Card FTF & Fixed Wire Fee Simulator */}
      <section aria-labelledby="bank-spread-ftf-wire-fee-simulator" className="mb-10">
        <h2
          id="bank-spread-ftf-wire-fee-simulator"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Simulate Bank Spreads, Card FTF Markups &amp; Fixed Wire Fees
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
          A pure mid-market rate is a useful benchmark, but retail banks, credit cards, and airport
          exchange counters rarely settle at 0% spread. Enabling the built-in{' '}
          <strong>currency converter with bank fee</strong> simulator lets you model both a
          percentage exchange markup (0.5% neobank, 1% low-fee card, 2% standard card foreign
          transaction fee, 3% commercial bank FX, or any custom percentage) and a flat outgoing
          wire or ATM fee in the target currency.
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-5">
          Choose <strong>Net Proceeds (&minus; Fee)</strong> when estimating how much money lands
          in your recipient&rsquo;s account or local bank after bank markups and wire deductions,
          or switch to <strong>Total Cost (+ Fee)</strong> when estimating the total home-currency
          charge on an international credit card purchase.
        </p>

        <div className="overflow-x-auto overscroll-x-contain mb-6 not-prose">
          <table className="min-w-[640px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">
                  Conversion Channel
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">
                  Typical Spread Markup
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">
                  Typical Fixed Fee
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700">
                  Illustrative Cost on $1,000
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Interbank Mid-Market (Baseline)
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">0.00%</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$0.00</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$0.00 (Reference benchmark)</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Online FX Brokers &amp; Neobanks
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">0.30% &ndash; 0.80%</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$0.50 &ndash; $3.00</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$3.50 &ndash; $11.00</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Consumer Credit / Debit Cards (FTF)
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">1.50% &ndash; 3.00%</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$0.00 &ndash; $2.50 ATM</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$15.00 &ndash; $32.50</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Commercial Bank International Wire
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">2.00% &ndash; 4.50%</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$25.00 &ndash; $50.00</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$45.00 &ndash; $95.00</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Airport Kiosks &amp; Foreign ATM DCC
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-mono">6.00% &ndash; 15.00%</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$5.00 &ndash; $10.00</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">$65.00 &ndash; $160.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <strong>Travel Tip (Avoid DCC):</strong> When a foreign card terminal or ATM asks whether
          to charge you in your home currency or the local currency, always select the{' '}
          <strong>local currency</strong>. Choosing your home currency triggers Dynamic Currency
          Conversion (DCC), which commonly adds a 6% to 12% hidden markup on top of standard card
          fees.
        </p>
      </section>

      {/* H2 Section 3: Mid-Market Rates, USD Cross-Triangulation & Worked Examples */}
      <section aria-labelledby="mid-market-triangulation-worked-examples" className="mb-10">
        <h2
          id="mid-market-triangulation-worked-examples"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          How Mid-Market Rates, USD Cross-Triangulation &amp; Audit Rounding Work
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
          All incoming fiat and crypto feeds are normalized into units per 1 US Dollar (USD = 1.0)
          so any pair—including non-USD corridors such as GBP to PKR or EUR to NGN—can be computed
          without intermediate rounding drift. Open the{' '}
          <strong>Transparent Calculation Breakdown &amp; Audit</strong> panel beneath the hero card
          to inspect the exact equation behind every output:
        </p>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5 dark:border-blue-900/40 dark:bg-blue-950/20 font-mono text-xs sm:text-sm text-blue-900 dark:text-blue-200 mb-6 space-y-2 not-prose">
          <p className="font-bold">1. USD Cross-Currency Triangulation:</p>
          <p className="pl-4">Rate(A &rarr; B) = Rate(USD &rarr; B) &divide; Rate(USD &rarr; A)</p>
          <p className="font-bold pt-1">2. Reciprocal Exchange Rate Invariant:</p>
          <p className="pl-4">Rate(B &rarr; A) = 1 &divide; Rate(A &rarr; B)</p>
          <p className="font-bold pt-1">3. Net Proceeds Mode (Receiving / Converting Out):</p>
          <p className="pl-4">
            Net Proceeds = max(0, [Amount &times; Spot Rate &times; (1 &minus; Spread %)] &minus; Fixed Fee)
          </p>
          <p className="font-bold pt-1">4. Total Cost Mode (Buying / Card Billing):</p>
          <p className="pl-4">
            Total Cost = [Amount &times; Spot Rate &times; (1 + Spread %)] + Fixed Fee
          </p>
        </div>

        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">
          Worked Conversion Examples (Verified Against Engine Math)
        </h3>

        <div className="space-y-4 not-prose">
          {/* Worked Example 1: USD -> PKR with 2.5% bank markup */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/50 dark:bg-slate-900/30">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-2">
              Example 1: Freelancer Payout — $500 USD to PKR with 2.5% Bank Markup (Net Proceeds)
            </h4>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <strong>Benchmark Inputs:</strong> Amount = $500.00 USD &middot; Spot Rate = 278.50
                PKR/USD &middot; Bank Spread = 2.50% (Deduct) &middot; Fixed Fee = 0 PKR
              </p>
              <div className="font-mono bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 my-2">
                <p>Mid-Market Baseline = 500 &times; 278.50 = 139,250.00 PKR</p>
                <p>Effective Rate = 278.50 &times; (1 &minus; 0.025) = 271.5375 PKR/USD</p>
                <p>Spread Cost = 139,250.00 &times; 2.50% = &minus;3,481.25 PKR ($12.50 USD)</p>
                <p className="font-bold text-emerald-700 dark:text-emerald-400">
                  Net Proceeds Received = 135,768.75 PKR
                </p>
              </div>
            </div>
          </div>

          {/* Worked Example 2: 10 ETH -> USD with 2% spread + $25 wire fee */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/50 dark:bg-slate-900/30">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-2">
              Example 2: Crypto-to-Fiat Off-Ramp — 10 ETH to USD with 2% Spread &amp; $25 Wire Fee
            </h4>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <strong>Benchmark Inputs:</strong> Amount = 10 ETH &middot; Spot Rate = $1,648.44
                USD/ETH &middot; Exchange Spread = 2.00% (Deduct) &middot; Fixed Wire Fee = $25.00
                USD
              </p>
              <div className="font-mono bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 my-2">
                <p>Mid-Market Baseline = 10 &times; $1,648.44 = $16,484.40 USD</p>
                <p>Effective Rate = $1,648.44 &times; (1 &minus; 0.02) = $1,615.4712 USD/ETH</p>
                <p>After 2% Spread = $16,154.7120 USD (&minus;$329.69 spread drag)</p>
                <p className="font-bold text-emerald-700 dark:text-emerald-400">
                  Net Proceeds After $25 Wire Fee = $16,129.71 USD
                </p>
              </div>
            </div>
          </div>

          {/* Worked Example 3: Cross-triangulation EUR -> PKR */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/50 dark:bg-slate-900/30">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-2">
              Example 3: Non-USD Cross-Triangulation — &euro;1,000 EUR to PKR (Zero Markup)
            </h4>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <strong>Benchmark Inputs:</strong> 1 USD = 0.9250 EUR &middot; 1 USD = 278.50 PKR
                &middot; Amount = 1,000 EUR
              </p>
              <div className="font-mono bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 my-2">
                <p>Cross-Rate (EUR &rarr; PKR) = 278.50 &divide; 0.9250 = 301.081081 PKR/EUR</p>
                <p>Reciprocal Check (PKR &rarr; EUR) = 0.9250 &divide; 278.50 = 0.00332136 EUR/PKR</p>
                <p className="font-bold text-emerald-700 dark:text-emerald-400">
                  Mid-Market Converted Value = 301,081.08 PKR
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H2 Section 4: 30-Day Historical Fiat Charts & 24h Crypto Movement */}
      <section aria-labelledby="historical-fiat-charts-crypto-movement" className="mb-10">
        <h2
          id="historical-fiat-charts-crypto-movement"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          30-Day Historical Fiat FX Charts &amp; 24-Hour Crypto Market Movement
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          When you select two ECB-supported fiat currencies (such as USD/EUR, GBP/USD, or EUR/AUD),
          the trend panel plots a 30-day historical daily reference chart cached locally for 12
          hours. When either currency is one of the 8 supported cryptocurrencies, the panel switches
          to display CoinGecko&rsquo;s live 24-hour percentage price movement and last update
          timestamp, since ECB historical series cover fiat currencies only.
        </p>
      </section>

      {/* H2 Section 5: Honest Competitor Comparison */}
      <section aria-labelledby="honest-competitor-comparison" className="mb-10 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h2
          id="honest-competitor-comparison"
          className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3"
        >
          Honest Comparison: KivaroTools vs. CoinMarketCap, CoinGecko, Kraken, Wise &amp; Xe
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mb-4 text-sm leading-relaxed">
          Different converters excel at different jobs. Major crypto trackers cover tens of
          thousands of altcoins, while fintech transfer services offer multi-year FX history and
          money-transfer execution. KivaroTools focuses on combining 160+ fiats, 8 major cryptos,
          and a transparent bank spread + fixed wire fee simulator in one clean browser tool:
        </p>

        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain my-5 not-prose">
          <table className="min-w-[720px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                  Capability
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 font-bold">
                  KivaroTools
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                  CoinMarketCap / CoinGecko
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                  Wise / Xe.com
                </th>
                <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">
                  Mastercard / Visa Calc
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Fiat Currency Coverage
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  160+ ISO-4217 fiats (ECB + fallback)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">~50&ndash;90 fiats</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">130&ndash;140+ fiats</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">150+ card currencies</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Cryptocurrency Coverage
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">
                  8 major coins (BTC, ETH, USDT, BNB, SOL, XRP, ADA, DOGE)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-medium text-slate-900 dark:text-slate-200">
                  20,000+ tokens &amp; altcoins
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Fiat-only (Wise) / Limited (Xe)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">None (fiat cards only)</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Custom Bank Spread % + Fixed Wire Fee
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  Yes (Both % spread &amp; fixed fee, Net Proceeds or Total Cost)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Raw spot rate only (no fee simulator)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Preset provider comparisons; no custom wire fee input</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">% bank fee only (no fixed wire fee)</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Historical Charts
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700">30-day ECB fiat charts + 24h crypto change</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">24h to multi-year crypto charts</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700 font-medium text-slate-900 dark:text-slate-200">
                  30-day to 5-year FX charts
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Single historical date lookup</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Transparent Audit Formula &amp; Shareable URL
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  Expandable step-by-step audit + live URL sync
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">No formula audit panel</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">No formula audit panel</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Summary breakdown only</td>
              </tr>
              <tr>
                <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                  Account / Signup Required
                </th>
                <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">
                  None (instant browser tool)
                </td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">None (exchange/app CTAs)</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">Account needed for send rates</td>
                <td className="p-3 border border-slate-200 dark:border-slate-700">None</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Need to track long-tail altcoins beyond the top 8 or execute a live order? Use a
          dedicated exchange or coin aggregator like CoinGecko, CoinMarketCap, or Kraken. Need
          multi-year FX history or a live money transfer? Wise and Xe are purpose-built for that.
        </p>
      </section>

      {/* H2 Section 6: Rate Provenance, Limitations & FAQs */}
      <section aria-labelledby="rate-provenance-limitations-faq" className="mb-10 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h2
          id="rate-provenance-limitations-faq"
          className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100"
        >
          Rate Provenance, Limitations &amp; Frequently Asked Questions
        </h2>

        <ul className="text-xs sm:text-sm space-y-2 text-slate-600 dark:text-slate-400 list-disc pl-5 mb-6">
          <li>
            <strong>Primary Fiat Feed (Frankfurter / ECB):</strong> Official European Central Bank
            daily reference exchange rates published around 16:00 CET on TARGET business days.
          </li>
          <li>
            <strong>Secondary Fiat Failover (ExchangeRate-API):</strong> Automatic fallback across
            160+ ISO-4217 currencies if the primary feed is unreachable or does not publish a
            regional currency.
          </li>
          <li>
            <strong>Cryptocurrency Spot Feed (CoinGecko):</strong> Volume-weighted spot prices and
            24-hour percentage changes for BTC, ETH, USDT, BNB, SOL, XRP, ADA, and DOGE.
          </li>
          <li>
            <strong>Known Limitations:</strong> This tool is an informational reference calculator,
            not a brokerage, wallet, or tax engine. It does not execute trades, estimate live
            on-chain gas fees, or compute capital-gains taxes.
          </li>
        </ul>

        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">
          Frequently Asked Questions
        </h3>
        <div className="space-y-3 not-prose mb-8">
          {CRYPTO_CONVERTER_FAQS.map((faq, index) => (
            <details
              key={index}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
            >
              <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                <span>{faq.question}</span>
                <span className="shrink-0 text-slate-400 group-open:rotate-180 transition-transform">
                  &#9662;
                </span>
              </summary>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        {/* Verified Internal Links to Finance Hub & Sibling Tools */}
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">
          Related Financial &amp; Planning Tools on KivaroTools
        </h3>
        <p className="leading-relaxed text-slate-600 dark:text-slate-400 text-xs sm:text-sm mb-4">
          Continue your financial planning with other free browser-based utilities from our{' '}
          <Link href="/finance" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
            Finance &amp; Calculators Hub
          </Link>
          :
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs not-prose mb-8">
          <Link
            href="/finance/precious-metals"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Precious Metals Rates &amp; Scrap Melt
              </span>
              <p className="text-[11px] text-slate-500">
                Live gold, silver, platinum &amp; palladium spot prices
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>

          <Link
            href="/finance/salary-calculator"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Global Salary &amp; Net Take-Home Pay
              </span>
              <p className="text-[11px] text-slate-500">
                22 statutory countries tax &amp; net salary breakdown
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>

          <Link
            href="/finance/invoice-generator"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Free PDF Invoice Generator
              </span>
              <p className="text-[11px] text-slate-500">
                Print-ready multi-currency client invoices with no watermark
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>

          <Link
            href="/finance/compound-interest"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Compound Interest Calculator
              </span>
              <p className="text-[11px] text-slate-500">
                Long-term wealth accumulation, APY &amp; inflation modeling
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>

          <Link
            href="/finance/mortgage-calculator"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Mortgage &amp; Home Loan Calculator
              </span>
              <p className="text-[11px] text-slate-500">
                Monthly PITI payments, PMI &amp; extra payment schedules
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>

          <Link
            href="/finance/emi-calculator"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition group"
          >
            <div>
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Loan EMI &amp; Amortization Calculator
              </span>
              <p className="text-[11px] text-slate-500">
                Personal &amp; auto loan schedules with prepayments
              </p>
            </div>
            <span className="text-blue-600 dark:text-blue-400 font-bold">&rarr;</span>
          </Link>
        </div>

        {/* Regulatory Disclosures & Informational Limitations (YMYL) */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2">
          <h3 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] m-0">
            Regulatory Disclosures &amp; Informational Limitations
          </h3>
          <p className="m-0 leading-relaxed">
            Exchange rate quotes, fee simulations, and currency conversion figures presented by
            KivaroTools are intended solely for general informational and educational planning
            purposes. They do not constitute financial, legal, tax, or investment advice, nor do
            they represent a binding quotation or execution commitment from any financial
            institution, money transmitter, or cryptocurrency exchange.
          </p>
          <p className="m-0 leading-relaxed">
            Actual retail transaction proceeds will vary based on commercial spreads, bank foreign
            transaction fees, card network charges, and blockchain network fees. Always confirm
            final binding quotes with your authorized bank or licensed exchange before executing
            transactions.
          </p>
        </div>
      </section>
    </article>
  );
}