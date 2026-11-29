import { Building2, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { getNavigationForRole } from '../../data';
import { useAuth, useLayout } from '../../hooks';
import { BRAND, cn } from '../../utils';
import { BrandLogo, IconButton } from '../common';
import { NavItemList } from './NavItemList';
import { SidebarUserFooter } from './SidebarUserFooter';

export function Sidebar() {
  const { currentUser } = useAuth();
  const { isSidebarCollapsed, toggleSidebar } = useLayout();
  const sections = getNavigationForRole(currentUser?.role);

  return (
    <aside
      aria-label="Application sidebar"
      className={cn(
        'hidden lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-screen lg:flex-col lg:shrink-0 overflow-hidden bg-navy-900 text-slate-100 border-r border-navy-800 transition-all duration-200',
        isSidebarCollapsed ? 'w-[72px]' : 'w-[268px]',
      )}
    >
      <div
        className={cn(
          'flex min-h-16 shrink-0 items-center border-b border-navy-800 px-3.5 py-2.5',
          isSidebarCollapsed ? 'justify-center' : 'justify-between gap-2',
        )}
      >
        <BrandLogo
          variant="dark"
          compact={isSidebarCollapsed}
          className={isSidebarCollapsed ? undefined : 'flex-1'}
        />
        {!isSidebarCollapsed && (
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            onClick={toggleSidebar}
            className="shrink-0 border border-navy-700/80 bg-navy-800/50 text-slate-300 hover:bg-navy-800 hover:text-white focus-visible:ring-2 focus-visible:ring-cyan-400"
            icon={<PanelLeftClose className="h-4 w-4" />}
          />
        )}
      </div>

      {isSidebarCollapsed ? (
        <div className="flex shrink-0 justify-center border-b border-navy-800 py-2">
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Expand sidebar"
            title="Expand sidebar"
            onClick={toggleSidebar}
            className="shrink-0 border border-navy-700/80 bg-navy-800/50 text-slate-300 hover:bg-navy-800 hover:text-white focus-visible:ring-2 focus-visible:ring-cyan-400"
            icon={<PanelLeftOpen className="h-4 w-4" />}
          />
        </div>
      ) : (
        <div className="shrink-0 border-b border-navy-800/80 bg-navy-950/35 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-slate-300">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
            <span className="truncate">{BRAND.organization}</span>
          </div>
        </div>
      )}

      <NavItemList sections={sections} collapsed={isSidebarCollapsed} />

      <SidebarUserFooter collapsed={isSidebarCollapsed} />
    </aside>
  );
}
