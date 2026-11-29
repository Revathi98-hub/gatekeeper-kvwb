import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils';
import { BUTTON_BASE_CLASS, type ButtonSize } from './buttonStyles';

export type IconButtonVariant = 'ghost' | 'outline' | 'dark';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  'aria-label': string;
  variant?: IconButtonVariant;
  size?: ButtonSize;
}

const SIZE_MAP: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-10 w-10',
};

const VARIANT_MAP: Record<IconButtonVariant, string> = {
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  outline:
    'border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-slate-900',
  dark: 'text-slate-300 hover:bg-navy-800 hover:text-white focus-visible:ring-offset-navy-900',
};

export function IconButton({
  icon,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(BUTTON_BASE_CLASS, SIZE_MAP[size], VARIANT_MAP[variant], className)}
      {...props}
    >
      {icon}
    </button>
  );
}
