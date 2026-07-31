# Alpha EVP Platform Rebuild — Current Project Handoff

Source-of-truth snapshot after Tasks 0–5 of `10_BUILD_ORDER.md` (see
`/Users/pikafi/Desktop/EVP_Rebuild_Claude_Package/`). This file describes only
the current state — not how it was reached. For the original audit and its
full reasoning, see `docs/00_TASK0_AUDIT.md`.

> ⚠️ **§7 of this file is stale.** For anything visual, read these two instead:
>
> - **`VISUAL_REDESIGN_HANDOFF.md`** (app root) — what is in the tree: files,
>   tokens, the L3 My Plan reaction layer, the shared blue app bar, responsive
>   breakpoints, rejected directions, known concerns.
> - **`docs/L3_MY_PLAN_VISUAL_DIRECTION.md`** — the governing direction and the
>   principles any further visual change must respect.
>
> L3 My Plan has been redesigned and refined; the direction was chosen from
> rendered mockups and built. **It must still not be propagated to any other
> page.** One shell change *is* shared: the app bar is now Alpha blue on every
> screen. Functionally, Tasks 0–5 are complete and unaffected, and §§1–6 and 8–9
> of this file remain accurate.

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
| 6 | Cross-role integration, search, notifications polish | Not started |
| 7 | Responsive/accessibility/QA pass | Not started |

Every route in the app now renders a real screen inside the shell — no
`Placeholder` components remain (the component itself was deleted once the
last L1 route was wired up).

**Brand & Value / visual-design pass** (separate initiative, not part of the
Task 0–7 numbering above): **L3 My Plan is built.** Direction 示意 A was chosen
from three rendered mockups, implemented, then refined over four passes — blue
app bar, purple for 投資成長, a cuteness pass, and a five-state emotional
reaction layer with a demo control.

Four files carry that work: `src/features/personal/MyPlan.tsx`,
`src/styles/index.css`, and — shared across every page —
`src/components/shell/AppHeader.tsx` and `src/components/shell/PrimaryNav.tsx`.

The governing direction is `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`. It replaced
`FINAL_BRAND_IMPLEMENTATION_BRIEF.md`, which is superseded and archived at
`docs/archive/visual-history/`. §7 of this file is historical; see
`VISUAL_REDESIGN_HANDOFF.md` for current state and what is not yet authorised.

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

## 7. Visual-design status — SUPERSEDED

> ⚠️ **This section is out of date.** Read `VISUAL_REDESIGN_HANDOFF.md` (app
> root) for the current state of the visual work, and
> `docs/L3_MY_PLAN_VISUAL_DIRECTION.md` for the direction that governs it.
>
> What changed since this section was written: the warm cream / peach redesign
> it describes in §7.3 has been removed from the tree, along with every warm
> token listed in §7.4. The wireframe called for in §7.6 was produced,
> approved, implemented, and has since been superseded by two further passes.
> The L3 My Plan page remains **unapproved** and must not be propagated.
>
> The material below is retained only as history. §7.2 (approved direction) is
> still broadly correct as identity, but §7.1's pointer to
> `FINAL_BRAND_IMPLEMENTATION_BRIEF.md` is **no longer valid** — that brief is
> superseded and archived. The current visual authority is
> `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`. Everything else here has been overtaken.

Tasks 0–5 remain complete and are unaffected by anything in this section.
All data, calculations, routes, permissions, adapters, disclosures, links,
and workflows are intact and must stay that way.

### 7.1 Governing document — CORRECTED

The governing document is `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`.

*Historically*, this section named
`docs/EVP_Brand_Value_Package/FINAL_BRAND_IMPLEMENTATION_BRIEF.md` as the sole
source of truth. That brief is now **superseded** and archived at
`docs/archive/visual-history/FINAL_BRAND_IMPLEMENTATION_BRIEF.md`. It in turn
superseded, for visual direction:

- `docs/VISUAL_DIRECTION_V2.md` — **superseded, do not follow.** Its warm
  cream / peach / lavender palette and large-banner hero are explicitly
  rejected by the brief (§2 "Do not introduce warm cream, peach, butter
  yellow, pink, or lavender"; §9 lists them as things to remove).
- `docs/UX_BRAND_VALUE_AUDIT.md` — visual recommendations superseded. Still
  valid and useful for its factual UX findings, data inconsistencies, and
  page-level content observations. Do not delete it.

### 7.2 Approved direction

- **Alpha blue and white**, dominant. Primary blue `#2563EB`, deep navy
  `#14213D`, icy blue surface `#EEF5FF`, light cyan `#DDF4FF`, cool silver
  `#E8EDF5`, soft cool gray `#F6F8FC`.
- **Cute futuristic, character-led** — rounded/capsule shape language echoing
  the mascot, still distinctive when the mascot is removed, never childish or
  game-like.
- **Financially credible** — exact money, tabular numerals, visible
  assumptions, no implied guaranteed returns.
- Official mascot asset: **`src/assets/brand/friendly_white_robot_mascot.png`**
  (1024×1024, transparent). It is in place and is the only mascot asset. The
  old `mascot_reference.png` must not be used.

### 7.3 What is unapproved in the tree right now

**L3 My Plan (`src/features/personal/MyPlan.tsx`) contains an unapproved
visual redesign.** Specifically rejected:

- warm cream page canvas (`--color-canvas-warm`, a page-scoped fixed layer)
- peach recommendation surface (`--color-peach-soft`)
- the large rigid hero-banner composition
- the mascot floating alone in an empty right-hand column
- the 56px `--text-hero` scale and the warm token set backing all of the above

**No other page may adopt this direction.** It is not a reference for future
work — the wireframe starts from the brief, not from this page.

The redesign was left in place deliberately (not reverted) pending the
decision on how to rebuild it. Reverting or rebuilding is a separate,
not-yet-authorized step.

### 7.4 Files changed during the unapproved My Plan redesign

Exactly two files:

| File | Change |
|---|---|
| `src/features/personal/MyPlan.tsx` | Full rewrite of the page composition. Data, engine calls, routes, links, and both disclosures preserved; only presentation changed. Imports `friendly_white_robot_mascot.png`. |
| `src/styles/index.css` | **Additive only.** Added `--color-canvas-warm`, `--color-sky-soft`, `--color-cream`, `--color-mint`, `--color-mint-soft`, `--color-peach`, `--color-peach-soft`, `--text-hero`. No existing token value was changed, so no other page renders differently. |

### 7.5 Other files changed in the earlier (also unapproved) Phase 0/1 pass

These predate the redesign above and are **still in the tree**. They are
content/hierarchy changes, not the warm-palette direction, but they were never
visually approved either:

| File | Change |
|---|---|
| `src/styles/index.css` | Phase 0 semantic token aliases (`--color-brand-primary*`, `--color-positive*`, `--color-attention*`, `--color-danger*`, `--color-future*`, `--color-surface-warm`, `--color-surface-accent`, radius scale, `--shadow-float`). Additive only. |
| `src/components/ui/Button.tsx` | Hardcoded hover hex `#1d4fd0` replaced with `--color-brand-primary-hover`. Same rendered value — no visual change. |
| `src/features/personal/PortfolioOverview.tsx` | **Still carries Phase 1 changes**: three equal KPI cards collapsed into one dominant 市值 with a `投入本金 + 投資成長 = 目前資產` equation; model-return `InlineAlert` → `Disclosure`; 3-bullet closing narrative shortened to one line. |
| `src/features/company/Overview.tsx` | **Still carries Phase 1 changes**: participation interpretation line, live per-department coverage computation, and a 查看尚未參與員工 action. |

Asset history: `src/assets/brand/mascot.png` (the old 228×234 opaque
reference) was added during Phase 1 and has since been deleted and replaced by
`friendly_white_robot_mascot.png`. At one point this left the build broken —
it is green again now (`npm run typecheck` and `npm run build` both pass).

### 7.6 Exact next step

1. **Produce a wireframe for L3 My Plan. Do not change any code.** Per the
   brief §10, the deliverable is text-only: wireframe, exact element
   placement, exact palette, typography scale, spacing and radius values,
   mascot placement, employer-benefit treatment, and a list of elements
   deleted / moved / transformed.
2. Wait for explicit approval of that wireframe.
3. Only then implement L3 My Plan — and only L3 My Plan.
4. Verify at 1440px and 1024px, run `npm run typecheck` and `npm run build`,
   then stop for review.
5. Do not propagate to any other page until explicitly approved.

Data that must reconcile exactly on that page (real seed values, from
`MOCK_EMPLOYEE_PROFILE` in `data/mock/l3.ts` — not the illustrative numbers in
`VALUE_EXPERIENCE.md`): current assets `NT$814,000`; employer `NT$580,000`;
employee `NT$190,000`; growth `NT$44,000`; target `NT$2,400,000`; progress
`33.9%`; projected age `48.6`; monthly employer `NT$6,000`; monthly employee
`NT$3,000`; recommended increase `NT$3,000`; projected additional assets
`NT$1,757,000`.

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
- **`dist/` and 859KB main JS chunk**: Recharts is the majority of that
  weight. Not addressed — code-splitting is explicitly a Task 7 concern, not
  a defect.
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
