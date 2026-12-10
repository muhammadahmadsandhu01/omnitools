'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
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
    Undo2,
    Redo2,
    ChevronDown,
    ChevronUp,
    ArrowUp,
    ArrowDown,
    CopyPlus,
    SlidersHorizontal,
    Upload,
    Info,
    ArrowDownToLine,
    Bug,
    X,
} from 'lucide-react';
import {
    AI_TOOL_PRESETS,
    MAX_SAFE_JSON_BYTES,
    auditAiToolDefinition,
    autoFixAiToolDefinition,
    createDefaultAiToolDefinition,
    decodeAiToolFromShareToken,
    encodeAiToolToShareToken,
    estimateTokensForText,
    exportAiToolSchema,
    generateBrokenMockToolCallPayload,
    generateMockToolCallPayload,
    getExportTransformationNotes,
    reverseImportToAiTool,
    validateToolCallPayload,
    type AiExportTargetId,
    type AiToolDefinition,
    type SchemaNodeType,
    type SchemaPropertyNode,
    type StringFormat,
} from '@/lib/mcpAiToolSchemaEngine';

type WorkbenchTabId = 'builder' | 'audit' | 'validator' | 'import';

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
const MAX_HISTORY = 30;
const DEBOUNCE_THRESHOLD_BYTES = 50_000;

const GRADE_STYLE: Record<string, string> = {
    'A+': 'bg-emerald-600 text-white',
    A: 'bg-emerald-500 text-white',
    B: 'bg-blue-600 text-white',
    C: 'bg-amber-600 text-white',
    D: 'bg-orange-600 text-white',
    F: 'bg-rose-600 text-white',
};

const IMPORT_SAMPLES = {
    payload: JSON.stringify(
        {
            order_id: 'ORD-2026-8841',
            customer_email: 'buyer@example.com',
            refund_amount: 49.95,
            notify_customer: true,
            tags: ['vip', 'priority'],
        },
        null,
        2
    ),
    openai: JSON.stringify(
        {
            type: 'function',
            function: {
                name: 'get_customer_orders',
                description: 'Fetch recent customer orders filtered by status and limit.',
                strict: true,
                parameters: {
                    type: 'object',
                    properties: {
                        customer_id: { type: 'string', description: 'Unique customer UUID.', format: 'uuid' },
                        status: {
                            description: 'Optional order status filter.',
                            anyOf: [{ type: 'string', enum: ['pending', 'shipped', 'delivered'] }, { type: 'null' }],
                        },
                        limit: { type: 'integer', description: 'Max orders to return.', minimum: 1, maximum: 50 },
                    },
                    required: ['customer_id', 'status', 'limit'],
                    additionalProperties: false,
                },
            },
        },
        null,
        2
    ),
    claude: JSON.stringify(
        {
            name: 'create_support_ticket',
            description: 'Create a customer support ticket with priority and optional assignee email.',
            input_schema: {
                type: 'object',
                properties: {
                    subject: { type: 'string', description: 'Short issue summary.', minLength: 5, maxLength: 140 },
                    priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'], description: 'Ticket urgency.' },
                    assignee_email: { type: ['string', 'null'], format: 'email', description: 'Optional owner email.' },
                },
                required: ['subject', 'priority'],
            },
        },
        null,
        2
    ),
};

function cloneDef(d: AiToolDefinition): AiToolDefinition {
    return JSON.parse(JSON.stringify(d)) as AiToolDefinition;
}

function countActiveConstraints(node: SchemaPropertyNode): number {
    let count = 0;
    if (node.type === 'string') {
        if (node.enumValues && node.enumValues.length > 0) count++;
        if (node.format) count++;
        if (node.minLength !== undefined) count++;
        if (node.maxLength !== undefined) count++;
        if (node.pattern) count++;
    } else if (node.type === 'integer' || node.type === 'number') {
        if (node.minimum !== undefined) count++;
        if (node.maximum !== undefined) count++;
    } else if (node.type === 'array') {
        if (node.itemType && node.itemType !== 'string') count++;
    }
    if (node.defaultValue !== undefined && node.defaultValue !== '') count++;
    return count;
}

function getUniqueSiblingName(siblings: SchemaPropertyNode[], basePrefix: string): string {
    const existing = new Set(siblings.map((s) => s.name.trim()));
    let idx = siblings.length + 1;
    while (existing.has(`${basePrefix}_${idx}`)) {
        idx++;
    }
    return `${basePrefix}_${idx}`;
}

function getUniqueCopyName(siblings: SchemaPropertyNode[], originalName: string): string {
    const existing = new Set(siblings.map((s) => s.name.trim()));
    const base = `${originalName.trim() || 'param'}_copy`;
    if (!existing.has(base)) return base;
    let idx = 2;
    while (existing.has(`${base}_${idx}`)) {
        idx++;
    }
    return `${base}_${idx}`;
}

function cloneNodeWithFreshIds(node: SchemaPropertyNode, overrideName?: string): SchemaPropertyNode {
    const stamp = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    return {
        ...node,
        id: `prop_${stamp}`,
        name: overrideName !== undefined ? overrideName : node.name,
        enumValues: node.enumValues ? [...node.enumValues] : undefined,
        children: node.children
            ? node.children.map((ch) => cloneNodeWithFreshIds(ch))
            : undefined,
    };
}

function getScrollBehavior(): ScrollBehavior {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return 'auto';
        }
    }
    return 'smooth';
}

async function copyTextToClipboard(text: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }
    if (typeof document === 'undefined') return false;
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

function findNodeIdByPath(nodes: SchemaPropertyNode[], targetPath: string, prefix = ''): string | null {
    for (const n of nodes) {
        const pName = n.name.trim() || '(unnamed)';
        const cur = prefix ? `${prefix}.${pName}` : pName;
        if (cur === targetPath) return n.id;
        if (n.children && n.children.length > 0) {
            const found = findNodeIdByPath(n.children, targetPath, cur);
            if (found) return found;
        }
    }
    return null;
}

export default function McpAiToolSchemaBuilder() {
    const [history, setHistory] = useState<{
        past: AiToolDefinition[];
        present: AiToolDefinition;
        future: AiToolDefinition[];
    }>(() => ({
        past: [],
        present: createDefaultAiToolDefinition(),
        future: [],
    }));
    const def = history.present;
    const past = history.past;
    const future = history.future;
    const [undoToast, setUndoToast] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<WorkbenchTabId>('builder');
    const [exportTarget, setExportTarget] = useState<AiExportTargetId>('mcp_json');
    const [copiedCode, setCopiedCode] = useState<boolean>(false);
    const [copiedShare, setCopiedShare] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [showTransformNotes, setShowTransformNotes] = useState<boolean>(true);
    const [showAnnotations, setShowAnnotations] = useState<boolean>(true);

    // Progressive disclosure: which parameter cards have their Constraints drawer open
    const [expandedConstraints, setExpandedConstraints] = useState<Record<string, boolean>>({});
    const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null);

    // Live Tool-Call Payload Validator state (with debounce for >50KB payloads)
    const [payloadText, setPayloadText] = useState<string>(() =>
        generateMockToolCallPayload(createDefaultAiToolDefinition())
    );
    const [debouncedPayloadText, setDebouncedPayloadText] = useState<string>(() =>
        generateMockToolCallPayload(createDefaultAiToolDefinition())
    );

    // 3-Way Reverse Importer state
    const [importText, setImportText] = useState<string>(IMPORT_SAMPLES.payload);
    const [importError, setImportError] = useState<string | null>(null);
    const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

    // Refs for cleanup, focus & scroll
    const timersRef = useRef<number[]>([]);
    const exporterRef = useRef<HTMLDivElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const tabRefs = useRef<Record<WorkbenchTabId, HTMLButtonElement | null>>({
        builder: null,
        audit: null,
        validator: null,
        import: null,
    });

    const registerTimer = useCallback((fn: () => void, ms: number) => {
        const id = window.setTimeout(() => {
            timersRef.current = timersRef.current.filter((t) => t !== id);
            fn();
        }, ms);
        timersRef.current.push(id);
        return id;
    }, []);

    useEffect(() => {
        return () => {
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
        };
    }, []);

    // Debounce payload validation only for large payloads (>50 KB) so small edits remain instantaneous
    useEffect(() => {
        if (payloadText.length <= DEBOUNCE_THRESHOLD_BYTES) {
            setDebouncedPayloadText(payloadText);
            return;
        }
        const id = window.setTimeout(() => setDebouncedPayloadText(payloadText), 180);
        return () => window.clearTimeout(id);
    }, [payloadText]);

    // Load shared schema from URL hash (#tool=...)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const hash = window.location.hash;
        if (hash.startsWith('#tool=')) {
            const decoded = decodeAiToolFromShareToken(hash.slice(6));
            if (decoded) {
                setHistory({ past: [], present: decoded, future: [] });
                const mock = generateMockToolCallPayload(decoded);
                setPayloadText(mock);
                setDebouncedPayloadText(mock);
                setStatusMessage('Loaded shared AI tool schema from URL.');
            } else {
                setStatusMessage('Could not load shared schema link: invalid or corrupted token.');
            }
        }
    }, []);

    const showUndoToast = useCallback(
        (message: string) => {
            setUndoToast(message);
            registerTimer(() => {
                setUndoToast((curr) => (curr === message ? null : curr));
            }, 8000);
        },
        [registerTimer]
    );

    const commitDef = useCallback((nextOrUpdater: AiToolDefinition | ((prev: AiToolDefinition) => AiToolDefinition)) => {
        setHistory((h) => {
            const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(h.present) : nextOrUpdater;
            return {
                past: [...h.past.slice(-(MAX_HISTORY - 1)), cloneDef(h.present)],
                present: next,
                future: [],
            };
        });
    }, []);

    const handleUndo = useCallback(() => {
        setHistory((h) => {
            if (h.past.length === 0) return h;
            const previous = h.past[h.past.length - 1];
            return {
                past: h.past.slice(0, -1),
                present: previous,
                future: [cloneDef(h.present), ...h.future.slice(0, MAX_HISTORY - 1)],
            };
        });
        setUndoToast(null);
        setStatusMessage('Undid last schema change.');
    }, []);

    const handleRedo = useCallback(() => {
        setHistory((h) => {
            if (h.future.length === 0) return h;
            const next = h.future[0];
            return {
                past: [...h.past.slice(-(MAX_HISTORY - 1)), cloneDef(h.present)],
                present: next,
                future: h.future.slice(1),
            };
        });
        setUndoToast(null);
        setStatusMessage('Redid schema change.');
    }, []);

    const audit = useMemo(() => auditAiToolDefinition(def), [def]);
    const exported = useMemo(() => exportAiToolSchema(def, exportTarget), [def, exportTarget]);
    const transformNotes = useMemo(
        () => getExportTransformationNotes(def, exportTarget),
        [def, exportTarget]
    );
    const exportedTokens = useMemo(() => estimateTokensForText(exported.code), [exported.code]);
    const payloadValidation = useMemo(
        () => validateToolCallPayload(def, debouncedPayloadText),
        [def, debouncedPayloadText]
    );

    const handleCopyCode = useCallback(async () => {
        const ok = await copyTextToClipboard(exported.code);
        if (ok) {
            setCopiedCode(true);
            setStatusMessage(`Copied ${exported.fileName} to clipboard.`);
            registerTimer(() => setCopiedCode(false), 2000);
        } else {
            setStatusMessage('Clipboard access blocked by browser. Use Download or copy manually.');
        }
    }, [exported.code, exported.fileName, registerTimer]);

    // Global keyboard shortcuts: Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z or Ctrl+Y (Redo), Ctrl/Cmd+Shift+C (Copy Code)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const targetEl = e.target as HTMLElement | null;
            const isTypingField =
                targetEl &&
                (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable);

            if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
                e.preventDefault();
                void handleCopyCode();
                return;
            }
            if (isTypingField) return;
            if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                handleUndo();
            } else if (
                ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
                ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y')
            ) {
                e.preventDefault();
                handleRedo();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [handleCopyCode, handleUndo, handleRedo]);

    const handleLoadPreset = (presetId: string) => {
        const preset = AI_TOOL_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        const cloned = cloneDef(preset.definition);
        commitDef(cloned);
        const mock = generateMockToolCallPayload(cloned);
        setPayloadText(mock);
        setDebouncedPayloadText(mock);
        setExpandedConstraints({});
        setStatusMessage(`Loaded ${preset.label} preset.`);
    };

    // P0-08 (BUG-09): Pure state update — compute fixed outside setDef
    const handleAutoFix = () => {
        const fixed = autoFixAiToolDefinition(def);
        commitDef(fixed);
        const mock = generateMockToolCallPayload(fixed);
        setPayloadText(mock);
        setDebouncedPayloadText(mock);
        setStatusMessage('Auto-fixed schema for universal MCP, OpenAI Strict, Claude & Gemini compatibility.');
        showUndoToast('Applied 1-Click Auto-Fix across all provider rules.');
    };

    const handleReset = () => {
        const fresh = createDefaultAiToolDefinition();
        commitDef(fresh);
        const mock = generateMockToolCallPayload(fresh);
        setPayloadText(mock);
        setDebouncedPayloadText(mock);
        setExpandedConstraints({});
        setStatusMessage('Reset tool definition to default preset. Press Undo to revert.');
        showUndoToast('Reset schema to the default preset.');
    };

    // P0-08 (BUG-11): Unique sibling auto-naming prevents immediate PROP-002 duplicates
    const handleAddProperty = (parentId?: string) => {
        const createNode = (siblings: SchemaPropertyNode[], prefix: string): SchemaPropertyNode => ({
            id: `prop_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            name: getUniqueSiblingName(siblings, prefix),
            type: 'string',
            description: 'Describe this parameter clearly for the LLM.',
            required: true,
        });

        if (!parentId) {
            commitDef((prev) => ({
                ...prev,
                properties: [...prev.properties, createNode(prev.properties, 'param')],
            }));
            return;
        }

        const addNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes.map((n) => {
                if (n.id === parentId) {
                    const existingChildren = n.children || [];
                    return {
                        ...n,
                        children: [...existingChildren, createNode(existingChildren, 'sub_field')],
                    };
                }
                if (n.children) return { ...n, children: addNested(n.children) };
                return n;
            });

        commitDef((prev) => ({ ...prev, properties: addNested(prev.properties) }));
    };

    // P0-02 (BUG-02): Strip incompatible constraints when switching type or itemType
    const handleUpdateProperty = (id: string, patch: Partial<SchemaPropertyNode>) => {
        const updateNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes.map((n) => {
                if (n.id === id) {
                    const updated: SchemaPropertyNode = { ...n, ...patch };
                    if (patch.type && patch.type !== n.type) {
                        if (patch.type !== 'string') {
                            updated.enumValues = undefined;
                            updated.format = undefined;
                            updated.minLength = undefined;
                            updated.maxLength = undefined;
                            updated.pattern = undefined;
                        }
                        if (patch.type !== 'number' && patch.type !== 'integer') {
                            updated.minimum = undefined;
                            updated.maximum = undefined;
                        }
                        if (patch.type !== 'array') {
                            updated.itemType = undefined;
                        } else if (!updated.itemType) {
                            updated.itemType = 'string';
                        }
                        if (patch.type === 'object') {
                            if (!updated.children) updated.children = [];
                        } else if (!(patch.type === 'array' && updated.itemType === 'object')) {
                            updated.children = undefined;
                        }
                    }
                    if (patch.itemType && updated.type === 'array' && patch.itemType !== 'object') {
                        updated.children = undefined;
                    }
                    return updated;
                }
                if (n.children) return { ...n, children: updateNested(n.children) };
                return n;
            });

        commitDef((prev) => ({ ...prev, properties: updateNested(prev.properties) }));
    };

    const handleRemoveProperty = (id: string) => {
        const removeNested = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] =>
            nodes
                .filter((n) => n.id !== id)
                .map((n) => (n.children ? { ...n, children: removeNested(n.children) } : n));

        commitDef((prev) => ({ ...prev, properties: removeNested(prev.properties) }));
    };

    const handleMoveProperty = (id: string, direction: -1 | 1) => {
        const moveInList = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] => {
            const idx = nodes.findIndex((n) => n.id === id);
            if (idx !== -1) {
                const targetIdx = idx + direction;
                if (targetIdx < 0 || targetIdx >= nodes.length) return nodes;
                const copy = [...nodes];
                const [item] = copy.splice(idx, 1);
                copy.splice(targetIdx, 0, item);
                return copy;
            }
            return nodes.map((n) => (n.children ? { ...n, children: moveInList(n.children) } : n));
        };
        commitDef((prev) => ({ ...prev, properties: moveInList(prev.properties) }));
    };

    const handleDuplicateProperty = (id: string) => {
        const dupInList = (nodes: SchemaPropertyNode[]): SchemaPropertyNode[] => {
            const idx = nodes.findIndex((n) => n.id === id);
            if (idx !== -1) {
                const copy = [...nodes];
                const uniqueName = getUniqueCopyName(nodes, nodes[idx].name);
                const duplicated = cloneNodeWithFreshIds(nodes[idx], uniqueName);
                copy.splice(idx + 1, 0, duplicated);
                return copy;
            }
            return nodes.map((n) => (n.children ? { ...n, children: dupInList(n.children) } : n));
        };
        commitDef((prev) => ({ ...prev, properties: dupInList(prev.properties) }));
    };

    const handleReverseImport = () => {
        setImportError(null);
        try {
            const imported = reverseImportToAiTool(importText);
            commitDef(imported);
            const mock = generateMockToolCallPayload(imported);
            setPayloadText(mock);
            setDebouncedPayloadText(mock);
            setActiveTab('builder');
            setStatusMessage(`Imported "${imported.name}" with ${imported.properties.length} parameter(s).`);
        } catch (err) {
            setImportError(err instanceof Error ? err.message : 'Invalid JSON input.');
        }
    };

    const handleImportFile = (file: File | null) => {
        if (!file) return;
        if (file.size > MAX_SAFE_JSON_BYTES) {
            setImportError(`File "${file.name}" exceeds the ${(MAX_SAFE_JSON_BYTES / 1_000_000).toFixed(0)} MB limit.`);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const text = typeof reader.result === 'string' ? reader.result : '';
            setImportText(text);
            setImportError(null);
            setStatusMessage(`Loaded ${file.name}. Click "Parse & Load Into Visual Builder" to import.`);
        };
        reader.onerror = () => setImportError(`Could not read file "${file.name}".`);
        reader.readAsText(file);
    };

    // P0-08 (BUG-12): Deferred URL.revokeObjectURL to avoid Safari/iOS download race
    const handleDownloadCode = () => {
        const blob = new Blob([exported.code], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exported.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        registerTimer(() => URL.revokeObjectURL(url), 1500);
        setStatusMessage(`Downloaded ${exported.fileName}.`);
    };

    const handleCopyShareLink = async () => {
        try {
            const token = encodeAiToolToShareToken(def);
            const url = `${window.location.origin}${window.location.pathname}#tool=${token}`;
            const ok = await copyTextToClipboard(url);
            if (ok) {
                setCopiedShare(true);
                setStatusMessage('Copied shareable AI tool schema link.');
                registerTimer(() => setCopiedShare(false), 2000);
            } else {
                setStatusMessage('Clipboard access blocked by browser.');
            }
        } catch {
            setStatusMessage('Could not encode shareable schema link.');
        }
    };

    // P2-03 (Distinctive #4): Click-to-Jump from Linter finding to exact parameter card
    const handleJumpToFinding = (path: string) => {
        setActiveTab('builder');
        if (path === 'name' || path === 'description' || path === 'annotations') {
            registerTimer(() => {
                const elId =
                    path === 'name'
                        ? 'kt-tool-name'
                        : path === 'description'
                            ? 'kt-tool-description'
                            : 'kt-annotations-panel';
                const el = document.getElementById(elId);
                el?.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' });
                if (el instanceof HTMLInputElement) el.focus();
            }, 60);
            return;
        }
        const nodeId = findNodeIdByPath(def.properties, path);
        if (!nodeId) return;
        setExpandedConstraints((prev) => ({ ...prev, [nodeId]: true }));
        setHighlightedNodeId(nodeId);
        registerTimer(() => {
            const card = document.getElementById(`kt-param-${nodeId}`);
            card?.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' });
            const nameInput = card?.querySelector<HTMLInputElement>('input[data-role="param-name"]');
            nameInput?.focus();
        }, 60);
        registerTimer(() => setHighlightedNodeId(null), 2200);
    };

    // WAI-ARIA Tablist arrow-key handler (P1-03)
    const tabOrder: WorkbenchTabId[] = ['builder', 'audit', 'validator', 'import'];
    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: WorkbenchTabId) => {
        const idx = tabOrder.indexOf(current);
        let nextIdx: number | null = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabOrder.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabOrder.length) % tabOrder.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabOrder.length - 1;
        if (nextIdx !== null) {
            e.preventDefault();
            const nextTab = tabOrder[nextIdx];
            setActiveTab(nextTab);
            tabRefs.current[nextTab]?.focus();
        }
    };

    const renderPropertyEditor = (node: SchemaPropertyNode, index: number, total: number, depth = 0) => {
        const constraintCount = countActiveConstraints(node);
        const isConstraintsOpen = Boolean(expandedConstraints[node.id]);
        const isHighlighted = highlightedNodeId === node.id;

        return (
            <div
                key={node.id}
                id={`kt-param-${node.id}`}
                className={`rounded-2xl border bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2.5 transition motion-reduce:transition-none ${isHighlighted
                        ? 'border-blue-500 ring-2 ring-blue-500/40'
                        : 'border-slate-200 dark:border-slate-800'
                    } ${depth > 0 ? 'ml-3 sm:ml-6 border-l-2 border-l-blue-500/70' : ''}`}
            >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                        type="text"
                        data-role="param-name"
                        value={node.name}
                        onChange={(e) => handleUpdateProperty(node.id, { name: e.target.value })}
                        placeholder="parameter_name"
                        aria-label={`Parameter name (${node.name || 'unnamed'})`}
                        className="sm:col-span-3 min-w-0 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 sm:py-1.5 font-mono text-base sm:text-xs font-semibold text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                    <select
                        value={node.type}
                        aria-label={`Parameter type for ${node.name || 'unnamed'}`}
                        onChange={(e) => handleUpdateProperty(node.id, { type: e.target.value as SchemaNodeType })}
                        className="sm:col-span-2 min-w-0 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 sm:py-1.5 font-mono text-base sm:text-xs text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
                        aria-label={`Parameter description for ${node.name || 'unnamed'}`}
                        className="sm:col-span-4 min-w-0 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 sm:py-1.5 text-base sm:text-xs text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                    <div className="sm:col-span-3 flex flex-wrap items-center justify-between sm:justify-end gap-1.5 text-xs">
                        <label className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-1 cursor-pointer text-slate-700 dark:text-slate-200">
                            <input
                                type="checkbox"
                                checked={node.required}
                                onChange={(e) => handleUpdateProperty(node.id, { required: e.target.checked })}
                                className="rounded text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                            />
                            <span className="font-semibold">Req</span>
                        </label>
                        <label className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-1 cursor-pointer text-slate-700 dark:text-slate-200">
                            <input
                                type="checkbox"
                                checked={Boolean(node.nullable)}
                                onChange={(e) => handleUpdateProperty(node.id, { nullable: e.target.checked })}
                                className="rounded text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                            />
                            <span className="font-semibold">Null</span>
                        </label>
                        <div className="inline-flex items-center gap-0.5">
                            <button
                                type="button"
                                onClick={() => handleMoveProperty(node.id, -1)}
                                disabled={index === 0}
                                aria-label={`Move ${node.name || 'parameter'} up`}
                                title="Move up"
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center rounded-lg p-1.5 sm:p-1 text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-30 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleMoveProperty(node.id, 1)}
                                disabled={index === total - 1}
                                aria-label={`Move ${node.name || 'parameter'} down`}
                                title="Move down"
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center rounded-lg p-1.5 sm:p-1 text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-30 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDuplicateProperty(node.id)}
                                aria-label={`Duplicate ${node.name || 'parameter'}`}
                                title="Duplicate parameter"
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center rounded-lg p-1.5 sm:p-1 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleRemoveProperty(node.id)}
                                aria-label={`Remove ${node.name || 'parameter'}`}
                                title="Remove parameter"
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center rounded-lg p-1.5 sm:p-1 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Compact Progressive Disclosure Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                setExpandedConstraints((prev) => ({ ...prev, [node.id]: !prev[node.id] }))
                            }
                            aria-expanded={isConstraintsOpen}
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 sm:py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <SlidersHorizontal className="w-3 h-3 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            <span>Constraints</span>
                            {constraintCount > 0 && (
                                <span className="rounded-full bg-blue-100 dark:bg-blue-950 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                                    {constraintCount}
                                </span>
                            )}
                            {isConstraintsOpen ? (
                                <ChevronUp className="w-3 h-3" aria-hidden="true" />
                            ) : (
                                <ChevronDown className="w-3 h-3" aria-hidden="true" />
                            )}
                        </button>

                        {node.type === 'array' && (
                            <select
                                aria-label={`Array item type for ${node.name || 'unnamed'}`}
                                value={node.itemType || 'string'}
                                onChange={(e) =>
                                    handleUpdateProperty(node.id, {
                                        itemType: e.target.value as Exclude<SchemaNodeType, 'array'>,
                                    })
                                }
                                className="min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <option value="string">items: string</option>
                                <option value="integer">items: integer</option>
                                <option value="number">items: number</option>
                                <option value="boolean">items: boolean</option>
                                <option value="object">items: object</option>
                            </select>
                        )}

                        {(node.type === 'object' || (node.type === 'array' && node.itemType === 'object')) &&
                            depth < 3 && (
                                <button
                                    type="button"
                                    onClick={() => handleAddProperty(node.id)}
                                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600/10 hover:bg-blue-600 hover:text-white px-2.5 py-1.5 sm:py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                >
                                    <Plus className="w-3 h-3" aria-hidden="true" />
                                    Add Nested Field
                                </button>
                            )}
                    </div>
                </div>

                {/* Expanded Type-Specific Constraints Drawer */}
                {isConstraintsOpen && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-2.5 text-xs">
                        {node.type === 'string' && (
                            <>
                                <input
                                    type="text"
                                    value={(node.enumValues || []).join(', ')}
                                    aria-label={`Allowed enum values for ${node.name || 'unnamed'}`}
                                    onChange={(e) => {
                                        const list = e.target.value
                                            .split(',')
                                            .map((x) => x.trim())
                                            .filter(Boolean);
                                        handleUpdateProperty(node.id, {
                                            enumValues: list.length ? list : undefined,
                                        });
                                    }}
                                    placeholder="Enum (comma-separated: a, b, c)"
                                    className="min-w-0 w-full sm:w-48 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                                <select
                                    aria-label={`String format for ${node.name || 'unnamed'}`}
                                    value={node.format || ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, { format: e.target.value as StringFormat })
                                    }
                                    className="min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
                                    aria-label={`Minimum string length for ${node.name || 'unnamed'}`}
                                    value={node.minLength ?? ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, {
                                            minLength: e.target.value === '' ? undefined : Number(e.target.value),
                                        })
                                    }
                                    placeholder="minLen"
                                    className="w-24 sm:w-20 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                                <input
                                    type="number"
                                    min={0}
                                    aria-label={`Maximum string length for ${node.name || 'unnamed'}`}
                                    value={node.maxLength ?? ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, {
                                            maxLength: e.target.value === '' ? undefined : Number(e.target.value),
                                        })
                                    }
                                    placeholder="maxLen"
                                    className="w-24 sm:w-20 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                                <input
                                    type="text"
                                    aria-label={`Regex pattern for ${node.name || 'unnamed'}`}
                                    value={node.pattern || ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, { pattern: e.target.value || undefined })
                                    }
                                    placeholder="regex pattern"
                                    className="min-w-0 w-full sm:w-40 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                            </>
                        )}

                        {(node.type === 'integer' || node.type === 'number') && (
                            <>
                                <input
                                    type="number"
                                    aria-label={`Minimum value for ${node.name || 'unnamed'}`}
                                    value={node.minimum ?? ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, {
                                            minimum: e.target.value === '' ? undefined : Number(e.target.value),
                                        })
                                    }
                                    placeholder="min"
                                    className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                                <input
                                    type="number"
                                    aria-label={`Maximum value for ${node.name || 'unnamed'}`}
                                    value={node.maximum ?? ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, {
                                            maximum: e.target.value === '' ? undefined : Number(e.target.value),
                                        })
                                    }
                                    placeholder="max"
                                    className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                            </>
                        )}

                        {(node.type === 'string' ||
                            node.type === 'integer' ||
                            node.type === 'number' ||
                            node.type === 'boolean') && (
                                <input
                                    type="text"
                                    aria-label={`Mock default value for ${node.name || 'unnamed'}`}
                                    value={node.defaultValue ?? ''}
                                    onChange={(e) =>
                                        handleUpdateProperty(node.id, {
                                            defaultValue: e.target.value === '' ? undefined : e.target.value,
                                        })
                                    }
                                    placeholder="default (for mock)"
                                    className="w-full sm:w-36 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 sm:py-1 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                            )}
                    </div>
                )}

                {node.children && node.children.length > 0 && (
                    <div className="space-y-2 pt-1">
                        {node.children.map((child, cIdx) =>
                            renderPropertyEditor(child, cIdx, node.children!.length, depth + 1)
                        )}
                    </div>
                )}
            </div>
        );
    };

    const tokenDelta = exportedTokens - audit.estimatedTokens;
    const TOKEN_BUDGET_SOFT_CAP = 1000;
    const tokenBudgetPct = Math.min(100, Math.round((exportedTokens / TOKEN_BUDGET_SOFT_CAP) * 100));
    const tokenBudgetBarColor =
        exportedTokens <= 400
            ? 'bg-emerald-500'
            : exportedTokens <= 800
                ? 'bg-amber-500'
                : 'bg-rose-500';

    return (
        <div className="w-full max-w-7xl mx-auto space-y-5">
            <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
            </div>

            {/* Privacy & Quick Actions Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>
                        <strong>100% Client-Side AI Schema Studio:</strong> Design MCP 2025-06, OpenAI Strict, Claude &amp; Gemini tool schemas locally with zero API keys or uploads.
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleUndo}
                        disabled={past.length === 0}
                        title="Undo (Ctrl+Z)"
                        aria-label="Undo last schema change"
                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Undo
                    </button>
                    <button
                        type="button"
                        onClick={handleRedo}
                        disabled={future.length === 0}
                        title="Redo (Ctrl+Shift+Z)"
                        aria-label="Redo schema change"
                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Redo
                    </button>
                    <button
                        type="button"
                        onClick={() => void handleCopyShareLink()}
                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> : <Share2 className="w-3.5 h-3.5" aria-hidden="true" />}
                        {copiedShare ? 'Link Copied' : 'Share Schema Link'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset
                    </button>
                </div>
            </div>

            {/* P1-05: Visible Dismissible Undo Toast (normal document flow — AdSense safe) */}
            {undoToast && (
                <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-blue-900 dark:text-blue-200"
                >
                    <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                        <span>{undoToast}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleUndo}
                            disabled={past.length === 0}
                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Undo
                        </button>
                        <button
                            type="button"
                            onClick={() => setUndoToast(null)}
                            aria-label="Dismiss notification"
                            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 rounded-lg p-1.5 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}

            {/* Live Multi-Provider Compatibility & Token Overhead Banner */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-4 min-w-0">
                        <div
                            className={`flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black shrink-0 ${GRADE_STYLE[audit.grade] || 'bg-slate-700 text-white'
                                }`}
                            aria-label={`Schema quality grade ${audit.grade}`}
                        >
                            {audit.grade}
                        </div>
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                                    Schema Quality: {audit.score} / 100
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                                    <Cpu className="w-3 h-3" aria-hidden="true" /> ~{audit.estimatedTokens} prompt tokens
                                </span>
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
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
                                        {p.compatible ? (
                                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                        ) : (
                                            <AlertCircle className="w-3 h-3" aria-hidden="true" />
                                        )}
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
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                            <Wrench className="w-4 h-4" aria-hidden="true" />
                            1-Click Auto-Fix All Providers
                        </button>
                    )}
                </div>

                {/* 1-Click Presets */}
                <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                        8 Enterprise AI Tool Presets
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {AI_TOOL_PRESETS.map((preset) => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleLoadPreset(preset.id)}
                                className="min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Split-Pane Studio on Desktop (xl: 7 cols Workbench + 5 cols Exporter), Stacked on Mobile */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: Main 4-Tab Workbench */}
                <div className="xl:col-span-7 min-w-0 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-5 py-3">
                        <div
                            role="tablist"
                            aria-label="Schema studio views"
                            className="flex flex-wrap items-center gap-1.5"
                        >
                            {(
                                [
                                    ['builder', 'Visual Schema Builder', Layers],
                                    ['audit', `16-Rule Linter (${audit.findings.length})`, AlertTriangle],
                                    ['validator', 'Live Payload Validator', Play],
                                    ['import', '3-Way Reverse Import', ClipboardPaste],
                                ] as const
                            ).map(([tabId, label, Icon]) => {
                                const selected = activeTab === tabId;
                                return (
                                    <button
                                        key={tabId}
                                        ref={(el) => {
                                            tabRefs.current[tabId] = el;
                                        }}
                                        id={`kt-tab-${tabId}`}
                                        role="tab"
                                        type="button"
                                        aria-selected={selected}
                                        aria-controls={`kt-panel-${tabId}`}
                                        tabIndex={selected ? 0 : -1}
                                        onClick={() => setActiveTab(tabId)}
                                        onKeyDown={(e) => handleTabKeyDown(e, tabId)}
                                        className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl px-3 py-2 text-xs font-bold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${selected
                                                ? 'bg-blue-600 text-white'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                        <button
                            type="button"
                            onClick={() => exporterRef.current?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })}
                            className="xl:hidden inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                            Jump to Code
                        </button>
                    </div>

                    {/* TAB 1: Visual Schema Builder */}
                    {activeTab === 'builder' && (
                        <div
                            id="kt-panel-builder"
                            role="tabpanel"
                            aria-labelledby="kt-tab-builder"
                            className="p-4 sm:p-5 space-y-5"
                        >
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                <div className="md:col-span-5 space-y-1">
                                    <label
                                        htmlFor="kt-tool-name"
                                        className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400"
                                    >
                                        Tool Name (snake_case)
                                    </label>
                                    <input
                                        id="kt-tool-name"
                                        type="text"
                                        value={def.name}
                                        onChange={(e) => commitDef((p) => ({ ...p, name: e.target.value }))}
                                        className="w-full min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-base sm:text-xs font-bold text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    />
                                </div>
                                <div className="md:col-span-7 space-y-1">
                                    <label
                                        htmlFor="kt-tool-title"
                                        className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400"
                                    >
                                        MCP Display Title
                                    </label>
                                    <input
                                        id="kt-tool-title"
                                        type="text"
                                        value={def.title || ''}
                                        onChange={(e) => commitDef((p) => ({ ...p, title: e.target.value }))}
                                        placeholder="e.g. Search Knowledge Base"
                                        className="w-full min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    />
                                </div>
                                <div className="md:col-span-12 space-y-1">
                                    <label
                                        htmlFor="kt-tool-description"
                                        className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400"
                                    >
                                        LLM Tool Description
                                    </label>
                                    <input
                                        id="kt-tool-description"
                                        type="text"
                                        value={def.description}
                                        onChange={(e) => commitDef((p) => ({ ...p, description: e.target.value }))}
                                        className="w-full min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    />
                                </div>
                            </div>

                            {/* MCP Annotations, Output Schema & Strict Mode Toggles */}
                            <div
                                id="kt-annotations-panel"
                                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 px-4 py-3 space-y-2.5 text-xs"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <label className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={def.strict}
                                                onChange={(e) => commitDef((p) => ({ ...p, strict: e.target.checked }))}
                                                className="rounded text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                                            />
                                            OpenAI strict: true
                                        </label>
                                        <label className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(def.includeOutputSchema)}
                                                onChange={(e) =>
                                                    commitDef((p) => ({ ...p, includeOutputSchema: e.target.checked }))
                                                }
                                                className="rounded text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                                            />
                                            MCP outputSchema
                                        </label>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowAnnotations((s) => !s)}
                                        aria-expanded={showAnnotations}
                                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg px-2"
                                    >
                                        MCP Annotations
                                        {showAnnotations ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
                                    </button>
                                </div>

                                {showAnnotations && (
                                    <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-200/80 dark:border-slate-800">
                                        {(
                                            [
                                                ['readOnlyHint', 'readOnlyHint', 'Tool does not modify external state'],
                                                ['destructiveHint', 'destructiveHint', 'Tool may delete or mutate critical data'],
                                                ['idempotentHint', 'idempotentHint', 'Repeated identical calls have same effect'],
                                                ['openWorldHint', 'openWorldHint', 'Tool interacts with external/open-world systems'],
                                            ] as const
                                        ).map(([key, label, tip]) => (
                                            <label
                                                key={key}
                                                title={tip}
                                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 font-mono text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={def.annotations[key]}
                                                    onChange={(e) =>
                                                        commitDef((p) => ({
                                                            ...p,
                                                            annotations: { ...p.annotations, [key]: e.target.checked },
                                                        }))
                                                    }
                                                    className="rounded text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                                                />
                                                {label}
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Parameters Tree */}
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Input Parameters ({def.properties.length})
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => handleAddProperty()}
                                        className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 sm:py-1.5 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    >
                                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                        Add Parameter
                                    </button>
                                </div>

                                {def.properties.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
                                        <p className="text-xs text-slate-600 dark:text-slate-400">
                                            No input parameters yet. Add a parameter or load a preset above to get started.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => handleAddProperty()}
                                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                        >
                                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                            Add First Parameter
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {def.properties.map((node, idx) =>
                                            renderPropertyEditor(node, idx, def.properties.length, 0)
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: Multi-Provider Linter */}
                    {activeTab === 'audit' && (
                        <div
                            id="kt-panel-audit"
                            role="tabpanel"
                            aria-labelledby="kt-tab-audit"
                            className="p-4 sm:p-5 space-y-3"
                        >
                            {audit.findings.length === 0 ? (
                                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
                                    <div>
                                        <div className="font-bold text-sm">
                                            100% Multi-Provider Compliant (Grade {audit.grade})
                                        </div>
                                        <p className="text-xs">
                                            Zero errors across MCP, OpenAI Strict, Anthropic Claude, and Google Gemini.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                audit.findings.map((f) => (
                                    <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => handleJumpToFinding(f.path)}
                                        className="w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-4 space-y-1 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <div className="flex flex-wrap items-center gap-2">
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
                                                <span className="font-mono text-slate-600 dark:text-slate-400">
                                                    {f.ruleCode}
                                                </span>
                                                <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                    {f.path}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                                                Jump to field →
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-700 dark:text-slate-300">{f.message}</p>
                                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                            Fix: {f.fixHint}
                                        </p>
                                    </button>
                                ))
                            )}
                        </div>
                    )}

                    {/* TAB 3: Live Tool-Call Payload Validator */}
                    {activeTab === 'validator' && (
                        <div
                            id="kt-panel-validator"
                            role="tabpanel"
                            aria-labelledby="kt-tab-validator"
                            className="p-4 sm:p-5 space-y-5"
                        >
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Simulated LLM Tool-Call Arguments JSON
                                    </h2>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const mock = generateMockToolCallPayload(def);
                                                setPayloadText(mock);
                                                setDebouncedPayloadText(mock);
                                            }}
                                            className="min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                        >
                                            Generate Valid Mock JSON
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const broken = generateBrokenMockToolCallPayload(def);
                                                setPayloadText(broken);
                                                setDebouncedPayloadText(broken);
                                            }}
                                            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:border-rose-500 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                        >
                                            <Bug className="w-3.5 h-3.5" aria-hidden="true" />
                                            Test Invalid Payload
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    rows={10}
                                    aria-label="Simulated LLM tool-call arguments JSON"
                                    value={payloadText}
                                    onChange={(e) => setPayloadText(e.target.value)}
                                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                />
                            </div>

                            <div className="space-y-3">
                                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Real-Time Schema Validation Result
                                </h2>
                                {payloadValidation.valid ? (
                                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-emerald-900 dark:text-emerald-200">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
                                        <div>
                                            <div className="font-bold text-sm">Payload Valid — 0 Schema Violations</div>
                                            <p className="text-xs">
                                                All required fields, types, formats, enums, bounds, and patterns match your schema.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div role="alert" className="space-y-2">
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
                        <div
                            id="kt-panel-import"
                            role="tabpanel"
                            aria-labelledby="kt-tab-import"
                            className="p-4 sm:p-5 space-y-3"
                        >
                            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                                Paste Sample JSON Payload or Existing OpenAI / Claude / MCP / Gemini Tool Schema
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                Engine automatically detects raw JSON payloads, <code className="font-mono">tools[]</code> arrays, OpenAI <code className="font-mono">json_schema</code>, or existing provider schemas (including <code className="font-mono">anyOf</code> nullables), infers types &amp; formats, and loads into the visual builder.
                            </p>

                            {/* Drag-and-Drop .json file bar + 3 Quick Samples */}
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setIsDraggingFile(true);
                                }}
                                onDragLeave={() => setIsDraggingFile(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDraggingFile(false);
                                    handleImportFile(e.dataTransfer.files?.[0] || null);
                                }}
                                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-dashed px-3.5 py-2.5 text-xs transition motion-reduce:transition-none ${isDraggingFile
                                        ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
                                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40'
                                    }`}
                            >
                                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                    <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                                    <span>Drop a <code className="font-mono">.json</code> file here or</span>
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="font-bold text-blue-700 dark:text-blue-300 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                                    >
                                        choose file
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".json,application/json"
                                        className="hidden"
                                        aria-label="Upload JSON schema file"
                                        onChange={(e) => {
                                            handleImportFile(e.target.files?.[0] || null);
                                            e.target.value = '';
                                        }}
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Samples:</span>
                                    {(
                                        [
                                            ['payload', 'Sample Payload'],
                                            ['openai', 'OpenAI Strict'],
                                            ['claude', 'Claude Tool'],
                                        ] as const
                                    ).map(([k, lbl]) => (
                                        <button
                                            key={k}
                                            type="button"
                                            onClick={() => {
                                                setImportText(IMPORT_SAMPLES[k]);
                                                setImportError(null);
                                            }}
                                            className="min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                        >
                                            {lbl}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <textarea
                                rows={9}
                                aria-label="JSON payload or existing AI tool schema to import"
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-base sm:text-xs text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            />
                            <button
                                type="button"
                                onClick={handleReverseImport}
                                className="min-h-[44px] sm:min-h-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                Parse &amp; Load Into Visual Builder
                            </button>
                            {importError && (
                                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                                    {importError}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* RIGHT COLUMN: 10-Target Multi-Provider Code & Schema Exporter */}
                <div
                    ref={exporterRef}
                    className="xl:col-span-5 min-w-0 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-sm space-y-3.5"
                >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                                10-Target AI Tool &amp; SDK Exporter
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                Compile once, deploy across MCP 2025-06, OpenAI Strict, Claude, Gemini, Vercel AI SDK, Zod &amp; Pydantic v2.
                            </p>
                        </div>
                    </div>

                    {/* Primary CTA Row + Per-Target Token Footprint */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => void handleCopyCode()}
                                title="Copy Code (Ctrl+Shift+C)"
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                {copiedCode ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                {copiedCode ? 'Copied!' : 'Copy Code'}
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadCode}
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                Download {exported.fileName}
                            </button>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            ~{exportedTokens} tok
                            {tokenDelta !== 0 && (
                                <span className={tokenDelta > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}>
                                    ({tokenDelta > 0 ? `+${tokenDelta}` : tokenDelta} vs MCP)
                                </span>
                            )}
                        </span>
                    </div>

                    {/* P2-02: Visual Token Budget Bar & Cost Breakdown */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                                Prompt Token Budget (~{exportedTokens} / {TOKEN_BUDGET_SOFT_CAP} tok)
                            </span>
                            <span className="font-mono text-slate-600 dark:text-slate-400">
                                Core schema: ~{audit.estimatedTokens} · Wrapper/SDK: {tokenDelta >= 0 ? `+${tokenDelta}` : tokenDelta}
                            </span>
                        </div>
                        <div
                            className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                            role="progressbar"
                            aria-label="Estimated token budget usage"
                            aria-valuenow={exportedTokens}
                            aria-valuemin={0}
                            aria-valuemax={TOKEN_BUDGET_SOFT_CAP}
                        >
                            <div
                                className={`h-full rounded-full transition-all motion-reduce:transition-none ${tokenBudgetBarColor}`}
                                style={{ width: `${tokenBudgetPct}%` }}
                            />
                        </div>
                    </div>

                    {/* 10 Export Target Pills */}
                    <div
                        role="group"
                        aria-label="Export target format"
                        className="flex flex-wrap gap-1.5"
                    >
                        {EXPORT_TARGETS.map((t) => {
                            const active = exportTarget === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setExportTarget(t.id)}
                                    className={`min-h-[44px] sm:min-h-0 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${active
                                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>

                    <pre className="overflow-x-auto max-h-[460px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed">
                        <code>{exported.code}</code>
                    </pre>

                    {/* P1-04 (Distinctive #1): Per-Target Dialect Transformation Notes */}
                    {transformNotes.length > 0 && (
                        <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 p-3 space-y-2">
                            <button
                                type="button"
                                onClick={() => setShowTransformNotes((s) => !s)}
                                aria-expanded={showTransformNotes}
                                className="w-full flex items-center justify-between text-xs font-bold text-blue-900 dark:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                    Dialect Transformation Notes ({transformNotes.length})
                                </span>
                                {showTransformNotes ? (
                                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                            </button>
                            {showTransformNotes && (
                                <ul className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                                    {transformNotes.map((note, idx) => (
                                        <li key={idx} className="flex items-start gap-1.5">
                                            <span className="font-mono font-bold text-blue-700 dark:text-blue-300 shrink-0">
                                                {note.path}:
                                            </span>
                                            <span>{note.message}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}