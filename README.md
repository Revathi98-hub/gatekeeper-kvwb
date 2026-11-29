# GATEKEEPER — Industrial Access Governance Platform

**Secure Access. Controlled Operations.**

GateKeeper is an enterprise industrial access management frontend built for the **Kestrel Valley Water Board (KVWB)** as part of the **Skopia AI Winter Internship 2026** software engineering case study. It demonstrates controlled third-party vendor access to Operational Technology (OT) assets, single- and dual-supervisor approvals, time-limited access grants, immediate revocation, and centralized audit logging.

---

## Problem Statement

Water treatment facilities rely on external vendors for PLC and SCADA maintenance, but unrestricted or standing remote access to critical controllers (such as chlorine dosing PLCs and operator HMIs) creates severe operational and safety risks. GateKeeper enforces just-in-time, time-bounded access requests with risk-tiered supervisor approvals and full accountability for every allowed and refused action.

---

## Main Features

- **Authentication & Quick Demo Access (`/login`)**: Split-screen enterprise sign-in form separated from one-click **Quick Demo Access** cards for Vendor, Supervisor, and Admin roles (`isDemo: true` session tracking and `DEMO MODE` header indicator).
- **Vendor Portal (`/vendor/*`)**:
  - **Dashboard (`/vendor/dashboard`)**: Time-based greeting, dynamic request/grant metrics, live active grant countdowns, latest 5 requests, governed plant asset overview, and quick actions.
  - **Request Access (`/vendor/requests/new`)**: Multi-section access request form enforcing Rule R1 and Rule R6 (duplicate active grant protection), pre-submission review modal, and confirmation view.
  - **My Requests (`/vendor/requests`, `/vendor/requests/:requestId`)**: Search, status/risk filters, sorting, lifecycle timeline, and ownership-protected request detail views.
  - **My Grants (`/vendor/grants`, `/vendor/grants/:grantId`)**: Live 1-second countdowns, automatic `Scheduled` → `Active` → `Expired` evaluation, separate `Revoked` indicator, lifecycle timeline, and ownership-protected detail views.
- **Supervisor Portal (`/supervisor/*`)**:
  - **Dashboard (`/supervisor/dashboard`)**: Shift-aware welcome (`Day shift` / `Night shift`), 5 dynamic metrics, *Requires Your Attention* queue (excluding requests already approved by the current supervisor), high-risk asset monitoring, recent approval activity, and active plant access.
  - **Approval Queue (`/supervisor/approvals`)**: Search, multi-dimensional filters, and Approve/Reject decision modals enforcing two-distinct-supervisor approval on high-risk assets.
  - **Manage Grants (`/supervisor/grants`)**: Plant-wide grant monitoring with live countdowns and confirmed, reason-required grant revocation.
  - **Audit Logs (`/supervisor/audit-logs`)**: Unified audit trail viewer.
  - **Security Intelligence (`/supervisor/security-intelligence`)**: Rule-based anomaly detection, vendor risk scoring (`0–100`), and alert investigation workflow (`Investigate`, `Resolve`, `Dismiss`).
- **Administration Portal (`/admin/*`)**:
  - **Governance Overview (`/admin/dashboard`)**: 9 plant-wide metrics, access & request breakdowns, high-risk monitoring, recent security activity, and quick actions.
  - **User Management (`/admin/users`)**: Search, role/status filters, profile inspection, and safe enable/disable controls for non-admin accounts (protecting self-disable and last active admin).
  - **Asset Management (`/admin/assets`)**: Governed PLC/HMI registry with risk policies, live grant/request counts, and safe operational status updates (`online`, `maintenance`, `restricted`).
  - **Access Grants (`/admin/grants`)**: Plant-wide grant management and revocation.
  - **Audit Logs (`/admin/audit-logs`)**: Searchable, filterable, sortable unified audit viewer with event inspection modal.
  - **Security Intelligence (`/admin/security-intelligence`)**: Plant-wide rule-based anomaly detection, alert review, and investigation tracking.

---

## Technology Stack

- **Framework**: React 18 + TypeScript (strict mode)
- **Build Tool**: Vite 6
- **Routing**: React Router DOM v6
- **Styling**: Tailwind CSS v3
- **Icons**: Lucide React
- **State & Persistence**: React Context API + `localStorage` mock persistence (no backend/Supabase connected in this phase)

---

## Project Structure

```text
src/
  assets/               # Brand mark SVG
  components/
    auth/               # LoginForm, SecurityHeroPanel, DemoRoleCard, DemoAccessSection
    common/             # Buttons, Badges, Avatar, PageHeader, Empty/Loading/Error states, Toast, Dropdown
    dashboard/          # StatCard, DataTable
    forms/              # FormField, Input, Select, Textarea, DateTimeInput
    modals/             # Modal, ConfirmationDialog
    navigation/         # Sidebar, MobileNavDrawer, Topbar, NavItemList, SidebarUserFooter
    shared/             # AuditLogsView, GrantManagementView, SecurityIntelligenceView
    supervisor/         # Supervisor dashboard sections & review/revocation modals
    vendor/             # Vendor dashboard sections, asset selector, timelines & detail modals
  contexts/             # AuthContext, LayoutContext, ToastContext
  data/                 # Mock users, OT assets, navigation config, seed requests & grants
  hooks/                # useAuth, useLayout, useToast, useSignOut, useNow, useMediaQuery
  layouts/              # AppShell, AuthLayout
  pages/
    auth/               # LoginPage
    vendor/             # VendorDashboardPage, VendorNewRequestPage, VendorRequestsPage, VendorRequestDetailPage, VendorGrantsPage, VendorGrantDetailPage
    supervisor/         # SupervisorDashboardPage, SupervisorApprovalsPage, SupervisorGrantsPage, SupervisorAuditPage, SupervisorSecurityPage
    admin/              # AdminDashboardPage, AdminUsersPage, AdminAssetsPage, AdminGrantsPage, AdminAuditPage, AdminSecurityPage
    shared/             # RoutePlaceholderPage, UnauthorizedPage, NotFoundPage
  routes/               # AppRouter, ProtectedRoute, PublicOnlyRoute
  services/             # mockAuthService, mockRegistryService, mockAccessService, mockAuditService, securityIntelligenceService
  types/                # TypeScript domain & UI interfaces
  utils/                # Constants, permissions, formatters, accessHelpers, requestValidation, securityRules
```

---

## Installation & Running Locally

### Prerequisites
- Node.js (LTS recommended, v18+) and npm

### Setup & Development Server

```powershell
cd C:\Users\USER\Desktop\Portofolio
npm install
npm run typecheck
npm run build
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open the exact `Local:` URL printed by Vite in Chrome (typically `http://127.0.0.1:5173/`).

---

## Available Demo Accounts & Governed Assets

### Demo Accounts

| Name | Role | Context | User ID |
| :--- | :--- | :--- | :--- |
| **Karan** | Vendor | Aquilon Pumps | `user-karan` |
| **Meera** | Vendor | Brightline Controls | `user-meera` |
| **Asha** | Supervisor | Day shift | `user-asha` |
| **Joel** | Supervisor | Night shift | `user-joel` |
| **Plant Administrator** | Admin | Kestrel Valley Water Board (KVWB) | `user-plant-admin` |

### Governed Plant Assets

| Asset ID | Asset Name | Risk Level | Required Approvals |
| :--- | :--- | :--- | :--- |
| `PLC-03` | Filter backwash | Medium | 1 supervisor |
| `PLC-05` | Intake pumps | Medium | 1 supervisor |
| `PLC-07` | Chlorine dosing | High | 2 distinct supervisors |
| `HMI-02` | Operator screen | High | 2 distinct supervisors |

---

## Case-Study Rules (R1–R6) Enforcement

- **R1 – Vendor Requests**: Only active vendors can submit requests; 1 asset per request; trimmed 20–500 character reason required; start time cannot be in the past; duration 15–240 minutes in 15-minute increments; end time auto-calculated.
- **R2 – Supervisor Approval**: Only active supervisors can approve/reject; self-approval and duplicate supervisor approvals are blocked in `mockAccessService`; medium-risk assets require 1 approval; high-risk assets require 2 distinct supervisors and remain `waiting_second_approval` with no grant after the 1st approval.
- **R3 – Time-Limited Grants**: `computeGrantStatus` evaluates `scheduled` (before start), `active` (inside `[startsAt, expiresAt)`), `expired` (at/after expiry), and `revoked` (takes precedence) continuously via `useNow`.
- **R4 – Revocation**: Supervisors and admins (`grant:revoke` permission) can revoke `active` or `scheduled` grants with confirmation and a ≥10-character reason; revocation takes effect immediately across all views.
- **R5 – Audit Logging**: `mockAuditService` records successful and refused actions (auth, requests, decisions, grants, admin actions) into `localStorage`.
- **R6 – One Active Grant per Vendor per Asset**: `getVendorActiveGrantForAsset` blocks duplicate requests when an `active` grant exists for the same vendor and asset; expired, revoked, rejected, and cancelled items do not block new requests.

---

## Security Intelligence & Anomaly Detection

GateKeeper includes a transparent, **rule-based** security intelligence module (`/supervisor/security-intelligence` and `/admin/security-intelligence`) that evaluates access requests, decisions, grants, revocations, and audit events without black-box ML:

- **Detection Rules (`src/utils/securityRules.ts`)**:
  - `RULE_1_BURST_REQUESTS`: Flags rapid bursts of requests by the same vendor within a short window.
  - `RULE_2_REPEATED_HIGH_RISK`: Flags repeated access requests targeting high-risk assets (`PLC-07`, `HMI-02`).
  - `RULE_3_REPEATED_REJECTIONS`: Flags repeated rejected requests or policy violations by a vendor.
  - `RULE_4_OFF_HOURS_REQUEST`: Flags access requests scheduled outside standard operating hours.
  - `RULE_5_CROSS_ASSET_PATTERN`: Flags vendors requesting simultaneous or rapid sequential access across multiple OT assets.
- **Risk Scoring & Severity**: Computes a `0–100` risk score per alert/vendor (`Low`: `0–29`, `Medium`: `30–69`, `High`: `70–100`).
- **Investigation Workflow**: Supervisors and admins can transition alerts through `Investigate`, `Resolve`, and `Dismiss` with investigation notes, persisted to `localStorage` and recorded in `mockAuditService`.

---

## Frontend Mock Limitations & Future Backend Requirements

- **Client-Side Persistence**: All sessions, created requests, supervisor decisions, grants, revocations, user/asset status overrides, and audit logs are stored in browser `localStorage` for demonstration purposes.
- **Not Tamper-Proof**: Client-side `localStorage` and route guards cannot enforce security boundaries against direct browser storage edits; production deployment requires backend authentication (e.g., Supabase Auth / SSO), PostgreSQL row-level security (RLS), server-side R1–R6 validation, append-only audit tables, and a server-side scheduler for authoritative grant expiry.
- **Expiry Audit Events**: Automatic `grant_expired` transitions are evaluated in the browser while the page is open; a closed browser tab will not emit an expiry audit event until reopened or handled by a backend job.
