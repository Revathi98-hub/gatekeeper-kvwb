import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ScrollText, ShieldCheck, XCircle } from 'lucide-react';
import type { SupervisorActivityEvent } from '../../services';
import { ROUTES, cn, formatDateTime } from '../../utils';
import { EmptyState } from '../common';

export interface RecentApprovalActivitySectionProps {
  events: readonly SupervisorActivityEvent[];
}

const TONE_STYLES: Record<
  SupervisorActivityEvent['tone'],
  { pill: string; iconBg: string; Icon: typeof CheckCircle2 }
> = {
  approved: {
    pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    iconBg: 'bg-emerald-50 text-emerald-600',
    Icon: CheckCircle2,
  },
  second_approval: {
    pill: 'bg-sky-50 text-sky-800 ring-sky-200',
    iconBg: 'bg-sky-50 text-sky-600',
    Icon: ShieldCheck,
  },
  rejected: {
    pill: 'bg-red-50 text-red-800 ring-red-200',
    iconBg: 'bg-red-50 text-red-600',
    Icon: XCircle,
  },
};

export function RecentApprovalActivitySection({
  events,
}: RecentApprovalActivitySectionProps) {
  return (
    <section aria-labelledby="recent-activity-heading" className="gk-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="recent-activity-heading" className="text-base font-semibold text-slate-900">
            Recent Approval Activity
          </h2>
          <p className="text-xs text-slate-500">
            Latest recorded supervisor decisions across KVWB access requests.
          </p>
        </div>

        <Link
          to={ROUTES.SUPERVISOR.AUDIT}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
        >
          <span>View Audit Logs</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="No approval activity recorded"
          description="Supervisor approval and rejection events will appear here once recorded."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {events.map((event) => {
            const { pill, iconBg, Icon } = TONE_STYLES[event.tone];
            return (
              <li key={event.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <div
                  className={cn(
                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    iconBg,
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900">{event.requestId}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-800">
                        {event.assetCode}
                      </span>
                      <span className="font-medium text-slate-800">{event.assetName}</span>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                        pill,
                      )}
                    >
                      {event.action}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      Supervisor: <strong className="text-slate-700">{event.supervisorName}</strong>{' '}
                      · Vendor: <strong className="text-slate-700">{event.vendorName}</strong> (
                      {event.vendorOrganization})
                    </span>
                    <span className="font-mono">{formatDateTime(event.timestamp)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
