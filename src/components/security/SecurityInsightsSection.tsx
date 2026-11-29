import { Cpu, Radar, ShieldAlert, Users } from 'lucide-react';
import type { SecurityAlert, SecurityInsights } from '../../types';
import { formatDateTime } from '../../utils';
import { EmptyState, RiskBadge } from '../common';
import { SecurityRiskBadge } from './SecurityBadges';

export interface SecurityInsightsSectionProps {
  insights: SecurityInsights;
  onSelectAlert: (alert: SecurityAlert) => void;
}

export function SecurityInsightsSection({
  insights,
  onSelectAlert,
}: SecurityInsightsSectionProps) {
  return (
    <section aria-labelledby="risk-insights-heading" className="space-y-4">
      <div>
        <h2 id="risk-insights-heading" className="text-base font-semibold text-slate-900">
          Risk Insights
        </h2>
        <p className="text-xs text-slate-500">
          Aggregated patterns derived directly from active rule-based detections.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Most Frequently Flagged Assets */}
        <article className="gk-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Most Frequently Flagged Assets
            </h3>
          </div>
          {insights.mostFlaggedAssets.length === 0 ? (
            <EmptyState
              title="No flagged assets"
              description="Assets linked to triggered security alerts will appear here."
            />
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {insights.mostFlaggedAssets.map((item) => (
                <li
                  key={item.assetId}
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-navy-900 px-1.5 py-0.5 font-mono font-semibold text-cyan-300">
                      {item.assetCode}
                    </span>
                    <span className="font-medium text-slate-800">{item.assetName}</span>
                    <RiskBadge level={item.riskLevel} />
                  </div>
                  <span className="font-mono font-semibold text-slate-700">
                    {item.alertCount} alert{item.alertCount === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Vendors with Repeated Suspicious Activity */}
        <article className="gk-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Vendors with Repeated Activity
            </h3>
          </div>
          {insights.vendorsWithRepeatedActivity.length === 0 ? (
            <EmptyState
              title="No vendor alerts"
              description="Vendors triggering detection rules will be summarized here."
            />
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {insights.vendorsWithRepeatedActivity.map((vendor) => (
                <li
                  key={vendor.vendorId}
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{vendor.vendorName}</p>
                    <p className="text-[11px] text-slate-500">{vendor.vendorOrganization}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-semibold text-slate-800">
                      {vendor.alertCount} alert{vendor.alertCount === 1 ? '' : 's'}
                    </p>
                    <p className="text-[11px] text-slate-500">Peak score: {vendor.maxRiskScore}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Most Common Alert Categories */}
        <article className="gk-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Most Common Alert Categories
            </h3>
          </div>
          {insights.mostCommonCategories.length === 0 ? (
            <EmptyState
              title="No alert categories triggered"
              description="Rule categories will appear once detection rules match activity."
            />
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {insights.mostCommonCategories.map((cat) => (
                <li
                  key={cat.ruleId}
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="font-medium text-slate-800">{cat.label}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                    {cat.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Recent High-Risk Events */}
        <article className="gk-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-red-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">Recent High-Risk Events</h3>
          </div>
          {insights.recentHighRiskEvents.length === 0 ? (
            <EmptyState
              title="No high-risk alerts (score 70–100)"
              description="High-risk alerts will appear here when a rule score reaches 70 or above."
            />
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {insights.recentHighRiskEvents.map((alert) => (
                <li key={alert.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onSelectAlert(alert)}
                    className="flex w-full items-start justify-between gap-2 text-left hover:text-sky-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {alert.id} · {alert.alertType}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {alert.vendorName} · {formatDateTime(alert.detectedAt)}
                      </p>
                    </div>
                    <SecurityRiskBadge category={alert.riskCategory} score={alert.riskScore} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}
