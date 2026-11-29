import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useAuth } from '../../hooks';
import { getVendorRequestById } from '../../services';
import { ROUTES } from '../../utils';
import { ErrorState, SecondaryButton } from '../common';
import { Modal } from '../modals';
import { RequestDetailsContent } from './RequestDetailsContent';

export interface RequestDetailsModalProps {
  requestId: string | null;
  onClose: () => void;
  showOpenFullViewLink?: boolean;
}

export function RequestDetailsModal({
  requestId,
  onClose,
  showOpenFullViewLink = true,
}: RequestDetailsModalProps) {
  const { currentUser } = useAuth();

  const lookup = useMemo(() => {
    if (!requestId || !currentUser) return null;
    return getVendorRequestById(requestId, currentUser.id);
  }, [requestId, currentUser]);

  if (!requestId || !lookup) return null;

  const authorizedRequest = lookup.authorized ? lookup.request : undefined;

  return (
    <Modal
      isOpen={Boolean(requestId)}
      onClose={onClose}
      title={authorizedRequest ? `Access Request ${authorizedRequest.id}` : 'Request Unavailable'}
      description={
        authorizedRequest
          ? `${authorizedRequest.vendorName} · ${authorizedRequest.vendorOrganization}`
          : 'Ownership verification required'
      }
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {authorizedRequest && showOpenFullViewLink ? (
            <Link
              to={`${ROUTES.VENDOR.REQUESTS}/${authorizedRequest.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open dedicated request view</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
        </div>
      }
    >
      {authorizedRequest ? (
        <RequestDetailsContent request={authorizedRequest} />
      ) : (
        <ErrorState
          title={lookup.found ? 'Unauthorized Request Access' : 'Request Not Found'}
          message={
            lookup.found
              ? 'You do not have permission to view a request belonging to another vendor.'
              : 'The requested access record could not be found.'
          }
        />
      )}
    </Modal>
  );
}
