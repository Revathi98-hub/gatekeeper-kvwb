import { AuditLogsView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function AdminAuditPage() {
  return (
    <AuditLogsView
      eyebrow="Administration"
      title="Audit Logs"
      description="Unified security audit trail covering authentication, vendor requests, supervisor decisions, grant lifecycle events, and administrative actions."
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.ADMIN.DASHBOARD },
        { label: 'Audit Logs' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.ADMIN.DASHBOARD}
    />
  );
}
