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
      className={cn(
        'hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:shrink-0 bg-navy-900 text-slate-100 border-r border-navy-800 transition-all duration-200',
        isSidebarCollapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-navy-800 px-4',
          isSidebarCollapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <BrandLogo variant="dark" compact={isSidebarCollapsed} />
        {!isSidebarCollapsed && (
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Collapse sidebar"
            onClick={toggleSidebar}
            icon={<PanelLeftClose className="h-4 w-4" />}
          />
        )}
      </div>

      {isSidebarCollapsed ? (
        <div className="flex justify-center border-b border-navy-800 py-2">
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Expand sidebar"
            onClick={toggleSidebar}
            icon={<PanelLeftOpen className="h-4 w-4" />}
          />
        </div>
      ) : (
        <div className="border-b border-navy-800/80 bg-navy-950/35 px-4 py-2.5">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300">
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
