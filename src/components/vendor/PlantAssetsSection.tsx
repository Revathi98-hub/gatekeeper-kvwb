import { AlertTriangle, Cpu } from 'lucide-react';
import { listMockAssets } from '../../services';
import { cn, isHighRiskAsset } from '../../utils';
import { RiskBadge } from '../common';

export function PlantAssetsSection() {
  const assets = listMockAssets();

  return (
    <section aria-labelledby="plant-assets-heading" className="gk-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-cyan-300">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 id="plant-assets-heading" className="text-base font-semibold text-slate-900">
              Plant Assets
            </h2>
            <p className="text-xs text-slate-500">
              Governed KVWB controllers and SCADA terminals eligible for time-limited requests.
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
          return (
            <div
              key={asset.id}
              className={cn(
                'rounded-lg border p-3.5 transition-colors',
                highRisk
                  ? 'border-amber-200 bg-amber-50/45'
                  : 'border-slate-200 bg-slate-50/50',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'rounded px-2 py-0.5 font-mono text-xs font-semibold',
                      highRisk
                        ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                        : 'bg-navy-900 text-cyan-300',
                    )}
                  >
                    {asset.code}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{asset.name}</h3>
                </div>
                <RiskBadge level={asset.riskLevel} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{asset.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
