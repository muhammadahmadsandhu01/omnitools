'use client';

import React, { useCallback, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  Globe,
  Info,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  BOT_LIST_VERSION,
  LLMS_ENGINE_VERSION,
  applyAutoFixProposal,
  canDownloadDeliverables,
  normalizeHostForDomainCompare,
  sanitizeSafeHttpUrl,
  sanitizeSingleLineText,
  sanitizeSummaryBlockquote,
  applyGeoPreset,
  calculateTokenBudget,
  compileLlmsTxt,
  compileRobotsTxt,
  compileSingleDeliverable,
  convertHtmlToCleanMarkdown,
  createEmptyGeoWorkspace,
  exportGeoInventoryCsv,
  exportGeoInventoryXlsx,
  generateLinkId,
  generateSampleGeoProject,
  humanizeUrlSlugToTitleAndDescription,
  isValidHttpUrl,
  parseExistingLlmsTxt,
  parseExistingRobotsTxt,
  parseSitemapXmlOrUrlListWithMeta,
  proposeAutoFixGeoWorkspace,
  validateGeoWorkspace,
  verifyRobotsTxtRfc9309Safety,
  type AiBotPermission,
  type AiCrawlerRole,
  type DownloadGateStatus,
  type GeoAutoFixProposal,
  type GeoDeliverableKey,
  type GeoLintIssue,
  type GeoPresetId,
  type GeoWorkspaceState,
  type LlmsLinkItem,
  type LlmsSectionCategory,
  type Rfc9309VerificationResult,
  type TokenBudgetReport,
} from '@/lib/llmsTxtGeneratorEngine';


// ============================================================================
// 1. SHARED WORKSPACE STATE (PHASE 2 — UNDO/REDO, LOCALSTORAGE, LIVE INSPECT)
// ============================================================================

export type StudioViewMode = 'simple' | 'advanced';
export type SimpleGoalId = 'create' | 'check' | 'bots';
export type GeoWorkbenchTab =
  | 'llms_builder'
  | 'crawler_matrix'
  | 'validator_linter'
  | 'full_txt_compiler'
  | 'export_studio';

export interface LiveDraftResponse {
  mode: 'draft';
  siteUrl: string;
  projectName: string;
  summaryBlockquote: string;
  sitemapUrl: string;
  discoveredSitemaps: string[];
  links: LlmsLinkItem[];
  fetchedPages: number;
  warnings: string[];
  cached?: boolean;
}

export interface LiveValidateResponse {
  mode: 'validate';
  siteUrl: string;
  llmsTxt: {
    found: boolean;
    status: number | null;
    url?: string;
    finalUrl?: string;
    redirects?: number;
    byteLength?: number;
    hasUtf8Bom?: boolean;
    contentType?: string;
    isTextOrMarkdown?: boolean;
    contentTypeWarning?: string | null;
    contentTypeError?: string | null;
    rawContent?: string;
    rawText?: string;
    error?: string;
  };
  llmsFullTxt: {
    found: boolean;
    status: number | null;
    url?: string;
    byteLength?: number;
  };
  robotsTxt: {
    found: boolean;
    status: number | null;
    url?: string;
    rawContent?: string;
    blockedAiSearchBots?: string[];
    rfc9309: Rfc9309VerificationResult | null;
  };
  validation?: { lintIssues: ReturnType<typeof validateGeoWorkspace>['lintIssues']; healthScore: number } | null;
  healthScore?: number;
  lintIssues?: ReturnType<typeof validateGeoWorkspace>['lintIssues'];
  linkChecks: Array<{
    url: string;
    title?: string;
    status: number | null;
    ok: boolean;
    error?: string;
  }>;
  totalLinksFound?: number;
  parsedWorkspace?: Partial<GeoWorkspaceState>;
  cached?: boolean;
}

interface WorkspaceHistoryState {
  past: Array<{ workspace: GeoWorkspaceState; isSampleData: boolean; activeSampleId: string | null }>;
  present: {
    workspace: GeoWorkspaceState;
    isSampleData: boolean;
    activeSampleId: string | null;
  };
  future: Array<{ workspace: GeoWorkspaceState; isSampleData: boolean; activeSampleId: string | null }>;
}

type HistoryAction =
  | {
      type: 'SET_WORKSPACE';
      updater: (prev: GeoWorkspaceState) => GeoWorkspaceState;
      recordHistory?: boolean;
      clearSampleIfUrlChanged?: boolean;
    }
  | {
      type: 'REPLACE_WORKSPACE';
      workspace: GeoWorkspaceState;
      isSampleData: boolean;
      activeSampleId: string | null;
      recordHistory?: boolean;
    }
  | { type: 'HYDRATE'; workspace: GeoWorkspaceState; isSampleData: boolean; activeSampleId: string | null }
  | { type: 'UNDO' }
  | { type: 'REDO' };

const MAX_HISTORY = 15;
const WORKSPACE_STORAGE_KEY = 'kivaro_llms_workspace_v2';
const VIEW_MODE_STORAGE_KEY = 'kivaro_llms_view_mode_v2';

function createInitialHistory(): WorkspaceHistoryState {
  return {
    past: [],
    present: {
      workspace: createEmptyGeoWorkspace(),
      isSampleData: false,
      activeSampleId: null,
    },
    future: [],
  };
}

function historyReducer(state: WorkspaceHistoryState, action: HistoryAction): WorkspaceHistoryState {
  switch (action.type) {
    case 'HYDRATE':
      return {
        past: [],
        present: {
          workspace: action.workspace,
          isSampleData: action.isSampleData,
          activeSampleId: action.activeSampleId,
        },
        future: [],
      };
    case 'SET_WORKSPACE': {
      const nextWorkspace = action.updater(state.present.workspace);
      if (nextWorkspace === state.present.workspace) return state;
      const hasSampleLinks = nextWorkspace.links.some((l) => l.origin === 'sample');
      const nextPresent = {
        workspace: nextWorkspace,
        isSampleData: hasSampleLinks,
        activeSampleId: hasSampleLinks ? state.present.activeSampleId : null,
      };
      if (action.recordHistory === false) {
        return { ...state, present: nextPresent };
      }
      const nextPast = [...state.past, state.present].slice(-MAX_HISTORY);
      return { past: nextPast, present: nextPresent, future: [] };
    }
    case 'REPLACE_WORKSPACE': {
      const nextPresent = {
        workspace: action.workspace,
        isSampleData: action.isSampleData,
        activeSampleId: action.activeSampleId,
      };
      if (action.recordHistory === false) {
        return { ...state, present: nextPresent };
      }
      const nextPast = [...state.past, state.present].slice(-MAX_HISTORY);
      return { past: nextPast, present: nextPresent, future: [] };
    }
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY),
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: state.future.slice(1),
      };
    }
    default:
      return state;
  }
}

/**
 * Privacy-safe client analytics: emits ONLY non-PII event names & safe categorical fields.
 * Never logs user URLs, project titles, or file contents.
 */
export function trackLlmsEvent(
  eventName:
    | 'view_switched'
    | 'simple_goal_selected'
    | 'auto_fill_requested'
    | 'auto_fill_succeeded'
    | 'auto_fill_failed'
    | 'live_check_requested'
    | 'preset_applied'
    | 'sample_loaded'
    | 'auto_fix_applied'
    | 'file_downloaded'
    | 'workspace_reset',
  meta?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;
  try {
    const safeMeta = meta ? { ...meta } : {};
    window.dispatchEvent(new CustomEvent('kivaro:llms_event', { detail: { event: eventName, ...safeMeta } }));
    const w = window as unknown as {
      gtag?: (cmd: string, name: string, params?: Record<string, unknown>) => void;
      plausible?: (name: string, opts?: { props?: Record<string, unknown> }) => void;
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', `llms_${eventName}`, safeMeta);
    }
    if (typeof w.plausible === 'function') {
      w.plausible(`llms_${eventName}`, { props: safeMeta });
    }
  } catch {
    // Analytics must never throw
  }
}

export function useLlmsWorkspace() {
  const [history, dispatch] = useReducer(historyReducer, undefined, createInitialHistory);
  const [viewMode, setViewModeState] = useState<StudioViewMode>('simple');
  const [simpleGoal, setSimpleGoal] = useState<SimpleGoalId>('create');
  const [activeTab, setActiveTab] = useState<GeoWorkbenchTab>('llms_builder');
  const [hydrated, setHydrated] = useState(false);

  const [statusBanner, setStatusBanner] = useState<{
    message: string;
    canUndo?: boolean;
    tone?: 'info' | 'success' | 'warning';
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [liveLoading, setLiveLoading] = useState<'draft' | 'validate' | null>(null);
  const [liveValidateResult, setLiveValidateResult] = useState<LiveValidateResponse | null>(null);
  const [customPricePer1M, setCustomPricePer1M] = useState<string>('');
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
  const [pendingDraftConfirm, setPendingDraftConfirm] = useState<{
    draft: LiveDraftResponse;
    apply: () => void;
  } | null>(null);
  const [pendingAutoFix, setPendingAutoFix] = useState<GeoAutoFixProposal | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { workspace, isSampleData, activeSampleId } = history.present;

  // Hydrate viewMode (?view=advanced|simple takes precedence over localStorage) & workspace
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const paramView = params.get('view');
      if (paramView === 'advanced' || paramView === 'simple') {
        setViewModeState(paramView);
      } else {
        const savedView = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
        if (savedView === 'advanced' || savedView === 'simple') {
          setViewModeState(savedView);
        }
      }

      const rawSaved = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved) as {
          version?: number;
          workspace?: GeoWorkspaceState;
          isSampleData?: boolean;
          activeSampleId?: string | null;
        };
        if (parsed?.version === 2 && parsed.workspace && Array.isArray(parsed.workspace.bots)) {
          dispatch({
            type: 'HYDRATE',
            workspace: parsed.workspace,
            isSampleData: Boolean(parsed.isSampleData),
            activeSampleId: parsed.activeSampleId ?? null,
          });
        }
      }
    } catch {
      // Ignore corrupt localStorage and start clean
    } finally {
      setHydrated(true);
    }
  }, []);

  // Debounced localStorage save (400ms)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        window.localStorage.setItem(
          WORKSPACE_STORAGE_KEY,
          JSON.stringify({
            version: 2,
            workspace,
            isSampleData,
            activeSampleId,
            savedAt: Date.now(),
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 400);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [hydrated, workspace, isSampleData, activeSampleId]);

  const setViewMode = useCallback((mode: StudioViewMode) => {
    setViewModeState(mode);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
      } catch {
        // ignore
      }
    }
    trackLlmsEvent('view_switched', { mode });
  }, []);

  const updateWorkspace = useCallback(
    (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState, recordHistory = true) => {
      setErrorMessage(null);
      dispatch({ type: 'SET_WORKSPACE', updater, recordHistory });
    },
    [],
  );

  const replaceWorkspace = useCallback(
    (next: GeoWorkspaceState, opts?: { isSampleData?: boolean; activeSampleId?: string | null }) => {
      setErrorMessage(null);
      dispatch({
        type: 'REPLACE_WORKSPACE',
        workspace: next,
        isSampleData: opts?.isSampleData ?? false,
        activeSampleId: opts?.activeSampleId ?? null,
      });
    },
    [],
  );

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
    setStatusBanner({ message: 'Undid last workspace change.', tone: 'info' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
    setStatusBanner({ message: 'Redid workspace change.', tone: 'info' });
  }, []);

  const resetWorkspace = useCallback(() => {
    dispatch({
      type: 'REPLACE_WORKSPACE',
      workspace: createEmptyGeoWorkspace(),
      isSampleData: false,
      activeSampleId: null,
      recordHistory: true,
    });
    setLiveValidateResult(null);
    setAutoFillNotice(null);
    setErrorMessage(null);
    setStatusBanner({ message: 'Workspace reset to an empty state.', canUndo: true, tone: 'info' });
  }, []);

  const clearSavedData = useCallback(() => {
    try {
      window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
      window.localStorage.removeItem(VIEW_MODE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    dispatch({
      type: 'HYDRATE',
      workspace: createEmptyGeoWorkspace(),
      isSampleData: false,
      activeSampleId: null,
    });
    setLiveValidateResult(null);
    setAutoFillNotice(null);
    setErrorMessage(null);
    setStatusBanner({
      message: 'Cleared all saved browser data and reset the workspace.',
      tone: 'info',
    });
  }, []);

  const loadSample = useCallback((sampleId: 'saas_dev_platform' | 'ecommerce_storefront' | 'media_research_publisher') => {
    const sample = generateSampleGeoProject(sampleId);
    dispatch({
      type: 'REPLACE_WORKSPACE',
      workspace: sample,
      isSampleData: true,
      activeSampleId: sampleId,
      recordHistory: true,
    });
    setErrorMessage(null);
    setStatusBanner({
      message: `Loaded labelled sample (${sample.projectName}). Replace the URL with your own domain before publishing.`,
      tone: 'warning',
    });
    trackLlmsEvent('sample_loaded', { sampleId });
  }, []);

  const handleApplyPreset = useCallback((presetId: GeoPresetId) => {
    dispatch({
      type: 'SET_WORKSPACE',
      updater: (prev) => applyGeoPreset(presetId, prev),
      recordHistory: true,
      clearSampleIfUrlChanged: false,
    });
    setStatusBanner({
      message: 'Updated AI bot rules and governance preset.',
      tone: 'success',
    });
    trackLlmsEvent('preset_applied', { presetId });
  }, []);

  const openAutoFixModal = useCallback(() => {
    const proposal = proposeAutoFixGeoWorkspace(workspace);
    if (proposal.blockingIssue) {
      setErrorMessage(proposal.blockingIssue);
      setStatusBanner(null);
      return;
    }
    if (proposal.changes.length === 0) {
      setStatusBanner({
        message: 'No automatic fixes needed — your workspace already passes all auto-fixable checks.',
        tone: 'success',
      });
      return;
    }
    setPendingAutoFix(proposal);
  }, [workspace]);

  const confirmAutoFix = useCallback(
    (selectedChangeIds: string[]) => {
      const result = applyAutoFixProposal(workspace, selectedChangeIds);
      if (result.blockingIssue) {
        setErrorMessage(result.blockingIssue);
        setPendingAutoFix(null);
        return;
      }
      dispatch({
        type: 'REPLACE_WORKSPACE',
        workspace: result.workspace,
        isSampleData,
        activeSampleId,
        recordHistory: true,
      });
      setPendingAutoFix(null);
      setStatusBanner({
        message: `Applied ${result.appliedCount} selected auto-fix change${result.appliedCount === 1 ? '' : 's'}.`,
        canUndo: true,
        tone: 'success',
      });
      trackLlmsEvent('auto_fix_applied', { count: result.appliedCount });
    },
    [workspace, isSampleData, activeSampleId],
  );

  // Phase 5 live inspect endpoint call
  const runLiveInspect = useCallback(
    async (rawUrl: string, mode: 'draft' | 'validate'): Promise<LiveDraftResponse | LiveValidateResponse | null> => {
      const trimmed = rawUrl.trim();
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      if (!isValidHttpUrl(normalized)) {
        setErrorMessage('Enter a valid public domain or URL (for example, https://yourdomain.com).');
        return null;
      }

      setErrorMessage(null);
      setLiveLoading(mode);
      trackLlmsEvent(mode === 'draft' ? 'auto_fill_requested' : 'live_check_requested');

      try {
        const res = await fetch('/api/llms-inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: normalized, mode }),
        });
        const data = (await res.json()) as {
          error?: string | { code?: string; message?: string };
          code?: string;
        } & (LiveDraftResponse | LiveValidateResponse);

        if (!res.ok) {
          if (mode === 'draft') trackLlmsEvent('auto_fill_failed', { status: res.status });
          const errMsg =
            typeof data.error === 'string'
              ? data.error
              : data.error?.message || `Live inspection failed (HTTP ${res.status}).`;
          setErrorMessage(errMsg);
          return null;
        }

        if (mode === 'draft') {
          const rawDraft = data as LiveDraftResponse;
          // Client-side sanitization of untrusted remote draft data (A2, A3)
          const safeSiteUrl = sanitizeSafeHttpUrl(rawDraft.siteUrl) || normalized;
          const safeProjectName = sanitizeSingleLineText(rawDraft.projectName || '', 120);
          const safeSummary = sanitizeSummaryBlockquote(rawDraft.summaryBlockquote || '', 360);
          const sanitizedLinks: LlmsLinkItem[] = (rawDraft.links || [])
            .map((l): LlmsLinkItem | null => {
              const safeUrl = sanitizeSafeHttpUrl(l.url);
              if (!safeUrl) return null;
              const safeTitle = sanitizeSingleLineText(l.title || 'Page', 120) || 'Page';
              const safeDesc = sanitizeSingleLineText(l.description || '', 300);
              const safeSec = sanitizeSingleLineText(String(l.section || 'Core Documentation'), 80) || 'Core Documentation';
              return {
                ...l,
                id: l.id || generateLinkId(),
                title: safeTitle,
                url: safeUrl,
                description: safeDesc,
                section: safeSec,
                origin: 'remote' as const,
              };
            })
            .filter((item): item is LlmsLinkItem => item !== null);

          const draft: LiveDraftResponse = {
            ...rawDraft,
            siteUrl: safeSiteUrl,
            projectName: safeProjectName,
            summaryBlockquote: safeSummary,
            links: sanitizedLinks,
          };

          const prevHost = normalizeHostForDomainCompare(workspace.siteUrl);
          const nextHost = normalizeHostForDomainCompare(safeSiteUrl);
          const hostChanged = Boolean(prevHost && nextHost && prevHost !== nextHost);
          const hasUserLinks = workspace.links.some((l) => l.origin === 'user' || (!l.origin && !isSampleData));

          const applyDraftNow = () => {
            let nextLinks: LlmsLinkItem[];
            if (draft.links.length > 0) {
              nextLinks = draft.links;
            } else if (hostChanged) {
              // Clear old links on cross-host 0-link draft (undoable) (A3)
              nextLinks = [];
            } else {
              nextLinks = workspace.links;
            }

            dispatch({
              type: 'REPLACE_WORKSPACE',
              workspace: {
                ...workspace,
                projectName: draft.projectName || workspace.projectName,
                siteUrl: draft.siteUrl,
                summaryBlockquote: draft.summaryBlockquote || workspace.summaryBlockquote,
                sitemapUrl: draft.sitemapUrl || `${draft.siteUrl.replace(/\/+$/, '')}/sitemap.xml`,
                links: nextLinks,
              },
              isSampleData: false,
              activeSampleId: null,
              recordHistory: true,
            });
            setAutoFillNotice('Auto-filled text comes from your site. Review it before publishing.');
            trackLlmsEvent('auto_fill_succeeded', { linkCount: draft.links.length });
            if (draft.links.length === 0) {
              setStatusBanner({
                message: 'No pages found automatically. Add pages manually or paste your sitemap.',
                canUndo: true,
                tone: 'warning',
              });
            } else {
              setStatusBanner({
                message: `Auto-filled ${draft.links.length} page${draft.links.length === 1 ? '' : 's'} from ${new URL(draft.siteUrl).hostname}.`,
                canUndo: true,
                tone: 'success',
              });
            }
          };

          if (hasUserLinks && (draft.links.length > 0 || hostChanged)) {
            setPendingDraftConfirm({ draft, apply: applyDraftNow });
          } else {
            applyDraftNow();
          }
          return draft;
        } else {
          const report = data as LiveValidateResponse;
          setLiveValidateResult(report);
          setStatusBanner({
            message: report.llmsTxt.found
              ? `Live check complete: /llms.txt found (Health Score ${report.validation?.healthScore ?? report.healthScore ?? 0}/100).`
              : report.llmsTxt.contentTypeError
              ? `Live check complete: /llms.txt ${report.llmsTxt.contentTypeError}.`
              : `Live check complete: no /llms.txt found yet at ${new URL(report.siteUrl).hostname}.`,
            tone: report.llmsTxt.found ? 'success' : 'warning',
          });
          return report;
        }
      } catch {
        if (mode === 'draft') trackLlmsEvent('auto_fill_failed', { reason: 'network' });
        setErrorMessage(
          'Could not reach /api/llms-inspect. You can still build or validate manually 100% in your browser.',
        );
        return null;
      } finally {
        setLiveLoading(null);
      }
    },
    [workspace],
  );

  // Lazy & deferred derived values: avoid recomputing heavy outputs on every keystroke
  const deferredWorkspace = useDeferredValue(workspace);
  const llmsTxt = useMemo(() => compileLlmsTxt(deferredWorkspace), [deferredWorkspace]);
  const robotsTxt = useMemo(() => compileRobotsTxt(deferredWorkspace), [deferredWorkspace]);
  const validation = useMemo(() => validateGeoWorkspace(deferredWorkspace), [deferredWorkspace]);
  const rfc9309Verification = useMemo(
    () => verifyRobotsTxtRfc9309Safety(robotsTxt, deferredWorkspace.globalDisallowPaths),
    [robotsTxt, deferredWorkspace.globalDisallowPaths],
  );
  const isValidatorVisible = viewMode === 'advanced' && activeTab === 'validator_linter';
  const tokenBudget: TokenBudgetReport = useMemo(() => {
    if (!isValidatorVisible) {
      return {
        llmsTxtChars: 0,
        llmsTxtBytes: 0,
        llmsTxtWords: 0,
        llmsTxtTokens: 0,
        optionalSectionTokens: 0,
        optionalSectionPercent: 0,
        llmsFullTxtChars: 0,
        llmsFullTxtBytes: 0,
        llmsFullTxtWords: 0,
        llmsFullTxtTokens: 0,
        llmsCtxTxtTokens: 0,
        sectionBreakdown: [],
        modelComparisons: [],
      };
    }
    const llmsFullTxt = compileSingleDeliverable(deferredWorkspace, 'llmsFullTxt');
    const llmsCtxTxt = compileSingleDeliverable(deferredWorkspace, 'llmsCtxTxt');
    const parsedPrice = customPricePer1M.trim() !== '' ? Number.parseFloat(customPricePer1M) : null;
    const validPrice = parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : null;
    return calculateTokenBudget(deferredWorkspace, llmsTxt, llmsFullTxt, llmsCtxTxt, validPrice);
  }, [isValidatorVisible, deferredWorkspace, llmsTxt, customPricePer1M]);

  const compileDeliverable = useCallback(
    (key: GeoDeliverableKey) => {
      if (key === 'llmsTxt') return llmsTxt;
      if (key === 'robotsTxt') return robotsTxt;
      return compileSingleDeliverable(workspace, key);
    },
    [workspace, llmsTxt, robotsTxt],
  );

  const hasValidSiteUrl = useMemo(() => isValidHttpUrl(workspace.siteUrl), [workspace.siteUrl]);
  const downloadGate = useMemo(
    () => canDownloadDeliverables(deferredWorkspace, validation.lintIssues),
    [deferredWorkspace, validation.lintIssues],
  );
  const canDownload = downloadGate.allowed;

  return {
    workspace,
    isSampleData,
    activeSampleId,
    viewMode,
    setViewMode,
    simpleGoal,
    setSimpleGoal,
    activeTab,
    setActiveTab,
    hydrated,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    updateWorkspace,
    replaceWorkspace,
    resetWorkspace,
    clearSavedData,
    loadSample,
    handleApplyPreset,
    customPricePer1M,
    setCustomPricePer1M,
    autoFillNotice,
    setAutoFillNotice,
    pendingDraftConfirm,
    setPendingDraftConfirm,
    downloadGate,
    statusBanner,
    setStatusBanner,
    errorMessage,
    setErrorMessage,
    pendingAutoFix,
    setPendingAutoFix,
    openAutoFixModal,
    confirmAutoFix,
    liveLoading,
    liveValidateResult,
    setLiveValidateResult,
    runLiveInspect,
    llmsTxt,
    robotsTxt,
    validation,
    rfc9309Verification,
    tokenBudget,
    compileDeliverable,
    hasValidSiteUrl,
    canDownload,
  };
}

// ============================================================================
// 2. SHARED MODALS & INSTALL GUIDE (PHASES 1e & 3)
// ============================================================================

interface AutoFixDiffModalProps {
  proposal: GeoAutoFixProposal;
  onCancel: () => void;
  onApply: (selectedChangeIds: string[]) => void;
}

function AutoFixDiffModal({ proposal, onCancel, onApply }: AutoFixDiffModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    proposal.changes.filter((c) => c.safeDefault).map((c) => c.id),
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="autofix-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 id="autofix-modal-title" className="text-base font-bold text-gray-900 dark:text-white">
                Review Auto-Fix Changes ({proposal.changes.length})
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Choose which proposed fixes to apply. Explicit bot permission changes are unchecked by default.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close auto-fix preview"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {proposal.changes.map((change) => {
            const checked = selectedSet.has(change.id);
            return (
              <label
                key={change.id}
                className={`block cursor-pointer rounded-xl border p-3.5 transition ${
                  checked
                    ? 'border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
                    : 'border-gray-200 bg-gray-50/60 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleId(change.id)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {change.title}
                      </span>
                      {!change.safeDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          <ShieldAlert className="h-3 w-3" />
                          Opt-in policy change
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-slate-400">{change.reason}</p>
                    <div className="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-2">
                      <div className="rounded-lg bg-rose-50 p-2 font-mono text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                        <span className="block text-[10px] font-sans font-bold uppercase tracking-wide opacity-75">
                          Before
                        </span>
                        <span className="break-words">{change.before || '(empty)'}</span>
                      </div>
                      <div className="rounded-lg bg-emerald-50 p-2 font-mono text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <span className="block text-[10px] font-sans font-bold uppercase tracking-wide opacity-75">
                          After
                        </span>
                        <span className="break-words">{change.after || '(removed)'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-xs text-gray-600 dark:text-slate-400">
            {selectedIds.length} of {proposal.changes.length} changes selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => onApply(selectedIds)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Apply {selectedIds.length} Fix{selectedIds.length === 1 ? '' : 'es'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface InstallGuideCardProps {
  siteUrl: string;
}

type PlatformKey = 'wordpress' | 'nextjs' | 'shopify' | 'cpanel';

const PLATFORMS: Array<{
  id: PlatformKey;
  label: string;
  steps: string[];
  verifyNote: string;
}> = [
  {
    id: 'wordpress',
    label: 'WordPress',
    steps: [
      'Download llms.txt from this tool.',
      'Open your hosting File Manager (or SFTP) and navigate to your site root folder (usually public_html/).',
      'Upload llms.txt directly beside wp-config.php and robots.txt (do not put it inside wp-content).',
    ],
    verifyNote: 'Visit https://yourdomain.com/llms.txt in a browser to confirm it returns plain text (HTTP 200).',
  },
  {
    id: 'nextjs',
    label: 'Next.js / Vercel / Cloudflare',
    steps: [
      'Save the downloaded file to public/llms.txt in your repository root.',
      'If you generate llms.txt dynamically, use the Next.js Route Handler in Advanced → Exports.',
      'Commit and deploy; public/llms.txt is served automatically at /llms.txt.',
    ],
    verifyNote: 'Confirm Content-Type is text/plain or text/markdown and that /llms.txt is not redirected to /.',
  },
  {
    id: 'shopify',
    label: 'Shopify',
    steps: [
      'Shopify restricts arbitrary root file uploads on standard plans, so upload llms.txt under Content → Files in Shopify Admin.',
      'Copy the generated CDN file URL, then add a URL Redirect in Online Store → Navigation → View URL Redirects from /llms.txt to that file URL (or serve it via Cloudflare Workers / Hydrogen).',
    ],
    verifyNote: 'Test /llms.txt in an incognito window to verify the redirect resolves cleanly.',
  },
  {
    id: 'cpanel',
    label: 'cPanel / Static Host',
    steps: [
      'Open File Manager → public_html (or your static site root directory such as dist/ or _site/).',
      'Upload llms.txt (and optionally robots.txt) to the root directory with UTF-8 encoding.',
      'Ensure your .htaccess or web server config does not block .txt files.',
    ],
    verifyNote: 'Check https://yourdomain.com/llms.txt — it should display Markdown text immediately.',
  },
];

function InstallGuideCard({ siteUrl }: InstallGuideCardProps) {
  const [platform, setPlatform] = useState<PlatformKey>('wordpress');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const current = PLATFORMS.find((p) => p.id === platform) || PLATFORMS[0];
  const verifyUrl = siteUrl.trim()
    ? `${siteUrl.trim().replace(/\/+$/, '')}/llms.txt`
    : 'https://yourdomain.com/llms.txt';

  const handleCopyVerify = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Where to upload llms.txt on your site
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Hosting platform guide">
          {PLATFORMS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={platform === item.id}
              onClick={() => setPlatform(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                platform === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-gray-700 dark:text-slate-300">
        {current.steps.map((step, idx) => (
          <li key={idx}>{step}</li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
        <span className="break-all font-mono text-gray-700 dark:text-slate-300">
          Verify URL: <strong>{verifyUrl}</strong>
        </span>
        <button
          type="button"
          onClick={handleCopyVerify}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedUrl ? 'Copied' : 'Copy URL'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 3. SIMPLE FLOW — BEGINNER VIEW (PHASE 3)
// ============================================================================

interface SimpleFlowProps {
  workspace: GeoWorkspaceState;
  simpleGoal: SimpleGoalId;
  setSimpleGoal: (goal: SimpleGoalId) => void;
  llmsTxt: string;
  robotsTxt: string;
  healthScore: number;
  lintIssues: GeoLintIssue[];
  hasValidSiteUrl: boolean;
  canDownload: boolean;
  downloadGate: DownloadGateStatus;
  isSampleData: boolean;
  autoFillNotice: string | null;
  liveLoading: 'draft' | 'validate' | null;
  liveValidateResult: LiveValidateResponse | null;
  onSiteUrlChange: (normalizedUrl: string) => void;
  onUpdateWorkspace: (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState, recordHistory?: boolean) => void;
  onReplaceWorkspace: (ws: GeoWorkspaceState, opts?: { isSampleData?: boolean; activeSampleId?: string | null }) => void;
  onApplyPreset: (preset: GeoPresetId) => void;
  onRunLiveInspect: (url: string, mode: 'draft' | 'validate') => Promise<unknown>;
  onDownloadText: (filename: string, content: string, mime?: string) => void;
  onOpenAutoFix: () => void;
  onSwitchToAdvanced: (tab?: GeoWorkbenchTab) => void;
  onLoadSample: (id: 'saas_dev_platform' | 'ecommerce_storefront' | 'media_research_publisher') => void;
}

const SIMPLE_GOALS: { id: SimpleGoalId; title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'create', title: 'Create my llms.txt', subtitle: 'Build a clean guide for AI assistants in 3 short steps.', icon: FileText },
  { id: 'check', title: 'Check my site', subtitle: 'See if your live /llms.txt is reachable and valid.', icon: Search },
  { id: 'bots', title: 'Control AI bots', subtitle: 'Pick a simple robots.txt policy for AI crawlers.', icon: Bot },
];

const SIMPLE_BOT_PRESETS: { id: GeoPresetId; title: string; badge: string; summary: string }[] = [
  {
    id: 'geo_max_visibility',
    title: 'Allow AI search, block training',
    badge: 'Recommended',
    summary: 'Lets AI search and citation bots read your site while asking bulk training scrapers to stay out.',
  },
  {
    id: 'open_source_max_reach',
    title: 'Allow AI search and training',
    badge: 'Open',
    summary: 'Allows both AI search assistants and model training crawlers to read your public pages.',
  },
  {
    id: 'total_ai_lockdown',
    title: 'Block all AI crawlers',
    badge: 'Strict',
    summary: 'Asks every known AI search, fetcher, and training bot to stay out while keeping Google/Bing search.',
  },
];

function SimpleFlow({
  workspace,
  simpleGoal,
  setSimpleGoal,
  llmsTxt,
  robotsTxt,
  healthScore,
  lintIssues,
  hasValidSiteUrl,
  canDownload,
  downloadGate,
  isSampleData,
  autoFillNotice,
  liveLoading,
  liveValidateResult,
  onSiteUrlChange,
  onUpdateWorkspace,
  onApplyPreset,
  onRunLiveInspect,
  onDownloadText,
  onOpenAutoFix,
  onSwitchToAdvanced,
  onLoadSample,
}: SimpleFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [domainInput, setDomainInput] = useState(workspace.siteUrl || '');
  const [checkUrlInput, setCheckUrlInput] = useState(workspace.siteUrl || '');
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);
  const [downloadedRecently, setDownloadedRecently] = useState(false);

  const [newPageUrl, setNewPageUrl] = useState('');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageDesc, setNewPageDesc] = useState('');
  const [pageError, setPageError] = useState<string | null>(null);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkUrlsText, setBulkUrlsText] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const siteUrlInputRef = useRef<HTMLInputElement | null>(null);
  const projectNameInputRef = useRef<HTMLInputElement | null>(null);
  const goalRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (workspace.siteUrl && workspace.siteUrl !== domainInput) {
      setDomainInput(workspace.siteUrl);
    }
    if (workspace.siteUrl && !checkUrlInput) {
      setCheckUrlInput(workspace.siteUrl);
    }
  }, [workspace.siteUrl]);

  const step1Valid = hasValidSiteUrl && !lintIssues.some((i) => i.ruleCode === 'PLACEHOLDER_DOMAIN_IN_OUTPUT' && workspace.siteUrl && /example|localhost|\.test|\.invalid|yourdomain/i.test(workspace.siteUrl));

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDomainSync = (val: string) => {
    setDomainInput(val);
    const trimmed = val.trim();
    const normalized =
      trimmed && !/^https?:\/\//i.test(trimmed) && trimmed.includes('.') ? `https://${trimmed}` : trimmed;
    onSiteUrlChange(normalized);
  };

  const handleGoalKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % SIMPLE_GOALS.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + SIMPLE_GOALS.length) % SIMPLE_GOALS.length;
    if (nextIdx !== null) {
      e.preventDefault();
      setSimpleGoal(SIMPLE_GOALS[nextIdx].id);
      goalRefs.current[nextIdx]?.focus();
    }
  };

  const jumpToField = (target?: 'siteUrl' | 'projectName' | 'links' | 'robots') => {
    if (target === 'robots') {
      setSimpleGoal('bots');
      return;
    }
    setSimpleGoal('create');
    if (target === 'links') {
      setStep(2);
    } else {
      setStep(1);
      setTimeout(() => {
        if (target === 'projectName') projectNameInputRef.current?.focus();
        else siteUrlInputRef.current?.focus();
      }, 40);
    }
  };

  const handleAddSimplePage = () => {
    setPageError(null);
    const rawUrl = newPageUrl.trim();
    if (!rawUrl) {
      setPageError('Enter a page URL (for example, /pricing or https://your-site.com/docs).');
      return;
    }
    const base = workspace.siteUrl.trim().replace(/\/+$/, '');
    let finalUrl = rawUrl;
    if (rawUrl.startsWith('/')) {
      if (!isValidHttpUrl(base)) {
        setPageError('Enter your website address in Step 1 first so relative paths can be resolved.');
        return;
      }
      finalUrl = `${base}${rawUrl}`;
    } else if (!/^https?:\/\//i.test(rawUrl)) {
      finalUrl = `https://${rawUrl}`;
    }
    const safeUrl = sanitizeSafeHttpUrl(finalUrl);
    if (!safeUrl) {
      setPageError('Only valid http:// or https:// page URLs are allowed.');
      return;
    }
    const inferred = humanizeUrlSlugToTitleAndDescription(safeUrl, workspace.projectName || 'Website');
    const title = sanitizeSingleLineText(newPageTitle.trim() || inferred.title, 120);
    const description = sanitizeSingleLineText(newPageDesc.trim(), 300);
    const newItem: LlmsLinkItem = {
      id: generateLinkId(),
      title,
      url: safeUrl,
      description,
      section: inferred.section,
      includedInLlmsTxt: true,
      includedInFullTxt: inferred.section !== 'Optional',
      fullMarkdownContent: `### ${title}\n\nSource URL: ${safeUrl}${description ? `\n\n${description}` : ''}`,
      priorityScore: 0.8,
      origin: 'user',
    };
    onUpdateWorkspace((prev) => ({ ...prev, links: [...prev.links, newItem] }));
    setNewPageUrl('');
    setNewPageTitle('');
    setNewPageDesc('');
  };

  const handleBulkPaste = () => {
    setPageError(null);
    const parsed = parseSitemapXmlOrUrlListWithMeta(bulkUrlsText, workspace.siteUrl, workspace.projectName);
    if (parsed.links.length === 0) {
      setPageError('No valid page URLs found. Paste one URL per line (e.g. mysite.com/docs) or a sitemap XML.');
      return;
    }
    onUpdateWorkspace((prev) => ({ ...prev, links: [...prev.links, ...parsed.links] }));
    setBulkUrlsText('');
    setShowBulkPaste(false);
  };

  const allowedBotsCount = workspace.bots.filter((b) => b.permission === 'ALLOW').length;
  const blockedBotsCount = workspace.bots.filter((b) => b.permission === 'BLOCK').length;

  return (
    <div className="space-y-5">
      {/* C1: One-line plain explainer + honest collapsible disclosure */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-medium text-gray-800 dark:text-slate-100">
          Create a clean <code className="font-mono font-semibold">llms.txt</code> guide for your website, check your
          live setup, or configure AI crawler rules in plain English.
        </p>
        <details className="mt-2 text-xs text-gray-600 dark:text-slate-400">
          <summary className="cursor-pointer font-semibold text-blue-600 hover:underline dark:text-blue-400">
            What is this? / Is it worth it?
          </summary>
          <p className="mt-2 leading-relaxed">
            <code className="font-mono">/llms.txt</code> is an open, proposed Markdown file placed at the root of your
            site to point AI tools to your most important pages. Adoption is still growing and not every AI system reads
            it yet, but it is lightweight, takes under two minutes to publish, and pairs cleanly with{' '}
            <code className="font-mono">robots.txt</code>.
          </p>
        </details>
      </div>

      {/* B2 + C1: 3 Goal Cards (real WAI-ARIA radiogroup) */}
      <div
        role="radiogroup"
        aria-label="Choose what you want to do"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {SIMPLE_GOALS.map((goal, idx) => {
          const Icon = goal.icon;
          const selected = simpleGoal === goal.id;
          return (
            <button
              key={goal.id}
              ref={(el) => {
                goalRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setSimpleGoal(goal.id)}
              onKeyDown={(e) => handleGoalKeyDown(e, idx)}
              className={`flex min-h-[44px] flex-col items-start rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                selected
                  ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500 dark:border-blue-400 dark:bg-blue-950/40'
                  : 'border-gray-200 bg-white hover:border-gray-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 shrink-0 ${selected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-slate-400'}`} />
                <span className="text-sm font-bold text-gray-900 dark:text-white">{goal.title}</span>
              </div>
              <span className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-slate-400">{goal.subtitle}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* GOAL 1: CREATE MY LLMS.TXT — REAL 3-STEP STEPPER (C2, C3, C4, C5) */}
      {/* ================================================================= */}
      {simpleGoal === 'create' && (
        <div className="space-y-4">
          {/* Progress Indicator */}
          <nav aria-label="Creation steps" className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <ol className="grid grid-cols-3 gap-2 text-xs">
              {(
                [
                  [1, 'Step 1: Website'],
                  [2, 'Step 2: Review pages'],
                  [3, 'Step 3: Download & publish'],
                ] as const
              ).map(([num, label]) => {
                const active = step === num;
                const locked = num === 3 && !step1Valid;
                return (
                  <li key={num}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => !locked && setStep(num)}
                      className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-center font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        active
                          ? 'bg-blue-600 text-white'
                          : locked
                          ? 'cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-slate-800/60 dark:text-slate-600'
                          : 'bg-gray-50 text-gray-700 hover:bg-gray-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className="leading-tight">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* STEP 1: WEBSITE */}
          {step === 1 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Step 1: Enter your website</h2>
                  <p className="text-xs text-gray-600 dark:text-slate-400">
                    Paste your domain to auto-fill pages, or fill in the name and summary manually.
                  </p>
                </div>
                {/* C4: "Try an example" only in Step 1 */}
                <button
                  type="button"
                  onClick={() => onLoadSample('saas_dev_platform')}
                  className="min-h-[44px] rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Try an example
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="simple-site-url" className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                    Website URL
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      ref={siteUrlInputRef}
                      id="simple-site-url"
                      type="url"
                      value={domainInput}
                      onChange={(e) => handleDomainSync(e.target.value)}
                      placeholder="https://yoursite.com"
                      className="min-h-[44px] flex-1 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={liveLoading === 'draft' || !domainInput.trim()}
                      onClick={async () => {
                        const res = await onRunLiveInspect(domainInput, 'draft');
                        if (res) setStep(2);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4 shrink-0" />
                      <span>{liveLoading === 'draft' ? 'Scanning…' : 'Auto-fill from my website'}</span>
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                    {!hasValidSiteUrl && domainInput.trim().length > 0 && (
                      <span className="font-medium text-rose-600 dark:text-rose-400">
                        Enter a valid domain (for example, https://yoursite.com).
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyInfo((v) => !v)}
                      className="font-semibold text-gray-500 underline hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Privacy
                    </button>
                  </div>
                  {showPrivacyInfo && (
                    <p className="mt-2 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      Manual editing stays 100% in your browser. Only clicking <strong>Auto-fill from my website</strong>{' '}
                      or <strong>Check my site</strong> sends the entered public URL to our server to fetch public pages.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="simple-project-name" className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                      Site or product name (H1 title)
                    </label>
                    <input
                      ref={projectNameInputRef}
                      id="simple-project-name"
                      type="text"
                      value={workspace.projectName}
                      onChange={(e) => onUpdateWorkspace((prev) => ({ ...prev, projectName: e.target.value }))}
                      placeholder="e.g. Acme Docs"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="simple-summary" className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                      One-sentence summary
                    </label>
                    <input
                      id="simple-summary"
                      type="text"
                      value={workspace.summaryBlockquote}
                      onChange={(e) => onUpdateWorkspace((prev) => ({ ...prev, summaryBlockquote: e.target.value }))}
                      placeholder="Plain description of what your site offers"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[44px] rounded-xl bg-gray-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  Next: Review pages
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW PAGES */}
          {step === 2 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Step 2: Review your key pages ({workspace.links.length})
                  </h2>
                  <p className="text-xs text-gray-600 dark:text-slate-400">
                    Keep your most helpful pages, add short descriptions, or paste a list of URLs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBulkPaste((v) => !v)}
                  className="min-h-[44px] rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {showBulkPaste ? 'Hide bulk paste' : 'Paste sitemap or URL list'}
                </button>
              </div>

              {autoFillNotice && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{autoFillNotice}</span>
                </div>
              )}

              {showBulkPaste && (
                <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <textarea
                    rows={4}
                    value={bulkUrlsText}
                    onChange={(e) => setBulkUrlsText(e.target.value)}
                    placeholder="Paste URLs (one per line, e.g. mysite.com/docs) or sitemap XML..."
                    className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleBulkPaste}
                    className="min-h-[44px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Add pasted URLs
                  </button>
                </div>
              )}

              {/* Add single page form */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={newPageUrl}
                  onChange={(e) => setNewPageUrl(e.target.value)}
                  placeholder="Page URL (e.g. /docs or https://...)"
                  className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="Short page title (optional)"
                  className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPageDesc}
                    onChange={(e) => setNewPageDesc(e.target.value)}
                    placeholder="Short description"
                    className="min-h-[44px] flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddSimplePage}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </button>
                </div>
              </div>
              {pageError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{pageError}</p>}

              {workspace.links.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
                  No pages added yet. Add your key pages above or go back to Step 1 to run Auto-fill from my website.
                </div>
              ) : (
                <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 dark:divide-slate-800 dark:border-slate-800">
                  {workspace.links.map((link) => (
                    <li key={link.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-gray-900 dark:text-white">{link.title}</span>
                          {link.origin === 'sample' && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Example
                            </span>
                          )}
                        </div>
                        <p className="break-all font-mono text-[11px] text-gray-500 dark:text-slate-400">{link.url}</p>
                        <input
                          type="text"
                          value={link.description}
                          onChange={(e) =>
                            onUpdateWorkspace((prev) => ({
                              ...prev,
                              links: prev.links.map((item) =>
                                item.id === link.id ? { ...item, description: e.target.value } : item,
                              ),
                            }))
                          }
                          placeholder="Add a brief factual description..."
                          aria-label={`Description for ${link.title}`}
                          className="min-h-[38px] w-full rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${link.title}`}
                        onClick={() =>
                          onUpdateWorkspace((prev) => ({
                            ...prev,
                            links: prev.links.filter((item) => item.id !== link.id),
                          }))
                        }
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* C3: Plain-language "Things to fix" (no rule codes, Fix / Go to field, colour + icon) */}
              {lintIssues.length > 0 && (
                <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-gray-900 dark:text-white">
                      Things to fix ({lintIssues.length})
                    </h3>
                    <span className="text-xs font-semibold text-gray-600 dark:text-slate-400">
                      Readiness: {healthScore}/100
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {lintIssues.map((issue) => {
                      const isCrit = issue.severity === 'CRITICAL';
                      const isHigh = issue.severity === 'HIGH';
                      const targetField =
                        issue.ruleCode === 'MISSING_OR_MULTIPLE_H1'
                          ? 'projectName'
                          : issue.ruleCode === 'ROBOTS_BLOCKS_LLMS_TXT_PATH'
                          ? 'robots'
                          : issue.ruleCode === 'PLACEHOLDER_DOMAIN_IN_OUTPUT'
                          ? 'siteUrl'
                          : 'links';
                      return (
                        <li
                          key={issue.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                            isCrit
                              ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                              : isHigh
                              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                              : 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {isCrit ? (
                              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            ) : isHigh ? (
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            ) : (
                              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                            )}
                            <div>
                              <p className="font-bold">{issue.title}</p>
                              <p className="mt-0.5 opacity-90">{issue.remediation}</p>
                            </div>
                          </div>
                          {issue.autoFixable ? (
                            <button
                              type="button"
                              onClick={onOpenAutoFix}
                              className="min-h-[38px] rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-slate-900"
                            >
                              Fix
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => jumpToField(targetField)}
                              className="min-h-[38px] rounded-lg border border-current px-3 py-1.5 text-xs font-semibold hover:opacity-80"
                            >
                              Go to field
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[44px] rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Back
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {!step1Valid && (
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Set a valid website URL in Step 1 to continue.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={!step1Valid}
                    onClick={() => setStep(3)}
                    className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Next: Download & publish
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: DOWNLOAD & PUBLISH (A4, C5) */}
          {step === 3 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Step 3: Download & publish</h2>
                  <p className="text-xs text-gray-600 dark:text-slate-400">
                    Save <code className="font-mono">llms.txt</code> to the root folder of your website (for example,{' '}
                    <code className="font-mono">{workspace.siteUrl.replace(/\/+$/, '')}/llms.txt</code>).
                  </p>
                </div>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700 dark:bg-slate-800 dark:text-slate-200">
                  Readiness: {healthScore}/100
                </span>
              </div>

              {llmsTxt ? (
                <pre className="max-h-72 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-3.5 font-mono text-xs text-gray-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {llmsTxt}
                </pre>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
                  Complete Step 1 and Step 2 to generate your llms.txt preview.
                </div>
              )}

              {/* A4: Download button with plain-language gating reason + Go to field link */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!canDownload || !llmsTxt}
                  onClick={() => {
                    onDownloadText('llms.txt', llmsTxt, 'text/plain;charset=utf-8');
                    setDownloadedRecently(true);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Download llms.txt
                </button>
                <button
                  type="button"
                  disabled={!llmsTxt}
                  onClick={() => handleCopy('simple_llms', llmsTxt)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copiedKey === 'simple_llms' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copiedKey === 'simple_llms' ? 'Copied' : 'Copy'}
                </button>
                {!canDownload && downloadGate.reason && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                    <span>{downloadGate.reason}</span>
                    <button
                      type="button"
                      onClick={() => jumpToField(downloadGate.targetField)}
                      className="font-bold underline"
                    >
                      Go to field
                    </button>
                  </div>
                )}
              </div>

              {/* C5: Post-download Next steps card with Verify my site button */}
              {downloadedRecently && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Next steps after uploading
                  </div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Upload <code className="font-mono">llms.txt</code> to your site root (such as <code className="font-mono">public/llms.txt</code>{' '}
                    in Next.js or <code className="font-mono">public_html/llms.txt</code> in cPanel), then verify it live.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckUrlInput(workspace.siteUrl);
                      setSimpleGoal('check');
                      void onRunLiveInspect(workspace.siteUrl, 'validate');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Search className="h-4 w-4" />
                    Verify my site
                  </button>
                </div>
              )}

              <div className="flex justify-start pt-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[44px] rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Back to Review pages
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* GOAL 2: CHECK MY SITE (C6: single input, big status, <=6 checklist) */}
      {/* ================================================================= */}
      {simpleGoal === 'check' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Check your live /llms.txt</h2>
            <p className="text-xs text-gray-600 dark:text-slate-400">
              Enter your domain to see whether <code className="font-mono">/llms.txt</code> is live, plain-text, and accessible to AI search bots.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={checkUrlInput}
              onChange={(e) => setCheckUrlInput(e.target.value)}
              placeholder="https://yoursite.com"
              aria-label="Website URL to check"
              className="min-h-[44px] flex-1 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              disabled={liveLoading === 'validate' || !checkUrlInput.trim()}
              onClick={() => void onRunLiveInspect(checkUrlInput, 'validate')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              {liveLoading === 'validate' ? 'Checking…' : 'Check my site'}
            </button>
          </div>

          {liveValidateResult && (
            <div className="space-y-4">
              {/* Big Found / Not Found card */}
              <div
                className={`rounded-2xl border p-4 ${
                  liveValidateResult.llmsTxt.found
                    ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/40'
                    : 'border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {liveValidateResult.llmsTxt.found ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <ShieldAlert className="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <div>
                    <p className="text-base font-extrabold text-gray-900 dark:text-white">
                      {liveValidateResult.llmsTxt.found ? 'Found /llms.txt' : 'Not found (or invalid)'}
                    </p>
                    <p className="text-xs text-gray-700 dark:text-slate-300">
                      {liveValidateResult.llmsTxt.contentTypeError
                        ? `/llms.txt is ${liveValidateResult.llmsTxt.contentTypeError}.`
                        : liveValidateResult.llmsTxt.found
                        ? `Reachable at ${liveValidateResult.llmsTxt.finalUrl || `${liveValidateResult.siteUrl}/llms.txt`}`
                        : `No valid /llms.txt was served at ${liveValidateResult.siteUrl}/llms.txt.`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Plain checklist (<= 6 items) */}
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                <li className="flex items-center gap-2 rounded-xl border border-gray-200 p-3 dark:border-slate-800">
                  {liveValidateResult.llmsTxt.found ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <span>/llms.txt file reachable</span>
                </li>
                <li className="flex items-center gap-2 rounded-xl border border-gray-200 p-3 dark:border-slate-800">
                  {liveValidateResult.llmsTxt.isTextOrMarkdown ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <span>
                    {liveValidateResult.llmsTxt.contentTypeWarning
                      ? 'Content-Type header missing (should be text/plain)'
                      : liveValidateResult.llmsTxt.isTextOrMarkdown
                      ? 'Served as plain text / Markdown'
                      : 'Content-Type should be text/plain or text/markdown'}
                  </span>
                </li>
                <li className="flex items-center gap-2 rounded-xl border border-gray-200 p-3 dark:border-slate-800">
                  {(liveValidateResult.robotsTxt?.blockedAiSearchBots?.length ?? 0) === 0 ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <span>
                    {(liveValidateResult.robotsTxt?.blockedAiSearchBots?.length ?? 0) === 0
                      ? 'AI search bots allowed in robots.txt'
                      : `Blocked in robots.txt: ${(liveValidateResult.robotsTxt.blockedAiSearchBots ?? []).join(', ')}`}
                  </span>
                </li>
                <li className="flex items-center gap-2 rounded-xl border border-gray-200 p-3 dark:border-slate-800">
                  {liveValidateResult.llmsFullTxt?.found ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0 text-blue-600" />
                  )}
                  <span>
                    {liveValidateResult.llmsFullTxt?.found
                      ? '/llms-full.txt bundle found'
                      : '/llms-full.txt not published (optional)'}
                  </span>
                </li>
              </ul>

              {/* Collapsed Technical Details */}
              <details className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                <summary className="cursor-pointer font-semibold text-gray-700 dark:text-slate-200">
                  Technical details
                </summary>
                <div className="mt-2 space-y-1.5 font-mono text-[11px] text-gray-600 dark:text-slate-400">
                  <p>HTTP status: {liveValidateResult.llmsTxt.status ?? 'N/A'}</p>
                  <p>Content-Type: {liveValidateResult.llmsTxt.contentType || '(none)'}</p>
                  <p>Total links parsed: {liveValidateResult.totalLinksFound ?? 0}</p>
                  <p>
                    Sampled link reachability:{' '}
                    {liveValidateResult.linkChecks?.filter((c) => c.ok).length ?? 0} /{' '}
                    {liveValidateResult.linkChecks?.length ?? 0} OK
                  </p>
                </div>
              </details>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* GOAL 3: CONTROL AI BOTS (C7: 3 large preset cards + plain summary) */}
      {/* ================================================================= */}
      {simpleGoal === 'bots' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Choose how AI bots treat your site</h2>
            <p className="text-xs text-gray-600 dark:text-slate-400">
              Currently: <strong>{allowedBotsCount} bots allowed</strong> • <strong>{blockedBotsCount} bots blocked</strong>.{' '}
              Bot list v{BOT_LIST_VERSION} — maintained by KivaroTools, verify against each vendor&apos;s docs.
            </p>
          </div>

          <div role="radiogroup" aria-label="AI bot policy presets" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SIMPLE_BOT_PRESETS.map((preset) => {
              const selected = workspace.activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onApplyPreset(preset.id)}
                  className={`flex min-h-[44px] flex-col items-start rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    selected
                      ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500 dark:border-blue-400 dark:bg-blue-950/40'
                      : 'border-gray-200 bg-white hover:border-gray-300 dark:border-slate-800 dark:bg-slate-950'
                  }`}
                >
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-slate-800 dark:text-slate-300">
                    {preset.badge}
                  </span>
                  <span className="mt-2 text-sm font-bold text-gray-900 dark:text-white">{preset.title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                    {preset.summary}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>Important:</strong> <code className="font-mono">robots.txt</code> is a request to compliant crawlers,
            not technical enforcement. For strict blocking, use server or WAF rules in Advanced Studio.
          </p>

          <pre className="max-h-60 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-3.5 font-mono text-xs text-gray-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {robotsTxt}
          </pre>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onDownloadText('robots.txt', robotsTxt, 'text/plain;charset=utf-8')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              Download robots.txt
            </button>
            <button
              type="button"
              onClick={() => handleCopy('simple_robots', robotsTxt)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copiedKey === 'simple_robots' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copiedKey === 'simple_robots' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking upgrade bar to Advanced Studio */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-2 text-gray-600 dark:text-slate-300">
          <Globe className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <span>
            Need per-bot overrides, token estimates, HTML → Markdown compiler, or Next.js/Cloudflare exports?
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSwitchToAdvanced('llms_builder')}
          className="min-h-[40px] rounded-xl border border-blue-200 bg-white px-3.5 py-1.5 font-bold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
        >
          Open Advanced Studio
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ADVANCED STUDIO — 5 PRO TABS (PHASE 4)
// ============================================================================

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const LLMS_SECTIONS: LlmsSectionCategory[] = [
  'Core Documentation',
  'API & SDK Reference',
  'Guides & Tutorials',
  'Product & Pricing',
  'Company & Policies',
  'Optional',
];

interface BuilderTabProps {
  workspace: GeoWorkspaceState;
  llmsTxt: string;
  canDownload: boolean;
  liveLoading: 'draft' | 'validate' | null;
  compileDeliverable: (key: GeoDeliverableKey) => string;
  onUpdateWorkspace: (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState) => void;
  onRunLiveInspect: (url: string, mode: 'draft' | 'validate') => Promise<unknown>;
  onDownloadText: (filename: string, content: string, mime?: string) => void;
  onSetStatus: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onSetError: (msg: string | null) => void;
  onRequestConfirm: (title: string, message: string, confirmLabel: string, run: () => void) => void;
}

function BuilderTab({
  workspace,
  llmsTxt,
  canDownload,
  liveLoading,
  compileDeliverable,
  onUpdateWorkspace,
  onRunLiveInspect,
  onDownloadText,
  onSetStatus,
  onSetError,
  onRequestConfirm,
}: BuilderTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sitemapText, setSitemapText] = useState('');
  const [showSitemapDrawer, setShowSitemapDrawer] = useState(false);
  const [sitemapIndexUrls, setSitemapIndexUrls] = useState<string[]>([]);

  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSection, setNewSection] = useState<LlmsSectionCategory | 'CUSTOM'>('Core Documentation');
  const [customSectionName, setCustomSectionName] = useState('');
  const [showOverviewField, setShowOverviewField] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [previewKey, setPreviewKey] = useState<'llmsTxt' | 'llmsFullTxt' | 'llmsCtxTxt'>('llmsTxt');
  const [copied, setCopied] = useState(false);

  const previewContent = previewKey === 'llmsTxt' ? llmsTxt : compileDeliverable(previewKey);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleImportSitemap = () => {
    setSitemapIndexUrls([]);
    if (!sitemapText.trim()) return;
    const res = parseSitemapXmlOrUrlListWithMeta(sitemapText, workspace.siteUrl, workspace.projectName);
    if (res.needsExpansion.length > 0) {
      setSitemapIndexUrls(res.needsExpansion);
    }
    if (res.links.length > 0) {
      onUpdateWorkspace((prev) => ({
        ...prev,
        links: [...prev.links, ...res.links],
      }));
      onSetStatus(
        `Imported ${res.links.length} link${res.links.length === 1 ? '' : 's'}${
          res.needsExpansion.length ? ` (${res.needsExpansion.length} child sitemap XML URLs detected)` : ''
        }.`,
        'success',
      );
      setSitemapText('');
    } else if (res.isSitemapIndex) {
      onSetStatus(
        `Detected a <sitemapindex> with ${res.needsExpansion.length} child sitemaps. Paste a child sitemap or click Auto-fill from site.`,
        'warning',
      );
    } else {
      onSetError('No valid page URLs were found in the pasted text.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      onSetError('File exceeds the 5 MB browser import limit. Split or trim the file and try again.');
      return;
    }
    const text = await file.text();
    const runImport = () => {
      processUploadedFile(file.name, text);
    };
    if (workspace.links.length > 0) {
      onRequestConfirm(
        'Import file into current workspace?',
        'This will merge or update your current workspace with the uploaded file. You can undo afterward.',
        'Import File',
        runImport,
      );
      return;
    }
    runImport();
  };

  const processUploadedFile = (fileName: string, text: string) => {
    const lower = fileName.toLowerCase();
    if (lower.includes('robots')) {
      const parsed = parseExistingRobotsTxt(text, workspace.bots);
      onUpdateWorkspace((prev) => ({
        ...prev,
        bots: parsed.updatedBots,
        globalDisallowPaths: parsed.globalDisallowPaths.length
          ? parsed.globalDisallowPaths
          : prev.globalDisallowPaths,
        sitemapUrl: parsed.sitemapUrl || prev.sitemapUrl,
        deprecatedTokensDetected: parsed.deprecatedTokensDetected,
      }));
      onSetStatus(`Imported robots.txt rules from ${fileName}.`, 'success');
      return;
    }
    if (lower.endsWith('.xml')) {
      setSitemapText(text);
      setShowSitemapDrawer(true);
      const res = parseSitemapXmlOrUrlListWithMeta(text, workspace.siteUrl, workspace.projectName);
      setSitemapIndexUrls(res.needsExpansion);
      if (res.links.length > 0) {
        onUpdateWorkspace((prev) => ({ ...prev, links: [...prev.links, ...res.links] }));
        onSetStatus(`Imported ${res.links.length} URLs from ${fileName}.`, 'success');
      } else if (res.isSitemapIndex) {
        onSetStatus(`Detected <sitemapindex> in ${fileName} (${res.needsExpansion.length} child sitemaps).`, 'warning');
      }
      return;
    }
    // Treat .txt / .md / .html as llms.txt if it starts with # H1
    if (/^\s*#\s+/.test(text)) {
      const parsed = parseExistingLlmsTxt(text, workspace.siteUrl);
      onUpdateWorkspace((prev) => ({
        ...prev,
        projectName: parsed.projectName || prev.projectName,
        siteUrl: parsed.baseUrl || prev.siteUrl,
        summaryBlockquote: parsed.summaryBlockquote || prev.summaryBlockquote,
        overviewParagraphs: parsed.overviewParagraphs,
        links: parsed.links.length ? parsed.links : prev.links,
      }));
      onSetStatus(`Imported ${parsed.links.length} links from ${fileName}.`, 'success');
    } else {
      const res = parseSitemapXmlOrUrlListWithMeta(text, workspace.siteUrl, workspace.projectName);
      if (res.links.length > 0) {
        onUpdateWorkspace((prev) => ({ ...prev, links: [...prev.links, ...res.links] }));
        onSetStatus(`Imported ${res.links.length} URLs from ${fileName}.`, 'success');
      } else {
        onSetError(`Could not find llms.txt headings or valid URLs in ${fileName}.`);
      }
    }
  };

  const handleAddLink = () => {
    setLinkError(null);
    const raw = newUrl.trim();
    if (!raw) {
      setLinkError('Enter a URL or root-relative path.');
      return;
    }
    const base = workspace.siteUrl.trim().replace(/\/+$/, '');
    let finalUrl = raw;
    if (raw.startsWith('/')) {
      if (!isValidHttpUrl(base)) {
        setLinkError('Set a valid Base URL above before adding root-relative paths.');
        return;
      }
      finalUrl = `${base}${raw}`;
    } else if (!/^https?:\/\//i.test(raw)) {
      finalUrl = `https://${raw}`;
    }
    const safeFinalUrl = sanitizeSafeHttpUrl(finalUrl);
    if (!safeFinalUrl) {
      setLinkError('Invalid HTTP/HTTPS URL.');
      return;
    }
    const inferred = humanizeUrlSlugToTitleAndDescription(safeFinalUrl, workspace.projectName || 'Documentation');
    onUpdateWorkspace((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: generateLinkId(),
          title: sanitizeSingleLineText(newTitle.trim() || inferred.title, 120),
          url: safeFinalUrl,
          description: sanitizeSingleLineText(newDesc.trim(), 300),
          section: sanitizeSingleLineText(
            newSection === 'CUSTOM' ? (customSectionName.trim() || 'Core Documentation') : newSection,
            80
          ),
          includedInLlmsTxt: true,
          includedInFullTxt: (newSection === 'CUSTOM' ? customSectionName.trim() : newSection) !== 'Optional',
          fullMarkdownContent: '',
          priorityScore: newSection === 'Optional' ? 0.35 : 0.85,
          origin: 'user',
        },
      ],
    }));
    setNewUrl('');
    setNewTitle('');
    setNewDesc('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        {/* Site Identity */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Site Identity & Specification Header</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.xml,.html,.htm"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                Import file (max 5 MB)
              </button>
              <button
                type="button"
                disabled={liveLoading !== null || !workspace.siteUrl.trim()}
                onClick={() => onRunLiveInspect(workspace.siteUrl, 'draft')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {liveLoading === 'draft' ? 'Auto-filling...' : 'Auto-fill from live URL'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                Base URL (canonical origin)
              </label>
              <input
                type="url"
                value={workspace.siteUrl}
                onChange={(e) => onUpdateWorkspace((prev) => ({ ...prev, siteUrl: e.target.value }))}
                placeholder="https://yourdomain.com"
                className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                Project / Site Title (# H1)
              </label>
              <input
                type="text"
                value={workspace.projectName}
                onChange={(e) => onUpdateWorkspace((prev) => ({ ...prev, projectName: e.target.value }))}
                placeholder="Your Brand or Documentation Name"
                className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
              Summary Blockquote (&gt; 1–2 factual sentences)
            </label>
            <textarea
              rows={2}
              value={workspace.summaryBlockquote}
              onChange={(e) => onUpdateWorkspace((prev) => ({ ...prev, summaryBlockquote: e.target.value }))}
              placeholder="Concise factual summary of what your site or documentation covers."
              className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-gray-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(workspace.includeBaseUrlHeader)}
                onChange={(e) =>
                  onUpdateWorkspace((prev) => ({ ...prev, includeBaseUrlHeader: e.target.checked }))
                }
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              Include <code>Base URL:</code> header (llmstxt.org v2.1)
            </label>
            <label className="mt-2 flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(workspace.allowCrossDomainLinks)}
                onChange={(e) =>
                  onUpdateWorkspace((prev) => ({ ...prev, allowCrossDomainLinks: e.target.checked }))
                }
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Allow links to other domains (suppresses cross-domain link warning)</span>
            </label>
            <button
              type="button"
              onClick={() => setShowOverviewField((v) => !v)}
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              {showOverviewField ? 'Hide Overview Paragraphs' : '+ Optional Overview Paragraphs'}
            </button>
          </div>
          {showOverviewField && (
            <div className="mt-3">
              <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
                Optional Overview Paragraphs (blank line separates paragraphs)
              </label>
              <textarea
                rows={3}
                value={workspace.overviewParagraphs.join('\n\n')}
                onChange={(e) =>
                  onUpdateWorkspace((prev) => ({
                    ...prev,
                    overviewParagraphs: e.target.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  }))
                }
                placeholder="Additional context paragraphs displayed between the blockquote and ## H2 sections..."
                className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Sitemap & Bulk Import Drawer */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Links Inventory ({workspace.links.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowSitemapDrawer((v) => !v)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {showSitemapDrawer ? 'Hide Sitemap / Bulk Paste' : 'Paste Sitemap XML or URLs'}
            </button>
          </div>

          {showSitemapDrawer && (
            <div className="mt-3 space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
              <textarea
                rows={4}
                value={sitemapText}
                onChange={(e) => setSitemapText(e.target.value)}
                placeholder="Paste <urlset> XML, <sitemapindex> XML, Markdown links, or one URL per line..."
                className="w-full rounded-lg border border-gray-300 bg-white p-2.5 font-mono text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={!sitemapText.trim()}
                onClick={handleImportSitemap}
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Parse & Add Links
              </button>
              {sitemapIndexUrls.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong>Child sitemaps detected ({sitemapIndexUrls.length}):</strong> These are XML index files, not
                  pages, so they were excluded from <code>llms.txt</code>:
                  <ul className="mt-1 list-disc pl-4 font-mono text-[11px]">
                    {sitemapIndexUrls.slice(0, 5).map((u) => (
                      <li key={u} className="break-all">
                        {u}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Add Single Link */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="URL (e.g. /docs/api or https://...)"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-5 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Link Title"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-3 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <select
              value={newSection}
              onChange={(e) => setNewSection(e.target.value as LlmsSectionCategory | 'CUSTOM')}
              className="rounded-xl border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900 sm:col-span-4 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {LLMS_SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
              <option value="CUSTOM">+ Custom H2 Section...</option>
            </select>
            {newSection === 'CUSTOM' && (
              <input
                type="text"
                value={customSectionName}
                onChange={(e) => setCustomSectionName(e.target.value)}
                placeholder="Custom H2 section name (e.g. SDKs & Plugins)"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-12 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            )}
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Concise description (optional)"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-9 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              onClick={handleAddLink}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 sm:col-span-3 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Link
            </button>
          </div>
          {linkError && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{linkError}</p>}

          {/* Links list */}
          {workspace.links.length > 0 ? (
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
              {workspace.links.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-gray-900 dark:text-white">{link.title}</span>
                      <select
                        aria-label={`Section for ${link.title}`}
                        value={link.section}
                        onChange={(e) => {
                          const sec = e.target.value as LlmsSectionCategory;
                          onUpdateWorkspace((prev) => ({
                            ...prev,
                            links: prev.links.map((l) =>
                              l.id === link.id
                                ? { ...l, section: sec, includedInFullTxt: sec !== 'Optional' }
                                : l,
                            ),
                          }));
                        }}
                        className="rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-gray-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        {LLMS_SECTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="mt-0.5 break-all font-mono text-[11px] text-gray-500 dark:text-slate-400">
                      {link.url}
                    </p>
                    {link.description && (
                      <p className="mt-0.5 text-xs text-gray-600 dark:text-slate-300">{link.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${link.title}`}
                    onClick={() =>
                      onUpdateWorkspace((prev) => ({
                        ...prev,
                        links: prev.links.filter((l) => l.id !== link.id),
                      }))
                    }
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-gray-300 p-4 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
              No links yet. Paste a sitemap, upload an existing <code>llms.txt</code>, use Auto-fill, or add links
              above.
            </p>
          )}
        </div>
      </div>

      {/* Live Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['llmsTxt', 'llms.txt'],
                  ['llmsFullTxt', 'llms-full.txt'],
                  ['llmsCtxTxt', 'llms-ctx.txt'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreviewKey(key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    previewKey === key
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <FileText className="h-4 w-4 text-gray-400" />
          </div>

          <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {previewContent}
          </pre>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canDownload}
              onClick={() => {
                const name =
                  previewKey === 'llmsTxt'
                    ? 'llms.txt'
                    : previewKey === 'llmsFullTxt'
                      ? 'llms-full.txt'
                      : 'llms-ctx.txt';
                onDownloadText(name, previewContent, 'text/plain;charset=utf-8');
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download {previewKey === 'llmsTxt' ? 'llms.txt' : previewKey === 'llmsFullTxt' ? 'llms-full.txt' : 'llms-ctx.txt'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const PRESETS: Array<{ id: GeoPresetId; name: string; tag: string; desc: string }> = [
  {
    id: 'geo_max_visibility',
    name: 'GEO Max Visibility',
    tag: 'Allow Search • Block Training',
    desc: 'Allows AI search & citation bots while blocking model training crawlers with RFC 9309 protection.',
  },
  {
    id: 'open_source_max_reach',
    name: 'Open-Source & Docs',
    tag: 'Allow Search + Training',
    desc: 'Allows AI search, assistant fetchers, and training bots for open public documentation.',
  },
  {
    id: 'strict_copyright_shield',
    name: 'Strict Copyright Shield',
    tag: 'Citation Only • TDM=1',
    desc: 'Blocks model training and bulk scrapers while enabling W3C TDMRep reservation.',
  },
  {
    id: 'ecommerce_saas_funnel_guard',
    name: 'E-commerce & Funnel Guard',
    tag: 'Protect Cart & Account',
    desc: 'Allows product discovery while explicitly blocking checkout, cart, and account paths.',
  },
  {
    id: 'eu_dsm_ietf_compliance',
    name: 'EU DSM & IETF Draft',
    tag: 'TDM=1 • AIPREF Draft',
    desc: 'Pairs EU DSM Art. 4 TDM reservation with experimental IETF Content-Usage directives.',
  },
  {
    id: 'total_ai_lockdown',
    name: 'Total AI Lockdown',
    tag: 'Block All AI Bots',
    desc: 'Disallows every tracked AI search, fetcher, and training crawler.',
  },
];

interface BotsTabProps {
  workspace: GeoWorkspaceState;
  robotsTxt: string;
  rfc9309Verification: Rfc9309VerificationResult;
  onUpdateWorkspace: (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState) => void;
  onApplyPreset: (preset: GeoPresetId) => void;
  onDownloadText: (filename: string, content: string, mime?: string) => void;
  onSetStatus: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

function BotsTab({
  workspace,
  robotsTxt,
  rfc9309Verification,
  onUpdateWorkspace,
  onApplyPreset,
  onDownloadText,
  onSetStatus,
}: BotsTabProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<AiCrawlerRole | 'ALL'>('ALL');
  const [newDisallow, setNewDisallow] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredBots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.bots.filter((bot) => {
      if (roleFilter !== 'ALL' && bot.role !== roleFilter) return false;
      if (!q) return true;
      return (
        bot.userAgent.toLowerCase().includes(q) ||
        bot.operator.toLowerCase().includes(q) ||
        bot.description.toLowerCase().includes(q)
      );
    });
  }, [workspace.bots, search, roleFilter]);

  const setBotPerm = (id: string, permission: AiBotPermission) => {
    onUpdateWorkspace((prev) => ({
      ...prev,
      bots: prev.bots.map((b) => (b.id === id ? { ...b, permission } : b)),
    }));
  };

  const addDisallowPath = () => {
    const clean = newDisallow.trim();
    if (!clean) return;
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    if (workspace.globalDisallowPaths.includes(normalized)) return;
    onUpdateWorkspace((prev) => ({
      ...prev,
      globalDisallowPaths: [...prev.globalDisallowPaths, normalized],
    }));
    setNewDisallow('');
  };

  const handleImportRobots = () => {
    if (!importText.trim()) return;
    const parsed = parseExistingRobotsTxt(importText, workspace.bots);
    onUpdateWorkspace((prev) => ({
      ...prev,
      bots: parsed.updatedBots,
      globalDisallowPaths: parsed.globalDisallowPaths.length
        ? parsed.globalDisallowPaths
        : prev.globalDisallowPaths,
      sitemapUrl: parsed.sitemapUrl || prev.sitemapUrl,
      deprecatedTokensDetected: parsed.deprecatedTokensDetected,
    }));
    setImportText('');
    setShowImport(false);
    onSetStatus('Imported existing robots.txt rules into the bot matrix.', 'success');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(robotsTxt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* 6 Non-truncating Preset Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PRESETS.map((p) => {
          const active = workspace.activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onApplyPreset(p.id)}
              className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20 dark:border-blue-400 dark:bg-blue-950/40'
                  : 'border-gray-200 bg-white hover:border-gray-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <span className="text-sm font-bold text-gray-900 dark:text-white">{p.name}</span>
              <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-slate-800 dark:text-slate-300">
                {p.tag}
              </span>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">{p.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bot Matrix */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  AI Crawler Matrix ({workspace.bots.length} bots)
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Bot list v{BOT_LIST_VERSION} — maintained by KivaroTools, verify against each vendor&apos;s docs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {showImport ? 'Hide robots.txt import' : 'Import existing robots.txt'}
              </button>
            </div>

            {showImport && (
              <div className="mb-4 space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste your existing robots.txt here..."
                  className="w-full rounded-lg border border-gray-300 bg-white p-2.5 font-mono text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleImportRobots}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Apply imported rules
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by bot token or vendor (e.g. GPTBot, Anthropic)..."
                  className="w-full rounded-xl border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <select
                aria-label="Filter bots by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as AiCrawlerRole | 'ALL')}
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="ALL">All Roles</option>
                <option value="AI_SEARCH_CITATION">AI Search & Citation</option>
                <option value="MODEL_TRAINING_SCRAPER">Model Training</option>
                <option value="USER_TRIGGERED_FETCHER">Live User Fetcher</option>
                <option value="USAGE_OPT_OUT_TOKEN">Opt-Out Token</option>
                <option value="BULK_DATASET_SCRAPER">Scraper / Aggregator</option>
              </select>
            </div>

            <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
              {filteredBots.map((bot) => (
                <div
                  key={bot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {bot.userAgent}
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-slate-400">{bot.operator}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-gray-600 dark:text-slate-400">{bot.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {(['ALLOW', 'BLOCK', 'CUSTOM_PATHS'] as const).map((perm) => (
                      <button
                        key={perm}
                        type="button"
                        onClick={() => setBotPerm(bot.id, perm)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                          bot.permission === perm
                            ? perm === 'ALLOW'
                              ? 'bg-emerald-600 text-white'
                              : perm === 'BLOCK'
                                ? 'bg-rose-600 text-white'
                                : 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {perm === 'CUSTOM_PATHS' ? 'CUSTOM' : perm}
                      </button>
                    ))}
                  </div>
                  {bot.permission === 'CUSTOM_PATHS' && (
                    <div className="mt-2 grid w-full grid-cols-1 gap-2 border-t border-gray-200 pt-2 sm:grid-cols-2 dark:border-slate-800">
                      <input
                        type="text"
                        value={bot.customAllowPaths.join(', ')}
                        onChange={(e) =>
                          onUpdateWorkspace((prev) => ({
                            ...prev,
                            bots: prev.bots.map((b) =>
                              b.id === bot.id
                                ? { ...b, customAllowPaths: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) }
                                : b,
                            ),
                          }))
                        }
                        placeholder="Allow paths (comma-separated, e.g. /docs/, /blog/)"
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 font-mono text-[11px] text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={bot.customDisallowPaths.join(', ')}
                        onChange={(e) =>
                          onUpdateWorkspace((prev) => ({
                            ...prev,
                            bots: prev.bots.map((b) =>
                              b.id === bot.id
                                ? { ...b, customDisallowPaths: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) }
                                : b,
                            ),
                          }))
                        }
                        placeholder="Disallow paths (comma-separated, e.g. /private/)"
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 font-mono text-[11px] text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Global Disallow & Experimental Directives */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Global Disallow Paths & Experimental Directives
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {workspace.globalDisallowPaths.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 font-mono text-xs text-gray-800 dark:bg-slate-800 dark:text-slate-200"
                >
                  {p}
                  <button
                    type="button"
                    aria-label={`Remove ${p}`}
                    onClick={() =>
                      onUpdateWorkspace((prev) => ({
                        ...prev,
                        globalDisallowPaths: prev.globalDisallowPaths.filter((x) => x !== p),
                      }))
                    }
                    className="text-gray-400 hover:text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={newDisallow}
                onChange={(e) => setNewDisallow(e.target.value)}
                placeholder="/admin/ or /checkout/"
                className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-1.5 font-mono text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={addDisallowPath}
                className="inline-flex items-center gap-1 rounded-xl bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-blue-600"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Path
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-gray-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={workspace.enforceRfc9309InheritanceGuard}
                  onChange={(e) =>
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      enforceRfc9309InheritanceGuard: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Enforce RFC 9309 §2.2.1 Disallow inheritance guard (repeats global Disallows per allowed bot)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-gray-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={workspace.ietfContentUsage.enabled}
                  onChange={(e) =>
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      ietfContentUsage: { ...prev.ietfContentUsage, enabled: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Include IETF AIPREF <code>Content-Usage</code> directives (experimental draft)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-gray-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={workspace.explicitlyAllowLlmsTxtInRobots}
                  onChange={(e) =>
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      explicitlyAllowLlmsTxtInRobots: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Explicitly emit <code>Allow: /llms.txt</code> &amp; <code>Allow: /llms-full.txt</code>
              </label>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label className="text-gray-700 dark:text-slate-300">Optional Crawl-Delay (seconds):</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={workspace.crawlDelaySeconds ?? ''}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      crawlDelaySeconds: v === '' ? null : Math.max(0, Math.min(120, Number(v) || 0)),
                    }));
                  }}
                  placeholder="None"
                  className="w-24 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              {workspace.ietfContentUsage.enabled && (
                <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-gray-50 p-2.5 dark:border-slate-800 dark:bg-slate-950">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-gray-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={workspace.ietfContentUsage.allowAiTraining}
                      onChange={(e) =>
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          ietfContentUsage: { ...prev.ietfContentUsage, allowAiTraining: e.target.checked },
                        }))
                      }
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600"
                    />
                    <code>train-ai=y</code>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-gray-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={workspace.ietfContentUsage.allowAiInference}
                      onChange={(e) =>
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          ietfContentUsage: { ...prev.ietfContentUsage, allowAiInference: e.target.checked },
                        }))
                      }
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600"
                    />
                    <code>ai-input=y</code>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-gray-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={workspace.ietfContentUsage.allowSearchIndexing}
                      onChange={(e) =>
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          ietfContentUsage: { ...prev.ietfContentUsage, allowSearchIndexing: e.target.checked },
                        }))
                      }
                      className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600"
                    />
                    <code>search=y</code>
                  </label>
                </div>
              )}
              <label className="flex cursor-pointer items-center gap-2 text-gray-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={workspace.w3cTdmRep.enabled}
                  onChange={(e) =>
                    onUpdateWorkspace((prev) => ({
                      ...prev,
                      w3cTdmRep: { ...prev.w3cTdmRep, enabled: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Enable W3C TDMRep JSON reservation (EU DSM Art. 4)
              </label>
              {workspace.w3cTdmRep.enabled && (
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950">
                  <input
                    type="url"
                    value={workspace.w3cTdmRep.policyUrl}
                    onChange={(e) =>
                      onUpdateWorkspace((prev) => ({
                        ...prev,
                        w3cTdmRep: { ...prev.w3cTdmRep, policyUrl: e.target.value },
                      }))
                    }
                    placeholder="TDM Policy URL"
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    type="email"
                    value={workspace.w3cTdmRep.contactEmail}
                    onChange={(e) =>
                      onUpdateWorkspace((prev) => ({
                        ...prev,
                        w3cTdmRep: { ...prev.w3cTdmRep, contactEmail: e.target.value },
                      }))
                    }
                    placeholder="Licensing Contact Email"
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={workspace.w3cTdmRep.licenseSpdx}
                    onChange={(e) =>
                      onUpdateWorkspace((prev) => ({
                        ...prev,
                        w3cTdmRep: { ...prev.w3cTdmRep, licenseSpdx: e.target.value },
                      }))
                    }
                    placeholder="License SPDX (e.g. CC-BY-4.0)"
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live robots.txt Preview + Real RFC 9309 Verifier Badge */}
        <div className="lg:col-span-5">
          <div className="sticky top-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <span className="text-sm font-bold text-gray-900 dark:text-white">robots.txt Preview</span>
              {rfc9309Verification.safe ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  RFC 9309 Verified ({rfc9309Verification.checkedGroups} groups)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  RFC 9309 Warning ({Object.keys(rfc9309Verification.missingByAgent).length} groups missing Disallows)
                </span>
              )}
            </div>

            <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {robotsTxt}
            </pre>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onDownloadText('robots.txt', robotsTxt, 'text/plain;charset=utf-8')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" />
                Download robots.txt
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ValidatorTabProps {
  workspace: GeoWorkspaceState;
  healthScore: number;
  lintIssues: GeoLintIssue[];
  tokenBudget: TokenBudgetReport;
  liveLoading: 'draft' | 'validate' | null;
  liveValidateResult: LiveValidateResponse | null;
  customPricePer1M: string;
  onChangeCustomPricePer1M: (val: string) => void;
  onReplaceWorkspace: (next: GeoWorkspaceState) => void;
  onRunLiveInspect: (url: string, mode: 'draft' | 'validate') => Promise<unknown>;
  onOpenAutoFix: () => void;
  onSetStatus: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

function ValidatorTab({
  workspace,
  healthScore,
  lintIssues,
  tokenBudget,
  liveLoading,
  liveValidateResult,
  customPricePer1M,
  onChangeCustomPricePer1M,
  onReplaceWorkspace,
  onRunLiveInspect,
  onOpenAutoFix,
  onSetStatus,
}: ValidatorTabProps) {
  const [liveUrl, setLiveUrl] = useState(workspace.siteUrl || '');
  const [pasteText, setPasteText] = useState('');

  const handleOfflineValidate = () => {
    if (!pasteText.trim()) return;
    const parsed = parseExistingLlmsTxt(pasteText, workspace.siteUrl);
    onReplaceWorkspace({
      ...workspace,
      projectName: parsed.projectName || workspace.projectName,
      siteUrl: parsed.baseUrl || workspace.siteUrl,
      summaryBlockquote: parsed.summaryBlockquote || workspace.summaryBlockquote,
      overviewParagraphs: parsed.overviewParagraphs,
      links: parsed.links,
    });
    setPasteText('');
    onSetStatus(`Loaded ${parsed.links.length} links for offline validation.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Live + Offline Validator Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Live Site Check (/api/llms-inspect)</h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Fetches live <code>/llms.txt</code>, <code>/llms-full.txt</code>, <code>/robots.txt</code>, and samples up
            to 10 links. Sends only the entered URL to our server.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="https://yourdomain.com"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              disabled={liveLoading !== null || !liveUrl.trim()}
              onClick={() => onRunLiveInspect(liveUrl, 'validate')}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {liveLoading === 'validate' ? 'Checking...' : 'Check Live'}
            </button>
          </div>
          {liveValidateResult && (
            <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-gray-900 dark:text-white">
                  Live Health: {liveValidateResult.healthScore}/100
                </span>
                <span className="text-gray-500 dark:text-slate-400">
                  /llms.txt: {liveValidateResult.llmsTxt.found ? '200 OK' : `HTTP ${liveValidateResult.llmsTxt.status}`}
                </span>
              </div>
              {liveValidateResult.llmsTxt.found && (
                <button
                  type="button"
                  onClick={() =>
                    onReplaceWorkspace({
                      ...workspace,
                      ...liveValidateResult.parsedWorkspace,
                      siteUrl: liveValidateResult.siteUrl,
                    })
                  }
                  className="mt-2 font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Load live llms.txt into workspace →
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Offline Paste Validator (100% Client-Side)</h3>
          <textarea
            rows={3}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste an existing llms.txt here to lint locally in your browser..."
            className="mt-2 w-full rounded-xl border border-gray-300 bg-white p-2.5 font-mono text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={handleOfflineValidate}
            className="mt-2 rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50 dark:bg-blue-600"
          >
            Parse & Validate Locally
          </button>
        </div>
      </div>

      {/* Linter Score & Issues */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Workspace Specification Linter — Health Score: {healthScore}/100
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              {lintIssues.length === 0
                ? 'All structural, URL, and robots.txt checks passed.'
                : `${lintIssues.length} issue${lintIssues.length === 1 ? '' : 's'} detected.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAutoFix}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Wrench className="h-3.5 w-3.5" />
            Preview Auto-Fix Diff
          </button>
        </div>

        {lintIssues.length > 0 ? (
          <div className="mt-4 space-y-2">
            {lintIssues.map((issue) => (
              <div
                key={issue.id}
                className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    issue.severity === 'CRITICAL'
                      ? 'text-rose-600'
                      : issue.severity === 'HIGH'
                        ? 'text-amber-600'
                        : 'text-blue-600'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-gray-900 dark:text-white">{issue.title}</span>
                    <span className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-700 dark:bg-slate-800 dark:text-slate-300">
                      {issue.severity}
                    </span>
                  </div>
                  <p className="mt-0.5 text-gray-600 dark:text-slate-400">{issue.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Zero lint issues found.
          </div>
        )}
      </div>

      {/* Approximate Token Estimate & 360px-safe Context Window Table */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Approximate Token Estimate & Context Window Fit
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Approximate token estimate (heuristic character ratio, not an exact model tokenizer). Enter an optional
              rate below to calculate estimated read cost.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300">
            <span>Price / 1M tokens (USD, optional):</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={customPricePer1M}
              onChange={(e) => onChangeCustomPricePer1M(e.target.value)}
              placeholder="e.g. 2.50"
              className="w-24 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <span className="text-xs text-gray-500 dark:text-slate-400">llms.txt (approx. tokens)</span>
            <p className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
              ~{tokenBudget.llmsTxtTokens.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <span className="text-xs text-gray-500 dark:text-slate-400">llms-full.txt (approx. tokens)</span>
            <p className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
              ~{tokenBudget.llmsFullTxtTokens.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <span className="text-xs text-gray-500 dark:text-slate-400">llms-ctx.txt (approx. tokens)</span>
            <p className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
              ~{tokenBudget.llmsCtxTxtTokens.toLocaleString()}
            </p>
          </div>
        </div>

        {/* 360px-safe responsive wrapper: never causes page-level horizontal overflow */}
        <div className="mt-4 w-full overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-800">
          <table className="w-full min-w-[460px] text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Model</th>
                <th className="px-3 py-2.5 font-semibold">Context Window</th>
                <th className="px-3 py-2.5 font-semibold">llms-full.txt Fit</th>
                <th className="px-3 py-2.5 font-semibold">Est. Cost / 1k Reads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {tokenBudget.modelComparisons.map((m) => (
                <tr key={m.modelName} className="bg-white dark:bg-slate-900">
                  <td className="px-3 py-2.5 font-semibold text-gray-900 dark:text-white">{m.modelName}</td>
                  <td className="px-3 py-2.5 text-gray-600 dark:text-slate-300">
                    {m.contextWindowTokens.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        m.fitsComfortably
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                      }`}
                    >
                      {m.llmsFullTxtPercentOfContext.toFixed(1)}% ({m.fitsComfortably ? 'Fits' : 'Overflow'})
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-gray-700 dark:text-slate-300">
                    {m.estimatedCostPer1000ReadsUsd !== null ? `$${m.estimatedCostPer1000ReadsUsd.toFixed(4)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {tokenBudget.sectionBreakdown.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Per-Section Approximate Token Breakdown
          </h3>
          <div className="mt-3 w-full overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-800">
            <table className="w-full min-w-[360px] text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-semibold">Section</th>
                  <th className="px-3 py-2 font-semibold">Links</th>
                  <th className="px-3 py-2 font-semibold">Approx. Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {tokenBudget.sectionBreakdown.map((sec) => (
                  <tr key={sec.sectionName} className="bg-white dark:bg-slate-900">
                    <td className="px-3 py-2 font-semibold text-gray-900 dark:text-white">
                      {sec.sectionName}
                      {sec.isOptionalSection && (
                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Optional
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-600 dark:text-slate-300">{sec.linkCount}</td>
                    <td className="px-3 py-2 font-mono text-gray-700 dark:text-slate-300">
                      ~{sec.tokens.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

interface HtmlToMarkdownTabProps {
  workspace: GeoWorkspaceState;
  onUpdateWorkspace: (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState) => void;
  onSetStatus: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onSetError: (msg: string | null) => void;
}

function HtmlToMarkdownTab({
  workspace,
  onUpdateWorkspace,
  onSetStatus,
  onSetError,
}: HtmlToMarkdownTabProps) {
  // Starts completely empty on fresh visit (Phase 4 — zero pre-filled demo HTML)
  const [htmlInput, setHtmlInput] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [targetSection, setTargetSection] = useState<LlmsSectionCategory>('Core Documentation');
  const [previewMd, setPreviewMd] = useState('');

  const handleConvertAndAdd = () => {
    onSetError(null);
    if (!htmlInput.trim()) {
      onSetError('Paste raw HTML markup first to convert it to clean Markdown.');
      return;
    }

    const base = workspace.siteUrl.trim().replace(/\/+$/, '');
    let finalUrl = pageUrl.trim();
    if (finalUrl.startsWith('/') && isValidHttpUrl(base)) {
      finalUrl = `${base}${finalUrl}`;
    }

    const parsed = convertHtmlToCleanMarkdown(htmlInput, finalUrl);
    setPreviewMd(parsed.markdownBody);

    if (finalUrl && !isValidHttpUrl(finalUrl)) {
      onSetError('Converted Markdown preview is ready, but enter a valid page URL before adding it to links.');
      return;
    }

    onUpdateWorkspace((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: generateLinkId(),
          title: parsed.title || 'Converted Page',
          url: finalUrl || prev.siteUrl || '',
          description: parsed.description,
          section: targetSection,
          includedInLlmsTxt: true,
          includedInFullTxt: targetSection !== 'Optional',
          fullMarkdownContent: parsed.markdownBody,
          priorityScore: targetSection === 'Optional' ? 0.35 : 0.85,
        },
      ],
    }));
    onSetStatus(
      `Converted HTML (~${parsed.estimatedTokens.toLocaleString()} approx. tokens) and added "${parsed.title}" to ${targetSection}.`,
      'success',
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              HTML → Clean Markdown Compiler (for llms-full.txt)
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Strips <code>&lt;nav&gt;</code>, <code>&lt;footer&gt;</code>, <code>&lt;script&gt;</code>, and styles
              100% locally in your browser.
            </p>
          </div>
          <FileCode className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
              Source Page URL
            </label>
            <input
              type="url"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              placeholder="https://yourdomain.com/docs/quickstart"
              className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
              Target Section
            </label>
            <select
              value={targetSection}
              onChange={(e) => setTargetSection(e.target.value as LlmsSectionCategory)}
              className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {LLMS_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300">
            Raw HTML Markup
          </label>
          <textarea
            rows={10}
            value={htmlInput}
            onChange={(e) => setHtmlInput(e.target.value)}
            placeholder="Paste an HTML page or <main>...</main> snippet here to strip navigation boilerplate and compile clean Markdown..."
            className="mt-1 w-full rounded-xl border border-gray-300 bg-white p-3 font-mono text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={handleConvertAndAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Convert HTML & Add to llms-full.txt
        </button>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">Converted Markdown Preview</h3>
        <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {previewMd || 'Converted Markdown will appear here after you paste HTML and click Convert.'}
        </pre>
      </div>
    </div>
  );
}

const EXPORT_ITEMS: Array<{
  key: GeoDeliverableKey;
  label: string;
  filename: string;
  mime: string;
}> = [
  { key: 'llmsTxt', label: 'llms.txt', filename: 'llms.txt', mime: 'text/plain;charset=utf-8' },
  { key: 'llmsFullTxt', label: 'llms-full.txt', filename: 'llms-full.txt', mime: 'text/plain;charset=utf-8' },
  { key: 'llmsCtxTxt', label: 'llms-ctx.txt', filename: 'llms-ctx.txt', mime: 'text/plain;charset=utf-8' },
  { key: 'robotsTxt', label: 'robots.txt', filename: 'robots.txt', mime: 'text/plain;charset=utf-8' },
  { key: 'aiTxt', label: 'ai.txt', filename: 'ai.txt', mime: 'text/plain;charset=utf-8' },
  { key: 'tdmRepJson', label: 'tdmrep.json', filename: 'tdmrep.json', mime: 'application/json;charset=utf-8' },
  {
    key: 'nextJsRoutesTs',
    label: 'Next.js Route Handlers',
    filename: 'llms-nextjs-routes.ts',
    mime: 'text/typescript;charset=utf-8',
  },
  {
    key: 'edgeHeadersConfig',
    label: 'Cloudflare / Nginx Headers',
    filename: 'edge-ai-headers.txt',
    mime: 'text/plain;charset=utf-8',
  },
];

interface ExportsTabProps {
  workspace: GeoWorkspaceState;
  canDownload: boolean;
  compileDeliverable: (key: GeoDeliverableKey) => string;
  onDownloadText: (filename: string, content: string, mime?: string) => void;
  onDownloadBinary: (filename: string, bytes: Uint8Array, mime: string) => void;
}

function ExportsTab({
  workspace,
  canDownload,
  compileDeliverable,
  onDownloadText,
  onDownloadBinary,
}: ExportsTabProps) {
  const [selectedKey, setSelectedKey] = useState<GeoDeliverableKey>('llmsTxt');
  const [copied, setCopied] = useState(false);

  const activeItem = EXPORT_ITEMS.find((i) => i.key === selectedKey) || EXPORT_ITEMS[0];

  // Lazy compilation: only compiles the currently viewed export deliverable
  const activeContent = useMemo(
    () => compileDeliverable(selectedKey),
    [compileDeliverable, selectedKey],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Export Deliverables & Edge Integration Code
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Each file compiles lazily on selection. Downloads require a valid Base URL.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canDownload}
              onClick={() =>
                onDownloadText('llms-inventory.csv', exportGeoInventoryCsv(workspace, true), 'text/csv;charset=utf-8')
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={!canDownload}
              onClick={() =>
                onDownloadBinary(
                  'llms-inventory.xlsx',
                  exportGeoInventoryXlsx(workspace),
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600" />
              Export XLSX
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pb-4">
          {EXPORT_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedKey(item.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedKey === item.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {activeContent}
        </pre>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canDownload && selectedKey !== 'robotsTxt'}
            onClick={() => onDownloadText(activeItem.filename, activeContent, activeItem.mime)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download {activeItem.filename}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy to Clipboard'}
          </button>
        </div>
      </div>
    </div>
  );
}

const TABS: Array<{
  id: GeoWorkbenchTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'llms_builder', label: 'Builder', icon: FileText },
  { id: 'crawler_matrix', label: 'AI Bots & robots.txt', icon: Bot },
  { id: 'validator_linter', label: 'Validator & Tokens', icon: Cpu },
  { id: 'full_txt_compiler', label: 'HTML → Markdown', icon: FileCode },
  { id: 'export_studio', label: 'Exports', icon: Code2 },
];

interface AdvancedStudioProps {
  workspace: GeoWorkspaceState;
  activeTab: GeoWorkbenchTab;
  setActiveTab: (tab: GeoWorkbenchTab) => void;
  llmsTxt: string;
  robotsTxt: string;
  healthScore: number;
  lintIssues: GeoLintIssue[];
  rfc9309Verification: Rfc9309VerificationResult;
  tokenBudget: TokenBudgetReport;
  canDownload: boolean;
  liveLoading: 'draft' | 'validate' | null;
  liveValidateResult: LiveValidateResponse | null;
  compileDeliverable: (key: GeoDeliverableKey) => string;
  onUpdateWorkspace: (updater: (prev: GeoWorkspaceState) => GeoWorkspaceState) => void;
  onReplaceWorkspace: (next: GeoWorkspaceState) => void;
  onApplyPreset: (preset: GeoPresetId) => void;
  onRunLiveInspect: (url: string, mode: 'draft' | 'validate') => Promise<unknown>;
  onOpenAutoFix: () => void;
  onDownloadText: (filename: string, content: string, mime?: string) => void;
  onDownloadBinary: (filename: string, bytes: Uint8Array, mime: string) => void;
  onSetStatus: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
  onSetError: (msg: string | null) => void;
  onSwitchToSimple: () => void;
  onRequestConfirm: (title: string, message: string, confirmLabel: string, run: () => void) => void;
  customPricePer1M: string;
  onChangeCustomPricePer1M: (val: string) => void;
}

function AdvancedStudio(props: AdvancedStudioProps) {
  const { activeTab, setActiveTab } = props;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // WAI-ARIA Tablist keyboard support (ArrowLeft, ArrowRight, Home, End)
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const TAB_INTROS: Record<GeoWorkbenchTab, string> = {
    llms_builder: 'Edit your site metadata, import sitemaps or existing files, and organize llms.txt sections.',
    crawler_matrix: 'Control individual AI crawlers, verify RFC 9309 inheritance safety, and configure experimental AIPREF / TDMRep preferences.',
    validator_linter: 'Inspect cross-file lint checks, approximate token estimates, and generic context-window fit.',
    full_txt_compiler: 'Paste raw HTML to strip scripts/navigation and generate clean Markdown for llms-full.txt.',
    export_studio: 'Download individual files or copy Next.js, Cloudflare, and Nginx deployment snippets.',
  };

  return (
    <div className="space-y-5">
      {/* C10: Back to Simple + Tab Intro + Hover/Tap Jargon Explanations */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
        <p className="text-gray-700 dark:text-slate-300">{TAB_INTROS[activeTab]}</p>
        <div className="flex flex-wrap items-center gap-2">
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg border border-gray-300 bg-white px-2.5 py-1 font-semibold text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Glossary: RFC 9309 • AIPREF • TDMRep
            </summary>
            <div className="absolute right-0 z-30 mt-1.5 w-72 space-y-2 rounded-xl border border-gray-200 bg-white p-3 text-[11px] text-gray-600 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <p><strong>RFC 9309:</strong> Standard robots.txt rules; specific User-agent groups do not inherit global Disallow lines unless repeated.</p>
              <p><strong>AIPREF (experimental):</strong> Draft IETF Content-Usage preferences for search, AI inference, and training.</p>
              <p><strong>TDMRep:</strong> W3C Text &amp; Data Mining Reservation (<code className="font-mono">1</code> = reserved / opt-out, <code className="font-mono">0</code> = no reservation).</p>
            </div>
          </details>
          <button
            type="button"
            onClick={props.onSwitchToSimple}
            className="font-bold text-blue-600 hover:underline dark:text-blue-400"
          >
            Back to Simple
          </button>
        </div>
      </div>

      {/* Non-truncating WAI-ARIA Tablist */}
      <div
        role="tablist"
        aria-label="Advanced Studio sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-1.5 dark:border-slate-800 dark:bg-slate-900"
      >
        {TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`llms-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`llms-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                selected
                  ? 'bg-white text-blue-600 shadow-sm ring-1 ring-gray-200 dark:bg-slate-800 dark:text-blue-400 dark:ring-slate-700'
                  : 'text-gray-600 hover:bg-white/60 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div
        id={`llms-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`llms-tab-${activeTab}`}
      >
        {activeTab === 'llms_builder' && (
          <BuilderTab
            workspace={props.workspace}
            llmsTxt={props.llmsTxt}
            canDownload={props.canDownload}
            liveLoading={props.liveLoading}
            compileDeliverable={props.compileDeliverable}
            onUpdateWorkspace={props.onUpdateWorkspace}
            onRunLiveInspect={props.onRunLiveInspect}
            onDownloadText={props.onDownloadText}
            onSetStatus={props.onSetStatus}
            onSetError={props.onSetError}
            onRequestConfirm={props.onRequestConfirm}
          />
        )}

        {activeTab === 'crawler_matrix' && (
          <BotsTab
            workspace={props.workspace}
            robotsTxt={props.robotsTxt}
            rfc9309Verification={props.rfc9309Verification}
            onUpdateWorkspace={props.onUpdateWorkspace}
            onApplyPreset={props.onApplyPreset}
            onDownloadText={props.onDownloadText}
            onSetStatus={props.onSetStatus}
          />
        )}

        {activeTab === 'validator_linter' && (
          <ValidatorTab
            workspace={props.workspace}
            healthScore={props.healthScore}
            lintIssues={props.lintIssues}
            tokenBudget={props.tokenBudget}
            liveLoading={props.liveLoading}
            liveValidateResult={props.liveValidateResult}
            onReplaceWorkspace={props.onReplaceWorkspace}
            onRunLiveInspect={props.onRunLiveInspect}
            customPricePer1M={props.customPricePer1M}
            onChangeCustomPricePer1M={props.onChangeCustomPricePer1M}
            onOpenAutoFix={props.onOpenAutoFix}
            onSetStatus={props.onSetStatus}
          />
        )}

        {activeTab === 'full_txt_compiler' && (
          <HtmlToMarkdownTab
            workspace={props.workspace}
            onUpdateWorkspace={props.onUpdateWorkspace}
            onSetStatus={props.onSetStatus}
            onSetError={props.onSetError}
          />
        )}

        {activeTab === 'export_studio' && (
          <ExportsTab
            workspace={props.workspace}
            canDownload={props.canDownload}
            compileDeliverable={props.compileDeliverable}
            onDownloadText={props.onDownloadText}
            onDownloadBinary={props.onDownloadBinary}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 5. MAIN STUDIO ORCHESTRATOR (SIMPLE <-> ADVANCED)
// ============================================================================

interface PendingSampleDownload {
  kind: 'text' | 'binary';
  filename: string;
  textContent?: string;
  binaryBytes?: Uint8Array;
  mime: string;
}

function triggerBrowserDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LlmsTxtGenerator() {
  const studio = useLlmsWorkspace();
  const [showSampleMenu, setShowSampleMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [askedRemoveSamples, setAskedRemoveSamples] = useState(false);

  const handleSiteUrlChange = (normalizedUrl: string) => {
    const sampleCount = studio.workspace.links.filter((l) => l.origin === 'sample').length;
    const isRealNewUrl =
      isValidHttpUrl(normalizedUrl) &&
      !/example\.(?:com|org|net)|localhost|\.test|\.invalid|yourdomain/i.test(normalizedUrl);
    studio.updateWorkspace((prev) => ({
      ...prev,
      siteUrl: normalizedUrl,
      sitemapUrl: isValidHttpUrl(normalizedUrl) ? `${normalizedUrl.replace(/\/+$/, '')}/sitemap.xml` : prev.sitemapUrl,
    }));
    if (sampleCount > 0 && isRealNewUrl && !askedRemoveSamples) {
      setAskedRemoveSamples(true);
      setPendingConfirmAction({
        title: 'Remove the example pages?',
        message: `You entered a new website URL, but ${sampleCount} example page(s) are still in your workspace. Remove them now so placeholder domains do not block your download?`,
        confirmLabel: 'Yes, remove example pages',
        run: () => {
          studio.updateWorkspace((prev) => ({
            ...prev,
            links: prev.links.filter((l) => l.origin !== 'sample'),
          }));
        },
      });
    }
  };
  const [pendingDownload, setPendingDownload] = useState<PendingSampleDownload | null>(null);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    run: () => void;
  } | null>(null);

  const hasUserContent =
    Boolean(studio.workspace.siteUrl.trim()) ||
    Boolean(studio.workspace.projectName.trim()) ||
    studio.workspace.links.length > 0;

  const requestConfirmIfNonEmpty = (title: string, message: string, confirmLabel: string, run: () => void) => {
    if (!hasUserContent) {
      run();
      return;
    }
    setPendingConfirmAction({ title, message, confirmLabel, run });
  };

  const executeDownload = (item: PendingSampleDownload) => {
    if (item.kind === 'text' && item.textContent !== undefined) {
      triggerBrowserDownload(item.filename, new Blob([item.textContent], { type: item.mime }));
    } else if (item.kind === 'binary' && item.binaryBytes) {
      triggerBrowserDownload(item.filename, new Blob([new Uint8Array(item.binaryBytes)], { type: item.mime }));
    }
    trackLlmsEvent('file_downloaded', { filename: item.filename });
    studio.setStatusBanner({ message: `Downloaded ${item.filename}.`, tone: 'success' });
  };

  const handleDownloadText = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    if (!studio.canDownload && filename !== 'robots.txt') {
      studio.setErrorMessage(studio.downloadGate.reason || 'Fix critical issues before downloading.');
      return;
    }
    const req: PendingSampleDownload = { kind: 'text', filename, textContent: content, mime };
    executeDownload(req);
  };

  const handleDownloadBinary = (filename: string, bytes: Uint8Array, mime: string) => {
    const req: PendingSampleDownload = { kind: 'binary', filename, binaryBytes: bytes, mime };
    if (studio.isSampleData) {
      setPendingDownload(req);
      return;
    }
    executeDownload(req);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 overflow-x-clip px-3 py-4 sm:px-6">
      {/* Top Bar: Simple | Advanced Switcher + Undo / Redo / Reset / Samples */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-slate-950"
            role="group"
            aria-label="Workspace view mode"
          >
            <button
              type="button"
              aria-pressed={studio.viewMode === 'simple'}
              onClick={() => studio.setViewMode('simple')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                studio.viewMode === 'simple'
                  ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400'
                  : 'text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Simple
            </button>
            <button
              type="button"
              aria-pressed={studio.viewMode === 'advanced'}
              onClick={() => studio.setViewMode('advanced')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                studio.viewMode === 'advanced'
                  ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400'
                  : 'text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Advanced Studio
            </button>
          </div>
          <span className="hidden text-xs text-gray-500 sm:inline dark:text-slate-400">
            Engine v{LLMS_ENGINE_VERSION} • Shared workspace
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* C4: Hide Undo/Redo until history exists */}
          {(studio.canUndo || studio.canRedo) && (
            <>
              <button
                type="button"
                disabled={!studio.canUndo}
                onClick={studio.undo}
                className="min-h-[38px] rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Undo
              </button>
              <button
                type="button"
                disabled={!studio.canRedo}
                onClick={studio.redo}
                className="min-h-[38px] rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Redo
              </button>
            </>
          )}
          {studio.viewMode === 'advanced' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSampleMenu((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Layers className="h-3.5 w-3.5" />
                Samples
              </button>
              {showSampleMenu && (
                <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-gray-400 dark:text-slate-500">
                    Load labelled sample
                  </p>
                  {(
                    [
                      ['saas_dev_platform', 'SaaS Docs Sample'],
                      ['ecommerce_storefront', 'E-commerce Store Sample'],
                      ['media_research_publisher', 'News Publisher Sample'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setShowSampleMenu(false);
                        setAskedRemoveSamples(false);
                        requestConfirmIfNonEmpty(
                          'Replace current workspace with sample?',
                          'Your current edits will be replaced by a labelled sample project. You can undo this change anytime.',
                          'Load Sample',
                          () => studio.loadSample(id),
                        );
                      }}
                      className="block w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* C4 + B3: Reset and Clear saved data inside More menu with confirmation */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Workspace menu
            </button>
            {showMoreMenu && (
              <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    requestConfirmIfNonEmpty(
                      'Reset workspace?',
                      'This clears all fields and links to an empty workspace. You can restore your work immediately with Undo.',
                      'Reset Workspace',
                      studio.resetWorkspace,
                    );
                  }}
                  className="block w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium text-gray-700 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                  Reset workspace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setPendingConfirmAction({
                      title: 'Clear saved browser data?',
                      message: 'This permanently erases your locally saved draft and view preference from this browser.',
                      confirmLabel: 'Clear saved data',
                      run: studio.clearSavedData,
                    });
                  }}
                  className="block w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  Clear saved data
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Honest Privacy Disclosure Bar (shown in Advanced; Simple shows compact Privacy toggle beside Auto-fill) */}
      {studio.viewMode === 'advanced' && (
      <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <strong>Privacy:</strong> Manual editing, offline validation, HTML → Markdown, and file exports run 100%
          client-side in your browser. Only <strong>Auto-fill</strong> and <strong>Check live site</strong> send the
          entered public URL to our server (<code>/api/llms-inspect</code>).
        </span>
      </div>
      )}

      {/* Accessible Live Status & Error Region */}
      <div aria-live="polite" aria-atomic="true" className="space-y-2">
        {studio.errorMessage && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{studio.errorMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => studio.setErrorMessage(null)}
              className="text-rose-500 hover:text-rose-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {studio.statusBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              <span>{studio.statusBanner.message}</span>
            </div>
            <div className="flex items-center gap-2">
              {studio.statusBanner.canUndo && studio.canUndo && (
                <button
                  type="button"
                  onClick={studio.undo}
                  className="rounded-lg bg-blue-600 px-2.5 py-1 font-bold text-white hover:bg-blue-700"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => studio.setStatusBanner(null)}
                className="text-blue-500 hover:text-blue-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Workspace View */}
      {studio.viewMode === 'simple' ? (
        <SimpleFlow
          workspace={studio.workspace}
          simpleGoal={studio.simpleGoal}
          setSimpleGoal={studio.setSimpleGoal}
          llmsTxt={studio.llmsTxt}
          robotsTxt={studio.robotsTxt}
          healthScore={studio.validation.healthScore}
          lintIssues={studio.validation.lintIssues}
          hasValidSiteUrl={studio.hasValidSiteUrl}
          canDownload={studio.canDownload}
          downloadGate={studio.downloadGate}
          isSampleData={studio.isSampleData}
          autoFillNotice={studio.autoFillNotice}
          liveLoading={studio.liveLoading}
          liveValidateResult={studio.liveValidateResult}
          onSiteUrlChange={handleSiteUrlChange}
          onUpdateWorkspace={studio.updateWorkspace}
          onReplaceWorkspace={studio.replaceWorkspace}
          onApplyPreset={studio.handleApplyPreset}
          onRunLiveInspect={studio.runLiveInspect}
          onDownloadText={handleDownloadText}
          onOpenAutoFix={studio.openAutoFixModal}
          onSwitchToAdvanced={(tab) => {
            if (tab) studio.setActiveTab(tab);
            studio.setViewMode('advanced');
          }}
          onLoadSample={(id) => {
            setAskedRemoveSamples(false);
            studio.loadSample(id);
          }}
        />
      ) : (
        <AdvancedStudio
          workspace={studio.workspace}
          activeTab={studio.activeTab}
          setActiveTab={studio.setActiveTab}
          llmsTxt={studio.llmsTxt}
          robotsTxt={studio.robotsTxt}
          healthScore={studio.validation.healthScore}
          lintIssues={studio.validation.lintIssues}
          rfc9309Verification={studio.rfc9309Verification}
          tokenBudget={studio.tokenBudget}
          canDownload={studio.canDownload}
          liveLoading={studio.liveLoading}
          liveValidateResult={studio.liveValidateResult}
          compileDeliverable={studio.compileDeliverable}
          onUpdateWorkspace={studio.updateWorkspace}
          onReplaceWorkspace={studio.replaceWorkspace}
          onApplyPreset={studio.handleApplyPreset}
          onRunLiveInspect={studio.runLiveInspect}
          onOpenAutoFix={studio.openAutoFixModal}
          onDownloadText={handleDownloadText}
          onDownloadBinary={handleDownloadBinary}
          onSetStatus={(msg, tone) => studio.setStatusBanner({ message: msg, tone })}
          onSetError={studio.setErrorMessage}
          onSwitchToSimple={() => studio.setViewMode('simple')}
          onRequestConfirm={(title, message, confirmLabel, run) =>
            setPendingConfirmAction({ title, message, confirmLabel, run })
          }
          customPricePer1M={studio.customPricePer1M}
          onChangeCustomPricePer1M={studio.setCustomPricePer1M}
        />
      )}

      {/* B3: One-line browser storage notice */}
      <p className="text-center text-[11px] text-gray-500 dark:text-slate-500">
        Your draft is saved automatically in this browser. Open <strong>Workspace menu → Clear saved data</strong> to erase it.
      </p>

      {/* A3: Confirm modal before auto-fill replaces user-origin links */}
      {studio.pendingDraftConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="draft-replace-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h3 id="draft-replace-confirm-title" className="text-sm font-bold text-gray-900 dark:text-white">
              Replace your existing pages with auto-filled results?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-slate-300">
              Auto-fill found {studio.pendingDraftConfirm.draft.links.length} page(s) for{' '}
              <code className="font-mono">{studio.pendingDraftConfirm.draft.siteUrl}</code>. Replacing will update your
              current list (you can undo afterward).
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => studio.setPendingDraftConfirm(null)}
                className="min-h-[40px] rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Keep my pages
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = studio.pendingDraftConfirm?.apply;
                  studio.setPendingDraftConfirm(null);
                  fn?.();
                }}
                className="min-h-[40px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Replace pages
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Fix Diff Modal */}
      {studio.pendingAutoFix && (
        <AutoFixDiffModal
          proposal={studio.pendingAutoFix}
          onCancel={() => studio.setPendingAutoFix(null)}
          onApply={studio.confirmAutoFix}
        />
      )}

      {/* Non-Empty Workspace Confirmation Modal (Phase 2 — Reset / Sample Switch) */}
      {pendingConfirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h2 id="workspace-confirm-title" className="text-base font-bold text-gray-900 dark:text-white">
              {pendingConfirmAction.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-slate-300">
              {pendingConfirmAction.message}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirmAction(null)}
                className="rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = pendingConfirmAction.run;
                  setPendingConfirmAction(null);
                  fn();
                }}
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {pendingConfirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sample Data Export Confirmation Modal (Hard Rule 1) */}
      {pendingDownload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-download-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h2 id="sample-download-title" className="text-base font-bold text-gray-900 dark:text-white">
              Exporting Labelled Sample Data
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-slate-300">
              Your workspace currently contains a labelled sample project rather than your own domain. Do you still want
              to download <strong>{pendingDownload.filename}</strong> for testing?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDownload(null)}
                className="rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingDownload;
                  setPendingDownload(null);
                  executeDownload(target);
                }}
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Download Sample File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. SEO & COLLAPSIBLE FAQ SECTION (PHASE 6 — NAMED EXPORT)
// ============================================================================

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'What is an llms.txt file and where do I put it?',
    a: 'llms.txt is a plain Markdown file placed at the root of your website (for example, https://yourdomain.com/llms.txt). It starts with a single H1 title, a short blockquote summary, and grouped links to your clearest documentation, product, or policy pages so AI assistants and agents can find key pages without wading through navigation menus.',
  },
  {
    q: 'Do ChatGPT, Claude, and Perplexity automatically read llms.txt?',
    a: 'Adoption is still evolving. Many developer documentation sites, coding assistants, and agentic tools read llms.txt directly when asked to inspect a site, while major AI providers do not uniformly guarantee automated crawling of llms.txt. Treat llms.txt as a helpful companion to clean semantic HTML, XML sitemaps, and robots.txt—not a replacement.',
  },
  {
    q: 'What is the difference between llms.txt, llms-full.txt, and llms-ctx.txt?',
    a: 'llms.txt is a lightweight index of links with one-line descriptions. llms-full.txt bundles the full Markdown text of those pages into a single file for tools that prefer one-shot ingestion. llms-ctx.txt is a trimmed context variant that omits lower-priority pages placed under ## Optional.',
  },
  {
    q: 'How is llms.txt different from robots.txt and sitemap.xml?',
    a: 'robots.txt tells crawlers which paths they are allowed or disallowed to access. sitemap.xml lists every indexable URL for search engines. llms.txt curates a small, human-readable shortlist of your most informative pages with plain-language descriptions.',
  },
  {
    q: 'Does this tool send my website data to a server?',
    a: 'Manual editing, offline llms.txt validation, HTML-to-Markdown conversion, and all file downloads run 100% client-side in your browser. Only clicking "Auto-fill from site" or "Check live site" sends the public URL you entered to our server endpoint (/api/llms-inspect) so it can fetch your public homepage, sitemap, robots.txt, and llms.txt without browser CORS errors.',
  },
  {
    q: 'Why is the Download button disabled when I first open the tool?',
    a: 'The workspace starts completely empty so you never accidentally publish placeholder example.com URLs to your live site. Enter a valid http:// or https:// website address (or use Auto-fill from site) and the download buttons activate immediately.',
  },
  {
    q: 'What is the RFC 9309 Disallow inheritance bug in robots.txt?',
    a: 'Under RFC 9309 §2.2.1, when you add a specific User-agent block (such as OAI-SearchBot) to robots.txt, that crawler stops inheriting Disallow rules from the wildcard User-agent: * block. If you forget to repeat Disallow: /admin/ or /checkout/ inside each allowed AI bot block, those private paths become crawlable. Our Advanced Studio repeats global Disallows automatically and verifies the compiled robots.txt.',
  },
  {
    q: 'Can I allow AI search citations while blocking AI model training?',
    a: 'Yes. In Simple mode choose "Allow AI search, block AI training" (or "GEO Max Visibility" in Advanced Studio). That permits search/citation bots such as OAI-SearchBot, Claude-SearchBot, and PerplexityBot while disallowing training crawlers such as GPTBot, ClaudeBot, and CCBot. Note that robots.txt compliance is voluntary and depends on each crawler honoring the directive.',
  },
  {
    q: 'Why does the validator show an "approximate token estimate" instead of an exact count?',
    a: 'Every model family uses a different tokenizer, so exact token counts vary across OpenAI, Anthropic, and Google models. The tool computes a fast character-ratio heuristic directly in your browser to estimate context-window fit without loading multi-megabyte tokenizer vocabularies.',
  },
  {
    q: 'How do I install llms.txt on WordPress, Next.js, or Shopify?',
    a: 'On WordPress or cPanel, upload llms.txt into your site root folder (public_html/) beside robots.txt. On Next.js or static hosts, place it in public/llms.txt (or use our generated Next.js Route Handler). On Shopify, upload llms.txt under Content → Files and create a URL redirect from /llms.txt to that file URL, or serve it at the edge via Cloudflare Workers.',
  },
  {
    q: 'What is IETF AIPREF Content-Usage in robots.txt?',
    a: 'Content-Usage (from the IETF AI Preferences working group) is an experimental draft syntax for expressing granular AI training and inference preferences alongside standard robots.txt rules. Because it is still a draft specification, this tool clearly labels it as experimental and keeps standard Allow/Disallow directives intact.',
  },
  {
    q: 'Will switching between Simple view and Advanced Studio lose my work?',
    a: 'No. Both views read and write the exact same workspace state, which also saves automatically to your browser localStorage and supports 20-step Undo and Redo (including undoing a workspace Reset).',
  },
];

export function LlmsTxtGeneratorSeo() {
  return (
    <section className="mt-10 max-w-4xl mx-auto bg-white dark:bg-[#111827] p-6 sm:p-10 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm text-gray-700 dark:text-slate-300">
      <div className="space-y-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          llms.txt Generator, Live Validator &amp; AI Crawler Policy Studio
        </h2>
        <p className="text-sm sm:text-base leading-relaxed">
          Create a clean, spec-compliant <code className="font-mono text-xs bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">llms.txt</code>{' '}
          file for your website in under a minute, check an existing live deployment for broken links or missing
          sections, and generate an RFC 9309-verified <code className="font-mono text-xs bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">robots.txt</code>{' '}
          for AI crawlers—all from one shared workspace.
        </p>
      </div>

      {/* Simple vs Advanced */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800 space-y-3">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          Two Views Over One Shared Workspace
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/60 p-4">
            <h4 className="font-bold text-gray-900 dark:text-white">Simple View (Default)</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
              Built for site owners and marketers who want a correct <code className="font-mono">llms.txt</code> or AI
              bot policy without jargon. Paste your domain, review the auto-filled pages, copy or download, and follow
              the platform upload guide for WordPress, Next.js, Shopify, or cPanel.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/60 p-4">
            <h4 className="font-bold text-gray-900 dark:text-white">Advanced Studio (5 Pro Tabs)</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
              Built for technical SEOs and developers. Manage AI crawler policies (Bot list v{BOT_LIST_VERSION} —
              verify against each vendor&apos;s docs), inspect before/after Auto-Fix diffs, estimate approximate token
              budgets across generic context tiers, compile HTML into clean Markdown for{' '}
              <code className="font-mono">llms-full.txt</code>, and export Next.js, Cloudflare, CSV, or XLSX deliverables.
            </p>
          </div>
        </div>
      </div>

      {/* Minimal Valid Format Example */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800 space-y-3">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          Anatomy of a Clean llms.txt File
        </h3>
        <p className="text-sm leading-relaxed">
          Following the open <code className="font-mono text-xs">llmstxt.org</code> structure keeps your file easy for
          both humans and parsers to read: one H1 title, a concise factual blockquote, and H2 sections grouping links
          with brief descriptions. Put secondary or archival pages under <code className="font-mono text-xs">## Optional</code>{' '}
          so space-constrained readers can skip them first.
        </p>
        <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
{`# Acme Developer Docs

> REST API reference, authentication guides, and webhook schemas for Acme.

## Core Documentation
- [Quickstart](https://acme.dev/docs/quickstart): Create an API key and send your first request.
- [Authentication](https://acme.dev/docs/auth): Bearer token headers, scopes, and key rotation.

## Optional
- [Changelog](https://acme.dev/changelog): Monthly release notes and deprecated endpoints.`}
        </pre>
      </div>

      {/* Honest Adoption & Privacy Callout */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <strong className="block text-sm font-bold mb-1">Practical Note on Adoption &amp; Privacy</strong>
          <p>
            Publishing <code className="font-mono">/llms.txt</code> does not guarantee higher AI search traffic on its
            own—some assistants and developer tools read it today while others rely primarily on standard HTML and
            sitemaps. Keeping it concise, factual, and free of broken URLs ensures it helps tools that do look for it.
            Manual editing and offline validation stay 100% in your browser; only Auto-fill and Check Live send your
            entered public URL to <code className="font-mono">/api/llms-inspect</code>.
          </p>
        </div>
      </div>

      {/* 12 Collapsible FAQs */}
      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800 space-y-3">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
          Frequently Asked Questions
        </h3>
        <div className="space-y-2.5">
          {FAQ_ITEMS.map((item, idx) => (
            <details
              key={idx}
              className="group rounded-2xl border border-gray-200 bg-gray-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-gray-900 dark:text-white">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-gray-400 transition-transform duration-200 group-open:rotate-180"
                >
                  &#9662;
                </span>
              </summary>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>

      {/* Bottom Related Tools Navigation */}
      <nav
        aria-label="Related SEO and developer tools"
        className="mt-8 pt-6 border-t border-gray-200 dark:border-slate-800 flex flex-wrap items-center gap-3 text-xs font-semibold"
      >
        <span className="text-gray-500 dark:text-slate-400">Related Tools:</span>
        <Link
          href="/seo/meta-tag-generator"
          className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Meta Tag Generator
        </Link>
        <Link
          href="/developer/json-formatter"
          className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          JSON Formatter
        </Link>
        <Link
          href="/document/pdf-signer-bates-stamper"
          className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          PDF Signer &amp; Bates Stamper
        </Link>
      </nav>
    </section>
  );
}