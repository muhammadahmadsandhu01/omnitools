import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractPdfPages, renderPdfPageToDataUrl } from '@/lib/pdfClientEngine';
import { parsePdfWithPdfJs, type PdfJsModuleLike } from '@/lib/pdfRedlineCompareEngine';

const ROOT_DIR = process.cwd();
const SCAN_DIRS = ['app', 'components', 'lib'];

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      collectSourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

function findMatchingParen(src: string, openIndex: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIndex; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function extractGetDocumentCallArgs(content: string, matchStart: number, matchEnd: number): string {
  let idx = matchEnd;
  while (idx < content.length && /\s/.test(content[idx])) idx++;

  // Handle parenthesized TS casts: (pdfjs.getDocument as unknown as (...) => ...)({ ... })
  if (content.slice(idx, idx + 3) === 'as ') {
    const outerOpen = content.lastIndexOf('(', matchStart);
    if (outerOpen !== -1) {
      const outerClose = findMatchingParen(content, outerOpen);
      if (outerClose !== -1) {
        idx = outerClose + 1;
        while (idx < content.length && /\s/.test(content[idx])) idx++;
      }
    }
  }

  if (content[idx] !== '(') return '';
  const argsClose = findMatchingParen(content, idx);
  return argsClose !== -1 ? content.slice(idx, argsClose + 1) : '';
}

describe('CVE-2024-4367 — PDF.js isEvalSupported hardening', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: originalDocument,
      configurable: true,
      writable: true,
    });
  });

  it('passes isEvalSupported: false on every getDocument call across app/, components/, and lib/', () => {
    const files = SCAN_DIRS.flatMap((d) => collectSourceFiles(path.join(ROOT_DIR, d)));
    const callSites: Array<{ file: string; line: number; hasHardening: boolean }> = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(ROOT_DIR, file).replace(/\\/g, '/');
      const re = /\b[A-Za-z0-9_$]+\.getDocument\b/g;
      let match: RegExpExecArray | null;

      while ((match = re.exec(content)) !== null) {
        const before = content.slice(Math.max(0, match.index - 24), match.index);
        if (/\btypeof\s+$/.test(before)) continue;

        const line = content.slice(0, match.index).split(/\r?\n/).length;
        const callArgs = extractGetDocumentCallArgs(content, match.index, match.index + match[0].length);
        const hasHardening = /isEvalSupported\s*:\s*false/.test(callArgs);
        callSites.push({ file: rel, line, hasHardening });
      }
    }

    expect(callSites.length).toBeGreaterThanOrEqual(10);
    const unhardened = callSites.filter((site) => !site.hasHardening);
    expect(unhardened).toEqual([]);
  });

  it('passes isEvalSupported: false at runtime in extractPdfPages', async () => {
    const getDocument = vi.fn(() => ({
      promise: Promise.resolve({
        numPages: 1,
        getPage: vi.fn(async () => ({
          getViewport: () => ({ width: 595, height: 842 }),
          getTextContent: async () => ({
            items: [{ str: 'Invoice Total', transform: [12, 0, 0, 12, 40, 700], width: 80, height: 12 }],
          }),
          render: () => ({ promise: Promise.resolve() }),
        })),
        destroy: vi.fn(async () => undefined),
      }),
    }));

    Object.defineProperty(globalThis, 'window', {
      value: { pdfjsLib: { GlobalWorkerOptions: { workerSrc: '' }, getDocument } },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: {},
      configurable: true,
      writable: true,
    });

    const pages = await extractPdfPages(new Uint8Array([37, 80, 68, 70]));
    expect(pages).toHaveLength(1);
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({ isEvalSupported: false }));
  });

  it('passes isEvalSupported: false at runtime in renderPdfPageToDataUrl', async () => {
    const getDocument = vi.fn(() => ({
      promise: Promise.resolve({
        numPages: 1,
        getPage: vi.fn(async () => ({
          getViewport: () => ({ width: 200, height: 300 }),
          getTextContent: async () => ({ items: [] }),
          render: () => ({ promise: Promise.resolve() }),
        })),
        destroy: vi.fn(async () => undefined),
      }),
    }));

    const mockCtx = { fillStyle: '', fillRect: vi.fn() };
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockCtx),
      toDataURL: vi.fn(() => 'data:image/jpeg;base64,stub'),
    };

    Object.defineProperty(globalThis, 'window', {
      value: { pdfjsLib: { GlobalWorkerOptions: { workerSrc: '' }, getDocument } },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: { createElement: vi.fn(() => mockCanvas) },
      configurable: true,
      writable: true,
    });

    const rendered = await renderPdfPageToDataUrl(new Uint8Array([37, 80, 68, 70]), 1);
    expect(rendered.dataUrl).toBe('data:image/jpeg;base64,stub');
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({ isEvalSupported: false }));
  });

  it('passes isEvalSupported: false at runtime in parsePdfWithPdfJs', async () => {
    const getDocument = vi.fn(() => ({
      promise: Promise.resolve({
        numPages: 1,
        getPage: vi.fn(async () => ({
          getViewport: () => ({ width: 595, height: 842 }),
          getTextContent: async () => ({
            items: [{ str: 'Clause 1', transform: [12, 0, 0, 12, 50, 750], width: 60, height: 12 }],
          }),
          render: () => ({ promise: Promise.resolve() }),
        })),
        getMetadata: vi.fn(async () => ({ info: {} })),
        destroy: vi.fn(async () => undefined),
      }),
    }));

    const mockPdfJs: PdfJsModuleLike = { getDocument };
    const parsed = await parsePdfWithPdfJs(
      new TextEncoder().encode('%PDF-1.7\n%%EOF\n'),
      'sample.pdf',
      mockPdfJs
    );
    expect(parsed.pages).toHaveLength(1);
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({ isEvalSupported: false }));
  });
});