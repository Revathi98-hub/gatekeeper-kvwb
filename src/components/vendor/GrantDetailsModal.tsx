import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useAuth } from '../../hooks';
import { getVendorGrantById, recordGrantLifecycleEvent } from '../../services';
import { ROUTES } from '../../utils';
import { ErrorState, SecondaryButton } from '../common';
import { Modal } from '../modals';
import { GrantDetailsContent } from './GrantDetailsContent';

export interface GrantDetailsModalProps {
  grantId: string | null;
  nowMs: number;
  onClose: () => void;
  showOpenFullViewLink?: boolean;
}

export function GrantDetailsModal({
  grantId,
  nowMs,
  onClose,
  showOpenFullViewLink = true,
}: GrantDetailsModalProps) {
  const { currentUser } = useAuth();

  const lookup = useMemo(() => {
    if (!grantId || !currentUser) return null;
    return getVendorGrantById(grantId, currentUser.id, nowMs);
  }, [grantId, currentUser, nowMs]);

  useEffect(() => {
    if (!grantId || !currentUser) return;
    const result = getVendorGrantById(grantId, currentUser.id);
    if (result.authorized && result.grant) {
      recordGrantLifecycleEvent({
        action: 'grant_viewed',
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        grantId: result.grant.id,
        assetId: result.grant.assetId,
        summary: `${currentUser.name} inspected details for grant ${result.grant.id} (${result.grant.assetCode}).`,
      });
    } else if (result.found && !result.authorized) {
      recordGrantLifecycleEvent({
        action: 'unauthorized_grant_access_blocked',
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        grantId,
        summary: `Blocked ${currentUser.name} from viewing non-owned grant ${grantId}.`,
        reason: 'Cross-vendor grant ownership check failed.',
      });
    }
  }, [grantId, currentUser]);

  if (!grantId || !lookup) return null;

  const authorizedGrant = lookup.authorized ? lookup.grant : undefined;

  return (
    <Modal
      isOpen={Boolean(grantId)}
      onClose={onClose}
      title={authorizedGrant ? `Access Grant ${authorizedGrant.id}` : 'Grant Unavailable'}
      description={
        authorizedGrant
          ? `${authorizedGrant.vendorName} · ${authorizedGrant.vendorOrganization}`
          : 'Ownership verification required'
      }
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {authorizedGrant && showOpenFullViewLink ? (
            <Link
              to={`${ROUTES.VENDOR.GRANTS}/${authorizedGrant.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open dedicated grant view</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
        </div>
      }
    >
      {authorizedGrant ? (
        <GrantDetailsContent
          grant={authorizedGrant}
          linkedRequest={lookup.linkedRequest}
          onNavigateToRequest={onClose}
        />
      ) : (
        <ErrorState
          title={lookup.found ? 'Unauthorized Grant Access' : 'Grant Not Found'}
          message={
            lookup.found
              ? 'You do not have permission to view an access grant belonging to another vendor.'
              : 'The requested access grant could not be found.'
          }
        />
      )}
    </Modal>
  );
}
