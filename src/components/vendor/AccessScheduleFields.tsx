import { Globe } from 'lucide-react';
import { DURATION_OPTIONS } from '../../utils';
import { DateTimeInput, Select } from '../forms';
import { CalculatedAccessSummary } from './CalculatedAccessSummary';

export interface AccessScheduleFieldsProps {
  requestedStart: string;
  durationMinutes: number;
  minStartValue: string;
  timezoneLabel: string;
  calculatedEndDate: Date | null;
  disabled?: boolean;
  startError?: string;
  durationError?: string;
  onStartChange: (value: string) => void;
  onDurationChange: (minutes: number) => void;
}

export function AccessScheduleFields({
  requestedStart,
  durationMinutes,
  minStartValue,
  timezoneLabel,
  calculatedEndDate,
  disabled = false,
  startError,
  durationError,
  onStartChange,
  onDurationChange,
}: AccessScheduleFieldsProps) {
  return (
    <section aria-labelledby="section-schedule" className="gk-card p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="section-schedule" className="text-sm font-semibold text-slate-900">
            Access Schedule
          </h2>
          <p className="text-xs text-slate-500">
            Specify your start window and duration in 15-minute increments.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
          <Globe className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          {timezoneLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DateTimeInput
          label="Start Date and Time"
          required
          min={minStartValue}
          disabled={disabled}
          value={requestedStart}
          error={startError}
          onChange={(event) => onStartChange(event.target.value)}
        />

        <Select
          label="Access Duration"
          required
          disabled={disabled}
          options={DURATION_OPTIONS}
          value={String(durationMinutes)}
          error={durationError}
          onChange={(event) => onDurationChange(Number(event.target.value))}
        />
      </div>

      <CalculatedAccessSummary
        requestedStart={requestedStart}
        durationMinutes={durationMinutes}
        calculatedEndDate={calculatedEndDate}
      />
    </section>
  );
}
