'use client';

import React from 'react';

interface KtMonogramProps {
  className?: string;
  size?: number | string;
}

export function KtMonogram({ className = 'h-9 w-9', size }: KtMonogramProps) {
  return (
    <img
      src="/logo.svg"
      alt="KivaroTools Logo"
      width={size}
      height={size}
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

interface KtAvatarProps {
  className?: string;
  size?: number | string;
}

export function KtAvatar({ className = 'h-9 w-9', size }: KtAvatarProps) {
  return (
    <img
      src="/logo.svg"
      alt="KivaroTools Logo"
      width={size}
      height={size}
      className={`object-contain shrink-0 ${className}`}
    />
  );
}

interface KivaroLogoProps {
  className?: string;
  markClassName?: string;
  showTagline?: boolean;
  avatarMode?: boolean;
}

export default function KivaroLogo({
  className = '',
  markClassName = 'h-9 w-9',
  showTagline = false,
  avatarMode = false,
}: KivaroLogoProps) {
  return (
    <div className={`inline-flex flex-col ${className}`}>
      <div className="inline-flex items-center gap-2.5">
        {avatarMode ? (
          <KtAvatar className={`${markClassName} shrink-0`} />
        ) : (
          <KtMonogram className={`${markClassName} shrink-0`} />
        )}

        <span className="font-sans text-xl font-bold tracking-tight">
          <span className="text-[var(--ink-primary)]">Kivaro</span>
          <span className="text-[var(--accent-primary)]">Tools</span>
        </span>
      </div>

      {showTagline && (
        <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
          Browser-Local Web Utilities
        </span>
      )}
    </div>
  );
}
