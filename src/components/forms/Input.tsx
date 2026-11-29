import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../utils';
import {
  CONTROL_BASE_CLASS,
  CONTROL_ERROR_BORDER,
  CONTROL_NORMAL_BORDER,
  FormField,
} from './FormField';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
  containerClassName?: string;
}

export function Input({
  id,
  label,
  hint,
  error,
  leftIcon,
  rightElement,
  required,
  containerClassName,
  className,
  ...props
}: InputProps) {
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
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            {leftIcon}
          </span>
        )}
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            CONTROL_BASE_CLASS,
            error ? CONTROL_ERROR_BORDER : CONTROL_NORMAL_BORDER,
            'h-10 px-3',
            Boolean(leftIcon) && 'pl-9',
            Boolean(rightElement) && 'pr-10',
            className,
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute inset-y-0 right-2.5 flex items-center">{rightElement}</span>
        )}
      </div>
    </FormField>
  );
}
