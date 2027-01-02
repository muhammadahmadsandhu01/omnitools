'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import RedesignHeader from '@/components/redesign/RedesignHeader';
import RedesignFooter from '@/components/redesign/RedesignFooter';

const REDESIGN_ROUTES = new Set([
  '/',
  '/finance',
  '/developer',
  '/document',
  '/media',
  '/seo',
]);

interface RouteChromeProps {
  legacyHeader: ReactNode;
  legacyFooter: ReactNode;
  children: ReactNode;
}

export default function RouteChrome({
  legacyHeader,
  legacyFooter,
  children,
}: RouteChromeProps) {
  const pathname = usePathname() || '/';
  const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const useRedesign = REDESIGN_ROUTES.has(normalized);

  return (
    <div className="flex min-h-screen flex-col">
      {useRedesign ? <RedesignHeader /> : legacyHeader}
      <div className="flex-1 w-full min-w-0 overflow-x-clip">{children}</div>
      {useRedesign ? <RedesignFooter /> : legacyFooter}
    </div>
  );
}
