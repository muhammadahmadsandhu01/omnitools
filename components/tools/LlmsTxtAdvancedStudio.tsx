'use client';

import React, { useMemo, useRef, useState } from 'react';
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
  convertHtmlToCleanMarkdown,
  exportGeoInventoryCsv,
  exportGeoInventoryXlsx,
  generateLinkId,
  humanizeUrlSlugToTitleAndDescription,
  isValidHttpUrl,
  parseExistingLlmsTxt,
  parseExistingRobotsTxt,
  parseSitemapXmlOrUrlListWithMeta,
  sanitizeSafeHttpUrl,
  sanitizeSingleLineText,
  type AiBotPermission,
  type AiCrawlerRole,
  type GeoDeliverableKey,
  type GeoLintIssue,
  type GeoPresetId,
  type GeoWorkspaceState,
  type LlmsLinkItem,
  type LlmsSectionCategory,
  type Rfc9309VerificationResult,
  type TokenBudgetReport,
} from '@/lib/llmsTxtGeneratorEngine';
import type { GeoWorkbenchTab, LiveValidateResponse } from './LlmsTxtGenerator';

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
        res.truncated
          ? `Imported the first 5,000 of ${res.totalFound.toLocaleString()} URLs.`
          : `Imported ${res.links.length} link${res.links.length === 1 ? '' : 's'}${
              res.needsExpansion.length ? ` (${res.needsExpansion.length} child sitemap XML URLs detected)` : ''
            }.`,
        res.truncated ? 'warning' : 'success',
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
        onSetStatus(
          res.truncated
            ? `Imported the first 5,000 of ${res.totalFound.toLocaleString()} URLs.`
            : `Imported ${res.links.length} URLs from ${fileName}.`,
          res.truncated ? 'warning' : 'success',
        );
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
        onSetStatus(
          res.truncated
            ? `Imported the first 5,000 of ${res.totalFound.toLocaleString()} URLs.`
            : `Imported ${res.links.length} URLs from ${fileName}.`,
          res.truncated ? 'warning' : 'success',
        );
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
                aria-label="Import llms.txt, robots.txt, sitemap.xml, or HTML file"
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
                aria-label="Canonical Site URL"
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
                aria-label="H1 Project Title"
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
              aria-label="Blockquote Summary"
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
              Include <code>Base URL:</code> header (optional convention used by some tools)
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
                aria-label="Overview Paragraphs"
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
                aria-label="Paste sitemap.xml or URL list"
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
              aria-label="New link URL"
            value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="URL (e.g. /docs/api or https://...)"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-5 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="text"
              aria-label="New link title"
            value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Link Title"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-3 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <select
              aria-label="New link section"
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
                aria-label="Custom section name"
            value={customSectionName}
                onChange={(e) => setCustomSectionName(e.target.value)}
                placeholder="Custom H2 section name (e.g. SDKs & Plugins)"
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 sm:col-span-12 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            )}
            <input
              type="text"
              aria-label="New link description"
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

          <pre tabIndex={0} className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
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
                  aria-label="Paste existing robots.txt to import"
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
                  aria-label="Filter AI crawler bots"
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

            <div tabIndex={0} className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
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
                              ? 'bg-emerald-700 text-white'
                              : perm === 'BLOCK'
                                ? 'bg-rose-700 text-white'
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
                        aria-label={`Custom Allow paths for ${bot.userAgent}`}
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
                        aria-label={`Custom Disallow paths for ${bot.userAgent}`}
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
                aria-label="Add global disallow path"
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
                Include optional IETF AIPREF <code>Content-Usage</code> directives (experimental draft — off by default unless enabled or using the EU DSM preset)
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
                  aria-label="Crawl-Delay in seconds"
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
                    aria-label="W3C TDM Reservation Policy URL"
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
                    aria-label="W3C TDM Contact Email"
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
                    aria-label="W3C TDM License SPDX Identifier"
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

            <pre tabIndex={0} className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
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
              aria-label="Live site URL to inspect"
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
            aria-label="Paste raw llms.txt to validate"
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
                    {issue.line && (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Line {issue.line}{issue.column ? `:${issue.column}` : ''}
                      </span>
                    )}
                    {issue.sourceRef && (
                      <span className="text-[10px] text-gray-500 dark:text-slate-400">{issue.sourceRef}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-gray-600 dark:text-slate-400">{issue.explanation}</p>
                  {issue.lineExcerpt && (
                    <code className="mt-1 block truncate rounded bg-amber-50 px-2 py-1 font-mono text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      L{issue.line ?? 1}: {issue.lineExcerpt}
                    </code>
                  )}
                  {issue.whyItMatters && (
                    <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-400">
                      <strong className="text-gray-700 dark:text-slate-300">Why it matters:</strong> {issue.whyItMatters}
                    </p>
                  )}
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
              aria-label="Source Page URL for HTML to Markdown"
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
              aria-label="Target llms.txt section"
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
            aria-label="Raw HTML input to convert to Markdown"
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
        <pre tabIndex={0} className="mt-3 max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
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

        <pre tabIndex={0} className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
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

export interface AdvancedStudioProps {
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

export default function AdvancedStudio(props: AdvancedStudioProps) {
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