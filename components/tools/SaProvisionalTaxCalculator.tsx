'use client';

import React, { useMemo, useState } from 'react';
import {
    AlertTriangle,
    Building2,
    Calendar,
    Check,
    CheckCircle2,
    Copy,
    Download,
    Info,
    Printer,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    User,
} from 'lucide-react';
import {
    SARS_TAX_YEARS,
    buildProvisionalTaxCsv,
    calculateProvisionalTax,
    getProvisionalTaxPreset,
    type AgeGroup,
    type EntityType,
    type ProvisionalTaxInput,
    type ProvisionalTaxPresetId,
    type TaxYearKey,
} from '@/lib/saProvisionalTaxEngine';

const PRESETS: { id: ProvisionalTaxPresetId; label: string }[] = [
    { id: 'consultant_solo', label: 'Solo Consultant (R960k)' },
    { id: 'hybrid_salary_side_hustle', label: 'Salary + Side Business' },
    { id: 'high_earner_director', label: 'Director > R1M (80% Rule)' },
    { id: 'underestimation_risk_demo', label: 'Penalty & 89quat Demo' },
    { id: 'sbc_pty_ltd', label: 'SBC Pty Ltd (Sec 12E)' },
];

const formatZar = (value: number): string =>
    `R${Math.round(value).toLocaleString('en-ZA')}`;

const formatZarExact = (value: number): string =>
    `R${value.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SaProvisionalTaxCalculator() {
    const [input, setInput] = useState<ProvisionalTaxInput>(() =>
        getProvisionalTaxPreset('consultant_solo')
    );
    const [activeTab, setActiveTab] = useState<'schedule' | 'penalty' | 'brackets' | 'entity'>(
        'schedule'
    );
    const [copiedSummary, setCopiedSummary] = useState(false);

    const config = SARS_TAX_YEARS[input.taxYear];
    const result = useMemo(() => calculateProvisionalTax(input), [input]);

    const updateNumberField = (field: keyof ProvisionalTaxInput, raw: string) => {
        const parsed = raw.trim() === '' ? 0 : Number(raw);
        setInput((prev) => ({
            ...prev,
            [field]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
        }));
    };

    const updateNullableNumberField = (
        field:
            | 'actualPeriod1PaidOverride'
            | 'simulatedActualTaxableIncome'
            | 'declaredSecondEstimateOverride',
        raw: string
    ) => {
        if (raw.trim() === '') {
            setInput((prev) => ({ ...prev, [field]: null }));
            return;
        }
        const parsed = Number(raw);
        setInput((prev) => ({
            ...prev,
            [field]: Number.isFinite(parsed) ? Math.max(0, parsed) : null,
        }));
    };

    const handleReset = () => {
        setInput(getProvisionalTaxPreset('consultant_solo'));
    };

    const handleCopySummary = async () => {
        const summaryText = [
            `South Africa Provisional Tax (IRP6) — ${config.label} [${input.entityType.toUpperCase()}]`,
            `Estimated Taxable Income: ${formatZar(result.estimatedTaxableIncome)}`,
            `Net Annual Normal Tax: ${formatZar(result.netAnnualNormalTax)} (${result.effectiveTaxRatePercent}% effective | ${result.marginalTaxRatePercent}% marginal)`,
            `1st IRP6 Payment (due ${config.period1DueDate}): ${formatZar(result.period1Payable)}`,
            `2nd IRP6 Payment (due ${config.period2DueDate}): ${formatZar(result.period2Payable)}`,
            `Voluntary 3rd Top-Up (due ${config.period3DueDate}): ${formatZar(result.penaltySimulation.recommendedPeriod3TopUp)}`,
            `Paragraph 20 (Code 9990) Risk: ${result.penaltySimulation.isAtRisk
                ? `AT RISK — Net 20% Penalty ${formatZar(result.penaltySimulation.netParagraph20PenaltyAfter20_2B)}`
                : 'SAFE (within SARS safe harbor)'
            }`,
            `Section 89quat Interest (Code 9988): ${formatZar(result.penaltySimulation.estimatedSection89QuatInterest)}`,
        ].join('\n');

        try {
            await navigator.clipboard.writeText(summaryText);
            setCopiedSummary(true);
            setTimeout(() => setCopiedSummary(false), 2000);
        } catch {
            setCopiedSummary(false);
        }
    };

    const handleDownloadCsv = () => {
        const csv = buildProvisionalTaxCsv(input, result);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `sars-irp6-${input.entityType}-${input.taxYear}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full max-w-6xl mx-auto space-y-6">
            {/* Top Privacy + Tax Year + Entity + Presets Bar */}
            <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            100% Client-Side • Zero Server Uploads
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            {result.rulesetId}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Tax Year Selector */}
                        <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-900 p-1 border border-gray-200 dark:border-slate-800">
                            {(['2026-27', '2025-26'] as TaxYearKey[]).map((yr) => (
                                <button
                                    key={yr}
                                    type="button"
                                    onClick={() => setInput((prev) => ({ ...prev, taxYear: yr }))}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${input.taxYear === yr
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                >
                                    {SARS_TAX_YEARS[yr].shortLabel}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 transition-colors cursor-pointer"
                            aria-label="Reset calculator inputs"
                        >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            Reset
                        </button>
                    </div>
                </div>

                {/* Presets Row */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Scenarios:
                    </span>
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => setInput(getProvisionalTaxPreset(preset.id))}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 transition-colors cursor-pointer"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Input Studio (5 cols) */}
                <section
                    aria-label="Provisional tax inputs"
                    className="lg:col-span-5 bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs"
                >
                    {/* Entity Type Switcher */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                            Taxpayer Entity Regime
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    { id: 'individual', label: 'Individual', sub: '18% – 45%', icon: User },
                                    { id: 'sbc', label: 'SBC (Sec 12E)', sub: '0% – 27%', icon: Building2 },
                                    { id: 'company', label: 'Company', sub: '27% Flat CIT', icon: Building2 },
                                ] as { id: EntityType; label: string; sub: string; icon: typeof User }[]
                            ).map((ent) => {
                                const Icon = ent.icon;
                                return (
                                    <button
                                        key={ent.id}
                                        type="button"
                                        onClick={() => setInput((prev) => ({ ...prev, entityType: ent.id }))}
                                        className={`px-2.5 py-2 rounded-xl border text-center transition-colors cursor-pointer ${input.entityType === ent.id
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'bg-gray-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-blue-400'
                                            }`}
                                    >
                                        <div className="inline-flex items-center gap-1 text-xs font-semibold">
                                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                            {ent.label}
                                        </div>
                                        <div
                                            className={`text-[11px] ${input.entityType === ent.id
                                                    ? 'text-blue-100'
                                                    : 'text-slate-500 dark:text-slate-400'
                                                }`}
                                        >
                                            {ent.sub}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Age Group (Individuals Only) */}
                    {input.entityType === 'individual' && (
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                Age Group ({config.shortLabel} Rebates)
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {(
                                    [
                                        { id: 'under65', label: 'Under 65', sub: formatZar(config.rebates.primary) },
                                        {
                                            id: '65to74',
                                            label: '65 – 74',
                                            sub: formatZar(config.rebates.primary + config.rebates.secondary),
                                        },
                                        {
                                            id: '75plus',
                                            label: '75+',
                                            sub: formatZar(
                                                config.rebates.primary + config.rebates.secondary + config.rebates.tertiary
                                            ),
                                        },
                                    ] as { id: AgeGroup; label: string; sub: string }[]
                                ).map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setInput((prev) => ({ ...prev, ageGroup: opt.id }))}
                                        className={`px-2.5 py-2 rounded-xl border text-center transition-colors cursor-pointer ${input.ageGroup === opt.id
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'bg-gray-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-blue-400'
                                            }`}
                                    >
                                        <div className="text-xs font-semibold">{opt.label}</div>
                                        <div
                                            className={`text-[11px] ${input.ageGroup === opt.id
                                                    ? 'text-blue-100'
                                                    : 'text-slate-500 dark:text-slate-400'
                                                }`}
                                        >
                                            {opt.sub}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Section 1: Core Income & Exemptions */}
                    <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-slate-800">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            1. Income, Interest &amp; Capital Gains (ZAR)
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label
                                    htmlFor="non-paye-income"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    {input.entityType === 'individual'
                                        ? 'Non-PAYE / Business Income'
                                        : 'Gross Company Revenue'}
                                </label>
                                <input
                                    id="non-paye-income"
                                    type="number"
                                    min={0}
                                    step={5000}
                                    value={input.estimatedNonPayeIncome}
                                    onChange={(e) => updateNumberField('estimatedNonPayeIncome', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="business-expenses"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Deductible Expenses (Sec 11a)
                                </label>
                                <input
                                    id="business-expenses"
                                    type="number"
                                    min={0}
                                    step={5000}
                                    value={input.deductibleBusinessExpenses}
                                    onChange={(e) => updateNumberField('deductibleBusinessExpenses', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            {input.entityType === 'individual' && (
                                <div>
                                    <label
                                        htmlFor="salary-income"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Annual Salary (PAYE Income)
                                    </label>
                                    <input
                                        id="salary-income"
                                        type="number"
                                        min={0}
                                        step={5000}
                                        value={input.annualSalaryRemuneration}
                                        onChange={(e) => updateNumberField('annualSalaryRemuneration', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="local-interest"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Local Interest (Sec 10(1)(i))
                                </label>
                                <input
                                    id="local-interest"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={input.localInterestIncome}
                                    onChange={(e) => updateNumberField('localInterestIncome', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="gross-cgt"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Net Capital Gain (Before Excl.)
                                </label>
                                <input
                                    id="gross-cgt"
                                    type="number"
                                    min={0}
                                    step={5000}
                                    value={input.grossCapitalGain}
                                    onChange={(e) => updateNumberField('grossCapitalGain', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="basic-amount"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    SARS Basic Amount (Last ITA34)
                                </label>
                                <input
                                    id="basic-amount"
                                    type="number"
                                    min={0}
                                    step={10000}
                                    value={input.basicAmountBase}
                                    onChange={(e) => updateNumberField('basicAmountBase', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 2: RA, Medical 6A/6B & PAYE (Individuals Only) */}
                    {input.entityType === 'individual' && (
                        <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                2. Section 11F RA, Medical 6A/6B &amp; PAYE
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <label
                                        htmlFor="ra-contrib"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Annual RA / Pension (Sec 11F)
                                    </label>
                                    <input
                                        id="ra-contrib"
                                        type="number"
                                        min={0}
                                        step={2500}
                                        value={input.retirementContributions}
                                        onChange={(e) => updateNumberField('retirementContributions', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        Cap: 27.5% up to {formatZar(config.section11F.annualCap)}
                                    </p>
                                </div>

                                <div>
                                    <label
                                        htmlFor="medical-members"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Medical Aid Members (Sec 6A)
                                    </label>
                                    <input
                                        id="medical-members"
                                        type="number"
                                        min={0}
                                        max={20}
                                        step={1}
                                        value={input.medicalAidMembers}
                                        onChange={(e) => updateNumberField('medicalAidMembers', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        R{config.medicalCreditsMonthly.mainMember}/mo main &amp; 1st • R
                                        {config.medicalCreditsMonthly.additionalDependant} extra
                                    </p>
                                </div>

                                <div>
                                    <label
                                        htmlFor="med-contrib-annual"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Annual Medical Aid Paid (Sec 6B)
                                    </label>
                                    <input
                                        id="med-contrib-annual"
                                        type="number"
                                        min={0}
                                        step={2000}
                                        value={input.annualMedicalAidContributions}
                                        onChange={(e) =>
                                            updateNumberField('annualMedicalAidContributions', e.target.value)
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="med-oop"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Out-of-Pocket Medical (Sec 6B)
                                    </label>
                                    <input
                                        id="med-oop"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={input.qualifyingOutOfPocketMedical}
                                        onChange={(e) =>
                                            updateNumberField('qualifyingOutOfPocketMedical', e.target.value)
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="paye-p1"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        PAYE Withheld (Mar – Aug)
                                    </label>
                                    <input
                                        id="paye-p1"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={input.payePaidPeriod1}
                                        onChange={(e) => updateNumberField('payePaidPeriod1', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="paye-full"
                                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                    >
                                        Full-Year PAYE (Mar – Feb)
                                    </label>
                                    <input
                                        id="paye-full"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={input.payePaidFullYear}
                                        onChange={(e) => updateNumberField('payePaidFullYear', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={input.hasDisability}
                                    onChange={(e) =>
                                        setInput((prev) => ({ ...prev, hasDisability: e.target.checked }))
                                    }
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                SARS-recognised disability (ITR-DD) — applies 33.3% Section 6B credit with no 7.5% floor
                            </label>
                        </div>
                    )}

                    {/* Section 3: Paragraph 20 & Section 89quat Simulator */}
                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            3. Paragraph 20 Penalty &amp; Section 89quat Interest Simulator
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label
                                    htmlFor="sim-actual-income"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Actual Final ITR12/14 Taxable Income
                                </label>
                                <input
                                    id="sim-actual-income"
                                    type="number"
                                    min={0}
                                    step={10000}
                                    placeholder={String(Math.round(result.estimatedTaxableIncome))}
                                    value={input.simulatedActualTaxableIncome ?? ''}
                                    onChange={(e) =>
                                        updateNullableNumberField('simulatedActualTaxableIncome', e.target.value)
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="declared-p2-override"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    2nd IRP6 Declared Estimate Override
                                </label>
                                <input
                                    id="declared-p2-override"
                                    type="number"
                                    min={0}
                                    step={10000}
                                    placeholder={String(Math.round(result.estimatedTaxableIncome))}
                                    value={input.declaredSecondEstimateOverride ?? ''}
                                    onChange={(e) =>
                                        updateNullableNumberField('declaredSecondEstimateOverride', e.target.value)
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="p1-paid-override"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Actual 1st IRP6 Paid (Override)
                                </label>
                                <input
                                    id="p1-paid-override"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    placeholder={String(Math.round(result.period1Payable))}
                                    value={input.actualPeriod1PaidOverride ?? ''}
                                    onChange={(e) =>
                                        updateNullableNumberField('actualPeriod1PaidOverride', e.target.value)
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="escalation-years"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Basic Amount 8% Escalation Years
                                </label>
                                <input
                                    id="escalation-years"
                                    type="number"
                                    min={0}
                                    max={5}
                                    step={1}
                                    value={input.basicAmountEscalationYears}
                                    onChange={(e) => updateNumberField('basicAmountEscalationYears', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="months-unpaid"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Months Late After 30 Sep (Sec 89quat)
                                </label>
                                <input
                                    id="months-unpaid"
                                    type="number"
                                    min={0}
                                    max={60}
                                    step={1}
                                    value={input.monthsUnpaidAfterEffectiveDate}
                                    onChange={(e) =>
                                        updateNumberField('monthsUnpaidAfterEffectiveDate', e.target.value)
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="sec89-rate"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    SARS Prescribed Rate (% p.a.)
                                </label>
                                <input
                                    id="sec89-rate"
                                    type="number"
                                    min={0}
                                    max={30}
                                    step={0.25}
                                    value={input.section89QuatAnnualRatePercent}
                                    onChange={(e) =>
                                        updateNumberField('section89QuatAnnualRatePercent', e.target.value)
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                            <input
                                type="checkbox"
                                checked={input.isSecondPaymentLate}
                                onChange={(e) =>
                                    setInput((prev) => ({ ...prev, isSecondPaymentLate: e.target.checked }))
                                }
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            2nd IRP6 payment submitted late (models 10% Para 27 penalty &amp; Para 20(2B) offset)
                        </label>
                    </div>
                </section>

                {/* Right: Enterprise Results Studio (7 cols) */}
                <section
                    aria-label="Provisional tax calculation results"
                    aria-live="polite"
                    className="lg:col-span-7 space-y-5"
                >
                    {/* KPI Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                1st IRP6 Payment
                            </div>
                            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                                {formatZar(result.period1Payable)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Due {config.period1DueDate}
                            </div>
                        </div>

                        <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                2nd IRP6 Payment
                            </div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                                {formatZar(result.period2Payable)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Due {config.period2DueDate}
                            </div>
                        </div>

                        <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Monthly Tax Reserve
                            </div>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                {formatZar(result.recommendedMonthlyTaxReserve)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Effective {result.effectiveTaxRatePercent}% • Marginal {result.marginalTaxRatePercent}%
                            </div>
                        </div>
                    </div>

                    {/* Paragraph 20 Status Banner */}
                    <div
                        className={`rounded-2xl p-4 border flex items-start gap-3 ${result.penaltySimulation.isAtRisk
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            }`}
                    >
                        {result.penaltySimulation.isAtRisk ? (
                            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                        ) : (
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <div className="text-sm space-y-1">
                            <div className="font-semibold">
                                {result.penaltySimulation.isAtRisk
                                    ? `Paragraph 20 Risk (Code 9990): ${formatZar(
                                        result.penaltySimulation.netParagraph20PenaltyAfter20_2B
                                    )} Net Penalty`
                                    : 'Paragraph 20 Safe Harbor Met — Zero Underestimation Penalty Projected'}
                            </div>
                            <p className="text-xs opacity-90">
                                {result.penaltySimulation.tier === 'tier1_up_to_1m' ? '≤ R1M Tier' : '> R1M Tier'}:{' '}
                                {result.penaltySimulation.safeHarborRuleLabel}. Safe floor:{' '}
                                <strong>{formatZar(result.penaltySimulation.requiredSafeHarborIncome)}</strong> vs.
                                your 2nd estimate:{' '}
                                <strong>{formatZar(result.penaltySimulation.declaredSecondEstimate)}</strong>.
                                {result.penaltySimulation.section89QuatInterestTriggered && (
                                    <>
                                        {' '}
                                        Est. Sec 89quat interest (Code 9988):{' '}
                                        <strong>
                                            {formatZar(result.penaltySimulation.estimatedSection89QuatInterest)}
                                        </strong>
                                        .
                                    </>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Tabbed Audit Ledger + Exports */}
                    <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-3">
                            <div className="flex flex-wrap gap-1.5">
                                {(
                                    [
                                        { id: 'schedule', label: 'IRP6 Ledger' },
                                        { id: 'penalty', label: 'Para 20 & 89quat' },
                                        { id: 'brackets', label: 'Tax Brackets' },
                                        { id: 'entity', label: 'Entity Compare' },
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${activeTab === tab.id
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-gray-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                                            }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={handleCopySummary}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                                >
                                    {copiedSummary ? (
                                        <>
                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" />
                                            Copy
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    Print
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadCsv}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    CSV
                                </button>
                            </div>
                        </div>

                        {activeTab === 'schedule' && (
                            <div className="space-y-4">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-gray-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                                                <th className="py-2 pr-3 font-semibold">Statutory Reconciliation Line</th>
                                                <th className="py-2 px-3 font-semibold text-right">Amount (ZAR)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                                            <tr>
                                                <td className="py-2 pr-3">Gross Combined Income (Business, Salary, Interest, CGT)</td>
                                                <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.grossCombinedIncome)}</td>
                                            </tr>
                                            <tr>
                                                <td className="py-2 pr-3">Less: Deductible Expenses (Sec 11(a))</td>
                                                <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                    −{formatZarExact(input.deductibleBusinessExpenses)}
                                                </td>
                                            </tr>
                                            {result.exemptLocalInterest > 0 && (
                                                <tr>
                                                    <td className="py-2 pr-3">Less: Exempt Local Interest (Sec 10(1)(i))</td>
                                                    <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                        −{formatZarExact(result.exemptLocalInterest)}
                                                    </td>
                                                </tr>
                                            )}
                                            {input.grossCapitalGain > 0 && (
                                                <tr>
                                                    <td className="py-2 pr-3">
                                                        Taxable Capital Gain Included ({input.entityType === 'individual' ? '40%' : '80%'})
                                                    </td>
                                                    <td className="py-2 px-3 text-right font-mono">
                                                        {formatZarExact(result.taxableCapitalGainIncluded)}
                                                    </td>
                                                </tr>
                                            )}
                                            {input.entityType === 'individual' && (
                                                <tr>
                                                    <td className="py-2 pr-3">
                                                        Less: Allowable Section 11F RA Deduction (max {formatZar(result.maxAllowableRetirementDeduction)})
                                                    </td>
                                                    <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                        −{formatZarExact(result.allowableRetirementDeduction)}
                                                    </td>
                                                </tr>
                                            )}
                                            <tr className="font-semibold bg-gray-50 dark:bg-slate-900/60">
                                                <td className="py-2.5 pr-3">Estimated Annual Taxable Income</td>
                                                <td className="py-2.5 px-3 text-right font-mono">{formatZarExact(result.estimatedTaxableIncome)}</td>
                                            </tr>
                                            <tr>
                                                <td className="py-2 pr-3">Gross Normal Tax Before Rebates &amp; Credits</td>
                                                <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.grossNormalTaxBeforeRebates)}</td>
                                            </tr>
                                            {input.entityType === 'individual' && (
                                                <>
                                                    <tr>
                                                        <td className="py-2 pr-3">Less: Age Rebate + Section 6A Medical Credit</td>
                                                        <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                            −{formatZarExact(result.ageRebate + result.section6AMedicalCredit)}
                                                        </td>
                                                    </tr>
                                                    {result.section6BAdditionalMedicalCredit > 0 && (
                                                        <tr>
                                                            <td className="py-2 pr-3">Less: Section 6B Additional Medical Credit (AMTC)</td>
                                                            <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                                −{formatZarExact(result.section6BAdditionalMedicalCredit)}
                                                            </td>
                                                        </tr>
                                                    )}
                                                </>
                                            )}
                                            <tr className="font-bold text-slate-900 dark:text-white bg-blue-50/60 dark:bg-blue-950/30">
                                                <td className="py-2.5 pr-3">Net Annual Normal Tax Liability</td>
                                                <td className="py-2.5 px-3 text-right font-mono">{formatZarExact(result.netAnnualNormalTax)}</td>
                                            </tr>
                                            <tr>
                                                <td className="py-2 pr-3">1st Provisional Payment (Due {config.period1DueDate})</td>
                                                <td className="py-2 px-3 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                                                    {formatZarExact(result.period1Payable)}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-2 pr-3">2nd Provisional Payment (Due {config.period2DueDate})</td>
                                                <td className="py-2 px-3 text-right font-mono font-semibold">
                                                    {formatZarExact(result.period2Payable)}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-2 pr-3">Voluntary 3rd Top-Up (Due {config.period3DueDate})</td>
                                                <td className="py-2 px-3 text-right font-mono">
                                                    {formatZarExact(result.penaltySimulation.recommendedPeriod3TopUp)}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {result.isBelowBasicAmount && (
                                    <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 bg-gray-50 dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
                                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
                                        <span>
                                            Your estimated taxable income ({formatZar(result.estimatedTaxableIncome)}) is
                                            below your effective SARS Basic Amount ({formatZar(result.effectiveBasicAmount)}
                                            ). For Period 1, SARS expects at least the Basic Amount unless lower earnings
                                            can be substantiated.
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'penalty' && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                                            <th className="py-2 pr-3 font-semibold">Paragraph 20, Para 27 &amp; Sec 89quat Audit</th>
                                            <th className="py-2 px-3 font-semibold text-right">Amount (ZAR)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                                        <tr>
                                            <td className="py-2 pr-3">Simulated Final ITR12/ITR14 Taxable Income</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.actualTaxableIncome)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">Effective Basic Amount ({input.basicAmountEscalationYears}x 8% escalation)</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.effectiveBasicAmount)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">Minimum Safe Harbor Income Floor</td>
                                            <td className="py-2 px-3 text-right font-mono font-semibold">{formatZarExact(result.penaltySimulation.requiredSafeHarborIncome)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">2nd IRP6 Declared Estimate</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.declaredSecondEstimate)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">Total Tax Paid by Period 2 (PAYE + P1 + P2)</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.totalTaxPaidByPeriod2)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">Gross Paragraph 20 Penalty (20%)</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.grossParagraph20Penalty)}</td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">Paragraph 27 Late Payment Penalty (10% on P2)</td>
                                            <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.paragraph27LatePaymentPenalty)}</td>
                                        </tr>
                                        <tr className="font-semibold">
                                            <td className="py-2 pr-3">Net Paragraph 20 Penalty after Para 20(2B) Offset (Code 9990)</td>
                                            <td className="py-2 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                                                {formatZarExact(result.penaltySimulation.netParagraph20PenaltyAfter20_2B)}
                                            </td>
                                        </tr>
                                        <tr className="bg-gray-50 dark:bg-slate-900/60 font-semibold">
                                            <td className="py-2 pr-3">Recommended Voluntary 3rd Top-Up (Due {config.period3DueDate})</td>
                                            <td className="py-2 px-3 text-right font-mono text-blue-600 dark:text-blue-400">
                                                {formatZarExact(result.penaltySimulation.recommendedPeriod3TopUp)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="py-2 pr-3">
                                                Estimated Section 89quat Interest (Code 9988 — {input.monthsUnpaidAfterEffectiveDate} mo @ {input.section89QuatAnnualRatePercent}%)
                                            </td>
                                            <td className="py-2 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                                                {formatZarExact(result.penaltySimulation.estimatedSection89QuatInterest)}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {activeTab === 'brackets' && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                                            <th className="py-2 pr-3 font-semibold">{config.shortLabel} Bracket ({input.entityType.toUpperCase()})</th>
                                            <th className="py-2 px-3 font-semibold text-right">Rate</th>
                                            <th className="py-2 px-3 font-semibold text-right">Taxable in Band</th>
                                            <th className="py-2 pl-3 font-semibold text-right">Tax</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                                        {result.bracketBreakdown.map((row) => (
                                            <tr key={row.rangeLabel}>
                                                <td className="py-2 pr-3 font-mono text-xs">{row.rangeLabel}</td>
                                                <td className="py-2 px-3 text-right font-mono">{row.ratePercent}%</td>
                                                <td className="py-2 px-3 text-right font-mono">{formatZarExact(row.taxableInBracket)}</td>
                                                <td className="py-2 pl-3 text-right font-mono font-semibold">{formatZarExact(row.taxInBracket)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {activeTab === 'entity' && (
                            <div className="space-y-3">
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                    Side-by-side normal tax comparison on your estimated taxable income of{' '}
                                    <strong>{formatZar(result.estimatedTaxableIncome)}</strong> ({config.shortLabel}):
                                </p>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-gray-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                                                <th className="py-2 pr-3 font-semibold">Entity Structure</th>
                                                <th className="py-2 px-3 font-semibold text-right">Annual Normal Tax</th>
                                                <th className="py-2 pl-3 font-semibold text-right">Effective Rate</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                                            <tr>
                                                <td className="py-2.5 pr-3 font-medium">Sole Proprietor / Individual (18%–45%)</td>
                                                <td className="py-2.5 px-3 text-right font-mono">{formatZarExact(result.entityComparison.individualTax)}</td>
                                                <td className="py-2.5 pl-3 text-right font-mono">
                                                    {result.estimatedTaxableIncome > 0
                                                        ? `${((result.entityComparison.individualTax / result.estimatedTaxableIncome) * 100).toFixed(1)}%`
                                                        : '0.0%'}
                                                </td>
                                            </tr>
                                            <tr className="bg-emerald-50/50 dark:bg-emerald-950/20 font-semibold">
                                                <td className="py-2.5 pr-3 text-emerald-800 dark:text-emerald-300">
                                                    Small Business Corporation — SBC (Sec 12E: 0%–27%)
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono text-emerald-700 dark:text-emerald-300">
                                                    {formatZarExact(result.entityComparison.sbcTax)}
                                                </td>
                                                <td className="py-2.5 pl-3 text-right font-mono text-emerald-700 dark:text-emerald-300">
                                                    {result.estimatedTaxableIncome > 0
                                                        ? `${((result.entityComparison.sbcTax / result.estimatedTaxableIncome) * 100).toFixed(1)}%`
                                                        : '0.0%'}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-2.5 pr-3 font-medium">Standard Company — Pty Ltd (27% Flat CIT)</td>
                                                <td className="py-2.5 px-3 text-right font-mono">{formatZarExact(result.entityComparison.standardCompanyTax)}</td>
                                                <td className="py-2.5 pl-3 text-right font-mono">27.0%</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                {result.entityComparison.sbcSavingsVsStandardCompany > 0 && (
                                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                                        Qualifying for Section 12E SBC status saves{' '}
                                        <strong>{formatZar(result.entityComparison.sbcSavingsVsStandardCompany)}</strong>{' '}
                                        per year compared to a standard 27% Pty Ltd (before dividends tax on distributions).
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
