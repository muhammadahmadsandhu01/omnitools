/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState, useRef, useId } from 'react';
import {
  UploadCloud,
  Download,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Sparkles,
  Presentation,
  FileText,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import {
  convertPdfToPpt,
  buildPptxArchive,
  validatePageRangeInput,
  generateDemoPdfBytes,
  type PptAspectRatio,
  type PptSlideMode,
  type PdfToPptResult,
} from '@/lib/pdfToPptEngine';

const MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB
const LARGE_FILE_ADVISORY_BYTES = 50 * 1024 * 1024; // 50 MB
const INITIAL_STORYBOARD_COUNT = 12;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PdfToPpt() {
  const formId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [aspectRatio, setAspectRatio] = useState<PptAspectRatio>('16:9');
  const [mode, setMode] = useState<PptSlideMode>('visual_slide_with_notes');
  const [dpi, setDpi] = useState<72 | 150 | 300>(150);
  const [pageRange, setPageRange] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfToPptResult | null>(null);
  const [excludedSlides, setExcludedSlides] = useState<Set<number>>(new Set());
  const [showAllSlides, setShowAllSlides] = useState<boolean>(false);

  const rangeValidation = validatePageRangeInput(pageRange);

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileSelect = (file: File) => {
    setError(null);
    setResult(null);
    setExcludedSlides(new Set());
    setShowAllSlides(false);

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please upload a valid PDF document (.pdf).');
      resetFileInput();
      return;
    }

    if (file.size === 0) {
      setError('The selected PDF file is empty (0 bytes).');
      resetFileInput();
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        `File exceeds the 250 MB browser memory limit (${formatBytes(file.size)}). Try splitting the PDF first or selecting a smaller document.`
      );
      resetFileInput();
      return;
    }

    setSelectedFile(file);
  };

  const handleLoadDemoPdf = async () => {
    setError(null);
    setIsLoadingDemo(true);
    try {
      const demoBytes = await generateDemoPdfBytes();
      const demoFile = new File(
        [demoBytes as unknown as BlobPart],
        'kivarotools-sample-pitch-deck.pdf',
        { type: 'application/pdf' }
      );
      setSelectedFile(demoFile);
      setResult(null);
      setExcludedSlides(new Set());
      setShowAllSlides(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate the sample PDF presentation.'
      );
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setResult(null);
    setError(null);
    setProgress(null);
    setExcludedSlides(new Set());
    setShowAllSlides(false);
    resetFileInput();
  };

  const handleConvert = async () => {
    if (!selectedFile) return;

    const validation = validatePageRangeInput(pageRange);
    if (!validation.valid) {
      setError(validation.error || 'Please enter a valid page range.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setProgress(null);
    setExcludedSlides(new Set());
    setShowAllSlides(false);

    try {
      const ab = await selectedFile.arrayBuffer();
      const res = await convertPdfToPpt(new Uint8Array(ab), selectedFile.name, {
        aspectRatio,
        mode,
        dpi,
        pageRange: pageRange.trim() || 'all',
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to build PowerPoint (.pptx) presentation from PDF.'
      );
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const toggleSlideIncluded = (slideNumber: number) => {
    setExcludedSlides((prev) => {
      const next = new Set(prev);
      if (next.has(slideNumber)) {
        next.delete(slideNumber);
      } else {
        next.add(slideNumber);
      }
      return next;
    });
  };

  const handleDownloadPptx = async () => {
    if (!result) return;
    const includedSlides = result.slides.filter((sl) => !excludedSlides.has(sl.slideNumber));
    if (includedSlides.length === 0) {
      setError('Keep at least one slide selected in the Storyboard before downloading.');
      return;
    }

    setError(null);
    setIsDownloading(true);

    try {
      let downloadBlob = result.pptxBlob;

      // Rebuild the .pptx archive when the user curated slides in the Storyboard
      if (includedSlides.length !== result.slides.length) {
        const reindexed = includedSlides.map((sl, idx) => ({
          ...sl,
          slideNumber: idx + 1,
        }));
        const bytes = await buildPptxArchive(
          reindexed,
          result.aspectRatio,
          result.mode || mode
        );
        downloadBlob = new Blob([bytes as unknown as BlobPart], {
          type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        });
      }

      const url = URL.createObjectURL(downloadBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to package curated .pptx slides for download.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const includedCount = result
    ? result.slides.filter((sl) => !excludedSlides.has(sl.slideNumber)).length
    : 0;

  const visibleSlides = result
    ? showAllSlides
      ? result.slides
      : result.slides.slice(0, INITIAL_STORYBOARD_COUNT)
    : [];

  const aspectLabel =
    result?.aspectRatio === '4:3' ? '4:3 Standard' : '16:9 Widescreen';

  const modeLabel =
    (result?.mode || mode) === 'editable_text_boxes'
      ? 'Editable Text Boxes'
      : `High-DPI Visual Slides (${result?.dpi || dpi} DPI)`;

  return (
    <div className="w-full space-y-5">
      {/* Privacy & Spec Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Client-Side PDF to PPTX Builder • Your PDF Never Leaves Your Browser</span>
        </div>
        <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
          16:9 &amp; 4:3 • Up to 250 MB
        </span>
      </div>

      {/* Upload Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload PDF file or drag and drop here"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFileSelect(f);
        }}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950 ${isDragging
            ? 'border-orange-500 bg-orange-50/60 dark:bg-orange-950/30'
            : 'border-slate-300 bg-slate-50/70 hover:border-orange-500 hover:bg-orange-50/20 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-orange-500'
          }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileSelect(f);
            e.target.value = '';
          }}
        />
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-950/70 dark:text-orange-400">
          <UploadCloud className="h-7 w-7" />
        </div>
        <p className="text-base font-bold text-slate-900 dark:text-white break-words">
          {selectedFile ? selectedFile.name : 'Click or Drag & Drop your PDF Presentation or Report'}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {selectedFile
            ? `Size: ${formatBytes(selectedFile.size)} • Ready to convert to .pptx locally`
            : 'Converts PDF pages into native Microsoft PowerPoint (.pptx) slides without uploading files'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={isLoadingDemo || isProcessing}
            onClick={(e) => {
              e.stopPropagation();
              handleLoadDemoPdf();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-orange-400 hover:text-orange-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-orange-500 dark:hover:text-orange-300"
          >
            {isLoadingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-orange-500" />
            )}
            <span>Load 3-Page Demo PDF</span>
          </button>
          {selectedFile && (
            <button
              type="button"
              disabled={isProcessing}
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear File</span>
            </button>
          )}
        </div>
      </div>

      {/* Large File RAM Advisory */}
      {selectedFile && selectedFile.size >= LARGE_FILE_ADVISORY_BYTES && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Large PDF detected ({formatBytes(selectedFile.size)}). For faster local processing and
            lower browser memory use, consider <strong>150 DPI</strong> or converting a specific{' '}
            <strong>Page Range</strong>.
          </span>
        </div>
      )}

      {/* Conversion Settings */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-mode`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Slide Reconstruction Mode
            </label>
            <select
              id={`${formId}-mode`}
              value={mode}
              onChange={(e) => setMode(e.target.value as PptSlideMode)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="visual_slide_with_notes">High-DPI Visual Slides (Exact Layout)</option>
              <option value="editable_text_boxes">Editable Native PowerPoint Text Boxes</option>
            </select>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {mode === 'visual_slide_with_notes'
                ? 'Preserves exact charts, math & layout as high-resolution slides.'
                : 'Extracts selectable PDF headings & up to 12 bullets into editable shapes.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-ratio`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Slide Aspect Ratio
            </label>
            <select
              id={`${formId}-ratio`}
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as PptAspectRatio)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="16:9">Widescreen 16:9 (13.33 × 7.5 in)</option>
              <option value="4:3">Standard 4:3 (10 × 7.5 in)</option>
            </select>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {aspectRatio === '16:9'
                ? 'Best for modern monitors, Zoom & conference displays.'
                : 'Best for older projectors & classic slide handouts.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-dpi`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Slide Resolution (DPI)
            </label>
            <select
              id={`${formId}-dpi`}
              value={dpi}
              disabled={mode === 'editable_text_boxes'}
              onChange={(e) => setDpi(Number(e.target.value) as 72 | 150 | 300)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value={72}>72 DPI (Compact Email Deck)</option>
              <option value={150}>150 DPI (Standard HD Presentation)</option>
              <option value={300}>300 DPI (Ultra-Crisp Conference Display)</option>
            </select>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {mode === 'editable_text_boxes'
                ? 'Not needed in Editable mode — text shapes scale as crisp vectors.'
                : 'Higher DPI improves chart sharpness but increases .pptx file size.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`${formId}-range`}
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Page Range (Optional)
            </label>
            <input
              id={`${formId}-range`}
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="All (e.g. 2-10, 14)"
              aria-invalid={!rangeValidation.valid}
              className={`w-full rounded-xl border bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${rangeValidation.valid
                  ? 'border-slate-200 focus:border-orange-500 focus:ring-orange-500/20 dark:border-slate-700'
                  : 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700'
                }`}
            />
            <p
              className={`text-[11px] leading-snug ${rangeValidation.valid
                  ? 'text-slate-500 dark:text-slate-400'
                  : 'font-medium text-rose-600 dark:text-rose-400'
                }`}
            >
              {rangeValidation.valid
                ? 'Leave blank for all pages, or filter e.g. 2-12, 15.'
                : rangeValidation.error}
            </p>
          </div>
        </div>

        {/* Primary Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
            {isProcessing && progress
              ? `Rendering page ${progress.current} of ${progress.total} locally...`
              : isProcessing
                ? 'Reading PDF structure locally...'
                : selectedFile
                  ? `Ready to convert "${selectedFile.name}"`
                  : 'Upload a PDF or load the 3-page demo deck to begin.'}
          </div>

          <div className="flex w-full sm:w-auto items-center gap-2">
            {selectedFile && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleClear}
                aria-label="Clear file"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              disabled={!selectedFile || isProcessing || !rangeValidation.valid}
              onClick={handleConvert}
              className="inline-flex min-h-[44px] flex-1 sm:flex-none shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{isProcessing ? 'Building .pptx...' : 'Convert PDF to PPTX'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {isProcessing && progress && progress.total > 0 && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-orange-600 transition-all duration-200"
              style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Results & Interactive Slide Storyboard */}
      {result && (
        <div
          aria-live="polite"
          className="space-y-6 rounded-3xl border border-slate-200 bg-slate-50/60 p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                  {result.fileName}{' '}
                  {includedCount === result.slideCount && (
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      ({formatBytes(result.pptxBytes.byteLength)})
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {includedCount} of {result.slideCount} Slides Selected • {aspectLabel} •{' '}
                  {modeLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={includedCount === 0 || isDownloading}
              onClick={handleDownloadPptx}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {isDownloading
                  ? 'Packaging...'
                  : `Download PowerPoint (.pptx)${includedCount !== result.slideCount ? ` (${includedCount} Slides)` : ''
                  }`}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Presentation className="h-4 w-4 text-orange-500" />
                <span>Interactive Slide Storyboard ({includedCount}/{result.slideCount} Included)</span>
              </h4>

              {result.slideCount > 1 && (
                <div className="flex items-center gap-2">
                  {excludedSlides.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setExcludedSlides(new Set())}
                      className="text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
                    >
                      Select All
                    </button>
                  )}
                  <span className="text-[11px] text-slate-400">
                    Click any slide card to toggle it ON/OFF before download
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleSlides.map((sl) => {
                const isExcluded = excludedSlides.has(sl.slideNumber);
                return (
                  <button
                    key={sl.slideNumber}
                    type="button"
                    onClick={() => toggleSlideIncluded(sl.slideNumber)}
                    aria-pressed={!isExcluded}
                    className={`group text-left overflow-hidden rounded-2xl border bg-white shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-slate-900 ${isExcluded
                        ? 'border-slate-200 opacity-50 grayscale dark:border-slate-800'
                        : 'border-slate-200 hover:border-orange-400 dark:border-slate-800 dark:hover:border-orange-500'
                      }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-950 ${result.aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-video'
                        }`}
                    >
                      <img
                        src={sl.previewDataUrl}
                        alt={`Slide ${sl.slideNumber} preview from PDF page ${sl.pageNumber}`}
                        className="h-full w-full object-contain"
                      />
                      <span
                        className={`absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold shadow-xs ${isExcluded
                            ? 'bg-slate-900/80 text-slate-200'
                            : 'bg-emerald-600/90 text-white'
                          }`}
                      >
                        {isExcluded ? (
                          <>
                            <Square className="h-3 w-3" /> Excluded
                          </>
                        ) : (
                          <>
                            <CheckSquare className="h-3 w-3" /> Included
                          </>
                        )}
                      </span>
                    </div>
                    <div className="space-y-1 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-orange-600 dark:text-orange-400">
                        <span>Slide {sl.slideNumber}</span>
                        <span className="text-slate-400">
                          PDF Page {sl.pageNumber}
                          {sl.bullets.length > 0 ? ` • ${sl.bullets.length} bullets` : ''}
                        </span>
                      </div>
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {sl.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {result.slides.length > INITIAL_STORYBOARD_COUNT && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllSlides((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-400 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {showAllSlides ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      <span>Show First {INITIAL_STORYBOARD_COUNT} Slides</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      <span>Show All {result.slides.length} Slides</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}