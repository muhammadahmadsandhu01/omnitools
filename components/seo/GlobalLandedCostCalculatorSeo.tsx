import React from 'react';
import Link from 'next/link';

export const GLOBAL_LANDED_COST_FAQS = [
    {
        question: 'What changed with the EU €150 customs duty exemption in July 2026?',
        answer:
            'Effective July 1, 2026, the European Union removed the €150 customs duty de minimis relief for B2C distance sales and replaced it with a temporary flat €3 customs duty per tariff line on low-value consignments with an intrinsic value of €150 or less (running until mid-2028). Import VAT still applies from €0 via IOSS or at the border.',
    },
    {
        question: 'Is the US $800 duty-free de minimis exemption still active in 2026?',
        answer:
            'No. The United States suspended the $800 Section 321 duty-free de minimis exemption globally from August 29, 2025. Cross-border shipments entering the US are modeled with standard HTS customs duty, applicable Section 301 or reciprocal tariffs, and US CBP Merchandise Processing Fees (MPF).',
    },
    {
        question: 'How are FY 2027 US Merchandise Processing Fee (MPF) and Harbor Maintenance Fee (HMF) calculated?',
        answer:
            'Effective October 1, 2026 (FY 2027), formal US commercial entries (over $2,500) incur MPF at 0.3464% of FOB value subject to a statutory minimum of $34.58 and maximum of $670.86 per entry. Automated informal entries not prepared by CBP personnel are modeled at $2.77 per parcel or entry. Ocean freight shipments also incur a 0.125% Harbor Maintenance Fee (HMF) on FOB value.',
    },
    {
        question: 'What is the difference between FOB and CIF customs valuation?',
        answer:
            'In this calculator, the United States, Canada, Australia (for duty), and South Africa assess customs duty on FOB (Free on Board transaction value of the goods). The European Union, United Kingdom, UAE, Saudi Arabia, India, Pakistan, Japan, Singapore, Switzerland, and Brazil assess duty on CIF (Cost + International Freight + Cargo Insurance), which produces a higher dutiable base.',
    },
    {
        question: 'How does Import VAT or GST cascade on top of customs duty?',
        answer:
            'In most VAT and GST jurisdictions, Import VAT/GST is calculated on the combined customs base plus customs duty and surcharges rather than product cost alone. For example, EU and UK VAT applies to (CIF + Duty), India IGST cascades on (CIF + BCD + 10% SWS), South Africa 15% VAT applies to (FOB × 1.10 + Duty), and Brazil ICMS is modeled on a grossed-up tax-inclusive basis.',
    },
    {
        question: 'Should a VAT-registered B2B importer include Import VAT in per-unit COGS?',
        answer:
            'For upfront cash-flow planning, yes—Import VAT must be paid at customs or accounted for under postponed VAT accounting. For unit pricing and gross margin, VAT-registered businesses generally reclaim Import VAT on their tax return, so True Net COGS excludes recoverable VAT. Toggle "VAT-Registered Business" to compare Cash Landed Cost and True Net COGS side by side.',
    },
    {
        question: 'How does multi-SKU freight and brokerage allocation work?',
        answer:
            'When a single ocean or air shipment contains up to 50 SKUs, shared international freight, cargo insurance, customs brokerage, port terminal handling, and drayage are allocated across every SKU either by FOB Value or by Shipment Weight (kg). The engine conserves 100% of shared costs across the SKU rows, and each row can be expanded to inspect per-unit cost components and a 4-tier Gross Margin pricing ladder (30%, 40%, 50%, 60%).',
    },
    {
        question: 'How do I decide between DDP and DAP/DDU for international e-commerce?',
        answer:
            'Under DAP/DDU, the buyer pays duties, taxes, and carrier advancement fees at delivery, which can trigger parcel refusals and return-shipping losses. The DDP vs. DAP/DDU Refusal Simulator calculates your exact Break-Even Refusal Rate from your parcel count, DDP carrier handling fee, return-shipping loss, and expected refusal rate so you can compare net profit under both terms.',
    },
    {
        question: 'Can I save and reload a custom multi-SKU shipment later?',
        answer:
            'Yes. Click "JSON" in the top toolbar to download a portable scenario snapshot of your destination, logistics fees, FX rate, and SKU lines. Later, click "Import JSON" (files up to 256 KB) to validate and restore the full scenario locally in your browser without creating an account.',
    },
    {
        question: 'Are these calculations binding customs assessments, and is my pricing data private?',
        answer:
            'Calculations are planning estimates based on the HS duty rates, tariff percentages, and fees you enter plus modeled 2026–FY 2027 formulas; final duties and exemptions are always determined by the destination customs authority or a licensed customs broker. All calculations, charts, and Excel/CSV/JSON exports run 100% locally in your browser with zero server uploads.',
    },
];

export default function GlobalLandedCostCalculatorSeo() {
    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: GLOBAL_LANDED_COST_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <section className="w-full max-w-5xl mx-auto mt-12 space-y-10 text-slate-700 dark:text-slate-300">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />

            {/* Intro */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Calculate Multi-SKU Import Landed Cost, Duty &amp; Cascading VAT/GST Under 2026–FY 2027 Rules
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Use this browser-local Global Landed Cost Calculator to convert factory FOB quotes into true per-unit
                    landed cost, cash outlay, and target gross-margin retail prices across 14 import markets. It models
                    FOB vs. CIF customs valuation, cascading Import VAT/GST, FY 2027 US CBP MPF and Ocean HMF, July 2026
                    EU €3/item B2C parcel duty, multi-SKU freight allocation, and DDP vs. DAP/DDU refusal economics—with
                    no account required and zero server uploads.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    Whether you are quoting a multi-SKU ocean container for Amazon FBA or testing cross-border D2C parcel
                    pricing across Europe, the UK, North America, the Middle East, or South Asia, every formula runs
                    deterministically in your browser and exports cleanly to 3-sheet Excel (<code>.xlsx</code>), CSV, or
                    re-importable JSON.
                </p>
            </div>

            {/* How to Use */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How to Use the Global Landed Cost Calculator
                </h2>
                <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">Load a preset or choose your market:</strong>{' '}
                        Start with one of the 4 one-click presets (such as CN → US Ocean FBA, CN → EU B2C Parcel, US → UK
                        D2C, or CN → PK Commercial), or select any of the 14 destination markets, shipment channel
                        (B2B Commercial vs. B2C Parcel), and shipping mode (Ocean, Air, or Express Courier).
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Enter freight, fees, and currency FX:</strong>{' '}
                        Set international freight, cargo insurance, customs brokerage, port/drayage fees, Import VAT/GST
                        rate, and any additional tariff (such as US Section 301). If your supplier invoices in a different
                        currency than your destination market, set the{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">Supplier FX</span> multiplier to
                        normalize FOB costs automatically.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Add up to 50 SKUs or use Quick-Add Categories:</strong>{' '}
                        Enter unit FOB cost, quantity, unit weight (kg), HS code, customs duty %, and target selling price
                        for each SKU, or click one of the 6 Quick-Add category helpers (Consumer Electronics, Apparel &amp;
                        Textiles, Footwear, Home &amp; Kitchen, Beauty &amp; Personal Care, Solar &amp; Batteries) to
                        populate indicative starting duty rates and weights.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Inspect breakdowns, DDP vs. DDU, and Tariff Shock:</strong>{' '}
                        Expand any SKU row in{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">
                            Multi-SKU Shipment &amp; Duty Breakdown
                        </span>{' '}
                        to see per-unit freight, duty, fees/VAT, and a 4-tier Gross Margin ladder (30%, 40%, 50%, 60%).
                        Switch to{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">
                            DDP vs. DAP/DDU Refusal Simulator
                        </span>
                        ,{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">
                            Cost Stack &amp; Tariff Shock Charts
                        </span>
                        , or{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">
                            6-Market Comparison &amp; 2026 Rules
                        </span>{' '}
                        to stress-test tariffs and compare destination tax burdens.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">Export or reload your scenario:</strong>{' '}
                        Download a formatted <span className="font-semibold text-slate-900 dark:text-white">3-Sheet Excel</span>{' '}
                        workbook, flat <span className="font-semibold text-slate-900 dark:text-white">CSV</span>, or{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">JSON</span> snapshot—or click{' '}
                        <span className="font-semibold text-slate-900 dark:text-white">Import JSON</span> anytime to
                        restore a saved shipment locally.
                    </li>
                </ol>
            </div>

            {/* Core Features */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Key Capabilities Built for Importers &amp; Cross-Border Sellers
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Expandable Per-SKU Breakdown &amp; 4-Tier Margin Ladder
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed">
                            Allocate shared freight, insurance, brokerage, port, and drayage by FOB value or shipment
                            weight across up to 50 SKUs. Expand any row to review allocated freight, duty + tariff,
                            fees/surcharges &amp; VAT, Cash Landed / Unit, and exact selling prices needed for 30%, 40%,
                            50%, and 60% gross margin.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            DDP vs. DAP/DDU Refusal Break-Even Simulator
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed">
                            Quantify whether absorbing customs duties upfront (DDP) beats letting customers pay at
                            delivery (DAP/DDU). Enter parcel count, DDP carrier handling fee, return-shipping/loss per
                            refused parcel, and expected refusal rate (0–100%) to compute your exact break-even refusal
                            threshold.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Tariff Shock Stress Test &amp; FX-Normalized Market Comparison
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed">
                            Drag the Tariff Shock slider (+0% to +100% extra duty) to see immediate margin compression
                            without overwriting your base shipment inputs. Compare your shipment side by side across 6
                            major benchmark markets (US, EU, GB, CA, AU, AE)—and when you select another destination
                            (such as IN, PK, JP, SG, CH, ZA, SA, or BR), the table automatically prepends your active
                            market for direct comparison.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-1.5">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            3-Sheet Excel Workbook &amp; Portable JSON Scenarios
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed">
                            Generate a 3-sheet Excel workbook (Executive Summary, 6-Market Comparison, and SKU
                            Allocation) with spreadsheet formula-injection sanitization across all text cells, or export
                            and re-import JSON scenario files (up to 256 KB) to share landed-cost models with your team
                            offline.
                        </p>
                    </div>
                </div>
            </div>

            {/* 2026–FY 2027 Global Valuation & De Minimis Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    2026–FY 2027 Global Customs Valuation Basis &amp; De Minimis Reference (14 Markets)
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Market</th>
                                <th className="py-3 px-4 font-semibold">Duty Basis</th>
                                <th className="py-3 px-4 font-semibold">Default VAT / GST</th>
                                <th className="py-3 pl-4 font-semibold">Modeled 2026–FY 2027 Rule</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">United States (US)</td>
                                <td className="py-3 px-4 font-mono">FOB</td>
                                <td className="py-3 px-4">0% Federal</td>
                                <td className="py-3 pl-4">
                                    $800 de minimis suspended (Aug 2025); FY 2027 MPF 0.3464% ($34.58–$670.86 formal /
                                    $2.77 informal) + 0.125% Ocean HMF
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">European Union (EU-27)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">20% (17%–27% range)</td>
                                <td className="py-3 pl-4">
                                    €150 duty relief removed July 1, 2026 → flat €3/tariff line B2C duty + cascading IOSS
                                    VAT from €0
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">United Kingdom (GB)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">20% VAT</td>
                                <td className="py-3 pl-4">
                                    0% duty on B2C consignments &le; £135 (20% POS VAT); CIF duty + cascading VAT &gt; £135
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Canada (CA)</td>
                                <td className="py-3 px-4 font-mono">FOB</td>
                                <td className="py-3 px-4">5% Federal GST</td>
                                <td className="py-3 pl-4">
                                    Express courier thresholds modeled (C$40 tax / C$150 duty); standard FOB duty + GST
                                    otherwise
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Australia (AU)</td>
                                <td className="py-3 px-4 font-mono">FOB (Duty) / CIF (GST)</td>
                                <td className="py-3 px-4">10% GST</td>
                                <td className="py-3 pl-4">
                                    0% duty on B2C parcels &le; A$1,000; 10% GST applies on CIF + Duty
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">UAE (AE) &amp; Saudi Arabia (SA)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">5% (AE) / 15% (SA)</td>
                                <td className="py-3 pl-4">
                                    CIF customs valuation with cascading VAT on CIF + Duty
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">India (IN)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">18% IGST</td>
                                <td className="py-3 pl-4">
                                    10% Social Welfare Surcharge (SWS) on Basic Customs Duty + IGST on CIF + BCD + SWS
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Pakistan (PK)</td>
                                <td className="py-3 px-4 font-mono">CIF + 1% Landing</td>
                                <td className="py-3 px-4">18% Sales Tax</td>
                                <td className="py-3 pl-4">
                                    CD + ACD/RD on assessed value, 18% Sales Tax, plus 5.5% Sec 148 Advance Income Tax
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Japan (JP), Singapore (SG) &amp; Switzerland (CH)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">10% / 9% / 8.1%</td>
                                <td className="py-3 pl-4">
                                    CIF valuation; Switzerland waives Import VAT when calculated tax is below CHF 5
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">South Africa (ZA) &amp; Brazil (BR)</td>
                                <td className="py-3 px-4 font-mono">FOB (ZA) / CIF (BR)</td>
                                <td className="py-3 px-4">15% VAT / 17% ICMS</td>
                                <td className="py-3 pl-4">
                                    ZA VAT on (FOB &times; 1.10 + Duty); BR ICMS modeled with tax-inclusive gross-up formula
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Worked Sample Calculations */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Worked Sample Landed Cost Calculations (Fictional Sample Data)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    The two examples below use clearly fictional sample figures to demonstrate how the engine applies
                    FOB vs. CIF valuation, FY 2027 US CBP user fees, and the July 2026 EU flat parcel duty.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Sample A: Fictional CN → US B2B Ocean FBA Shipment
                        </h3>
                        <p className="leading-relaxed">
                            1,000 units at $10.00 FOB ($10,000.00 FOB), $1,200.00 ocean freight, $100.00 insurance,
                            $250.00 brokerage, $450.00 port/drayage, 4.5% base duty, and 25% Section 301 tariff (0% US
                            federal VAT):
                        </p>
                        <ul className="list-disc pl-5 space-y-1 font-mono text-xs">
                            <li>Base Duty (4.5% of FOB): $450.00</li>
                            <li>Section 301 Tariff (25% of FOB): $2,500.00</li>
                            <li>FY 2027 MPF (0.3464% of FOB, min $34.58): $34.64</li>
                            <li>Ocean HMF (0.125% of FOB): $12.50</li>
                            <li>Logistics &amp; Clearance Fees: $2,000.00</li>
                            <li className="font-bold text-slate-900 dark:text-white">
                                Total Landed Cost: $14,997.14 ($15.00/unit · 50% GM price: $29.99)
                            </li>
                        </ul>
                    </div>
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Sample B: Fictional CN → EU B2C Parcel (&le; €150, Post-July 2026)
                        </h3>
                        <p className="leading-relaxed">
                            1 tariff line of 2 units at €45.00 FOB (€90.00 FOB), €18.00 express freight, €2.00
                            insurance (€110.00 CIF), and 20% destination Import VAT:
                        </p>
                        <ul className="list-disc pl-5 space-y-1 font-mono text-xs">
                            <li>Customs CIF Value (€90 + €18 + €2): €110.00</li>
                            <li>July 2026 EU Flat B2C Duty (1 SKU line &times; €3): €3.00</li>
                            <li>Cascading 20% IOSS VAT on (€110.00 + €3.00): €22.60</li>
                            <li className="font-bold text-slate-900 dark:text-white">
                                Total Landed Cost: €135.60 (€67.80/unit)
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Privacy, Architecture & Honest Limitations */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Privacy-First Architecture, Performance &amp; Scope Limitations
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            How Your Data Is Processed Locally
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed">
                            All duty formulas, multi-SKU allocations, charts, and file exports run directly in your
                            browser using client-side JavaScript. Supplier factory prices, HS codes, and target margins
                            are never transmitted to a server or stored in remote databases. The Excel spreadsheet library
                            (<code>xlsx</code>) loads dynamically only when you click <strong>3-Sheet Excel</strong>,
                            keeping initial page weight light [VERIFY], and all exported CSV and Excel text fields are
                            escaped against spreadsheet formula injection (<code>=</code>, <code>+</code>, <code>-</code>,{' '}
                            <code>@</code>).
                        </p>
                    </div>
                    <div className="space-y-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                            Honest Technical &amp; Regulatory Limits
                        </h3>
                        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                            <li>
                                <strong>Shipment &amp; import caps:</strong> Up to 50 SKUs per shipment; Scenario JSON
                                import is capped at 256 KB with schema validation and automatic SKU ID deduplication.
                            </li>
                            <li>
                                <strong>Indicative rates vs. binding rulings:</strong> Quick-Add category duty rates are
                                indicative starting points—not an automated 10-digit HS tariff database or binding
                                customs ruling.
                            </li>
                            <li>
                                <strong>Reference FX rates:</strong> The 6-Market Comparison uses built-in reference USD
                                exchange rates for apples-to-apples tax comparisons rather than live bank spot feeds.
                            </li>
                            <li>
                                <strong>Input clamping:</strong> Import VAT/GST is clamped to 0–89% (keeping Brazil
                                gross-up math finite), and quantity/parcel counts round to whole integers &ge; 1.
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Common Mistakes & Tips */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    4 Common Import Landed Cost Mistakes to Avoid
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm leading-relaxed">
                    <li>
                        <strong className="text-slate-900 dark:text-white">
                            Treating recoverable Import VAT as permanent COGS:
                        </strong>{' '}
                        If you are VAT-registered in the UK, EU, Australia, or Pakistan, leaving recoverable VAT inside
                        unit COGS inflates your target retail price and makes your catalog uncompetitive. Use the
                        VAT-Registered Business toggle to separate Cash Outlay from True Net COGS.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">
                            Allocating heavy, low-cost SKUs by FOB value instead of weight:
                        </strong>{' '}
                        When a container mixes lightweight high-value electronics with heavy low-cost accessories, value
                        allocation subsidizes the heavy items. Switch Allocation Method to <strong>Weight (kg)</strong>{' '}
                        when freight is weight-driven.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">
                            Forgetting that CIF countries tax your freight and insurance:
                        </strong>{' '}
                        In the EU, UK, UAE, India, and Japan, rising ocean or air freight rates also raise your customs
                        duty and cascading VAT bill because freight sits inside the CIF customs base.
                    </li>
                    <li>
                        <strong className="text-slate-900 dark:text-white">
                            Ignoring DDU parcel refusal losses in cross-border D2C:
                        </strong>{' '}
                        A &ldquo;cheaper&rdquo; DDU checkout often costs more once 10%–15% of international buyers
                        reject unexpected carrier duty bills at the door and trigger two-way shipping losses.
                    </li>
                </ul>
            </div>

            {/* Neutral Tool Comparison */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    How KivaroTools Compares to Other Landed Cost Tools
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Platform</th>
                                <th className="py-3 px-4 font-semibold">Pricing &amp; Free Tier</th>
                                <th className="py-3 px-4 font-semibold">Account Requirement</th>
                                <th className="py-3 pl-4 font-semibold">Primary Focus</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                                    KivaroTools
                                </td>
                                <td className="py-3 px-4">Free, unlimited local runs (up to 50 SKUs)</td>
                                <td className="py-3 px-4">None</td>
                                <td className="py-3 pl-4">
                                    14 modeled customs regimes, 100% browser-local math, DDP vs. DDU simulator, 3-sheet
                                    Excel/CSV/JSON
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">SimplyDuty</td>
                                <td className="py-3 px-4">
                                    5 free calculations/day; paid plans £49.99–£499.99/mo (500–5,000 API calls)
                                </td>
                                <td className="py-3 px-4">Registration required</td>
                                <td className="py-3 pl-4">
                                    Online duty calculator &amp; 10-digit HS classification / calculation APIs
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Easyship</td>
                                <td className="py-3 px-4">Free category estimator &amp; free shipping plan tier</td>
                                <td className="py-3 px-4">Account required for exact HS quotes &amp; shipping</td>
                                <td className="py-3 pl-4">
                                    220+ destinations, courier rate comparison, checkout DDP/DDU, customs docs
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Zonos</td>
                                <td className="py-3 px-4">Enterprise SaaS (demo-gated)</td>
                                <td className="py-3 px-4">Commercial account</td>
                                <td className="py-3 pl-4">
                                    235 countries/territories, guaranteed checkout landed cost, automatic tax remittance
                                </td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">EdgeTariff</td>
                                <td className="py-3 px-4">Free online EDT simulator</td>
                                <td className="py-3 px-4">None shown for basic tool</td>
                                <td className="py-3 pl-4">
                                    208+ countries, 6-digit HS code entry, spreadsheet paste up to 100 rows
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* FAQs */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Frequently Asked Questions
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {GLOBAL_LANDED_COST_FAQS.map((faq, idx) => (
                        <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                                {faq.question}
                            </h3>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                {faq.answer}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Related Tools */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Related International Trade &amp; Finance Tools
                </h2>
                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                        href="/finance/invoice-generator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Free A4 Commercial &amp; Tax Invoice Generator →
                    </Link>
                    <Link
                        href="/finance/contractor-vs-employee-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Global Contractor vs. Full-Time Employee Cost Comparator →
                    </Link>
                    <Link
                        href="/finance/saas-burn-rate-calculator"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Startup Burn Rate &amp; Runway Simulator →
                    </Link>
                    <Link
                        href="/finance/crypto-converter"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        Live Currency &amp; Crypto Converter →
                    </Link>
                    <Link
                        href="/document/pdf-to-excel"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-blue-600 dark:text-blue-400 hover:border-blue-500 transition"
                    >
                        PDF to Excel Table Extractor →
                    </Link>
                </div>
            </div>
        </section>
    );
}

// END OF FILE: components/seo/GlobalLandedCostCalculatorSeo.tsx