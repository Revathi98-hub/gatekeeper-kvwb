import { AlertTriangle, ShieldCheck } from 'lucide-react';
import type { IndustrialAsset, User } from '../../types';
import { formatDateTime, isHighRiskAsset } from '../../utils';
import { PrimaryButton, RiskBadge, SecondaryButton } from '../common';
import { Modal } from '../modals';

export interface RequestReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  vendor: User;
  asset: IndustrialAsset;
  reason: string;
  startIso: string;
  endIso: string;
  durationMinutes: number;
}

export function RequestReviewModal({
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  vendor,
  asset,
  reason,
  startIso,
  endIso,
  durationMinutes,
}: RequestReviewModalProps) {
  const highRisk = isHighRiskAsset(asset.riskLevel);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Review Access Request"
      description="Confirm all details before submitting for supervisor review."
      size="lg"
      closeOnBackdropClick={!isSubmitting}
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={isSubmitting}>
            Edit Request
          </SecondaryButton>
          <PrimaryButton onClick={onConfirm} isLoading={isSubmitting}>
            {isSubmitting ? 'Submitting Request...' : 'Confirm and Submit'}
          </PrimaryButton>
        </>
      }
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-medium text-slate-500">Requesting Vendor</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">{vendor.name}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Company</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">{vendor.organization}</dd>
          </div>
          <div className="sm:col-span-2 border-t border-slate-200 pt-3">
            <dt className="font-medium text-slate-500">Selected Plant Asset</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                {asset.code}
              </span>
              <span className="text-sm font-semibold text-slate-900">{asset.name}</span>
              <RiskBadge level={asset.riskLevel} />
            </dd>
          </div>
        </dl>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reason for Request
          </p>
          <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-700">
            {reason}
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="font-medium text-slate-500">Start Date &amp; Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(startIso)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Duration</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {durationMinutes} minutes
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Calculated End Time</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {formatDateTime(endIso)}
            </dd>
          </div>
        </dl>

        <div
          className={
            highRisk
              ? 'flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950'
              : 'flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900'
          }
        >
          {highRisk ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold">
              {highRisk
                ? 'Requires 2 distinct supervisor approvals.'
                : 'Requires 1 supervisor approval.'}
            </p>
            <p className="mt-0.5 opacity-90">
              Submitting creates a Pending request only. Access is not granted until supervisor
              review is completed.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
