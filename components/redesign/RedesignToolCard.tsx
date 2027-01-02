import Link from 'next/link';
import { ArrowRight, CheckCircle2, type LucideIcon } from 'lucide-react';

interface RedesignToolCardProps {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  metaLeft?: string;
  badgeText?: string;
  badgeTone?: 'local' | 'api';
  features?: string[];
  actionLabel: string;
  onClick?: () => void;
}

export default function RedesignToolCard({
  href,
  title,
  description,
  icon: Icon,
  metaLeft,
  badgeText,
  badgeTone = 'local',
  features,
  actionLabel,
  onClick,
}: RedesignToolCardProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="group flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors transition-shadow hover:border-blue-500 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
    >
      <div>
        {/* Top row: 40px icon tile left, arrow icon right */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:group-hover:bg-blue-900/70">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <ArrowRight
            className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-blue-600 dark:text-slate-500 dark:group-hover:text-blue-400"
            aria-hidden="true"
          />
        </div>

        {/* Title (17px, 600) */}
        <h3 className="mt-4 text-[17px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
          {title}
        </h3>

        {/* Quiet meta / privacy badge row below title */}
        {(metaLeft || badgeText) && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {metaLeft && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {metaLeft}
              </span>
            )}
            {badgeText && (
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  badgeTone === 'api'
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {badgeText}
              </span>
            )}
          </div>
        )}

        {/* Full description (14px, line-height 1.6, never clamped) */}
        <p className="mt-2.5 line-clamp-3 text-sm leading-[1.6] text-slate-600 dark:text-slate-400">
          {description}
        </p>

        {/* Feature bullets (never clamped) */}
        {features && features.length > 0 && (
          <ul className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-400">
            {features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                  aria-hidden="true"
                />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Existing footer action label at the bottom */}
      <div className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-blue-700 dark:border-slate-800 dark:text-blue-400">
        <span>{actionLabel}</span>
      </div>
    </Link>
  );
}
