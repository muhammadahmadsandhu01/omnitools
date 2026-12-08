import React from 'react';
import Link from 'next/link';

export const GLOBAL_LANDED_COST_FAQS = [
    {
        question: 'What changed with the EU €150 customs duty exemption in July 2026?',
        answer:
            'Effective July 1, 2026, the European Union ended the €150 customs duty de minimis relief for B2C distance sales and replaced it with a temporary flat €3 customs duty per tariff line/item on low-value consignments with an intrinsic value of €150 or less (running until July 1, 2028). Import VAT still applies from €0 via IOSS or at the border.',
    },
    {
        question: 'Is the US $800 duty-free de minimis exemption still active in 2026?',
        answer:
            'No. The United States suspended the $800 Section 321 duty-free de minimis exemption globally from August 29, 2025. Cross-border shipments entering the US now face standard HTS customs duty, applicable Section 301 or reciprocal tariffs, and Merchandise Processing Fees (MPF).',
    },
    {
        question: 'What is the difference between FOB and CIF customs valuation?',
        answer:
            'Countries like the United States, Canada, Australia, and South Africa calculate customs duty on FOB (Free on Board / transaction value of the goods alone). The EU, UK, UAE, Saudi Arabia, India, Pakistan, Japan, Singapore, Switzerland, and Brazil calculate duty on CIF (Cost + International Freight + Cargo Insurance), which results in a higher dutiable base.',
    },
    {
        question: 'How does Import VAT or GST cascade on top of customs duty?',
        answer:
            'In almost all VAT/GST jurisdictions, Import VAT/GST is calculated not just on the product value, but on the combined customs value plus customs duty and surcharges. For example, in the EU and UK, Import VAT = VAT Rate × (CIF + Duty); in India, IGST cascades on (CIF + BCD + 10% SWS); in South Africa, 15% VAT applies to (FOB × 1.10 + Duty).',
    },
    {
        question: 'Should a VAT-registered B2B importer include Import VAT in per-unit COGS?',
        answer:
            'For cash-flow planning, yes—you must pay Import VAT at customs (or account for it via postponed VAT accounting). However, for product pricing and gross margin, VAT-registered businesses reclaim Import VAT on their return, so True Net COGS excludes recoverable VAT. Toggle "VAT-Registered Business" in our calculator to view both Cash Outlay and Net COGS side by side.',
    },
    {
        question: 'How does multi-SKU freight and brokerage allocation work?',
        answer:
            'When importing multiple products in a single container or air shipment, shared freight, insurance, customs brokerage, port terminal handling, and drayage must be distributed fairly across SKUs. KivaroTools allocates shared logistics costs either by FOB Value ($) or by Shipment Weight (kg) while guaranteeing 100% mathematical conservation.',
    },
    {
        question: 'How do I decide between DDP and DAP/DDU for international e-commerce?',
        answer:
            'Under DAP/DDU, the buyer pays duties and carrier advancement fees at delivery—which often triggers 8%–20% parcel refusal rates and expensive return shipping losses. Our DDP vs. DDU simulator calculates your exact Break-Even Refusal Rate so you can see when absorbing duties under DDP protects your net profit.',
    },
    {
        question: 'How are US Merchandise Processing Fee (MPF) and Harbor Maintenance Fee (HMF) calculated?',
        answer:
            'For formal US commercial entries (> $2,500), MPF is 0.3464% of FOB value subject to a FY 2026 statutory minimum of $33.58 and maximum of $651.50 (informal automated entries are modeled at $2.69). Ocean freight shipments also incur a 0.125% Harbor Maintenance Fee (HMF) on FOB value.',
    },
    {
        question: 'Are these calculations binding customs assessments?',
        answer:
            'No. This tool provides high-precision planning estimates based on the HS duty rates, tariff percentages, and fees you enter plus 2026 valuation formulas. Final duties, anti-dumping tariffs, and exemptions are always determined by the destination customs authority or a licensed customs broker.',
    },
    {
        question: 'Are my supplier factory prices or shipment spreadsheets sent to a server?',
        answer:
            'Never. All multi-SKU allocations, customs duty formulas, Recharts visualizations, and 3-sheet Excel/CSV/JSON exports run 100% locally in your browser with zero server logging.',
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Calculate True Cross-Border Landed Cost, Import Duty &amp; VAT/GST Under 2026 Global Rules
                </h2>
                <p className="text-sm sm:text-base leading-relaxed">
                    Factory FOB quotes rarely tell the real story of international sourcing. Between ocean or air freight,
                    cargo insurance, customs valuation differences (FOB vs. CIF), cascading Import VAT/GST, additional
                    Section 301 tariffs, brokerage, and port terminal handling fees, true per-unit landed cost routinely runs
                    25% to 65% higher than the supplier invoice.
                </p>
                <p className="text-sm sm:text-base leading-relaxed">
                    KivaroTools combines 14 major global customs regimes—updated for late-2026 rules including the July 2026
                    EU €3/item B2C duty and US de minimis suspension—with multi-SKU cost allocation, B2B VAT recovery, DDP
                    vs. DDU refusal modeling, and board-ready 3-sheet Excel exports.
                </p>
            </div>

            {/* 2026 Global Valuation & De Minimis Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    2026 Global Customs Valuation Basis &amp; De Minimis Reference
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
                                <th className="py-3 pr-4 font-semibold">Market</th>
                                <th className="py-3 px-4 font-semibold">Duty Basis</th>
                                <th className="py-3 px-4 font-semibold">Standard VAT / GST</th>
                                <th className="py-3 pl-4 font-semibold">2026 De Minimis / Special Rule</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            <tr>
                                <td className="py-3 pr-4 font-semibold">United States (US)</td>
                                <td className="py-3 px-4 font-mono">FOB</td>
                                <td className="py-3 px-4">0% Federal</td>
                                <td className="py-3 pl-4">$800 de minimis suspended (Aug 2025); MPF + Ocean HMF apply</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">European Union (EU-27)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">17% – 27% (avg 20%)</td>
                                <td className="py-3 pl-4">€150 exemption ended July 1, 2026 → flat €3/item B2C duty + IOSS VAT</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">United Kingdom (GB)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">20% VAT</td>
                                <td className="py-3 pl-4">0% duty &le; £135 (20% POS VAT); CIF duty + VAT &gt; £135</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">Australia (AU)</td>
                                <td className="py-3 px-4 font-mono">FOB (Duty) / CIF (GST)</td>
                                <td className="py-3 px-4">10% GST</td>
                                <td className="py-3 pl-4">A$1,000 duty threshold; 10% GST applies on CIF + Duty</td>
                            </tr>
                            <tr>
                                <td className="py-3 pr-4 font-semibold">India (IN) &amp; Pakistan (PK)</td>
                                <td className="py-3 px-4 font-mono">CIF</td>
                                <td className="py-3 px-4">18% IGST / 18% ST</td>
                                <td className="py-3 pl-4">Cascaded SWS (IN 10% of BCD) &amp; Sec 148 Advance Tax (PK)</td>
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
                </div>
            </div>
        </section>
    );
}