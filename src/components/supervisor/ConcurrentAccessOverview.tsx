import { AlertTriangle, Clock, Cpu, ShieldCheck, Users } from 'lucide-react';
import type { ConcurrentAccessOverviewData } from '../../utils';
import { cn, isHighRiskAsset } from '../../utils';

export interface ConcurrentAccessOverviewProps {
  overview: ConcurrentAccessOverviewData;
  onInspectGrant: (grantId: string) => void;
}

export function ConcurrentAccessOverview({
  overview,
  onInspectGrant,
}: ConcurrentAccessOverviewProps) {
  return (
    <section aria-labelledby="concurrent-overview-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="concurrent-overview-heading" className="text-base font-semibold text-slate-900">
            Concurrent Access Overview
          </h2>
          <p className="text-xs text-slate-500">
            Real-time snapshot of simultaneous vendor access sessions, active assets, and grants
            approaching expiry.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-600">
          {overview.activeGrantCount} active · {overview.activeVendorCount} vendor
          {overview.activeVendorCount === 1 ? '' : 's'}
        </span>
      </div>

      {overview.hasMultipleHighRiskActive && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              High-Risk Concurrent Access Notice ({overview.highRiskActiveGrants.length} active
              high-risk grants)
            </p>
            <p className="leading-relaxed text-amber-900">
              Multiple high-risk OT assets currently have active vendor sessions (
              {overview.highRiskActiveGrants
                .map((g) => `${g.assetCode} · ${g.vendorName}`)
                .join('; ')}
              ). This is an informational supervisory notice only — no access has been
              automatically rejected.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {/* Active Grants Count */}
        <div className="gk-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Grants
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-slate-900">
            {overview.activeGrantCount}
          </p>
          <p className="text-xs text-slate-500">
            {overview.highRiskActiveGrants.length} high-risk active session
            {overview.highRiskActiveGrants.length === 1 ? '' : 's'}
          </p>
        </div>

        {/* Distinct Vendors Accessing Plant */}
        <div className="gk-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Vendors
            </span>
            <Users className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-slate-900">
            {overview.activeVendorCount}
          </p>
          {overview.activeVendors.length === 0 ? (
            <p className="text-xs text-slate-500">No vendors currently connected.</p>
          ) : (
            <ul className="space-y-1 text-xs">
              {overview.activeVendors.map((vendor) => (
                <li key={vendor.vendorId} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-slate-800">
                    {vendor.vendorName}{' '}
                    <span className="text-slate-500">({vendor.vendorOrganization})</span>
                  </span>
                  <span className="shrink-0 rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-sky-800">
                    {vendor.activeCount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Assets Currently Accessed */}
        <div className="gk-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assets in Use
            </span>
            <Cpu className="h-4 w-4 text-slate-700" aria-hidden="true" />
          </div>
          {overview.activeAssets.length === 0 ? (
            <p className="text-xs text-slate-500">No assets currently hold active grants.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {overview.activeAssets.map((asset) => {
                const highRisk = isHighRiskAsset(asset.riskLevel);
                return (
                  <span
                    key={asset.assetId}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium',
                      highRisk
                        ? 'border-amber-300 bg-amber-50 text-amber-950'
                        : 'border-slate-200 bg-slate-50 text-slate-800',
                    )}
                  >
                    <span className="font-mono text-[11px] font-bold">{asset.assetCode}</span>
                    <span className="truncate">{asset.assetName}</span>
                    {asset.activeCount > 1 && (
                      <span className="font-mono text-[10px] font-semibold text-slate-600">
                        ×{asset.activeCount}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Approaching Expiry */}
        <div className="gk-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Approaching Expiry (≤30m)
            </span>
            <Clock
              className={cn(
                'h-4 w-4',
                overview.approachingExpiryGrants.length > 0 ? 'text-amber-600' : 'text-slate-400',
              )}
              aria-hidden="true"
            />
          </div>
          {overview.approachingExpiryGrants.length === 0 ? (
            <p className="text-xs text-slate-500">No active grants expiring within 30 minutes.</p>
          ) : (
            <ul className="space-y-1.5">
              {overview.approachingExpiryGrants.map((grant) => (
                <li key={grant.id}>
                  <button
                    type="button"
                    onClick={() => onInspectGrant(grant.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-amber-100/70"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-mono font-bold text-slate-900">{grant.id}</span>{' '}
                      <span className="text-slate-700">
                        · {grant.assetCode} ({grant.vendorName})
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-900">
                      {grant.remainingLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
