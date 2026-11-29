import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Cpu, ShieldCheck } from 'lucide-react';
import { useAuth, useBackendSync } from '../../hooks';
import { getVendorActiveGrantForAsset, listMockAssets } from '../../services';
import { ROUTES, cn, isHighRiskAsset } from '../../utils';
import { RiskBadge, SecondaryButton } from '../common';

export function PlantAssetsSection() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const syncVersion = useBackendSync();
  const vendorId = currentUser?.id ?? '';

  const assets = useMemo(() => {
    void syncVersion;
    return listMockAssets();
  }, [syncVersion]);

  return (
    <section aria-labelledby="plant-assets-heading" className="gk-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-cyan-300">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 id="plant-assets-heading" className="text-base font-semibold text-slate-900">
              Governed Plant Assets
            </h2>
            <p className="text-xs text-slate-500">
              KVWB controllers and SCADA terminals eligible for time-limited vendor requests.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="font-medium">
          High-risk assets require approval from two different supervisors.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {assets.map((asset) => {
          const highRisk = isHighRiskAsset(asset.riskLevel);
          const activeGrant = vendorId
            ? getVendorActiveGrantForAsset(vendorId, asset.id)
            : undefined;

          return (
            <article
              key={asset.id}
              className={cn(
                'flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors',
                highRisk
                  ? 'border-amber-200 bg-amber-50/45'
                  : 'border-sky-200 bg-sky-50/40',
              )}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 font-mono text-xs font-semibold',
                        highRisk
                          ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                          : 'bg-sky-100 text-sky-900 ring-1 ring-inset ring-sky-300',
                      )}
                    >
                      {asset.code}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{asset.name}</h3>
                  </div>
                  <RiskBadge level={asset.riskLevel} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{asset.description}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                {activeGrant ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Active: {activeGrant.id}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-slate-500">
                    {highRisk ? '2 approvals required' : '1 approval required'}
                  </span>
                )}

                <SecondaryButton
                  size="sm"
                  variant="outline"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() =>
                    navigate(`${ROUTES.VENDOR.NEW_REQUEST}?asset=${encodeURIComponent(asset.id)}`)
                  }
                >
                  Request Access
                </SecondaryButton>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
