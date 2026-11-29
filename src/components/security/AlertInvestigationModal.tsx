import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  FileClock,
  KeyRound,
  Radar,
  ScrollText,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useAuth, useToast } from '../../hooks';
import {
  buildAlertTimeline,
  dismissSecurityAlert,
  getMockAssetById,
  resolveSecurityAlert,
  startAlertInvestigation,
} from '../../services';
import type { SecurityAlert, SecurityTimelineItem } from '../../types';
import { cn, formatDateTime, hasPermission } from '../../utils';
import { PrimaryButton, SecondaryButton } from '../common';
import { Textarea } from '../forms';
import { Modal } from '../modals';
import { AlertStatusBadge, SecurityRiskBadge } from './SecurityBadges';

export interface AlertInvestigationModalProps {
  alert: SecurityAlert | null;
  onClose: () => void;
  onActionComplete: () => void;
}

type InvestigationStep = 'overview' | 'confirm_resolve' | 'confirm_dismiss';

function TimelineIcon({ type }: { type: SecurityTimelineItem['eventType'] }) {
  if (type === 'approval') return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />;
  if (type === 'rejection') return <XCircle className="h-3.5 w-3.5 text-red-600" />;
  if (type === 'grant') return <KeyRound className="h-3.5 w-3.5 text-sky-600" />;
  if (type === 'revocation') return <Ban className="h-3.5 w-3.5 text-red-600" />;
  if (type === 'audit') return <ScrollText className="h-3.5 w-3.5 text-slate-600" />;
  return <FileClock className="h-3.5 w-3.5 text-amber-600" />;
}

export function AlertInvestigationModal({
  alert,
  onClose,
  onActionComplete,
}: AlertInvestigationModalProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<InvestigationStep>('overview');
  const [explanation, setExplanation] = useState('');
  const [explanationError, setExplanationError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    setStep('overview');
    setExplanation('');
    setExplanationError(undefined);
    setActionError(null);
    setIsProcessing(false);
  }, [alert?.id]);

  const timeline = useMemo(
    () => (alert ? buildAlertTimeline(alert) : []),
    [alert],
  );

  if (!alert) return null;

  const canInvestigate = hasPermission(currentUser?.role, 'security:investigate');
  const isClosed = alert.status === 'resolved' || alert.status === 'dismissed';

  const handleStartInvestigation = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setActionError(null);
    try {
      const result = await startAlertInvestigation(alert.id, currentUser);
      if (!result.success) {
        const msg = result.error ?? 'Unable to start investigation.';
        setActionError(msg);
        showToast({ title: 'Action Refused', description: msg, tone: 'error' });
        return;
      }
      showToast({
        title: `Investigating ${alert.id}`,
        description: `Assigned to ${currentUser?.name ?? 'supervisor'} and recorded in audit log.`,
        tone: 'info',
      });
      onActionComplete();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitDecision = async (mode: 'resolve' | 'dismiss') => {
    if (isProcessing) return;
    const trimmed = explanation.trim();
    if (trimmed.length < 10) {
      setExplanationError('Please enter an explanation of at least 10 characters.');
      return;
    }

    setIsProcessing(true);
    setActionError(null);
    try {
      const result =
        mode === 'resolve'
          ? await resolveSecurityAlert(alert.id, currentUser, trimmed)
          : await dismissSecurityAlert(alert.id, currentUser, trimmed);

      if (!result.success) {
        const msg = result.error ?? 'Unable to update alert.';
        setActionError(msg);
        showToast({ title: 'Action Refused', description: msg, tone: 'error' });
        return;
      }

      showToast({
        title:
          mode === 'resolve'
            ? `Alert ${alert.id} Resolved`
            : `Alert ${alert.id} Dismissed`,
        description: 'Decision and explanation recorded in centralized audit logs.',
        tone: 'success',
      });
      onActionComplete();
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(alert)}
      onClose={isProcessing ? () => undefined : onClose}
      title={`Security Alert ${alert.id}`}
      description={`${alert.alertType} · Detected ${formatDateTime(alert.detectedAt)}`}
      size="xl"
      closeOnBackdropClick={!isProcessing}
      footer={
        step === 'overview' ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            {canInvestigate && !isClosed && (
              <div className="flex flex-wrap items-center gap-2">
                {alert.status === 'open' && (
                  <SecondaryButton
                    isLoading={isProcessing}
                    leftIcon={<Radar className="h-4 w-4" />}
                    onClick={handleStartInvestigation}
                  >
                    Investigate
                  </SecondaryButton>
                )}
                <SecondaryButton
                  variant="ghost"
                  onClick={() => {
                    setExplanation('');
                    setExplanationError(undefined);
                    setStep('confirm_dismiss');
                  }}
                >
                  Dismiss
                </SecondaryButton>
                <PrimaryButton
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => {
                    setExplanation('');
                    setExplanationError(undefined);
                    setStep('confirm_resolve');
                  }}
                >
                  Resolve
                </PrimaryButton>
              </div>
            )}
          </div>
        ) : (
          <div className="flex w-full items-center justify-end gap-2.5">
            <SecondaryButton disabled={isProcessing} onClick={() => setStep('overview')}>
              Back
            </SecondaryButton>
            <PrimaryButton
              isLoading={isProcessing}
              onClick={() =>
                handleSubmitDecision(step === 'confirm_resolve' ? 'resolve' : 'dismiss')
              }
            >
              {step === 'confirm_resolve' ? 'Confirm Resolution' : 'Confirm Dismissal'}
            </PrimaryButton>
          </div>
        )
      }
    >
      <div className="space-y-5">
        {actionError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {actionError}
          </div>
        )}

        {step === 'overview' && (
          <>
            {/* Alert Header Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">{alert.summary}</p>
                <p className="text-xs text-slate-600">
                  Vendor: <strong className="text-slate-800">{alert.vendorName}</strong> (
                  {alert.vendorOrganization}) · Related Assets:{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {alert.relatedAssetIds
                      .map((id) => getMockAssetById(id)?.code ?? id)
                      .join(', ')}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SecurityRiskBadge category={alert.riskCategory} score={alert.riskScore} />
                <AlertStatusBadge status={alert.status} />
              </div>
            </div>

            {/* Recorded Investigation / Resolution / Dismissal Info */}
            {(alert.investigatedBy || alert.resolvedBy || alert.dismissedBy) && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
                {alert.investigatedBy && (
                  <p className="text-slate-700">
                    <strong className="text-slate-900">Investigated by:</strong>{' '}
                    {alert.investigatedBy}
                    {alert.investigatedAt ? ` · ${formatDateTime(alert.investigatedAt)}` : ''}
                  </p>
                )}
                {alert.resolvedBy && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-950">
                    <p className="font-semibold">
                      Resolved by {alert.resolvedBy}
                      {alert.resolvedAt ? ` · ${formatDateTime(alert.resolvedAt)}` : ''}
                    </p>
                    {alert.resolutionNote && <p className="mt-1">{alert.resolutionNote}</p>}
                  </div>
                )}
                {alert.dismissedBy && (
                  <div className="rounded-lg border border-slate-200 bg-slate-100 p-2.5 text-slate-800">
                    <p className="font-semibold">
                      Dismissed by {alert.dismissedBy}
                      {alert.dismissedAt ? ` · ${formatDateTime(alert.dismissedAt)}` : ''}
                    </p>
                    {alert.dismissalNote && <p className="mt-1">{alert.dismissalNote}</p>}
                  </div>
                )}
              </div>
            )}

            {/* Transparent Risk Score Breakdown */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Risk Score Breakdown (0–100)
                </h3>
                <span className="font-mono text-xs font-bold text-slate-900">
                  Total Score: {alert.riskScore} / 100
                </span>
              </div>
              <ul className="space-y-2">
                {alert.scoreBreakdown.map((item, index) => (
                  <li
                    key={`${item.ruleId}-${index}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.ruleName}</p>
                      <p className="mt-0.5 text-slate-600">{item.rationale}</p>
                    </div>
                    <span className="shrink-0 rounded bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                      +{item.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Suspicious Activity Timeline */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Suspicious Activity Timeline (Actual Recorded Events)
              </h3>
              {timeline.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
                  No linked activity records available.
                </p>
              ) : (
                <ol className="space-y-2.5">
                  {timeline.map((item, idx) => (
                    <li key={item.id} className="relative flex items-start gap-3">
                      {idx < timeline.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute left-3.5 top-7 h-[calc(100%-0.5rem)] w-px bg-slate-200"
                        />
                      )}
                      <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white">
                        <TimelineIcon type={item.eventType} />
                      </div>
                      <div className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatDateTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-500">Actor: {item.actor}</p>
                        <p className="mt-1 text-slate-700">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}

        {(step === 'confirm_resolve' || step === 'confirm_dismiss') && (
          <div className="space-y-4">
            <div
              className={cn(
                'flex items-start gap-3 rounded-xl border p-4 text-xs',
                step === 'confirm_resolve'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-slate-200 bg-slate-50 text-slate-900',
              )}
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {step === 'confirm_resolve'
                    ? `Resolve Security Alert ${alert.id}`
                    : `Dismiss Security Alert ${alert.id}`}
                </p>
                <p className="leading-relaxed">
                  {step === 'confirm_resolve'
                    ? 'Provide a mandatory explanation of the verification or remediation performed. This action and explanation will be recorded in the audit log.'
                    : 'Provide a mandatory explanation for dismissing this alert (e.g., confirmed authorized scheduled maintenance). This action will be recorded in the audit log.'}
                </p>
              </div>
            </div>

            <Textarea
              label={
                step === 'confirm_resolve'
                  ? 'Resolution Explanation'
                  : 'Dismissal Explanation'
              }
              required
              rows={3}
              disabled={isProcessing}
              value={explanation}
              error={explanationError}
              placeholder="Enter investigation findings and justification (minimum 10 characters)..."
              onChange={(event) => {
                setExplanation(event.target.value);
                if (explanationError) setExplanationError(undefined);
              }}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
