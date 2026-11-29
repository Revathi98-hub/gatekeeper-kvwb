import { LogOut } from 'lucide-react';
import { useAuth, useSignOut } from '../../hooks';
import { cn, getRoleLabel } from '../../utils';
import { Avatar, IconButton } from '../common';

export interface SidebarUserFooterProps {
  collapsed?: boolean;
}

export function SidebarUserFooter({ collapsed = false }: SidebarUserFooterProps) {
  const { currentUser } = useAuth();
  const handleSignOut = useSignOut();

  if (!currentUser) return null;

  return (
    <div className="border-t border-navy-800 p-3 space-y-2">
      <div
        className={cn(
          'flex items-center gap-3 rounded-lg bg-navy-800/70 p-2.5',
          collapsed && 'justify-center p-2',
        )}
      >
        <Avatar name={currentUser.name} size="sm" tone="navy" />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{currentUser.name}</p>
            <p className="truncate text-[11px] text-slate-400">
              {getRoleLabel(currentUser.role)}
              {currentUser.shift ? ` · ${currentUser.shift}` : ''}
            </p>
          </div>
        )}
      </div>

      {collapsed ? (
        <div className="flex justify-center">
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Log out"
            title="Log out"
            onClick={handleSignOut}
            icon={<LogOut className="h-4 w-4 text-slate-300" />}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-navy-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Log out</span>
        </button>
      )}
    </div>
  );
}
