import { Ban, CheckCircle2, Clock, KeyRound, PlayCircle } from 'lucide-react';
import type { AccessRequest, EnrichedAccessGrant } from '../../types';
import { cn, formatDateTime } from '../../utils';

export interface GrantTimelineProps {
  grant: EnrichedAccessGrant;
  linkedRequest?: AccessRequest;
}

type StageTone = 'done' | 'active' | 'pending' | 'revoked';

interface GrantStage {
  id: string;
  title: string;
  subtitle: string;
  timestamp?: string;
  note?: string;
  tone: StageTone;
}

const STAGE_BADGE_CLASSES: Record<StageTone, string> = {
  done: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
  active: 'bg-sky-50 text-sky-600 ring-sky-200',
  pending: 'bg-slate-100 text-slate-500 ring-slate-200',
  revoked: 'bg-red-50 text-red-600 ring-red-200',
};

function StageIcon({ id, tone }: { id: string; tone: StageTone }) {
  if (tone === 'revoked') return <Ban className="h-4 w-4" aria-hidden="true" />;
  if (tone === 'done') return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (id === 'issued') return <KeyRound className="h-4 w-4" aria-hidden="true" />;
  if (id === 'started' && tone === 'active') {
    return <PlayCircle className="h-4 w-4" aria-hidden="true" />;
  }
  return <Clock className="h-4 w-4" aria-hidden="true" />;
}

export function GrantTimeline({ grant, linkedRequest }: GrantTimelineProps) {
  const approvalRecords = linkedRequest?.approvals ?? [];
  const startMs = Date.parse(grant.startsAt);
  const nowMs = Date.now();
  const hasStarted = !Number.isNaN(startMs) && nowMs >= startMs;

  const stages: GrantStage[] = [
    {
      id: 'requested',
      title: '1. Access Requested',
      subtitle: linkedRequest
        ? `Request ${linkedRequest.id} submitted by ${linkedRequest.vendorName} (${linkedRequest.vendorOrganization})`
        : `Linked to Request ${grant.requestId}`,
      timestamp: linkedRequest ? formatDateTime(linkedRequest.createdAt) : undefined,
      tone: 'done',
    },
    {
      id: 'approved',
      title: '2. Supervisor Approval Completed',
      subtitle:
        approvalRecords.length > 0
          ? approvalRecords
              .map(
                (item) =>
                  `${item.supervisorName}${item.shift ? ` (${item.shift})` : ''}`,
              )
              .join(' & ')
          : `Authorized by ${grant.approvedBy.join(' & ')}`,
      timestamp:
        approvalRecords.length > 0
          ? formatDateTime(approvalRecords[approvalRecords.length - 1].approvedAt)
          : undefined,
      tone: 'done',
    },
    {
      id: 'issued',
      title: '3. Grant Issued',
      subtitle: `Grant ${grant.id} issued for ${grant.assetCode} (${grant.assetName})`,
      timestamp: formatDateTime(grant.createdAt),
      tone: 'done',
    },
    {
      id: 'started',
      title: '4. Access Started',
      subtitle:
        grant.computedStatus === 'scheduled'
          ? `Scheduled to begin at ${formatDateTime(grant.startsAt)}`
          : hasStarted
            ? `Approved access window opened`
            : `Start time recorded`,
      timestamp: formatDateTime(grant.startsAt),
      tone:
        grant.computedStatus === 'scheduled'
          ? 'pending'
          : grant.computedStatus === 'active'
            ? 'active'
            : 'done',
    },
  ];

  if (grant.computedStatus === 'revoked') {
    stages.push({
      id: 'outcome',
      title: '5. Access Revoked',
      subtitle: grant.revokedBy
        ? `Revoked by ${grant.revokedBy} prior to natural expiry`
        : 'Grant revoked by plant operations',
      timestamp: grant.revokedAt ? formatDateTime(grant.revokedAt) : undefined,
      note: grant.revocationReason,
      tone: 'revoked',
    });
  } else if (grant.computedStatus === 'expired') {
    stages.push({
      id: 'outcome',
      title: '5. Access Expired',
      subtitle: 'Approved access window elapsed',
      timestamp: formatDateTime(grant.expiresAt),
      tone: 'done',
    });
  } else {
    stages.push({
      id: 'outcome',
      title: '5. Scheduled Expiry',
      subtitle:
        grant.computedStatus === 'active'
          ? `Active window (${grant.remainingLabel})`
          : 'Access expires automatically at window end',
      timestamp: formatDateTime(grant.expiresAt),
      tone: grant.computedStatus === 'active' ? 'active' : 'pending',
    });
  }

  return (
    <ol className="space-y-3" aria-label="Grant lifecycle timeline">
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
                STAGE_BADGE_CLASSES[stage.tone],
              )}
            >
              <StageIcon id={stage.id} tone={stage.tone} />
            </div>

            <div className="min-w-0 flex-1 rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{stage.title}</p>
                {stage.timestamp && (
                  <span className="font-mono text-[11px] text-slate-500">{stage.timestamp}</span>
                )}
              </div>
              <p className="mt-1 text-slate-600">{stage.subtitle}</p>
              {stage.note && (
                <p className="mt-1.5 rounded bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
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
