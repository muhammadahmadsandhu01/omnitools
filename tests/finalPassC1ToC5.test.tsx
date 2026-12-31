// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import LlmsTxtGenerator from '@/components/tools/LlmsTxtGenerator';
import { handleValidateMode } from '@/app/api/llms-inspect/route';

const FLAWED_LIVE_LLMS = [
  '# Acme Cloud',
  '',
  '> World-class revolutionary platform for developers.',
  '',
  '## Core Documentation',
  '',
  '- [Getting Started](/docs/start): Quick setup guide',
  '- [API Reference](https://acme-live.dev/api): REST endpoints',
  '- [API Reference Copy](https://acme-live.dev/api): Duplicate endpoint link',
].join('\n');

const CLEAN_LIVE_LLMS = [
  '# Acme Cloud',
  '',
  '> Documentation index for Acme Cloud APIs and SDKs.',
  '',
  '## Core Documentation',
  '',
  '- [Getting Started](https://acme-live.dev/docs/start): Quick setup guide',
  '- [API Reference](https://acme-live.dev/api): REST endpoints',
].join('\n');

const LIVE_ROBOTS = [
  'User-agent: *',
  'Allow: /',
  '',
  'User-agent: GPTBot',
  'Disallow: /',
].join('\n');

async function buildLiveValidatePayload(llmsBody: string) {
  const mockFetch: typeof fetch = async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.endsWith('/llms.txt')) {
      return new Response(llmsBody, {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
    if (url.endsWith('/robots.txt')) {
      return new Response(LIVE_ROBOTS, {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
    if (url.endsWith('/llms-full.txt')) {
      return new Response('Not Found', { status: 404 });
    }
    return new Response('OK', { status: 200, headers: { 'content-type': 'text/html' } });
  };
  return handleValidateMode('https://acme-live.dev', mockFetch);
}

async function assertZeroSeriousOrCriticalAxe(container: HTMLElement, contextLabel: string) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute CSS color contrast; tested in real Chromium
      'color-contrast': { enabled: false },
    },
  });
  const bad = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  if (bad.length > 0) {
    throw new Error(
      `[${contextLabel}] axe serious/critical violations: ${bad
        .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.html).join(' | ')}`)
        .join('; ')}`,
    );
  }
  expect(bad).toHaveLength(0);
}

describe('Final Pass C1-C5 Verification', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('C1: Check my site renders validator issue list with exact line:column, Fix in Studio, Copy report, and clean state', async () => {
    const flawedPayload = await buildLiveValidatePayload(FLAWED_LIVE_LLMS);
    expect(flawedPayload.mode).toBe('validate');

    const issues = flawedPayload.validation?.lintIssues ?? [];
    const fluff = issues.find((i) => i.ruleCode === 'MARKETING_FLUFF_DESCRIPTION');
    const rel = issues.find((i) => i.ruleCode === 'RELATIVE_URL_IN_LLMS_TXT');
    const dup = issues.find((i) => i.ruleCode === 'DUPLICATE_LINK_URL');
    expect(fluff?.line).toBe(3);
    expect(rel?.line).toBe(7);
    expect(dup?.line).toBe(9);
    expect(flawedPayload.llmsTxt.rawText).toContain('/docs/start');
    expect(flawedPayload.robotsTxt.rawText).toContain('GPTBot');

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(flawedPayload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    render(<LlmsTxtGenerator />);

    fireEvent.click(screen.getByRole('radio', { name: /Check my site/i }));
    const checkInput = screen.getByLabelText('Website URL to check');
    fireEvent.change(checkInput, { target: { value: 'https://acme-live.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /^Check my site$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Found \/llms\.txt/i)).toBeTruthy();
    });

    // Score badge + all 3 issues with exact line numbers
    expect(screen.getByText(/Score:\s*\d+\/100/i)).toBeTruthy();
    expect(screen.getByText(/Line 3:/i)).toBeTruthy();
    expect(screen.getByText(/Line 7:/i)).toBeTruthy();
    expect(screen.getByText(/Line 9:/i)).toBeTruthy();
    expect(screen.getByText(/World-class revolutionary platform/i)).toBeTruthy();
    expect(screen.getAllByText(/\/docs\/start/i).length).toBeGreaterThan(0);

    // Copy report
    fireEvent.click(screen.getByRole('button', { name: /^Copy report$/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText.mock.calls[0][0]).toContain('Acme Cloud');
    });

    // Fix in Studio loads rawText into workspace and opens Step 2
    fireEvent.click(screen.getByRole('button', { name: /Fix in Studio/i }));
    await waitFor(() => {
      expect(screen.getByText(/Step 2: Review pages/i)).toBeTruthy();
      expect(screen.getByText(/Getting Started/i)).toBeTruthy();
    });

    // Clean file shows "No issues found"
    const cleanPayload = await buildLiveValidatePayload(CLEAN_LIVE_LLMS);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(cleanPayload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    fireEvent.click(screen.getByRole('radio', { name: /Check my site/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Check my site$/i }));
    await waitFor(() => {
      expect(screen.getByText(/No issues found/i)).toBeTruthy();
      expect(screen.getByText(/Score:\s*100\/100/i)).toBeTruthy();
    });
  });

  it('C2: Simple Step 3 renders InstallGuideCard for all 4 platforms (keyboard accessible) and keeps Verify my site', async () => {
    render(<LlmsTxtGenerator />);

    const siteInput = screen.getByLabelText(/Website URL/i);
    fireEvent.change(siteInput, { target: { value: 'https://acme-live.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: Review pages/i }));
    fireEvent.click(screen.getByRole('button', { name: /Step 3: Download & publish/i }));

    expect(screen.getByText(/Where to upload llms\.txt on your site/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Verify my site/i })).toBeTruthy();

    // WordPress default
    expect(screen.getByText(/wp-config\.php/i)).toBeTruthy();

    // Keyboard ArrowRight -> Next.js
    const wpTab = screen.getByRole('tab', { name: /WordPress/i });
    fireEvent.keyDown(wpTab, { key: 'ArrowRight' });
    expect(screen.getAllByText(/public\/llms\.txt/i).length).toBeGreaterThan(0);

    // Click Shopify -> root-upload caveat
    fireEvent.click(screen.getByRole('tab', { name: /Shopify/i }));
    expect(screen.getByText(/Shopify restricts arbitrary root file uploads/i)).toBeTruthy();

    // Click cPanel
    fireEvent.click(screen.getByRole('tab', { name: /cPanel/i }));
    expect(screen.getByText(/\.htaccess/i)).toBeTruthy();

    // Verify my site button remains
    expect(screen.getByRole('button', { name: /Verify my site/i })).toBeTruthy();
  });

  it('C3: axe reports 0 serious/critical violations on Simple states and all 5 Advanced Studio tabs', async () => {
    const { container } = render(<LlmsTxtGenerator />);

    // Simple Step 1
    await assertZeroSeriousOrCriticalAxe(container, 'Simple Step 1');

    // Simple Step 2 & Step 3
    fireEvent.change(screen.getByLabelText(/Website URL/i), { target: { value: 'https://acme-live.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: Review pages/i }));
    await assertZeroSeriousOrCriticalAxe(container, 'Simple Step 2');

    fireEvent.click(screen.getByRole('button', { name: /Step 3: Download & publish/i }));
    await assertZeroSeriousOrCriticalAxe(container, 'Simple Step 3');

    // Simple Check my site & Control AI bots
    fireEvent.click(screen.getByRole('radio', { name: /Check my site/i }));
    await assertZeroSeriousOrCriticalAxe(container, 'Simple Check my site');

    fireEvent.click(screen.getByRole('radio', { name: /Control AI bots/i }));
    await assertZeroSeriousOrCriticalAxe(container, 'Simple Control AI bots');

    // Switch to Advanced Studio (lazy-loaded via next/dynamic shim)
    fireEvent.click(screen.getByRole('button', { name: /^Advanced Studio$/i }));
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Builder/i })).toBeTruthy();
    });

    const tabNames = [
      /^Builder$/i,
      /AI Bots & robots\.txt/i,
      /Validator & Tokens/i,
      /HTML → Markdown/i,
      /^Exports$/i,
    ];
    for (const tabRegex of tabNames) {
      fireEvent.click(screen.getByRole('tab', { name: tabRegex }));
      await assertZeroSeriousOrCriticalAxe(container, `Advanced ${tabRegex.source}`);
    }
  }, 30000);

  it('C4: hides Health score and Copy shareable report until user enters a field', () => {
    render(<LlmsTxtGenerator />);

    expect(screen.getByText(/Start by entering your website URL/i)).toBeTruthy();
    expect(screen.queryByText(/Health\s+\d+\/100/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Copy shareable report/i })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Website URL/i), { target: { value: 'https://acme-live.dev' } });
    expect(screen.getByText(/Health\s+\d+\/100/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy shareable report/i })).toBeTruthy();
  });

  it('C5: shows plain error on 5xx/non-JSON and replaces Tab 1 / Markdown links in Simple view', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html><body>502 Bad Gateway</body></html>', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      }),
    );

    render(<LlmsTxtGenerator />);

    // Enter URL and go to Step 2 with 0 links to trigger EMPTY_SECTIONS_OR_LINKS
    fireEvent.change(screen.getByLabelText(/Website URL/i), { target: { value: 'https://acme-live.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: Review pages/i }));

    expect(screen.getByText(/Add at least one page/i)).toBeTruthy();
    expect(screen.getByText(/Add pages above/i)).toBeTruthy();
    expect(screen.queryByText(/Tab 1/i)).toBeNull();
    expect(screen.queryByText(/Markdown links/i)).toBeNull();

    // Trigger 502 non-JSON error in Check my site
    fireEvent.click(screen.getByRole('radio', { name: /Check my site/i }));
    fireEvent.change(screen.getByLabelText('Website URL to check'), { target: { value: 'https://acme-live.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /^Check my site$/i }));

    await waitFor(() => {
      expect(screen.getByText('The checker is temporarily unavailable. Please try again in a minute.')).toBeTruthy();
    });
  });
});