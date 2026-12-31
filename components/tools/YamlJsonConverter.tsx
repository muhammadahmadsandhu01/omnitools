'use client';

import React, {
  useState,
  useMemo,
  useRef,
  useCallback,
  useDeferredValue,
  useEffect,
} from 'react';
import {
  FileCode2,
  ArrowLeftRight,
  Copy,
  Check,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
  Layers,
  MessageSquareCode,
  FileSpreadsheet,
  SlidersHorizontal,
  Wand2,
  Info,
  Hash,
  Undo2,
  ChevronDown,
  ChevronRight,
  Terminal,
  Keyboard,
  Network,
  Code2,
  Crosshair,
  Search,
  RotateCcw,
} from 'lucide-react';
import {
  convertAndValidateYamlJson,
  exportYamlJsonAuditCsv,
  exportYamlJsonAuditXlsx,
  formatJsonOutput,
  getDefaultYamlJsonOptions,
  quoteAmbiguousScalarsInYaml,
  YAML_JSON_ENGINE_VERSION,
  YAML_JSON_SAMPLE_PRESETS,
  MAX_SAFE_YAML_JSON_BYTES,
  type YamlJsonConversionOptions,
  type YamlSpecVersion,
  type MultiDocOutputMode,
  type BigIntHandlingMode,
  type DevOpsSchemaType,
  type YamlQuoteStyle,
  type ConversionDirection,
} from '@/lib/yamlJsonConverterEngine';

type OutputTab =
  | 'converted_output'
  | 'diagnostics_linter'
  | 'norway_bigint_xray'
  | 'comments_sidecar'
  | 'multi_doc_explorer';

type OutputViewMode = 'code' | 'tree';
type SnippetLang = 'yq' | 'node' | 'python';

interface UndoEntry {
  rawInput: string;
  direction: ConversionDirection;
  label: string;
}

const BIGINT_SENTINEL_PREFIX = '__KIVARO_BIGINT_RAW__:';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function buildCliSnippet(
  lang: SnippetLang,
  resolvedDirection: 'yaml_to_json' | 'json_to_yaml',
  indentSpaces: number
): string {
  const indent = indentSpaces === 0 ? 0 : indentSpaces;
  if (lang === 'yq') {
    if (resolvedDirection === 'yaml_to_json') {
      return indent === 0
        ? `yq -o=json -I=0 '.' input.yaml > output.json`
        : `yq -o=json -I=${indent} '.' input.yaml > output.json`;
    }
    return `yq -P -o=yaml -I=${indent === 0 ? 2 : indent} '.' input.json > output.yaml`;
  }
  if (lang === 'node') {
    if (resolvedDirection === 'yaml_to_json') {
      return `import fs from 'node:fs';\nimport yaml from 'js-yaml';\n\nconst docs = yaml.loadAll(fs.readFileSync('input.yaml', 'utf8'));\nconst payload = docs.length === 1 ? docs[0] : docs;\nconst out = JSON.stringify(payload${indent === 0 ? '' : `, null, ${indent}`});\nfs.writeFileSync('output.json', out);`;
    }
    return `import fs from 'node:fs';\nimport yaml from 'js-yaml';\n\nconst data = JSON.parse(fs.readFileSync('input.json', 'utf8'));\nconst out = yaml.dump(data, { indent: ${indent === 0 ? 2 : indent}, noRefs: true });\nfs.writeFileSync('output.yaml', out);`;
  }
  if (resolvedDirection === 'yaml_to_json') {
    return `import json, yaml\n\nwith open("input.yaml", encoding="utf-8") as f:\n    docs = list(yaml.safe_load_all(f))\npayload = docs[0] if len(docs) == 1 else docs\nwith open("output.json", "w", encoding="utf-8") as out:\n    json.dump(payload, out${indent === 0 ? ', separators=(",", ":")' : `, indent=${indent}`})`;
  }
  return `import json, yaml\n\nwith open("input.json", encoding="utf-8") as f:\n    data = json.load(f)\nwith open("output.yaml", "w", encoding="utf-8") as out:\n    yaml.safe_dump(data, out, indent=${indent === 0 ? 2 : indent}, sort_keys=False)`;
}

function getK8sDocLabel(doc: unknown, idx: number): string {
  if (doc && typeof doc === 'object' && !Array.isArray(doc)) {
    const rec = doc as Record<string, unknown>;
    const kind = typeof rec.kind === 'string' ? rec.kind : '';
    const meta = rec.metadata as Record<string, unknown> | undefined;
    const name = meta && typeof meta.name === 'string' ? meta.name : '';
    if (kind && name) return `Doc #${idx + 1} · ${kind}/${name}`;
    if (kind) return `Doc #${idx + 1} · ${kind}`;
  }
  return `Document #${idx + 1}`;
}

type TreeExpandMode = 'initial' | 'all' | 'none';

function nodeMatchesQuery(
  name: string,
  value: unknown,
  path: string,
  query: string,
  depth = 0
): boolean {
  if (!query) return true;
  if (name.toLowerCase().includes(query) || path.toLowerCase().includes(query)) {
    return true;
  }
  if (value === null || value === undefined || typeof value !== 'object') {
    return String(value ?? 'null').toLowerCase().includes(query);
  }
  if (depth > 20) return false;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (nodeMatchesQuery(`[${i}]`, value[i], `${path}[${i}]`, query, depth + 1)) {
        return true;
      }
    }
    return false;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (nodeMatchesQuery(k, v, `${path}.${k}`, query, depth + 1)) {
      return true;
    }
  }
  return false;
}

interface TreeNodeProps {
  name: string;
  value: unknown;
  path: string;
  depth: number;
  searchQuery: string;
  expandMode: TreeExpandMode;
  expandGeneration: number;
  onCopyPath: (path: string) => void;
  onCopyValue: (val: unknown, path: string) => void;
}

const JsonTreeNode: React.FC<TreeNodeProps> = React.memo(
  ({
    name,
    value,
    path,
    depth,
    searchQuery,
    expandMode,
    expandGeneration,
    onCopyPath,
    onCopyValue,
  }) => {
    const isExpandable = value !== null && typeof value === 'object';
    const [expanded, setExpanded] = useState<boolean>(() =>
      expandMode === 'all' ? true : expandMode === 'none' ? false : depth < 2
    );

    useEffect(() => {
      if (expandMode === 'all') setExpanded(true);
      else if (expandMode === 'none') setExpanded(false);
      else setExpanded(depth < 2);
    }, [expandMode, expandGeneration, depth]);

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matchesSelfOrChild = useMemo(
      () => nodeMatchesQuery(name, value, path, normalizedQuery),
      [normalizedQuery, name, path, value]
    );

    if (!matchesSelfOrChild) return null;

    if (!isExpandable) {
      let displayVal = String(value);
      let valClass = 'text-slate-700 dark:text-slate-200';
      let typeTag: string = typeof value;

      if (value === null || value === undefined) {
        displayVal = 'null';
        valClass = 'text-slate-500 dark:text-slate-400 italic';
        typeTag = 'null';
      } else if (typeof value === 'boolean') {
        valClass = 'text-amber-700 dark:text-amber-400 font-semibold';
      } else if (typeof value === 'number') {
        valClass = 'text-blue-700 dark:text-blue-400 font-semibold';
      } else if (typeof value === 'string') {
        if (value.startsWith(BIGINT_SENTINEL_PREFIX)) {
          displayVal = value.slice(BIGINT_SENTINEL_PREFIX.length);
          valClass = 'text-purple-700 dark:text-purple-400 font-semibold';
          typeTag = 'bigint';
        } else {
          displayVal = `"${value.length > 96 ? `${value.slice(0, 96)}…` : value}"`;
          valClass = 'text-emerald-700 dark:text-emerald-400';
        }
      }

      return (
        <div
          className="group flex items-center justify-between gap-2 py-1 px-2 rounded hover:bg-slate-100/80 dark:hover:bg-slate-800/70 font-mono text-xs"
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          <div className="min-w-0 truncate">
            <span className="text-slate-800 dark:text-slate-200 font-semibold">{name}</span>
            <span className="text-slate-500 dark:text-slate-400 mx-1">:</span>
            <span className={valClass}>{displayVal}</span>
            <span className="ml-2 text-[10px] text-slate-500 dark:text-slate-400 hidden sm:inline">
              ({typeTag})
            </span>
          </div>
          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => onCopyPath(path)}
              title={`Copy JSONPath: ${path}`}
              className="min-h-[44px] sm:min-h-[24px] px-2 sm:px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-xs sm:text-[10px] font-sans font-medium text-slate-800 dark:text-slate-100 hover:bg-blue-700 hover:text-white cursor-pointer"
            >
              Path
            </button>
            <button
              type="button"
              onClick={() => onCopyValue(value, path)}
              title="Copy value"
              className="min-h-[44px] sm:min-h-[24px] px-2 sm:px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-xs sm:text-[10px] font-sans font-medium text-slate-800 dark:text-slate-100 hover:bg-emerald-700 hover:text-white cursor-pointer"
            >
              Val
            </button>
          </div>
        </div>
      );
    }

    const isArr = Array.isArray(value);
    const entries: Array<[string, unknown, string]> = isArr
      ? (value as unknown[]).map((item, idx) => [`[${idx}]`, item, `${path}[${idx}]`])
      : Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        v,
        /^[a-zA-Z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`,
      ]);

    const openState = normalizedQuery ? true : expanded;

    return (
      <div>
        <div
          className="group flex items-center justify-between gap-2 py-1 px-2 rounded hover:bg-slate-100/80 dark:hover:bg-slate-800/70 font-mono text-xs"
          style={{ paddingLeft: `${depth * 14 + 4}px` }}
        >
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={openState}
            className="min-h-[44px] sm:min-h-[24px] flex items-center gap-1 min-w-0 text-left cursor-pointer"
          >
            {openState ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            )}
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {name}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1 shrink-0">
              {isArr ? `[${entries.length}]` : `{${entries.length}}`}
            </span>
          </button>
          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => onCopyPath(path)}
              title={`Copy JSONPath: ${path}`}
              className="min-h-[44px] sm:min-h-[24px] px-2 sm:px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-xs sm:text-[10px] font-sans font-medium text-slate-800 dark:text-slate-100 hover:bg-blue-700 hover:text-white cursor-pointer"
            >
              Path
            </button>
            <button
              type="button"
              onClick={() => onCopyValue(value, path)}
              title="Copy JSON subtree"
              className="min-h-[44px] sm:min-h-[24px] px-2 sm:px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-xs sm:text-[10px] font-sans font-medium text-slate-800 dark:text-slate-100 hover:bg-emerald-700 hover:text-white cursor-pointer"
            >
              JSON
            </button>
          </div>
        </div>
        {openState && entries.length > 0 && (
          <div>
            {entries.map(([childKey, childVal, childPath]) => (
              <JsonTreeNode
                key={childPath}
                name={childKey}
                value={childVal}
                path={childPath}
                depth={depth + 1}
                searchQuery={searchQuery}
                expandMode={expandMode}
                expandGeneration={expandGeneration}
                onCopyPath={onCopyPath}
                onCopyValue={onCopyValue}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);
JsonTreeNode.displayName = 'JsonTreeNode';

export default function YamlJsonConverter() {
  const [rawInput, setRawInput] = useState<string>(
    () => YAML_JSON_SAMPLE_PRESETS[0].content
  );
  const [options, setOptions] = useState<YamlJsonConversionOptions>(() =>
    getDefaultYamlJsonOptions()
  );
  const [activeTab, setActiveTab] = useState<OutputTab>('converted_output');
  const [outputViewMode, setOutputViewMode] = useState<OutputViewMode>('code');
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(false);
  const [snippetOpen, setSnippetOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [snippetLang, setSnippetLang] = useState<SnippetLang>('yq');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [treeSearch, setTreeSearch] = useState<string>('');
  const [treeExpandMode, setTreeExpandMode] = useState<TreeExpandMode>('initial');
  const [treeExpandGen, setTreeExpandGen] = useState<number>(0);
  const [multiDocFilter, setMultiDocFilter] = useState<string>('');
  const [inputScrollTop, setInputScrollTop] = useState<number>(0);
  const [outputScrollTop, setOutputScrollTop] = useState<number>(0);

  const undoStackRef = useRef<UndoEntry[]>(undoStack);
  useEffect(() => {
    undoStackRef.current = undoStack;
  }, [undoStack]);
  const deferredTreeSearch = useDeferredValue(treeSearch);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inputGutterRef = useRef<HTMLDivElement | null>(null);
  const outputTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const outputGutterRef = useRef<HTMLDivElement | null>(null);
  const dragCounterRef = useRef<number>(0);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const deferredInput = useDeferredValue(rawInput);
  const isComputing = deferredInput !== rawInput;

  const result = useMemo(
    () => convertAndValidateYamlJson(deferredInput, options),
    [deferredInput, options]
  );

  const defaultOpts = useMemo(() => getDefaultYamlJsonOptions(), []);

  const nonDefaultOptionsCount = useMemo(() => {
    let count = 0;
    if (options.yamlSpec !== defaultOpts.yamlSpec) count++;
    if (options.indentSpaces !== defaultOpts.indentSpaces) count++;
    if (options.multiDocMode !== defaultOpts.multiDocMode) count++;
    if (options.resolveMergeKeys !== defaultOpts.resolveMergeKeys) count++;
    if (options.bigintMode !== defaultOpts.bigintMode) count++;
    if (options.preserveCommentsAsJsonc !== defaultOpts.preserveCommentsAsJsonc) count++;
    if (options.sortKeys !== defaultOpts.sortKeys) count++;
    if (options.yamlQuoteStyle !== defaultOpts.yamlQuoteStyle) count++;
    if (options.detectDuplicateKeys !== defaultOpts.detectDuplicateKeys) count++;
    if (options.devOpsSchema !== defaultOpts.devOpsSchema) count++;
    return count;
  }, [options, defaultOpts]);

  const firstFatalError = useMemo(
    () =>
      result.diagnostics.find((d) => d.severity === 'error') ??
      result.diagnostics[0] ??
      null,
    [result.diagnostics]
  );

  const inputLineCount = useMemo(
    () => Math.max(1, rawInput.split(/\r?\n/).length),
    [rawInput]
  );

  const outputLineCount = useMemo(
    () => Math.max(1, (result.outputText || '').split(/\r?\n/).length),
    [result.outputText]
  );

  const availableTabs = useMemo<OutputTab[]>(() => {
    const list: OutputTab[] = [
      'converted_output',
      'diagnostics_linter',
      'norway_bigint_xray',
      'comments_sidecar',
    ];
    if (result.documents.length > 1) {
      list.push('multi_doc_explorer');
    }
    return list;
  }, [result.documents.length]);

  useEffect(() => {
    if (activeTab === 'multi_doc_explorer' && result.documents.length <= 1) {
      setActiveTab('converted_output');
    }
  }, [activeTab, result.documents.length]);

  const showToast = useCallback((msg: string, isError = false) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    if (isError) {
      setErrorMessage(msg);
      setStatusMessage(null);
      toastTimerRef.current = window.setTimeout(() => {
        setErrorMessage(null);
        toastTimerRef.current = null;
      }, 5000);
    } else {
      setStatusMessage(msg);
      setErrorMessage(null);
      toastTimerRef.current = window.setTimeout(() => {
        setStatusMessage(null);
        toastTimerRef.current = null;
      }, 4000);
    }
  }, []);

  const pushUndo = useCallback(
    (label: string) => {
      setUndoStack((prev) =>
        [...prev.slice(-24), { rawInput, direction: options.direction, label }]
      );
    },
    [rawInput, options.direction]
  );

  const handleUndo = useCallback(() => {
    const stack = undoStackRef.current;
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRawInput(last.rawInput);
    setOptions((opts) => ({ ...opts, direction: last.direction }));
    setHighlightedLine(null);
    showToast(`Undid: ${last.label}`);
  }, [showToast]);

  const updateOption = useCallback(
    <K extends keyof YamlJsonConversionOptions>(
      key: K,
      value: YamlJsonConversionOptions[K]
    ) => {
      setOptions((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleResetOptions = useCallback(() => {
    setOptions((prev) => ({
      ...getDefaultYamlJsonOptions(),
      direction: prev.direction,
    }));
    showToast('Reset advanced spec and linter options to defaults.');
  }, [showToast]);

  const handleLoadSample = useCallback(
    (presetId: string) => {
      const preset = YAML_JSON_SAMPLE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      pushUndo(`Load ${preset.badge}`);
      setRawInput(preset.content);
      setOptions((prev) => ({ ...prev, direction: preset.direction }));
      setActiveTab('converted_output');
      setHighlightedLine(null);
      showToast(`Loaded preset: ${preset.badge}`);
    },
    [pushUndo, showToast]
  );

  const handleSwapDirection = useCallback(() => {
    const nextDir: ConversionDirection =
      result.resolvedDirection === 'yaml_to_json' ? 'json_to_yaml' : 'yaml_to_json';
    pushUndo('Swap Input ↔ Output');
    if (result.outputText.trim()) {
      setRawInput(result.outputText);
    }
    setOptions((prev) => ({ ...prev, direction: nextDir }));
    setHighlightedLine(null);
    showToast(
      `Swapped to ${nextDir === 'yaml_to_json' ? 'YAML → JSON' : 'JSON → YAML'} mode.`
    );
  }, [result.resolvedDirection, result.outputText, pushUndo, showToast]);

  const handleAutoQuoteNorwayTraps = useCallback(() => {
    if (result.resolvedDirection !== 'yaml_to_json') return;
    const fixed = quoteAmbiguousScalarsInYaml(rawInput);
    if (fixed !== rawInput) {
      pushUndo('Auto-Quote Norway Traps');
      setRawInput(fixed);
      showToast(
        'Quoted ambiguous YAML 1.1 scalars (NO, yes, on, octals, ports) while preserving block scripts.'
      );
    } else {
      showToast('All ambiguous scalars are already safely quoted.');
    }
  }, [rawInput, result.resolvedDirection, pushUndo, showToast]);

  const handleClear = useCallback(() => {
    if (!rawInput) return;
    pushUndo('Clear Input');
    setRawInput('');
    setHighlightedLine(null);
    showToast('Cleared input editor.');
  }, [rawInput, pushUndo, showToast]);

  const handleCopyOutput = useCallback(async () => {
    if (!result.outputText) return;
    const ok = await copyTextSafe(result.outputText);
    if (ok) {
      setCopiedId('main_output');
      showToast('Copied converted output to clipboard.');
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copiedTimerRef.current = null;
      }, 1800);
    } else {
      showToast('Clipboard access was blocked by the browser. Select text and press Ctrl/Cmd+C.', true);
    }
  }, [result.outputText, showToast]);

  const handleCopyCustom = useCallback(
    async (text: string, id: string, label: string) => {
      const ok = await copyTextSafe(text);
      if (ok) {
        setCopiedId(id);
        showToast(`Copied ${label}.`);
        if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = window.setTimeout(() => {
          setCopiedId(null);
          copiedTimerRef.current = null;
        }, 1600);
      } else {
        showToast('Clipboard access was blocked by the browser.', true);
      }
    },
    [showToast]
  );

  const handleDownloadOutput = useCallback(() => {
    if (!result.outputText) return;
    const isJson = result.resolvedDirection === 'yaml_to_json';
    const ext = isJson
      ? options.multiDocMode === 'ndjson' && result.documents.length > 1
        ? 'ndjson'
        : 'json'
      : 'yaml';
    const mime = isJson ? 'application/json;charset=utf-8' : 'text/yaml;charset=utf-8';
    const blob = new Blob([result.outputText], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kivarotools-converted.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [result.outputText, result.resolvedDirection, result.documents.length, options.multiDocMode]);

  const handleDownloadSingleDoc = useCallback((docText: string, idx: number, label: string) => {
    const safeSlug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([docText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kivarotools-${safeSlug || `doc-${idx + 1}`}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleFileRead = useCallback(
    (file: File) => {
      if (file.size > MAX_SAFE_YAML_JSON_BYTES) {
        showToast(
          `File "${file.name}" (${formatBytes(file.size)}) exceeds the 15 MB browser safety limit.`,
          true
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        pushUndo(`Upload ${file.name}`);
        setRawInput(text);
        setHighlightedLine(null);
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.json') || lower.endsWith('.jsonc') || lower.endsWith('.ndjson')) {
          setOptions((prev) => ({ ...prev, direction: 'json_to_yaml' }));
        } else if (lower.endsWith('.yaml') || lower.endsWith('.yml')) {
          setOptions((prev) => ({ ...prev, direction: 'yaml_to_json' }));
        }
        showToast(`Loaded ${file.name} (${formatBytes(file.size)}) locally.`);
      };
      reader.onerror = () => {
        showToast(`Could not read "${file.name}". Check file permissions and try again.`, true);
      };
      reader.readAsText(file);
    },
    [pushUndo, showToast]
  );

  const handleExportCsv = useCallback(() => {
    const csv = exportYamlJsonAuditCsv(result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kivarotools-yaml-json-audit.csv';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported CWE-1236 safe audit report (.CSV).');
  }, [result, showToast]);

  const handleExportXlsx = useCallback(() => {
    const bytes = exportYamlJsonAuditXlsx(result);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kivarotools-yaml-json-audit.xlsx';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported 3-sheet Excel audit workbook (.XLSX).');
  }, [result, showToast]);

  const jumpToInputLine = useCallback(
    (lineNumber: number) => {
      const safeLine = Math.max(1, Math.min(lineNumber, inputLineCount));
      setHighlightedLine(safeLine);
      const ta = inputTextareaRef.current;
      if (!ta) return;

      let startIdx = 0;
      let currentLine = 1;
      while (currentLine < safeLine && startIdx < rawInput.length) {
        const nl = rawInput.indexOf('\n', startIdx);
        if (nl === -1) {
          startIdx = rawInput.length;
          break;
        }
        startIdx = nl + 1;
        currentLine++;
      }
      let endIdx = rawInput.indexOf('\n', startIdx);
      if (endIdx === -1) endIdx = rawInput.length;
      if (endIdx > startIdx && rawInput[endIdx - 1] === '\r') {
        endIdx--;
      }

      ta.focus();
      ta.setSelectionRange(startIdx, endIdx);

      const lineHeight = 20;
      const targetScrollTop = Math.max(0, (safeLine - 4) * lineHeight);
      ta.scrollTop = targetScrollTop;
      setInputScrollTop(targetScrollTop);
      if (inputGutterRef.current) {
        inputGutterRef.current.scrollTop = targetScrollTop;
      }
      showToast(`Jumped to line ${safeLine}.`);
    },
    [rawInput, inputLineCount, showToast]
  );

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % availableTabs.length;
      else if (e.key === 'ArrowLeft')
        nextIdx = (currentIdx - 1 + availableTabs.length) % availableTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = availableTabs.length - 1;

      if (nextIdx >= 0) {
        e.preventDefault();
        const nextTab = availableTabs[nextIdx];
        setActiveTab(nextTab);
        tabRefs.current[nextTab]?.focus();
      }
    },
    [availableTabs]
  );

  // Global keyboard shortcuts (scoped cleanly to non-conflicting combos)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (snippetOpen) setSnippetOpen(false);
        if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      const targetEl = e.target as HTMLElement | null;
      const isEditableTarget = Boolean(
        targetEl &&
        (targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'INPUT' ||
          targetEl.isContentEditable)
      );

      if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !isEditableTarget) {
        if (undoStackRef.current.length > 0) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSwapDirection();
      } else if (mod && e.altKey && !e.shiftKey && e.key.toLowerCase() === 'c') {
        if (result.outputText) {
          e.preventDefault();
          void handleCopyOutput();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [snippetOpen, shortcutsOpen, handleSwapDirection, handleCopyOutput, handleUndo, result.outputText]);

  const schemaLabelMap: Record<DevOpsSchemaType, string> = {
    auto: 'Auto-Detect',
    none: 'Generic',
    kubernetes: 'Kubernetes',
    docker_compose: 'Docker Compose',
    github_actions: 'GitHub Actions',
    openapi: 'OpenAPI 3.x',
  };

  const cliSnippetCode = useMemo(
    () => buildCliSnippet(snippetLang, result.resolvedDirection, options.indentSpaces),
    [snippetLang, result.resolvedDirection, options.indentSpaces]
  );

  const treeRootValue = useMemo(() => {
    if (result.documents.length === 0) return null;
    return result.documents.length === 1 ? result.documents[0] : result.documents;
  }, [result.documents]);

  const handleCopyTreePath = useCallback(
    (path: string) => {
      void handleCopyCustom(path, `path-${path}`, `JSONPath ${path}`);
    },
    [handleCopyCustom]
  );

  const handleCopyTreeValue = useCallback(
    (val: unknown, path: string) => {
      const serialized =
        typeof val === 'string' && val.startsWith(BIGINT_SENTINEL_PREFIX)
          ? val.slice(BIGINT_SENTINEL_PREFIX.length)
          : typeof val === 'string'
            ? val
            : JSON.stringify(val, null, 2)?.replace(
              new RegExp(`"${BIGINT_SENTINEL_PREFIX}(-?\\d+)"`, 'g'),
              '$1'
            ) || String(val);
      void handleCopyCustom(serialized, `val-${path}`, `value at ${path}`);
    },
    [handleCopyCustom]
  );

  return (
    <div className="kt-yj-root w-full max-w-6xl mx-auto space-y-4">
      <style>{`
        .kt-yj-root {
          --kt-yj-line-h: 20px;
          --kt-yj-surface: #ffffff;
          --kt-yj-surface-subtle: #f8fafc;
          --kt-yj-border: #e2e8f0;
        }
        .dark .kt-yj-root {
          --kt-yj-surface: #0f172a;
          --kt-yj-surface-subtle: #111c33;
          --kt-yj-border: #1e293b;
        }
        .kt-yj-editor {
          line-height: var(--kt-yj-line-h);
          tab-size: 2;
        }
        .kt-yj-gutter {
          line-height: var(--kt-yj-line-h);
          user-select: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .kt-yj-root * {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {errorMessage || statusMessage || ''}
      </div>

      {/* 1. Primary Action Bar (Above the Fold — Beginner-Friendly & Pro-Fast) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Direction Segmented Control */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Conversion direction"
              className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1 border border-slate-200/80 dark:border-slate-700"
            >
              {(
                [
                  { id: 'auto_detect', label: 'Auto' },
                  { id: 'yaml_to_json', label: 'YAML → JSON' },
                  { id: 'json_to_yaml', label: 'JSON → YAML' },
                ] as const
              ).map((item) => {
                const active = options.direction === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateOption('direction', item.id)}
                    className={`min-h-[44px] sm:min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${active
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Client-Side
            </span>
          </div>

          {/* Primary Utility Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSwapDirection}
              title="Swap Input and Output (Ctrl/Cmd+Shift+S)"
              className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-500 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap</span>
            </button>

            {undoStack.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                title={`Undo last action (${undoStack[undoStack.length - 1]?.label})`}
                className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAdvancedOpen((prev) => !prev)}
              aria-expanded={advancedOpen}
              aria-controls="kt-yj-advanced-panel"
              className={`min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${advancedOpen || nonDefaultOptionsCount > 0
                  ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Options</span>
              {nonDefaultOptionsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                  {nonDefaultOptionsCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setSnippetOpen((prev) => !prev);
                setShortcutsOpen(false);
              }}
              aria-expanded={snippetOpen}
              aria-label="CLI and code snippets"
              title="Copy equivalent CLI / Node / Python code"
              className={`min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${snippetOpen
                  ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CLI</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShortcutsOpen((prev) => !prev);
                setSnippetOpen(false);
              }}
              aria-expanded={shortcutsOpen}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts"
              className={`min-h-[44px] sm:min-h-[34px] inline-flex items-center justify-center px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${shortcutsOpen
                  ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!rawInput}
              aria-label="Clear input"
              title="Clear input"
              className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>

        {/* Sample Preset Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Samples:
            </span>
            {YAML_JSON_SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadSample(preset.id)}
                title={preset.description}
                className="min-h-[44px] sm:min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
              >
                {preset.badge}
              </button>
            ))}
          </div>

          {/* Active Spec Summary Pills (Quick glance when Options drawer is collapsed) */}
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono">
              YAML {options.yamlSpec}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono">
              {options.indentSpaces === 0 ? 'Minified' : `${options.indentSpaces}sp`}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
              {schemaLabelMap[result.metrics.detectedSchema]}
            </span>
          </div>
        </div>

        {/* Collapsible Advanced Spec & DevOps Options Panel */}
        {advancedOpen && (
          <div
            id="kt-yj-advanced-panel"
            className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Advanced Spec, BigInt &amp; DevOps Linter Settings</span>
                <span className="text-[10px] font-mono font-normal text-slate-500 dark:text-slate-400">
                  v{YAML_JSON_ENGINE_VERSION}
                </span>
              </div>
              {nonDefaultOptionsCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetOptions}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Defaults
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="kt-yj-yaml-spec"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  YAML Spec Version
                </label>
                <select
                  id="kt-yj-yaml-spec"
                  value={options.yamlSpec}
                  onChange={(e) => updateOption('yamlSpec', e.target.value as YamlSpecVersion)}
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value="1.2">YAML 1.2 Core (Safe — NO stays &quot;NO&quot;)</option>
                  <option value="1.1">YAML 1.1 Legacy (NO → false, 0755 → 493)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kt-yj-multidoc"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  Multi-Doc (---) Mode
                </label>
                <select
                  id="kt-yj-multidoc"
                  value={options.multiDocMode}
                  onChange={(e) =>
                    updateOption('multiDocMode', e.target.value as MultiDocOutputMode)
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value="json_array">JSON Array ([doc1, doc2])</option>
                  <option value="ndjson">NDJSON / JSON Lines (1 doc/line)</option>
                  <option value="first_document">First Document Only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kt-yj-bigint"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  64-Bit BigInt Guard
                </label>
                <select
                  id="kt-yj-bigint"
                  value={options.bigintMode}
                  onChange={(e) =>
                    updateOption('bigintMode', e.target.value as BigIntHandlingMode)
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value="exact_number">Exact Unquoted Number (No Rounding)</option>
                  <option value="string_preserve">Convert BigInt to String (&quot;9007...&quot;)</option>
                  <option value="float_coerce">Standard JS IEEE-754 Float</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kt-yj-schema"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  DevOps Schema Linter
                </label>
                <select
                  id="kt-yj-schema"
                  value={options.devOpsSchema}
                  onChange={(e) =>
                    updateOption('devOpsSchema', e.target.value as DevOpsSchemaType)
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value="auto">Auto-Detect (K8s / Docker / GHA / OpenAPI)</option>
                  <option value="kubernetes">Force Kubernetes Manifest Linter</option>
                  <option value="docker_compose">Force Docker Compose Linter</option>
                  <option value="github_actions">Force GitHub Actions Linter</option>
                  <option value="openapi">Force OpenAPI 3.x Linter</option>
                  <option value="none">Generic YAML / JSON Only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kt-yj-indent"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  Indentation
                </label>
                <select
                  id="kt-yj-indent"
                  value={options.indentSpaces}
                  onChange={(e) =>
                    updateOption('indentSpaces', Number(e.target.value) as 0 | 2 | 4)
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value={2}>2 Spaces</option>
                  <option value={4}>4 Spaces</option>
                  <option value={0}>Minified (0)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="kt-yj-quote-style"
                  className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1"
                >
                  YAML Quote Style
                </label>
                <select
                  id="kt-yj-quote-style"
                  value={options.yamlQuoteStyle}
                  onChange={(e) =>
                    updateOption('yamlQuoteStyle', e.target.value as YamlQuoteStyle)
                  }
                  className="w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                >
                  <option value="minimal">Minimal Quotes (Idiomatic)</option>
                  <option value="double">Double Quotes (&quot;...&quot;)</option>
                  <option value="single">Single Quotes (&apos;...&apos;)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {(
                [
                  {
                    key: 'resolveMergeKeys',
                    label: 'Resolve << Merge Keys',
                    activeCls:
                      'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/50 dark:border-blue-700 dark:text-blue-300',
                  },
                  {
                    key: 'detectDuplicateKeys',
                    label: 'Flag Duplicate Keys',
                    activeCls:
                      'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300',
                  },
                  {
                    key: 'preserveCommentsAsJsonc',
                    label: 'Preserve # ↔ // Comments (JSONC)',
                    activeCls:
                      'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-300',
                  },
                  {
                    key: 'sortKeys',
                    label: 'Sort Keys Alphabetically',
                    activeCls:
                      'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-700 dark:text-indigo-300',
                  },
                ] as const
              ).map((toggle) => {
                const isOn = options[toggle.key];
                return (
                  <button
                    key={toggle.key}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => updateOption(toggle.key, !isOn)}
                    className={`min-h-[44px] sm:min-h-[32px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${isOn
                        ? toggle.activeCls
                        : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                      }`}
                  >
                    {toggle.label}: {isOn ? 'ON' : 'OFF'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Distinctive Feature #3: CLI / Code Snippet Drawer */}
        {snippetOpen && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Equivalent CLI / Code Snippet (
                  {result.resolvedDirection === 'yaml_to_json' ? 'YAML → JSON' : 'JSON → YAML'})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {(['yq', 'node', 'python'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={snippetLang === lang}
                    onClick={() => setSnippetLang(lang)}
                    className={`min-h-[44px] sm:min-h-[28px] px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${snippetLang === lang
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    {lang === 'yq' ? 'yq CLI' : lang === 'node' ? 'Node.js' : 'Python'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyCustom(cliSnippetCode, 'cli_snippet', `${snippetLang} snippet`)
                  }
                  className="min-h-[44px] sm:min-h-[28px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  {copiedId === 'cli_snippet' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Copy
                </button>
              </div>
            </div>
            <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
              {cliSnippetCode}
            </pre>
          </div>
        )}

        {/* Keyboard Shortcuts Reference */}
        {shortcutsOpen && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                  Ctrl/⌘ + Shift + S
                </kbd>
                Swap Input ↔ Output
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                  Ctrl/⌘ + Alt + C
                </kbd>
                Copy Output
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                  Ctrl/⌘ + Z
                </kbd>
                Undo Action (outside editor)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                  ← / →
                </kbd>
                Switch Inspector Tabs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                  Esc
                </kbd>
                Close Popovers
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* 2. Dual-Pane Editor Workbench (Immediately Visible Above the Fold) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT PANE: INPUT EDITOR */}
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            dragCounterRef.current += 1;
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            dragCounterRef.current -= 1;
            if (dragCounterRef.current <= 0) {
              dragCounterRef.current = 0;
              setIsDragging(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragCounterRef.current = 0;
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFileRead(file);
          }}
          className={`relative rounded-2xl border transition-colors bg-white dark:bg-slate-900 shadow-sm flex flex-col overflow-hidden ${isDragging
              ? 'border-blue-500 ring-2 ring-blue-500/30'
              : !result.isValid
                ? 'border-rose-300 dark:border-rose-800'
                : 'border-slate-200 dark:border-slate-800'
            }`}
        >
          {/* Drag-and-drop overlay */}
          {isDragging && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-blue-50/90 dark:bg-blue-950/90 backdrop-blur-xs pointer-events-none">
              <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
              <p className="text-sm font-bold text-blue-900 dark:text-blue-100">
                Drop .YAML, .YML, .JSON, or .JSONC file
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-300">
                Processed 100% locally in your browser (up to 15 MB)
              </p>
            </div>
          )}

          {/* Input Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-800/40">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {result.resolvedDirection === 'yaml_to_json'
                  ? 'YAML Input'
                  : 'JSON / JSONC Input'}
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {inputLineCount}L · {formatBytes(result.metrics.inputBytes)}
              </span>
              {isComputing && (
                <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                  Updating…
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".yaml,.yml,.json,.jsonc,.ndjson,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileRead(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>
            </div>
          </div>

          {/* Virtualized Synchronized Line-Number Gutter + Input Textarea */}
          <div className="flex flex-1 min-h-[380px] sm:min-h-[430px] max-h-[540px] bg-white dark:bg-slate-950/60 overflow-hidden">
            {(() => {
              const startLine = Math.max(1, Math.floor(inputScrollTop / 20) - 4);
              const endLine = Math.min(inputLineCount, startLine + 36);
              const visibleLines: number[] = [];
              for (let ln = startLine; ln <= endLine; ln++) visibleLines.push(ln);
              return (
                <div
                  ref={inputGutterRef}
                  aria-hidden="true"
                  className="kt-yj-gutter w-11 shrink-0 py-3 pr-2 pl-1 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/70 border-r border-slate-200/80 dark:border-slate-800 overflow-hidden"
                >
                  <div
                    className="relative"
                    style={{ height: `${inputLineCount * 20}px` }}
                  >
                    <div
                      style={{ transform: `translateY(${(startLine - 1) * 20}px)` }}
                    >
                      {visibleLines.map((ln) => {
                        const isErrLine =
                          !result.isValid && firstFatalError?.line === ln;
                        const isHiLine = highlightedLine === ln;
                        return (
                          <div
                            key={ln}
                            className={`pr-1 rounded-xs ${isErrLine
                                ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold'
                                : isHiLine
                                  ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold'
                                  : ''
                              }`}
                          >
                            {ln}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            <textarea
              ref={inputTextareaRef}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                if (highlightedLine !== null) setHighlightedLine(null);
              }}
              onScroll={(e) => {
                const top = e.currentTarget.scrollTop;
                setInputScrollTop(top);
                if (inputGutterRef.current) {
                  inputGutterRef.current.scrollTop = top;
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label={
                result.resolvedDirection === 'yaml_to_json'
                  ? 'YAML source input editor'
                  : 'JSON or JSONC source input editor'
              }
              placeholder="Paste YAML, Kubernetes manifests, Docker Compose, GitHub Actions, or JSON/JSONC here — or drop a file..."
              className="kt-yj-editor w-full flex-1 p-3 font-mono text-base sm:text-xs bg-transparent text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 resize-none whitespace-pre overflow-auto"
            />
          </div>

          {/* Inline Fatal Error Banner (Strictly targets first severity === 'error' diagnostic) */}
          {!result.isValid && firstFatalError && (
            <div className="px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/50 border-t border-rose-200 dark:border-rose-800 flex items-start justify-between gap-2.5 text-xs text-rose-800 dark:text-rose-200">
              <div className="flex items-start gap-2 min-w-0">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <div className="min-w-0">
                  <p className="font-bold">
                    Line {firstFatalError.line}, Col {firstFatalError.column}:{' '}
                    {firstFatalError.code}
                  </p>
                  <p className="text-[11px] mt-0.5 break-words">{firstFatalError.message}</p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                    Fix: {firstFatalError.suggestion}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => jumpToInputLine(firstFatalError.line)}
                className="min-h-[44px] sm:min-h-[28px] shrink-0 inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                <Crosshair className="w-3 h-3" />
                Line {firstFatalError.line}
              </button>
            </div>
          )}
        </div>

        {/* RIGHT PANE: OUTPUT & DEVOPS INSPECTOR */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col overflow-hidden">
          {/* WAI-ARIA Tablist Header */}
          <div className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-800/40">
            <div
              role="tablist"
              aria-label="Output and inspector views"
              className="flex flex-wrap items-center gap-1"
            >
              {availableTabs.map((tabId, idx) => {
                const isSelected = activeTab === tabId;
                let label = 'Output';
                let badge: number | null = null;
                let badgeTone = 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
                let icon: React.ReactNode = <Sparkles className="w-3.5 h-3.5" />;

                if (tabId === 'converted_output') {
                  label =
                    result.resolvedDirection === 'yaml_to_json' ? 'JSON Output' : 'YAML Output';
                } else if (tabId === 'diagnostics_linter') {
                  label = 'Linter';
                  icon = <AlertTriangle className="w-3.5 h-3.5" />;
                  if (result.diagnostics.length > 0) {
                    badge = result.diagnostics.length;
                    badgeTone =
                      result.metrics.errorsCount > 0
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200';
                  }
                } else if (tabId === 'norway_bigint_xray') {
                  label = 'Norway & BigInt';
                  icon = <Hash className="w-3.5 h-3.5" />;
                  const count = result.norwayTraps.length + result.bigIntFindings.length;
                  if (count > 0) {
                    badge = count;
                    badgeTone =
                      'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200';
                  }
                } else if (tabId === 'comments_sidecar') {
                  label = 'Comments';
                  icon = <MessageSquareCode className="w-3.5 h-3.5" />;
                  if (result.comments.length > 0) {
                    badge = result.comments.length;
                  }
                } else if (tabId === 'multi_doc_explorer') {
                  label = 'Multi-Doc';
                  icon = <Layers className="w-3.5 h-3.5" />;
                  badge = result.documents.length;
                  badgeTone =
                    'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200';
                }

                return (
                  <button
                    key={tabId}
                    ref={(el) => {
                      tabRefs.current[tabId] = el;
                    }}
                    id={`kt-yj-tab-${tabId}`}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    aria-controls={`kt-yj-panel-${tabId}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tabId)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/60'
                      }`}
                  >
                    {icon}
                    <span>{label}</span>
                    {badge !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : badgeTone
                          }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Output Primary Actions */}
            <div className="flex items-center gap-1.5">
              {activeTab === 'converted_output' && result.documents.length > 0 && (
                <div
                  role="group"
                  aria-label="Output view mode"
                  className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={outputViewMode === 'code'}
                    onClick={() => setOutputViewMode('code')}
                    className={`min-h-[44px] sm:min-h-[26px] inline-flex items-center gap-1 px-2 rounded-md text-[11px] font-semibold cursor-pointer ${outputViewMode === 'code'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    <Code2 className="w-3 h-3" />
                    Code
                  </button>
                  <button
                    type="button"
                    aria-pressed={outputViewMode === 'tree'}
                    onClick={() => setOutputViewMode('tree')}
                    className={`min-h-[44px] sm:min-h-[26px] inline-flex items-center gap-1 px-2 rounded-md text-[11px] font-semibold cursor-pointer ${outputViewMode === 'tree'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    <Network className="w-3 h-3" />
                    Tree
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleCopyOutput()}
                disabled={!result.outputText}
                title="Copy Output (Ctrl/Cmd+Alt+C)"
                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 cursor-pointer"
              >
                {copiedId === 'main_output' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'main_output' ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOutput}
                disabled={!result.outputText}
                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {result.resolvedDirection === 'yaml_to_json'
                    ? options.multiDocMode === 'ndjson' && result.documents.length > 1
                      ? '.NDJSON'
                      : '.JSON'
                    : '.YAML'}
                </span>
              </button>
            </div>
          </div>

          {/* TAB 1: CONVERTED OUTPUT (CODE OR INTERACTIVE TREE) */}
          {activeTab === 'converted_output' && (
            <div
              id="kt-yj-panel-converted_output"
              role="tabpanel"
              aria-labelledby="kt-yj-tab-converted_output"
              className="flex-1 flex flex-col min-h-[380px] sm:min-h-[430px] max-h-[540px] overflow-hidden"
            >
              {!rawInput.trim() ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-50/40 dark:bg-slate-950/40">
                  <FileCode2 className="w-8 h-8 text-slate-300 dark:text-slate-700" />
                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Ready to convert YAML &amp; JSON
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Paste your config on the left, drop a file, or try a DevOps sample below.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {YAML_JSON_SAMPLE_PRESETS.slice(0, 3).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleLoadSample(preset.id)}
                        className="min-h-[44px] sm:min-h-[34px] px-3 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 cursor-pointer"
                      >
                        Try {preset.badge}
                      </button>
                    ))}
                  </div>
                </div>
              ) : outputViewMode === 'code' ? (
                <div className="flex flex-1 overflow-hidden bg-slate-50/40 dark:bg-slate-950/50">
                  {(() => {
                    const outStart = Math.max(1, Math.floor(outputScrollTop / 20) - 4);
                    const outEnd = Math.min(outputLineCount, outStart + 36);
                    const outVisible: number[] = [];
                    for (let ln = outStart; ln <= outEnd; ln++) outVisible.push(ln);
                    return (
                      <div
                        ref={outputGutterRef}
                        aria-hidden="true"
                        className="kt-yj-gutter w-11 shrink-0 py-3 pr-2 pl-1 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-900/70 border-r border-slate-200/80 dark:border-slate-800 overflow-hidden"
                      >
                        <div
                          className="relative"
                          style={{ height: `${outputLineCount * 20}px` }}
                        >
                          <div
                            style={{ transform: `translateY(${(outStart - 1) * 20}px)` }}
                          >
                            {outVisible.map((ln) => (
                              <div key={ln} className="pr-1">
                                {ln}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  <textarea
                    ref={outputTextareaRef}
                    readOnly
                    value={
                      result.isValid
                        ? result.outputText
                        : '// Fix the syntax error highlighted on the left to generate valid output.'
                    }
                    onScroll={(e) => {
                      const top = e.currentTarget.scrollTop;
                      setOutputScrollTop(top);
                      if (outputGutterRef.current) {
                        outputGutterRef.current.scrollTop = top;
                      }
                    }}
                    spellCheck={false}
                    aria-label={
                      result.resolvedDirection === 'yaml_to_json'
                        ? 'Converted JSON output'
                        : 'Converted YAML output'
                    }
                    className="kt-yj-editor w-full flex-1 p-3 font-mono text-base sm:text-xs bg-transparent text-slate-900 dark:text-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 resize-none whitespace-pre overflow-auto"
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-slate-950/50">
                  <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={treeSearch}
                        onChange={(e) => setTreeSearch(e.target.value)}
                        aria-label="Filter tree keys or values"
                        placeholder="Filter keys, paths, or values..."
                        className="w-full min-h-[44px] sm:min-h-[28px] pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTreeExpandMode('all');
                          setTreeExpandGen((g) => g + 1);
                        }}
                        className="min-h-[44px] sm:min-h-[26px] px-2.5 rounded-md text-xs sm:text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Expand All
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTreeExpandMode('none');
                          setTreeExpandGen((g) => g + 1);
                        }}
                        className="min-h-[44px] sm:min-h-[26px] px-2.5 rounded-md text-xs sm:text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Collapse
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2.5">
                    {!result.isValid ? (
                      <div className="p-6 text-center text-xs text-rose-700 dark:text-rose-300">
                        Fix the syntax error highlighted on the left to inspect the parsed tree.
                      </div>
                    ) : treeRootValue !== null ? (
                      <JsonTreeNode
                        name={result.documents.length > 1 ? `Stream (${result.documents.length} docs)` : 'root'}
                        value={treeRootValue}
                        path="$"
                        depth={0}
                        searchQuery={deferredTreeSearch}
                        expandMode={treeExpandMode}
                        expandGeneration={treeExpandGen}
                        onCopyPath={handleCopyTreePath}
                        onCopyValue={handleCopyTreeValue}
                      />
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 p-4 text-center">
                        No parsed tree available.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DIAGNOSTICS & DEVOPS LINTER */}
          {activeTab === 'diagnostics_linter' && (
            <div
              id="kt-yj-panel-diagnostics_linter"
              role="tabpanel"
              aria-labelledby="kt-yj-tab-diagnostics_linter"
              className="p-4 space-y-2.5 overflow-y-auto min-h-[380px] sm:min-h-[430px] max-h-[540px]"
            >
              {result.diagnostics.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    Zero Syntax or DevOps Linter Issues
                  </p>
                  <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1">
                    Validated cleanly against{' '}
                    {schemaLabelMap[result.metrics.detectedSchema]} schema rules.
                  </p>
                </div>
              ) : (
                result.diagnostics.map((d) => (
                  <div
                    key={d.id}
                    className={`p-3 rounded-xl border text-xs ${d.severity === 'error'
                        ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30'
                        : d.severity === 'warning'
                          ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                          : 'border-blue-200 bg-blue-50/70 dark:border-blue-900 dark:bg-blue-950/30'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold uppercase tracking-wide text-[11px] flex items-center gap-1.5 text-slate-900 dark:text-white">
                        {d.severity === 'error' ? (
                          <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                        ) : d.severity === 'warning' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        )}
                        {d.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => jumpToInputLine(d.line)}
                        className="min-h-[44px] sm:min-h-[24px] inline-flex items-center gap-1 px-2.5 sm:px-2 py-0.5 rounded-md font-mono text-xs sm:text-[11px] bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
                      >
                        <Crosshair className="w-3 h-3" />
                        L{d.line}:C{d.column}
                      </button>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200 font-medium">{d.message}</p>
                    {d.keyPath && (
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                        Path: {d.keyPath}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                      <strong>Fix:</strong> {d.suggestion}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: NORWAY 1.1 VS 1.2 DIFF X-RAY & 64-BIT BIGINT */}
          {activeTab === 'norway_bigint_xray' && (
            <div
              id="kt-yj-panel-norway_bigint_xray"
              role="tabpanel"
              aria-labelledby="kt-yj-tab-norway_bigint_xray"
              className="p-4 space-y-3 overflow-y-auto min-h-[380px] sm:min-h-[430px] max-h-[540px]"
            >
              {result.norwayTraps.length > 0 && result.resolvedDirection === 'yaml_to_json' && (
                <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-amber-900 dark:text-amber-200">
                    <strong>{result.norwayTraps.length} YAML 1.1 vs. 1.2 coercion difference(s)</strong>{' '}
                    detected. Currently evaluating under{' '}
                    <span className="font-mono font-bold">YAML {options.yamlSpec}</span>.
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateOption('yamlSpec', options.yamlSpec === '1.2' ? '1.1' : '1.2')
                      }
                      className="min-h-[44px] sm:min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 cursor-pointer"
                    >
                      Preview YAML {options.yamlSpec === '1.2' ? '1.1' : '1.2'}
                    </button>
                    <button
                      type="button"
                      onClick={handleAutoQuoteNorwayTraps}
                      className="min-h-[44px] sm:min-h-[28px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold bg-amber-700 hover:bg-amber-800 text-white cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      Auto-Quote All
                    </button>
                  </div>
                </div>
              )}

              {result.norwayTraps.length === 0 && result.bigIntFindings.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
                  <ShieldCheck className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No YAML 1.1 Norway Traps or Unsafe 64-Bit Integers Found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    All scalars behave identically across YAML 1.1 and YAML 1.2 parsers.
                  </p>
                </div>
              ) : (
                <>
                  {result.norwayTraps.map((trap) => (
                    <div
                      key={trap.id}
                      className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/80 bg-white dark:bg-slate-900 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-amber-800 dark:text-amber-300 truncate">
                          {trap.keyPath} = {trap.rawToken}
                        </span>
                        <button
                          type="button"
                          onClick={() => jumpToInputLine(trap.line)}
                          className="min-h-[44px] sm:min-h-[24px] inline-flex items-center gap-1 px-2.5 sm:px-2 py-0.5 rounded-md font-mono text-xs sm:text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer shrink-0"
                        >
                          <Crosshair className="w-3 h-3" />
                          Line {trap.line}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                        <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
                          <div className="text-[10px] font-sans font-bold text-emerald-700 dark:text-emerald-400">
                            YAML 1.2 ({trap.yaml12Type})
                          </div>
                          <div className="text-slate-900 dark:text-emerald-200 mt-0.5">
                            {trap.yaml12Value}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70">
                          <div className="text-[10px] font-sans font-bold text-rose-700 dark:text-rose-400">
                            YAML 1.1 ({trap.yaml11Type})
                          </div>
                          <div className="text-slate-900 dark:text-rose-200 mt-0.5">
                            {trap.yaml11Value}
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {trap.reason}
                      </p>
                    </div>
                  ))}

                  {result.bigIntFindings.map((b, bIdx) => (
                    <div
                      key={`${b.line}-${b.keyPath}-${bIdx}`}
                      className="p-3 rounded-xl border border-purple-200 dark:border-purple-900/80 bg-purple-50/40 dark:bg-purple-950/20 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-purple-800 dark:text-purple-300 truncate">
                          64-Bit BigInt: {b.keyPath}
                        </span>
                        <button
                          type="button"
                          onClick={() => jumpToInputLine(b.line)}
                          className="min-h-[44px] sm:min-h-[24px] inline-flex items-center gap-1 px-2.5 sm:px-2 py-0.5 rounded-md font-mono text-xs sm:text-[11px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-purple-200 dark:border-purple-800 cursor-pointer shrink-0"
                        >
                          <Crosshair className="w-3 h-3" />
                          Line {b.line}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Exact:
                          </span>{' '}
                          {b.exactDigits}
                        </div>
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800">
                          <span className="text-rose-700 dark:text-rose-400 font-semibold">
                            JS Float Loss:
                          </span>{' '}
                          {b.truncatedFloat}
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* TAB 4: COMMENTS SIDECAR */}
          {activeTab === 'comments_sidecar' && (
            <div
              id="kt-yj-panel-comments_sidecar"
              role="tabpanel"
              aria-labelledby="kt-yj-tab-comments_sidecar"
              className="p-4 space-y-2 overflow-y-auto min-h-[380px] sm:min-h-[430px] max-h-[540px]"
            >
              {result.comments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  No <code>#</code> or <code>{'//'}</code> comments detected in the current input.
                </p>
              ) : (
                result.comments.map((c, idx) => (
                  <div
                    key={`${c.line}-${idx}`}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-start justify-between gap-2.5 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => jumpToInputLine(c.line)}
                        className="min-h-[44px] sm:min-h-[24px] inline-flex items-center px-2.5 sm:px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-mono text-xs sm:text-[11px] font-bold shrink-0 hover:bg-blue-200 cursor-pointer"
                      >
                        L{c.line}
                      </button>
                      <span className="font-mono text-slate-700 dark:text-slate-200 break-words">
                        {c.text}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 5: MULTI-DOC STREAM EXPLORER (P2-2: K8s Labels + Quick Filter + Per-Doc Copy/Download) */}
          {activeTab === 'multi_doc_explorer' && result.documents.length > 1 && (
            <div
              id="kt-yj-panel-multi_doc_explorer"
              role="tabpanel"
              aria-labelledby="kt-yj-tab-multi_doc_explorer"
              className="flex-1 flex flex-col overflow-hidden min-h-[380px] sm:min-h-[430px] max-h-[540px]"
            >
              {(() => {
                const q = multiDocFilter.trim().toLowerCase();
                const docEntries = result.documents.map((doc, idx) => {
                  const docLabel = getK8sDocLabel(doc, idx);
                  const formattedDoc = formatJsonOutput(
                    [doc],
                    { ...options, multiDocMode: 'first_document' },
                    options.preserveCommentsAsJsonc && idx === 0 ? result.comments : []
                  );
                  return { doc, idx, docLabel, formattedDoc };
                });
                const filteredDocs = q
                  ? docEntries.filter(
                    (item) =>
                      item.docLabel.toLowerCase().includes(q) ||
                      item.formattedDoc.toLowerCase().includes(q)
                  )
                  : docEntries;

                return (
                  <>
                    <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={multiDocFilter}
                          onChange={(e) => setMultiDocFilter(e.target.value)}
                          aria-label="Filter documents by kind, name, or content"
                          placeholder="Filter by kind, name, or content..."
                          className="w-full min-h-[44px] sm:min-h-[28px] pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-base sm:text-xs text-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                        Showing {filteredDocs.length} of {docEntries.length}
                      </span>
                    </div>

                    <div className="p-4 space-y-3 overflow-y-auto flex-1">
                      {filteredDocs.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                          No documents match &quot;{multiDocFilter}&quot;.
                        </p>
                      ) : (
                        filteredDocs.map(({ idx, docLabel, formattedDoc }) => {
                          const copyKey = `doc-${idx}`;
                          return (
                            <div
                              key={idx}
                              className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                            >
                              <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                                <span className="truncate">{docLabel}</span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyCustom(formattedDoc, copyKey, docLabel)
                                    }
                                    className="min-h-[44px] sm:min-h-[26px] inline-flex items-center gap-1 px-2.5 sm:px-2 rounded-md text-xs sm:text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
                                  >
                                    {copiedId === copyKey ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    Copy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadSingleDoc(formattedDoc, idx, docLabel)
                                    }
                                    className="min-h-[44px] sm:min-h-[26px] inline-flex items-center gap-1 px-2.5 sm:px-2 rounded-md text-xs sm:text-[11px] font-semibold bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-900 cursor-pointer"
                                  >
                                    <Download className="w-3 h-3" />
                                    .JSON
                                  </button>
                                </div>
                              </div>
                              <pre className="p-3 text-[11px] font-mono bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 overflow-x-auto max-h-56">
                                {formattedDoc}
                              </pre>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* 3. Compact Telemetry & Enterprise Audit Bar (Below Editor — Zero Fold Clutter) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          {/* Status */}
          <div className="flex items-center gap-1.5">
            {result.isValid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span
              className={`font-bold ${result.isValid
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
                }`}
            >
              {result.isValid ? 'Valid' : `${result.metrics.errorsCount} Error(s)`}
            </span>
            <span className="text-slate-500 dark:text-slate-400">·</span>
            <span className="text-slate-600 dark:text-slate-300">
              {schemaLabelMap[result.metrics.detectedSchema]}
            </span>
          </div>

          {/* Docs & Keys */}
          <div className="text-slate-600 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">
              {result.metrics.documentCount}
            </strong>{' '}
            doc{result.metrics.documentCount === 1 ? '' : 's'} ·{' '}
            <strong className="text-slate-900 dark:text-white">
              {result.metrics.totalKeysCount}
            </strong>{' '}
            keys · depth {result.metrics.maxNestingDepth}
          </div>

          {/* Anchors & Merges */}
          {(result.metrics.anchorsDefinedCount > 0 ||
            result.metrics.mergeKeysResolvedCount > 0) && (
              <div className="text-blue-700 dark:text-blue-400 font-medium">
                {result.metrics.anchorsDefinedCount} &amp; ·{' '}
                {result.metrics.mergeKeysResolvedCount} &lt;&lt; merged
              </div>
            )}

          {/* BigInt */}
          {result.metrics.bigIntCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('norway_bigint_xray')}
              className="text-purple-700 dark:text-purple-400 font-semibold hover:underline cursor-pointer"
            >
              {result.metrics.bigIntCount} BigInt guarded
            </button>
          )}

          {/* Parse Speed */}
          <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            {result.metrics.executionTimeMs}ms · {formatBytes(result.metrics.outputBytes)} out
          </div>
        </div>

        {/* Right Actions: Auto-Quote CTA + Audit Exports */}
        <div className="flex flex-wrap items-center gap-2">
          {result.metrics.norwayTrapsCount > 0 &&
            result.resolvedDirection === 'yaml_to_json' && (
              <button
                type="button"
                onClick={handleAutoQuoteNorwayTraps}
                className="min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold bg-amber-700 hover:bg-amber-800 text-white shadow-xs transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Auto-Quote {result.metrics.norwayTrapsCount} Norway Trap
                {result.metrics.norwayTrapsCount === 1 ? '' : 's'}
              </button>
            )}

          <button
            type="button"
            onClick={handleExportCsv}
            title="Export CWE-1236 Safe Audit CSV"
            className="min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Audit .CSV
          </button>

          <button
            type="button"
            onClick={handleExportXlsx}
            title="Export 3-Sheet Excel Audit Workbook"
            className="min-h-[44px] sm:min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-xl text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Audit .XLSX
          </button>
        </div>
      </div>

      {/* 4. Status / Error Toast with Quick Undo */}
      {(statusMessage || errorMessage) && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${errorMessage
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
            }`}
        >
          <div className="flex items-center gap-2">
            {errorMessage ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{errorMessage || statusMessage}</span>
          </div>
          {undoStack.length > 0 && !errorMessage && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// END OF FILE: YamlJsonConverter.tsx