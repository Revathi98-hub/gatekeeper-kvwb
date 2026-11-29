import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import {
  ErrorState,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../../components/common';
import { RequestDetailsContent } from '../../components/vendor';
import { useAuth } from '../../hooks';
import { getVendorRequestById, recordAuditEvent } from '../../services';
import { ROUTES } from '../../utils';

export function VendorRequestDetailPage() {
  const navigate = useNavigate();
  const { requestId = '' } = useParams<{ requestId: string }>();
  const { currentUser } = useAuth();

  const lookup = useMemo(() => {
    if (!currentUser) {
      return { found: false, authorized: false };
    }
    return getVendorRequestById(requestId, currentUser.id);
  }, [requestId, currentUser]);

  useEffect(() => {
    if (currentUser && lookup.found && !lookup.authorized) {
      recordAuditEvent({
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action: 'unauthorized_request_access_blocked',
        outcome: 'refused',
        targetType: 'request',
        targetId: requestId || 'unknown',
        severity: 'warning',
        summary: `Blocked ${currentUser.name} from accessing non-owned request URL (${requestId}).`,
        reason: 'Cross-vendor request ownership check failed.',
      });
    }
  }, [currentUser, lookup.authorized, lookup.found, requestId]);

  const authorizedRequest = lookup.authorized ? lookup.request : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Portal · Request Tracking"
        title={authorizedRequest ? `Request ${authorizedRequest.id}` : 'Request Details'}
        description={
          authorizedRequest
            ? 'Review complete submission details, supervisor approval progress, and lifecycle timeline.'
            : 'Request ownership and availability check.'
        }
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.VENDOR.DASHBOARD },
          { label: 'My Requests', href: ROUTES.VENDOR.REQUESTS },
          { label: authorizedRequest ? authorizedRequest.id : 'Unavailable' },
        ]}
        actions={
          <>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.REQUESTS)}
            >
              Back to My Requests
            </SecondaryButton>
            <PrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.NEW_REQUEST)}
            >
              Request New Access
            </PrimaryButton>
          </>
        }
      />

      {authorizedRequest ? (
        <section className="gk-card p-6">
          <RequestDetailsContent request={authorizedRequest} />
        </section>
      ) : (
        <ErrorState
          title={lookup.found ? 'Unauthorized Access' : 'Request Not Found'}
          message={
            lookup.found
              ? 'You do not have permission to view this access request. Requests are strictly isolated per vendor account.'
              : `No access request matching "${requestId}" was found for your account.`
          }
          retryLabel="Return to My Requests"
          onRetry={() => navigate(ROUTES.VENDOR.REQUESTS)}
        />
      )}
    </div>
  );
}
