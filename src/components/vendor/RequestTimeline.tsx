import { Ban, CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import type { AccessRequest } from '../../types';
import { cn, formatDateTime, getApprovalProgressText } from '../../utils';

export interface RequestTimelineProps {
  request: AccessRequest;
}

type StepTone = 'done' | 'active' | 'pending' | 'rejected' | 'cancelled';

interface TimelineStage {
  id: string;
  title: string;
  subtitle: string;
  timestamp?: string;
  note?: string;
  tone: StepTone;
}

const TONE_BADGE_CLASSES: Record<StepTone, string> = {
  done: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
  active: 'bg-amber-50 text-amber-600 ring-amber-300',
  pending: 'bg-slate-100 text-slate-500 ring-slate-200',
  rejected: 'bg-red-50 text-red-600 ring-red-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-300',
};

function StageIcon({ tone }: { tone: StepTone }) {
  if (tone === 'done') return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (tone === 'rejected') return <XCircle className="h-4 w-4" aria-hidden="true" />;
  if (tone === 'cancelled') return <Ban className="h-4 w-4" aria-hidden="true" />;
  if (tone === 'active') return <ShieldCheck className="h-4 w-4" aria-hidden="true" />;
  return <Clock className="h-4 w-4" aria-hidden="true" />;
}

export function RequestTimeline({ request }: RequestTimelineProps) {
  const isHighRisk = request.requiredApprovals === 2;
  const firstApproval = request.approvals[0];
  const secondApproval = request.approvals[1];
  const isFullyApproved =
    request.status === 'approved' && request.approvals.length >= request.requiredApprovals;

  const stages: TimelineStage[] = [
    {
      id: 'submitted',
      title: '1. Request Submitted',
      subtitle: `Submitted by ${request.vendorName} (${request.vendorOrganization})`,
      timestamp: formatDateTime(request.createdAt),
      tone: 'done',
    },
  ];

  // Stage 2: First / Single Supervisor Review
  if (firstApproval) {
    stages.push({
      id: 'review-1',
      title: isHighRisk ? '2. First Supervisor Review' : '2. Supervisor Review',
      subtitle: `Approved by ${firstApproval.supervisorName}${firstApproval.shift ? ` (${firstApproval.shift})` : ''}`,
      timestamp: firstApproval.approvedAt ? formatDateTime(firstApproval.approvedAt) : undefined,
      note: firstApproval.note,
      tone: 'done',
    });
  } else if (request.status === 'rejected') {
    stages.push({
      id: 'review-1',
      title: isHighRisk ? '2. First Supervisor Review' : '2. Supervisor Review',
      subtitle: request.rejectedBy
        ? `Rejected by ${request.rejectedBy}`
        : 'Rejected during supervisor review',
      timestamp: request.rejectedAt ? formatDateTime(request.rejectedAt) : undefined,
      note: request.rejectionReason,
      tone: 'rejected',
    });
  } else if (request.status === 'cancelled') {
    stages.push({
      id: 'review-1',
      title: isHighRisk ? '2. First Supervisor Review' : '2. Supervisor Review',
      subtitle: 'Closed — request was cancelled prior to approval.',
      tone: 'cancelled',
    });
  } else {
    stages.push({
      id: 'review-1',
      title: isHighRisk ? '2. First Supervisor Review' : '2. Supervisor Review',
      subtitle: 'Waiting for supervisor review (no approval recorded yet).',
      tone: 'active',
    });
  }

  // Stage 3: Second Supervisor Review (High-Risk Assets Only)
  if (isHighRisk) {
    if (secondApproval) {
      stages.push({
        id: 'review-2',
        title: '3. Second Supervisor Review',
        subtitle: `Approved by ${secondApproval.supervisorName}${secondApproval.shift ? ` (${secondApproval.shift})` : ''}`,
        timestamp: secondApproval.approvedAt
          ? formatDateTime(secondApproval.approvedAt)
          : undefined,
        note: secondApproval.note,
        tone: 'done',
      });
    } else if (request.status === 'rejected') {
      stages.push({
        id: 'review-2',
        title: '3. Second Supervisor Review',
        subtitle: 'Not reached — request was rejected.',
        tone: 'pending',
      });
    } else if (request.status === 'cancelled') {
      stages.push({
        id: 'review-2',
        title: '3. Second Supervisor Review',
        subtitle: 'Not reached — request was cancelled.',
        tone: 'pending',
      });
    } else if (firstApproval) {
      stages.push({
        id: 'review-2',
        title: '3. Second Supervisor Review',
        subtitle: 'Waiting for second independent supervisor approval.',
        tone: 'active',
      });
    } else {
      stages.push({
        id: 'review-2',
        title: '3. Second Supervisor Review',
        subtitle: 'Pending completion of first supervisor approval.',
        tone: 'pending',
      });
    }
  }

  // Final Stage: Outcome
  const finalStepNumber = isHighRisk ? 4 : 3;
  if (isFullyApproved) {
    stages.push({
      id: 'outcome',
      title: `${finalStepNumber}. Approved`,
      subtitle: `All required approvals completed (${getApprovalProgressText(request)}).`,
      tone: 'done',
    });
  } else if (request.status === 'rejected') {
    stages.push({
      id: 'outcome',
      title: `${finalStepNumber}. Rejected`,
      subtitle: request.rejectionReason
        ? `Rejection reason: ${request.rejectionReason}`
        : 'Request was rejected. No access grant was issued.',
      timestamp: request.rejectedAt ? formatDateTime(request.rejectedAt) : undefined,
      tone: 'rejected',
    });
  } else if (request.status === 'cancelled') {
    stages.push({
      id: 'outcome',
      title: `${finalStepNumber}. Cancelled`,
      subtitle: 'Request cancelled. No access grant was issued.',
      timestamp: request.cancelledAt ? formatDateTime(request.cancelledAt) : undefined,
      tone: 'cancelled',
    });
  } else {
    stages.push({
      id: 'outcome',
      title: `${finalStepNumber}. Final Decision`,
      subtitle: 'Pending required supervisor approvals. Access is not granted yet.',
      tone: 'pending',
    });
  }

  return (
    <ol className="space-y-3" aria-label="Request lifecycle timeline">
      {stages.map((stage, index) => {
        const isLast = index === stages.length - 1;
        return (
          <li key={stage.id} className="relative flex items-start gap-3">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-3.5 top-7 h-[calc(100%-0.5rem)] w-px bg-slate-200"
              />
            )}
            <div
              className={cn(
                'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
                TONE_BADGE_CLASSES[stage.tone],
              )}
            >
              <StageIcon tone={stage.tone} />
            </div>

            <div className="min-w-0 flex-1 rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{stage.title}</p>
                {stage.timestamp && (
                  <span className="font-mono text-[11px] text-slate-500">{stage.timestamp}</span>
                )}
              </div>
              <p className="mt-1 text-slate-600">{stage.subtitle}</p>
              {stage.note && stage.tone !== 'rejected' && (
                <p className="mt-1.5 rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                  {stage.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
