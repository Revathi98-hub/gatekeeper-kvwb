import { GrantManagementView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function AdminGrantsPage() {
  return (
    <GrantManagementView
      eyebrow="Administration"
      title="Access Grants"
      description="Inspect all vendor access grants across KVWB assets, monitor live countdowns, and revoke eligible grants when required."
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.ADMIN.DASHBOARD },
        { label: 'Access Grants' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.ADMIN.DASHBOARD}
      secondaryActionLabel="View Audit Logs"
      secondaryActionPath={ROUTES.ADMIN.AUDIT}
    />
  );
}
