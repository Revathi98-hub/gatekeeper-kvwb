import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Cpu,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import {
  PageHeader,
  PrimaryButton,
  RiskBadge,
  SecondaryButton,
  StatusBadge,
} from '../../components/common';
import { DataTable, type DataTableColumn } from '../../components/dashboard';
import { Select } from '../../components/forms';
import { Modal } from '../../components/modals';
import { useAuth, useBackendSync, useNow, useToast } from '../../hooks';
import {
  getAllPlantGrants,
  getAllSupervisorRequests,
  listMockAssets,
  updateAssetOperationalStatus,
} from '../../services';
import type {
  AssetOperationalStatus,
  IndustrialAsset,
  SelectOption,
} from '../../types';
import { ROUTES, cn, isHighRiskAsset, isRequestPending } from '../../utils';

interface EnrichedAssetRow extends IndustrialAsset {
  requiredApprovals: 1 | 2;
  activeGrantCount: number;
  pendingRequestCount: number;
}

const ASSET_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'online', label: 'Online' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'restricted', label: 'Restricted' },
];

export function AdminAssetsPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const nowMs = useNow(15000);
  const syncVersion = useBackendSync();

  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<EnrichedAssetRow | null>(null);
  const [draftStatus, setDraftStatus] = useState<AssetOperationalStatus>('online');
  const [isSaving, setIsSaving] = useState(false);

  const enrichedAssets = useMemo<EnrichedAssetRow[]>(() => {
    void refreshKey;
    void syncVersion;
    const assets = listMockAssets();
    const requests = getAllSupervisorRequests();
    const grants = getAllPlantGrants(nowMs);

    return assets.map((asset) => ({
      ...asset,
      requiredApprovals: isHighRiskAsset(asset.riskLevel) ? 2 : 1,
      activeGrantCount: grants.filter(
        (g) => g.assetId === asset.id && g.computedStatus === 'active',
      ).length,
      pendingRequestCount: requests.filter(
        (r) => r.assetId === asset.id && isRequestPending(r.status),
      ).length,
    }));
  }, [nowMs, refreshKey, syncVersion]);

  const handleOpenAsset = (asset: EnrichedAssetRow) => {
    setSelectedAsset(asset);
    setDraftStatus(asset.status);
  };

  const handleSaveStatus = async () => {
    if (!selectedAsset || isSaving) return;
    setIsSaving(true);
    try {
      const result = await updateAssetOperationalStatus(
        selectedAsset.id,
        draftStatus,
        currentUser,
      );
      if (!result.success || !result.asset) {
        showToast({
          title: 'Update Refused',
          description: result.error ?? 'Unable to update asset status.',
          tone: 'error',
        });
        return;
      }

      showToast({
        title: `${result.asset.code} Updated`,
        description: `Operational status set to ${result.asset.status} and recorded in audit log.`,
        tone: 'success',
      });
      setRefreshKey((prev) => prev + 1);
      setSelectedAsset((prev) =>
        prev ? { ...prev, status: result.asset!.status } : null,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const columns = useMemo<DataTableColumn<EnrichedAssetRow>[]>(
    () => [
      {
        key: 'code',
        header: 'Asset ID',
        render: (row) => (
          <span
            className={cn(
              'rounded px-2 py-0.5 font-mono text-xs font-semibold',
              isHighRiskAsset(row.riskLevel)
                ? 'bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-300'
                : 'bg-navy-900 text-cyan-300',
            )}
          >
            {row.code}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Asset Name & Description',
        render: (row) => (
          <div className="max-w-sm whitespace-normal space-y-0.5">
            <p className="text-xs font-semibold text-slate-900">{row.name}</p>
            <p className="text-[11px] leading-relaxed text-slate-500">{row.description}</p>
          </div>
        ),
      },
      {
        key: 'risk',
        header: 'Risk Level',
        render: (row) => <RiskBadge level={row.riskLevel} />,
      },
      {
        key: 'status',
        header: 'Asset Status',
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: 'approvals',
        header: 'Required Approvals',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-800">
            {row.requiredApprovals === 2 ? '2 distinct supervisors' : '1 supervisor'}
          </span>
        ),
      },
      {
        key: 'counts',
        header: 'Active Grants / Pending',
        render: (row) => (
          <div className="font-mono text-xs text-slate-700">
            <span className="font-semibold text-emerald-700">{row.activeGrantCount} active</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-semibold text-amber-700">{row.pendingRequestCount} pending</span>
          </div>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <SecondaryButton
            size="sm"
            variant="ghost"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => handleOpenAsset(row)}
          >
            Inspect
          </SecondaryButton>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Assets"
        description="Govern risk classifications, operational states, and approval requirements for KVWB PLCs and HMI terminals."
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.ADMIN.DASHBOARD },
          { label: 'Assets' },
        ]}
        actions={
          <SecondaryButton
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.ADMIN.DASHBOARD)}
          >
            Back to Overview
          </SecondaryButton>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p>
          <span className="font-semibold">Approval Governance Policy:</span> Medium-risk assets
          require 1 supervisor approval; high-risk assets (<span className="font-mono">PLC-07</span>,{' '}
          <span className="font-mono">HMI-02</span>) require 2 distinct supervisor approvals.
          Referenced OT assets cannot be deleted.
        </p>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block">
        <DataTable
          columns={columns}
          data={enrichedAssets}
          keyExtractor={(row) => row.id}
        />
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 lg:hidden">
        {enrichedAssets.map((asset) => (
          <article
            key={asset.id}
            className={cn(
              'gk-card p-4 space-y-3',
              isHighRiskAsset(asset.riskLevel) && 'border-amber-200',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                  {asset.code}
                </span>
                <h2 className="text-sm font-semibold text-slate-900">{asset.name}</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <RiskBadge level={asset.riskLevel} />
                <StatusBadge status={asset.status} />
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">{asset.description}</p>

            <dl className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
              <div>
                <dt className="text-slate-500">Approvals</dt>
                <dd className="font-mono font-semibold text-slate-800">
                  {asset.requiredApprovals} required
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Active Grants</dt>
                <dd className="font-mono font-semibold text-emerald-700">
                  {asset.activeGrantCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Pending Req.</dt>
                <dd className="font-mono font-semibold text-amber-700">
                  {asset.pendingRequestCount}
                </dd>
              </div>
            </dl>

            <SecondaryButton
              size="sm"
              fullWidth
              leftIcon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => handleOpenAsset(asset)}
            >
              Inspect Asset
            </SecondaryButton>
          </article>
        ))}
      </div>

      {/* Asset Detail & Safe Status Modal */}
      <Modal
        isOpen={Boolean(selectedAsset)}
        onClose={() => setSelectedAsset(null)}
        title={selectedAsset ? `${selectedAsset.code} · ${selectedAsset.name}` : 'Asset Details'}
        description={selectedAsset?.subsystem}
        size="md"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <SecondaryButton onClick={() => setSelectedAsset(null)}>Close</SecondaryButton>
            {selectedAsset && draftStatus !== selectedAsset.status && (
              <PrimaryButton isLoading={isSaving} onClick={handleSaveStatus}>
                Save Operational Status
              </PrimaryButton>
            )}
          </div>
        }
      >
        {selectedAsset && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span className="font-mono font-bold text-slate-900">{selectedAsset.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <RiskBadge level={selectedAsset.riskLevel} />
                <StatusBadge status={selectedAsset.status} />
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">{selectedAsset.description}</p>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3.5 sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">OT Zone</dt>
                <dd className="mt-0.5 text-slate-800">{selectedAsset.zone}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Access Protocol</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{selectedAsset.protocol}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Required Approvals</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {selectedAsset.requiredApprovals === 2
                    ? '2 distinct supervisors (Policy Locked)'
                    : '1 supervisor (Policy Locked)'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Live Activity</dt>
                <dd className="mt-0.5 font-mono text-slate-800">
                  {selectedAsset.activeGrantCount} active grants ·{' '}
                  {selectedAsset.pendingRequestCount} pending requests
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>Update Operational Status</span>
              </div>
              <Select
                label="Operational State"
                options={ASSET_STATUS_OPTIONS}
                value={draftStatus}
                disabled={isSaving}
                onChange={(event) => setDraftStatus(event.target.value as AssetOperationalStatus)}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
