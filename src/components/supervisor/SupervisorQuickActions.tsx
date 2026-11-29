import { useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, ScrollText, ShieldAlert } from 'lucide-react';
import { ROUTES } from '../../utils';

export function SupervisorQuickActions() {
  const navigate = useNavigate();

  const actions = [
    {
      id: 'review-pending',
      title: 'Review Pending Requests',
      description: 'Open the supervisor approval queue for pending submissions.',
      icon: ClipboardCheck,
      path: ROUTES.SUPERVISOR.APPROVALS,
      primary: true,
    },
    {
      id: 'manage-grants',
      title: 'Manage Grants',
      description: 'Inspect active, scheduled, expired, and revoked grants.',
      icon: ShieldAlert,
      path: ROUTES.SUPERVISOR.GRANTS,
      primary: false,
    },
    {
      id: 'view-audit',
      title: 'View Audit Logs',
      description: 'Review chronological approval and governance events.',
      icon: ScrollText,
      path: ROUTES.SUPERVISOR.AUDIT,
      primary: false,
    },
  ] as const;

  return (
    <section aria-labelledby="supervisor-quick-actions-heading" className="gk-card p-5 space-y-4">
      <div>
        <h2
          id="supervisor-quick-actions-heading"
          className="text-base font-semibold text-slate-900"
        >
          Quick Actions
        </h2>
        <p className="text-xs text-slate-500">Direct navigation to supervisor operations.</p>
      </div>

      <div className="space-y-2.5">
        {actions.map(({ id, title, description, icon: Icon, path, primary }) => (
          <button
            key={id}
            type="button"
            onClick={() => navigate(path)}
            className={
              primary
                ? 'group flex w-full items-center justify-between gap-3 rounded-xl border border-sky-600 bg-sky-600 p-3.5 text-left text-white shadow-sm transition-colors hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2'
                : 'group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'
            }
          >
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={
                  primary
                    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white'
                    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700'
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p
                  className={
                    primary
                      ? 'text-sm font-semibold text-white'
                      : 'text-sm font-semibold text-slate-900'
                  }
                >
                  {title}
                </p>
                <p
                  className={
                    primary
                      ? 'mt-0.5 text-xs text-sky-100'
                      : 'mt-0.5 text-xs text-slate-500'
                  }
                >
                  {description}
                </p>
              </div>
            </div>
            <ArrowRight
              className={
                primary
                  ? 'h-4 w-4 shrink-0 text-white transition-transform group-hover:translate-x-0.5'
                  : 'h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700'
              }
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
