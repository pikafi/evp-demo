# L3 My Plan — implementation handoff

**Current source of truth for the state of the visual work.** For the design
*direction* and its principles, read `docs/L3_MY_PLAN_VISUAL_DIRECTION.md`
alongside this file — that one says what the page is trying to be, this one says
what is actually in the tree.

Written for a fresh session with no access to the conversation that produced the
current code.

---

## 1. Status

| Area | State |
|---|---|
| Tasks 0–5 | **Complete.** Repo audit/domain interfaces, app shell + tokens + guards + mock/live adapter boundary, onboarding (L1/L2/L3), L3 employee, L2 company, L1 fund-manager. |
| **L3 My Plan visual redesign** | **Implemented and reviewed through several passes.** Direction 示意 A was chosen from three rendered mockups and built; four refinement passes followed (blue header, purple growth colour, a reaction layer, a responsive fix). |
| Task 6 | **Complete.** Capability-gated controls, role-correct notification deep links + persisted read state, global search (⌘K), help-drawer FAQ, freshness coverage. |
| Task 7 | **Complete.** Focus trap/restore + skip link, shared `ConfirmDialog`, calculator form persistence, demo seed reset, currency-format consolidation. |
| **Platform theme** | **Complete.** The My Plan direction was extracted into shared components and applied across L1/L2/L3. Authority: `docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`. |
| Guided tour | **Complete.** `features/tour/` — replayable, role-specific, route-aware, measured positioning. |
| Alpha assistant | **Complete.** `features/assistant/` — page-aware and grounded; deterministic engine, no generative backend. |
| Deployment | **Prepared, not pushed.** GitHub Pages: `base: './'`, `HashRouter`, Actions workflow. Remote is `github.com/pikafi/evp-demo`. |

**This is a presentation-ready functional demo, not a production platform.** No
backend, no real auth, no database — by design. All data comes from a typed mock
adapter backed by in-memory seeds plus `localStorage`. That is the correct and
complete answer for this scope; do not re-litigate it.

Stack: React 18 + TypeScript + Vite 6 + Tailwind v4 + React Router 6 + Recharts 3.

`npm run typecheck` and `npm run build` both pass. The build prints a
chunk-size warning for a ~965 kB JS chunk; that is Recharts and is a known,
accepted Task 7 concern.

---

## 2. What is in the tree

### Files changed by the visual work — four

| File | Change | Scope |
|---|---|---|
| `src/features/personal/MyPlan.tsx` | Full recomposition plus the reaction layer. ~1,270 lines. | This page only |
| `src/styles/index.css` | Additive token block + 18 keyframes. No shared token's value changed. | Global file, page-scoped effect |
| `src/components/shell/AppHeader.tsx` | **App bar is now Alpha blue** instead of white. | **Every page** |
| `src/components/shell/PrimaryNav.tsx` | Nav inverted for the blue bar: active = white weight + white underline. | **Every page** |

### The page

Rounded white cards on the existing `--color-app` canvas. Three surfaces:

1. **Hero card** — the two figures, the reaction strip, the employer panel,
   progress, and (in a tinted inset panel) the composition circle beside its
   exact figures with a total rule. `presenting`-family mascot at the lower
   right, hovering clear of the corner.
2. **Recommendation card** (Alpha blue) — `每月自提 NT$3,000 → NT$6,000`, the
   projected gain, white CTA, `查看假設`, `guiding-left` mascot at the right edge.
3. **一分鐘總覽 card** — four two-line metric rows with their links.

Then the caveat line, then the demo control (fixed, bottom-centre).

### Colour discipline

Alpha blue appears in exactly two semantic places on this page: the panel
stating `NT$580,000`, and the 71.3% wedge of the circle. Same colour, same
fact. Purple `#8b5cf6` is investment growth only. Orange is the attention tone
used by the `concern` reaction and the goal-status chip. Navy is the employee's
own share. **No gradients anywhere on this page.**

---

## 3. The reaction layer

`MyPlan.tsx` carries a small state machine of emotional reactions. Alpha
responds to the employee's situation with one message, one mascot pose, one
expressive animation, one decoration and one highlighted figure — all keyed off
the same state so they arrive as a single composed event.

| State | Control label | Headline | Pose / entrance | Focus | Decoration | Tone |
|---|---|---|---|---|---|---|
| `steady` | 穩定累積 | 穩穩前進中 | `neutral` / `mood-settle` + idle bob | `NT$814,000` | sparkling dots | inset |
| `milestone` | 公司提撥 | YAY！公司已經幫你累積了一大半 | `celebrating` / `mood-cheer` (two hops) | employer panel **+ circle pulse** | 🎉 + 6 confetti, one-shot | blue |
| `nearly` | 接近目標 | 快到了！ | `guiding-left` / `mood-lean` (leans and holds) | progress bar | drifting chevrons | blue |
| `improved` | 調整有感 | 這一步很有感 | `presenting` / `mood-present` (squash-and-present) | `NT$1,757,000` | rising arrows | blue |
| `concern` | 需要留意 | 唔喔…這點要留意 | `thinking` / `mood-dip` (rise then held droop) | progress bar (amber ring) | rain cloud + droplets | orange |

### Rules this layer obeys

- **No state alters a figure.** All five render identical numbers; only
  emphasis, message and character change. Every message quotes only
  engine-derived values (`16.4 年` is computed as
  `targetRetirementAge − targetAge`, not written in).
- **`concern` is a forward-looking risk**, framed as the same market-volatility
  caveat the page already carries — not a claim that something has gone wrong.
  This profile has no actual shortfall. A genuinely negative demo needs a second
  seed profile, which is a data change nobody has authorised.
- Five states, **three tones**. They are distinguished by decoration and
  character, not by five accent colours.

### The demo control

`MoodDemoPanel` — fixed pill, bottom-centre, tagged 展示狀態 in the same orange
the role switcher uses.

- One click per state. Active state is a solid blue fill with `aria-pressed`.
- **Clicking the state you are already on replays it** — a `nonce` increments on
  every press.
- `✕` collapses it to a single pill; clicking that restores it.
- **`DEMO_REACTIONS = false`** at the top of `MyPlan.tsx` removes it entirely.
- Labels are 4 characters so all five fit at 1024px without scrolling.

### How replay works — and the trap in it

Every reaction element carries `key={…-${mood}-${nonce}}`. Changing state
remounts it, which restarts its CSS animations. No reload, no timers.

> **Keying an element also remounts its page-load reveal.** That caused
> `NT$1,757,000`, the employer panel and the progress fill to go blank for up to
> 1.3s after every state switch while their original delays elapsed. The reveal
> is now gated behind `const boot = nonce === 0`. **If you add another keyed
> reaction target that also carries a `BEAT`-delayed animation, gate it the same
> way** or it will flash empty.

### Reduced motion

Verified live by overriding `matchMedia`: **zero** running animations, every
figure at its exact value, progress at full width, all surfaces at opacity 1,
mascot `transform: none`, confetti suppressed. State switching still changes
message and pose — the reaction is delivered, just statically. Handled in the
component (animations are simply not attached), not by the global
`prefers-reduced-motion` duration override.

---

## 4. The financial contract — do not break

Real seed values from `MOCK_EMPLOYEE_PROFILE` in `src/data/mock/l3.ts`. All are
asserted present in the rendered DOM:

`NT$814,000` current assets · `NT$580,000` employer / `71.3%` ·
`NT$190,000` employee / `23.3%` · `NT$44,000` growth / `5.4%` ·
`33.9%` progress · `NT$2,400,000` target · `48.6` projected age ·
`NT$3,000 → NT$6,000` monthly self-contribution · `NT$1,757,000` projected gain ·
`NT$9,000` monthly total · `+NT$12,500` monthly change · `819.3 萬` preparation
preview · latest transaction with full detail · `穩健型 (RR4)` ·
`預估可達成目標`.

Also non-negotiable:

- Both `<Disclosure>` blocks (`查看推估依據`, `查看假設`) and their copy verbatim,
  including the 5.0% assumed-return wording and the `此為估算值，非保證報酬`
  clause on each.
- The four in-page links: `/l3/planning/retirement`,
  `/l3/portfolio/performance`, `/l3/planning/progress`,
  `/l3/portfolio/transactions`.
- The `資料更新時間` freshness stamp and the closing caveat line.
- `NT$1,757,000` is the engine difference (`1,757,204.xx`) rounded to the nearest
  thousand **for display only**. Both engine results are untouched.
- The legacy contribution-gap heuristic (`index.html:3094`) that derives the
  NT$3,000 recommendation.
- The distinction between the calculator's 5.0% assumption and the portfolio
  model's expected return. Never imply guaranteed returns.

### The composition circle must stay data-driven

All three wedges start at `M 50 50` (same centre), share one radius, sweep
angles generated from their own percentages, and sum to 360°. Changing any
figure changes only the proportions — no wedge is positioned by hand.

**At rest the chart is contiguous and every wedge carries `transform: none`.**

Two emphases are permitted, and both preserve that:

1. `mood-pie` — a brief scale of the whole `<g>` about its own centre, moving
   every wedge together.
2. **Hover lift** (added later, on explicit instruction) — the hovered wedge
   translates outward along **its own bisector**, an offset computed from the
   same angles that drew it, and returns on leave. The other wedges dim to
   0.72 rather than the hovered one brightening, because the wedge colours
   carry meaning.

> ⚠️ **This relaxes an earlier rule.** A previous pass had a *static* exploded
> slice and it was removed on instruction. The distinction that makes the
> hover acceptable: the explosion is **transient and input-driven**, so the
> chart at rest still reads as one whole and can never be left in a state that
> misrepresents the split. A permanent offset is still forbidden.

Geometry note: `r` now reserves `POP` (4 viewBox units) of headroom and the
reveal mask is widened by the same amount, so a lifted wedge is clipped by
neither the viewBox nor the draw-in mask.

---

## 5. Responsive

| Width | Hero card |
|---|---|
| ≥ 1280 (`xl`) | Two columns — figures left, inset circle panel right. Both mascots visible. |
| 1024–1279 | **Stacks.** Figures full width (capped 30rem), circle panel below, `presenting` mascot to its right. |
| < 1024 | Single column throughout. Hero mascot hidden (`lg:block`). |

> The two-column hero waits for `xl`, not `lg`. At 1024 the inset panel claimed
> 568px and squeezed the figures column to 272px — `NT$814,000` (363px at 64px)
> **overflowed its own grid column** and the reaction message wrapped to three
> lines. Do not move this breakpoint back to `lg` without re-measuring.

Verified at 1440 and 1024: no horizontal overflow, no console errors.

Below 1024px is still Task 7 territory and has not been audited.

---

## 6. Active assets

| Purpose | Path |
|---|---|
| **Mascot pose library** (7 poses, 1024², transparent) | `src/assets/brand/mascot/` |
| Pose contact sheet and usage rules | `src/assets/brand/mascot/README.md` |
| Original single-pose reference | `src/assets/brand/friendly_white_robot_mascot.png` |
| Current visual direction | `docs/L3_MY_PLAN_VISUAL_DIRECTION.md` |
| Design tokens | `src/styles/index.css` |
| Page | `src/features/personal/MyPlan.tsx` |

My Plan uses five poses: `neutral`, `presenting`, `guiding-left`,
`celebrating`, `thinking`. `guiding-right` and `peeking` are unused here.
All poses are preloaded on mount so switching state never flashes.

Read the pose library's README before adding poses — the set is generated from a
parametric rig in `src/assets/brand/mascot/source/`, and the PNGs are outputs.
**Do not edit the PNGs.** Never mirror a finished pose; the lighting is authored
in stage space.

The original 1.48 MB single-pose asset is no longer loaded by My Plan — the two
bundled poses total ~167 kB.

---

## 7. The shared shell change

**The app bar is Alpha blue on every page.** This is the only thing the visual
work has changed outside My Plan. It was requested explicitly, and verified on
L3 Portfolio and L2 Overview.

- The right-hand controls (help, notifications, role switcher, user menu) keep
  their white surfaces — white pills on blue stay legible and their dropdowns
  are untouched.
- `PageTabs` is unchanged; it sits below the bar on white and still uses blue.
- Reverting is two files: `AppHeader.tsx` and `PrimaryNav.tsx`.

---

## 8. Also in the tree, never visually approved

Predates all of the above; leave alone unless asked:

- `src/features/personal/PortfolioOverview.tsx` — Phase 1 content/hierarchy
  changes (the `投入本金 + 投資成長 = 目前資產` equation).
- `src/features/company/Overview.tsx` — Phase 1 changes (participation
  interpretation line, per-department coverage, 查看尚未參與員工 action).
- `src/components/ui/Button.tsx` — hardcoded hover hex replaced by
  `--color-brand-primary-hover`, same rendered value.

Note `MyPlan.tsx` no longer imports `ButtonLink`. Its blue card needs a white
pill, and `Button`'s variants are all coloured fills — overriding one by class is
unreliable because the utilities have equal specificity and the winner depends on
CSS source order. The page renders its own `WhiteCta` rather than adding a
variant to the shared component.

---

## 9. Rejected directions — do not rebuild

Each has been tried and ruled out. Compressed history; the reasoning is settled.

1. Warm cream / peach startup styling.
2. Pastel "cute startup" styling (`docs/archive/visual-history/VISUAL_DIRECTION_V2.md`).
3. Generic white enterprise dashboard with decorative robot details.
4. Faint sci-fi decoration over an unchanged corporate layout — arcs, nodes,
   glows, watermarks that leave the page silhouette untouched.
5. **Pale 3D background arches.** Specifically disliked.
6. **A gradient blue hero.** Called tacky; flat solid colour replaced it.
7. **Three theatrical full-bleed colour chapters** with giant curved
   boundaries and blob geometry — read as an editorial fashion spread, not a
   product.
8. **Neon cyan and finance green as accents.**
9. **A permanently exploded pie slice** (see §4).
10. Separating the composition chart from its figures.
11. Gaming UI, neon overload, scan lines, glassmorphism everywhere.
12. Treating "cute" as pink, yellow, lavender or childish — no confetti
    scattered page-wide, no stickers.

Note item 12 has been *relaxed*, not reversed: the reaction layer is
deliberately expressive and playful. The boundary is now "do not make the
financial information confusing, do not make the interface incoherent, do not
patronise the user."

---

## 10. Commands

Run from `/Users/pikafi/Desktop/ /EVP/evp-app`. **Quote the path** — its parent
directory name is a single space.

```bash
cd "/Users/pikafi/Desktop/ /EVP/evp-app" && npm run dev
```

```bash
cd "/Users/pikafi/Desktop/ /EVP/evp-app" && npm run typecheck
```

```bash
cd "/Users/pikafi/Desktop/ /EVP/evp-app" && npm run build
```

`npm run dev` is configured for `http://localhost:4180`; if that port is busy
the tooling assigns another — read the actual port from the startup output.
`.claude/launch.json` (one level up, in `/EVP/`) has an `evp-app` entry.

**Reaching the page:** sign in as **L3 員工** from the demo role picker, complete
or skip L3 onboarding, then go to `/l3/plan`. To skip onboarding directly:

```bash
# in the browser console
localStorage.setItem('evp.demo.role','L3');
localStorage.setItem('evp.onboarding.L3', JSON.stringify({role:'L3',currentStep:5,completedSteps:[0,1,2,3,4,5],data:{},usedDemoData:true,completedAt:'2026-07-29T10:00:00'}));
location.href='/l3/plan';
```

---

## 11. Known concerns

Carried forward honestly; none is a blocker.

- ~~**`接近目標` sits awkwardly against 33.9%.**~~ **Resolved.** The mood engine
  now separates funded progress from projected timing: `快到了` is owned solely
  by funded progress (≥70%), and finishing early is a distinct
  `ahead-of-schedule` state. At 33.9% the page says 進度比預期更快, not 快到了.
- ~~**`concern` has no real event behind it.**~~ **Resolved.** Warnings are now
  cause-specific (`projected-shortfall`, `missed-contribution`,
  `asset-decline`, `pace-slower`, `stale-data`), each with its own trigger,
  copy and highlighted metric.
- **The reaction strip adds ~110px to the hero card.** Progress now sits close
  to the fold at 1024.
- **The idle bob runs on only three of five states.** `nearly` and `concern`
  rest at an offset (leaning, drooping) and a loop would fight that.
- **The demo control overlaps the bottom of the circle panel at 1024.**
  Inherent to a fixed bottom control; `✕` collapses it. Docking it top-right is
  an easy alternative if it gets in the way during a presentation.
- **Backgrounded-tab animations.** Card and mascot entrances start at
  `opacity: 0` with `fill: both`; browsers pause CSS animations in hidden tabs,
  so a page loaded in the background stays invisible until focused. Standard
  behaviour, nobody sees it — but `useCountUp` has an explicit `setTimeout`
  fallback for the same class of problem because rAF is suspended entirely.
  Entrances have no equivalent fallback.
- **`預估可達成目標` uses the blue chip tone**, not green, since finance green is
  ruled out. Positive status and neutral brand therefore share a colour family.
  Fine with one status; would not scale to a page with several.
- **The demo-state controller and the assistant launcher share the bottom
  edge.** The launcher is docked bottom-right at `bottom-20`, above the
  centred demo pill; measured clear at 1440 and 1024. Narrower widths were not
  tested — below 1024 is out of scope.
- **Pie-slice hover is mouse-only.** The exact figures sit in the legend
  beside the chart, so nothing is lost by keyboard or touch, but there is no
  touch equivalent of the lift.
- **Stale-data staleness is measured against a fixed fixture date.** The seed
  stamp is 2026-07-06; as real time passes it will eventually cross the
  60-day warning threshold and take over the page. Thresholds are deliberately
  generous, but refresh the fixture before a presentation.

---

## 12. What is not authorised

- ~~**Do not propagate this design to L1, L2 or the rest of L3.**~~ **Superseded.**
  A platform theme was subsequently commissioned and built: see
  `docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`, which is now the authority for
  everything shared across pages. My Plan's *layout* and *thresholds* still must
  not be copied onto other pages — only the extracted system is shared.
- Tasks 6 and 7 are complete, as are the guided tour and the Alpha assistant.
  Nothing in the Task 0–7 numbering remains outstanding.
- Do not restart the layout, and do not return to any direction in §9.
- **Do not replace `HashRouter` while GitHub Pages is the deployment target.**
  It is there because Pages has no rewrite rules, not as a preference.
- **Do not reuse L3 My Plan's retirement thresholds on any other page.** Each
  page owns its own evaluator: `platformPulse` (L1), `workforcePulse` (L2).
- **Do not give the assistant knowledge of its own.** It may only state what a
  page published through `PageContext`; warnings are the page's own
  `Reaction`, restated verbatim.
