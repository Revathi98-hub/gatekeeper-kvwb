import { NavLink, useLocation } from 'react-router-dom';
import { findNavMatchByPath } from '../../data';
import type { NavSection } from '../../types';
import { cn } from '../../utils';

export interface NavItemListProps {
  sections: readonly NavSection[];
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavItemList({
  sections,
  collapsed = false,
  onNavigate,
}: NavItemListProps) {
  const { pathname } = useLocation();
  const activeMatch = findNavMatchByPath(pathname);

  return (
    <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {sections.map((section) => (
        <div key={section.id} className="space-y-1.5">
          {!collapsed && (
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section.title}
            </p>
          )}
          <ul className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeMatch?.item.id === item.id;

              return (
                <li key={item.id}>
                  <NavLink
                    to={item.path}
                    end
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                      collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-sky-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-400/25'
                        : 'text-slate-300 hover:bg-navy-800 hover:text-white',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.badgeText && (
                      <span className="ml-auto rounded bg-navy-700 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        {item.badgeText}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
