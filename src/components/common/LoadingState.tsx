import { Loader2 } from 'lucide-react';
import { cn } from '../../utils';

export interface LoadingStateProps {
  label?: string;
  variant?: 'inline' | 'panel' | 'fullscreen';
  className?: string;
}

export function LoadingState({
  label = 'Loading operational data...',
  variant = 'panel',
  className,
}: LoadingStateProps) {
  if (variant === 'inline') {
    return (
      <div
        role="status"
        className={cn('inline-flex items-center gap-2 text-sm text-slate-600', className)}
      >
        <Loader2 className="h-4 w-4 animate-spin text-sky-600" aria-hidden="true" />
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center',
        variant === 'fullscreen'
          ? 'min-h-screen bg-workspace px-4'
          : 'gk-card px-6 py-12',
        className,
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-sky-600" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}
