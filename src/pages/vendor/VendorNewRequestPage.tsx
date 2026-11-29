import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Globe,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../../components/common';
import { DateTimeInput, Select, Textarea } from '../../components/forms';
import {
  AssetSelectorGrid,
  RequestReviewModal,
  RequestSubmittedPanel,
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
  DURATION_OPTIONS,
  REASON_MAX_LENGTH,
  REASON_MIN_LENGTH,
  ROUTES,
  calculateEndTimeDate,
  cn,
  formatDateTime,
  formatLocalDateTimeInputValue,
  getDefaultStartInputValue,
  getLocalTimezoneLabel,
  getRoleLabel,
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Portal · Rule R1"
        title="Request Temporary Plant Access"
        description="Submit a controlled access request for a specific plant asset. Your request will be reviewed by the plant supervisor."
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.VENDOR.DASHBOARD },
          { label: 'Request Access' },
        ]}
        actions={
          <SecondaryButton
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
          >
            Back to Dashboard
          </SecondaryButton>
        }
      />

      {submittedRequest ? (
        <RequestSubmittedPanel
          request={submittedRequest}
          onCreateAnother={handleResetForNewRequest}
        />
      ) : (
        <form onSubmit={handleOpenReview} noValidate className="space-y-6">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
            >
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Submission Blocked</p>
                <p className="text-xs leading-relaxed text-red-800">{formError}</p>
                {activeDuplicateGrant && (
                  <Link
                    to={ROUTES.VENDOR.GRANTS}
                    className="inline-block pt-1 text-xs font-semibold text-red-900 underline hover:text-red-700"
                  >
                    View Active Grant ({activeDuplicateGrant.id}) on My Grants →
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Section A: Vendor Information (Read-Only) */}
          <section aria-labelledby="section-vendor-info" className="gk-card p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 id="section-vendor-info" className="text-sm font-semibold text-slate-900">
                  Section A · Vendor Information
                </h2>
                <p className="text-xs text-slate-500">
                  Populated automatically from your authenticated session (read-only).
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-slate-500">Vendor Name</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{currentUser.name}</dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-slate-500">Company Name</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {currentUser.organization}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-slate-500">User Role</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {getRoleLabel(currentUser.role)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-slate-500">Vendor ID</dt>
                <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                  {currentUser.id}
                </dd>
              </div>
            </dl>
          </section>

          {/* Section B: Select Plant Asset */}
          <section aria-labelledby="section-select-asset" className="gk-card p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 id="section-select-asset" className="text-sm font-semibold text-slate-900">
                Section B · Select Plant Asset
              </h2>
              <p className="text-xs text-slate-500">
                Choose exactly one Kestrel Valley Water Board asset for this access request.
              </p>
            </div>

            <AssetSelectorGrid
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
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
              >
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="space-y-1">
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

          {/* Section C: Reason for Access */}
          <section aria-labelledby="section-reason" className="gk-card p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3.5">
              <h2 id="section-reason" className="text-sm font-semibold text-slate-900">
                Section C · Reason for Access
              </h2>
              <p className="text-xs text-slate-500">
                Describe the specific maintenance task, telemetry verification, or fault check.
              </p>
            </div>

            <Textarea
              label="Reason for Request"
              required
              rows={4}
              maxLength={REASON_MAX_LENGTH + 50}
              disabled={isSubmitting}
              value={purpose}
              error={fieldErrors.purpose}
              placeholder="Explain why you need temporary access to this asset and what work you intend to perform."
              onChange={(event) => {
                setPurpose(event.target.value);
                if (fieldErrors.purpose) {
                  setFieldErrors((prev) => ({ ...prev, purpose: undefined }));
                }
                if (formError) setFormError(null);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                Minimum {REASON_MIN_LENGTH} characters, maximum {REASON_MAX_LENGTH} characters
                (whitespace trimmed).
              </span>
              <span
                className={cn(
                  'font-mono font-semibold',
                  trimmedPurpose.length > REASON_MAX_LENGTH
                    ? 'text-red-600'
                    : trimmedPurpose.length >= REASON_MIN_LENGTH
                      ? 'text-emerald-700'
                      : 'text-slate-600',
                )}
              >
                {trimmedPurpose.length} / {REASON_MAX_LENGTH} characters
              </span>
            </div>
          </section>

          {/* Section D: Access Schedule */}
          <section aria-labelledby="section-schedule" className="gk-card p-6 space-y-5">
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="section-schedule" className="text-sm font-semibold text-slate-900">
                  Section D · Access Schedule
                </h2>
                <p className="text-xs text-slate-500">
                  Specify when the access window should begin and the required duration.
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
                <Globe className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                {timezoneLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <DateTimeInput
                label="Start Date and Time"
                required
                min={minStartValue}
                disabled={isSubmitting}
                value={requestedStart}
                error={fieldErrors.requestedStart}
                hint={`Evaluated in browser local time (${timezoneLabel}). Past times are rejected.`}
                onChange={(event) => {
                  setRequestedStart(event.target.value);
                  if (fieldErrors.requestedStart) {
                    setFieldErrors((prev) => ({ ...prev, requestedStart: undefined }));
                  }
                  if (formError) setFormError(null);
                }}
              />

              <Select
                label="Access Duration"
                required
                disabled={isSubmitting}
                options={DURATION_OPTIONS}
                value={String(durationMinutes)}
                error={fieldErrors.durationMinutes}
                hint="15-minute increments between 15 and 240 minutes."
                onChange={(event) => {
                  setDurationMinutes(Number(event.target.value));
                  if (fieldErrors.durationMinutes) {
                    setFieldErrors((prev) => ({ ...prev, durationMinutes: undefined }));
                  }
                  if (formError) setFormError(null);
                }}
              />
            </div>

            {/* Calculated End Time Summary (Read-Only) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <CalendarClock className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>Calculated Access Window (Read-Only)</span>
              </div>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                <div>
                  <dt className="font-medium text-slate-500">Start Time</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                    {requestedStart && !Number.isNaN(Date.parse(requestedStart))
                      ? formatDateTime(new Date(requestedStart).toISOString())
                      : 'Select start time'}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">Duration</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1 font-mono font-semibold text-slate-900">
                    <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{durationMinutes} minutes</span>
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">Expected End Time</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-sky-800">
                    {calculatedEndDate
                      ? formatDateTime(calculatedEndDate.toISOString())
                      : 'Pending valid start time'}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Form Actions */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SecondaryButton
              type="button"
              disabled={isSubmitting}
              onClick={() => navigate(ROUTES.VENDOR.DASHBOARD)}
            >
              Cancel
            </SecondaryButton>

            <PrimaryButton
              type="submit"
              size="lg"
              disabled={isSubmitting}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Review Request
            </PrimaryButton>
          </div>
        </form>
      )}

      {selectedAsset && calculatedEndDate && requestedStart && !Number.isNaN(Date.parse(requestedStart)) && (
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
