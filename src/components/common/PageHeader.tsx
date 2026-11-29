import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '../../types';
import { cn } from '../../utils';

export interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  /** Retained for caller compatibility; navigation breadcrumbs render in the Topbar only. */
  breadcrumbs?: readonly BreadcrumbItem[];
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow && (
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-700">
            {eyebrow}
          </p>
        )}

        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>

        {description && <p className="max-w-2xl text-sm text-slate-600">{description}</p>}
      </div>

      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
