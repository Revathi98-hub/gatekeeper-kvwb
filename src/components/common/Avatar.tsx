import { cn, getInitials } from '../../utils';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: AvatarSize;
  tone?: 'navy' | 'cyan' | 'slate';
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

const TONE_CLASSES: Record<NonNullable<AvatarProps['tone']>, string> = {
  navy: 'bg-navy-800 text-cyan-300 ring-1 ring-inset ring-cyan-500/30',
  cyan: 'bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-200',
  slate: 'bg-slate-200 text-slate-700',
};

export function Avatar({
  name,
  src,
  size = 'md',
  tone = 'navy',
  className,
}: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover', SIZE_CLASSES[size], className)}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight select-none',
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
