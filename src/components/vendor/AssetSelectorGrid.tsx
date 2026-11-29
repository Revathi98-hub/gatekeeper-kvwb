import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  Check,
  Cpu,
  FlaskConical,
  Gauge,
  Monitor,
  Waves,
} from 'lucide-react';
import type { IndustrialAsset } from '../../types';
import { cn, isHighRiskAsset } from '../../utils';
import { RiskBadge } from '../common';

export interface AssetSelectorGridProps {
  assets: readonly IndustrialAsset[];
  selectedAssetId: string;
  onSelectAsset: (assetId: string) => void;
  disabled?: boolean;
  error?: string;
}

const ASSET_ICONS: Record<string, LucideIcon> = {
  'PLC-03': Waves,
  'PLC-05': Gauge,
  'PLC-07': FlaskConical,
  'HMI-02': Monitor,
};

export function AssetSelectorGrid({
  assets,
  selectedAssetId,
  onSelectAsset,
  disabled = false,
  error,
}: AssetSelectorGridProps) {
  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId);
  const selectedIsHighRisk = selectedAsset ? isHighRiskAsset(selectedAsset.riskLevel) : false;

  return (
    <div className="space-y-4">
      <div
        role="radiogroup"
        aria-label="Select plant asset"
        aria-invalid={Boolean(error)}
        className="grid grid-cols-1 gap-3.5 md:grid-cols-2"
      >
        {assets.map((asset) => {
          const isSelected = asset.id === selectedAssetId;
          const highRisk = isHighRiskAsset(asset.riskLevel);
          const Icon = ASSET_ICONS[asset.code] ?? Cpu;

          return (
            <button
              key={asset.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectAsset(asset.id)}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:pointer-events-none disabled:opacity-60',
                isSelected
                  ? highRisk
                    ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/25 shadow-sm'
                    : 'border-sky-600 bg-sky-50/60 ring-2 ring-sky-500/20 shadow-sm'
                  : highRisk
                    ? 'border-amber-200 bg-amber-50/35 hover:border-amber-300 hover:bg-amber-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              <div className="w-full space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                        highRisk
                          ? 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300'
                          : 'bg-navy-900 text-cyan-300',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {asset.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {asset.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{asset.subsystem}</p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                      isSelected
                        ? highRisk
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-300 bg-white text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{asset.description}</p>
              </div>

              <div className="mt-3 flex w-full items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                <RiskBadge level={asset.riskLevel} />
                <span className="font-mono text-[11px] text-slate-500">{asset.zone}</span>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {selectedIsHighRisk && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="leading-relaxed font-medium">
            High-risk assets require approval from two different supervisors. Access will only be
            granted after both approvals are completed.
          </p>
        </div>
      )}
    </div>
  );
}
