import { useEffect } from 'react';
import { Building2, X } from 'lucide-react';
import { getNavigationForRole } from '../../data';
import { useAuth, useLayout } from '../../hooks';
import { BRAND } from '../../utils';
import { BrandLogo, IconButton } from '../common';
import { NavItemList } from './NavItemList';
import { SidebarUserFooter } from './SidebarUserFooter';

export function MobileNavDrawer() {
  const { currentUser } = useAuth();
  const { isMobileNavOpen, closeMobileNav } = useLayout();
  const sections = getNavigationForRole(currentUser?.role);

  useEffect(() => {
    if (!isMobileNavOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMobileNav();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMobileNavOpen, closeMobileNav]);

  if (!isMobileNavOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-navy-950/65 backdrop-blur-[1px]"
        onClick={closeMobileNav}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-hidden bg-navy-900 text-slate-100 shadow-elevated">
        <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-navy-800 px-3.5 py-2.5">
          <BrandLogo variant="dark" className="flex-1" />
          <IconButton
            variant="dark"
            size="sm"
            aria-label="Close navigation menu"
            onClick={closeMobileNav}
            className="shrink-0"
            icon={<X className="h-4 w-4" />}
          />
        </div>

        <div className="shrink-0 border-b border-navy-800/80 bg-navy-950/35 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-slate-300">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
            <span className="truncate">{BRAND.organization}</span>
          </div>
        </div>

        <NavItemList sections={sections} onNavigate={closeMobileNav} />

        <SidebarUserFooter />
      </aside>
    </div>
  );
}
