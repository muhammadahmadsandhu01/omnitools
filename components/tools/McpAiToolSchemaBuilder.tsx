'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
    ShieldCheck,
    Sparkles,
    Plus,
    Trash2,
    Copy,
    Check,
    Download,
    Wrench,
    CheckCircle2,
    AlertTriangle,
    AlertCircle,
    Code2,
    Play,
    ClipboardPaste,
    Share2,
    RotateCcw,
    Layers,
    Cpu,
} from 'lucide-react';
import {
    AI_TOOL_PRESETS,
    auditAiToolDefinition,
    autoFixAiToolDefinition,
    createDefaultAiToolDefinition,
    decodeAiToolFromShareToken,
    encodeAiToolToShareToken,
    exportAiToolSchema,
    generateMockToolCallPayload,
    reverseImportToAiTool,
    validateToolCallPayload,
    type AiExportTargetId,
    type AiToolDefinition,
    type SchemaNodeType,
    type SchemaPropertyNode,
    type StringFormat,
} from '@/lib/mcpAiToolSchemaEngine';

const EXPORT_TARGETS: Array<{ id: AiExportTargetId; label: string }> = [
    { id: 'mcp_json', label: 'MCP Tool JSON' },
    { id: 'mcp_ts_sdk', label: 'MCP TypeScript SDK' },
    { id: 'mcp_python_fastmcp', label: 'MCP Python (FastMCP)' },
    { id: 'openai_strict', label: 'OpenAI Strict JSON' },
    { id: 'anthropic_claude', label: 'Anthropic Claude' },
    { id: 'google_gemini', label: 'Google Gemini' },
    { id: 'vercel_ai_sdk', label: 'Vercel AI SDK' },
    { id: 'zod_ts', label: 'Zod Schema (.ts)' },
    { id: 'pydantic_v2', label: 'Pydantic v2 (.py)' },
    { id: 'typescript_interface', label: 'TypeScript Interface' },
];

const NODE_TYPES: SchemaNodeType[] = ['string', 'integer', 'number', 'boolean', 'array', 'object'];
const STRING_FORMATS: StringFormat[] = ['', 'email', 'uri', 'date-time', 'date', 'uuid', 'ipv4'];

const GRADE_STYLE: Record<string, string> = {
    'A+': 'bg-emerald-600 text-white',
    A: 'bg-emerald-500 text-white',
    B: 'bg-blue-600 text-white',
    C: 'bg-amber-500 text-white',
    D: 'bg-orange-600 text-white',
    F: 'bg-rose-600 text-white',
};

export default function McpAiToolSchemaBuilder() {
    const [def, setDef] = useState<AiToolDefinition>(() => createDefaultAiToolDefinition());
    const [activeTab, setActiveTab] = useState<'builder' | 'audit' | 'validator' | 'import'>('builder');
    const [exportTarget, setExportTarget] = useState<AiExportTargetId>('mcp_json');
    const [copiedCode, setCopiedCode] = useState<boolean>(false);
    const [copiedShare, setCopiedShare] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string>('');

    // Live Tool-Call Payload Validator state
    const [payloadText, setPayloadText] = useState<string>(() =>
        generateMockToolCallPayload(createDefaultAiToolDefinition())
    );

    // 3-Way Reverse Importer state
    const [importText, setImportText] = useState<string>(
        JSON.stringify(
            {
                order_id: 'ORD-2026-8841',
                customer_email: 'buyer@example.com',
                refund_amount: 49.95,
                notify_customer: true,
                tags: ['vip', 'priority'],
            },
            null,
            2
        )
    );
    const [importError, setImportError] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const hash = window.location.hash;
        if (hash.startsWith('#tool=')) {
            const decoded = decodeAiToolFromShareToken(hash.slice(6));
            if (decoded) {
                setDef(decoded);
                setPayloadText(generateMockToolCallPayload(decoded));
                setStatusMessage('Loaded shared AI tool schema from URL.');
            }
        }
    }, []);

    const audit = useMemo(() => auditAiToolDefinition(def), [def]);
    const exported = useMemo(() => exportAiToolSchema(def, exportTarget), [def, exportTarget]);
    const payloadValidation = useMemo(
        () => validateToolCallPayload(def, payloadText),
        [def, payloadText]
    );

    const handleLoadPreset = (presetId: string) => {
        const preset = AI_TOOL_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        const cloned = JSON.parse(JSON.stringify(preset.definition)) as AiToolDefinition;
        setDef(cloned);
        setPayloadText(generateMockToolCallPayload(cloned));
        setStatusMessage(`Loaded ${preset.label} preset.`);
    };

    const handleAutoFix = () => {
        setDef((prev) => {
            const fixed = autoFixAiToolDefinition(prev);
            setPayloadText(generateMockToolCallPayload(fixed));
            return fixed;
        });
        setStatusMessage('Auto-fixed schema for universal MCP, OpenAI Strict, Claude & Gemini compatibility.');
    };

    const handleReset = () => {
        const fresh = createDefaultAiToolDefinition();
        setDef(fresh);
        setPayloadText(generateMockToolCallPayload(fresh));
        setStatusMessage('Reset tool definition to default preset.');
    };

    const handleAddProperty = (parentId?: string) => {
        const newNode: SchemaPropertyNode = {
            id: `prop_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            name: parentId ? 'sub_field' : `param_${def.properties.length + 1}`,
            type: 'string',
            description: 'Describe this parameter clearly for the LLM.',
            required: true,
        };

        if (!parentId) {
            setDef((prev) => ({ ...prev, properties: [...prev.properties, newNode] }));
            return;
        }

        const addNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes.map((n) => {
                if (n.id === parentId) {
                    return { ...n, children: [...(n.children || []), newNode] };
                }
                if (n.children) return { ...n, children: addNested(n.children) };
                return n;
            });

        setDef((prev) => ({ ...prev, properties: addNested(prev.properties) }));
    };

    const handleUpdateProperty = (id: string, patch: Partial<SchemaPropertyNode>) => {
        const updateNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes.map((n) => {
                if (n.id === id) {
                    const updated = { ...n, ...patch };
                    if (patch.type === 'object' && !updated.children) {
                        updated.children = [];
                    }
                    if (patch.type === 'array' && !updated.itemType) {
                        updated.itemType = 'string';
                    }
                    return updated;
                }
                if (n.children) return { ...n, children: updateNested(n.children) };
                return n;
            });

        setDef((prev) => ({ ...prev, properties: updateNested(prev.properties) }));
    };

    const handleRemoveProperty = (id: string) => {
        const removeNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes
                .filter((n) => n.id !== id)
                .map((n) => (n.children ? { ...n, children: removeNested(n.children) } : n));

        setDef((prev) => ({ ...prev, properties: removeNested(prev.properties) }));
    };

    const handleReverseImport = () => {
        setImportError(null);
        try {
            const imported = reverseImportToAiTool(importText);
            setDef(imported);
            setPayloadText(generateMockToolCallPayload(imported));
            setActiveTab('builder');
            setStatusMessage(`Imported "${imported.name}" with ${imported.properties.length} parameter(s).`);
        } catch (err) {
            setImportError(err instanceof Error ? err.message : 'Invalid JSON input.');
        }
    };

    const handleCopyCode = async () => {
        try {
            await navigator.clipboard.writeText(exported.code);
            setCopiedCode(true);
            setStatusMessage(`Copied ${exported.fileName} to clipboard.`);
            setTimeout(() => setCopiedCode(false), 2000);
        } catch {
            setStatusMessage('Clipboard access blocked by browser. Use Download or copy manually.');
        }
    };

    const handleDownloadCode = () => {
        const blob = new Blob([exported.code], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exported.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleCopyShareLink = async () => {
        try {
            const token = encodeAiToolToShareToken(def);
            const url = `${window.location.origin}${window.location.pathname}#tool=${token}`;
            await navigator.clipboard.writeText(url);
            setCopiedShare(true);
            setStatusMessage('Copied shareable AI tool schema link.');
            setTimeout(() => setCopiedShare(false), 2000);
        } catch {
            setStatusMessage('Clipboard access blocked by browser.');
        }
    };

    const renderPropertyEditor = (node: SchemaPropertyNode, depth = 0) => (
        <div
            key={node.id}
            className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-3.5 space-y-2.5 ${depth > 0 ? 'ml-3 sm:ml-6 border-l-2 border-l-blue-500/60' : ''
                }`}
        >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                    type="text"
                    value={node.name}
                    onChange={(e) => handleUpdateProperty(node.id, { name: e.target.value })}
                    placeholder="parameter_name"
                    aria-label="Parameter name"
                    className="sm:col-span-3 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-white"
                />
                <select
                    value={node.type}
                    aria-label="Parameter type"
                    onChange={(e) => handleUpdateProperty(node.id, { type: e.target.value as SchemaNodeType })}
                    className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-800 dark:text-slate-200"
                >
                    {NODE_TYPES.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                    ))}
                </select>
                <input
                    type="text"
                    value={node.description}
                    onChange={(e) => handleUpdateProperty(node.id, { description: e.target.value })}
                    placeholder="Clear description for LLM..."
                    aria-label="Parameter description"
                    className="sm:col-span-5 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                />
                <div className="sm:col-span-2 flex items-center justify-end gap-2 text-[11px]">
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={node.required}
                            onChange={(e) => handleUpdateProperty(node.id, { required: e.target.checked })}
                            className="rounded text-blue-600"
                        />
                        <span className="font-semibold">Req</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={Boolean(node.nullable)}
                            onChange={(e) => handleUpdateProperty(node.id, { nullable: e.target.checked })}
                            className="rounded text-blue-600"
                        />
                        <span className="font-semibold">Null</span>
                    </label>
                    <button
                        type="button"
                        onClick={() => handleRemoveProperty(node.id)}
                        aria-label={`Remove ${node.name}`}
                        className="rounded-lg p-1 text-slate-400 hover:text-rose-600 transition"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Type-specific constraints row */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {node.type === 'string' && (
                    <>
                        <input
                            type="text"
                            value={(node.enumValues || []).join(', ')}
                            onChange={(e) => {
                                const list = e.target.value
                                    .split(',')
                                    .map((x) => x.trim())
                                    .filter(Boolean);
                                handleUpdateProperty(node.id, { enumValues: list.length ? list : undefined });
                            }}
                            placeholder="Enum (comma-separated: a, b, c)"
                            className="min-w-0 w-full sm:w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                        <select
                            aria-label="String format"
                            value={node.format || ''}
                            onChange={(e) => handleUpdateProperty(node.id, { format: e.target.value as StringFormat })}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        >
                            {STRING_FORMATS.map((fmt) => (
                                <option key={fmt || 'none'} value={fmt}>
                                    {fmt ? `format: ${fmt}` : 'format: none'}
                                </option>
                            ))}
                        </select>
                        <input
                            type="number"
                            min={0}
                            aria-label="Minimum string length"
                            value={node.minLength ?? ''}
                            onChange={(e) =>
                                handleUpdateProperty(node.id, {
                                    minLength: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                            }
                            placeholder="minLen"
                            className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                        <input
                            type="number"
                            min={0}
                            aria-label="Maximum string length"
                            value={node.maxLength ?? ''}
                            onChange={(e) =>
                                handleUpdateProperty(node.id, {
                                    maxLength: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                            }
                            placeholder="maxLen"
                            className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                        <input
                            type="text"
                            value={node.pattern || ''}
                            onChange={(e) => handleUpdateProperty(node.id, { pattern: e.target.value || undefined })}
                            placeholder="regex pattern"
                            className="w-36 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                    </>
                )}

                {(node.type === 'integer' || node.type === 'number') && (
                    <>
                        <input
                            type="number"
                            value={node.minimum ?? ''}
                            onChange={(e) =>
                                handleUpdateProperty(node.id, {
                                    minimum: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                            }
                            placeholder="min"
                            className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                        <input
                            type="number"
                            value={node.maximum ?? ''}
                            onChange={(e) =>
                                handleUpdateProperty(node.id, {
                                    maximum: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                            }
                            placeholder="max"
                            className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                        />
                    </>
                )}

                {node.type === 'array' && (
                    <select
                        aria-label="Array item type"
                        value={node.itemType || 'string'}
                        onChange={(e) =>
                            handleUpdateProperty(node.id, {
                                itemType: e.target.value as Exclude<SchemaNodeType, 'array'>,
                            })
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono"
                    >
                        <option value="string">items: string</option>
                        <option value="integer">items: integer</option>
                        <option value="number">items: number</option>
                        <option value="boolean">items: boolean</option>
                        <option value="object">items: object</option>
                    </select>
                )}

                {(node.type === 'object' || (node.type === 'array' && node.itemType === 'object')) && depth < 3 && (
                    <button
                        type="button"
                        onClick={() => handleAddProperty(node.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600/10 hover:bg-blue-600 hover:text-white px-2.5 py-1 font-semibold text-blue-700 dark:text-blue-300 transition"
                    >
                        <Plus className="w-3 h-3" />
                        Add Nested Field
                    </button>
                )}
            </div>

            {node.children && node.children.length > 0 && (
                <div className="space-y-2 pt-1">
                    {node.children.map((child) => renderPropertyEditor(child, depth + 1))}
                </div>
            )}
        </div>
    );

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy & Quick Actions Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                        <strong>100% Client-Side AI Schema Studio:</strong> Design MCP 2025-06, OpenAI Strict, Claude &amp; Gemini tool schemas locally with zero API keys or uploads.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void handleCopyShareLink()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                    >
                        {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                        {copiedShare ? 'Link Copied' : 'Share Schema Link'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                    </button>
                </div>
            </div>

            {/* Live Multi-Provider Compatibility & Token Overhead Banner */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div
                            className={`flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black shrink-0 ${GRADE_STYLE[audit.grade] || 'bg-slate-700 text-white'
                                }`}
                        >
                            {audit.grade}
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                                    Schema Quality: {audit.score} / 100
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                                    <Cpu className="w-3 h-3" /> ~{audit.estimatedTokens} prompt tokens
                                </span>
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                    {audit.parameterCount} params · depth {audit.maxDepth}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                                {audit.providers.map((p) => (
                                    <span
                                        key={p.provider}
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${p.compatible
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                            }`}
                                    >
                                        {p.compatible ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                                        {p.label}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {audit.findings.some((f) => f.severity === 'error' || f.severity === 'warning') && (
                        <button
                            type="button"
                            onClick={handleAutoFix}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition"
                        >
                            <Wrench className="w-4 h-4" />
                            1-Click Auto-Fix All Providers
                        </button>
                    )}
                </div>

                {/* 1-Click Presets */}
                <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        8 Enterprise AI Tool Presets
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {AI_TOOL_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleLoadPreset(preset.id)}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main 4-Tab Workbench */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                ['builder', 'Visual Schema Builder', Layers],
                                ['audit', `16-Rule Linter (${audit.findings.length})`, AlertTriangle],
                                ['validator', 'Live Payload Validator', Play],
                                ['import', '3-Way Reverse Import', ClipboardPaste],
                            ] as const
                        ).map(([tabId, label, Icon]) => (
                            <button
                                key={tabId}
                                type="button"
                                onClick={() => setActiveTab(tabId)}
                                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${activeTab === tabId
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* TAB 1: Visual Schema Builder */}
                {activeTab === 'builder' && (
                    <div className="p-5 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                            <div className="md:col-span-3 space-y-1">
                                <label className="text-[11px] font-bold uppercase text-slate-500">Tool Name (snake_case)</label>
                                <input
                                    type="text"
                                    value={def.name}
                                    onChange={(e) => setDef((p) => ({ ...p, name: e.target.value }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-xs font-bold text-slate-900 dark:text-white"
                                />
                            </div>
                            <div className="md:col-span-3 space-y-1">
                                <label className="text-[11px] font-bold uppercase text-slate-500">MCP Display Title</label>
                                <input
                                    type="text"
                                    value={def.title || ''}
                                    onChange={(e) => setDef((p) => ({ ...p, title: e.target.value }))}
                                    placeholder="e.g. Search Knowledge Base"
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                                />
                            </div>
                            <div className="md:col-span-6 space-y-1">
                                <label className="text-[11px] font-bold uppercase text-slate-500">LLM Tool Description</label>
                                <input
                                    type="text"
                                    value={def.description}
                                    onChange={(e) => setDef((p) => ({ ...p, description: e.target.value }))}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
                                />
                            </div>
                        </div>

                        {/* MCP Annotations, Output Schema & Strict Mode Toggles */}
                        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 px-4 py-3 text-xs">
                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={def.strict}
                                    onChange={(e) => setDef((p) => ({ ...p, strict: e.target.checked }))}
                                    className="rounded text-blue-600"
                                />
                                OpenAI strict: true
                            </label>
                            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(def.includeOutputSchema)}
                                    onChange={(e) => setDef((p) => ({ ...p, includeOutputSchema: e.target.checked }))}
                                    className="rounded text-blue-600"
                                />
                                MCP outputSchema
                            </label>
                            <span className="text-slate-300 dark:text-slate-700">|</span>
                            <span className="font-bold text-slate-500 text-[11px] uppercase">MCP Annotations:</span>
                            {(
                                [
                                    ['readOnlyHint', 'readOnlyHint'],
                                    ['destructiveHint', 'destructiveHint'],
                                    ['idempotentHint', 'idempotentHint'],
                                    ['openWorldHint', 'openWorldHint'],
                                ] as const
                            ).map(([key, label]) => (
                                <label key={key} className="inline-flex items-center gap-1.5 font-mono text-[11px] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={def.annotations[key]}
                                        onChange={(e) =>
                                            setDef((p) => ({
                                                ...p,
                                                annotations: { ...p.annotations, [key]: e.target.checked },
                                            }))
                                        }
                                        className="rounded text-blue-600"
                                    />
                                    {label}
                                </label>
                            ))}
                        </div>

                        {/* Parameters Tree */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Input Parameters ({def.properties.length})
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => handleAddProperty()}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white transition"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    Add Parameter
                                </button>
                            </div>
                            <div className="space-y-2.5">
                                {def.properties.map((node) => renderPropertyEditor(node, 0))}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: Multi-Provider Linter */}
                {activeTab === 'audit' && (
                    <div className="p-5 space-y-3">
                        {audit.findings.length === 0 ? (
                            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                <div>
                                    <div className="font-bold text-sm">100% Multi-Provider Compliant (Grade {audit.grade})</div>
                                    <p className="text-xs">Zero errors across MCP, OpenAI Strict, Anthropic Claude, and Google Gemini.</p>
                                </div>
                            </div>
                        ) : (
                            audit.findings.map((f) => (
                                <div
                                    key={f.id}
                                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-1"
                                >
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${f.severity === 'error'
                                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                                : f.severity === 'warning'
                                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
                                                }`}
                                        >
                                            {f.severity}
                                        </span>
                                        <span className="font-mono text-slate-400">{f.ruleCode}</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-white">{f.path}</span>
                                    </div>
                                    <p className="text-xs text-slate-700 dark:text-slate-300">{f.message}</p>
                                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Fix: {f.fixHint}</p>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* TAB 3: Live Tool-Call Payload Validator */}
                {activeTab === 'validator' && (
                    <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Simulated LLM Tool-Call Arguments JSON
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setPayloadText(generateMockToolCallPayload(def))}
                                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:border-blue-500"
                                >
                                    Generate Valid Mock JSON
                                </button>
                            </div>
                            <textarea
                                rows={10}
                                value={payloadText}
                                onChange={(e) => setPayloadText(e.target.value)}
                                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white"
                            />
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                Real-Time Schema Validation Result
                            </h3>
                            {payloadValidation.valid ? (
                                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                    <div>
                                        <div className="font-bold text-sm">Payload Valid — 0 Schema Violations</div>
                                        <p className="text-xs">All required fields, types, formats, enums, bounds, and patterns match your schema.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {payloadValidation.issues.map((iss, idx) => (
                                        <div
                                            key={idx}
                                            className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3 text-xs text-rose-900 dark:text-rose-200"
                                        >
                                            <span className="font-mono font-bold">{iss.path}:</span> {iss.message}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 4: 3-Way Reverse Importer */}
                {activeTab === 'import' && (
                    <div className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Paste Sample JSON Payload or Existing OpenAI / Claude / MCP / Gemini Tool Schema
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Engine automatically detects whether you pasted a raw JSON payload or an existing provider tool schema, infers types &amp; formats, and loads it into the visual builder.
                        </p>
                        <textarea
                            rows={9}
                            value={importText}
                            onChange={(e) => setImportText(e.target.value)}
                            className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white"
                        />
                        <button
                            type="button"
                            onClick={handleReverseImport}
                            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                        >
                            Parse &amp; Load Into Visual Builder
                        </button>
                        {importError && <p className="text-xs font-semibold text-rose-600">{importError}</p>}
                    </div>
                )}
            </div>

            {/* 10-Target Multi-Provider Code & Schema Exporter */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Code2 className="w-4 h-4 text-blue-600" />
                            10-Target AI Tool &amp; SDK Exporter
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Compile once, deploy across MCP 2025-06, OpenAI Strict, Claude, Gemini, Vercel AI SDK, Zod &amp; Pydantic v2.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void handleCopyCode()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition"
                        >
                            {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedCode ? 'Copied!' : 'Copy Code'}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadCode}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Download {exported.fileName}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {EXPORT_TARGETS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setExportTarget(t.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${exportTarget === t.id
                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <pre className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed">
                    <code>{exported.code}</code>
                </pre>
            </div>
        </div>
    );
}