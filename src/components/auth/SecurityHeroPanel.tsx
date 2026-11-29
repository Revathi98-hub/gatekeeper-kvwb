import { Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import { BRAND } from '../../utils';
import { BrandLogo } from '../common';

const GOVERNANCE_PILLARS = [
  {
    icon: Clock,
    title: 'Time-Limited OT Grants',
    detail: 'Just-in-time maintenance windows bound to specific PLCs and HMIs.',
  },
  {
    icon: ShieldCheck,
    title: 'Supervisor Shift Control',
    detail: 'Day and night shift approval gates with instant session revocation.',
  },
  {
    icon: FileCheck2,
    title: 'Verifiable Audit Trail',
    detail: 'Every request, approval, denial, and revocation recorded chronologically.',
  },
] as const;

export function SecurityHeroPanel() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-navy-900 p-7 text-slate-100 sm:p-9 lg:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(6, 182, 212, 0.35) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 space-y-6">
        <BrandLogo variant="dark" showTagline />

        <div className="space-y-3 pt-2">
          <p className="inline-flex items-center gap-2 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            {BRAND.organization}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {BRAND.tagline}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            {BRAND.description} Govern third-party vendor sessions across critical water
            treatment controllers with explicit supervisor authorization.
          </p>
        </div>

        {/* Abstract OT Network Segmentation Schematic */}
        <div
          aria-hidden="true"
          className="rounded-xl border border-navy-700 bg-navy-950/70 p-4"
        >
          <div className="mb-3 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>OT SEGMENTATION GATEWAY</span>
            <span className="text-cyan-400">POLICY ENFORCED</span>
          </div>
          <svg
            viewBox="0 0 360 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full"
          >
            {/* Left: Vendor Zone */}
            <rect
              x="4"
              y="24"
              width="86"
              height="44"
              rx="6"
              fill="#17263E"
              stroke="#2A436B"
              strokeWidth="1.2"
            />
            <text x="47" y="43" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="monospace">
              VENDOR
            </text>
            <text x="47" y="57" textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontFamily="monospace">
              SESSION
            </text>

            {/* Connector 1 */}
            <line x1="90" y1="46" x2="136" y2="46" stroke="#06B6D4" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="113" cy="46" r="2.5" fill="#06B6D4" />

            {/* Center: GateKeeper Shield Node */}
            <rect
              x="136"
              y="14"
              width="88"
              height="64"
              rx="8"
              fill="#101B2D"
              stroke="#06B6D4"
              strokeWidth="1.5"
            />
            <path
              d="M180 24L192 28.8V36.8C192 43.8 186.9 49.8 180 51.8C173.1 49.8 168 43.8 168 36.8V28.8L180 24Z"
              stroke="#06B6D4"
              strokeWidth="1.4"
              fill="#06B6D4"
              fillOpacity="0.12"
            />
            <text x="180" y="66" textAnchor="middle" fill="#F8FAFC" fontSize="8.5" fontWeight="600" fontFamily="monospace">
              GATEKEEPER
            </text>

            {/* Connector 2 */}
            <line x1="224" y1="30" x2="266" y2="20" stroke="#38BDF8" strokeWidth="1.2" />
            <line x1="224" y1="46" x2="266" y2="46" stroke="#38BDF8" strokeWidth="1.2" />
            <line x1="224" y1="62" x2="266" y2="72" stroke="#F59E0B" strokeWidth="1.2" />

            {/* Right: OT Asset Nodes */}
            <rect x="266" y="8" width="90" height="22" rx="4" fill="#17263E" stroke="#2A436B" />
            <text x="311" y="22" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">
              PLC-03 · PLC-05
            </text>

            <rect x="266" y="35" width="90" height="22" rx="4" fill="#17263E" stroke="#2A436B" />
            <text x="311" y="49" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">
              PLC-07 · DOSING
            </text>

            <rect x="266" y="62" width="90" height="22" rx="4" fill="#17263E" stroke="#D97706" strokeOpacity="0.65" />
            <text x="311" y="76" textAnchor="middle" fill="#FCD34D" fontSize="8.5" fontFamily="monospace">
              HMI-02 · HIGH
            </text>
          </svg>
        </div>
      </div>

      <ul className="relative z-10 mt-7 space-y-3.5 border-t border-navy-800 pt-6">
        {GOVERNANCE_PILLARS.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy-800 text-cyan-400 ring-1 ring-inset ring-cyan-500/20">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">{title}</p>
              <p className="text-xs leading-relaxed text-slate-400">{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
