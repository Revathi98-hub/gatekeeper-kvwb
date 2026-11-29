import { UserCheck } from 'lucide-react';
import type { User } from '../../types';
import { getRoleLabel } from '../../utils';

export interface VendorProfileStripProps {
  vendor: User;
}

export function VendorProfileStrip({ vendor }: VendorProfileStripProps) {
  return (
    <section
      aria-label="Authenticated vendor information"
      className="gk-card px-4 py-3 sm:px-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <UserCheck className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
          <span>Requesting Vendor</span>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4 lg:flex lg:flex-wrap lg:items-center lg:gap-6">
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">Vendor Name</dt>
            <dd className="truncate font-semibold text-slate-900">{vendor.name}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">Company</dt>
            <dd className="truncate font-semibold text-slate-900">{vendor.organization}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">Role</dt>
            <dd className="font-semibold text-slate-900">{getRoleLabel(vendor.role)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">Vendor ID</dt>
            <dd className="truncate font-mono font-semibold text-slate-700">{vendor.id}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
