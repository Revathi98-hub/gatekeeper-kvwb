import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertOctagon, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../../components/common';
import {
  AccessReasonField,
  AccessScheduleFields,
  AssetSelectionGrid,
  RequestReviewModal,
  RequestSubmittedPanel,
  VendorProfileStrip,
} from '../../components/vendor';
import { useAuth, useBackendSync, useToast } from '../../hooks';
import {
  getVendorActiveGrantForAsset,
  listMockAssets,
  recordAuditEvent,
  submitAccessRequest,
} from '../../services';
import type { AccessRequest } from '../../types';
import {
  ROUTES,
  calculateEndTimeDate,
  formatDateTime,
  formatLocalDateTimeInputValue,
  getDefaultStartInputValue,
  getLocalTimezoneLabel,
  validateAccessRequestInput,
  type RequestFieldErrors,
} from '../../utils';

export function VendorNewRequestPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const syncVersion = useBackendSync();

  const assets = useMemo(() => {
    void syncVersion;
    return listMockAssets();
  }, [syncVersion]);
  const timezoneLabel = useMemo(() => getLocalTimezoneLabel(), []);

  const initialAssetParam = searchParams.get('asset') ?? '';
  const [selectedAssetId, setSelectedAssetId] = useState<string>(() =>
    assets.some((asset) => asset.id === initialAssetParam) ? initialAssetParam : '',
  );
  const [purpose, setPurpose] = useState<string>('');
  const [requestedStart, setRequestedStart] = useState<string>(() =>
    getDefaultStartInputValue(15),
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(60);

  const [fieldErrors, setFieldErrors] = useState<RequestFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRequest, setSubmittedRequest] = useState<AccessRequest | null>(null);

  const trimmedPurpose = purpose.trim();
  const selectedAsset = useMemo(
    () => assets.find((asset) => asset.id === selectedAssetId),
    [assets, selectedAssetId],
  );

  const calculatedEndDate = useMemo(
    () => calculateEndTimeDate(requestedStart, durationMinutes),
    [requestedStart, durationMinutes],
  );

  const activeDuplicateGrant = useMemo(() => {
    void syncVersion;
    if (!currentUser || !selectedAssetId) return undefined;
    return getVendorActiveGrantForAsset(currentUser.id, selectedAssetId);
  }, [currentUser, selectedAssetId, syncVersion]);

  const minStartValue = formatLocalDateTimeInputValue(new Date());

  const handleOpenReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!currentUser || currentUser.role !== 'vendor') {
      const msg = 'Only authenticated vendors can submit access requests.';
      setFormError(msg);
      recordAuditEvent({
        actorId: currentUser?.id,
        actorName: currentUser?.name ?? 'Unknown Actor',
        actorRole: currentUser?.role ?? 'system',
        action: 'request_rejected_validation',
        outcome: 'refused',
        targetType: 'request',
        targetId: 'refused',
        assetId: selectedAssetId || undefined,
        severity: 'warning',
        summary: 'Blocked access request form submission for non-vendor identity.',
        reason: msg,
      });
      return;
    }

    const validation = validateAccessRequestInput(
      {
        assetId: selectedAssetId,
        purpose,
        requestedStart,
        durationMinutes,
      },
      Date.now(),
      assets,
    );

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      const firstError =
        Object.values(validation.errors).find(Boolean) ??
        'Please correct the highlighted fields before reviewing.';
      setFormError(firstError);

      recordAuditEvent({
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: 'vendor',
        action: 'request_rejected_validation',
        outcome: 'refused',
        targetType: 'request',
        targetId: 'refused',
        assetId: selectedAssetId || undefined,
        severity: 'warning',
        summary: `Refused request submission attempt from ${currentUser.name} during R1 validation.`,
        reason: firstError,
      });
      return;
    }

    const existingActiveGrant = getVendorActiveGrantForAsset(
      currentUser.id,
      selectedAssetId,
      Date.now(),
    );

    if (existingActiveGrant) {
      const duplicateMsg = `Active grant ${existingActiveGrant.id} already exists for ${selectedAsset?.code ?? selectedAssetId}. You cannot submit another request for an asset with an active grant (Rule R6).`;
      setFormError(duplicateMsg);

      recordAuditEvent({
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: 'vendor',
        action: 'request_rejected_duplicate_grant',
        outcome: 'refused',
        targetType: 'request',
        targetId: existingActiveGrant.id,
        assetId: selectedAssetId,
        severity: 'warning',
        summary: `Blocked duplicate access request from ${currentUser.name} for ${selectedAsset?.code ?? selectedAssetId}.`,
        reason: duplicateMsg,
      });
      return;
    }

    setFieldErrors({});
    setIsReviewOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await submitAccessRequest(
        {
          assetId: selectedAssetId,
          purpose,
          requestedStart,
          durationMinutes,
        },
        currentUser,
      );

      if (!result.success || !result.request) {
        setIsReviewOpen(false);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        const message =
          result.error ?? 'Unable to submit access request. Please review your details.';
        setFormError(message);
        showToast({
          title: 'Request Not Submitted',
          description: message,
          tone: 'error',
        });
        return;
      }

      setIsReviewOpen(false);
      setSubmittedRequest(result.request);
      showToast({
        title: `Request ${result.request.id} Submitted`,
        description: 'Status set to Pending for supervisor review.',
        tone: 'success',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForNewRequest = () => {
    setSubmittedRequest(null);
    setSelectedAssetId('');
    setPurpose('');
    setRequestedStart(getDefaultStartInputValue(15));
    setDurationMinutes(60);
    setFieldErrors({});
    setFormError(null);
  };

  if (!currentUser) {
    return null;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Vendor Portal · Rule R1"
        title="Request Temporary Access"
        description="Submit a time-limited access request for a specific KVWB plant asset."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-800">
              R1 · Single Asset / 15–240m
            </span>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
            >
              Back to Dashboard
            </SecondaryButton>
          </div>
        }
      />

      {submittedRequest ? (
        <RequestSubmittedPanel
          request={submittedRequest}
          onCreateAnother={handleResetForNewRequest}
        />
      ) : (
        <form onSubmit={handleOpenReview} noValidate className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold">Submission Blocked</p>
                <p className="text-xs leading-relaxed text-red-800">{formError}</p>
                {activeDuplicateGrant && (
                  <Link
                    to={ROUTES.VENDOR.GRANTS}
                    className="inline-block pt-0.5 text-xs font-semibold text-red-900 underline hover:text-red-700"
                  >
                    View Active Grant ({activeDuplicateGrant.id}) on My Grants →
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Compact Vendor Profile Strip */}
          <VendorProfileStrip vendor={currentUser} />

          {/* Plant Asset Selection */}
          <section aria-labelledby="section-select-asset" className="gk-card p-4 sm:p-5 space-y-3">
            <div>
              <h2 id="section-select-asset" className="text-sm font-semibold text-slate-900">
                Select Plant Asset
              </h2>
              <p className="text-xs text-slate-500">
                Choose exactly one asset for your temporary access request.
              </p>
            </div>

            <AssetSelectionGrid
              assets={assets}
              selectedAssetId={selectedAssetId}
              disabled={isSubmitting}
              error={fieldErrors.assetId}
              onSelectAsset={(assetId) => {
                setSelectedAssetId(assetId);
                if (fieldErrors.assetId) {
                  setFieldErrors((prev) => ({ ...prev, assetId: undefined }));
                }
                if (formError) setFormError(null);
              }}
            />

            {activeDuplicateGrant && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
              >
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    Active Grant Already Exists ({activeDuplicateGrant.id})
                  </p>
                  <p className="text-red-800">
                    You already hold an active grant for {activeDuplicateGrant.assetCode} (
                    {activeDuplicateGrant.assetName}) expiring at{' '}
                    <span className="font-mono font-semibold">
                      {formatDateTime(activeDuplicateGrant.expiresAt)}
                    </span>
                    . Rule R6 permits at most one active grant per asset.
                  </p>
                  <Link
                    to={ROUTES.VENDOR.GRANTS}
                    className="inline-block font-semibold text-red-900 underline hover:text-red-700"
                  >
                    Inspect Active Grant on My Grants →
                  </Link>
                </div>
              </div>
            )}
          </section>

          {/* Reason for Access */}
          <AccessReasonField
            value={purpose}
            trimmedLength={trimmedPurpose.length}
            disabled={isSubmitting}
            error={fieldErrors.purpose}
            onChange={(nextValue) => {
              setPurpose(nextValue);
              if (fieldErrors.purpose) {
                setFieldErrors((prev) => ({ ...prev, purpose: undefined }));
              }
              if (formError) setFormError(null);
            }}
          />

          {/* Access Schedule & Calculated Access Window */}
          <AccessScheduleFields
            requestedStart={requestedStart}
            durationMinutes={durationMinutes}
            minStartValue={minStartValue}
            timezoneLabel={timezoneLabel}
            calculatedEndDate={calculatedEndDate}
            disabled={isSubmitting}
            startError={fieldErrors.requestedStart}
            durationError={fieldErrors.durationMinutes}
            onStartChange={(nextStart) => {
              setRequestedStart(nextStart);
              if (fieldErrors.requestedStart) {
                setFieldErrors((prev) => ({ ...prev, requestedStart: undefined }));
              }
              if (formError) setFormError(null);
            }}
            onDurationChange={(nextMinutes) => {
              setDurationMinutes(nextMinutes);
              if (fieldErrors.durationMinutes) {
                setFieldErrors((prev) => ({ ...prev, durationMinutes: undefined }));
              }
              if (formError) setFormError(null);
            }}
          />

          {/* Compact Action Footer */}
          <div className="gk-card flex flex-col-reverse gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <SecondaryButton
              type="button"
              disabled={isSubmitting}
              onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
              className="w-full sm:w-auto"
            >
              Cancel
            </SecondaryButton>

            <PrimaryButton
              type="submit"
              size="md"
              disabled={isSubmitting}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Review Request
            </PrimaryButton>
          </div>
        </form>
      )}

      {selectedAsset &&
        calculatedEndDate &&
        requestedStart &&
        !Number.isNaN(Date.parse(requestedStart)) && (
          <RequestReviewModal
            isOpen={isReviewOpen}
            onClose={() => setIsReviewOpen(false)}
            onConfirm={handleConfirmSubmit}
            isSubmitting={isSubmitting}
            vendor={currentUser}
            asset={selectedAsset}
            reason={trimmedPurpose}
            startIso={new Date(requestedStart).toISOString()}
            endIso={calculatedEndDate.toISOString()}
            durationMinutes={durationMinutes}
          />
        )}
    </div>
  );
}
