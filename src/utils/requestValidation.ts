import { MOCK_ASSETS } from '../data/assets';
import type { CreateAccessRequestInput, IndustrialAsset, SelectOption } from '../types';

export const REASON_MIN_LENGTH = 20;
export const REASON_MAX_LENGTH = 500;
export const MIN_DURATION_MINUTES = 15;
export const MAX_DURATION_MINUTES = 240;
export const DURATION_STEP_MINUTES = 15;

export const DURATION_OPTIONS: readonly SelectOption[] = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes (1 hr)' },
  { value: '90', label: '90 minutes (1.5 hrs)' },
  { value: '120', label: '120 minutes (2 hrs)' },
  { value: '180', label: '180 minutes (3 hrs)' },
  { value: '240', label: '240 minutes (4 hrs)' },
];

export interface RequestFieldErrors {
  assetId?: string;
  purpose?: string;
  requestedStart?: string;
  durationMinutes?: string;
}

export interface RequestValidationResult {
  valid: boolean;
  errors: RequestFieldErrors;
  asset?: IndustrialAsset;
  trimmedPurpose: string;
  startIso?: string;
  endIso?: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatLocalDateTimeInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getDefaultStartInputValue(leadMinutes: number = 15): string {
  const now = new Date();
  const target = new Date(now.getTime() + leadMinutes * 60_000);
  const remainder = target.getMinutes() % 5;
  if (remainder !== 0) {
    target.setMinutes(target.getMinutes() + (5 - remainder));
  }
  target.setSeconds(0, 0);
  return formatLocalDateTimeInputValue(target);
}

export function getLocalTimezoneLabel(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
    const offsetMinutes = -new Date().getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absMinutes = Math.abs(offsetMinutes);
    const hours = pad2(Math.floor(absMinutes / 60));
    const mins = pad2(absMinutes % 60);
    return `${tz} (UTC${sign}${hours}:${mins})`;
  } catch {
    return 'Browser Local Time';
  }
}

export function calculateEndTimeDate(
  startInputValue: string,
  durationMinutes: number,
): Date | null {
  if (!startInputValue || !Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return null;
  }
  const start = new Date(startInputValue);
  if (Number.isNaN(start.getTime())) {
    return null;
  }
  return new Date(start.getTime() + durationMinutes * 60_000);
}

export function validateAccessRequestInput(
  input: CreateAccessRequestInput,
  nowMs: number = Date.now(),
): RequestValidationResult {
  const errors: RequestFieldErrors = {};
  const trimmedPurpose = input.purpose.trim();

  const matchedAsset = MOCK_ASSETS.find((asset) => asset.id === input.assetId);
  if (!input.assetId || !matchedAsset) {
    errors.assetId = 'Select exactly one plant asset for this access request.';
  }

  if (!trimmedPurpose) {
    errors.purpose = 'Reason for request is required.';
  } else if (trimmedPurpose.length < REASON_MIN_LENGTH) {
    errors.purpose = `Reason must be at least ${REASON_MIN_LENGTH} characters (currently ${trimmedPurpose.length}).`;
  } else if (trimmedPurpose.length > REASON_MAX_LENGTH) {
    errors.purpose = `Reason must not exceed ${REASON_MAX_LENGTH} characters.`;
  }

  const parsedStart = new Date(input.requestedStart);
  const startMs = parsedStart.getTime();
  if (!input.requestedStart || Number.isNaN(startMs)) {
    errors.requestedStart = 'Select a valid start date and time.';
  } else if (startMs < nowMs) {
    errors.requestedStart = 'Start date and time cannot be in the past.';
  }

  const duration = Number(input.durationMinutes);
  if (
    !Number.isInteger(duration) ||
    duration < MIN_DURATION_MINUTES ||
    duration > MAX_DURATION_MINUTES
  ) {
    errors.durationMinutes = `Duration must be between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes.`;
  } else if (duration % DURATION_STEP_MINUTES !== 0) {
    errors.durationMinutes = `Duration must be in ${DURATION_STEP_MINUTES}-minute increments.`;
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors || !matchedAsset || Number.isNaN(startMs)) {
    return {
      valid: false,
      errors,
      asset: matchedAsset,
      trimmedPurpose,
    };
  }

  const endMs = startMs + duration * 60_000;
  return {
    valid: true,
    errors: {},
    asset: matchedAsset,
    trimmedPurpose,
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
  };
}
