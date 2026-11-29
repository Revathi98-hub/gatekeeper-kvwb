import { BRAND, cn } from '../../utils';

export interface BrandLogoProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = 'dark',
  compact = false,
  showTagline = false,
  className,
}: BrandLogoProps) {
  const isDarkSurface = variant === 'dark';

  return (
    <div className={cn('flex min-w-0 items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
          isDarkSurface
            ? 'border-cyan-500/30 bg-navy-800 text-cyan-400'
            : 'border-slate-200 bg-navy-900 text-cyan-400',
        )}
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2.75L20 5.95V11.8C20 16.95 16.55 21.35 12 22.75C7.45 21.35 4 16.95 4 11.8V5.95L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <rect
            x="8.75"
            y="10.75"
            width="6.5"
            height="5.25"
            rx="1.25"
            stroke={isDarkSurface ? '#F8FAFC' : '#E2E8F0'}
            strokeWidth="1.5"
          />
          <path
            d="M10.25 10.75V9.25C10.25 8.2835 11.0335 7.5 12 7.5C12.9665 7.5 13.75 8.2835 13.75 9.25V10.75"
            stroke={isDarkSurface ? '#F8FAFC' : '#E2E8F0'}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="12" cy="13.35" r="0.85" fill="currentColor" />
        </svg>
      </div>

      {!compact && (
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={cn(
                'truncate text-[13px] font-bold tracking-[0.11em]',
                isDarkSurface ? 'text-white' : 'text-navy-900',
              )}
            >
              {BRAND.appName}
            </span>
            <span
              className={cn(
                'shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider',
                isDarkSurface
                  ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-400/25'
                  : 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
              )}
            >
              {BRAND.organizationShort}
            </span>
          </div>
          {showTagline ? (
            <span
              className={cn(
                'mt-0.5 text-xs leading-snug',
                isDarkSurface ? 'text-slate-300' : 'text-slate-500',
              )}
            >
              {BRAND.tagline}
            </span>
          ) : (
            <span
              className={cn(
                'mt-0.5 text-[10.5px] font-medium leading-[1.25]',
                isDarkSurface ? 'text-slate-400' : 'text-slate-500',
              )}
            >
              {BRAND.description}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
