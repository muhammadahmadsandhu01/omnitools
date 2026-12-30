'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';

import { categories, getPublicTools, type Tool } from '@/config/toolsData';
import { SALARY_COUNTRIES } from '@/config/salaryCountries';
import { getToolShortName, getToolSummary, isHybridTool } from '@/config/toolPresentation';

interface ToolSearchProps {
  className?: string;
  onNavigate?: () => void;
  size?: 'sm' | 'lg';
  enableShortcut?: boolean;
  placeholder?: string;
}

interface SearchItem {
  id: string;
  href: string;
  label: string;
  sublabel: string;
  network: boolean;
  score: number;
}

const PUBLISHED_TOOLS = getPublicTools();

export default function ToolSearch({
  className = '',
  onNavigate,
  size = 'sm',
  enableShortcut = false,
  placeholder,
}: ToolSearchProps) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enableShortcut) return;
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [enableShortcut]);

  const normalizedQuery = query.trim().toLowerCase();

  const results = useMemo<SearchItem[]>(() => {
    if (!normalizedQuery) return [];
    const tokens = normalizedQuery.split(/\s+/).filter((t) => t.length >= 2);

    const toolMatches: SearchItem[] = PUBLISHED_TOOLS.map((tool: Tool) => {
      const category = categories.find((c) => c.id === tool.categoryId);
      const shortName = getToolShortName(tool);
      const summary = getToolSummary(tool);
      const nameL = tool.name.toLowerCase();
      const shortL = shortName.toLowerCase();
      const slugL = tool.slug.toLowerCase();
      const descL = `${summary} ${tool.description}`.toLowerCase();
      const kwL = (tool.keywords || []).join(' ').toLowerCase();

      let score = 0;
      if (shortL === normalizedQuery || slugL === normalizedQuery) score += 120;
      else if (shortL.startsWith(normalizedQuery) || nameL.startsWith(normalizedQuery)) score += 90;
      else if (shortL.includes(normalizedQuery) || nameL.includes(normalizedQuery)) score += 65;
      if (slugL.includes(normalizedQuery)) score += 50;
      if (kwL.includes(normalizedQuery)) score += 35;
      if (descL.includes(normalizedQuery)) score += 20;

      if (tokens.length > 1) {
        const hay = `${shortL} ${nameL} ${slugL} ${kwL} ${descL}`;
        const hits = tokens.filter((t) => hay.includes(t)).length;
        if (hits === tokens.length) score += 45;
        else if (hits > 0) score += hits * 8;
      }

      return {
        id: tool.id,
        href: `/${tool.categoryId}/${tool.slug}`,
        label: shortName,
        sublabel: category?.name ?? 'Tool',
        network: isHybridTool(tool),
        score,
      };
    }).filter((item) => item.score > 0);

    const countryMatches: SearchItem[] = SALARY_COUNTRIES.map((country) => {
      const cName = country.name.toLowerCase();
      const cSlug = country.slug.toLowerCase();
      const cCurr = country.currency.toLowerCase();
      let score = 0;
      if (cName === normalizedQuery || cSlug === normalizedQuery) score += 110;
      else if (cName.includes(normalizedQuery) || cCurr === normalizedQuery) score += 60;
      else if (
        tokens.length > 1 &&
        tokens.some((t) => cName.includes(t) || cCurr.includes(t)) &&
        tokens.some((t) => ['salary', 'tax', 'pay', 'income', 'take'].includes(t))
      ) {
        score += 55;
      }
      return {
        id: `salary-${country.slug}`,
        href: `/finance/salary-calculator/${country.slug}`,
        label: `${country.name} Salary Calculator`,
        sublabel: `Finance · ${country.currency}`,
        network: false,
        score,
      };
    }).filter((item) => item.score > 0);

    return [...toolMatches, ...countryMatches]
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.label.localeCompare(b.label)))
      .slice(0, 8);
  }, [normalizedQuery]);

  const showDropdown = isOpen && query.trim().length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [normalizedQuery]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) {
      if (event.key === 'ArrowDown' && normalizedQuery) {
        setIsOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((c) => (c < results.length - 1 ? c + 1 : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((c) => (c > 0 ? c - 1 : results.length - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = activeIndex >= 0 ? results[activeIndex] : results[0];
      if (selected) {
        setIsOpen(false);
        setQuery('');
        onNavigate?.();
        router.push(selected.href);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    }
  }

  function clearSearch() {
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  const isLarge = size === 'lg';
  const defaultPlaceholder = isLarge
    ? `Search ${PUBLISHED_TOOLS.length} tools and ${SALARY_COUNTRIES.length} country salary calculators (e.g. compress PDF, SQLite, UK salary)...`
    : `Search ${PUBLISHED_TOOLS.length} tools...`;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <Search
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-[var(--ink-muted)] ${
            isLarge ? 'left-4 h-5 w-5' : 'left-3 h-4 w-4'
          }`}
        />

        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? defaultPlaceholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-label="Search tools"
          className={`w-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-primary)] outline-none transition-colors placeholder:text-[var(--ink-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-soft)] ${
            isLarge
              ? 'h-14 rounded-xl pl-12 pr-12 text-base'
              : 'h-10 rounded-lg bg-[var(--surface-subtle)] pl-9 pr-14 text-sm focus:bg-[var(--surface-canvas)]'
          }`}
        />

        {query ? (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            className={`absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] ${
              isLarge ? 'right-3 h-9 w-9' : 'right-2 h-7 w-7'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : enableShortcut && !isLarge ? (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] sm:inline-block"
          >
            Ctrl K
          </kbd>
        ) : null}
      </div>

      {showDropdown && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[70] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5 shadow-lg shadow-black/10 dark:shadow-black/40"
        >
          {results.length > 0 ? (
            <>
              {results.map((item, index) => (
                <Link
                  key={item.id}
                  href={item.href}
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    setIsOpen(false);
                    setQuery('');
                    onNavigate?.();
                  }}
                  className={`flex min-h-[44px] items-center justify-between gap-3 rounded-lg px-3 py-2 transition-colors ${
                    activeIndex === index
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {item.label}
                      </span>
                      {item.network && (
                        <span className="shrink-0 rounded border border-[var(--signal-network-border)] bg-[var(--signal-network-bg)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--signal-network-ink)]">
                          Network
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {item.sublabel}
                    </p>
                  </div>
                  <ArrowRight
                    className={`h-4 w-4 shrink-0 ${
                      activeIndex === index
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--ink-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </>
          ) : (
            <div className="px-4 py-5 text-center">
              <p className="text-sm font-medium text-[var(--ink-primary)]">No matching tools</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Try PDF, JSON, SQLite, Parquet, HEIC, EMI, or UK salary.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
