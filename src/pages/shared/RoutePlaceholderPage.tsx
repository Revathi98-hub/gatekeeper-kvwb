import { ShieldCheck, Wrench } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../components/common';
import type { Permission, UserRole } from '../../types';
import { getRoleLabel } from '../../utils';

export interface RoutePlaceholderPageProps {
  eyebrow: string;
  title: string;
  description: string;
  routePath: string;
  allowedRoles: readonly UserRole[];
  requiredPermission?: Permission;
}

export function RoutePlaceholderPage({
  eyebrow,
  title,
  description,
  routePath,
  allowedRoles,
  requiredPermission,
}: RoutePlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={<StatusBadge status="scheduled" label="Under Development" />}
      />

      <section className="gk-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Module Under Development
              </h2>
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                <ShieldCheck className="h-3 w-3 text-sky-600" aria-hidden="true" />
                Route Protected
              </span>
            </div>
            <p className="max-w-2xl text-sm text-slate-600">
              This operational view is connected to GateKeeper&apos;s role-aware navigation shell
              and route guard. Interactive workflows and data views will be implemented in the next
              development phase.
            </p>
            <dl className="mt-4 grid gap-3 pt-2 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <dt className="font-medium text-slate-500">Route Path</dt>
                <dd className="mt-0.5 truncate font-mono font-semibold text-slate-800">
                  {routePath}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <dt className="font-medium text-slate-500">Allowed Role</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {allowedRoles.map(getRoleLabel).join(', ')}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <dt className="font-medium text-slate-500">Required Permission</dt>
                <dd className="mt-0.5 truncate font-mono font-semibold text-slate-800">
                  {requiredPermission ?? 'authenticated'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
