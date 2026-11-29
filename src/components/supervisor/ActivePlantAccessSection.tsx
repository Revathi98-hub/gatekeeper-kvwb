import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import type { EnrichedAccessGrant } from '../../types';
import { ROUTES, formatDateTime } from '../../utils';
import { EmptyState, RiskBadge, StatusBadge } from '../common';
import { DataTable, type DataTableColumn } from '../dashboard';

export interface ActivePlantAccessSectionProps {
  grants: readonly EnrichedAccessGrant[];
}

export function ActivePlantAccessSection({ grants }: ActivePlantAccessSectionProps) {
  const columns = useMemo<DataTableColumn<EnrichedAccessGrant>[]>(
    () => [
      {
        key: 'id',
        header: 'Grant ID',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-900">{row.id}</span>
        ),
      },
      {
        key: 'vendor',
        header: 'Vendor',
        render: (row) => (
          <div>
            <p className="text-xs font-semibold text-slate-900">{row.vendorName}</p>
            <p className="text-[11px] text-slate-500">{row.vendorOrganization}</p>
          </div>
        ),
      },
      {
        key: 'asset',
        header: 'Asset',
        render: (row) => (
          <div className="flex items-center gap-2">
            <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-cyan-300">
              {row.assetCode}
            </span>
            <span className="text-xs font-medium text-slate-800">{row.assetName}</span>
          </div>
        ),
      },
      {
        key: 'risk',
        header: 'Risk Level',
        render: (row) => <RiskBadge level={row.riskLevel} />,
      },
      {
        key: 'start',
        header: 'Start Time',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">{formatDateTime(row.startsAt)}</span>
        ),
      },
      {
        key: 'expiry',
        header: 'Expiry Time',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">{formatDateTime(row.expiresAt)}</span>
        ),
      },
      {
        key: 'remaining',
        header: 'Remaining Time',
        render: (row) => (
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{row.remainingLabel}</span>
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <StatusBadge status={row.computedStatus} />,
      },
    ],
    [],
  );

  return (
    <section aria-labelledby="active-plant-access-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="active-plant-access-heading" className="text-base font-semibold text-slate-900">
            Currently Active Plant Access
          </h2>
          <p className="text-xs text-slate-500">
            Live vendor sessions currently within their authorized access window.
          </p>
        </div>

        <Link
          to={ROUTES.SUPERVISOR.GRANTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
        >
          <span>Manage Grants</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {grants.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          title="No active plant access sessions"
          description="There are currently no active vendor access grants across KVWB controllers."
        />
      ) : (
        <DataTable
          columns={columns}
          data={grants}
          keyExtractor={(row) => row.id}
        />
      )}
    </section>
  );
}
