import { REASON_MAX_LENGTH, REASON_MIN_LENGTH, cn } from '../../utils';
import { Textarea } from '../forms';

export interface AccessReasonFieldProps {
  value: string;
  trimmedLength: number;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export function AccessReasonField({
  value,
  trimmedLength,
  disabled = false,
  error,
  onChange,
}: AccessReasonFieldProps) {
  return (
    <section aria-labelledby="section-reason" className="gk-card p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="section-reason" className="text-sm font-semibold text-slate-900">
            Reason for Access
          </h2>
          <p className="text-xs text-slate-500">
            Describe the maintenance task or technical work you intend to perform.
          </p>
        </div>
        <span
          className={cn(
            'font-mono text-xs font-semibold',
            trimmedLength > REASON_MAX_LENGTH
              ? 'text-red-600'
              : trimmedLength >= REASON_MIN_LENGTH
                ? 'text-emerald-700'
                : 'text-slate-500',
          )}
        >
          {trimmedLength} / {REASON_MAX_LENGTH}
        </span>
      </div>

      <Textarea
        label="Maintenance Justification"
        required
        rows={3}
        maxLength={REASON_MAX_LENGTH + 50}
        disabled={disabled}
        value={value}
        error={error}
        placeholder="Explain why you need temporary access to this asset and what work you intend to perform."
        onChange={(event) => onChange(event.target.value)}
      />

      <p className="text-[11px] text-slate-500">
        Minimum {REASON_MIN_LENGTH} characters, maximum {REASON_MAX_LENGTH} characters (trimmed).
      </p>
    </section>
  );
}
