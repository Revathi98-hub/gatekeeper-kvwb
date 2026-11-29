import { useNavigate } from 'react-router-dom';
import { Building2, Calendar, Plus, ShieldCheck } from 'lucide-react';
import type { User } from '../../types';
import { ROUTES, getTimeBasedGreeting } from '../../utils';
import { PrimaryButton } from '../common';

export interface VendorWelcomeBannerProps {
  vendor: User | null;
  nowMs: number;
}

export function VendorWelcomeBanner({ vendor, nowMs }: VendorWelcomeBannerProps) {
  const navigate = useNavigate();
  const nowDate = new Date(nowMs);
  const greeting = getTimeBasedGreeting(nowDate);
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(nowDate);

  return (
    <section
      aria-label="Vendor overview welcome"
      className="gk-card border-l-4 border-l-sky-600 px-5 py-4 sm:px-6 sm:py-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
              <span className="truncate">{vendor?.organization ?? 'Vendor Organization'}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Access Governance Active</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span>{formattedDate}</span>
            </span>
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {greeting}, {vendor?.name ?? 'Vendor'}
            </h1>
            <p className="mt-0.5 max-w-2xl text-sm text-slate-600">
              Manage your temporary OT access requests and monitor your authorized plant access.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          <PrimaryButton
            size="lg"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            className="w-full sm:w-auto"
          >
            Request New Access
          </PrimaryButton>
        </div>
      </div>
    </section>
  );
}
