import { useLocation } from 'react-router-dom';
import { ChevronRight, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { findNavMatchByPath } from '../../data';
import { useAuth, useLayout, useSignOut } from '../../hooks';
import type { DropdownItem } from '../../types';
import { getRoleLabel } from '../../utils';
import { Avatar, Dropdown, IconButton } from '../common';

export function Topbar() {
  const location = useLocation();
  const { currentUser, isDemo } = useAuth();
  const { openMobileNav } = useLayout();
  const handleSignOut = useSignOut();

  const activeNav = findNavMatchByPath(location.pathname);

  const userMenuItems: DropdownItem[] = [
    {
      id: 'account-context',
      label: currentUser
        ? `${getRoleLabel(currentUser.role)} · ${currentUser.shift ?? currentUser.organization}`
        : 'Account',
      icon: <ShieldCheck className="h-4 w-4 text-sky-600" />,
      disabled: true,
      onClick: () => undefined,
    },
    {
      id: 'sign-out',
      label: isDemo ? 'Exit Demo & Log out' : 'Log out',
      icon: <LogOut className="h-4 w-4 text-red-500" />,
      danger: true,
      dividerBefore: true,
      onClick: handleSignOut,
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <IconButton
          aria-label="Open navigation menu"
          variant="outline"
          size="sm"
          onClick={openMobileNav}
          className="shrink-0 lg:hidden"
          icon={<Menu className="h-4 w-4" />}
        />

        {activeNav ? (
          <nav aria-label="Current location" className="flex min-w-0 items-center gap-1.5">
            <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
              {activeNav.sectionTitle}
            </span>
            <ChevronRight
              className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:inline"
              aria-hidden="true"
            />
            <span className="truncate text-sm font-semibold text-slate-900">
              {activeNav.item.label}
            </span>
          </nav>
        ) : (
          <span className="truncate text-sm font-semibold text-slate-900">
            Workspace
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {isDemo && (
          <span
            title="Authenticated via local Quick Demo Access"
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 font-mono text-[10px] font-semibold tracking-wider text-amber-800 sm:px-2.5 sm:text-[11px]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>DEMO MODE</span>
          </span>
        )}

        {currentUser && (
          <Dropdown
            align="right"
            items={userMenuItems}
            trigger={
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 transition-colors hover:bg-slate-50 sm:px-2.5">
                <Avatar name={currentUser.name} size="sm" tone="cyan" />
                <div className="hidden text-left md:block">
                  <p className="text-xs font-semibold leading-tight text-slate-900">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500">
                    {getRoleLabel(currentUser.role)}
                    {currentUser.shift ? ` · ${currentUser.shift}` : ''}
                  </p>
                </div>
              </div>
            }
          />
        )}
      </div>
    </header>
  );
}
