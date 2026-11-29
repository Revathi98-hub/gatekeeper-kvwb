import { useMemo, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings2, ShieldCheck, Wrench } from 'lucide-react';
import { useAuth, useToast } from '../../hooks';
import { getBackendSnapshot, subscribeBackendStore } from '../../services';
import type { User } from '../../types';
import { getDefaultRouteForRole, getRoleLabel } from '../../utils';
import { DemoRoleCard, type DemoIdentityOption } from './DemoRoleCard';

function toVendorIdentity(user: User): DemoIdentityOption {
  return {
    id: user.id,
    name: user.name,
    contextLabel: user.organization,
  };
}

function toSupervisorIdentity(user: User): DemoIdentityOption {
  return {
    id: user.id,
    name: user.name,
    contextLabel: user.shift === 'Night shift' ? 'Night Shift' : 'Day Shift',
  };
}

function toAdminIdentity(user: User): DemoIdentityOption {
  return {
    id: user.id,
    name: user.name,
    contextLabel: user.organization,
  };
}

export function DemoAccessSection() {
  const navigate = useNavigate();
  const { loginAsDemoUser } = useAuth();
  const { showToast } = useToast();
  const { demoIdentities } = useSyncExternalStore(
    subscribeBackendStore,
    getBackendSnapshot,
  );

  const vendorIdentities = useMemo(
    () =>
      demoIdentities
        .filter((user) => user.role === 'vendor')
        .map(toVendorIdentity),
    [demoIdentities],
  );
  const supervisorIdentities = useMemo(
    () =>
      demoIdentities
        .filter((user) => user.role === 'supervisor')
        .map(toSupervisorIdentity),
    [demoIdentities],
  );
  const adminIdentities = useMemo(
    () =>
      demoIdentities
        .filter((user) => user.role === 'admin')
        .map(toAdminIdentity),
    [demoIdentities],
  );

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    vendorIdentities[0]?.id ?? 'user-karan',
  );
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<string>(
    supervisorIdentities[0]?.id ?? 'user-asha',
  );
  const [selectedAdminId, setSelectedAdminId] = useState<string>(
    adminIdentities[0]?.id ?? 'user-plant-admin',
  );
  const [loadingRole, setLoadingRole] = useState<'vendor' | 'supervisor' | 'admin' | null>(null);

  const handleExploreDemo = async (
    role: 'vendor' | 'supervisor' | 'admin',
    userId: string,
  ) => {
    setLoadingRole(role);
    try {
      const result = await loginAsDemoUser(userId);
      if (!result.success || !result.session) {
        showToast({
          title: 'Demo login unavailable',
          description: result.error ?? 'Could not activate selected demo identity.',
          tone: 'error',
        });
        return;
      }

      const { user } = result.session;
      showToast({
        title: `Demo Mode · ${user.name}`,
        description: `Entered ${getRoleLabel(user.role)} workspace via Supabase.`,
        tone: 'success',
      });
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <section aria-labelledby="demo-access-heading" className="space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            id="demo-access-heading"
            className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-sky-700"
          >
            EXPLORE GATEKEEPER DEMO
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Experience the platform from different operational perspectives backed by live Supabase
            authentication and PostgreSQL persistence.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          SUPABASE CONNECTED
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <DemoRoleCard
          icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
          portalTitle="Vendor Portal"
          roleTag="Vendor"
          description="Request and manage temporary industrial asset access."
          identities={vendorIdentities}
          selectedIdentityId={selectedVendorId}
          onSelectIdentity={setSelectedVendorId}
          buttonLabel="Explore as Vendor"
          isLoading={loadingRole === 'vendor'}
          disabled={loadingRole !== null}
          onExplore={() => void handleExploreDemo('vendor', selectedVendorId)}
          accent="cyan"
        />

        <DemoRoleCard
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          portalTitle="Supervisor Portal"
          roleTag="Supervisor"
          description="Review requests, approve access and manage active grants."
          identities={supervisorIdentities}
          selectedIdentityId={selectedSupervisorId}
          onSelectIdentity={setSelectedSupervisorId}
          buttonLabel="Explore as Supervisor"
          isLoading={loadingRole === 'supervisor'}
          disabled={loadingRole !== null}
          onExplore={() => void handleExploreDemo('supervisor', selectedSupervisorId)}
          accent="emerald"
        />

        <DemoRoleCard
          icon={<Settings2 className="h-5 w-5" aria-hidden="true" />}
          portalTitle="Administration Portal"
          roleTag="Admin"
          description="Monitor users, assets, access grants and audit activity."
          identities={adminIdentities}
          selectedIdentityId={selectedAdminId}
          onSelectIdentity={setSelectedAdminId}
          buttonLabel="Explore as Admin"
          isLoading={loadingRole === 'admin'}
          disabled={loadingRole !== null}
          onExplore={() => void handleExploreDemo('admin', selectedAdminId)}
          accent="blue"
        />
      </div>
    </section>
  );
}
