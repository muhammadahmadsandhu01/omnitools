'use client';

import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
    Globe,
    Search,
    Calculator,
    ArrowLeftRight,
    Plus,
    Trash2,
    Download,
    Copy,
    Check,
    Printer,
    RotateCcw,
    ChevronDown,
    ChevronUp,
    Building2,
    ShieldCheck,
    AlertTriangle,
    ExternalLink,
    Scale,
    SlidersHorizontal,
    Clock,
    Info,
} from 'lucide-react';
import {
    ISO_COUNTRIES,
    ISO_COUNTRY_COUNT,
    POPULAR_ISO_CODES,
    getIsoCountryByCode,
    searchIsoCountries,
    type IsoCountryEntry,
    type IsoRegion,
} from '@/lib/isoCountries';
import {
    calculateCustomSalary,
    compareCustomSalaries,
    buildCustomSalaryCsv,
    formatCurrencyValue,
    DEFAULT_PROGRESSIVE_BRACKETS,
    PAY_FREQUENCY_LABELS,
    type CalculationMode,
    type CustomDeductionItem,
    type CustomSalaryInput,
    type CustomTaxBracket,
    type DeductionValueType,
    type PayFrequency,
    type TaxModel,
} from '@/lib/takeHomePayEngine';
import { CONTACT_EMAIL } from '@/config/site';

const REGIONS: Array<IsoRegion | 'ALL'> = [
    'ALL',
    'Asia',
    'Europe',
    'Americas',
    'Africa',
    'Oceania',
];

const DEFAULT_COUNTRY = getIsoCountryByCode('TR') || ISO_COUNTRIES[0];

const INITIAL_DEDUCTIONS: CustomDeductionItem[] = [
    {
        id: 'ded-pension',
        label: 'Pension / Retirement',
        value: 5,
        type: 'percent',
        category: 'pre-tax',
    },
];

function parseNumericInput(raw: string): number {
    const cleaned = raw.replace(/,/g, '').trim();
    if (cleaned === '' || cleaned === '-') return 0;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
}

function getHeroKpiFontClass(formatted: string): string {
    const len = formatted.length;
    if (len <= 11) return 'text-2xl sm:text-3xl';
    if (len <= 15) return 'text-xl sm:text-2xl';
    if (len <= 19) return 'text-lg sm:text-xl';
    return 'text-base sm:text-lg';
}

function getSubKpiFontClass(formatted: string): string {
    const len = formatted.length;
    if (len <= 13) return 'text-lg sm:text-xl';
    if (len <= 17) return 'text-base sm:text-lg';
    return 'text-sm sm:text-base';
}

export default function TakeHomePayCalculator() {
    // Country & Currency State
    const [selectedCode, setSelectedCode] = useState<string>(DEFAULT_COUNTRY.code);
    const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const [regionFilter, setRegionFilter] = useState<IsoRegion | 'ALL'>('ALL');
    const [customCurrencyOverride, setCustomCurrencyOverride] = useState(false);
    const [overrideCurrencyCode, setOverrideCurrencyCode] = useState('USD');
    const [overrideCurrencySymbol, setOverrideCurrencySymbol] = useState('$');

    const selectedCountry: IsoCountryEntry = useMemo(
        () => getIsoCountryByCode(selectedCode) || DEFAULT_COUNTRY,
        [selectedCode]
    );

    const activeCurrency = customCurrencyOverride
        ? overrideCurrencyCode.trim().toUpperCase() || selectedCountry.currency
        : selectedCountry.currency;
    const activeSymbol = customCurrencyOverride
        ? overrideCurrencySymbol.trim() || selectedCountry.symbol
        : selectedCountry.symbol;

    // Core Salary State
    const [mode, setMode] = useState<CalculationMode>('gross-to-net');
    const [amountInput, setAmountInput] = useState<string>('5000');
    const [frequency, setFrequency] = useState<PayFrequency>('monthly');

    // Tax Configuration State
    const [taxModel, setTaxModel] = useState<TaxModel>('flat');
    const [flatTaxRateInput, setFlatTaxRateInput] = useState<string>('20');
    const [progressiveBrackets, setProgressiveBrackets] = useState<CustomTaxBracket[]>(
        DEFAULT_PROGRESSIVE_BRACKETS
    );
    const [taxFreeAllowanceInput, setTaxFreeAllowanceInput] = useState<string>('0');
    const [annualTaxRebateInput, setAnnualTaxRebateInput] = useState<string>('0');

    // Social Security & Custom Deductions
    const [employeeSocialRateInput, setEmployeeSocialRateInput] = useState<string>('8');
    const [employeeSocialCapInput, setEmployeeSocialCapInput] = useState<string>('');
    const [deductions, setDeductions] = useState<CustomDeductionItem[]>(INITIAL_DEDUCTIONS);

    // Advanced Schedule, PTO, Bonus & Overtime
    const [showScheduleDrawer, setShowScheduleDrawer] = useState(false);
    const [hoursPerWeekInput, setHoursPerWeekInput] = useState<string>(
        String(DEFAULT_COUNTRY.defaultHoursPerWeek)
    );
    const [daysPerWeekInput, setDaysPerWeekInput] = useState<string>('5');
    const [holidaysPerYearInput, setHolidaysPerYearInput] = useState<string>('10');
    const [vacationDaysPerYearInput, setVacationDaysPerYearInput] = useState<string>('15');
    const [adjustForTimeOff, setAdjustForTimeOff] = useState<boolean>(false);
    const [annualBonusInput, setAnnualBonusInput] = useState<string>('0');
    const [extraPayMonthsInput, setExtraPayMonthsInput] = useState<string>('0');
    const [overtimeHoursInput, setOvertimeHoursInput] = useState<string>('0');
    const [overtimeMultiplierInput, setOvertimeMultiplierInput] = useState<string>('1.5');

    // Employer Cost (CTC) Drawer
    const [showEmployerDrawer, setShowEmployerDrawer] = useState(false);
    const [employerSocialRateInput, setEmployerSocialRateInput] = useState<string>('12');
    const [employerSocialCapInput, setEmployerSocialCapInput] = useState<string>('');
    const [employerPensionRateInput, setEmployerPensionRateInput] = useState<string>('3');
    const [employerFixedBenefitsInput, setEmployerFixedBenefitsInput] = useState<string>('0');

    // Offer A vs Offer B Side-by-Side Comparison
    const [compareEnabled, setCompareEnabled] = useState(false);
    const [offerBLabel, setOfferBLabel] = useState('Offer B (Alternative)');
    const [offerBAmountInput, setOfferBAmountInput] = useState('5800');
    const [offerBTaxRateInput, setOfferBTaxRateInput] = useState('24');
    const [offerBSocialRateInput, setOfferBSocialRateInput] = useState('8');
    const [offerBBonusInput, setOfferBBonusInput] = useState('3000');

    // UI Utility State
    const [copied, setCopied] = useState(false);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        function handleOutsideClick(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setCountryDropdownOpen(false);
            }
        }
        if (countryDropdownOpen) {
            document.addEventListener('mousedown', handleOutsideClick);
        }
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [countryDropdownOpen]);

    const filteredCountries = useMemo(
        () => searchIsoCountries(countrySearch, regionFilter),
        [countrySearch, regionFilter]
    );

    const handleSelectCountry = useCallback((country: IsoCountryEntry) => {
        setSelectedCode(country.code);
        setHoursPerWeekInput(String(country.defaultHoursPerWeek));
        setCountryDropdownOpen(false);
        setCountrySearch('');
    }, []);

    // Build Offer A Engine Input
    const engineInput: CustomSalaryInput = useMemo(
        () => ({
            countryCode: selectedCountry.code,
            countryName: selectedCountry.name,
            currency: activeCurrency,
            symbol: activeSymbol,
            mode,
            amount: parseNumericInput(amountInput),
            frequency,
            hoursPerWeek: parseNumericInput(hoursPerWeekInput) || 40,
            daysPerWeek: parseNumericInput(daysPerWeekInput) || 5,
            holidaysPerYear: parseNumericInput(holidaysPerYearInput),
            vacationDaysPerYear: parseNumericInput(vacationDaysPerYearInput),
            adjustForTimeOff,
            annualBonus: parseNumericInput(annualBonusInput),
            extraPayMonths: parseNumericInput(extraPayMonthsInput),
            overtimeHoursPerWeek: parseNumericInput(overtimeHoursInput),
            overtimeMultiplier: parseNumericInput(overtimeMultiplierInput) || 1.5,
            taxModel,
            flatTaxRate: parseNumericInput(flatTaxRateInput),
            progressiveBrackets,
            taxFreeAllowance: parseNumericInput(taxFreeAllowanceInput),
            annualTaxRebate: parseNumericInput(annualTaxRebateInput),
            employeeSocialRate: parseNumericInput(employeeSocialRateInput),
            employeeSocialCap: employeeSocialCapInput.trim()
                ? parseNumericInput(employeeSocialCapInput)
                : null,
            deductions,
            employerSocialRate: parseNumericInput(employerSocialRateInput),
            employerSocialCap: employerSocialCapInput.trim()
                ? parseNumericInput(employerSocialCapInput)
                : null,
            employerPensionRate: parseNumericInput(employerPensionRateInput),
            employerFixedBenefitsAnnual: parseNumericInput(employerFixedBenefitsInput),
        }),
        [
            selectedCountry,
            activeCurrency,
            activeSymbol,
            mode,
            amountInput,
            frequency,
            hoursPerWeekInput,
            daysPerWeekInput,
            holidaysPerYearInput,
            vacationDaysPerYearInput,
            adjustForTimeOff,
            annualBonusInput,
            extraPayMonthsInput,
            overtimeHoursInput,
            overtimeMultiplierInput,
            taxModel,
            flatTaxRateInput,
            progressiveBrackets,
            taxFreeAllowanceInput,
            annualTaxRebateInput,
            employeeSocialRateInput,
            employeeSocialCapInput,
            deductions,
            employerSocialRateInput,
            employerSocialCapInput,
            employerPensionRateInput,
            employerFixedBenefitsInput,
        ]
    );

    const result = useMemo(() => calculateCustomSalary(engineInput), [engineInput]);

    // Offer B Result & Comparison
    const offerBResult = useMemo(() => {
        if (!compareEnabled) return null;
        return calculateCustomSalary({
            ...engineInput,
            mode: 'gross-to-net',
            amount: parseNumericInput(offerBAmountInput),
            taxModel: 'flat',
            flatTaxRate: parseNumericInput(offerBTaxRateInput),
            employeeSocialRate: parseNumericInput(offerBSocialRateInput),
            annualBonus: parseNumericInput(offerBBonusInput),
        });
    }, [
        compareEnabled,
        engineInput,
        offerBAmountInput,
        offerBTaxRateInput,
        offerBSocialRateInput,
        offerBBonusInput,
    ]);

    const comparisonDelta = useMemo(() => {
        if (!offerBResult) return null;
        return compareCustomSalaries(result, offerBResult);
    }, [result, offerBResult]);

    // Visual Breakdown Bar Percentages
    const barShares = useMemo(() => {
        const gross = result.annualTotalGross;
        if (gross <= 0) {
            return { net: 0, tax: 0, social: 0, other: 0 };
        }
        const net = (result.annualNet / gross) * 100;
        const tax = (result.annualIncomeTax / gross) * 100;
        const social = (result.annualEmployeeSocial / gross) * 100;
        const other = ((result.annualPreTaxDeductions + result.annualPostTaxDeductions) / gross) * 100;
        return { net, tax, social, other };
    }, [result]);

    // Bracket Handlers
    const addBracket = () => {
        const last = progressiveBrackets[progressiveBrackets.length - 1];
        const nextMin = last?.max ?? (last ? last.min + 50000 : 0);
        setProgressiveBrackets((prev) => [
            ...prev.map((b, idx) =>
                idx === prev.length - 1 && b.max === null ? { ...b, max: nextMin } : b
            ),
            {
                id: `slab-${Date.now()}`,
                min: nextMin,
                max: null,
                rate: Math.min(50, (last?.rate ?? 10) + 5),
            },
        ]);
    };

    const updateBracket = (id: string, field: 'min' | 'max' | 'rate', rawValue: string) => {
        setProgressiveBrackets((prev) =>
            prev.map((b) => {
                if (b.id !== id) return b;
                if (field === 'max') {
                    return { ...b, max: rawValue.trim() === '' ? null : parseNumericInput(rawValue) };
                }
                return { ...b, [field]: parseNumericInput(rawValue) };
            })
        );
    };

    const removeBracket = (id: string) => {
        setProgressiveBrackets((prev) => (prev.length > 1 ? prev.filter((b) => b.id !== id) : prev));
    };

    // Deduction Handlers
    const addDeduction = () => {
        setDeductions((prev) => [
            ...prev,
            {
                id: `ded-${Date.now()}`,
                label: 'Health Insurance',
                value: 100,
                type: 'fixed-monthly',
                category: 'pre-tax',
            },
        ]);
    };

    const updateDeduction = (
        id: string,
        patch: Partial<Pick<CustomDeductionItem, 'label' | 'value' | 'type' | 'category'>>
    ) => {
        setDeductions((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    };

    const removeDeduction = (id: string) => {
        setDeductions((prev) => prev.filter((d) => d.id !== id));
    };

    // Export & Utility Actions
    const handleDownloadCsv = () => {
        const csv = buildCustomSalaryCsv(result);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kivarotools-take-home-pay-${selectedCountry.code.toLowerCase()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleCopySummary = async () => {
        const text = [
            `KivaroTools Take-Home Pay Summary — ${selectedCountry.name} (${selectedCountry.code})`,
            `Mode: ${mode === 'gross-to-net' ? 'Gross to Net' : 'Reverse Net to Gross'} | Currency: ${activeCurrency}`,
            `Annual Gross: ${formatCurrencyValue(result.annualTotalGross, activeSymbol)}`,
            `Annual Income Tax: ${formatCurrencyValue(result.annualIncomeTax, activeSymbol)} (${result.effectiveTaxRate.toFixed(2)}% eff.)`,
            `Annual Employee Social: ${formatCurrencyValue(result.annualEmployeeSocial, activeSymbol)}`,
            `Annual Net Take-Home: ${formatCurrencyValue(result.annualNet, activeSymbol)} (${formatCurrencyValue(result.netByPeriod.monthly, activeSymbol)}/mo)`,
            `Total Employer Cost (CTC): ${formatCurrencyValue(result.annualEmployerCost, activeSymbol)} (+${result.employerBurdenPercent.toFixed(2)}%)`,
        ].join('\n');
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Ignore clipboard errors in restricted contexts
        }
    };

    const handlePrintSummary = () => {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;

        const escapeHtml = (value: string) =>
            value
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');

        const printedDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });

        const periodDefs: Array<{ key: keyof typeof result.netByPeriod; label: string }> = [
            { key: 'hourly', label: 'Hourly' },
            { key: 'daily', label: 'Daily' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'biweekly', label: 'Bi-Weekly (26)' },
            { key: 'semimonthly', label: 'Semi-Mo (24)' },
            { key: 'monthly', label: 'Monthly (12)' },
            { key: 'quarterly', label: 'Quarterly (4)' },
            { key: 'annual', label: 'Annual' },
        ];

        const periodRowsHtml = periodDefs
            .filter(({ key }) => typeof result.netByPeriod[key] === 'number')
            .map(({ key, label }) => {
                const grossVal = result.grossByPeriod[key] ?? 0;
                const netVal = result.netByPeriod[key] ?? 0;
                const adjVal = result.adjustedNetByPeriod?.[key] ?? netVal;
                return `
                  <tr>
                    <td class="label-col">${escapeHtml(label)}</td>
                    <td class="num">${escapeHtml(formatCurrencyValue(grossVal, activeSymbol))}</td>
                    <td class="num net">${escapeHtml(formatCurrencyValue(netVal, activeSymbol))}</td>
                    <td class="num">${escapeHtml(formatCurrencyValue(adjVal, activeSymbol))}</td>
                  </tr>`;
            })
            .join('');

        const modeLabel = mode === 'gross-to-net' ? 'Gross to Net' : 'Reverse Net to Gross';
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Take-Home Pay Summary — ${escapeHtml(selectedCountry.name)} — KivaroTools</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #1d4ed8;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #1d4ed8; }
    h1 { margin: 4px 0 2px; font-size: 20px; font-weight: 800; color: #0f172a; }
    .subtitle { font-size: 11px; color: #475569; margin: 0; }
    .meta { text-align: right; font-size: 11px; color: #475569; }
    .meta strong { color: #0f172a; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .kpi.highlight { border-color: #93c5fd; background: #eff6ff; }
    .kpi-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; }
    .kpi-value { font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 3px; font-variant-numeric: tabular-nums; }
    .kpi.highlight .kpi-value { color: #1d4ed8; }
    .kpi-sub { font-size: 10px; color: #475569; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: #334155; margin: 0 0 8px; }
    .bar { display: flex; height: 14px; border-radius: 7px; overflow: hidden; background: #e2e8f0; margin-bottom: 6px; }
    .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11px; color: #334155; margin-bottom: 16px; }
    .dot { display: inline-block; width: 8px; height: 8px; border-radius: 999px; margin-right: 5px; vertical-align: middle; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 11.5px; }
    thead th { text-align: left; padding: 8px; border-bottom: 2px solid #cbd5e1; background: #f8fafc; font-size: 10.5px; text-transform: uppercase; color: #475569; }
    thead th.num, tbody td.num { text-align: right; font-variant-numeric: tabular-nums; }
    tbody td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; }
    td.label-col { font-weight: 600; color: #0f172a; }
    td.net { font-weight: 800; color: #047857; }
    .summary-box {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #f8fafc;
      margin-bottom: 16px;
      font-size: 11px;
    }
    .summary-item span { display: block; color: #64748b; font-size: 10px; }
    .summary-item strong { color: #0f172a; font-size: 12.5px; font-variant-numeric: tabular-nums; }
    .footer { border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; gap: 16px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">KivaroTools &middot; Take-Home Pay Summary</div>
      <h1>${escapeHtml(selectedCountry.name)} (${escapeHtml(selectedCountry.code)})</h1>
      <p class="subtitle">Mode: ${escapeHtml(modeLabel)} &middot; Currency: ${escapeHtml(activeCurrency)}</p>
    </div>
    <div class="meta">
      <div>Generated: <strong>${escapeHtml(printedDate)}</strong></div>
      <div>Source: <strong>kivarotools.com</strong></div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-label">Annual Gross</div>
      <div class="kpi-value">${escapeHtml(formatCurrencyValue(result.annualTotalGross, activeSymbol))}</div>
      <div class="kpi-sub">${escapeHtml(formatCurrencyValue(result.grossByPeriod.monthly, activeSymbol))} / mo</div>
    </div>
    <div class="kpi highlight">
      <div class="kpi-label">Annual Net Take-Home</div>
      <div class="kpi-value">${escapeHtml(formatCurrencyValue(result.annualNet, activeSymbol))}</div>
      <div class="kpi-sub">${escapeHtml(formatCurrencyValue(result.netByPeriod.monthly, activeSymbol))} / mo (${result.netRetentionPercent.toFixed(1)}%)</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Deductions</div>
      <div class="kpi-value">${escapeHtml(formatCurrencyValue(result.annualTotalDeductions, activeSymbol))}</div>
      <div class="kpi-sub">Tax ${result.effectiveTaxRate.toFixed(1)}% eff. &middot; Marginal ${result.marginalTaxRate.toFixed(1)}%</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Employer Cost</div>
      <div class="kpi-value">${escapeHtml(formatCurrencyValue(result.annualEmployerCost, activeSymbol))}</div>
      <div class="kpi-sub">+${result.employerBurdenPercent.toFixed(2)}% employer burden</div>
    </div>
  </div>

  <h2 class="section-title">Gross Allocation Breakdown</h2>
  <div class="bar">
    <div style="width:${barShares.net.toFixed(2)}%;background:#10b981"></div>
    <div style="width:${barShares.tax.toFixed(2)}%;background:#f43f5e"></div>
    <div style="width:${barShares.social.toFixed(2)}%;background:#f59e0b"></div>
    <div style="width:${barShares.other.toFixed(2)}%;background:#6366f1"></div>
  </div>
  <div class="legend">
    <span><i class="dot" style="background:#10b981"></i>Net Pay: <strong>${escapeHtml(formatCurrencyValue(result.annualNet, activeSymbol))}</strong> (${barShares.net.toFixed(1)}%)</span>
    <span><i class="dot" style="background:#f43f5e"></i>Income Tax: <strong>${escapeHtml(formatCurrencyValue(result.annualIncomeTax, activeSymbol))}</strong> (${barShares.tax.toFixed(1)}%)</span>
    <span><i class="dot" style="background:#f59e0b"></i>Employee Social: <strong>${escapeHtml(formatCurrencyValue(result.annualEmployeeSocial, activeSymbol))}</strong> (${barShares.social.toFixed(1)}%)</span>
    <span><i class="dot" style="background:#6366f1"></i>Custom Deductions: <strong>${escapeHtml(formatCurrencyValue(result.annualPreTaxDeductions + result.annualPostTaxDeductions, activeSymbol))}</strong> (${barShares.other.toFixed(1)}%)</span>
  </div>

  <h2 class="section-title">Pay-Period Breakdown</h2>
  <table>
    <thead>
      <tr>
        <th>Pay Period</th>
        <th class="num">Gross Pay</th>
        <th class="num">Net Take-Home</th>
        <th class="num">Time-Off Adjusted Net</th>
      </tr>
    </thead>
    <tbody>
      ${periodRowsHtml}
    </tbody>
  </table>

  <div class="summary-box">
    <div class="summary-item">
      <span>Effective Tax Rate</span>
      <strong>${result.effectiveTaxRate.toFixed(2)}%</strong>
    </div>
    <div class="summary-item">
      <span>Marginal Tax Rate</span>
      <strong>${result.marginalTaxRate.toFixed(2)}%</strong>
    </div>
    <div class="summary-item">
      <span>Net Retention Rate</span>
      <strong>${result.netRetentionPercent.toFixed(2)}%</strong>
    </div>
  </div>

  <div class="footer">
    <div>Estimate for personal budgeting &amp; compensation planning only; not formal tax or legal advice.</div>
    <div>https://kivarotools.com/finance/take-home-pay-calculator</div>
  </div>
</body>
</html>`;

        const iframe = document.createElement('iframe');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.visibility = 'hidden';
        document.body.appendChild(iframe);

        const cleanup = () => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        };

        const printDoc = iframe.contentWindow?.document;
        if (!printDoc || !iframe.contentWindow) {
            cleanup();
            window.print();
            return;
        }

        printDoc.open();
        printDoc.write(html);
        printDoc.close();

        const frameWindow = iframe.contentWindow;
        let cleanedUp = false;
        const safeCleanup = () => {
            if (cleanedUp) return;
            cleanedUp = true;
            cleanup();
        };
        frameWindow.onafterprint = safeCleanup;

        setTimeout(() => {
            try {
                frameWindow.focus();
                frameWindow.print();
            } catch {
                window.print();
            }
            setTimeout(safeCleanup, 60000);
        }, 150);
    };

    const handleReset = () => {
        setMode('gross-to-net');
        setAmountInput('5000');
        setFrequency('monthly');
        setTaxModel('flat');
        setFlatTaxRateInput('20');
        setProgressiveBrackets(DEFAULT_PROGRESSIVE_BRACKETS);
        setTaxFreeAllowanceInput('0');
        setAnnualTaxRebateInput('0');
        setEmployeeSocialRateInput('8');
        setEmployeeSocialCapInput('');
        setDeductions(INITIAL_DEDUCTIONS);
        setHoursPerWeekInput(String(selectedCountry.defaultHoursPerWeek));
        setDaysPerWeekInput('5');
        setHolidaysPerYearInput('10');
        setVacationDaysPerYearInput('15');
        setAdjustForTimeOff(false);
        setAnnualBonusInput('0');
        setExtraPayMonthsInput('0');
        setOvertimeHoursInput('0');
        setOvertimeMultiplierInput('1.5');
        setEmployerSocialRateInput('12');
        setEmployerSocialCapInput('');
        setEmployerPensionRateInput('3');
        setEmployerFixedBenefitsInput('0');
        setCustomCurrencyOverride(false);
    };

    return (
        <div className="space-y-6">
            {/* Top Status & Trust Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                        <Globe className="h-3.5 w-3.5" />
                        All {ISO_COUNTRY_COUNT} ISO 3166-1 Countries
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        100% Browser-Local • Zero Upload
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        <Info className="h-3.5 w-3.5" />
                        User-Defined Custom Estimate
                    </span>
                </div>
                <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                </button>
            </div>

            {/* ISO Country Selector + Mode Switcher */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
                    {/* Searchable ISO Country Dropdown */}
                    <div className="relative lg:col-span-6" ref={dropdownRef}>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                            Select Any ISO-Registered Country / Territory ({ISO_COUNTRY_COUNT})
                        </label>
                        <button
                            type="button"
                            onClick={() => setCountryDropdownOpen((open) => !open)}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm font-semibold text-slate-900 transition hover:border-blue-500 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            aria-expanded={countryDropdownOpen}
                        >
                            <span className="flex items-center gap-2.5 truncate">
                                <span className="text-lg leading-none" aria-hidden="true">
                                    {selectedCountry.flag}
                                </span>
                                <span className="truncate">{selectedCountry.name}</span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                    {selectedCountry.code} • {activeCurrency} ({activeSymbol})
                                </span>
                            </span>
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                        </button>

                        {countryDropdownOpen && (
                            <div className="absolute left-0 right-0 z-30 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                                <div className="relative mb-2.5">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={countrySearch}
                                        onChange={(e) => setCountrySearch(e.target.value)}
                                        placeholder="Search country, ISO code (TR, NP, VA), or currency (TRY, EUR)..."
                                        className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        autoFocus
                                    />
                                </div>

                                {/* Region Pills */}
                                <div className="mb-2 flex flex-wrap gap-1.5">
                                    {REGIONS.map((reg) => (
                                        <button
                                            key={reg}
                                            type="button"
                                            onClick={() => setRegionFilter(reg)}
                                            className={`rounded-lg px-2 py-1 text-xs font-medium transition ${regionFilter === reg
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                        >
                                            {reg === 'ALL' ? 'All Regions' : reg}
                                        </button>
                                    ))}
                                </div>

                                {/* Country List */}
                                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredCountries.length === 0 ? (
                                        <p className="py-6 text-center text-xs text-slate-500">
                                            No ISO country matched &ldquo;{countrySearch}&rdquo;.
                                        </p>
                                    ) : (
                                        filteredCountries.map((c) => (
                                            <button
                                                key={c.code}
                                                type="button"
                                                onClick={() => handleSelectCountry(c)}
                                                className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-sm transition hover:bg-blue-50 dark:hover:bg-slate-800 ${c.code === selectedCode
                                                    ? 'bg-blue-50/80 font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                    : 'text-slate-800 dark:text-slate-200'
                                                    }`}
                                            >
                                                <span className="flex items-center gap-2 truncate">
                                                    <span>{c.flag}</span>
                                                    <span className="truncate">{c.name}</span>
                                                </span>
                                                <span className="ml-2 shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                                                    {c.code} • {c.currency}
                                                </span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Calculation Mode Toggle */}
                    <div className="lg:col-span-6">
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                            Calculation Mode
                        </label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <button
                                type="button"
                                onClick={() => setMode('gross-to-net')}
                                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${mode === 'gross-to-net'
                                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                    }`}
                            >
                                <Calculator className="h-4 w-4 shrink-0" />
                                Gross → Net
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode('net-to-gross')}
                                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${mode === 'net-to-gross'
                                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                    }`}
                            >
                                <ArrowLeftRight className="h-4 w-4 shrink-0" />
                                Net → Gross
                            </button>
                            <button
                                type="button"
                                onClick={() => setCompareEnabled((v) => !v)}
                                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${compareEnabled
                                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                    }`}
                            >
                                <Scale className="h-4 w-4 shrink-0" />
                                Compare A/B
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Popular ISO Picks + Remote Currency Override */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick select:</span>
                        {POPULAR_ISO_CODES.map((code) => {
                            const c = getIsoCountryByCode(code);
                            if (!c) return null;
                            return (
                                <button
                                    key={c.code}
                                    type="button"
                                    onClick={() => handleSelectCountry(c)}
                                    className={`rounded-lg px-2 py-1 text-xs font-medium transition ${selectedCode === c.code
                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {c.flag} {c.code}
                                </button>
                            );
                        })}
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                        <input
                            type="checkbox"
                            checked={customCurrencyOverride}
                            onChange={(e) => setCustomCurrencyOverride(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Paid in a different currency? (e.g. USD/EUR remote)
                    </label>
                </div>

                {customCurrencyOverride && (
                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20 sm:max-w-md">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Currency Code
                            </label>
                            <input
                                type="text"
                                maxLength={5}
                                value={overrideCurrencyCode}
                                onChange={(e) => setOverrideCurrencyCode(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                placeholder="USD"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Symbol
                            </label>
                            <input
                                type="text"
                                maxLength={5}
                                value={overrideCurrencySymbol}
                                onChange={(e) => setOverrideCurrencySymbol(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                placeholder="$"
                            />
                        </div>
                    </div>
                )}

                {/* Smart Non-Cannibalizing Link when a Statutory Country is Picked */}
                {selectedCountry.statutorySlug && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
                        <span>
                            Want pre-configured official statutory tax brackets for{' '}
                            <strong>{selectedCountry.name}</strong> instead of custom rates?
                        </span>
                        <Link
                            href={`/finance/salary-calculator/${selectedCountry.statutorySlug}`}
                            className="inline-flex items-center gap-1 font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white"
                        >
                            Open Statutory {selectedCountry.name} Calculator
                            <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                )}
            </div>

            {/* Main Two-Column Calculator Layout */}
            <div className="grid gap-6 lg:grid-cols-12">
                {/* LEFT COLUMN: Inputs & Custom Rules */}
                <div className="min-w-0 space-y-5 lg:col-span-5">
                    {/* 1. Salary & Frequency Card */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                            <Calculator className="h-4 w-4 text-blue-600" />
                            {mode === 'gross-to-net' ? '1. Gross Salary Input' : '1. Target Net Take-Home Pay'}
                        </h2>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="take-home-pay-amount"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                                >
                                    {mode === 'gross-to-net' ? 'Base Gross Amount' : 'Desired Net Amount'} ({activeSymbol})
                                </label>
                                <input
                                    id="take-home-pay-amount"
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={amountInput}
                                    onChange={(e) => setAmountInput(e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-bold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="5000"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="take-home-pay-frequency"
                                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                                >
                                    Pay Frequency
                                </label>
                                <select
                                    id="take-home-pay-frequency"
                                    value={frequency}
                                    onChange={(e) => setFrequency(e.target.value as PayFrequency)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    {(Object.keys(PAY_FREQUENCY_LABELS) as PayFrequency[]).map((freq) => (
                                        <option key={freq} value={freq}>
                                            {PAY_FREQUENCY_LABELS[freq]}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {result.warnings.length > 0 && (
                            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                    <ul className="space-y-1">
                                        {result.warnings.map((w, idx) => (
                                            <li key={idx}>{w}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 2. Income Tax Model (Flat or Custom Progressive Brackets) */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                                <SlidersHorizontal className="h-4 w-4 shrink-0 text-blue-600" />
                                2. Custom Income Tax Rules
                            </h2>
                            <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setTaxModel('flat')}
                                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${taxModel === 'flat'
                                        ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                                        : 'text-slate-600 dark:text-slate-400'
                                        }`}
                                >
                                    Flat %
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTaxModel('progressive')}
                                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${taxModel === 'progressive'
                                        ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                                        : 'text-slate-600 dark:text-slate-400'
                                        }`}
                                >
                                    Progressive Slabs
                                </button>
                            </div>
                        </div>

                        {taxModel === 'flat' ? (
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Effective / Flat Income Tax Rate (%)
                                    </label>
                                    <div className="mt-1.5 flex items-center gap-3">
                                        <input
                                            type="range"
                                            min={0}
                                            max={60}
                                            step={0.5}
                                            value={Math.min(60, Math.max(0, parseNumericInput(flatTaxRateInput)))}
                                            onChange={(e) => setFlatTaxRateInput(e.target.value)}
                                            className="w-full accent-blue-600"
                                        />
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            step="0.1"
                                            value={flatTaxRateInput}
                                            onChange={(e) => setFlatTaxRateInput(e.target.value)}
                                            className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                <div className="grid grid-cols-12 gap-1.5 text-[11px] font-semibold uppercase text-slate-500">
                                    <span className="col-span-4">Min ({activeSymbol})</span>
                                    <span className="col-span-4">Max (blank = ∞)</span>
                                    <span className="col-span-3">Rate %</span>
                                    <span className="col-span-1" />
                                </div>
                                {progressiveBrackets.map((b) => (
                                    <div key={b.id} className="grid grid-cols-12 items-center gap-1.5">
                                        <input
                                            type="number"
                                            min={0}
                                            value={b.min}
                                            onChange={(e) => updateBracket(b.id, 'min', e.target.value)}
                                            className="col-span-4 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                        <input
                                            type="number"
                                            min={0}
                                            value={b.max === null ? '' : b.max}
                                            placeholder="∞"
                                            onChange={(e) => updateBracket(b.id, 'max', e.target.value)}
                                            className="col-span-4 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            step="0.5"
                                            value={b.rate}
                                            onChange={(e) => updateBracket(b.id, 'rate', e.target.value)}
                                            className="col-span-3 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeBracket(b.id)}
                                            disabled={progressiveBrackets.length <= 1}
                                            aria-label="Remove tax bracket"
                                            className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500 disabled:opacity-30"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={addBracket}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                >
                                    <Plus className="h-3.5 w-3.5" /> Add Tax Bracket
                                </button>
                            </div>
                        )}

                        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:grid-cols-2">
                            <div className="flex flex-col justify-between">
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Annual Tax-Free Allowance
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={taxFreeAllowanceInput}
                                    onChange={(e) => setTaxFreeAllowanceInput(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                            <div className="flex flex-col justify-between">
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Annual Tax Rebate / Credit
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={annualTaxRebateInput}
                                    onChange={(e) => setAnnualTaxRebateInput(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 3. Social Security & Custom Deductions */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
                            3. Social Security & Custom Deductions
                        </h2>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Employee Social / Payroll (%)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.1"
                                    value={employeeSocialRateInput}
                                    onChange={(e) => setEmployeeSocialRateInput(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Annual Wage Cap (optional)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    placeholder="Uncapped"
                                    value={employeeSocialCapInput}
                                    onChange={(e) => setEmployeeSocialCapInput(e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                        </div>

                        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Custom Pre-Tax / Post-Tax Deductions
                                </span>
                                <button
                                    type="button"
                                    onClick={addDeduction}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                >
                                    <Plus className="h-3.5 w-3.5" /> Add Item
                                </button>
                            </div>

                            {deductions.map((ded) => (
                                <div
                                    key={ded.id}
                                    className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                                >
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={ded.label}
                                            onChange={(e) => updateDeduction(ded.id, { label: e.target.value })}
                                            placeholder="Deduction name (e.g. Pension, Health)"
                                            aria-label="Deduction label"
                                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeDeduction(ded.id)}
                                            aria-label="Remove deduction"
                                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-rose-950/40"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <input
                                            type="number"
                                            min={0}
                                            step="any"
                                            value={ded.value}
                                            onChange={(e) =>
                                                updateDeduction(ded.id, { value: parseNumericInput(e.target.value) })
                                            }
                                            aria-label="Deduction amount"
                                            className="min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                        />
                                        <select
                                            value={ded.type}
                                            onChange={(e) =>
                                                updateDeduction(ded.id, { type: e.target.value as DeductionValueType })
                                            }
                                            aria-label="Deduction type"
                                            className="min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                        >
                                            <option value="percent">% Gross</option>
                                            <option value="fixed-monthly">/ Month</option>
                                            <option value="fixed-annual">/ Year</option>
                                        </select>
                                        <select
                                            value={ded.category}
                                            onChange={(e) =>
                                                updateDeduction(ded.id, {
                                                    category: e.target.value as 'pre-tax' | 'post-tax',
                                                })
                                            }
                                            aria-label="Tax treatment"
                                            className="min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                        >
                                            <option value="pre-tax">Pre-Tax</option>
                                            <option value="post-tax">Post-Tax</option>
                                        </select>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 4. Collapsible Work Schedule, PTO, Bonus & Overtime */}
                    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <button
                            type="button"
                            onClick={() => setShowScheduleDrawer((v) => !v)}
                            className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white"
                        >
                            <span className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-blue-600" />
                                Work Schedule, PTO, Overtime & 13th-Month Bonus
                            </span>
                            {showScheduleDrawer ? (
                                <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                        </button>
                        {showScheduleDrawer && (
                            <div className="space-y-3 border-t border-slate-100 p-5 pt-4 dark:border-slate-800">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Hours / Week
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={168}
                                            value={hoursPerWeekInput}
                                            onChange={(e) => setHoursPerWeekInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Days / Week
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={7}
                                            value={daysPerWeekInput}
                                            onChange={(e) => setDaysPerWeekInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Holidays / Year
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={holidaysPerYearInput}
                                            onChange={(e) => setHolidaysPerYearInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Vacation Days / Year
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={vacationDaysPerYearInput}
                                            onChange={(e) => setVacationDaysPerYearInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                </div>

                                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                                    <input
                                        type="checkbox"
                                        checked={adjustForTimeOff}
                                        onChange={(e) => setAdjustForTimeOff(e.target.checked)}
                                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                                    />
                                    Deduct unpaid holidays/vacation when annualizing hourly/daily pay
                                </label>

                                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Annual Cash Bonus ({activeSymbol})
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={annualBonusInput}
                                            onChange={(e) => setAnnualBonusInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Extra Pay Months (e.g. 13th)
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={6}
                                            step="0.5"
                                            value={extraPayMonthsInput}
                                            onChange={(e) => setExtraPayMonthsInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Overtime Hours / Week
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={60}
                                            value={overtimeHoursInput}
                                            onChange={(e) => setOvertimeHoursInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            Overtime Multiplier (x)
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={5}
                                            step="0.25"
                                            value={overtimeMultiplierInput}
                                            onChange={(e) => setOvertimeMultiplierInput(e.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 5. Collapsible Employer Payroll Cost (CTC) */}
                    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <button
                            type="button"
                            onClick={() => setShowEmployerDrawer((v) => !v)}
                            className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white"
                        >
                            <span className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-blue-600" />
                                Employer Payroll Cost (Cost-to-Company / CTC)
                            </span>
                            {showEmployerDrawer ? (
                                <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                        </button>
                        {showEmployerDrawer && (
                            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 pt-4 dark:border-slate-800">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Employer Social Tax (%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        step="0.1"
                                        value={employerSocialRateInput}
                                        onChange={(e) => setEmployerSocialRateInput(e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Employer Social Cap
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        placeholder="Uncapped"
                                        value={employerSocialCapInput}
                                        onChange={(e) => setEmployerSocialCapInput(e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Employer Pension Match (%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        step="0.1"
                                        value={employerPensionRateInput}
                                        onChange={(e) => setEmployerPensionRateInput(e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Fixed Annual Benefits ({activeSymbol})
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={employerFixedBenefitsInput}
                                        onChange={(e) => setEmployerFixedBenefitsInput(e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT COLUMN: Live Results Dashboard */}
                <div className="min-w-0 space-y-5 lg:col-span-7">
                    {/* Hero KPI Grid */}
                    {(() => {
                        const monthlyNetStr = formatCurrencyValue(result.netByPeriod.monthly, activeSymbol);
                        const annualGrossStr = formatCurrencyValue(result.annualTotalGross, activeSymbol);
                        const annualDedStr = formatCurrencyValue(result.annualTotalDeductions, activeSymbol);
                        const annualCtcStr = formatCurrencyValue(result.annualEmployerCost, activeSymbol);
                        return (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="min-w-0 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-slate-900 sm:p-5">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                                        Monthly Net Take-Home ({activeCurrency})
                                    </p>
                                    <p
                                        className={`mt-1.5 break-words font-extrabold leading-tight tracking-tight tabular-nums text-slate-900 dark:text-white ${getHeroKpiFontClass(
                                            monthlyNetStr
                                        )}`}
                                    >
                                        {monthlyNetStr}
                                    </p>
                                    <p className="mt-1.5 break-words text-xs text-slate-600 dark:text-slate-400">
                                        Annual Net:{' '}
                                        <strong className="tabular-nums text-slate-900 dark:text-slate-200">
                                            {formatCurrencyValue(result.annualNet, activeSymbol)}
                                        </strong>{' '}
                                        ({result.netRetentionPercent.toFixed(1)}% kept)
                                    </p>
                                </div>

                                <div className="min-w-0 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4 shadow-sm dark:border-blue-900/50 dark:from-blue-950/30 dark:to-slate-900 sm:p-5">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                                        {mode === 'net-to-gross' ? 'Required Annual Gross' : 'Total Annual Gross'}
                                    </p>
                                    <p
                                        className={`mt-1.5 break-words font-extrabold leading-tight tracking-tight tabular-nums text-slate-900 dark:text-white ${getHeroKpiFontClass(
                                            annualGrossStr
                                        )}`}
                                    >
                                        {annualGrossStr}
                                    </p>
                                    <p className="mt-1.5 break-words text-xs text-slate-600 dark:text-slate-400">
                                        Monthly Gross:{' '}
                                        <strong className="tabular-nums text-slate-900 dark:text-slate-200">
                                            {formatCurrencyValue(result.grossByPeriod.monthly, activeSymbol)}
                                        </strong>
                                    </p>
                                </div>

                                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Total Annual Deductions
                                    </p>
                                    <p
                                        className={`mt-1 break-words font-extrabold leading-tight tabular-nums text-rose-600 dark:text-rose-400 ${getSubKpiFontClass(
                                            annualDedStr
                                        )}`}
                                    >
                                        {annualDedStr}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        Effective Tax: {result.effectiveTaxRate.toFixed(2)}% • Marginal:{' '}
                                        {result.marginalTaxRate.toFixed(1)}%
                                    </p>
                                </div>

                                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Total Employer Cost (CTC)
                                    </p>
                                    <p
                                        className={`mt-1 break-words font-extrabold leading-tight tabular-nums text-slate-900 dark:text-white ${getSubKpiFontClass(
                                            annualCtcStr
                                        )}`}
                                    >
                                        {annualCtcStr}
                                    </p>
                                    <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
                                        +{result.employerBurdenPercent.toFixed(1)}% above gross (
                                        <span className="tabular-nums">
                                            {formatCurrencyValue(result.annualEmployerCost / 12, activeSymbol)}/mo
                                        </span>
                                        )
                                    </p>
                                </div>
                            </div>
                        );
                    })()}

                    {/* Stacked Pay Distribution Bar & Action Toolbar */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Paycheck Distribution ({selectedCountry.flag} {selectedCountry.name})
                            </h3>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopySummary}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" /> Copy
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadCsv}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                                >
                                    <Download className="h-3.5 w-3.5" /> Export CSV
                                </button>
                                <button
                                    type="button"
                                    onClick={handlePrintSummary}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                    <Printer className="h-3.5 w-3.5" /> Print
                                </button>
                            </div>
                        </div>

                        {/* Stacked Progress Bar */}
                        <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                                style={{ width: `${barShares.net}%` }}
                                className="bg-emerald-500 transition-all"
                                title={`Net Take-Home: ${barShares.net.toFixed(1)}%`}
                            />
                            <div
                                style={{ width: `${barShares.tax}%` }}
                                className="bg-rose-500 transition-all"
                                title={`Income Tax: ${barShares.tax.toFixed(1)}%`}
                            />
                            <div
                                style={{ width: `${barShares.social}%` }}
                                className="bg-amber-500 transition-all"
                                title={`Social Security: ${barShares.social.toFixed(1)}%`}
                            />
                            <div
                                style={{ width: `${barShares.other}%` }}
                                className="bg-indigo-500 transition-all"
                                title={`Custom Deductions: ${barShares.other.toFixed(1)}%`}
                            />
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    Net {barShares.net.toFixed(1)}%
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    Tax {barShares.tax.toFixed(1)}%
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    Social {barShares.social.toFixed(1)}%
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    Other {barShares.other.toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Multi-Period Pay Conversion Table (Unadjusted & PTO-Adjusted) */}
                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Pay Frequency Breakdown (Unadjusted vs. Holidays &amp; PTO Adjusted)
                            </h3>
                        </div>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                    <tr>
                                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Period</th>
                                        <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">Gross</th>
                                        <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">Net Pay</th>
                                        <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">PTO-Adj. Net</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {(
                                        [
                                            ['hourly', 'Hourly'],
                                            ['daily', 'Daily'],
                                            ['weekly', 'Weekly'],
                                            ['biweekly', 'Bi-Weekly (26)'],
                                            ['semimonthly', 'Semi-Mo (24)'],
                                            ['monthly', 'Monthly (12)'],
                                            ['quarterly', 'Quarterly (4)'],
                                            ['annual', 'Annual'],
                                        ] as Array<[PayFrequency, string]>
                                    ).map(([key, label]) => (
                                        <tr
                                            key={key}
                                            className={
                                                key === 'monthly' || key === 'annual'
                                                    ? 'bg-slate-50/60 font-semibold dark:bg-slate-800/30'
                                                    : ''
                                            }
                                        >
                                            <td className="whitespace-nowrap px-3 py-2.5 text-slate-700 dark:text-slate-300">
                                                {label}
                                            </td>
                                            <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                                {formatCurrencyValue(result.grossByPeriod[key], activeSymbol)}
                                            </td>
                                            <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                                                {formatCurrencyValue(result.netByPeriod[key], activeSymbol)}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                                {formatCurrencyValue(result.adjustedNetByPeriod[key], activeSymbol)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Progressive Tax Bracket Slice Breakdown */}
                    {taxModel === 'progressive' && result.bracketBreakdown.length > 0 && (
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Progressive Tax Bracket Breakdown
                                </h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs sm:text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                        <tr>
                                            <th className="px-4 py-2 font-semibold">Bracket</th>
                                            <th className="px-4 py-2 text-right font-semibold">Rate</th>
                                            <th className="px-4 py-2 text-right font-semibold">Taxable Slice</th>
                                            <th className="px-4 py-2 text-right font-semibold">Tax</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {result.bracketBreakdown.map((row) => (
                                            <tr key={row.id}>
                                                <td className="px-4 py-2 text-slate-700 dark:text-slate-300">{row.label}</td>
                                                <td className="px-4 py-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                                    {row.rate.toFixed(1)}%
                                                </td>
                                                <td className="px-4 py-2 text-right font-mono text-slate-800 dark:text-slate-200">
                                                    {formatCurrencyValue(row.taxableAmount, activeSymbol)}
                                                </td>
                                                <td className="px-4 py-2 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                                                    {formatCurrencyValue(row.taxAmount, activeSymbol)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Side-by-Side Offer A vs Offer B Comparison */}
                    {compareEnabled && offerBResult && comparisonDelta && (
                        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
                            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                                <Scale className="h-4 w-4 text-emerald-600" />
                                Side-by-Side Offer Comparison (Offer A vs. Offer B)
                            </h3>
                            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                        Offer B Label
                                    </label>
                                    <input
                                        type="text"
                                        value={offerBLabel}
                                        onChange={(e) => setOfferBLabel(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                        Offer B Gross ({PAY_FREQUENCY_LABELS[frequency]})
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={offerBAmountInput}
                                        onChange={(e) => setOfferBAmountInput(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                        Offer B Tax (%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={offerBTaxRateInput}
                                        onChange={(e) => setOfferBTaxRateInput(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                        Offer B Social (%)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={offerBSocialRateInput}
                                        onChange={(e) => setOfferBSocialRateInput(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                        Offer B Bonus / yr
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={offerBBonusInput}
                                        onChange={(e) => setOfferBBonusInput(e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs sm:text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                        <tr>
                                            <th className="px-3 py-2 font-semibold">Metric</th>
                                            <th className="px-3 py-2 text-right font-semibold">Offer A (Current)</th>
                                            <th className="px-3 py-2 text-right font-semibold">{offerBLabel}</th>
                                            <th className="px-3 py-2 text-right font-semibold">Difference (B − A)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        <tr>
                                            <td className="px-3 py-2 text-slate-700 dark:text-slate-300">Annual Gross</td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(result.annualTotalGross, activeSymbol)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(offerBResult.annualTotalGross, activeSymbol)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono font-semibold">
                                                {comparisonDelta.annualGrossDiff >= 0 ? '+' : ''}
                                                {formatCurrencyValue(comparisonDelta.annualGrossDiff, activeSymbol)}
                                            </td>
                                        </tr>
                                        <tr className="bg-emerald-50/40 font-semibold dark:bg-emerald-950/20">
                                            <td className="px-3 py-2 text-slate-900 dark:text-white">Monthly Net Pay</td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(result.netByPeriod.monthly, activeSymbol)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(offerBResult.netByPeriod.monthly, activeSymbol)}
                                            </td>
                                            <td
                                                className={`px-3 py-2 text-right font-mono ${comparisonDelta.monthlyNetDiff >= 0
                                                    ? 'text-emerald-700 dark:text-emerald-400'
                                                    : 'text-rose-600 dark:text-rose-400'
                                                    }`}
                                            >
                                                {comparisonDelta.monthlyNetDiff >= 0 ? '+' : ''}
                                                {formatCurrencyValue(comparisonDelta.monthlyNetDiff, activeSymbol)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="px-3 py-2 text-slate-700 dark:text-slate-300">Annual Net Pay</td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(result.annualNet, activeSymbol)}
                                            </td>
                                            <td className="px-3 py-2 text-right font-mono">
                                                {formatCurrencyValue(offerBResult.annualNet, activeSymbol)}
                                            </td>
                                            <td
                                                className={`px-3 py-2 text-right font-mono font-semibold ${comparisonDelta.annualNetDiff >= 0
                                                    ? 'text-emerald-700 dark:text-emerald-400'
                                                    : 'text-rose-600 dark:text-rose-400'
                                                    }`}
                                            >
                                                {comparisonDelta.annualNetDiff >= 0 ? '+' : ''}
                                                {formatCurrencyValue(comparisonDelta.annualNetDiff, activeSymbol)} (
                                                {comparisonDelta.netPercentChange >= 0 ? '+' : ''}
                                                {comparisonDelta.netPercentChange.toFixed(1)}%)
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Transparent Estimate & Compliance Notice */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                        <strong className="text-slate-800 dark:text-slate-200">
                            Estimation &amp; Privacy Notice:
                        </strong>{' '}
                        All calculations run 100% locally in your browser using your custom-entered tax rates,
                        brackets, and deductions—zero salary data is sent to any server. Results are
                        illustrative planning estimates and do not constitute licensed tax, payroll, or legal
                        advice. Need a dedicated statutory country calculator added?{' '}
                        <a
                            href={`mailto:${CONTACT_EMAIL}?subject=Statutory%20Salary%20Calculator%20Request`}
                            className="font-semibold text-blue-600 underline underline-offset-2 dark:text-blue-400"
                        >
                            Email us
                        </a>{' '}
                        or submit a request via{' '}
                        <Link
                            href="/contact"
                            className="font-semibold text-blue-600 underline underline-offset-2 dark:text-blue-400"
                        >
                            /contact
                        </Link>
                        .
                    </div>
                </div>
            </div>
        </div>
    );
}