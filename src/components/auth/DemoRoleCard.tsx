import type { ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { cn } from '../../utils';
import { SecondaryButton } from '../common';

export interface DemoIdentityOption {
  id: string;
  name: string;
  contextLabel: string;
}

export type DemoCardAccent = 'cyan' | 'emerald' | 'blue';

export interface DemoRoleCardProps {
  icon: ReactNode;
  portalTitle: string;
  roleTag: string;
  description: string;
  identities: readonly DemoIdentityOption[];
  selectedIdentityId: string;
  onSelectIdentity: (id: string) => void;
  buttonLabel: string;
  onExplore: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  accent?: DemoCardAccent;
}

const ACCENT_STYLES: Record<
  DemoCardAccent,
  {
    iconBox: string;
    rolePill: string;
    selectedRow: string;
    checkBadge: string;
    button: string;
  }
> = {
  cyan: {
    iconBox: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
    rolePill: 'bg-sky-50 text-sky-700',
    selectedRow: 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/30',
    checkBadge: 'bg-sky-600 text-white',
    button: 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700',
  },
  emerald: {
    iconBox: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
    rolePill: 'bg-emerald-50 text-emerald-700',
    selectedRow: 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30',
    checkBadge: 'bg-emerald-600 text-white',
    button: 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700',
  },
  blue: {
    iconBox: 'bg-navy-900 text-cyan-300 ring-1 ring-inset ring-navy-700',
    rolePill: 'bg-slate-100 text-slate-700',
    selectedRow: 'border-navy-700 bg-slate-50 ring-1 ring-navy-700/20',
    checkBadge: 'bg-navy-900 text-cyan-300',
    button: 'border-navy-900 bg-navy-900 text-white hover:bg-navy-800',
  },
};

export function DemoRoleCard({
  icon,
  portalTitle,
  roleTag,
  description,
  identities,
  selectedIdentityId,
  onSelectIdentity,
  buttonLabel,
  onExplore,
  isLoading = false,
  disabled = false,
  accent = 'cyan',
}: DemoRoleCardProps) {
  const styles = ACCENT_STYLES[accent];
  const hasMultipleIdentities = identities.length > 1;

  return (
    <article className="gk-card flex flex-col justify-between p-5 transition-all duration-150 hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              styles.iconBox,
            )}
          >
            {icon}
          </div>
          <span
            className={cn(
              'rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider',
              styles.rolePill,
            )}
          >
            {roleTag}
          </span>
        </div>

        <h3 className="mt-4 text-base font-semibold text-slate-900">{portalTitle}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{description}</p>

        <div className="mt-4 space-y-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {hasMultipleIdentities ? 'Select Demo Identity' : 'Demo Identity'}
          </p>

          <div
            role={hasMultipleIdentities ? 'radiogroup' : undefined}
            aria-label={`${portalTitle} demo identity`}
            className="space-y-2"
          >
            {identities.map((identity) => {
              const isSelected = identity.id === selectedIdentityId;
              return (
                <button
                  key={identity.id}
                  type="button"
                  role={hasMultipleIdentities ? 'radio' : undefined}
                  aria-checked={hasMultipleIdentities ? isSelected : undefined}
                  onClick={() => onSelectIdentity(identity.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
                    isSelected
                      ? styles.selectedRow
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{identity.name}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {identity.contextLabel}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] transition-colors',
                      isSelected
                        ? styles.checkBadge
                        : 'border border-slate-300 bg-white text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 pt-2">
        <SecondaryButton
          fullWidth
          isLoading={isLoading}
          disabled={disabled}
          onClick={onExplore}
          rightIcon={<ArrowRight className="h-4 w-4" />}
          className={cn('border shadow-sm', styles.button)}
        >
          {isLoading ? 'Connecting...' : buttonLabel}
        </SecondaryButton>
      </div>
    </article>
  );
}
