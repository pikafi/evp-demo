# Alpha EVP Platform Rebuild — Current Project Handoff

Source-of-truth snapshot after Tasks 0–7 of `10_BUILD_ORDER.md`, plus two
post-Task-7 extensions and GitHub Pages deployment prep (see
`/Users/pikafi/Desktop/EVP_Rebuild_Claude_Package/`). This file describes only
the current state — not how it was reached. For the original audit and its
full reasoning, see `docs/00_TASK0_AUDIT.md`.

> **Reading order.** This file is the functional snapshot. For anything
> visual or interactive that is shared across pages, the authority is
> **`docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`**; for the L3 My Plan page
> specifically, `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`.
> `VISUAL_REDESIGN_HANDOFF.md` records what is in the tree and why.
>
> §7 below is retained only as history and has been collapsed — the warm
> cream/peach direction it described was removed from the tree long ago.

Legacy reference build: `/Users/pikafi/Desktop/ /EVP/index.html` (untouched,
still the visual/behavioral source of truth for anything not yet rebuilt).

---

## 1. Status

| Task | Scope | Status |
|---|---|---|
| 0 | Repository audit, domain interfaces, folder plan, route map | Done |
| 1 | App shell, design tokens, nav, guards, mock/live adapter boundary | Done |
| 2 | Onboarding (L1/L2/L3), KYC scoring, employee import/template | Done |
| 3 | L3 employee experience (7 screens + profile) | Done |
| 4 | L2 company experience (7 screens) | Done |
| 5 | L1 fund-manager experience | Done |
| 6 | Cross-role integration, search, notifications, help, freshness, deep links | Done |
| 7 | Responsive/accessibility/QA, confirmations, form persistence, demo reset | Done |

Two extensions were commissioned after Task 7 and are **not** part of the
`10_BUILD_ORDER.md` numbering:

| Extension | Scope | Status |
|---|---|---|
| Guided tour | Replayable role-specific product tour (`features/tour/`) | Done |
| Alpha assistant | Page-aware grounded assistant (`features/assistant/`) | Done |
| Deployment | GitHub Pages: relative `base`, `HashRouter`, Actions workflow | Prepared, not yet pushed |

Every route in the app now renders a real screen inside the shell — no
`Placeholder` components remain (the component itself was deleted once the
last L1 route was wired up).

**Brand & Value / visual-design pass** (separate initiative): began as the L3
My Plan redesign (direction 示意 A), then — on explicit instruction — was
*extracted into a platform theme* and applied across L1, L2 and L3. The
extraction is the important part: pages now get the Alpha look by using shared
components, not by copying class strings.

The authority is **`docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`**.
`docs/L3_MY_PLAN_VISUAL_DIRECTION.md` still governs the My Plan page itself.
`FINAL_BRAND_IMPLEMENTATION_BRIEF.md` is superseded and archived at
`docs/archive/visual-history/`.

---

## 2. Stack and commands

React 18 + TypeScript + Vite 6 + Tailwind v4 + React Router 6 + Recharts 3.
No backend, no auth, no database — by design (`01_MASTER_PROMPT.md` §16 and
Task 0 risk R6). All data is a typed mock adapter backed by in-memory seeds +
`localStorage` for session persistence.

Run from `/Users/pikafi/Desktop/ /EVP/evp-app` (note the space in the parent
path — always quote it):

```bash
npm run dev         # Vite dev server, http://localhost:4180
npm run typecheck   # tsc --noEmit
npm run build        # tsc --noEmit && vite build
```

`.claude/launch.json` (one level up, in `/EVP/`) has a `evp-app` entry on port
4180 for the preview tooling.

---

## 3. Architecture

```
evp-app/
├─ src/
│  ├─ domain/
│  │  ├─ types.ts            ← canonical interfaces, single contract for all data
│  │  ├─ kyc.ts               ← risk questionnaire + scoring (net-new, see §8)
│  │  ├─ onboarding.ts         ← step defs, form shapes, validation, demo data
│  │  └─ engines/              ← pure calculation functions, no React/DOM
│  │     ├─ evp.ts             evpEngine, tierPrincipal, computeCoverage
│  │     ├─ advice.ts          topUpRebalance, redemptionRebalance, swapRebalance
│  │     ├─ simulation.ts      simulateWeek, buildSimulationRun
│  │     ├─ retirement.ts      projectRetirement, projectAssetsAtAge, projectAgeReachingTarget
│  │     ├─ withdrawal.ts      projectWithdrawal
│  │     ├─ montecarlo.ts      mulberry32, monteCarlo
│  │     └─ preparation.ts     computePreparation (4-source breakdown)
│  ├─ data/
│  │  ├─ adapter.ts            ← DataAdapter interface — THE mock/live boundary
│  │  ├─ index.ts              ← getAdapter() picks mock vs live (VITE_DATA_SOURCE)
│  │  ├─ mock/                 ← seed data + mock adapter implementation
│  │  │  ├─ index.ts           mockAdapter — every DataAdapter method
│  │  │  ├─ l2.ts              organization, employees, accounts, trades (阿爾發科技)
│  │  │  ├─ l3.ts              E001's profile, positions, transactions, KYC
│  │  │  └─ models.ts          RR3/RR4/RR5 portfolio models
│  │  └─ live/index.ts         ← every method throws NotImplementedError
│  ├─ auth/
│  │  ├─ RoleContext.tsx       ← session, role, scope, onboarding status
│  │  ├─ RouteGuard.tsx        ← RequireRole (403 inside shell, not blank page)
│  │  └─ permissions.ts        ← capability matrix per role (DEV_10 port)
│  ├─ features/
│  │  ├─ onboarding/           ← shared shell + L1Steps/L2Steps/L3Steps
│  │  ├─ personal/              ← L3 screens (Task 3)
│  │  └─ company/                ← L2 screens (Task 4)
│  ├─ components/
│  │  ├─ shell/                ← AppHeader, PrimaryNav, SectionPage, PageHeader, drawers
│  │  ├─ ui/                    ← Button, Card, Field (Text/Number/Select/RadioCard/Checkbox)
│  │  ├─ feedback/states.tsx    ← Loading/Empty/Error/Forbidden/InlineAlert/StatusBadge
│  │  └─ charts/                ← ChartPanel, ProgressRing, theme.ts (shared series colors)
│  ├─ pages/                   ← SignIn, NotFound, Placeholder (Task 5 stand-ins)
│  ├─ lib/                     ← format.ts, employeeImport.ts (CSV/XLSX), storage.ts
│  ├─ routes.tsx               ← single route map, all roles
│  └─ navigation.ts             ← primary nav + tab config per role
└─ docs/00_TASK0_AUDIT.md      ← original audit, full reasoning for all decisions below
```

**The adapter boundary is load-bearing.** No component imports from `data/mock`
directly — everything goes through `useSession().adapter` (a `DataAdapter`).
Swapping to a real backend means implementing that one interface; nothing
else changes. `src/data/live/index.ts` throws a labelled error per method
today, so flipping `VITE_DATA_SOURCE=live` fails loudly instead of rendering
fake zeros.

**Pure engines are called directly, not through the adapter.** Calculations
(`evpEngine`, `topUpRebalance`, `projectRetirement`, `simulateWeek`, KYC
scoring) are synchronous pure functions in `domain/engines/` and `domain/kyc.ts`,
imported straight into feature components. Only actual data retrieval goes
through the adapter.

---

## 4. Ported calculation engines (verbatim from `index.html`)

| Engine | File | Legacy source | Notes |
|---|---|---|---|
| EVP retention | `engines/evp.ts` | `evpEngine()` :193 | Validated fixture in `SYSTEM-OVERVIEW.md` §4.1 (N=500, S=1.2M, T0=18, standard tier, r=10% → dT=3.24pp, MOIC=2.37x, payback Y7.4) |
| Advice B/C/D | `engines/advice.ts` | `topUpRebalance`/`redemptionRebalance`/`swapRebalance` :225–310 | Fee/step constants (`FEE_B=0.001425`, `FEE_S=0.004425`, `MIN_B=1000`, `STEP_B=100`) are legacy values, not re-derived |
| Weekly simulation | `engines/simulation.ts` | `simulateWeek()` :2005 | `SIM_DAYS` is a literal 5-day list — weekends are absent, not filtered |
| Retirement projection | `engines/retirement.ts` | `retirementProject()`, `projectAssetsAtAge()`, `projectRetirementAge()` :349, :441, :459 | |
| Dynamic withdrawal | `engines/withdrawal.ts` | `withdrawalProject()` :359 | |
| Monte Carlo | `engines/montecarlo.ts` | `mulberry32()`, `monteCarlo()` :317, :325 | ⚠ DEV_01 spec is an empty document — standard GBM, awaiting calibration |

`buildSimulationRun` (in `simulation.ts`) and `computePreparation`/`computeCoverage`
(in `preparation.ts`/`evp.ts`) are new composition logic, not legacy ports —
they assemble the full presentation shape from the ported primitives and are
shared by L1 (Task 5) and L2.

---

## 5. Completed functionality

### L3 (Task 3) — `features/personal/`, routes under `/l3`
My Plan, Portfolio overview, Allocation & performance, Transactions (search/
filter/expand/evidence download), Retirement projection (editable inputs +
Monte Carlo band), Dynamic withdrawal, Retirement preparation (4-source
breakdown), Profile (details/KYC retake/security/notifications).

### L2 (Task 4) — `features/company/`, routes under `/l2`
Overview (KPI strip, EVP summary, model cards, exceptions, quick actions),
EVP dashboard (real-data summary + interactive DEV_03 calculator with
department filter), People (search/filter/add/CSV-XLSX import/detail
drawer), Portfolio Models (read-only), Advice Calculator (3-stage:
setup → inputs → results, Excel export, saved history, hands off into a
pre-filled trade batch), Trade Entry (4-step stepper), Trade History
(search/filter/expand/evidence download), Simulation (reproducible by seed,
re-run, model/day return matrix, org trend, employee impact table).

### L1 (Task 5) — `features/l1/`, routes under `/l1`
Overview (KPI strip, org growth chart, org AUM summary, activity feed, quick
actions), Organizations (list/add, detail with 5 internal tabs, cross-org
employee management, admin accounts & permissions with confirm dialog),
Portfolios (model library, model editor — net-new editable UI with live
allocation-sum validation blocking publish at ≠100% and unsaved-changes
warning, allocation comparison, advice calculator), Operations (trade entry/
history, import history), Simulation (multi-org), System (global monitoring,
notifications, settings, audit log). A second seed organization (`beta`,
貝塔生醫股份有限公司) was added so cross-org views are non-trivial.
`Advice`/`TradeEntry`/`TradeHistory`/`Simulation` in `features/company/`
were generalized in place (optional `organizations`/`basePath` props) rather
than duplicated for L1, per the reuse rule; L2 usage is unchanged.

### Onboarding (Task 2) — `features/onboarding/`, routes under `/onboarding`
All three role flows, save-and-resume via `localStorage`, demo-data fill,
「重新設定」 restart from the user menu. L1: 5 steps. L2: 6 steps
(includes an EVP-baseline step that reports missing inputs rather than
fabricating a number). L3: 6 steps including KYC.

### Shell (Task 1) — `components/shell/`, `auth/`
64px top bar, role-aware primary nav (max 6 items), page tabs, demo role
switcher, notification menu, route guards that render 403/error/loading
*inside* the shell (never a bare page).

### Cross-role integration (Task 6)
- **Capability gating.** `can()` was dead code outside onboarding; it now
  gates 新增機構, 新增員工, 匯入, and 儲存草稿／發佈. Route guards unchanged.
- **Global search** — `components/shell/CommandMenu.tsx`, ⌘K/Ctrl-K. Indexes
  the role's own navigation model plus scope-filtered adapter data, so a
  result can never link somewhere the role may not go. Employee names come
  from `employee.name`, which the adapter has already masked for L2.
- **Notifications** — role-correct destinations (`hrefByRole` in the mock
  adapter) and read receipts persisted to `localStorage`. Previously every
  seed pointed at `/l1/...`, so an L2 administrator's only notification led
  to the 403 page.
- **Help drawer** — the 8 legacy FAQ entries ported verbatim, filtered by
  role, plus a 「目前位置」 panel resolved from the navigation model.
- **Data freshness** added to Advice, TradeEntry, Transactions,
  RetirementProjection, Withdrawal. Deliberately *not* on model
  library/comparison — a model's target weights are not dated account data.
- **Pagination is deliberately not built.** Largest table is 14 rows.

### Polish and QA (Task 7)
- **`useModalFocus`** — focus trap, initial focus and restore-to-opener for
  every `aria-modal` surface. Skip link (`跳至主要內容`) added to `AppLayout`.
- **`ConfirmDialog`** — one shared dialog. Guards holding removal (required
  by `02_FEATURES.md`), 重新設定, and the new demo reset.
- **`usePersistentState`** — calculator inputs survive navigation and reload
  (`evp.form.*`), with shape validators so a stale value cannot crash a form.
- **`adapter.resetDemoData()`** — sweeps the `evp.` prefix, keeping only the
  signed-in persona. Reachable from the user menu behind a danger confirm.
  Note it also clears onboarding, so a reset returns you to first-run.
- Currency formatting consolidated onto `formatCurrency`.

### Guided tour (extension) — `features/tour/`
Replayable, role-specific, 5–6 steps each. `anchors.ts` holds `data-tour`
ids; `tours.ts` holds copy and targets; the controller navigates between
routes and **waits for the anchor to render** before showing a step, skipping
it on timeout rather than hanging. Positioning is measured from
`getBoundingClientRect()` — never fixed coordinates, which is how the legacy
walkthrough rotted. State lives at `evp.tour.state`, **separate from
onboarding**, so replaying never requires resetting setup. Entry points: help
drawer and user menu.

### Alpha assistant (extension) — `features/assistant/`
Page-aware, permission-aware, **no generative backend**. Pages publish a
`PageContext` via `useRegisterPageContext`; the deterministic engine composes
answers from that and nothing else — it never reads the DOM and holds no
thresholds. A page's current `Reaction` is reused verbatim as the warning
explanation, so the assistant cannot describe a warning differently from the
strip above it. Capability filtering happens once in the provider, never in
the engine. `assistantService.ts` mirrors the data-adapter pattern:
`demoAssistant` today, `liveAssistant` throws `NotImplementedError`.

Rich context on: L1 Overview, L2 Overview, L2 EVP (summary and calculator
tabs), L3 My Plan, L3 Retirement Projection. Every other page falls back to
navigation help built from the `NAVIGATION` model.

### Deployment (GitHub Pages)
- `vite.config.ts` → `base: './'` so the bundle runs from any sub-path
  without being told the repository name.
- `src/App.tsx` → **`HashRouter`**, not `BrowserRouter`. Pages has no rewrite
  rules; `/l3/plan` returns 404 on refresh or from a shared link. Verified
  against a static server serving the build from a sub-path. URLs are
  `…/#/l3/plan`. One-line revert if the host ever gains rewrites.
- `.github/workflows/deploy.yml` — type-checks before publishing.
- **Required once:** Settings → Pages → Source → **GitHub Actions**.

---

## 6. Data model notes

**One organization exists**: `阿爾發科技股份有限公司` (`id: 'alpha'`), 10
employees currently (8 seeded + 2 added during Task 4 browser verification —
still in this session's `localStorage`, will reset on a fresh browser
profile). `E001` (王小明) is identical across L2 and L3 views: same risk
key, contributions, cost, and *exact* portfolio positions — `data/mock/l2.ts`
imports `MOCK_POSITIONS` from `data/mock/l3.ts` rather than re-deriving them.

**De-identification (DEV_10 L1-4) is enforced at the adapter**, not in
components. `listEmployees` and `listTradeBatches` both mask employee
identity (`name` → `EMP-00X`) when the caller's scope is `organization`
(L2); an L1/`global` scope gets real names. This was a real gap found and
fixed during Task 4 verification — trade-batch seed data had names
hand-authored into `TradeLine.employeeLabel`, bypassing the masking that
already existed for the employee roster. If Task 5 adds any new place that
renders an employee label from raw seed data (not from `Employee.name`
already returned by the adapter), check it gets masked the same way.

**Portfolio models** (RR3/RR4/RR5) are shared, read-only-vs-editable by
role capability, defined once in `data/mock/models.ts`.

---

## 7. Visual-design status — HISTORICAL, COLLAPSED

This section used to describe a warm cream/peach direction and a set of warm
tokens. **None of it is in the tree.** It was removed, replaced by the L3 My
Plan direction, and that in turn was extracted into a platform theme applied
across all three roles.

Current authorities:

| Scope | Document |
|---|---|
| Anything shared across pages | `docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md` |
| The L3 My Plan page specifically | `docs/L3_MY_PLAN_VISUAL_DIRECTION.md` |
| What is in the tree, and why | `VISUAL_REDESIGN_HANDOFF.md` |

The superseded briefs are archived under `docs/archive/visual-history/`. The
full original text of this section remains in git history; it was collapsed
because keeping ~120 lines describing a deleted design at the top level of the
handoff was actively misleading.

---

## 8. Unresolved decisions and known issues

- **DEV_01 (Monte Carlo) spec is an empty document.** `monteCarlo()` is a
  standard GBM implementation, not a specified algorithm. Do not "improve"
  the parameters without a real spec to calibrate against.
- **KYC scoring (`domain/kyc.ts`) is net-new**, invented for this rebuild —
  the legacy build has no questionnaire or scoring logic at all (the
  「重新測驗」 button was dead). The 5-question / 5–15-point scale and its
  RR3/RR4/RR5 boundaries are a placeholder pending a real spec, documented
  as such in the file.
- **EVP dashboard "estimated N-year value" uses disclosed default
  assumptions** (`features/company/evpDefaults.ts`: avg salary NT$1M,
  turnover 15%, standard tier, 8% return) when real company-specific inputs
  aren't available — always shown with the assumptions stated, never as a
  bare number, per `06_SCREEN_SPECS.md`'s "never present a score without
  explaining inputs" rule.
- **Excel import of advice-calculator trial amounts was not built** — only
  template download, results export, and calculation history. Manual entry
  + bulk-apply covers the demo need; revisit only if a real workflow
  requires bulk amount import.
- **Employee detail is a drawer, not a route** — `/l2/people/:employeeId`
  redirects to `/l2/people` rather than deep-linking to an open drawer.
  Acceptable for now; would need a URL-driven drawer state if deep links
  become a requirement.
- **~1 MB main JS chunk**: Recharts is the majority of that weight. Task 7
  reviewed and accepted it — splitting it is a bundling change, not polish.
  Fine over the Pages CDN; a slower first paint on poor connections.
- **`HashRouter` is a deployment constraint, not a preference.** If the app
  ever moves to a host with rewrite rules (Netlify, Vercel, S3+CloudFront),
  switching back to `BrowserRouter` is a one-line change and gives cleaner
  URLs. Do not change it while the target is GitHub Pages.
- **Assistant intent matching is keyword-based.** Paraphrases outside the
  keywords fall to an honest "I can't answer that from this page" rather
  than a guess. A live model would replace `demoAssistant` behind the
  existing `AssistantService` interface; capability filtering must stay
  outside the model.
- **Assistant question queue depth is one.** Rapid suggestion clicks collapse to the newest
  question by design; the pending banner shows what is queued, but not that
  something was replaced.
- **Pie-slice hover is mouse-only.** The exact figures are in the adjacent
  legend, so nothing is lost by keyboard or touch, but there is no touch
  equivalent of the lift.
- **Onboarding "not appearing" is almost always stale `localStorage`.** The
  logic is correct at every path (clean → sign-in → onboarding; complete →
  role home; switching to a non-onboarded role → onboarding). A browser that
  has already completed it will not show it again — that is the spec
  (`05_ONBOARDING.md`). Use 重設示範資料, or clear the `evp.` prefix.
- Two Task 0 audit risks remain genuinely unresolved because they require
  product input, not more code: **R2/R3 were resolved** for the canonical
  L3 demo profile in Task 2/3 (814,000 / 2,400,000 / 33.9% / 5.0% — all
  consistent now), but if Task 5 or later introduces *other* employees with
  their own retirement figures, apply the same target/progress/assumption
  discipline rather than reintroducing derived-target math.

---

## 9. What NOT to re-litigate

These were deliberate, already-verified decisions — do not redo the
reasoning, just build on them:

- No backend, no real auth, no database. Mock adapter + `localStorage` is
  the correct and complete answer for this demo scope.
- Legacy `index.html` is a reference for calculations/data/permissions only,
  never for visual layout (`00_READ_ME_FIRST.md`).
- The old full-height sidebar and card-grid home screen are permanently
  excluded, not "not yet built."
- Money fields are integers in whole NTD; percentages are `*Pct` (0–100) or
  `*Rate` (0–1) per field name — never mixed.
