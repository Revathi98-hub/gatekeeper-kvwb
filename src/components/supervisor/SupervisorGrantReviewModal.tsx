import { useEffect, useMemo, useState } from 'react';
import { FileText, KeyRound, ShieldAlert } from 'lucide-react';
import { useAuth, useToast } from '../../hooks';
import { getSupervisorGrantById, revokeAccessGrant } from '../../services';
import { cn, hasPermission } from '../../utils';
import { SecondaryButton } from '../common';
import { Textarea } from '../forms';
import { Modal } from '../modals';
import { GrantDetailsContent, RequestDetailsContent } from '../vendor';

export interface SupervisorGrantReviewModalProps {
  grantId: string | null;
  nowMs: number;
  onClose: () => void;
  onRevokeComplete: () => void;
}

type ModalTab = 'grant' | 'request';

export function SupervisorGrantReviewModal({
  grantId,
  nowMs,
  onClose,
  onRevokeComplete,
}: SupervisorGrantReviewModalProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ModalTab>('grant');
  const [isConfirmingRevoke, setIsConfirmingRevoke] = useState(false);
  const [revocationReason, setRevocationReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  useEffect(() => {
    setActiveTab('grant');
    setIsConfirmingRevoke(false);
    setRevocationReason('');
    setReasonError(undefined);
    setActionError(null);
    setIsRevoking(false);
  }, [grantId]);

  const { grant, linkedRequest } = useMemo(
    () => (grantId ? getSupervisorGrantById(grantId, nowMs) : {}),
    [grantId, nowMs],
  );

  if (!grantId || !grant) return null;

  const canRevoke =
    hasPermission(currentUser?.role, 'grant:revoke') &&
    (grant.computedStatus === 'active' || grant.computedStatus === 'scheduled');

  const handleConfirmRevoke = async () => {
    if (isRevoking) return;
    const trimmed = revocationReason.trim();
    if (trimmed.length < 10) {
      setReasonError('Please enter a meaningful revocation reason (at least 10 characters).');
      return;
    }

    setIsRevoking(true);
    setActionError(null);

    try {
      const result = await revokeAccessGrant(grant.id, currentUser, trimmed);
      if (!result.success) {
        const msg = result.error ?? 'Unable to revoke grant.';
        setActionError(msg);
        showToast({ title: 'Revocation Refused', description: msg, tone: 'error' });
        return;
      }

      showToast({
        title: `Grant ${grant.id} Revoked`,
        description: `Access to ${grant.assetCode} for ${grant.vendorName} was terminated immediately.`,
        tone: 'warning',
      });
      onRevokeComplete();
      onClose();
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(grantId)}
      onClose={isRevoking ? () => undefined : onClose}
      title={`Access Grant ${grant.id}`}
      description={`${grant.vendorName} · ${grant.vendorOrganization}`}
      size="lg"
      closeOnBackdropClick={!isRevoking}
      footer={
        !isConfirmingRevoke ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            {canRevoke && (
              <SecondaryButton
                variant="danger"
                leftIcon={<ShieldAlert className="h-4 w-4" />}
                onClick={() => {
                  setActionError(null);
                  setIsConfirmingRevoke(true);
                }}
              >
                Revoke Access
              </SecondaryButton>
            )}
          </div>
        ) : (
          <div className="flex w-full items-center justify-end gap-2.5">
            <SecondaryButton
              disabled={isRevoking}
              onClick={() => setIsConfirmingRevoke(false)}
            >
              Back
            </SecondaryButton>
            <SecondaryButton
              variant="danger"
              isLoading={isRevoking}
              onClick={handleConfirmRevoke}
            >
              Confirm Revocation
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

        {!isConfirmingRevoke ? (
          <>
            {linkedRequest && (
              <div
                role="tablist"
                aria-label="Grant inspection views"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'grant'}
                  onClick={() => setActiveTab('grant')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors',
                    activeTab === 'grant'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grant Details &amp; Approvals</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'request'}
                  onClick={() => setActiveTab('request')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors',
                    activeTab === 'request'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Associated Request ({linkedRequest.id})</span>
                </button>
              </div>
            )}

            {activeTab === 'request' && linkedRequest ? (
              <RequestDetailsContent request={linkedRequest} />
            ) : (
              <GrantDetailsContent
                grant={grant}
                linkedRequest={linkedRequest}
                onInspectAssociatedRequest={
                  linkedRequest ? () => setActiveTab('request') : undefined
                }
              />
            )}
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-950">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Confirm Immediate Revocation of {grant.id}
                </p>
                <p className="font-mono text-[11px] font-semibold text-red-900">
                  Asset: {grant.assetCode} ({grant.assetName}) · Vendor: {grant.vendorName}
                </p>
                <p className="leading-relaxed">
                  Revoking this grant immediately terminates {grant.vendorName}&apos;s access to{' '}
                  {grant.assetCode} ({grant.assetName}). Other concurrent grants remain unaffected.
                  Revoked grants cannot be reactivated.
                </p>
              </div>
            </div>

            <Textarea
              label="Revocation Reason"
              required
              rows={3}
              disabled={isRevoking}
              value={revocationReason}
              error={reasonError}
              placeholder="Explain why this grant is being revoked (e.g., maintenance completed early, safety hold, policy breach)..."
              onChange={(event) => {
                setRevocationReason(event.target.value);
                if (reasonError) setReasonError(undefined);
              }}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
