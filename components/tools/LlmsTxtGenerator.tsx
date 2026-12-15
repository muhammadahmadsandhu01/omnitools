'use client';

import React, { useCallback, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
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
  compileShareableAuditReport,
  migrateGeoWorkspaceState,
  validateGeoWorkspace,
  validateLlmsInspectResponse,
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
    rawText?: string;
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
    skipped?: boolean;
    reason?: string;
    error?: string;
  }>;
  linkCheckLimit?: number;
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
      const paramGoal = params.get('goal');
      const hasValidGoal = paramGoal === 'check' || paramGoal === 'bots' || paramGoal === 'create';
      if (hasValidGoal) {
        setSimpleGoal(paramGoal);
      }
      if (paramView === 'advanced' || paramView === 'simple') {
        setViewModeState(paramView);
      } else if (hasValidGoal) {
        setViewModeState('simple');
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
        if (parsed?.workspace && typeof parsed.workspace === 'object') {
          dispatch({
            type: 'HYDRATE',
            workspace: migrateGeoWorkspaceState(parsed.workspace),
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

  // Track last Auto-fill host so re-running Auto-fill on the same host sends bypassCache: true
  const lastAutoFillHostRef = useRef<string | null>(null);

  // Phase 5 live inspect endpoint call
  const runLiveInspect = useCallback(
    async (rawUrl: string, mode: 'draft' | 'validate'): Promise<LiveDraftResponse | LiveValidateResponse | null> => {
      const trimmed = rawUrl.trim();
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      if (!isValidHttpUrl(normalized)) {
        setErrorMessage('Enter a valid public domain or URL (for example, https://yourdomain.com).');
        return null;
      }

      let bypassCache = false;
      if (mode === 'draft') {
        try {
          const targetHost = new URL(normalized).host.toLowerCase();
          if (lastAutoFillHostRef.current === targetHost) {
            bypassCache = true;
          }
          lastAutoFillHostRef.current = targetHost;
        } catch {
          // Ignore host parse error
        }
      }

      setErrorMessage(null);
      setLiveLoading(mode);
      trackLlmsEvent(mode === 'draft' ? 'auto_fill_requested' : 'live_check_requested');

      try {
        const res = await fetch('/api/llms-inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bypassCache ? { url: normalized, mode, bypassCache: true } : { url: normalized, mode }),
        });
        const rawData: unknown = await res.json().catch(() => null);
        const validatedRes = validateLlmsInspectResponse(rawData);

        if (res.status >= 500 || rawData === null) {
          if (mode === 'draft') trackLlmsEvent('auto_fill_failed', { status: res.status });
          setErrorMessage('The checker is temporarily unavailable. Please try again in a minute.');
          return null;
        }

        if (!res.ok || !validatedRes.ok) {
          if (mode === 'draft') trackLlmsEvent('auto_fill_failed', { status: res.status });
          const errMsg = !validatedRes.ok
            ? `${validatedRes.message} Next step: ${validatedRes.nextStep}`
            : 'The checker could not inspect that URL right now. Please check the address and try again.';
          setErrorMessage(errMsg);
          return null;
        }

        const data = validatedRes.data as unknown as LiveDraftResponse & LiveValidateResponse;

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
        setErrorMessage('The checker is temporarily unavailable. Please try again in a minute.');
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
  const validation = useMemo(() => validateGeoWorkspace(deferredWorkspace, { llmsTxt, robotsTxt }), [deferredWorkspace, llmsTxt, robotsTxt]);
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
  const tabRefs = useRef<Record<PlatformKey, HTMLButtonElement | null>>({
    wordpress: null,
    nextjs: null,
    shopify: null,
    cpanel: null,
  });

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

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % PLATFORMS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + PLATFORMS.length) % PLATFORMS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = PLATFORMS.length - 1;
    else return;
    e.preventDefault();
    const nextPlatform = PLATFORMS[nextIdx].id;
    setPlatform(nextPlatform);
    tabRefs.current[nextPlatform]?.focus();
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
          {PLATFORMS.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              id={`install-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={platform === item.id}
              aria-controls={`install-panel-${item.id}`}
              tabIndex={platform === item.id ? 0 : -1}
              onClick={() => setPlatform(item.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition motion-reduce:transition-none ${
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

      <div
        role="tabpanel"
        id={`install-panel-${current.id}`}
        aria-labelledby={`install-tab-${current.id}`}
      >
        <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-gray-700 dark:text-slate-300">
          {current.steps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-gray-600 dark:text-slate-400">{current.verifyNote}</p>
      </div>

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
  onCopyReportText: (reportText: string) => void;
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
  onReplaceWorkspace,
  onApplyPreset,
  onRunLiveInspect,
  onDownloadText,
  onOpenAutoFix,
  onCopyReportText,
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
    if (parsed.truncated) {
      setPageError(`Imported the first 5,000 of ${parsed.totalFound.toLocaleString()} URLs.`);
    }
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
                    aria-label="Paste URLs or sitemap XML"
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
                  aria-label="Page URL"
                  value={newPageUrl}
                  onChange={(e) => setNewPageUrl(e.target.value)}
                  placeholder="Page URL (e.g. /docs or https://...)"
                  className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  aria-label="Short page title"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="Short page title (optional)"
                  className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Short page description"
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
                              <p className="font-bold">
                                {issue.title.replace(/No Active Markdown Links in llms\.txt/gi, 'Add at least one page').replace(/Markdown links/gi, 'Add at least one page').replace(/Tab 1/gi, 'Add pages above')}
                              </p>
                              <p className="mt-0.5 opacity-90">
                                {issue.remediation
                                  .replace(/Add links or import a sitemap\.xml in Tab 1\.?/gi, 'Add pages above or paste a list of URLs.')
                                  .replace(/in Tab 1/gi, 'in Add pages above')
                                  .replace(/Tab 1/gi, 'Add pages above')
                                  .replace(/Markdown links/gi, 'pages')}
                              </p>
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
                <pre tabIndex={0} className="max-h-72 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-3.5 font-mono text-xs text-gray-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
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

              {/* C2: Platform Install Guide (WordPress, Next.js, Shopify, cPanel) */}
              <InstallGuideCard siteUrl={workspace.siteUrl} />

              {/* C2/C5: Post-download Next steps card with Verify my site button */}
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  downloadedRecently
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40'
                    : 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {downloadedRecently ? 'File downloaded — next steps after uploading' : 'Next steps after uploading'}
                </div>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  After uploading <code className="font-mono">llms.txt</code> to your site root, run a live check to confirm it is reachable and valid.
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
                <div className="flex flex-wrap items-center justify-between gap-3">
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
                  {liveValidateResult.llmsTxt.found &&
                    typeof (liveValidateResult.validation?.healthScore ?? liveValidateResult.healthScore) === 'number' && (
                      <span className="inline-flex items-center rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-extrabold text-emerald-800 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
                        Score: {liveValidateResult.validation?.healthScore ?? liveValidateResult.healthScore}/100
                      </span>
                    )}
                </div>
              </div>

              {/* C1: Validator Issue List + Fix in Studio + Copy report */}
              {liveValidateResult.llmsTxt.found && (() => {
                const liveIssues = liveValidateResult.validation?.lintIssues ?? liveValidateResult.lintIssues ?? [];
                const rawLlms = liveValidateResult.llmsTxt.rawText ?? liveValidateResult.llmsTxt.rawContent ?? '';
                const rawRobots = liveValidateResult.robotsTxt.rawText ?? liveValidateResult.robotsTxt.rawContent ?? '';

                const buildWorkspaceFromLive = (): GeoWorkspaceState => {
                  const baseWs = createEmptyGeoWorkspace();
                  const parsedLlms = rawLlms ? parseExistingLlmsTxt(rawLlms, liveValidateResult.siteUrl) : null;
                  const parsedRobots = rawRobots ? parseExistingRobotsTxt(rawRobots, baseWs.bots) : null;
                  return {
                    ...baseWs,
                    siteUrl: liveValidateResult.siteUrl,
                    projectName: parsedLlms?.projectName || baseWs.projectName,
                    summaryBlockquote: parsedLlms?.summaryBlockquote || '',
                    overviewParagraphs: parsedLlms?.overviewParagraphs || [],
                    links: parsedLlms?.links || [],
                    includeBaseUrlHeader: Boolean(parsedLlms?.baseUrl),
                    bots: parsedRobots ? parsedRobots.updatedBots : baseWs.bots,
                    globalDisallowPaths: parsedRobots ? parsedRobots.globalDisallowPaths : baseWs.globalDisallowPaths,
                    deprecatedTokensDetected: parsedRobots ? parsedRobots.deprecatedTokensDetected : [],
                  };
                };

                const handleFixInStudio = () => {
                  const loadedWs = buildWorkspaceFromLive();
                  onReplaceWorkspace(loadedWs, { isSampleData: false, activeSampleId: null });
                  setSimpleGoal('create');
                  setStep(2);
                };

                const handleCopyLiveReport = () => {
                  const loadedWs = buildWorkspaceFromLive();
                  const reportText = compileShareableAuditReport(loadedWs, {
                    llmsTxt: rawLlms || undefined,
                    robotsTxt: rawRobots || undefined,
                  });
                  onCopyReportText(reportText);
                };

                return (
                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        Validation results ({liveIssues.length} {liveIssues.length === 1 ? 'issue' : 'issues'})
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleFixInStudio}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          Fix in Studio
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyLiveReport}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy report
                        </button>
                      </div>
                    </div>

                    {liveIssues.length === 0 ? (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>No issues found</span>
                      </div>
                    ) : (
                      <ul className="space-y-2.5" aria-label="Live llms.txt validation issues">
                        {liveIssues.map((issue) => {
                          const isCrit = issue.severity === 'CRITICAL';
                          const isHigh = issue.severity === 'HIGH';
                          return (
                            <li
                              key={issue.id}
                              className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                                isCrit
                                  ? 'border-rose-200 bg-rose-50/90 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100'
                                  : isHigh
                                  ? 'border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100'
                                  : 'border-blue-200 bg-blue-50/90 text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-100'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">{issue.title}</span>
                                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide dark:bg-slate-900/80">
                                  {issue.severity}
                                </span>
                                {typeof issue.line === 'number' && (
                                  <span className="font-mono text-[11px] font-semibold">
                                    Line {issue.line}:{issue.column ?? 1}
                                  </span>
                                )}
                              </div>
                              {issue.lineExcerpt && (
                                <pre className="overflow-x-auto rounded-lg bg-white/80 px-2.5 py-1.5 font-mono text-[11px] text-gray-800 dark:bg-slate-900/90 dark:text-slate-200">
                                  <code>{issue.lineExcerpt}</code>
                                </pre>
                              )}
                              <p className="leading-relaxed opacity-90">
                                {issue.whyItMatters || issue.explanation}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })()}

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
                    Sampled link reachability (up to {liveValidateResult.linkCheckLimit ?? 10} links, same domain only):{' '}
                    {liveValidateResult.linkChecks?.filter((c) => c.ok).length ?? 0} /{' '}
                    {liveValidateResult.linkChecks?.filter((c) => !c.skipped).length ?? 0} OK
                    {(liveValidateResult.linkChecks?.filter((c) => c.skipped).length ?? 0) > 0 && (
                      <>
                        {' '}
                        ({liveValidateResult.linkChecks?.filter((c) => c.skipped).length} not checked — other domain)
                      </>
                    )}
                  </p>
                  {liveValidateResult.linkChecks && liveValidateResult.linkChecks.length > 0 && (
                    <ul className="mt-1 space-y-0.5 pl-4 list-disc">
                      {liveValidateResult.linkChecks.map((chk, idx) => (
                        <li key={`${chk.url}-${idx}`} className="truncate">
                          {chk.url} —{' '}
                          {chk.skipped
                            ? chk.reason || 'not checked (other domain)'
                            : chk.ok
                            ? `HTTP ${chk.status}`
                            : chk.status
                            ? `HTTP ${chk.status}`
                            : chk.error || 'unreachable'}
                        </li>
                      ))}
                    </ul>
                  )}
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

          <pre tabIndex={0} className="max-h-60 overflow-auto rounded-xl border border-gray-200 bg-gray-50 p-3.5 font-mono text-xs text-gray-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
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

const AdvancedStudio = dynamic(() => import('./LlmsTxtAdvancedStudio'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
    >
      Loading Advanced Studio...
    </div>
  ),
});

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
  const [shareableReportFallback, setShareableReportFallback] = useState<string | null>(null);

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

  const handleCopyReportText = (reportText: string) => {
    const showFallback = () => {
      setShareableReportFallback(reportText);
      studio.setStatusBanner({
        message: 'Clipboard access is unavailable. Select and copy the report from the box below.',
        tone: 'warning',
      });
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(reportText)
        .then(() => {
          setShareableReportFallback(null);
          studio.setStatusBanner({
            message: 'Copied shareable audit report to clipboard.',
            tone: 'success',
          });
        })
        .catch(() => {
          showFallback();
        });
    } else {
      showFallback();
    }
  };

  const handleDownloadText = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const req: PendingSampleDownload = { kind: 'text', filename, textContent: content, mime };
    if (studio.isSampleData) {
      setPendingDownload(req);
      return;
    }
    if (!studio.canDownload && filename !== 'robots.txt') {
      studio.setErrorMessage(studio.downloadGate.reason || 'Fix critical issues before downloading.');
      return;
    }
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

      {/* C4: Shareable Report Action Bar & Accessible Live Status Region */}
      {(() => {
        const hasWorkspaceInput = Boolean(
          studio.workspace.siteUrl.trim() ||
            studio.workspace.projectName.trim() ||
            studio.workspace.summaryBlockquote.trim() ||
            studio.workspace.links.length > 0
        );
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <span role="status" aria-live="polite" className="text-slate-700 dark:text-slate-300">
              {studio.statusBanner?.message
                ? studio.statusBanner.message
                : hasWorkspaceInput
                ? `Workspace ready: ${studio.workspace.links.filter((l) => l.includedInLlmsTxt).length} curated links · Health ${studio.validation.healthScore}/100`
                : 'Start by entering your website URL'}
            </span>
            {hasWorkspaceInput && (
              <button
                type="button"
                onClick={() => {
                  const reportText = compileShareableAuditReport(studio.workspace, {
                    llmsTxt: studio.llmsTxt,
                    robotsTxt: studio.robotsTxt,
                  });
                  handleCopyReportText(reportText);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Copy shareable report
              </button>
            )}
          </div>
        );
      })()}

      {/* F7: Manual copy fallback when navigator.clipboard is unavailable or blocked */}
      {shareableReportFallback !== null && (
        <div
          role="region"
          aria-label="Manual copy shareable audit report"
          className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-xs dark:border-amber-800/70 dark:bg-amber-950/30"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              Clipboard access is unavailable in this browser. Select and copy the report below (Ctrl+C / Cmd+C).
            </p>
            <button
              type="button"
              onClick={() => setShareableReportFallback(null)}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
            >
              Close
            </button>
          </div>
          <textarea
            readOnly
            aria-label="Shareable audit report text"
            value={shareableReportFallback}
            onFocus={(e) => e.currentTarget.select()}
            rows={8}
            className="w-full rounded-xl border border-amber-300 bg-white p-3 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 dark:border-amber-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      )}

      {/* Accessible Live Status & Error Region */}
      <div role="status" aria-live="polite" aria-atomic="true" className="space-y-2">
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
          onCopyReportText={handleCopyReportText}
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
      <p className="text-center text-[11px] text-gray-600 dark:text-slate-300">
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