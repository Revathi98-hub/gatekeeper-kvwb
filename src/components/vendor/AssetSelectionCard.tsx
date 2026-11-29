import type { LucideIcon } from 'lucide-react';
import { Check, Cpu, FlaskConical, Gauge, Monitor, Waves } from 'lucide-react';
import type { IndustrialAsset } from '../../types';
import { cn, isHighRiskAsset } from '../../utils';
import { RiskBadge } from '../common';

export interface AssetSelectionCardProps {
  asset: IndustrialAsset;
  isSelected: boolean;
  disabled?: boolean;
  onSelect: (assetId: string) => void;
}

const ASSET_ICONS: Record<string, LucideIcon> = {
  'PLC-03': Waves,
  'PLC-05': Gauge,
  'PLC-07': FlaskConical,
  'HMI-02': Monitor,
};

export function AssetSelectionCard({
  asset,
  isSelected,
  disabled = false,
  onSelect,
}: AssetSelectionCardProps) {
  const highRisk = isHighRiskAsset(asset.riskLevel);
  const Icon = ASSET_ICONS[asset.code] ?? Cpu;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={disabled}
      onClick={() => onSelect(asset.id)}
      className={cn(
        'flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:pointer-events-none disabled:opacity-60',
        isSelected
          ? highRisk
            ? 'border-amber-500 bg-amber-50/75 ring-2 ring-amber-500/25 shadow-sm'
            : 'border-sky-600 bg-sky-50/65 ring-2 ring-sky-500/20 shadow-sm'
          : highRisk
            ? 'border-amber-200 bg-amber-50/30 hover:border-amber-300 hover:bg-amber-50/55'
            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
      )}
    >
      <div className="w-full space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                highRisk
                  ? 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300'
                  : 'bg-navy-900 text-cyan-300',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-bold text-slate-900">{asset.code}</span>
                <span className="truncate text-sm font-semibold text-slate-900">{asset.name}</span>
              </div>
              <p className="truncate text-[11px] text-slate-500">{asset.zone}</p>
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

        <p className="line-clamp-2 text-xs leading-snug text-slate-600">{asset.description}</p>
      </div>

      <div className="flex w-full items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
        <RiskBadge level={asset.riskLevel} />
        <span className="font-mono text-[11px] text-slate-500">
          {highRisk ? '2 approvals req.' : '1 approval req.'}
        </span>
      </div>
    </button>
  );
}
