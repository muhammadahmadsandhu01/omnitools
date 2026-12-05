'use client';

import React, { useMemo, useState } from 'react';
import {
    AlertTriangle,
    Building2,
    Calculator,
    Calendar,
    Check,
    CheckCircle2,
    ChevronDown,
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

type FormState = {
    taxYear: TaxYearKey;
    entityType: EntityType;
    ageGroup: AgeGroup;
    estimatedNonPayeIncome: string;
    deductibleBusinessExpenses: string;
    annualSalaryRemuneration: string;
    localInterestIncome: string;
    foreignInterestIncome: string;
    grossCapitalGain: string;
    retirementContributions: string;
    medicalAidMembers: string;
    annualMedicalAidContributions: string;
    qualifyingOutOfPocketMedical: string;
    hasDisability: boolean;
    payePaidPeriod1: string;
    payePaidFullYear: string;
    foreignTaxCredits: string;
    actualPeriod1PaidOverride: string;
    basicAmountBase: string;
    basicAmountEscalationYears: string;
    simulatedActualTaxableIncome: string;
    declaredSecondEstimateOverride: string;
    isSecondPaymentLate: boolean;
    monthsUnpaidAfterEffectiveDate: string;
    section89QuatAnnualRatePercent: string;
};

const EMPTY_FORM: FormState = {
    taxYear: '2026-27',
    entityType: 'individual',
    ageGroup: 'under65',
    estimatedNonPayeIncome: '',
    deductibleBusinessExpenses: '',
    annualSalaryRemuneration: '',
    localInterestIncome: '',
    foreignInterestIncome: '',
    grossCapitalGain: '',
    retirementContributions: '',
    medicalAidMembers: '',
    annualMedicalAidContributions: '',
    qualifyingOutOfPocketMedical: '',
    hasDisability: false,
    payePaidPeriod1: '',
    payePaidFullYear: '',
    foreignTaxCredits: '',
    actualPeriod1PaidOverride: '',
    basicAmountBase: '',
    basicAmountEscalationYears: '',
    simulatedActualTaxableIncome: '',
    declaredSecondEstimateOverride: '',
    isSecondPaymentLate: false,
    monthsUnpaidAfterEffectiveDate: '',
    section89QuatAnnualRatePercent: '11.25',
};

const QUICK_SAMPLES: { id: ProvisionalTaxPresetId; label: string }[] = [
    { id: 'consultant_solo', label: 'Sample 1: Solo Consultant' },
    { id: 'underestimation_risk_demo', label: 'Sample 2: >R1M Penalty Risk' },
];

const toStr = (val: number | null): string => (val === null || val === 0 ? '' : String(val));

function presetToForm(id: ProvisionalTaxPresetId): FormState {
    const p = getProvisionalTaxPreset(id);
    return {
        taxYear: p.taxYear,
        entityType: p.entityType,
        ageGroup: p.ageGroup,
        estimatedNonPayeIncome: toStr(p.estimatedNonPayeIncome),
        deductibleBusinessExpenses: toStr(p.deductibleBusinessExpenses),
        annualSalaryRemuneration: toStr(p.annualSalaryRemuneration),
        localInterestIncome: toStr(p.localInterestIncome),
        foreignInterestIncome: toStr(p.foreignInterestIncome),
        grossCapitalGain: toStr(p.grossCapitalGain),
        retirementContributions: toStr(p.retirementContributions),
        medicalAidMembers: toStr(p.medicalAidMembers),
        annualMedicalAidContributions: toStr(p.annualMedicalAidContributions),
        qualifyingOutOfPocketMedical: toStr(p.qualifyingOutOfPocketMedical),
        hasDisability: p.hasDisability,
        payePaidPeriod1: toStr(p.payePaidPeriod1),
        payePaidFullYear: toStr(p.payePaidFullYear),
        foreignTaxCredits: toStr(p.foreignTaxCredits),
        actualPeriod1PaidOverride: toStr(p.actualPeriod1PaidOverride),
        basicAmountBase: toStr(p.basicAmountBase),
        basicAmountEscalationYears: toStr(p.basicAmountEscalationYears),
        simulatedActualTaxableIncome: toStr(p.simulatedActualTaxableIncome),
        declaredSecondEstimateOverride: toStr(p.declaredSecondEstimateOverride),
        isSecondPaymentLate: p.isSecondPaymentLate,
        monthsUnpaidAfterEffectiveDate: toStr(p.monthsUnpaidAfterEffectiveDate),
        section89QuatAnnualRatePercent: String(p.section89QuatAnnualRatePercent),
    };
}

const parseNum = (raw: string): number => {
    if (!raw.trim()) return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
};

const parseNullableNum = (raw: string): number | null => {
    if (!raw.trim()) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, n) : null;
};

const formatZar = (value: number): string =>
    `R${Math.round(value).toLocaleString('en-ZA')}`;

const formatZarExact = (value: number): string =>
    `R${value.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SaProvisionalTaxCalculator() {
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [activeTab, setActiveTab] = useState<'schedule' | 'penalty' | 'brackets' | 'entity'>(
        'schedule'
    );
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [copiedSummary, setCopiedSummary] = useState(false);

    const config = SARS_TAX_YEARS[form.taxYear];

    const engineInput: ProvisionalTaxInput = useMemo(() => {
        const parsedFullYearPaye = parseNum(form.payePaidFullYear);
        const parsedPeriod1Paye = form.payePaidPeriod1.trim()
            ? parseNum(form.payePaidPeriod1)
            : Math.round((parsedFullYearPaye / 2) * 100) / 100;

        return {
            taxYear: form.taxYear,
            entityType: form.entityType,
            ageGroup: form.ageGroup,
            estimatedNonPayeIncome: parseNum(form.estimatedNonPayeIncome),
            deductibleBusinessExpenses: parseNum(form.deductibleBusinessExpenses),
            annualSalaryRemuneration: parseNum(form.annualSalaryRemuneration),
            localInterestIncome: parseNum(form.localInterestIncome),
            foreignInterestIncome: parseNum(form.foreignInterestIncome),
            grossCapitalGain: parseNum(form.grossCapitalGain),
            retirementContributions: parseNum(form.retirementContributions),
            medicalAidMembers: Math.floor(parseNum(form.medicalAidMembers)),
            annualMedicalAidContributions: parseNum(form.annualMedicalAidContributions),
            qualifyingOutOfPocketMedical: parseNum(form.qualifyingOutOfPocketMedical),
            hasDisability: form.hasDisability,
            payePaidPeriod1: parsedPeriod1Paye,
            payePaidFullYear: parsedFullYearPaye,
            foreignTaxCredits: parseNum(form.foreignTaxCredits),
            actualPeriod1PaidOverride: parseNullableNum(form.actualPeriod1PaidOverride),
            basicAmountBase: parseNum(form.basicAmountBase),
            basicAmountEscalationYears: Math.floor(parseNum(form.basicAmountEscalationYears)),
            simulatedActualTaxableIncome: parseNullableNum(form.simulatedActualTaxableIncome),
            declaredSecondEstimateOverride: parseNullableNum(form.declaredSecondEstimateOverride),
            isSecondPaymentLate: form.isSecondPaymentLate,
            monthsUnpaidAfterEffectiveDate: Math.floor(parseNum(form.monthsUnpaidAfterEffectiveDate)),
            section89QuatAnnualRatePercent: parseNum(form.section89QuatAnnualRatePercent) || 11.25,
        };
    }, [form]);

    const hasAnyIncome =
        engineInput.estimatedNonPayeIncome > 0 ||
        engineInput.annualSalaryRemuneration > 0 ||
        engineInput.localInterestIncome > 0 ||
        engineInput.foreignInterestIncome > 0 ||
        engineInput.grossCapitalGain > 0;

    const result = useMemo(() => calculateProvisionalTax(engineInput), [engineInput]);

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleLoadSample = (id: ProvisionalTaxPresetId) => {
        setForm(presetToForm(id));
        if (id === 'underestimation_risk_demo') {
            setShowAdvanced(true);
            setActiveTab('penalty');
        } else {
            setActiveTab('schedule');
        }
    };

    const handleReset = () => {
        setForm(EMPTY_FORM);
        setActiveTab('schedule');
        setShowAdvanced(false);
    };

    const handleCopySummary = async () => {
        const summaryText = [
            `South Africa Provisional Tax (IRP6) — ${config.label} [${form.entityType.toUpperCase()}]`,
            `Estimated Taxable Income: ${formatZar(result.estimatedTaxableIncome)}`,
            `Net Annual Normal Tax: ${formatZar(result.netAnnualNormalTax)} (${result.effectiveTaxRatePercent}% effective)`,
            `1st IRP6 Payment (due ${config.period1DueDate}): ${formatZar(result.period1Payable)}`,
            `2nd IRP6 Payment (due ${config.period2DueDate}): ${formatZar(result.period2Payable)}`,
            `Voluntary 3rd Top-Up (due ${config.period3DueDate}): ${formatZar(result.penaltySimulation.recommendedPeriod3TopUp)}`,
            `Paragraph 20 (Code 9990): ${result.penaltySimulation.isAtRisk
                ? `AT RISK — Net 20% Penalty ${formatZar(result.penaltySimulation.netParagraph20PenaltyAfter20_2B)}`
                : 'SAFE'
            }`,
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
        const csv = buildProvisionalTaxCsv(engineInput, result);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `sars-irp6-${form.entityType}-${form.taxYear}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full max-w-6xl mx-auto space-y-5">
            {/* Compact Top Bar: Privacy Badge + Tax Year + 2 Quick Samples + Clear */}
            <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        100% Client-Side
                    </span>
                    <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-900 p-0.5 border border-gray-200 dark:border-slate-800">
                        {(['2026-27', '2025-26'] as TaxYearKey[]).map((yr) => (
                            <button
                                key={yr}
                                type="button"
                                onClick={() => setField('taxYear', yr)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${form.taxYear === yr
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                            >
                                {SARS_TAX_YEARS[yr].shortLabel}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Try Sample:
                    </span>
                    {QUICK_SAMPLES.map((sample) => (
                        <button
                            key={sample.id}
                            type="button"
                            onClick={() => handleLoadSample(sample.id)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 transition-colors cursor-pointer"
                        >
                            {sample.label}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 transition-colors cursor-pointer"
                        aria-label="Clear all inputs"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Clear
                    </button>
                </div>
            </div>

            {/* Main Responsive Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Clean Inputs (5 cols) */}
                <section
                    aria-label="Provisional tax inputs"
                    className="lg:col-span-5 bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs"
                >
                    {/* Entity Switcher */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                            Taxpayer Entity Type
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    { id: 'individual', label: 'Individual', sub: '18%–45%', icon: User },
                                    { id: 'sbc', label: 'SBC (12E)', sub: '0%–27%', icon: Building2 },
                                    { id: 'company', label: 'Company', sub: '27% CIT', icon: Building2 },
                                ] as { id: EntityType; label: string; sub: string; icon: typeof User }[]
                            ).map((ent) => {
                                const Icon = ent.icon;
                                return (
                                    <button
                                        key={ent.id}
                                        type="button"
                                        onClick={() => setField('entityType', ent.id)}
                                        className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${form.entityType === ent.id
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-gray-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-blue-400'
                                            }`}
                                    >
                                        <div className="inline-flex items-center gap-1 text-xs font-semibold">
                                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                            {ent.label}
                                        </div>
                                        <div
                                            className={`text-[11px] ${form.entityType === ent.id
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

                    {/* Age Group (Individual only) */}
                    {form.entityType === 'individual' && (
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
                                        onClick={() => setField('ageGroup', opt.id)}
                                        className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${form.ageGroup === opt.id
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-gray-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:border-blue-400'
                                            }`}
                                    >
                                        <div className="text-xs font-semibold">{opt.label}</div>
                                        <div
                                            className={`text-[11px] ${form.ageGroup === opt.id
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

                    {/* Core Essential Inputs */}
                    <div className="space-y-3.5 pt-2 border-t border-gray-100 dark:border-slate-800">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Core Annual Figures (ZAR)
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label
                                    htmlFor="non-paye-income"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    {form.entityType === 'individual'
                                        ? 'Non-PAYE / Business Income'
                                        : 'Gross Company Revenue'}
                                </label>
                                <input
                                    id="non-paye-income"
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    placeholder="e.g. 960000"
                                    value={form.estimatedNonPayeIncome}
                                    onChange={(e) => setField('estimatedNonPayeIncome', e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="business-expenses"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    Deductible Expenses
                                </label>
                                <input
                                    id="business-expenses"
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    placeholder="e.g. 120000"
                                    value={form.deductibleBusinessExpenses}
                                    onChange={(e) => setField('deductibleBusinessExpenses', e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            {form.entityType === 'individual' && (
                                <>
                                    <div>
                                        <label
                                            htmlFor="salary-income"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Annual Salary (PAYE)
                                        </label>
                                        <input
                                            id="salary-income"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="Optional"
                                            value={form.annualSalaryRemuneration}
                                            onChange={(e) => setField('annualSalaryRemuneration', e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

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
                                            inputMode="decimal"
                                            min={0}
                                            placeholder={`Max ${formatZar(config.section11F.annualCap)}`}
                                            value={form.retirementContributions}
                                            onChange={(e) => setField('retirementContributions', e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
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
                                            inputMode="numeric"
                                            min={0}
                                            max={20}
                                            placeholder="0"
                                            value={form.medicalAidMembers}
                                            onChange={(e) => setField('medicalAidMembers', e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="paye-full"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Full-Year PAYE Withheld
                                        </label>
                                        <input
                                            id="paye-full"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="Optional"
                                            value={form.payePaidFullYear}
                                            onChange={(e) => setField('payePaidFullYear', e.target.value)}
                                            className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </>
                            )}

                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="basic-amount"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                >
                                    SARS Basic Amount (Last Assessed ITA34 Taxable Income)
                                </label>
                                <input
                                    id="basic-amount"
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    placeholder="Optional — used for Paragraph 20 safe harbor"
                                    value={form.basicAmountBase}
                                    onChange={(e) => setField('basicAmountBase', e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Collapsible Advanced Drawer (Keeps Default Screen Ultra-Clean) */}
                    <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                        <button
                            type="button"
                            onClick={() => setShowAdvanced((v) => !v)}
                            className="w-full flex items-center justify-between py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
                            aria-expanded={showAdvanced}
                        >
                            <span>Advanced: Interest, CGT, Medical 6B &amp; Penalty Simulator</span>
                            <ChevronDown
                                className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {showAdvanced && (
                            <div className="pt-3 space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="R23.8k / R34.5k exempt"
                                            value={form.localInterestIncome}
                                            onChange={(e) => setField('localInterestIncome', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="gross-cgt"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Net Capital Gain (CGT)
                                        </label>
                                        <input
                                            id="gross-cgt"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder={`Excl. ${formatZar(config.cgt.individualAnnualExclusion)}`}
                                            value={form.grossCapitalGain}
                                            onChange={(e) => setField('grossCapitalGain', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    {form.entityType === 'individual' && (
                                        <>
                                            <div>
                                                <label
                                                    htmlFor="med-contrib-annual"
                                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                                >
                                                    Annual Medical Aid Paid (6B)
                                                </label>
                                                <input
                                                    id="med-contrib-annual"
                                                    type="number"
                                                    inputMode="decimal"
                                                    min={0}
                                                    placeholder="Optional"
                                                    value={form.annualMedicalAidContributions}
                                                    onChange={(e) => setField('annualMedicalAidContributions', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor="med-oop"
                                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                                >
                                                    Out-of-Pocket Medical (6B)
                                                </label>
                                                <input
                                                    id="med-oop"
                                                    type="number"
                                                    inputMode="decimal"
                                                    min={0}
                                                    placeholder="Optional"
                                                    value={form.qualifyingOutOfPocketMedical}
                                                    onChange={(e) => setField('qualifyingOutOfPocketMedical', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                                                    inputMode="decimal"
                                                    min={0}
                                                    placeholder="Auto (50% of full-year PAYE)"
                                                    value={form.payePaidPeriod1}
                                                    onChange={(e) => setField('payePaidPeriod1', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                            </div>
                                        </>
                                    )}

                                    <div>
                                        <label
                                            htmlFor="p1-paid-override"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Actual 1st IRP6 Paid
                                        </label>
                                        <input
                                            id="p1-paid-override"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="Auto (50%)"
                                            value={form.actualPeriod1PaidOverride}
                                            onChange={(e) => setField('actualPeriod1PaidOverride', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="sim-actual-income"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Final ITR12/14 Taxable Income
                                        </label>
                                        <input
                                            id="sim-actual-income"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="For Para 20 test"
                                            value={form.simulatedActualTaxableIncome}
                                            onChange={(e) => setField('simulatedActualTaxableIncome', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="declared-p2-override"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            2nd IRP6 Declared Estimate
                                        </label>
                                        <input
                                            id="declared-p2-override"
                                            type="number"
                                            inputMode="decimal"
                                            min={0}
                                            placeholder="Auto (estimated)"
                                            value={form.declaredSecondEstimateOverride}
                                            onChange={(e) => setField('declaredSecondEstimateOverride', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="escalation-years"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Basic Amount 8% Years
                                        </label>
                                        <input
                                            id="escalation-years"
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            max={5}
                                            placeholder="0"
                                            value={form.basicAmountEscalationYears}
                                            onChange={(e) => setField('basicAmountEscalationYears', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="months-unpaid"
                                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                                        >
                                            Months Late (Sec 89quat)
                                        </label>
                                        <input
                                            id="months-unpaid"
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            max={60}
                                            placeholder="0"
                                            value={form.monthsUnpaidAfterEffectiveDate}
                                            onChange={(e) => setField('monthsUnpaidAfterEffectiveDate', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-[#0a0f1a] text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2 pt-1">
                                    {form.entityType === 'individual' && (
                                        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.hasDisability}
                                                onChange={(e) => setField('hasDisability', e.target.checked)}
                                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            SARS-recognised disability (ITR-DD — 33.3% Sec 6B credit)
                                        </label>
                                    )}
                                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.isSecondPaymentLate}
                                            onChange={(e) => setField('isSecondPaymentLate', e.target.checked)}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        2nd IRP6 paid late (10% Para 27 penalty &amp; Para 20(2B) offset)
                                    </label>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {/* Right Column: Results or Clean Empty State (7 cols) */}
                <section
                    aria-label="Provisional tax calculation results"
                    aria-live="polite"
                    className="lg:col-span-7 space-y-5"
                >
                    {!hasAnyIncome ? (
                        <div className="bg-white dark:bg-[#111827] border border-dashed border-gray-300 dark:border-slate-700 rounded-2xl p-8 sm:p-10 text-center space-y-4">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                                <Calculator className="w-6 h-6" aria-hidden="true" />
                            </div>
                            <div className="space-y-1.5 max-w-md mx-auto">
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Enter Your Figures to Calculate SARS IRP6 Tax
                                </h2>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    Type your estimated annual non-PAYE income, business expenses, or salary on the
                                    left — or click a quick sample below to see a live 2026/27 reconciliation.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                                {QUICK_SAMPLES.map((sample) => (
                                    <button
                                        key={sample.id}
                                        type="button"
                                        onClick={() => handleLoadSample(sample.id)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                                    >
                                        Load {sample.label}
                                    </button>
                                ))}
                            </div>
                            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                                    P1: {config.period1DueDate}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                                    P2: {config.period2DueDate}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                                    P3 Top-Up: {config.period3DueDate}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* KPI Summary Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        1st IRP6 Payment
                                    </div>
                                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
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
                                    <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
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
                                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                                        {formatZar(result.recommendedMonthlyTaxReserve)}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Eff. {result.effectiveTaxRatePercent}% • Marg. {result.marginalTaxRatePercent}%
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
                                            : 'Paragraph 20 Safe Harbor Met — Zero Underestimation Penalty'}
                                    </div>
                                    <p className="text-xs opacity-90">
                                        {result.penaltySimulation.tier === 'tier1_up_to_1m' ? '≤ R1M Tier' : '> R1M Tier'}:{' '}
                                        {result.penaltySimulation.safeHarborRuleLabel}. Safe floor:{' '}
                                        <strong>{formatZar(result.penaltySimulation.requiredSafeHarborIncome)}</strong>{' '}
                                        vs. 2nd estimate:{' '}
                                        <strong>{formatZar(result.penaltySimulation.declaredSecondEstimate)}</strong>.
                                    </p>
                                </div>
                            </div>

                            {/* Tabbed Ledger & Exports */}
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
                                                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                                                    <tr>
                                                        <td className="py-2 pr-3">Gross Combined Income</td>
                                                        <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.grossCombinedIncome)}</td>
                                                    </tr>
                                                    {engineInput.deductibleBusinessExpenses > 0 && (
                                                        <tr>
                                                            <td className="py-2 pr-3">Less: Deductible Business Expenses</td>
                                                            <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                                −{formatZarExact(engineInput.deductibleBusinessExpenses)}
                                                            </td>
                                                        </tr>
                                                    )}
                                                    {result.exemptLocalInterest > 0 && (
                                                        <tr>
                                                            <td className="py-2 pr-3">Less: Exempt Local Interest (Sec 10(1)(i))</td>
                                                            <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                                −{formatZarExact(result.exemptLocalInterest)}
                                                            </td>
                                                        </tr>
                                                    )}
                                                    {result.allowableRetirementDeduction > 0 && (
                                                        <tr>
                                                            <td className="py-2 pr-3">Less: Allowable Section 11F RA Deduction</td>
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
                                                    {form.entityType === 'individual' && (
                                                        <tr>
                                                            <td className="py-2 pr-3">Less: Age Rebate + Medical Credits (6A/6B)</td>
                                                            <td className="py-2 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                                                                −{formatZarExact(result.ageRebate + result.totalMedicalCredits)}
                                                            </td>
                                                        </tr>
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
                                                    Your estimated taxable income ({formatZar(result.estimatedTaxableIncome)})
                                                    is below your effective SARS Basic Amount ({formatZar(result.effectiveBasicAmount)}
                                                    ). For Period 1, SARS expects at least the Basic Amount unless lower
                                                    current-year earnings can be substantiated.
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
                                                    <th className="py-2 pr-3 font-semibold">Paragraph 20 &amp; Section 89quat Audit</th>
                                                    <th className="py-2 px-3 font-semibold text-right">Amount (ZAR)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                                                <tr>
                                                    <td className="py-2 pr-3">Simulated Final ITR12/ITR14 Taxable Income</td>
                                                    <td className="py-2 px-3 text-right font-mono">{formatZarExact(result.penaltySimulation.actualTaxableIncome)}</td>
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
                                                <tr className="font-semibold">
                                                    <td className="py-2 pr-3">Net Paragraph 20 Penalty (Code 9990)</td>
                                                    <td className="py-2 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                                                        {formatZarExact(result.penaltySimulation.netParagraph20PenaltyAfter20_2B)}
                                                    </td>
                                                </tr>
                                                <tr className="bg-gray-50 dark:bg-slate-900/60 font-semibold">
                                                    <td className="py-2 pr-3">Recommended Voluntary 3rd Top-Up ({config.period3DueDate})</td>
                                                    <td className="py-2 px-3 text-right font-mono text-blue-600 dark:text-blue-400">
                                                        {formatZarExact(result.penaltySimulation.recommendedPeriod3TopUp)}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td className="py-2 pr-3">Estimated Section 89quat Interest (Code 9988)</td>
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
                                                    <th className="py-2 pr-3 font-semibold">{config.shortLabel} Bracket ({form.entityType.toUpperCase()})</th>
                                                    <th className="py-2 px-3 font-semibold text-right">Rate</th>
                                                    <th className="py-2 px-3 font-semibold text-right">In Band</th>
                                                    <th className="py-2 pl-3 font-semibold text-right">Tax</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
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
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm text-left border-collapse">
                                                <thead>
                                                    <tr className="border-b border-gray-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                                                        <th className="py-2 pr-3 font-semibold">Entity Structure</th>
                                                        <th className="py-2 px-3 font-semibold text-right">Annual Normal Tax</th>
                                                        <th className="py-2 pl-3 font-semibold text-right">Effective Rate</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                                                    <tr>
                                                        <td className="py-2.5 pr-3 font-medium">Sole Proprietor / Individual</td>
                                                        <td className="py-2.5 px-3 text-right font-mono">{formatZarExact(result.entityComparison.individualTax)}</td>
                                                        <td className="py-2.5 pl-3 text-right font-mono">
                                                            {result.estimatedTaxableIncome > 0
                                                                ? `${((result.entityComparison.individualTax / result.estimatedTaxableIncome) * 100).toFixed(1)}%`
                                                                : '0.0%'}
                                                        </td>
                                                    </tr>
                                                    <tr className="bg-emerald-50/50 dark:bg-emerald-950/20 font-semibold">
                                                        <td className="py-2.5 pr-3 text-emerald-800 dark:text-emerald-300">
                                                            Small Business Corporation (SBC Sec 12E)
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
                                                        <td className="py-2.5 pr-3 font-medium">Standard Company (27% Flat CIT)</td>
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
                                                per year vs. a standard 27% Pty Ltd.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}