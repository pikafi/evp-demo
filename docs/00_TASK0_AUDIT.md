# Task 0 — Repository Audit and New-App Plan

Scope: Task 0 of `10_BUILD_ORDER.md` only. No UI has been built. Deliverables are this
document plus the canonical domain interfaces in [`src/domain/types.ts`](../src/domain/types.ts).

Audited sources:

| Path | What it is |
|---|---|
| `/EVP/index.html` | The live prototype. 3,644 lines, single file. **This is the entire application.** |
| `/EVP/EVP-Handoff/index.html` | Byte-identical copy of the above. |
| `/EVP/EVP-Prototype-offline.html` | Generated bundle (CDN libs inlined, 3.3 MB). Build output, not source. |
| `/EVP/SYSTEM-OVERVIEW.md` | Accurate internal description of the engines and data. Primary reference. |
| `/EVP/EVP-Handoff/HANDOFF.md` | Handover notes, change log, honest limitations list. |
| `/EVP/EVP-Handoff/specs/` | Source specs: DEV_01 (Monte Carlo), DEV_02 B/C/D (rebalancing), DEV_03 (EVP), DEV_10 (RBAC). |
| `/EVP/.claude/serve.mjs` | 40-line static file server on port 4173. The only "tooling". |
| `/EVP/task-tracker/` | **A different product** (employee task-completion tracker). Not EVP. |

---

## 1. Framework and dependency audit

| Concern | Current state |
|---|---|
| Framework | React 18 **UMD globals** loaded from CDN, transpiled in the browser by Babel Standalone. |
| Build tool | **None.** No `package.json`, no bundler, no module system. One `<script type="text/babel">`. |
| Language | JavaScript. Types expressed as JSDoc `@typedef` because Babel Standalone is configured with the React preset only (index.html:369–390). |
| Routing | **None.** A `page` string in `App` state (index.html:3589) switches a `PAGES` lookup object. No URL, no deep links, no browser history. |
| State management | `useState` in `App`, threaded down as props. One shared ledger (`topUps`). |
| Styling | Inline `style={{}}` objects everywhere, sourced from a token object `T` (index.html:77). No CSS framework, no classes beyond `mono`/utility one-offs. |
| Charting | **Seven hand-written inline SVG components** — `Donut`, `LineChart`, `BandChart`, `BarChart`, `StackedBars`, `ComboChart`, `DriftCard` (index.html:485–682). Zero chart dependencies. |
| API layer | **None.** No `fetch`, no client, no endpoints. All data is module-scope constants. |
| Authentication | **None.** `login(role)` sets a state variable. No credentials, no session, no guard. |
| Persistence | **None.** Every input resets on refresh, including the self-top-up ledger. |
| Tests | **None.** `scripts/check.mjs` is a syntax/smoke check, not a test suite. |
| Local host toolchain | Node v26.4.0, npm 11.17.0 available. `task-tracker/` proves Vite 6 + React 19 + Tailwind 4 + Recharts 2 + `write-excel-file` already install and run on this machine. |

### Verdict on reuse

`01_MASTER_PROMPT.md` §Technical approach: *"If the repository has no maintainable frontend
foundation, use React + TypeScript, the existing build tool where possible, Tailwind CSS, and
Recharts."*

That condition is met. There is no build tool, no module system, no type system, no router, and
no API layer to reuse. **The business logic is worth preserving verbatim; the delivery mechanism
is not.**

Proposed stack — Vite + React 18 + TypeScript + Tailwind + Recharts + React Router, matching the
toolchain already proven in `task-tracker/`. `write-excel-file` covers the Excel export that is
currently a dead button.

---

## 2. Domain logic inventory

Five real calculation engines exist. All are pure functions with no DOM or React dependency,
so all five port to TypeScript **unchanged** — same variable names, same order of operations.
This is the single most valuable asset in the repository and must not be re-derived.

### 2.1 EVP retention engine — `evpEngine()` (index.html:193–220)

Implements DEV_03 v2 / ROI_calculator_v8. Constants `_E = { T:10, beta:1.2, lag1:0.5,
stressRate:0.60, prodDrag:0.12, genZBoost:0.006, genZBase:30 }` (index.html:185) are a black box
and must not surface in the UI. `r` is **not** a constant — it is a user input.

Seven steps: retention coefficient → annual employer contribution `P0 × r` → turnover improvement
`dT` (clamped to `min(12, T0−3)`) → annual savings → 10-year cash flow with a 0.5 first-year
haircut → end asset via `p = p(1+r) − Cannual` × 10 → MOIC and interpolated payback.

Tier principal: `tierP0(N, tier, r) = round(N × perPerson × 0.75 / r / 10000) × 10000`, with
per-person tiers 18,000 / 36,000 / 60,000 (index.html:186–191).

**Regression fixture** (already validated against spec §1.6, per `SYSTEM-OVERVIEW.md`):
`N=500, S=1,200,000, T0=18, k=1, standard tier, r=0.10` → loss 1.08億, contribution 1,350萬,
`dT` 3.24pp, saving 1,944萬, cumulative 18,468萬, MOIC 2.37x, payback Y7.4. This becomes the
first unit test in Task 4.

### 2.2 Advice engines — DEV_02 B / C / D (index.html:225–310)

Shared constants: `FEE_B = 0.001425`, `FEE_S = 0.004425`, `MIN_B = 1000`, `STEP_B = 100`.

- **B `topUpRebalance(holdings, weights, I)`** — no-sell top-up. Bottleneck-asset method:
  `AUM_ideal = max(V_i / w_i)`, gaps `= ideal·w_i − V_i`. Insufficient cash → pro-rata by gap;
  sufficient → fill gaps then distribute the remainder by target weight. Discretised by the
  **largest-remainder method**; buys below `MIN_B` are zeroed and that cash is simply not deployed.
- **C `redemptionRebalance(holdings, weights, G, mode)`** — `rebalance` mode recomputes targets
  against `AUM0 − G`; `proportional` mode scales every position down and buys nothing.
  `G ≥ AUM0` forces full redemption. Net cash `= sells − buys − fees`; **negative net cash must be
  blocked by the UI**, which is a business rule the new build has to carry forward.
- **D `swapRebalance(holdings, weights)`** — cash-neutral. Sell overweights, net proceeds
  `× (1 − FEE_S)`, investable `÷ (1 + FEE_B)`, allocate to underweights pro-rata by gap; the
  step-truncation residual stays in cash.

Target weights come from the employee's risk profile → assigned model.

### 2.3 Monte Carlo — `monteCarlo()` (index.html:325–347)

GBM monthly step `x ← x·exp((μ − σ²/2)Δt + σ√Δt·Z) + monthly`. 400 paths, 25 years, RR4 params
μ=7% σ=10%. Yearly P10/P50/P90 quantiles. Randomness from `mulberry32(seed)` so runs are
reproducible. **DEV_01's spec document is blank** — see blocker R1.

### 2.4 Retirement and withdrawal (index.html:349–367 and 425–480)

Two parallel and *inconsistent* implementations exist — see blocker R3.

- `retirementProject({age, retireAge, monthly, start, r})` — monthly compounding loop
  `x ← x·(1+r)^(1/12) + monthly`. Called with a hard-coded `r = 0.065`.
- `withdrawalProject({asset, age, monthly, r, maxAge=100})` — `x ← x·(1+r)^(1/12) − monthly`
  until depletion. Called with a hard-coded `r = 0.04`.
- `requiredNestEgg(profile) = monthlyIncome × targetReplacementRatio × 12 × 20`
  (`YEARS_IN_RETIREMENT = 20`, index.html:393 — an explicit assumption the UI must disclose).
- `retirementProgressPct`, `projectAssetsAtAge` (closed-form FV), `projectRetirementAge`
  (inverted FV) all read `profile.assumedAnnualReturnRate`, which is **0.05**.

### 2.5 Weekly market simulation — `simulateWeek(seed)` (index.html:2005–2024)

Draws a systematic market factor per trading day, then per-asset returns
`r = μ + σ·(0.8·β·mkt + 0.6·ε)` — β makes equities co-move and bonds mildly negatively correlated.
Asset indices → model indices via model weights → organization series via a fixed risk mix
(`alpha 30/45/25, beta 50/40/10, gamma 0/20/80`, index.html:2031) → per-employee P&L by risk key.

**Weekend handling:** `SIM_DAYS` (index.html:1991) is a literal five-entry list for
07/01–07/03 and 07/06–07/07. Non-trading days are absent from the array; there is no date filter.
`09_CHART_AND_DATA_REQUIREMENTS.md` requires this exact behaviour be preserved, so the trading
calendar stays a data list, not a computed rule.

### 2.6 Formatting helpers worth porting

`fmtNT` (index.html:96) renders 億/萬 units — the Traditional Chinese money convention the whole
UI depends on. `pct`, `fmtUSD` likewise. These move into `src/lib/format.ts`.

### 2.7 Rules encoded in the RBAC config

`ROLES` (index.html:821) is the permission source of truth per DEV_10. Legal requirements it
encodes: L2 must see de-identified employee investment detail (`EMP-00x`), L3 has no upload
capability, models are read-only for L2. The new build keeps this as configuration, not
scattered conditionals.

---

## 3. API and data inventory

**There is no API.** Every dataset is a hard-coded module constant:

| Constant | Line | Contents |
|---|---|---|
| `INSTITUTIONS` | 108 | 3 organizations with AUM, cost, gain, cash, drift |
| `EMPLOYEES` | 113 | 8 employees; 5 funded, 3 at zero |
| `MODELS` | 123 | RR3/RR4/RR5 with expected return, volatility, allocations |
| `FUND_POOL` | 138 | 5 selectable securities |
| `AUM_HISTORY` | 145 | 3 months of employer/employee split |
| `AUDIT_LOGS` | 150 | 6 audit rows |
| `TRADE_HISTORY` | 158 | 5 batches with line items |
| `PERSONAL_TRADES` | 165 | 4 L3 transactions with detail/reference |
| `FAQS` | 172 | 7 entries in 3 categories |
| `MOCK_EMPLOYEE_PROFILE` | 396 | L3 financial profile with 6 months of history |
| `SIM_ASSETS` / `SIM_DAYS` | 1991 | Simulation universe and trading calendar |

Consequences for the rebuild:

- The typed mock adapter required by `01_MASTER_PROMPT.md` §16 has to be **built**, not adapted.
  Seed data is transcribed from the constants above so the new app reproduces the current demo.
- **Import/export does not exist.** `⬇ 下載範本`, `📥 匯入 Excel`, `💾 儲存並匯出建議單`,
  `📄 下載對帳單/交易憑證`, `⬇ 匯出查閱報告` (index.html:1553, 1554, 1596, 1693, 1694, 1838,
  1953, 3323) are `<Btn>` elements with **no `onClick` handler**. `02_FEATURES.md` lists all of
  them as required, so these are net-new implementations, not preserved behaviour.
- No search, sort, pagination, or filtering exists on any table. Also net-new.
- No notification system, no data-freshness mechanism (one hard-coded timestamp string at
  index.html:3098), no confirmation dialogs, no loading/empty/error states.

---

## 4. Old UI that will not be reused

`index.html` is one file, so "files not reused" means **code regions**. Nothing below is ported;
all of it is replaced by the new information architecture in `03_APP_STRUCTURE.md`.

| Region | Lines | Reason |
|---|---|---|
| Design tokens `T` | 77–92 | Replaced by CSS custom properties from `07_DESIGN_SYSTEM.md`. Semantic intent (RR3 blue / RR4 green / RR5 red, CVD-validated) is carried over; hex values are not. |
| SVG chart components | 485–682 | `09_CHART_AND_DATA_REQUIREMENTS.md`: "No graph may be recreated from hard-coded SVG coordinates." Replaced by Recharts. |
| `Card`/`Badge`/`Btn`/`Tabs`/`Tbl`/`KPI`/`Legend`/`NumInput`/`Toggle` | 683–805 | Inline-style primitives. Replaced by `08_COMPONENT_LIBRARY.md`. |
| `WelcomePage` (3 role cards) | 879–927 | `05_ONBOARDING.md`: three role cards must not appear in production auth. Demo-only switcher instead. |
| `Walkthrough` 5-step overlay | 966–1008 | Replaced by real guided onboarding. |
| `ChatWidget` + `AI_RULES` | 1009–1078 | Keyword-matching canned answers. Out of scope; FAQ content is preserved in `HelpDrawer`. |
| `Sidebar` | 1130–1179 | Explicitly forbidden — full-height dark sidebar. Replaced by a 64px top bar. |
| **`MenuHome` card-grid** | 1180–1231 | Explicitly forbidden by rules 9 and 25/46. This is the "card-grid homepage" the rebuild removes for all three roles. |
| `MENU_DESC` | 862–874 | Exists only to caption the card grid. |
| `PermBadge` as page content | 704–712 | `06_SCREEN_SPECS.md`: permission badges must not be the main content. Kept as a small utility only. |
| All page components (`OrgPage`, `AdvicePage`, `EmpPage`, `TradeReportPage`, `MonitorPage`, `MarketSimPage`, `L2Dashboard`, `RetentionDash`, `EVPCalc`, `L3Dashboard`, `L3Trades`, `RetirePage`, `WithdrawPage`, `MemberPage`, `FAQPage`, `AboutPage`) | 1232–3568 | Layout and presentation only. **The engine calls inside them are extracted first**, then the shells are discarded. |
| `App` string-switch router | 3569–3644 | Replaced by React Router with real URLs and guards. |

---

## 5. Proposed folder structure

```text
/EVP/evp-app/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ tailwind.config.ts
├─ docs/
│  └─ 00_TASK0_AUDIT.md            ← this file
└─ src/
   ├─ main.tsx
   ├─ App.tsx                       ← router only
   ├─ routes.tsx
   ├─ domain/
   │  ├─ types.ts                   ← delivered in Task 0
   │  ├─ constants.ts               ← _E, TIERS, FEE_B/S, MIN_B/STEP_B, YEARS_IN_RETIREMENT
   │  └─ engines/
   │     ├─ evp.ts                  ← evpEngine, tierP0
   │     ├─ advice.ts               ← topUpRebalance, redemptionRebalance, swapRebalance
   │     ├─ retirement.ts           ← retirementProject, requiredNestEgg, projectAssetsAtAge,
   │     │                             projectRetirementAge, retirementProgressPct
   │     ├─ withdrawal.ts           ← withdrawalProject
   │     ├─ montecarlo.ts           ← mulberry32, monteCarlo
   │     ├─ simulation.ts           ← simulateWeek, SIM_ASSETS, SIM_DAYS
   │     └─ __tests__/              ← DEV_03 §1.6 fixture + DEV_02 B/C/D cases
   ├─ data/
   │  ├─ adapter.ts                 ← DataAdapter interface (mock ⇄ live boundary)
   │  ├─ mock/                      ← seed data transcribed from index.html constants
   │  └─ live/                      ← stubs that throw "not implemented" until endpoints exist
   ├─ auth/
   │  ├─ RoleContext.tsx
   │  ├─ permissions.ts             ← ports ROLES / DEV_10 matrix
   │  └─ RouteGuard.tsx
   ├─ components/                   ← 08_COMPONENT_LIBRARY.md, grouped shell/feedback/data/table/form
   ├─ features/
   │  ├─ onboarding/                ← shared shell + l1/ l2/ l3/ kyc/
   │  ├─ organizations/
   │  ├─ portfolios/                ← model library, editor, advice calculator (shared L1+L2)
   │  ├─ operations/                ← trade entry, history, import history (shared L1+L2)
   │  ├─ simulation/                ← shared, scoped by props
   │  ├─ evp/
   │  ├─ people/
   │  └─ personal/                  ← L3 plan, portfolio, transactions, planning tools, profile
   ├─ pages/
   │  ├─ l1/  l2/  l3/              ← thin route components composing features
   ├─ lib/
   │  ├─ format.ts                  ← fmtNT, fmtUSD, pct, tabular-numeral helpers
   │  ├─ excel.ts                   ← template download, import parse, export
   │  └─ storage.ts                 ← onboarding progress persistence
   └─ styles/
      └─ tokens.css
```

Shared-implementation rule (`08_COMPONENT_LIBRARY.md`): advice, trades, simulation, models, and
people each have **one** implementation under `features/`, parameterised by `scope` and
`permissions`. `pages/l1/` and `pages/l2/` only compose them.

---

## 6. Typed domain interfaces

Delivered: [`src/domain/types.ts`](../src/domain/types.ts).

All 23 models required by `09_CHART_AND_DATA_REQUIREMENTS.md` are defined, plus the types the
existing engines actually need (`AdviceInputs`/`AdviceResult`/`RebalanceRow`, `EvpInputs`,
`SimulationAsset`/`SimulationDay`, `EmployeeFinancialProfile`, `MonteCarloResult`,
`KycAssessment`, `OnboardingProgress`, `ImportResult`, `DataEnvelope<T>`).

Two conventions worth stating up front, because the legacy code mixes them freely:

- `*Pct` fields are 0–100; `*Rate` fields are 0–1. `EvpInputs.returnRate` is decimal,
  `Organization.gainPct` is not.
- Fields tagged `@legacy <name>` map 1:1 onto a prototype field, so engine output can be diffed
  against the old build during migration.

---

## 7. Route map

```text
/                              → redirect by role
/onboarding                    → role-detected onboarding shell
/onboarding/:role/:step

/l1/overview
/l1/organizations
/l1/organizations/:id          → tabs: overview | employees | allocation | aum | accounts
/l1/portfolios                 → tabs: library | comparison
/l1/portfolios/models/:id      → model editor
/l1/portfolios/advice
/l1/operations/trades          → trade history
/l1/operations/trades/new      → trade entry stepper
/l1/operations/imports         → import history
/l1/simulation
/l1/system                     → tabs: aum | organizations | notifications | settings

/l2/overview
/l2/people
/l2/people/:id
/l2/plan/evp
/l2/plan/models
/l2/plan/advice
/l2/operations/trades
/l2/operations/trades/new
/l2/simulation

/l3/plan
/l3/portfolio                  → tabs: overview | allocation | performance
/l3/portfolio/transactions
/l3/planning/retirement
/l3/planning/withdrawal
/l3/planning/progress
/l3/profile                    → tabs: personal | kyc | security | notifications
```

Guards: a role may only enter its own prefix. L2 requests are scoped to
`user.organizationId`; L3 to `user.employeeId`. Direct navigation to a forbidden route renders a
403 state rather than silently redirecting, so permission failures are visible in a demo.

Old-screen coverage against `11_OLD_SCREEN_MAP.md`: all 24 rows map onto the routes above.
`L1_home`, `L2_home`, `L3_home` map to nothing by design — the card grids are removed.

---

## 8. Risks and blockers

Ordered by how much they can distort the rebuild.

**R1 — DEV_01 (Monte Carlo) spec is an empty document.** `SYSTEM-OVERVIEW.md` §7.1 and
`HANDOFF.md` §7 both flag this. The current GBM implementation is the prototype author's standard
choice, not a specified algorithm. *Decision:* port it verbatim and label it in code as awaiting
spec calibration. Do not "improve" the parameters.

**R2 — The L3 numbers contradict each other, at two different scales.**
`MOCK_EMPLOYEE_PROFILE.totalAssets = 814000` (index.html:410) drives `HeroProgress`, which
computes progress as `814,000 / 16,800,000 = 4.8%`. On the very same L3 surface,
`L3Dashboard` hard-codes `totalAsset = 8140`, `retireAchievedPct = 102`, `retireTarget =
2,400,000`, `retireProjected = 2,450,000` (index.html:3073, 3087–3089). One employee, two
retirement-readiness answers — 4.8% and 102% — and a 100× difference in asset scale.
`EMPLOYEES[].mv` uses the small scale too. *This must be resolved before Task 3.* Recommendation:
treat `MOCK_EMPLOYEE_PROFILE` as canonical (it is the one traceable to a spec, and its formulas
are real), regenerate the dashboard figures from it, and delete the hard-coded 102%. Needs a
decision from whoever owns the demo narrative — a hero that reads 4.8% tells a very different
story in a presentation than one that reads 102%.

**R3 — Three different expected-return assumptions for the same employee.**
`assumedAnnualReturnRate = 0.05` in the profile, `r = 0.065` hard-coded in `RetirePage`
(index.html:3340) and `TopUpCard` (index.html:2973), `r = 0.04` in `WithdrawPage`
(index.html:3411), `mu = 0.07` in the Monte Carlo call (index.html:3079). Some of this is
defensible (a lower post-retirement return is deliberate), but 5% vs 6.5% for the same
accumulation phase is not. `06_SCREEN_SPECS.md` makes expected annual return a **user input** on
both L3 calculators, which resolves the calculator case; the profile default still needs one
agreed number.

**R4 — Claimed L2 data isolation is not actually implemented.** `SYSTEM-OVERVIEW.md` §3 states
L2 sees de-identified employee detail per DEV_10 L1-4. In code, `EmpPage` (index.html:1679) reads
`EMPLOYEES.filter(e => !['E006','E007','E008'].includes(e.id) || true)` — the `|| true` makes the
filter a no-op, so **L2 sees every employee, unmasked**. The organization identity in that page
header is a static badge, not a scope. Since this is a stated legal requirement, the rebuild
implements it properly at the adapter layer (scope enforced before data reaches a component), not
in the view.

**R5 — Roughly a third of `02_FEATURES.md` has no existing implementation to preserve.** Net-new,
in rough effort order: Excel/CSV import with row-level validation preview, template download,
export, evidence download, search/filter/sort/pagination on every table, notifications, contextual
help/FAQ drawer, confirmation dialogs, loading/empty/error states, data-freshness plumbing,
onboarding (all three roles), KYC assessment flow, save-and-resume persistence, route guards,
global command menu, audit/status indicators. These carry the schedule risk in Tasks 6 and 7 —
`10_BUILD_ORDER.md` gives them one task each, and there is no backend to hang import/export off.

**R6 — No backend of any kind.** No auth, no persistence, no endpoints, no schema. Everything runs
through the mock adapter. `01_MASTER_PROMPT.md` §16 anticipates this, and the adapter boundary
handles it, but "downloadable transaction evidence", "SSO/MFA", and "audit trail" are genuine
external dependencies that cannot be truthfully completed client-side. They will be built against
the adapter interface and reported as blocked-on-backend in the Task 7 checklist.

**R7 — Excel round-tripping has no defined file format.** `02_FEATURES.md` requires employee
import, trade batch import, and advice import/export with a downloadable template. No template
file exists anywhere in the repository and no column spec is given. I will derive the columns from
the corresponding table schemas in `types.ts` and document them; if a real template exists on the
client side, it should be supplied before Task 4.

**R8 — Advice engine edge case is unresolved in the source spec.** `SYSTEM-OVERVIEW.md` §7.2: in
algorithm B, when `K > asset count` (large residual after `MIN_B` exclusions), the prototype
retains the residual as cash. The spec does not state this explicitly. Porting verbatim preserves
current behaviour; flagging it here so it is not mistaken for a rebuild bug.

**R9 — Working directory path contains a space** (`/Users/pikafi/Desktop/ /EVP`). Harmless for
Vite, but any script, CI config, or shell command must quote paths.

**R10 — Reference screenshots are feature references only.** Per `00_READ_ME_FIRST.md` they are
explicitly not visual references. Recording it here so it is not relitigated later: matching the
screenshots' appearance is a defect in this project, not a goal.

---

## 9. What Task 1 will do

Per `10_BUILD_ORDER.md` Task 1, and nothing beyond it: scaffold Vite + React + TS + Tailwind,
emit the design tokens from `07_DESIGN_SYSTEM.md`, build the 64px top bar with role-aware primary
navigation (max six items), `PageHeader`/`PageTabs`, the demo role switcher, the mock/live adapter
boundary, loading/empty/error states, and route guards — with every route in §7 rendering an empty
shell. No sidebar, no card grid, no old components. Then run type check and build, and stop.

Blockers R2 and R3 need answers before Task 3, not before Task 1, so they do not hold up progress.
