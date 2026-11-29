import { GrantManagementView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function SupervisorGrantsPage() {
  return (
    <GrantManagementView
      eyebrow="Supervisor Portal"
      title="Manage Grants"
      description="Monitor temporary plant access, review grant details, and revoke access when necessary."
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.SUPERVISOR.DASHBOARD },
        { label: 'Manage Grants' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.SUPERVISOR.DASHBOARD}
      secondaryActionLabel="Approval Queue"
      secondaryActionPath={ROUTES.SUPERVISOR.APPROVALS}
    />
  );
}
