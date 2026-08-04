# Demo Scope — Task 5 (L1 Fund Manager) — HISTORICAL

> ⚠️ **Superseded. Task 5 is complete, as are Tasks 6 and 7 and two
> post-Task-7 extensions.** This file is the scoping note that was written
> *before* Task 5 and is kept only as a record of what was planned and
> deliberately deferred. Its "out of scope" list has since been built.
>
> For current state read `CURRENT_PROJECT_HANDOFF.md`; for anything visual or
> interactive, `docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`.

Snapshot taken 2026-07-28. Source: `CURRENT_PROJECT_HANDOFF.md` §7–8, cross-checked
against `routes.tsx` (current `Placeholder task={5}` stubs) and
`docs/EVP_Rebuild_Claude_Package/{02_FEATURES,03_APP_STRUCTURE,06_SCREEN_SPECS,
07_DESIGN_SYSTEM,09_CHART_AND_DATA_REQUIREMENTS,10_BUILD_ORDER}.md`.

## Status coming in

Tasks 0–4 are done and are **not** being redone: repo audit, domain
interfaces/route map, app shell + design tokens + guards + mock/live adapter,
L2 onboarding/L1/L3 onboarding, L3 employee experience (7 screens + profile),
L2 company experience (7 screens). Task 5 is the next and only task in scope
here. Tasks 6 (cross-role integration/search/notifications polish) and 7
(responsive/accessibility/QA) are explicitly out of scope until Task 5 is done.

## What Task 5 must build

All nine `/l1/*` routes currently render `<Placeholder task={5} contents={[...]}>`
in `src/routes.tsx` (lines ~54–319, 15 route entries incl. detail/editor
sub-routes). Replace each with a real screen. Grouped per `03_APP_STRUCTURE.md`'s
IA:

### 1. Overview — `/l1/overview`
KPI strip (platform AUM, monthly change, active orgs, employee/investor count,
unresolved alerts), organization growth chart, organization allocation/AUM
summary, recent activity feed, quick actions (add org, create/edit model,
import employees, record trade, run simulation).

### 2. Organizations — `/l1/organizations`, `/l1/organizations/:organizationId`, `/l1/organizations/employees`, `/l1/organizations/accounts`
- List: search, status filter, sort (name/AUM/growth/employee count), add
  organization, empty state + import option.
- Detail: header (identity/status, AUM, monthly change, primary admin, edit/
  manage accounts/import actions), tabs (overview, employees, portfolio
  allocation, AUM history, accounts/permissions), charts (allocation donut,
  AUM trend line, contribution breakdown).
- Cross-org employee management: search by ID/name, department + risk
  filters, add employee, template download, Excel import w/ preview+validation,
  detail drawer, AUM history.
- Accounts/permissions: admin account list + permission levels, add/disable
  w/ confirmation, permission-change request status.

### 3. Portfolios — `/l1/portfolios`, `/l1/portfolios/advice`, `/l1/portfolios/comparison`, `/l1/portfolios/models/:modelId`
- Model library: RR3/RR4/RR5 cards (risk category, downside tolerance, target
  return, status, last updated), allocation preview, create/compare/open editor.
- **Model editor — net-new, no L2/L3 precedent.** Name + risk category, risk
  assumptions, holdings table (symbol, name, %, remove), add holding,
  allocation total with live validation, allocation visualization, save
  draft, publish (blocked unless total = 100%), unsaved-changes warning.
  `ModelReviewStep.tsx` (onboarding) has the read-only allocation-bar visual
  to reuse; the edit/save mechanics still need to be built.
- Advice calculator: same 3-stage flow as L2 (setup → inputs → results),
  Excel import/export, calculation history, optional hand-off to a trade batch.
- Allocation comparison: RR3/RR4/RR5 side by side, stacked bar, risk/return
  assumptions.

### 4. Operations — `/l1/operations/trades`, `/l1/operations/trades/new`, `/l1/operations/imports`
- Trade entry: 4-step stepper (settings → participants → amounts → validate/
  review), buy/sell, all/individual/group mode, batch import, real-time total,
  success receipt with batch ID, link to trade history.
- Trade history: search, date/source/type/status filters, expand row,
  download evidence, retry/correct failed or draft batches.
- Import history: type, filename, row counts (success/fail), executor, time,
  error-row download.

### 5. Simulation — `/l1/simulation`
Week/date range header, trading-day explanation, run/re-run, data status;
KPIs (current total AUM, best/worst model, max-gain date/security); indexed
model performance line chart, daily return matrix, org asset trend line,
employee value-change table; hover tooltips, model/org highlight, export.
Must reuse `buildSimulationRun` (already multi-org capable) and preserve
weekend/non-trading-day handling exactly.

### 6. System — `/l1/system`, `/l1/system/notifications`, `/l1/system/settings`, `/l1/system/audit`
Total AUM, monthly AUM growth bar chart by organization (±% labels),
operational alerts, sync status; notifications list + send-rule settings;
settings forms with explicit save; audit log (time, org, action, actor,
result) with filter/export.

## Structural requirements carried over from the handoff

- **L1 is global scope** (`DataScope.kind === 'global'`) and multi-org. Only
  `alpha` (阿爾發科技) exists in mock data today — add at least one more
  seed organization so "all organizations" views (list/compare/filter) are
  non-trivial.
- **Generalize before duplicating.** `Advice`, `TradeEntry`, `TradeHistory`,
  `Simulation` already exist in `features/company/` for L2. Per
  `08_COMPONENT_LIBRARY.md`'s reuse rule, check whether these can be
  parameterized by scope (org vs global) rather than re-written per role.
- **De-identification is adapter-enforced, not component-enforced.**
  `listEmployees`/`listTradeBatches` mask names to `EMP-00X` for
  `organization` scope; L1 (`global` scope) gets real names. Any new place
  that renders an employee label from raw seed data (not from
  `Employee.name` returned by the adapter) must go through the same masking
  path — this was a real gap found and fixed once already in Task 4.
- **Adapter boundary is load-bearing.** No new component should import from
  `data/mock` directly; go through `useSession().adapter`. `data/live/index.ts`
  keeps throwing `NotImplementedError` per method — do not stub around it.
- **Pure engines are called directly**, not through the adapter:
  `evpEngine`, `topUpRebalance`/`redemptionRebalance`/`swapRebalance`,
  `simulateWeek`/`buildSimulationRun`. Reuse them; do not re-derive formulas
  (`09_CHART_AND_DATA_REQUIREMENTS.md`: preserve existing calculation
  functions, never guess when an implementation already exists).
- Money fields are integer NTD; percentages are `*Pct` (0–100) or `*Rate`
  (0–1) per field name, never mixed.

## Acceptance (per `10_BUILD_ORDER.md` Task 5)

- Organization and portfolio-model CRUD works in demo mode (mock
  adapter + `localStorage`, consistent with Tasks 1–4).
- Allocation validation prevents publishing a model whose holdings don't
  sum to 100%.
- System-monitoring charts and all operations screens are reachable and
  functional from the shell nav.
- Type check and build continue to pass (`npm run typecheck`, `npm run build`,
  run from `evp-app/` — quote the path, it has a leading space in its parent:
  `/Users/pikafi/Desktop/ /EVP/evp-app`).

## Explicitly out of scope for Task 5 — ALL SINCE BUILT

- ~~Cross-role integration, global search/command menu, notifications/help
  polish, deep links~~ — **built in Task 6.**
- ~~Keyboard/focus/reduced-motion audit, demo seed reset tooling~~ — **built
  in Task 7.** Responsive work covers 1440px and 1024px; below 1024 remains
  out of scope.
- Redesigning anything already shipped in Tasks 1–4 (shell, onboarding, L2,
  L3) — those are final unless Task 5 surfaces a genuine defect (e.g. the
  masking-gap class of bug called out above).
