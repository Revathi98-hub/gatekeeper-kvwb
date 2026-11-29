import { useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils';
import {
  CONTROL_BASE_CLASS,
  CONTROL_ERROR_BORDER,
  CONTROL_NORMAL_BORDER,
  FormField,
} from './FormField';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export function Textarea({
  id,
  label,
  hint,
  error,
  required,
  rows = 4,
  containerClassName,
  className,
  ...props
}: TextareaProps) {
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
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          CONTROL_BASE_CLASS,
          error ? CONTROL_ERROR_BORDER : CONTROL_NORMAL_BORDER,
          'px-3 py-2.5 leading-relaxed',
          className,
        )}
        {...props}
      />
    </FormField>
  );
}
