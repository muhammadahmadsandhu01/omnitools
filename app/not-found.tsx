import Link from 'next/link';
import { categories } from '@/config/toolsData';
import ToolSearch from '@/components/layout/ToolSearch';

export default function NotFound() {
  const visibleCategories = categories.filter((c) => !c.hidden);

  return (
    <main className="min-h-[70vh] bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <p className="font-mono text-sm font-medium text-[var(--ink-muted)]">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-base leading-6 text-[var(--ink-secondary)]">
          The page you requested does not exist or may have moved. Search for a tool below or browse
          by category.
        </p>

        <div className="mt-6 max-w-xl">
          <ToolSearch size="lg" placeholder="Search tools" />
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-[#0b0f17]"
          >
            Back to Home
          </Link>
          {visibleCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.id}`}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
