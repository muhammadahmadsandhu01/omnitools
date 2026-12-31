import Link from 'next/link';

export interface FaqItem {
  question: string;
  answer: string;
}

export const MORTGAGE_CALCULATOR_FAQS: FaqItem[] = [
  {
    question: 'How do I calculate when PMI will go away (80% vs. 78% LTV), and does paying extra principal remove PMI faster?',
    answer:
      'Enter your Home Purchase Price, Down Payment (under 20%), Interest Rate, Loan Term, and Annual PMI Rate. Under the U.S. Homeowners Protection Act of 1998 (CFPB HPA), conventional borrowers can request written PMI cancellation at 80% LTV of the original value, while servicers must automatically terminate PMI at 78% LTV on the original schedule. Paying extra monthly principal reaches 80% LTV years sooner: on a $450,000 home with 10% down ($405,000 loan) at 6.5% over 30 years with 0.5% PMI, adding $250/month moves PMI removal from Month 96 (Year 8) to Month 63 (Year 6), saving $5,300.01 in PMI and $132,254.04 in lifetime interest.',
  },
  {
    question: 'How much faster can I pay off a 30-year mortgage by paying extra toward principal each month?',
    answer:
      'Enter an Extra Monthly Principal amount directly in the calculator input panel. Every extra unit is applied strictly to your remaining principal balance, reducing future interest charges and accelerating payoff. For example, on a $300,000 home with 5% down ($285,000 loan) at 6.75% over 30 years with 0.75% PMI, adding $200/month cuts payoff from 30.0 years to 22.75 years (saving 7 years 3 months), eliminates $108,187.79 in lifetime interest, and saves $7,672.64 in PMI.',
  },
  {
    question: 'Should I put 20% down to avoid PMI or put less down and pay PMI temporarily?',
    answer:
      'Putting 20% down (80% Loan-to-Value) removes Private Mortgage Insurance (PMI) immediately ($0). Putting 5% to 10% down lowers your upfront Cash to Close but adds monthly PMI until your loan balance reaches your cancellation threshold (default 80% LTV borrower-requested; adjustable to 78% LTV automatic cancellation). Use the side-by-side 80% vs. 78% LTV PMI Removal Milestone card to compare cumulative PMI cost against the cash you preserve at closing.',
  },
  {
    question: 'When does PMI drop off automatically on a conventional mortgage?',
    answer:
      'Under the U.S. Homeowners Protection Act of 1998 (CFPB HPA), conventional borrowers can request written PMI cancellation once principal reaches 80% of the original home value (with a good payment history and no subordinate liens), and servicers must automatically terminate PMI at 78% LTV on the original amortization schedule. KivaroTools lets you toggle between 80% and 78% LTV and displays the exact period and year PMI drops to $0.00.',
  },
  {
    question: 'Why do 80% and 78% LTV PMI cancellation rules not apply to FHA 3.5% down loans?',
    answer:
      'Per official U.S. HUD rules (effective post-June 3, 2013), FHA loans with an origination LTV above 90% (such as 3.5% down at 96.5% LTV) carry Annual Mortgage Insurance Premium (MIP) for the entire life of the loan plus an Upfront MIP (UFMIP, typically 1.75%). Because 80%/78% HPA cancellation applies to conventional mortgages only, FHA borrowers generally must refinance into a conventional loan to remove MIP.',
  },
  {
    question: 'How much more does an accelerated biweekly mortgage schedule save compared to monthly payments?',
    answer:
      'An accelerated biweekly schedule sets each payment to half of the standard monthly P&I installment and collects 26 payments per year (every two weeks), which equals 13 full monthly payments annually. On a $500,000 home with 10% down ($450,000 loan) at 6.5% over 30 years plus $200/month extra principal, switching to accelerated biweekly reduces total interest to $373,708.74 and payoff to 20.92 years—saving $200,238.59 and 9 years 1 month versus a standard monthly schedule. Always confirm your servicer applies biweekly half-payments immediately rather than holding them in a suspense account.',
  },
  {
    question: 'Why do property taxes, home insurance, and HOA fees divide by 26 instead of being halved in biweekly mode?',
    answer:
      'Accelerated biweekly schedules reduce interest by making the equivalent of 13 monthly principal-and-interest payments per year. Annual property taxes, homeowners insurance, and HOA dues are fixed yearly obligations, so escrow items are spread evenly across 26 biweekly periods (or converted to a monthly equivalent in the PITI breakdown) rather than charging a 13th month of escrow.',
  },
  {
    question: 'Can I export all 360 monthly or biweekly mortgage payments with PMI and extra payments to Excel?',
    answer:
      'Yes. Click Download CSV (Excel Ready) to export the complete period-by-period or yearly amortization schedule—including Payment, Principal, Interest, PMI, Extra Principal, and Ending Balance—with zero signup, zero email gates, and no export limits. Cells are formatted per RFC-4180 with spreadsheet formula-injection protection (CWE-1236).',
  },
  {
    question: 'Does this PITI mortgage calculator include property taxes, home insurance, escrow, PMI, and HOA fees?',
    answer:
      'Yes. Enter Annual Property Tax and Annual Home Insurance directly in the main form; when your down payment is under 20%, the Private Mortgage Insurance (PMI) panel surfaces automatically right below Down Payment. Open Advanced Options to add Monthly HOA Dues. KivaroTools converts annual escrow items into monthly equivalents to show your full PITI + HOA recurring housing payment alongside lifetime cash outflow.',
  },
  {
    question: 'Can I include closing costs, discount points, lender fees, and a lump-sum prepayment in Cash to Close?',
    answer:
      'Yes. Open Advanced Options to enter Closing Costs (either as a flat amount or a percentage of purchase price, kept bidirectionally synchronized), Discount Points (1% of financed loan principal per point), Upfront Lender Fees, and a One-Time Prepayment (either at Day-1 origination or at a specific payment period #). The calculator displays an itemized Cash to Close breakdown alongside your amortization schedule.',
  },
  {
    question: 'Can I calculate a mortgage or home loan in USD, AED, SGD, ZAR, PHP, NGN, SAR, GBP, or AUD?',
    answer:
      'Yes. Select from 154 active ISO-4217 world currencies in the currency selector, including USD, AED, SGD, ZAR, PHP, NGN, SAR, GBP, AUD, INR, and EUR, with exact minor-unit decimal precision (0, 2, or 3 decimal places). Currency selection formats denominations only and does not perform live foreign-exchange conversion or apply country-specific statutory tax rules.',
  },
  {
    question: 'Why do UAE, Singapore, or Nigeria bank mortgage calculators differ from a standard amortization schedule?',
    answer:
      'Standard fixed-rate amortization calculates principal, interest, extra payments, and payoff dates accurately in AED, SGD, or NGN. Local bank eligibility tools additionally layer on statutory borrowing caps and fees—such as Singapore MAS 55% TDSR / 30% MSR limits and ABSD stamp duty, Central Bank of the UAE (CBUAE) LTV caps and Dubai Land Department (DLD) 4% transfer fees, or Nigerian NHF and MREIF subsidy rules—which sit outside a standard fixed-rate amortization engine.',
  },
  {
    question: 'Does this calculator include South African transfer duty, Philippine Pag-IBIG tiers, or Canadian semi-annual compounding?',
    answer:
      'No. KivaroTools models standard fixed-rate monthly-compounding mortgages and general closing costs. Consult local lenders or statutory schedules for South African SARS transfer duty and bond registration fees, Philippine Pag-IBIG subsidized rate tiers, Dubai 4% DLD fees, UK early repayment charges (ERCs), Australian offset accounts, or Canadian mandatory semi-annual fixed-rate compounding.',
  },
  {
    question: 'Does KivaroTools send my home price or loan numbers to mortgage brokers or lenders?',
    answer:
      'No. All amortization math, PITI calculations, PMI drop-off schedules, and RFC-4180 CSV exports run locally inside your browser using client-side JavaScript. KivaroTools has no lender lead-capture forms, no account signup wall, and does not submit your financial inputs to mortgage brokers.',
  },
];

export default function MortgageCalculatorSeo() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: MORTGAGE_CALCULATOR_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Calculate Monthly or Biweekly Mortgage Payments, PITI, PMI Drop-Off & Extra Principal Savings',
    description:
      'Four-step guide to modeling PITI mortgage payments with taxes, insurance, escrow, HOA, 80%/78% LTV PMI removal, Cash to Close, extra principal prepayments, and Excel-ready CSV amortization schedules on KivaroTools.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Select Currency & Core Loan Terms',
        text: 'Pick from 154 ISO-4217 currencies (USD, AED, SGD, ZAR, PHP, NGN, SAR, GBP, AUD, and more) or load a quick scenario preset, then enter Home Purchase Price, synced Down Payment amount or %, Annual Interest Rate, and Loan Term (1–100 years).',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Set PMI Rate (if Under 20% Down), Frequency, Escrow & Extra Principal',
        text: 'When down payment is under 20%, enter Annual PMI Rate and choose 80% or 78% LTV cancellation in the surfaced PMI panel. Toggle Monthly (12/yr) or Accelerated Biweekly (26/yr), then enter Annual Property Tax, Annual Home Insurance, and optional Extra Monthly Principal.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Configure HOA, Closing Costs, Discount Points & Lump Sum',
        text: 'Open Advanced Options to add Monthly HOA Dues, synced Closing Costs ($ or %), Discount Points (1% of loan/pt), Upfront Lender Fees, and an optional One-Time Prepayment at Day-1 origination or a specific payment period #.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Audit PMI Removal, Payoff Savings & Export Excel CSV',
        text: 'Review your monthly or biweekly PITI payment, side-by-side 80% vs. 78% LTV PMI Removal Milestone, Itemized Cash to Close, Interest & Time Saved, and Yearly or Periodic amortization table, then click Download CSV (Excel Ready) or Copy Summary.',
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      <article className="prose prose-slate dark:prose-invert max-w-4xl mx-auto bg-white dark:bg-[#111827] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-slate-800 transition-colors mt-8 shadow-xs">
        {/* SECTION 1: QUICK ANSWER & OVERVIEW */}
        <section aria-labelledby="mortgage-guide-overview" className="mb-8">
          <h2 id="mortgage-guide-overview" className="text-2xl sm:text-3xl font-bold mb-4 text-slate-900 dark:text-slate-100">
            Mortgage &amp; Home Loan Calculator Guide: PITI, PMI Removal, Extra Payments &amp; Excel CSV
          </h2>
          <blockquote className="p-4 my-4 bg-blue-50 border-l-4 border-blue-600 rounded-r-lg dark:bg-slate-800 not-italic">
            <p className="text-sm text-slate-700 dark:text-slate-300 m-0">
              <strong>Quick Answer:</strong> A true monthly house payment combines <strong>PITI + HOA</strong> (Principal, Interest, Property Taxes, Homeowners Insurance, HOA dues, and Private Mortgage Insurance when down payment is under 20%). Enter your loan terms above to calculate exact monthly or accelerated biweekly payments, see the exact month PMI drops off at <strong>80% or 78% LTV</strong>, measure extra-principal and lump-sum payoff savings, and download an unlimited Excel-ready CSV amortization schedule—100% locally in your browser with zero broker lead forms.
            </p>
          </blockquote>
          <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
            Whether you need a conventional <strong>mortgage calculator with PMI, taxes, insurance, and escrow</strong> in the United States, a <strong>PITI payment calculator</strong> for a 30-year vs. 15-year fixed loan, an <strong>amortization schedule calculator</strong> with unlimited CSV export, or a multi-currency <strong>home loan &amp; housing loan calculator</strong> for UAE (AED), Singapore (SGD) extra payments, South Africa (ZAR) extra bond repayments, Philippines (PHP), Nigeria (NGN), Saudi Arabia (SAR), UK (GBP) mortgage overpayments, or Australia (AUD) fortnightly repayments, accurate planning starts with separating debt service from escrow and upfront settlement cash.
          </p>
          <p className="mb-6 leading-relaxed text-slate-600 dark:text-slate-400">
            KivaroTools brings full PITI + HOA budgeting, dynamic conventional PMI drop-off tracking, accelerated biweekly (26/yr) payoff modeling, recurring extra monthly principal and one-time lump-sum prepayments, itemized Cash to Close (closing costs, discount points, and lender fees), and RFC-4180 CSV export across 154 ISO-4217 world currencies into one clean workspace.
          </p>
        </section>

        {/* SECTION 2: HOW TO USE */}
        <section aria-labelledby="mortgage-how-to-use" className="mb-8">
          <h2 id="mortgage-how-to-use" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            How to Use This Mortgage, PITI &amp; PMI Calculator
          </h2>
          <p className="mb-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Estimate your monthly or biweekly housing payment, PMI cancellation date, and complete amortization table in four steps:
          </p>

          <div className="not-prose grid grid-cols-1 md:grid-cols-2 gap-4 my-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1.5">
                STEP 1 &middot; CURRENCY, PRICE &amp; LOAN TERMS
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                Choose from <strong>154 ISO-4217 currencies</strong> (USD, AED, SGD, ZAR, PHP, NGN, SAR, GBP, AUD, and more) or click a Quick Scenario Preset. Enter Home Purchase Price, synced Down Payment ($ or %), Annual Interest Rate, and Loan Term (1&ndash;100 years).
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1.5">
                STEP 2 &middot; PMI, FREQUENCY, ESCROW &amp; EXTRA PRINCIPAL
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                When down payment is under 20%, enter your Annual PMI Rate and <strong>80% or 78% LTV</strong> drop-off threshold in the surfaced PMI box. Select <strong>Monthly (12/yr)</strong> or <strong>Accelerated Biweekly (26/yr)</strong>, enter Annual Property Tax and Home Insurance, and add optional <strong>Extra Monthly Principal</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1.5">
                STEP 3 &middot; HOA, CLOSING COSTS, POINTS &amp; LUMP SUM
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                Open <strong>Advanced Options</strong> to add Monthly HOA dues, synced Closing Costs ($ or %), Discount Points (1% of loan per point), Upfront Lender Fees, and a One-Time Prepayment applied at Day-1 origination or a chosen payment period #.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 mb-1.5">
                STEP 4 &middot; AUDIT PMI REMOVAL &amp; EXPORT EXCEL CSV
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                Inspect your <strong>80% vs. 78% LTV PMI Removal Milestone</strong>, Itemized Cash to Close, Interest &amp; Time Saved, and Yearly or Periodic amortization schedule, then click <strong>Download CSV (Excel Ready)</strong> or <strong>Copy Summary</strong> with zero signup.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: CORE FORMULA */}
        <section aria-labelledby="mortgage-formula" className="mb-8">
          <h2 id="mortgage-formula" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            How Fixed-Rate Mortgage Amortization &amp; Biweekly Math Work
          </h2>
          <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
            For a standard fixed-rate amortizing mortgage with financed principal <code className="font-mono font-semibold">P</code>, periodic interest rate <code className="font-mono font-semibold">r</code>, and <code className="font-mono font-semibold">n</code> scheduled periods, the periodic principal-and-interest payment <code className="font-mono font-semibold">M</code> is calculated with the standard annuity formula:
          </p>

          <div className="bg-slate-50 dark:bg-slate-900/80 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 mb-5 font-mono text-sm text-center overflow-x-auto overscroll-x-contain text-blue-700 dark:text-blue-300">
            M = P &times; [ r(1 + r)^n ] / [ (1 + r)^n &minus; 1 ]
          </div>

          <ul className="list-disc pl-5 space-y-1.5 mb-6 text-sm text-slate-600 dark:text-slate-400">
            <li><strong>P (Financed Loan Principal):</strong> Home Purchase Price minus Down Payment (and minus any Day-1 Origination Prepayment).</li>
            <li><strong>r (Periodic Rate):</strong> Nominal Annual Interest Rate &divide; 100 &divide; 12 for monthly payments (or &divide; 26 for biweekly compounding cycles).</li>
            <li><strong>Accelerated Biweekly Convention:</strong> Sets each biweekly installment to <code className="font-mono">Monthly P&amp;I &divide; 2</code> paid 26 times per year (13 monthly equivalents/year), cutting interest and years off your payoff schedule automatically.</li>
            <li><strong>Zero-Interest Edge Case (r = 0%):</strong> Safely falls back to exact linear repayment <code className="font-mono">M = P / n</code> without division-by-zero errors.</li>
            <li><strong>Final-Period Principal Conservation:</strong> On the final payment period, principal is capped to the exact remaining unpaid balance so ending balance reconciles cleanly to <code className="font-mono">0.00</code> (verified in the Financial Reconciliation Audit card).</li>
          </ul>
        </section>

        {/* SECTION 4: FULL PITI, HOA, ESCROW & CASH TO CLOSE BREAKDOWN */}
        <section aria-labelledby="mortgage-piti-breakdown" className="mb-8">
          <h2 id="mortgage-piti-breakdown" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Full PITI, Escrow, HOA &amp; Cash-to-Close Breakdown
          </h2>
          <p className="mb-4 leading-relaxed text-slate-600 dark:text-slate-400">
            If you are using this tool as a <strong>PITI calculator</strong> or <strong>mortgage calculator with taxes and insurance</strong>, your recurring monthly housing payment combines amortizing debt service with non-amortizing escrow obligations, while closing day requires upfront <strong>Cash to Close</strong> (closing costs, discount points, and lender fees):
          </p>
          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain mb-6 not-prose">
            <table className="min-w-[640px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap font-semibold">Cost Component</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap font-semibold">Billing Cycle</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">How KivaroTools Models It</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Principal &amp; Interest (P&amp;I)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Monthly or Biweekly</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Fixed scheduled payment; interest accrues on remaining balance while principal share grows each period.</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Property Taxes &amp; Insurance (T&amp;I)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Escrowed Monthly</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Annual inputs divided by 12 and added to monthly housing cost and lifetime outflow across your actual payoff duration.</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">HOA Dues</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Monthly</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Added directly to recurring monthly housing cost and cumulative ownership outlay.</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Conventional PMI (80% / 78% LTV)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">Until LTV &le; Threshold</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Evaluated dynamically on each cycle&apos;s balance when initial LTV &gt; 80%; automatically drops to 0.00 once LTV reaches your 80% or 78% threshold.</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Cash to Close</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 whitespace-nowrap">One-Time at Settlement</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Sums Down Payment + Closing Costs (synced $ or %) + Discount Points (1% of loan/pt) + Upfront Lender Fees + Day-1 Origination Prepayment.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 5: PMI REMOVAL CALCULATOR (80% VS 78% LTV & EXTRA PRINCIPAL) */}
        <section aria-labelledby="mortgage-pmi-removal" className="mb-8">
          <h2 id="mortgage-pmi-removal" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            PMI Removal Calculator: 80% vs. 78% LTV Drop-Off &amp; Paying Off PMI Early
          </h2>
          <p className="mb-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Private Mortgage Insurance (PMI) is typically required on conventional loans when your down payment is below 20% (initial LTV above 80%). Unlike standalone PMI estimators that ignore extra payments, KivaroTools works as a full <strong>PMI removal calculator with extra payments</strong>—showing both the <strong>80% LTV borrower-requested cancellation date</strong> and the <strong>78% LTV automatic termination date</strong> under the federal Homeowners Protection Act (CFPB HPA) side by side.
          </p>

          <div className="not-prose rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-4 sm:p-5 mb-5">
            <h3 className="font-bold text-rose-950 dark:text-rose-200 text-sm sm:text-base mb-2">
              Engine-Verified PMI Payoff Proof: $450,000 Home, 10% Down ($405,000 Loan), 6.50%, 30 Years, 0.50% PMI
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-slate-800">
                <div className="font-semibold text-slate-500 dark:text-slate-400">Standard Schedule (80% Request)</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-1 tabular-nums">PMI Ends: Month 96 (Year 8)</div>
                <p className="text-slate-600 dark:text-slate-400 mt-1 m-0 tabular-nums">
                  Base P&amp;I: $2,559.88/mo &middot; Initial PMI: $168.75/mo &middot; Total PMI: <strong>$15,220.01</strong>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-slate-800">
                <div className="font-semibold text-slate-500 dark:text-slate-400">Standard Schedule (78% Auto HPA)</div>
                <div className="font-bold text-slate-900 dark:text-white text-sm mt-1 tabular-nums">PMI Ends: Month 110 (Year 10)</div>
                <p className="text-slate-600 dark:text-slate-400 mt-1 m-0 tabular-nums">
                  Total PMI: <strong>$17,294.37</strong> &middot; Requesting cancellation at 80% saves <strong>$2,074.36</strong>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50">
                <div className="font-semibold text-emerald-800 dark:text-emerald-300">With +$250/mo Extra Principal (80%)</div>
                <div className="font-bold text-emerald-950 dark:text-emerald-200 text-sm mt-1 tabular-nums">PMI Ends: Month 63 (Year 6)</div>
                <p className="text-slate-700 dark:text-slate-300 mt-1 m-0 tabular-nums">
                  Saves <strong>$5,300.01</strong> in PMI + <strong>$132,254.04</strong> in interest (payoff 23.42 yrs)
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: ENGINE-VERIFIED WORKED EXAMPLES (US + BIWEEKLY + 78%/80% PMI) */}
        <section aria-labelledby="mortgage-worked-examples" className="mb-8">
          <h2 id="mortgage-worked-examples" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Engine-Verified Worked Examples: Extra Payments, Biweekly &amp; PMI Drop-Off
          </h2>
          <p className="mb-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Every figure below was computed directly by the KivaroTools amortization engine and verified for exact principal conservation:
          </p>

          <div className="not-prose grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/60 dark:bg-slate-800/40">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-2">
                Example 1: Conventional 30-Year Fixed (20% Down, PITI)
              </h3>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 mb-3 font-mono list-none pl-0">
                <li>Home Price: $400,000 | Down: 20% ($80,000)</li>
                <li>Loan Principal: $320,000 | Rate: 6.50% | Term: 30 yrs</li>
                <li>Taxes: $4,800/yr ($400/mo) | Insurance: $1,440/yr ($120/mo)</li>
                <li>PMI: $0.00 (Initial LTV = 80%)</li>
              </ul>
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <p className="m-0"><strong>Monthly P&amp;I:</strong> $2,022.62 &nbsp;|&nbsp; <strong>Total Monthly PITI:</strong> $2,542.62</p>
                <p className="m-0"><strong>Lifetime Interest:</strong> $408,140.64 &nbsp;|&nbsp; <strong>Total P&amp;I Outflow:</strong> $728,140.64</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/60 dark:bg-slate-800/40">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-2">
                Example 2: Conventional 5% Down + PMI (80% vs 78% LTV) + $200/mo Extra
              </h3>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 mb-3 font-mono list-none pl-0">
                <li>Home Price: $300,000 | Down: 5% ($15,000) | Loan: $285,000</li>
                <li>Rate: 6.75% | Term: 30 yrs | PMI: 0.75% | Extra: +$200/mo</li>
              </ul>
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <p className="m-0"><strong>Base P&amp;I:</strong> $1,848.50 &nbsp;|&nbsp; <strong>Initial PMI:</strong> $178.13/mo</p>
                <p className="m-0"><strong>PMI Ends (80% LTV):</strong> Month 82 (Yr 7) &mdash; saves <strong>$7,672.64</strong> PMI</p>
                <p className="m-0"><strong>PMI Ends (78% Auto HPA):</strong> Month 90 (Yr 8) &mdash; saves <strong>$8,264.36</strong> PMI</p>
                <p className="m-0"><strong>Payoff:</strong> 273 mos (22.75 yrs, <strong>7 yrs 3 mos saved</strong>) &nbsp;|&nbsp; <strong>Interest Saved:</strong> $108,187.79</p>
              </div>
            </div>
          </div>

          <div className="not-prose rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 sm:p-5 mb-6">
            <h3 className="font-bold text-emerald-950 dark:text-emerald-200 text-sm sm:text-base mb-1.5">
              Example 3: Accelerated Biweekly (26/Yr) + $200/mo Extra Principal ($500k Home, 10% Down)
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed m-0">
              On a <strong>$500,000</strong> home with 10% down ($450,000 loan, 6.50%, 30 years, 0.50% PMI), switching from Monthly to <strong>Accelerated Biweekly ($1,422.16 every 2 weeks)</strong> plus <strong>$200/mo extra principal</strong> cuts payoff to <strong>544 biweekly periods (20.92 years)</strong>, drops PMI at <strong>Period 113 (Year 5)</strong>, and saves <strong>$200,238.59 in lifetime interest</strong> and <strong>9 years 1 month</strong> compared to a standard 30-year monthly schedule.
            </p>
          </div>
        </section>

        {/* SECTION 7: GLOBAL & REGIONAL WORKED EXAMPLES (UAE, SG, ZA, PH, NG, SA, UK, AU) */}
        <section aria-labelledby="mortgage-regional-examples" className="mb-8">
          <h2 id="mortgage-regional-examples" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Global Home Loan, Bond &amp; Mortgage Amortization Scenarios (AED, SGD, ZAR, PHP, NGN, SAR, GBP, AUD)
          </h2>
          <p className="mb-4 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Select any of our 154 ISO-4217 currencies to model a UAE (AED) mortgage amortization schedule, Singapore (SGD) extra payment plan, South African extra bond repayment (ZAR), Philippine housing loan amortization (PHP), Nigerian mortgage repayment (NGN), UK mortgage overpayment (GBP), or Australian fortnightly extra repayment (AUD) with instant Excel CSV export:
          </p>
          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain mb-6 not-prose">
            <table className="min-w-[680px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden tabular-nums">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Market / Currency</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Illustrative Scenario</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold text-right">Monthly P&amp;I</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold text-right">Payoff &amp; Interest Saved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">UAE (AED)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">AED 1,500,000 home, 20% down, 4.5%, 25 yrs, +AED 1,000/mo extra</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">AED 6,669.99</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">19.75 yrs (&minus;5 yrs 3 mos) &middot; <strong>AED 190,382.10</strong> saved</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Singapore (SGD)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">SGD 1,200,000 home, 25% down, 3.2%, 25 yrs, +SGD 500/mo extra</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">S$4,362.11</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">21.33 yrs (&minus;3 yrs 8 mos) &middot; <strong>S$66,312.78</strong> saved</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">South Africa Bond (ZAR)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">R1,500,000 home, 10% deposit, 11.25%, 20 yrs, +R1,000/mo extra</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">R14,164.96</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">16.08 yrs (&minus;3 yrs 11 mos) &middot; <strong>R475,546.20</strong> saved</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Philippines (PHP)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">&#8369;4,000,000 home, 20% down, 7.5%, 15 yrs (standard schedule)</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">&#8369;29,664.40</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">15.0 yrs &middot; Total Interest: &#8369;2,139,590.64</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Nigeria (NGN)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">&#8358;50,000,000 home, 20% down, 18.0%, 20 yrs, +&#8358;100,000/mo extra</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">&#8358;617,324.61</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">10.17 yrs (&minus;9 yrs 10 mos) &middot; <strong>&#8358;60,923,762.16</strong> saved</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Saudi Arabia (SAR)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">SAR 1,200,000 home, 15% down, 5.5% illustrative, 20 yrs</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">SAR 7,016.45</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">20.0 yrs &middot; Total Interest: SAR 663,948.39</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">UK Overpayment (GBP)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">&pound;350,000 home, 20% deposit, 4.75%, 25 yrs, +&pound;250/mo overpayment</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">&pound;1,596.33</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">19.42 yrs (&minus;5 yrs 7 mos) &middot; <strong>&pound;50,317.90</strong> saved</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 whitespace-nowrap">Australia Fortnightly (AUD)</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">A$800,000 home, 20% deposit, 6.0%, 30 yrs, Biweekly (26/yr) + A$200/mo extra</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right font-medium text-slate-900 dark:text-white whitespace-nowrap">A$1,918.56 / fn</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-right whitespace-nowrap">22.15 yrs (&minus;7 yrs 10 mos) &middot; <strong>A$224,564.70</strong> saved</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 8: COMPETITOR COMPARISON TABLE (4 NAMED TOP COMPETITORS, HONEST & VERIFIED) */}
        <section aria-labelledby="mortgage-competitor-comparison" className="mb-8 pt-6 border-t border-gray-100 dark:border-slate-800">
          <h2 id="mortgage-competitor-comparison" className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3">
            Mortgage Calculator Comparison: KivaroTools vs. Top Online Calculators
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-4 text-sm sm:text-base leading-relaxed">
            How KivaroTools compares against four widely used mortgage and PMI calculators—highlighting both where KivaroTools saves steps and where specialized alternatives fit better:
          </p>
          <div className="w-full max-w-full overflow-x-auto overscroll-x-contain my-5 not-prose">
            <table className="min-w-[760px] w-full text-xs sm:text-sm text-left border-collapse border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Capability</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 font-bold">KivaroTools (Free)</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">MortgageCalculator.org</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">Calculator.net</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">BankSync (PMI)</th>
                  <th scope="col" className="p-3 border border-slate-200 dark:border-slate-700 font-semibold">AccurateCalculators</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Unlimited Excel CSV Export</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Unlimited RFC-4180 CSV (No signup)</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Print view only (separate static .xls)</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">No CSV export</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">No CSV export</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">3 free exports cap</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">80% vs. 78% LTV PMI Removal</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Editable 80%/78% + side-by-side comparison &amp; extra payments</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Fixed 80% LTV default</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">No 78% HPA toggle</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Side-by-side 80%/78% (no extra payments)</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Stops below 80% LTV</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Extra Principal + Biweekly + PITI</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Monthly extra, lump sum (Day-1 or period #) &amp; 26/yr biweekly</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Extra payments split onto separate page</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">PITI + extra + annual cost increase</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">No PITI, extra, or biweekly</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Supported</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Itemized Cash to Close</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Synced closing costs ($/%), discount points &amp; lender fees</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Basic closing inputs</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Omits closing costs</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Not included</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Points, fees &amp; Reg Z APR</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Multi-Currency Support</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">154 ISO-4217 currencies (USD, AED, SGD, ZAR, PHP, NGN, GBP, AUD)</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">USD only</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">USD only</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">USD only</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Multi-currency</td>
                </tr>
                <tr>
                  <th scope="row" className="p-3 font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100">Lead Capture &amp; Paywalls</th>
                  <td className="p-3 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 font-medium">Zero broker lead forms; zero export paywall</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Lender rate-table lead wall</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Lender rate ads &amp; pre-approval CTAs</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Clean, no lead wall</td>
                  <td className="p-3 border border-slate-200 dark:border-slate-700">Subscription upsell after 3 exports</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            <strong>Best-fit note:</strong> If you specifically need annual tax/insurance inflation escalators, Calculator.net includes that option; if you need official Regulation Z APR disclosures, AccurateCalculators or your lender&apos;s Loan Estimate is better suited.
          </p>
        </section>

        {/* SECTION 9: SUPPORTED CAPABILITIES & MODEL LIMITATIONS */}
        <section aria-labelledby="mortgage-capabilities-limitations" className="mb-8">
          <h2 id="mortgage-capabilities-limitations" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Supported Capabilities &amp; Model Limitations
          </h2>
          <div className="not-prose grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50">
              <h3 className="font-bold text-emerald-950 dark:text-emerald-200 mb-2 text-sm">
                Verified Live Capabilities
              </h3>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4 m-0">
                <li>154 ISO-4217 world currencies with exact 0, 2, or 3 decimal minor-unit rounding.</li>
                <li>Full PITI + HOA monthly and accelerated biweekly (26/yr) payment modeling.</li>
                <li>Auto-surfaced conventional PMI controls at &lt;20% down with side-by-side 80% vs. 78% LTV drop-off comparison.</li>
                <li>Extra monthly principal + one-time lump-sum prepayment (Day-1 origination or specific period #).</li>
                <li>Itemized Cash to Close (down payment, synced closing costs $/%, discount points, lender fees).</li>
                <li>Visual horizontal cost breakdown bars, principal conservation audit, paginated schedule, Copy Summary &amp; RFC-4180 Excel CSV export.</li>
              </ul>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
              <h3 className="font-bold text-amber-950 dark:text-amber-200 mb-2 text-sm">
                Explicit Model Boundaries (Not Modeled Here)
              </h3>
              <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4 m-0">
                <li><strong>FHA / VA / USDA &amp; Piggyback Loans:</strong> Models conventional 80%/78% HPA monthly PMI only—not HUD FHA UFMIP/MIP, VA funding fees, single-premium upfront PMI, or 80-10-10 piggyback second liens.</li>
                <li><strong>Regional Statutory Taxes &amp; Caps:</strong> Does not compute MAS Singapore TDSR/MSR/ABSD, Dubai 4% DLD fees, UK early repayment charges (ERCs), Australian offset accounts, South African SARS transfer duty, Philippine Pag-IBIG tiers, or Nigerian NHF/MREIF rules.</li>
                <li><strong>Canadian Fixed-Rate Compounding:</strong> Uses monthly/biweekly periodic compounding rather than Canada&apos;s mandatory semi-annual compounding.</li>
                <li><strong>Loan Recasting, Personal &amp; Auto EMIs:</strong> For personal, auto, or retail loan EMIs (including India home loan EMI recasting and weekly schedules), use our{' '}
                  <Link href="/finance/emi-calculator" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                    Loan EMI &amp; Amortization Calculator
                  </Link>.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 10: DATA HANDLING & PRIVACY */}
        <section aria-labelledby="mortgage-data-privacy" className="mb-8">
          <h2 id="mortgage-data-privacy" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Data Handling &amp; Browser-Side Privacy
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400 m-0">
            In the tool code, every calculation in <code className="font-mono text-xs">mortgageEngine.ts</code> and every CSV file download (<code className="font-mono text-xs">Blob</code> generation) executes locally in your browser&apos;s JavaScript runtime. The mortgage calculator form does not require an account, does not contain broker lead-capture fields, and does not send your home price, down payment, interest rate, or amortization schedule to a KivaroTools backend endpoint.
          </p>
        </section>

        {/* SECTION 11: TROUBLESHOOTING & COMMON QUESTIONS */}
        <section aria-labelledby="mortgage-troubleshooting" className="mb-8">
          <h2 id="mortgage-troubleshooting" className="text-xl sm:text-2xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Troubleshooting &amp; Common Calculation Checks
          </h2>
          <div className="not-prose space-y-3 text-xs sm:text-sm">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <strong className="text-slate-900 dark:text-slate-100 block mb-1">PMI still shows $0.00 even though my down payment is under 20%</strong>
              <p className="text-slate-600 dark:text-slate-400 m-0">
                Because PMI rates vary by credit score and lender (commonly 0.30%&ndash;1.50% per year), the calculator does not guess a rate for you. Enter your quoted <strong>Annual PMI Rate</strong> in the PMI card that appears right below Down Payment whenever LTV exceeds 80%.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <strong className="text-slate-900 dark:text-slate-100 block mb-1">My headline monthly payment is lower than Base PITI + Extra Monthly Principal</strong>
              <p className="text-slate-600 dark:text-slate-400 m-0">
                The headline shows your required contractual monthly PITI + HOA payment. Whenever you add Extra Monthly Principal, KivaroTools also displays your <strong>Total monthly cash outflow (incl. extra principal)</strong> directly beneath the headline so you can budget both numbers clearly.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <strong className="text-slate-900 dark:text-slate-100 block mb-1">Biweekly payment warning: check your servicer&apos;s suspense-account policy</strong>
              <p className="text-slate-600 dark:text-slate-400 m-0">
                Some mortgage servicers hold partial biweekly payments in a suspense account until a full monthly installment arrives, which reduces or eliminates interest savings. Confirm immediate principal application with your servicer—or stay on a Monthly schedule and enter <code className="font-mono">Monthly P&amp;I &divide; 12</code> as Extra Monthly Principal for nearly identical savings.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 12: FAQS */}
        <section aria-labelledby="mortgage-calculator-frequently-asked-questions" className="mb-8">
          <h2 id="mortgage-calculator-frequently-asked-questions" className="text-xl sm:text-2xl font-bold mb-4 text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3 not-prose">
            {MORTGAGE_CALCULATOR_FAQS.map((faq, index) => (
              <details
                key={index}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
              >
                <summary className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base cursor-pointer select-none list-none flex items-center justify-between gap-3">
                  <span>{faq.question}</span>
                  <span className="text-slate-400 group-open:rotate-180 transition-transform shrink-0">&#9662;</span>
                </summary>
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* SECTION 13: METHODOLOGY, OFFICIAL REFERENCES, LAST REVIEWED & YMYL DISCLAIMER */}
        <section aria-labelledby="mortgage-methodology-sources" className="mb-8 pt-6 border-t border-gray-100 dark:border-slate-800">
          <h2 id="mortgage-methodology-sources" className="text-xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Methodology, Official References &amp; Last Reviewed
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-3">
            Calculations follow standard fixed-rate periodic annuity amortization, ISO-4217 currency minor-unit rounding (0, 2, or 3 decimals), RFC-4180 CSV serialization with CWE-1236 formula-injection escaping, and conventional PMI cancellation thresholds defined by U.S. federal law. <strong>Last Reviewed:</strong> November 28, 2026.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-5">
            <li>
              <a
                href="https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Consumer Financial Protection Bureau (CFPB) — Homeowners Protection Act (HPA) 80%/78% PMI Cancellation Rules
              </a>
            </li>
            <li>
              <a
                href="https://www.consumerfinance.gov/owning-a-home/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                CFPB Owning a Home — Loan Estimate, Escrow &amp; Closing Cost Guidance
              </a>
            </li>
            <li>
              <a
                href="https://www.fanniemae.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Fannie Mae — Conventional Mortgage Servicing &amp; Amortization Standards
              </a>
            </li>
          </ul>

          {/* YMYL & REGIONAL REGULATORY DISCLAIMER */}
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>Important Financial &amp; Regulatory Disclaimer:</strong> All payments, PMI drop-off dates, Cash-to-Close totals, and amortization schedules are educational estimates for fixed-rate amortizing loans. KivaroTools is not a mortgage lender, broker, or licensed financial advisor. Outputs do not constitute a TILA/RESPA (TRID) Loan Estimate, Closing Disclosure, or regulatory affordability check under CFPB, HUD, MAS (Singapore), CBUAE (UAE), SARS (South Africa), SAMA (Saudi Arabia), Pag-IBIG (Philippines), or NHF/MREIF (Nigeria) rules. Verify final terms with a licensed lender before signing loan documents.
          </div>
        </section>

        {/* SECTION 14: RELATED FINANCIAL CALCULATORS */}
        <section aria-labelledby="mortgage-calculator-related-financial-calculators-" className="mb-2">
          <h2 id="mortgage-calculator-related-financial-calculators-" className="text-xl font-bold mb-3 text-slate-900 dark:text-slate-100">
            Related Financial Calculators on KivaroTools
          </h2>
          <p className="leading-relaxed text-slate-600 dark:text-slate-400 text-sm">
            Continue your financial planning with our companion calculators: calculate personal, auto, or retail loan installments with recasting on the{' '}
            <Link href="/finance/emi-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Loan EMI Calculator
            </Link>
            , model mutual fund wealth growth with the{' '}
            <Link href="/finance/sip-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              SIP Calculator
            </Link>
            , project long-term savings with the{' '}
            <Link href="/finance/compound-interest" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Compound Interest Calculator
            </Link>
            , estimate net take-home pay in{' '}
            <Link href="/finance/salary-calculator/singapore" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Singapore
            </Link>{' '}
            or the{' '}
            <Link href="/finance/salary-calculator/united-arab-emirates" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              United Arab Emirates
            </Link>
            , compare full-time vs. freelance income on the{' '}
            <Link href="/finance/contractor-vs-employee-calculator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Contractor vs. Full-Time Calculator
            </Link>
            , or generate client invoices with the{' '}
            <Link href="/finance/invoice-generator" className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Invoice Generator
            </Link>
            .
          </p>
        </section>
      </article>
    </>
  );
}