import { CalendarClock, Clock } from 'lucide-react';
import { formatDateTime } from '../../utils';

export interface CalculatedAccessSummaryProps {
  requestedStart: string;
  durationMinutes: number;
  calculatedEndDate: Date | null;
}

export function CalculatedAccessSummary({
  requestedStart,
  durationMinutes,
  calculatedEndDate,
}: CalculatedAccessSummaryProps) {
  const startIsValid = Boolean(requestedStart) && !Number.isNaN(Date.parse(requestedStart));

  return (
    <div className="rounded-lg border border-sky-200/80 bg-sky-50/60 px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-900">
          <CalendarClock className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>Access Window:</span>
        </span>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
          <span>
            <strong className="font-medium text-slate-500">Start:</strong>{' '}
            <span className="font-mono font-semibold text-slate-900">
              {startIsValid ? formatDateTime(new Date(requestedStart).toISOString()) : 'Select start'}
            </span>
          </span>

          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
            <strong className="font-medium text-slate-500">Duration:</strong>{' '}
            <span className="font-mono font-semibold text-slate-900">
              {durationMinutes} minutes
            </span>
          </span>

          <span>
            <strong className="font-medium text-slate-500">Expected End:</strong>{' '}
            <span className="font-mono font-semibold text-sky-800">
              {calculatedEndDate
                ? formatDateTime(calculatedEndDate.toISOString())
                : 'Pending start time'}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
