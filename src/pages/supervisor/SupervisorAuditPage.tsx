import { AuditLogsView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function SupervisorAuditPage() {
  return (
    <AuditLogsView
      eyebrow="Supervisor Portal"
      title="Audit Logs"
      description="Monitor and review recorded security and access management activities."
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.SUPERVISOR.DASHBOARD },
        { label: 'Audit Logs' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.SUPERVISOR.DASHBOARD}
    />
  );
}
