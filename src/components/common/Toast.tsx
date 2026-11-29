import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../../hooks';
import type { ToastItem, ToastTone } from '../../types';
import { cn } from '../../utils';

const TONE_STYLES: Record<
  ToastTone,
  { container: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    container: 'border-sky-200 bg-white',
    iconColor: 'text-sky-600',
    Icon: Info,
  },
  success: {
    container: 'border-emerald-200 bg-white',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-amber-200 bg-white',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  error: {
    container: 'border-red-200 bg-white',
    iconColor: 'text-red-600',
    Icon: XCircle,
  },
};

export interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  const { container, iconColor, Icon } = TONE_STYLES[toast.tone];

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3.5 shadow-elevated transition-all',
        container,
      )}
    >
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
