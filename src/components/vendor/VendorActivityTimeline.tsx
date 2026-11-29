import { useMemo } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  FilePlus2,
  History,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import type { AccessRequest, AuditLogEntry, EnrichedAccessGrant } from '../../types';
import { getMockAssetById } from '../../services';
import { cn, formatDateTime } from '../../utils';

export interface VendorActivityTimelineProps {
  vendorId: string;
  requests: readonly AccessRequest[];
  grants: readonly EnrichedAccessGrant[];
  auditLogs: readonly AuditLogEntry[];
  nowMs: number;
}

type ActivityKind =
  | 'submitted'
  | 'approval_1'
  | 'approval_2'
  | 'rejected'
  | 'activated'
  | 'expired'
  | 'revoked'
  | 'refused';

interface VendorActivityItem {
  id: string;
  timestamp: string;
  kind: ActivityKind;
  title: string;
  description: string;
  referenceId: string;
}

const KIND_STYLES: Record<ActivityKind, string> = {
  submitted: 'bg-sky-50 text-sky-700 ring-sky-200',
  approval_1: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  approval_2: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  activated: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  expired: 'bg-slate-100 text-slate-600 ring-slate-200',
  revoked: 'bg-red-50 text-red-700 ring-red-200',
  refused: 'bg-amber-50 text-amber-700 ring-amber-200',
};

function ActivityIcon({ kind }: { kind: ActivityKind }) {
  switch (kind) {
    case 'submitted':
      return <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'approval_1':
    case 'approval_2':
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'rejected':
    case 'refused':
      return <XCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'activated':
      return <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'revoked':
      return <Ban className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'expired':
    default:
      return <History className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function VendorActivityTimeline({
  vendorId,
  requests,
  grants,
  auditLogs,
  nowMs,
}: VendorActivityTimelineProps) {
  const items = useMemo<VendorActivityItem[]>(() => {
    if (!vendorId) return [];
    const events: VendorActivityItem[] = [];
    const seenKeys = new Set<string>();

    const pushUnique = (item: VendorActivityItem, dedupeKey: string) => {
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);
      events.push(item);
    };

    for (const req of requests) {
      if (req.vendorId !== vendorId) continue;
      const asset = getMockAssetById(req.assetId);
      const assetLabel = asset ? `${asset.code} (${asset.name})` : req.assetId;

      pushUnique(
        {
          id: `req-sub-${req.id}`,
          timestamp: req.createdAt,
          kind: 'submitted',
          title: 'Access request submitted',
          description: `Requested ${assetLabel} access.`,
          referenceId: req.id,
        },
        `submitted:${req.id}`,
      );

      req.approvals.forEach((approval, index) => {
        const isSecond = req.requiredApprovals === 2 && index === 1;
        pushUnique(
          {
            id: `req-app-${req.id}-${index}`,
            timestamp: approval.approvedAt,
            kind: isSecond ? 'approval_2' : 'approval_1',
            title: isSecond
              ? 'Second supervisor approval received'
              : 'Supervisor approval received',
            description: `${approval.supervisorName}${approval.shift ? ` (${approval.shift})` : ''} approved ${assetLabel}.`,
            referenceId: req.id,
          },
          `approval:${req.id}:${approval.supervisorId}`,
        );
      });

      if (req.status === 'rejected' && req.rejectedAt) {
        pushUnique(
          {
            id: `req-rej-${req.id}`,
            timestamp: req.rejectedAt,
            kind: 'rejected',
            title: 'Access request rejected',
            description: `${req.rejectedBy ?? 'Supervisor'} denied access for ${assetLabel}.`,
            referenceId: req.id,
          },
          `rejected:${req.id}`,
        );
      }
    }

    for (const grant of grants) {
      if (grant.vendorId !== vendorId) continue;
      const startMs = Date.parse(grant.startsAt);
      if (!Number.isNaN(startMs) && startMs <= nowMs) {
        pushUnique(
          {
            id: `grn-act-${grant.id}`,
            timestamp: grant.startsAt,
            kind: 'activated',
            title: 'Access grant activated',
            description: `Authorized window opened for ${grant.assetCode} (${grant.assetName}).`,
            referenceId: grant.id,
          },
          `activated:${grant.id}`,
        );
      }

      if (grant.computedStatus === 'expired') {
        pushUnique(
          {
            id: `grn-exp-${grant.id}`,
            timestamp: grant.expiresAt,
            kind: 'expired',
            title: 'Access grant expired',
            description: `Authorized window closed for ${grant.assetCode} (${grant.assetName}).`,
            referenceId: grant.id,
          },
          `expired:${grant.id}`,
        );
      }

      if (grant.computedStatus === 'revoked' && grant.revokedAt) {
        pushUnique(
          {
            id: `grn-rev-${grant.id}`,
            timestamp: grant.revokedAt,
            kind: 'revoked',
            title: 'Access grant revoked',
            description: `${grant.revokedBy ?? 'Supervisor'} revoked ${grant.assetCode} (${grant.assetName}).`,
            referenceId: grant.id,
          },
          `revoked:${grant.id}`,
        );
      }
    }

    // Surface vendor-owned refused actions from audit logs without duplicating request/grant lifecycle items.
    for (const log of auditLogs) {
      if (log.actorId !== vendorId) continue;
      if (
        log.action === 'request_rejected_duplicate_grant' ||
        log.action === 'request_rejected_validation'
      ) {
        pushUnique(
          {
            id: `aud-${log.id}`,
            timestamp: log.timestamp,
            kind: 'refused',
            title:
              log.action === 'request_rejected_duplicate_grant'
                ? 'Duplicate grant request blocked (R6)'
                : 'Request validation refused (R1)',
            description: log.reason ?? log.summary,
            referenceId: log.targetId,
          },
          `audit:${log.id}`,
        );
      }
    }

    return events
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 8);
  }, [auditLogs, grants, nowMs, requests, vendorId]);

  return (
    <section aria-labelledby="vendor-activity-heading" className="gk-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="vendor-activity-heading" className="text-base font-semibold text-slate-900">
            Recent Activity
          </h2>
          <p className="text-xs text-slate-500">
            Verified access lifecycle events for your vendor account.
          </p>
        </div>
        <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-4 text-center text-xs text-slate-500">
          No access activity recorded yet for your account.
        </p>
      ) : (
        <ol className="space-y-3">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={item.id} className="relative flex items-start gap-3">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3.5 top-7 h-[calc(100%-0.25rem)] w-px bg-slate-200"
                  />
                )}
                <div
                  className={cn(
                    'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
                    KIND_STYLES[item.kind],
                  )}
                >
                  <ActivityIcon kind={item.kind} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5 pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {item.referenceId}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>
                  <p className="font-mono text-[10px] text-slate-400">
                    {formatDateTime(item.timestamp)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
