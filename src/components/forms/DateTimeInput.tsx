import { useId, type InputHTMLAttributes } from 'react';
import { CalendarClock } from 'lucide-react';
import { cn } from '../../utils';
import {
  CONTROL_BASE_CLASS,
  CONTROL_ERROR_BORDER,
  CONTROL_NORMAL_BORDER,
  FormField,
} from './FormField';

export interface DateTimeInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  hint?: string;
  error?: string;
  mode?: 'datetime-local' | 'date' | 'time';
  containerClassName?: string;
}

export function DateTimeInput({
  id,
  label,
  hint,
  error,
  required,
  mode = 'datetime-local',
  containerClassName,
  className,
  ...props
}: DateTimeInputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField
      id={fieldId}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
        </span>
        <input
          id={fieldId}
          type={mode}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            CONTROL_BASE_CLASS,
            error ? CONTROL_ERROR_BORDER : CONTROL_NORMAL_BORDER,
            'h-10 pl-9 pr-3 font-mono text-xs sm:text-sm',
            className,
          )}
          {...props}
        />
      </div>
    </FormField>
  );
}
