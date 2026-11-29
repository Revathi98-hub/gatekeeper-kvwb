import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  Avatar,
  EmptyState,
  PageHeader,
  SecondaryButton,
  StatusBadge,
} from '../../components/common';
import { DataTable, type DataTableColumn } from '../../components/dashboard';
import { Input, Select } from '../../components/forms';
import { ConfirmationDialog, Modal } from '../../components/modals';
import { useAuth, useBackendSync, useToast } from '../../hooks';
import { listMockUsers, toggleUserAccountStatus } from '../../services';
import type { SelectOption, User, UserRole } from '../../types';
import { ROUTES, cn, getRoleLabel } from '../../utils';

type RoleFilter = 'all' | UserRole;
type StatusFilter = 'all' | 'active' | 'inactive';

const ROLE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Roles' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'admin', label: 'Admin' },
];

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  vendor: 'bg-sky-50 text-sky-800 ring-sky-200',
  supervisor: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  admin: 'bg-navy-900 text-cyan-300 ring-navy-700',
};

export function AdminUsersPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const syncVersion = useBackendSync();

  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pendingToggleUser, setPendingToggleUser] = useState<User | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const allUsers = useMemo(() => {
    void refreshKey;
    void syncVersion;
    return listMockUsers();
  }, [refreshKey, syncVersion]);

  const summary = useMemo(
    () => ({
      total: allUsers.length,
      active: allUsers.filter((u) => u.status === 'active').length,
      inactive: allUsers.filter((u) => u.status === 'inactive').length,
      vendors: allUsers.filter((u) => u.role === 'vendor').length,
      supervisors: allUsers.filter((u) => u.role === 'supervisor').length,
    }),
    [allUsers],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 || roleFilter !== 'all' || statusFilter !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
  };

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allUsers.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter !== 'all' && user.status !== statusFilter) return false;

      if (query) {
        const matches =
          user.name.toLowerCase().includes(query) ||
          user.id.toLowerCase().includes(query) ||
          user.organization.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [allUsers, roleFilter, searchQuery, statusFilter]);

  const handleConfirmToggleStatus = async () => {
    if (!pendingToggleUser || isUpdating) return;
    const nextStatus = pendingToggleUser.status === 'active' ? 'inactive' : 'active';
    setIsUpdating(true);

    try {
      const result = await toggleUserAccountStatus(
        pendingToggleUser.id,
        nextStatus,
        currentUser,
      );

      if (!result.success || !result.user) {
        showToast({
          title: 'Action Refused',
          description: result.error ?? 'Could not update user status.',
          tone: 'error',
        });
        setPendingToggleUser(null);
        return;
      }

      showToast({
        title: `User ${result.user.name} ${nextStatus === 'active' ? 'Enabled' : 'Disabled'}`,
        description: `Account status persisted and recorded in audit logs.`,
        tone: 'success',
      });
      setRefreshKey((prev) => prev + 1);
      if (selectedUser?.id === result.user.id) {
        setSelectedUser(result.user);
      }
      setPendingToggleUser(null);
    } finally {
      setIsUpdating(false);
    }
  };

  const columns = useMemo<DataTableColumn<User>[]>(
    () => [
      {
        key: 'user',
        header: 'User',
        render: (row) => (
          <div className="flex items-center gap-3">
            <Avatar name={row.name} size="sm" tone="cyan" />
            <div>
              <p className="text-xs font-semibold text-slate-900">{row.name}</p>
              <p className="font-mono text-[11px] text-slate-500">{row.id}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        render: (row) => (
          <span
            className={cn(
              'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
              ROLE_BADGE_CLASSES[row.role],
            )}
          >
            {getRoleLabel(row.role)}
          </span>
        ),
      },
      {
        key: 'org',
        header: 'Company / Shift',
        render: (row) => (
          <div>
            <p className="text-xs font-medium text-slate-800">{row.organization}</p>
            <p className="text-[11px] text-slate-500">{row.shift ?? row.jobTitle}</p>
          </div>
        ),
      },
      {
        key: 'email',
        header: 'Email',
        render: (row) => (
          <span className="font-mono text-xs text-slate-600">{row.email}</span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => {
          const isSelf = row.id === currentUser?.id;
          const isAdminAccount = row.role === 'admin';
          return (
            <div className="inline-flex items-center gap-1.5">
              <SecondaryButton
                size="sm"
                variant="ghost"
                leftIcon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => setSelectedUser(row)}
              >
                Details
              </SecondaryButton>
              {!isAdminAccount && !isSelf && (
                <SecondaryButton
                  size="sm"
                  variant={row.status === 'active' ? 'danger' : 'outline'}
                  leftIcon={
                    row.status === 'active' ? (
                      <UserX className="h-3.5 w-3.5" />
                    ) : (
                      <UserCheck className="h-3.5 w-3.5" />
                    )
                  }
                  onClick={() => setPendingToggleUser(row)}
                >
                  {row.status === 'active' ? 'Disable' : 'Enable'}
                </SecondaryButton>
              )}
            </div>
          );
        },
      },
    ],
    [currentUser?.id],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Manage KVWB supervisors, plant administrators, and external vendor identities."
        breadcrumbs={[
          { label: 'Overview', href: ROUTES.ADMIN.DASHBOARD },
          { label: 'Users' },
        ]}
        actions={
          <SecondaryButton
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.ADMIN.DASHBOARD)}
          >
            Back to Overview
          </SecondaryButton>
        }
      />

      {/* Compact Summary Strip */}
      <section
        aria-label="User summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {[
          { label: 'Total Users', value: summary.total, tone: 'text-slate-900' },
          { label: 'Active', value: summary.active, tone: 'text-emerald-700' },
          { label: 'Inactive', value: summary.inactive, tone: 'text-slate-600' },
          { label: 'Vendors', value: summary.vendors, tone: 'text-sky-700' },
          { label: 'Supervisors', value: summary.supervisors, tone: 'text-emerald-800' },
        ].map((item) => (
          <div key={item.label} className="gk-card px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {item.label}
            </p>
            <p className={cn('mt-1 text-2xl font-bold tracking-tight', item.tone)}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Search & Filter Bar */}
      <section aria-label="Search and filter users" className="gk-card p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <Input
              label="Search users"
              placeholder="Search name, user ID, company, or email..."
              value={searchQuery}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Role"
              options={ROLE_OPTIONS}
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Account Status"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
          <p className="font-medium text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filteredUsers.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{allUsers.length}</span> users
          </p>
          {hasActiveFilters && (
            <SecondaryButton
              size="sm"
              variant="ghost"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleClearFilters}
            >
              Clear Filters
            </SecondaryButton>
          )}
        </div>
      </section>

      {/* User List */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title="No users match your filters"
          description="Adjust or clear your search query, role, or status filter."
          action={
            hasActiveFilters ? (
              <SecondaryButton
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleClearFilters}
              >
                Clear Filters
              </SecondaryButton>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={filteredUsers}
              keyExtractor={(row) => row.id}
            />
          </div>

          <div className="space-y-3 md:hidden">
            {filteredUsers.map((user) => {
              const isSelf = user.id === currentUser?.id;
              const isAdminAccount = user.role === 'admin';
              return (
                <article key={user.id} className="gk-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={user.name} size="sm" tone="cyan" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{user.id}</p>
                      </div>
                    </div>
                    <StatusBadge status={user.status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Role</dt>
                      <dd className="font-semibold text-slate-800">{getRoleLabel(user.role)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">
                        {user.shift ? 'Shift' : 'Organization'}
                      </dt>
                      <dd className="font-medium text-slate-800">
                        {user.shift ?? user.organization}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="font-mono text-slate-700">{user.email}</dd>
                    </div>
                  </dl>

                  <div className="flex items-center gap-2">
                    <SecondaryButton
                      size="sm"
                      fullWidth
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedUser(user)}
                    >
                      Details
                    </SecondaryButton>
                    {!isAdminAccount && !isSelf && (
                      <SecondaryButton
                        size="sm"
                        fullWidth
                        variant={user.status === 'active' ? 'danger' : 'outline'}
                        onClick={() => setPendingToggleUser(user)}
                      >
                        {user.status === 'active' ? 'Disable' : 'Enable'}
                      </SecondaryButton>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* User Details Modal */}
      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser ? `User Profile · ${selectedUser.name}` : 'User Profile'}
        description={selectedUser?.jobTitle}
        size="md"
        footer={<SecondaryButton onClick={() => setSelectedUser(null)}>Close</SecondaryButton>}
      >
        {selectedUser && (
          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-500">User ID</dt>
              <dd className="mt-0.5 font-mono font-bold text-slate-900">{selectedUser.id}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Account Status</dt>
              <dd className="mt-1">
                <StatusBadge status={selectedUser.status} />
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Full Name</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{selectedUser.name}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Role</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {getRoleLabel(selectedUser.role)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Company / Organization</dt>
              <dd className="mt-0.5 text-slate-800">{selectedUser.organization}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Shift</dt>
              <dd className="mt-0.5 text-slate-800">{selectedUser.shift ?? 'Not shift-bound'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-medium text-slate-500">Email Address</dt>
              <dd className="mt-0.5 font-mono text-slate-800">{selectedUser.email}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-medium text-slate-500">Job Title</dt>
              <dd className="mt-0.5 text-slate-800">{selectedUser.jobTitle}</dd>
            </div>
          </dl>
        )}
      </Modal>

      {/* Enable/Disable Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(pendingToggleUser)}
        onClose={() => setPendingToggleUser(null)}
        onConfirm={handleConfirmToggleStatus}
        isConfirming={isUpdating}
        tone={pendingToggleUser?.status === 'active' ? 'danger' : 'default'}
        title={
          pendingToggleUser?.status === 'active'
            ? `Disable ${pendingToggleUser.name}?`
            : `Enable ${pendingToggleUser?.name ?? 'User'}?`
        }
        confirmLabel={
          pendingToggleUser?.status === 'active' ? 'Disable Account' : 'Enable Account'
        }
        message={
          pendingToggleUser?.status === 'active'
            ? `Disabling ${pendingToggleUser.name} (${pendingToggleUser.id}) prevents demo sign-in and session restoration until re-enabled. This action is audited.`
            : `Re-enabling ${pendingToggleUser?.name ?? ''} restores demo access for this account. This action is audited.`
        }
      />
    </div>
  );
}
