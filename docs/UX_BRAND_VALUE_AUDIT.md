# UX Brand & Value Audit

**Status:** Retained as a factual UX audit and implementation record.  
All visual-direction and propagation recommendations in this document are superseded by `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`.

Audit-only deliverable per `docs/EVP_Brand_Value_Package/BRAND_AND_VALUE_IMPLEMENTATION_PROMPT.md`.
Source documents: `BRAND_AND_VISUAL_DIRECTION.md`, `VALUE_EXPERIENCE.md`,
`DEMO_SCOPE.md`, `CURRENT_PROJECT_HANDOFF.md` (all in
`docs/EVP_Brand_Value_Package/` except the handoff, which is at the app root).

**No application code was changed to produce this audit.** It covers the
seven presentation-priority pages named in the implementation prompt, the
current design tokens, and the supplied mascot asset.

Governing constraint carried through every finding below: no changes to
routes, calculations, domain types, permissions, adapter architecture,
completed workflows, import/export logic, or mock-data meaning. Every
proposal here is achievable through tokens, shared components (`Card`,
`Disclosure`, chart theme), spacing, copy, and mascot placement only.

---

## 1. Per-page findings

### 1.1 L3 My Plan (`features/personal/MyPlan.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | `NT$814,000` (目前累積退休資產), already `text-display` — correctly dominant |
| Current interpretation | ProgressRing (33.9%) + collapsed "查看推估依據"; next-action card already states cause→effect (+3,000/mo → +175.7萬) |
| Current primary action | "調整我的規劃" CTA — present |
| Where value is implicit | Balance **composition** (employer vs. self vs. growth) is never shown — only monthly *flow* split appears, inside the "每月投入結構" tile |
| Proposed cause-and-effect | Add "公司已為您投入 NT$580,000（累計）" callout; keep existing "多投入 3,000 → 多累積 175.7萬" |
| Proposed number hierarchy | 814,000 stays #1 (display); add a #2-tier composition mini-bar (580k / 190k / 44k); target/age stay supporting (already `text-h3`) |
| Proposed mascot placement | One, beside the employer-contribution / next-action moment — matches the doc's explicit instruction |
| Move behind disclosure | Already done (assumptions collapsed) — no further action needed |
| **Data inconsistency** | VALUE_EXPERIENCE.md's example split (543,000 / 227,000 / 44,000) does **not** match the real seed (`employerContributionBalance: 580,000`, `employeeContributionBalance: 190,000`, `investmentGrowthBalance: 44,000`). Both sum to 814,000, but only the real numbers must be used. |

### 1.2 L3 Portfolio Overview (`features/personal/PortfolioOverview.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | **Three equal cards** (市值 / 本金 / 成長), all `text-h1` — no single dominant figure |
| Current interpretation | A 3-bullet paragraph ("這段期間發生了什麼") at the bottom of the page |
| Current primary action | **None** — no CTA on this screen at all |
| Where value is implicit | Investment growth (+44,000) is buried as one of three equal cards, not visually flagged as "value created" |
| Proposed cause-and-effect | Compact equation: `投入本金 770,000 + 投資成長 44,000 = 目前資產 814,000`, growth in accent colour |
| Proposed number hierarchy | 市值 primary (display); 投資成長 secondary/accent; 投入本金 neutral supporting |
| Proposed mascot placement | None — chart-dense screen, "zero is acceptable" per doc |
| Move behind disclosure | Model-vs-calculator-return `InlineAlert` → `Disclosure` ("查看報酬假設差異"); shorten the 3-bullet narrative to one line |
| Data inconsistency | None blocking — cost/growth already reconcile to `marketValue` |

### 1.3 L3 Retirement Projection (`features/personal/RetirementProjection.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | Three equal `dl` items (推估資產 / 目標 / 達成度), all `text-h1` |
| Current interpretation | `InlineAlert` states met/not-met + gap — good copy, but same visual weight as the input form |
| Current primary action | "重新試算" only — recalculates, isn't a forward decision |
| Where value is implicit | No side-by-side "目前規劃 vs. 提高自提後" comparison — MyPlan already computes this exact comparison but it isn't surfaced here |
| Proposed cause-and-effect | Add a second computed column: "提高每月自提 NT$3,000 後 → NT$X（差異 +NT$Y）", reusing `projectRetirement` as MyPlan already does |
| Proposed number hierarchy | Projected assets primary (display); target + achievement% secondary; return/years supporting |
| Proposed mascot placement | One, beside the **result card only**, never inside the chart — explicit doc instruction |
| Move behind disclosure | "試算假設" 4-bullet `Card` → `Disclosure` ("查看試算方式") |
| Data inconsistency | None blocking |

### 1.4 L2 Overview (`features/company/Overview.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | 投資總資產 already `text-display` in the consolidated KPI card (from the earlier visual-hierarchy pass) |
| Current interpretation | Numeric sub-labels only ("5/8位員工已有提撥") — no plain-language sentence |
| Current primary action | "執行建議試算" header CTA — present but generic, not tied to any specific insight |
| Where value is implicit | Department-level participation gap ("研發部參與率最低...") is **not computed anywhere** — needs new group-by-department logic on existing `Employee.department` |
| Proposed cause-and-effect | "62.5% 參與率 → 尚有 3 位員工未使用" + "查看尚未參與員工" action; department callout only if the grouped data actually supports a gap |
| Proposed number hierarchy | Already correct — no change |
| Proposed mascot placement | None — "Overview" is not in L2's approved location list (onboarding / empty state / import completion / EVP summary / milestone / help only) |
| Move behind disclosure | Already done (EVP assumptions collapsed) |
| Data inconsistency | Doc's illustrative "29.5% 自提比例" vs. live-computed 34.4% — cosmetic only; live computation is already correct, just don't hardcode the doc's example number |

### 1.5 L2 EVP Dashboard (`features/company/EvpDashboard.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | 涵蓋率／參與率 already `text-display` in the summary tab |
| Current interpretation | Status badge + one line (健康/需要關注) — decent, already present |
| Current primary action | Tab-switch link to the calculator — implicit, not a strong CTA |
| Where value is implicit | The doc's core sequence (公司投入→參與→自提→長期價值) is never narrated; long-term value only appears after the user manually runs the calculator |
| Proposed cause-and-effect | One sentence per the doc's approved (non-causal) phrasing, e.g. "參與率上升 → 更多員工正在實際使用公司福利" |
| Proposed number hierarchy | Keep 涵蓋率 primary; promote 預估長期價值 to secondary tier once the calculator has been run |
| Proposed mascot placement | One, beside the EVP insight summary — explicit doc permission; never in the calculation tables |
| Move behind disclosure | Already done ("查看合計組成", "查看計算方法與假設") |
| Data inconsistency | None blocking |

### 1.6 L1 Overview (`features/l1/Overview.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | 平台總 AUM already `text-display` |
| Current interpretation | "月變動 +3.3%" only — no cause given |
| Current primary action | Header CTA "執行市場模擬" — generic, not tied to any decline/alert |
| Where value is implicit | Which organization drove the AUM change is never computed, though per-org AUM history is already fetched on this screen |
| Proposed cause-and-effect | "本月平台 AUM 增加 NT$X，其中 N% 來自 [機構]" computed from the already-loaded `aumHistories` |
| Proposed number hierarchy | Already correct |
| Proposed mascot placement | None — "Overview" is not in L1's approved list (onboarding / model publish / simulation complete / empty org / system guidance only) |
| Move behind disclosure | Nothing currently violating |
| Data inconsistency | None blocking — per-org delta is derivable from data already on the page |

### 1.7 L1 Simulation (`features/company/Simulation.tsx`, wrapped by `features/l1/Simulation.tsx`)

| Aspect | Finding |
|---|---|
| Current dominant number | **Four equal KPI cards** (目前總資產 / 最佳模型 / 最差模型 / 單日最大漲幅) — directly matches the doc's "avoid" pattern |
| Current interpretation | None — raw numbers only, no synthesized insight |
| Current primary action | "🎲 重跑" only; no drill-down action |
| Where value is implicit | "What drove the result" is entirely absent — best/worst model are bare numbers |
| Proposed cause-and-effect | "本週 [worst model] 波動最大，主要受 [asset] 下跌影響" — derivable from existing `summary` + `dailyReturns`, nothing new to compute at the data layer |
| Proposed number hierarchy | 目前總資產 promoted to primary (display); best/worst/max-gain consolidated into one secondary-tier card (same pattern as L1/L2 Overview) |
| Proposed mascot placement | None in the main view (dense tables/charts); at most a non-persistent micro-acknowledgment on manual re-run completion |
| Move behind disclosure | "紅漲綠跌" convention note (currently a persistent `InlineAlert`) could move to a tooltip/disclosure |
| Data inconsistency | None blocking. Also flag: the 🎲 emoji on 重跑 mixes with the existing outlined-icon system — small consistency fix, not a blocker |

---

## 2. Confirmed data inconsistencies

None are hard blockers. Two are worth carrying into implementation:

1. **L3 My Plan** — VALUE_EXPERIENCE.md's example contribution split
   (543,000 / 227,000 / 44,000) does not match the real seed
   (`employerContributionBalance: 580,000`, `employeeContributionBalance:
   190,000`, `investmentGrowthBalance: 44,000`, from
   `data/mock/l3.ts` `MOCK_EMPLOYEE_PROFILE`). Both splits sum to 814,000,
   but only the real seed numbers may be used in the implementation.
2. **L2 Overview** — VALUE_EXPERIENCE.md's illustrative "29.5% 自提比例"
   does not match the live-computed value (34.4%, from
   `computeCoverage`). The live computation is correct; the doc's number is
   illustrative only and must not be hardcoded.

Two page findings require **new but straightforward derived computations**
from data already loaded on those screens (no new adapter methods, no
schema changes):

- L2 Overview's department-level participation gap (group `Employee[]` by
  `department`, compute per-department coverage).
- L1 Simulation's "what drove the result" sentence (cross-reference
  `SimulationSummary.worstModel` against `SimulationDailyReturn[]` to name
  the asset with the largest negative move).

---

## 3. Design-token gaps

Current tokens live in `src/styles/index.css` under one `@theme` block —
all literal/scale-named (`--color-blue-600`), no semantic brand layer,
single radius token, no shadow tokens, no violet.

| Category | Current | Gap vs. brand direction |
|---|---|---|
| Semantic brand aliases | None — components reference `--color-blue-600` etc. directly | **Add** `--brand-primary`, `--brand-primary-soft`, `--brand-primary-subtle` as aliases onto existing blue tokens (additive, no rename — renaming would touch every component) |
| Primary hover | Hardcoded hex in `Button.tsx` (`hover:bg-[#1d4fd0]`), not a token | **Add** `--brand-primary-hover` and reference it instead of the magic hex |
| Warm surface | `--color-app: #f5f7fa` is a cool gray, not the "warm off-white" the doc asks for | **Add or retune** `--surface-warm`; likely a small value change to the app background, not a rename |
| Accent/callout surface | Callouts reuse `--color-blue-100` / `--color-subtle` ad hoc | **Add** `--surface-accent` as a named alias for consistency |
| Future/projection colour | **Does not exist at all** — projection lines currently use `CHART_COLORS.primary` (blue) | **New addition required**: `--future` / `--future-soft` (muted violet), then repoint the projection line in `RetirementProjection.tsx`'s chart theme |
| Positive/attention/danger semantics | Only raw green/orange/red scale tokens exist | **Add** `--positive`/`-soft`, `--attention`/`-soft`, `--danger`/`-soft` as aliases onto the existing green/orange/red tokens |
| Corner radius | Single `--radius-card: 12px`; buttons/inputs use Tailwind's built-in `rounded-lg` (8px), not tokenized at all | **Add** a 4-step scale: `--radius-sm: 8px`, `--radius-control: 10px` (and repoint Button/Field to it), bump `--radius-card` to `14px`, add `--radius-lg: 18px` for onboarding/large surfaces |
| Shadows | **No shadow tokens exist** — drawers/menus currently rely on border only | **Add** `--shadow-float` for drawers, dialogs, and floating guidance panels only (cards stay borderless per existing rule) |
| Icon family | Already one consistent 16px outlined-stroke family (`components/shell/icons.tsx`) | No token gap — just stop mixing in emoji (see L1 Simulation finding) |

---

## 4. Mascot limitations

`docs/EVP_Brand_Value_Package/mascot_reference.png` — 228×234px, PNG/RGBA.
Despite having an alpha channel, the blue background is baked into the
pixels (not isolated/transparent), and the resolution is low for anything
beyond a small, fixed-size placement.

- No `src/assets/` directory exists yet in the app.
- Not production-ready as a general-purpose transparent asset per
  BRAND_AND_VISUAL_DIRECTION.md §5 ("do not repeatedly enlarge it... do not
  use it as a full-width hero image").
- Per the doc's own fallback rule, it may still be used in one or two
  small, contained, fixed-size spots without enlarging or aggressively
  cropping it (e.g. one onboarding panel, one L3 value callout).
- A proper transparent, high-resolution asset (and eventually the pose
  library at `src/assets/brand/mascot/`) should be requested before wider
  mascot rollout across L2/L1.

---

## 5. Proposed implementation order

Following VALUE_EXPERIENCE.md §12's phasing, reconciled with the 7-page
list in the implementation prompt.

### Phase 0 — shared infrastructure (prerequisite)

Add the token gaps in §3 above (semantic aliases, `--future`, radius scale,
`--shadow-float`, `--brand-primary-hover`). No visual change yet — nothing
references the new tokens until Phase 1 lands.

### Phase 1 — prototype (stop for visual review before continuing)

1. L3 My Plan
2. L3 Portfolio Overview
3. L2 Overview

### Phase 2 — propagate (after Phase 1 approval)

4. L3 Retirement Projection
5. L2 EVP Dashboard
6. L1 Overview
7. L1 Simulation

Mascot asset placement is scoped to Phase 1 pages only, until a transparent
high-res version of the mascot is available. Phase 2 pages receive
copy/hierarchy/disclosure changes without new mascot placements beyond
what is specified per-page in §1 above.
