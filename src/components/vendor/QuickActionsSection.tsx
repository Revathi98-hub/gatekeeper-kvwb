import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileClock, FilePlus2, KeyRound } from 'lucide-react';
import { ROUTES } from '../../utils';

export function QuickActionsSection() {
  const navigate = useNavigate();

  const actions = [
    {
      id: 'new-request',
      title: 'Request New Access',
      description: 'Submit a new time-bounded OT maintenance request.',
      icon: FilePlus2,
      path: ROUTES.VENDOR.NEW_REQUEST,
      primary: true,
    },
    {
      id: 'my-requests',
      title: 'View My Requests',
      description: 'Review pending, approved, and rejected submissions.',
      icon: FileClock,
      path: ROUTES.VENDOR.REQUESTS,
      primary: false,
    },
    {
      id: 'my-grants',
      title: 'View My Grants',
      description: 'Inspect active, scheduled, and historical grants.',
      icon: KeyRound,
      path: ROUTES.VENDOR.GRANTS,
      primary: false,
    },
  ] as const;

  return (
    <section aria-labelledby="quick-actions-heading" className="gk-card p-5 space-y-4">
      <div>
        <h2 id="quick-actions-heading" className="text-base font-semibold text-slate-900">
          Quick Actions
        </h2>
        <p className="text-xs text-slate-500">Direct shortcuts to vendor portal workflows.</p>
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
