import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import {
  ErrorState,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../../components/common';
import { GrantDetailsContent } from '../../components/vendor';
import { useAuth, useNow } from '../../hooks';
import { getVendorGrantById, recordGrantLifecycleEvent } from '../../services';
import { ROUTES } from '../../utils';

export function VendorGrantDetailPage() {
  const navigate = useNavigate();
  const { grantId = '' } = useParams<{ grantId: string }>();
  const { currentUser } = useAuth();
  const nowMs = useNow(1000);

  const lookup = useMemo(() => {
    if (!currentUser) {
      return { found: false, authorized: false };
    }
    return getVendorGrantById(grantId, currentUser.id, nowMs);
  }, [grantId, currentUser, nowMs]);

  useEffect(() => {
    if (!currentUser || !grantId) return;
    const result = getVendorGrantById(grantId, currentUser.id);
    if (result.authorized && result.grant) {
      recordGrantLifecycleEvent({
        action: 'grant_viewed',
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        grantId: result.grant.id,
        assetId: result.grant.assetId,
        summary: `${currentUser.name} opened dedicated grant view for ${result.grant.id}.`,
      });
    } else if (result.found && !result.authorized) {
      recordGrantLifecycleEvent({
        action: 'unauthorized_grant_access_blocked',
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        grantId,
        summary: `Blocked ${currentUser.name} from accessing non-owned grant URL (${grantId}).`,
        reason: 'Cross-vendor grant ownership check failed.',
      });
    }
  }, [currentUser, grantId]);

  const authorizedGrant = lookup.authorized ? lookup.grant : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Portal · Grant Tracking"
        title={authorizedGrant ? `Grant ${authorizedGrant.id}` : 'Grant Details'}
        description={
          authorizedGrant
            ? 'Review approved access window, supervisor approvals, and grant lifecycle status.'
            : 'Grant ownership and availability check.'
        }
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.VENDOR.DASHBOARD },
          { label: 'My Grants', href: ROUTES.VENDOR.GRANTS },
          { label: authorizedGrant ? authorizedGrant.id : 'Unavailable' },
        ]}
        actions={
          <>
            <SecondaryButton
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.VENDOR.GRANTS)}
            >
              Back to My Grants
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

      {authorizedGrant ? (
        <section className="gk-card p-6">
          <GrantDetailsContent
            grant={authorizedGrant}
            linkedRequest={lookup.linkedRequest}
          />
        </section>
      ) : (
        <ErrorState
          title={lookup.found ? 'Unauthorized Access' : 'Grant Not Found'}
          message={
            lookup.found
              ? 'You do not have permission to view this access grant. Grants are strictly isolated per vendor account.'
              : `No approved access grant matching "${grantId}" was found for your account.`
          }
          retryLabel="Return to My Grants"
          onRetry={() => navigate(ROUTES.VENDOR.GRANTS)}
        />
      )}
    </div>
  );
}
