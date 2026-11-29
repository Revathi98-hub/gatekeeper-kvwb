import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useAuth, useBackendSync, useToast } from '../../hooks';
import {
  approveAccessRequest,
  getSupervisorRequestById,
  isSupervisorEligibleForRequest,
  rejectAccessRequest,
} from '../../services';
import { PrimaryButton, SecondaryButton } from '../common';
import { Textarea } from '../forms';
import { Modal } from '../modals';
import { RequestDetailsContent } from '../vendor';

export interface SupervisorRequestReviewModalProps {
  requestId: string | null;
  onClose: () => void;
  onDecisionComplete: () => void;
}

type DecisionStep = 'details' | 'confirm_approve' | 'confirm_reject';

export function SupervisorRequestReviewModal({
  requestId,
  onClose,
  onDecisionComplete,
}: SupervisorRequestReviewModalProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const syncVersion = useBackendSync();

  const [step, setStep] = useState<DecisionStep>('details');
  const [approvalNote, setApprovalNote] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    setStep('details');
    setApprovalNote('');
    setRejectionReason('');
    setReasonError(undefined);
    setActionError(null);
    setIsProcessing(false);
  }, [requestId]);

  const request = useMemo(() => {
    void syncVersion;
    return requestId ? getSupervisorRequestById(requestId) : undefined;
  }, [requestId, syncVersion]);

  if (!requestId || !request) return null;

  const isEligible = Boolean(
    currentUser && isSupervisorEligibleForRequest(request, currentUser.id),
  );
  const alreadyApprovedByMe = Boolean(
    currentUser && request.approvals.some((a) => a.supervisorId === currentUser.id),
  );
  const willCompleteAllApprovals =
    request.approvals.length + 1 >= request.requiredApprovals;

  const handleConfirmApprove = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setActionError(null);

    try {
      const result = await approveAccessRequest(request.id, currentUser, approvalNote);
      if (!result.success) {
        const msg = result.error ?? 'Unable to record approval.';
        setActionError(msg);
        showToast({ title: 'Approval Refused', description: msg, tone: 'error' });
        return;
      }

      showToast({
        title: result.grantCreated
          ? `Approved ${request.id} · Grant ${result.grant?.id ?? ''} Issued`
          : `First Approval Recorded on ${request.id}`,
        description: result.grantCreated
          ? 'All required approvals are complete and the vendor grant is now scheduled/active.'
          : 'High-risk request moved to Waiting for Second Approval. No grant created yet.',
        tone: 'success',
      });
      onDecisionComplete();
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmReject = async () => {
    if (isProcessing) return;
    const trimmed = rejectionReason.trim();
    if (trimmed.length < 10) {
      setReasonError('Please provide a meaningful rejection reason (at least 10 characters).');
      return;
    }

    setIsProcessing(true);
    setActionError(null);

    try {
      const result = await rejectAccessRequest(request.id, currentUser, trimmed);
      if (!result.success) {
        const msg = result.error ?? 'Unable to reject request.';
        setActionError(msg);
        showToast({ title: 'Rejection Refused', description: msg, tone: 'error' });
        return;
      }

      showToast({
        title: `Request ${request.id} Rejected`,
        description: 'Decision recorded in audit log. No access grant was issued.',
        tone: 'warning',
      });
      onDecisionComplete();
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(requestId)}
      onClose={isProcessing ? () => undefined : onClose}
      title={`Review Request ${request.id}`}
      description={`${request.vendorName} · ${request.vendorOrganization}`}
      size="lg"
      closeOnBackdropClick={!isProcessing}
      footer={
        step === 'details' ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            {isEligible && (
              <div className="flex items-center gap-2.5">
                <SecondaryButton
                  variant="danger"
                  leftIcon={<XCircle className="h-4 w-4" />}
                  onClick={() => {
                    setActionError(null);
                    setStep('confirm_reject');
                  }}
                >
                  Reject Request
                </SecondaryButton>
                <PrimaryButton
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => {
                    setActionError(null);
                    setStep('confirm_approve');
                  }}
                >
                  {request.requiredApprovals === 2 && request.approvals.length === 0
                    ? 'Record 1st Approval'
                    : request.requiredApprovals === 2 && request.approvals.length === 1
                      ? 'Approve & Issue Grant (2/2)'
                      : 'Approve & Issue Grant'}
                </PrimaryButton>
              </div>
            )}
          </div>
        ) : step === 'confirm_approve' ? (
          <div className="flex w-full items-center justify-end gap-2.5">
            <SecondaryButton disabled={isProcessing} onClick={() => setStep('details')}>
              Back
            </SecondaryButton>
            <PrimaryButton isLoading={isProcessing} onClick={handleConfirmApprove}>
              Confirm Approval
            </PrimaryButton>
          </div>
        ) : (
          <div className="flex w-full items-center justify-end gap-2.5">
            <SecondaryButton disabled={isProcessing} onClick={() => setStep('details')}>
              Back
            </SecondaryButton>
            <SecondaryButton
              variant="danger"
              isLoading={isProcessing}
              onClick={handleConfirmReject}
            >
              Confirm Rejection
            </SecondaryButton>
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

        {step === 'details' && (
          <>
            {!isEligible && (
              <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                <p>
                  {alreadyApprovedByMe
                    ? 'You have already approved this request. A second distinct supervisor must complete the remaining approval.'
                    : `This request is in "${request.status}" status and is read-only.`}
                </p>
              </div>
            )}
            <RequestDetailsContent request={request} />
          </>
        )}

        {step === 'confirm_approve' && (
          <div className="space-y-4">
            <div
              className={
                willCompleteAllApprovals
                  ? 'flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950'
                  : 'flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950'
              }
            >
              {willCompleteAllApprovals ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {willCompleteAllApprovals
                    ? `Confirm Final Approval for ${request.id}`
                    : `Confirm First Approval for High-Risk Request ${request.id}`}
                </p>
                <p className="leading-relaxed">
                  {willCompleteAllApprovals
                    ? 'This completes all required approvals. An access grant will be issued immediately for the requested window.'
                    : 'High-risk assets require two distinct supervisors. Recording this first approval will set the status to Waiting for Second Approval and will NOT issue a grant yet.'}
                </p>
              </div>
            </div>

            <Textarea
              label="Supervisor Note (Optional)"
              rows={3}
              disabled={isProcessing}
              value={approvalNote}
              placeholder="Add any shift handoff note or supervision condition..."
              onChange={(event) => setApprovalNote(event.target.value)}
            />
          </div>
        )}

        {step === 'confirm_reject' && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-950">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Confirm Rejection for {request.id}</p>
                <p className="leading-relaxed">
                  Rejecting this request closes it permanently with no access grant issued. The
                  reason below will be visible to the vendor and recorded in the audit trail.
                </p>
              </div>
            </div>

            <Textarea
              label="Rejection Reason"
              required
              rows={3}
              disabled={isProcessing}
              value={rejectionReason}
              error={reasonError}
              placeholder="Explain why access cannot be approved for this window or asset..."
              onChange={(event) => {
                setRejectionReason(event.target.value);
                if (reasonError) setReasonError(undefined);
              }}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
