import { SecurityIntelligenceView } from '../../components/shared';
import { ROUTES } from '../../utils';

export function SupervisorSecurityPage() {
  return (
    <SecurityIntelligenceView
      eyebrow="Supervisor Portal"
      breadcrumbs={[
        { label: 'Overview', href: ROUTES.SUPERVISOR.DASHBOARD },
        { label: 'Security Intelligence' },
      ]}
      backLabel="Back to Overview"
      backPath={ROUTES.SUPERVISOR.DASHBOARD}
    />
  );
}
