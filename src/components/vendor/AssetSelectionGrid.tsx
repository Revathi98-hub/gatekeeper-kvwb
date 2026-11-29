import { AlertTriangle } from 'lucide-react';
import type { IndustrialAsset } from '../../types';
import { isHighRiskAsset } from '../../utils';
import { AssetSelectionCard } from './AssetSelectionCard';

export interface AssetSelectionGridProps {
  assets: readonly IndustrialAsset[];
  selectedAssetId: string;
  onSelectAsset: (assetId: string) => void;
  disabled?: boolean;
  error?: string;
}

export function AssetSelectionGrid({
  assets,
  selectedAssetId,
  onSelectAsset,
  disabled = false,
  error,
}: AssetSelectionGridProps) {
  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId);
  const selectedIsHighRisk = selectedAsset ? isHighRiskAsset(selectedAsset.riskLevel) : false;

  return (
    <div className="space-y-3">
      <div
        role="radiogroup"
        aria-label="Select plant asset"
        aria-invalid={Boolean(error)}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {assets.map((asset) => (
          <AssetSelectionCard
            key={asset.id}
            asset={asset}
            isSelected={asset.id === selectedAssetId}
            disabled={disabled}
            onSelect={onSelectAsset}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {selectedIsHighRisk && (
        <div
          role="note"
          className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="font-medium leading-snug">
            High-risk asset selected: approval from two different supervisors is required before
            access is granted.
          </p>
        </div>
      )}
    </div>
  );
}
