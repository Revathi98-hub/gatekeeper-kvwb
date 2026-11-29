import { SecurityIntelligenceView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function AdminSecurityPage() {
  return (
    <SecurityIntelligenceView
      eyebrow="Administration"
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.ADMIN.DASHBOARD },
        { label: 'Security Intelligence' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.ADMIN.DASHBOARD}
    />
  );
}
