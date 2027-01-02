import type { ReactNode } from 'react';

interface RedesignSectionHeaderProps {
  id?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

export default function RedesignSectionHeader({
  id,
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className = '',
}: RedesignSectionHeaderProps) {
  if (align === 'center') {
    return (
      <div className={`mx-auto max-w-3xl text-center ${className}`}>
        {eyebrow && (
          <div className="mb-2 inline-flex items-center justify-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
            {eyebrow}
          </div>
        )}
        <h2
          id={id}
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-end ${className}`}
    >
      <div className="max-w-3xl">
        {eyebrow && (
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
            {eyebrow}
          </div>
        )}
        <h2
          id={id}
          className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
