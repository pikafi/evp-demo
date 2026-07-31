# Alpha Platform Design System

**Status: ACTIVE — this is the visual and interaction authority for the platform.**

Supersedes, for anything shared across pages:

| Document | Standing now |
|---|---|
| `docs/L3_MY_PLAN_VISUAL_DIRECTION.md` | Still authoritative for the **L3 My Plan page specifically**. This document generalises it; where they disagree about a shared component, this one wins. |
| `docs/VISUAL_DIRECTION_V2.md` | Superseded. The warm cream/mint/peach palette it proposes is not the platform palette. |
| `docs/UX_BRAND_VALUE_AUDIT.md` | Historical. Its Phase 0 token additions are folded in below. |
| `docs/EVP_Brand_Value_Package/*` | Brand source material. Palette values below trace back to it. |
| `docs/archive/*` | Archived. Must not override current implementation. |
| `CURRENT_PROJECT_HANDOFF.md`, `VISUAL_REDESIGN_HANDOFF.md` | Preserved unchanged as project history. |

Everything below was extracted from the shipped L3 My Plan direction and is
now implemented in shared code. The point of the extraction is that a page
should get the platform look by *using the shared components*, not by copying
class strings.

---

## 1. What the platform should feel like

Friendly, expressive, playful where it helps, and financially clear. Alpha
looks at someone's money and has a reaction to it — that reaction is the
product's personality, and suppressing it to look conventionally corporate
would remove the thing that makes this platform recognisable.

Playfulness and slightly childish energy are allowed. The boundaries are only
these four:

1. **Financial information stays legible.** A figure is never obscured,
   delayed behind an animation, or made hard to read for the sake of a mood.
2. **Reactions match real causes.** A message may only state something the
   numbers actually support.
3. **Copy must not patronise or alarm.** No congratulating someone for
   existing, and no manufactured urgency.
4. **Decoration and motion stay coherent.** One decoration per reaction, one
   dominant figure per page, one motion vocabulary.

---

## 2. Colour roles

Defined in `src/styles/index.css` under `@theme`. Never hard-code a hex in a
component.

### Brand and meaning

| Role | Token | Meaning — the same colour always means the same thing |
|---|---|---|
| Alpha blue | `--color-blue-600` `#2563eb` | The employer's money, the primary action, positive progress |
| Soft blue | `--color-blue-100` | The `bright` reaction surface, positive pills |
| Ink navy | `--color-ink-navy` `#14213d` | Headings and hero figures; the employee's own contribution in composition charts |
| Investment purple | `--color-purple` `#8b5cf6` | Investment growth, and only that. Far enough from blue in hue to stay legible at a 5% slice, and clear of the warning ramp |
| Warning amber | `--color-orange-600` / `--color-orange-100` | The `attention` tone. Something needs looking at |
| Danger red | `--color-red-600` | Failures and destructive actions only. Never used for a market decline — a fall in value is `attention`, not an error |
| Positive green | `--color-green-600` | Gains in operational tables |

### Surfaces

| Role | Token | Use |
|---|---|---|
| Canvas | `--color-app` `#f5f7fa` | The page background |
| Surface | `--color-surface` | Cards |
| Inset | `--color-inset` `#f5f8ff` | A tinted seat *inside* a card, and the `calm` reaction surface |
| Silver | `--color-silver` | Progress track, hairlines |
| Line | `--color-line` | Dividers and rules |

### Risk series

`RR3` blue / `RR4` green / `RR5` red, from `--color-rr3/4/5`. This mapping is
CVD-validated and carried over from the legacy build. **Do not restyle it.**

---

## 3. Typography

| Step | Token | Use |
|---|---|---|
| Hero | `text-hero` 52/56 | The one dominant figure on a page. At most one per page |
| Display | `text-display` 32/40 | KPI figures in a strip |
| H1 | `text-h1` 28/36 | Page title |
| H2 | `text-h2` 22/30 | Reaction headline, card section titles |
| H3 | `text-h3` 18/26 | Card headers, metric values |
| Body | `text-body` 15/24 | Default |
| Small | `text-small` 13/20 | Evidence, detail lines, disclosures |
| Label | `text-label` 12/16 600 | Chips, KPI labels |

**Every money or percentage figure carries `tnum`** (tabular numerals) so
columns align and a counting figure does not jitter.

If a second figure on a page wants hero size, the page has not decided what it
is for.

---

## 4. Card system

`src/components/ui/Card.tsx`. Four tones:

| Tone | Radius | Treatment | Use |
|---|---|---|---|
| `default` | 20px `--radius-panel` | White, soft shadow, **no border** | The everyday surface |
| `brand` | 20px | Filled Alpha blue | The page's single most important recommendation or action. One per page |
| `inset` | 28px `--radius-inset` | Tinted, no shadow | A grouping *inside* a card — a chart and its figures |
| `hero` | 36px `--radius-hero` | White, soft shadow | A page's dominant composition only |

Shadow is `--shadow-card`: a hairline contact shadow plus a wide, very low
opacity ambient shadow. This replaced the previous 1px border, which read as
ruled paper.

**Rules**
- One coherent concept per card.
- Never nest cards more than one level deep. Use `tone="inset"` instead of a
  second card — nested cards are what made the legacy build feel filed.
- Padding is 24px (`p-6`). Hero compositions may set their own.
- Rules, not boxes: separate summary rows with hairlines, not sub-cards.

---

## 5. Spacing and shape

| Purpose | Value |
|---|---|
| Between sections on a page | `space-y-6` (L3) / `space-y-10` (dense L1/L2 pages) |
| Card padding | 24px |
| Control radius | full (`rounded-full`) for pills, actions and progress tracks |
| Panel radius | 20px |
| Inset radius | 28px |
| Hero radius | 36px |

The full-radius control language — pills, the primary action, the progress
track — is most of what keeps the platform reading as friendly rather than
filed. Keep it.

---

## 6. Buttons, pills and controls

- **Primary action**: `Button`/`ButtonLink` `variant="primary"`. One per page
  or workflow step.
- **On a brand card**: a white pill. `Button`'s variants are all coloured
  fills and overriding one by class is unreliable, because the utilities have
  equal specificity and the winner depends on CSS source order.
- **Status pill**: `Pill` from `@/components/platform/figures`, tones
  `neutral` / `positive` / `attention` / `brand` / `onBrand`.
- **Disclosure**: `Disclosure` (native `<details>`). Every projection must have
  one stating its assumptions.

---

## 7. Chart styling

`src/components/charts/theme.ts` holds every series colour, axis, grid and
tooltip style. `ChartPanel` wraps a chart with its title, **unit, period and
freshness stamp** — required by `09_CHART_AND_DATA_REQUIREMENTS.md` and not
optional.

**Charts must stay data-driven.** The composition circle on My Plan is the
reference: every wedge is generated from its own percentage, all wedges share
a centre and radius, and each starts where the last ended. No wedge is
positioned by hand, so changing a figure changes the proportions and nothing
else. Any emphasis must move the whole group, never a single slice, or the
chart stops being contiguous.

Use `DataLegend` so the legend carries **exact figures**, not just colours. A
legend that names a colour and makes the reader estimate the amount off the
chart is not doing its job.

---

## 8. Mascot usage

Assets: `src/assets/brand/mascot/` — `neutral`, `presenting`, `guiding-left`,
`guiding-right`, `peeking`, `thinking`, `celebrating`.

**Do not place mascots everywhere by default.** Use one only where it:

- guides the user to something,
- celebrates a real milestone,
- explains a recommendation,
- reacts to meaningful progress,
- softens a warning,
- or carries a demo moment.

**Never render a mascot without a message.** The strip carries the words; a
character reacting to nothing is decoration pretending to be meaning. The
mascot is always `aria-hidden` — nothing is lost if it is absent.

| Pose | Reads as |
|---|---|
| `neutral` | Nothing to report; steady |
| `celebrating` | A genuine milestone |
| `presenting` | Explaining something |
| `guiding-left` / `guiding-right` | Pointing at adjacent content |
| `thinking` | A real setback worth considering |
| `peeking` | Checking something; mild concern |

---

## 9. Reaction states

Contract: `src/components/platform/reactionModel.ts`.
Rendering: `src/components/platform/Reaction.tsx`.

A reaction is one composed event with a fixed structure:

```
id · severity · tone
headline            what happened
body                the exact figures that make it true
reassurance?        what Alpha does next  (warnings only)
pose · entrance · idles · decor
focus               which figure on the page to ring
usesDemoData · demoLabel
```

### The four rules every page evaluator signs

1. **One trigger, one message.** If two facts are true, they are two reactions
   with a priority between them — never one vague positive blur. Accumulating
   a lot, finishing early, accelerating, receiving a large employer
   contribution and gaining from a recommendation are five different facts.
2. **Every warning names its cause,** in the headline or first sentence.
   "Markets can fall" is not a cause. A cause is something that happened.
3. **Reassurance says what Alpha does,** never what it guarantees.
4. **No reaction may change a figure the page displays.**

### Severity and priority

`warning` outranks every positive state. `notice` does not — it sits below the
positives but above the neutral floor, so a fortnight-old timestamp cannot
displace real news while still being seen. Every evaluator terminates in a
neutral state that always matches, so evaluation never fails.

### Warning and reassurance language

Use: 持續更新 · 協助檢視 · 根據最新資料重新推估 · 提供可調整的下一步

Never: guaranteeing a target will be reached · claiming losses can be
prevented · telling the user there is nothing to worry about · implying the
system is always correct.

### Thresholds are per page, and are not shared

Each page owns its evaluator and its own threshold object:

| Page | Evaluator | Thresholds |
|---|---|---|
| L3 My Plan | `domain/engines/planMood.ts` | `MOOD_THRESHOLDS` |
| L1 Overview | `features/l1/platformPulse.ts` | `PULSE_THRESHOLDS` |
| L2 Overview | `features/company/workforcePulse.ts` | `WORKFORCE_THRESHOLDS` |

**Do not reuse retirement thresholds outside My Plan.** An employee's funded
progress and a platform's allocation drift are different quantities; sharing a
number between them would be a coincidence dressed up as a rule. The one
number that legitimately recurs is the 3% allocation drift, which is a
standing operational threshold of the product, not a page-level judgement.

All thresholds live in one named object per page. Never scatter them through
JSX.

---

## 10. Animation

Durations and easing: `MOTION` in `reactionModel.ts`.

| Movement | Duration |
|---|---|
| Card/panel entrance | 640ms |
| Figure landing | 520ms |
| Reaction strip | 460ms |
| Mascot entrance | 900ms |
| Focus ring | 1500ms |
| Mascot idle loop | 4200ms |
| Hover / colour change | 200ms |

Easing is `cubic-bezier(0.16,1,0.3,1)` — decelerating with a slight overshoot.

**Principles**

- Motion explains causality. On My Plan the blue wedge finishing is the cue
  for the blue employer panel to land, and the shared colour carries the
  connection. Animation that is merely decorative should be cut.
- A page-load reveal runs **once**. Replays animate only the reaction.
- One decoration per reaction. `confetti` fires once and never loops; the rest
  are slow ambient loops.

### Reduced motion

Two layers, both required:

1. `index.css` collapses all animation under `prefers-reduced-motion: reduce`.
   This is a safety net.
2. Components ask `usePrefersReducedMotion()` and render the **end state
   directly** — full circle, exact figures, filled progress. A component that
   only relies on the net flashes through a compressed animation.

Nothing may ever be behind an animation. Under reduced motion the page must
still show every figure.

---

## 11. Demo mode

This is a presentation product. Any state-dependent behaviour must be
reachable in one click, in front of an audience, without a reload.

`DemoController` from `@/components/platform/DemoController` provides the
contract:

- Every state is one button.
- **Pressing the active state replays it** — pages get this by composing
  `useReplay()`'s nonce into their React keys.
- **Automatic mode is first and always available**, so the honest reading of
  real data is never buried behind the demo.
- **Synthetic states are marked twice**: an orange dot on the button, and a
  `展示情境：…` badge inside the reaction strip.
- The whole control collapses to a pill, and a page removes it by not
  rendering it. Each page has a `DEMO_REACTIONS` constant for exactly this.

**Demo scenarios patch the evaluator's input, never the page's figures.** The
reaction is then produced by the same trigger function automatic mode uses, so
demo copy and real copy come from one code path. Because a demo message can
therefore state a figure the page does not show, the badge is not optional
styling — without it the message reads as a fact about the user's money.

---

## 11a. Shell affordances (Task 6)

Three shell controls carry cross-role behaviour. They are floating panels, so
they use `--shadow-float` + `rounded-control-lg` — **not** `Card`.

| Control | Behaviour |
|---|---|
| `CommandMenu` | ⌘K / Ctrl-K. Indexes the role's own navigation model plus scope-filtered adapter data. Escape closes from anywhere, not only from the input. |
| `NotificationMenu` | Read receipts persist to `localStorage`. Unread shown per row and in the badge. |
| `HelpDrawer` | Current section resolved from the navigation model; FAQ filtered by role. |

**A link must resolve to a route its reader may enter.** Destinations come from
the role's own navigation model or from role-keyed adapter data — never from a
hand-maintained table. A role with no legal destination gets *no link*, not a
broken one. This is the rule that the original notification seeds broke: every
one pointed at `/l1/...`, so an L2 administrator's only notification led to the
403 page.

**Display names always read `employee.name`.** The adapter has already replaced
it with the masked label for an organization scope (DEV_10 L1-4). Never prefer
`maskedName` in a component — the seed rows carry that field regardless of
scope, so preferring it masks L1 too.

### Pagination

Deliberately not built. No dataset in the demo reaches a size where paging aids
comprehension — the largest table is 14 employees, and 2 organizations. Search,
filtering and sorting cover the need at this scale, and a pager that always
reads "1 / 1" is noise. Revisit if seed sizes grow.

## 11b. Accessibility and persistence (Task 7)

**Modal surfaces owe three things**, provided by `useModalFocus`: focus moves
in on open, Tab is trapped inside, and focus returns to the opener on close.
`aria-modal="true"` without a trap is a promise to assistive technology that
the page behind is inert — do not make it without keeping it.

**A skip link is the first focusable element on every page** (`AppLayout`),
targeting `#main-content`. Without it a keyboard user tabs the whole header on
every navigation.

**Never suppress a focus outline** on a control the keyboard can reach. The
global `:focus-visible` rule is the platform's focus state.

**Confirm consequential actions** with `ConfirmDialog` — one shared dialog, so
every destructive action asks the same way. `tone="danger"` is for genuinely
destructive actions only; red stays reserved per §2. Reversible navigation and
read-only actions must not confirm, or users learn to dismiss confirmations.

**Persist form state** with `usePersistentState` wherever a user tunes more
than one or two inputs. Stored under `evp.form.*`, so 重設示範資料 clears it
with everything else. Always pass a validator — a stored value outlives the
shape it was written for.

**Money is formatted by `@/lib/format`.** Never hand-build `NT$${x.toLocaleString()}`
in a component; `formatCurrency` exists so the convention changes in one place.

## 11c. Guided tour (post-Task-7 extension)

A replayable product tour, separate from onboarding. `src/features/tour/`:

| File | Owns |
|---|---|
| `anchors.ts` | `data-tour` id constants + `anchor()` helper |
| `tours.ts` | Role step content — copy and targets only |
| `tourModel.ts` | Step/definition types |
| `useTourState.ts` | Persistence at `evp.tour.state`, keyed by role |
| `TourProvider.tsx` | Controller: stepping, route navigation, target waiting |
| `TourOverlay.tsx` | Spotlight, measured positioning, card |

**Anchor by attribute, never by coordinates.** Every position derives from the
target's own `getBoundingClientRect()`. The legacy walkthrough hard-coded
`left: 240, top: 120` against a sidebar that no longer exists — that is how a
tour rots. Placement is a *preference*; the clamp into the viewport runs last
and unconditionally.

**A component that can be a tour target must forward `data-tour`.** `Card`
declares it explicitly rather than spreading arbitrary props: JSX spread does
not excess-property-check, so an un-forwarded attribute compiles cleanly and
then vanishes, leaving the tour hunting a target that is not in the DOM.

**Tour state is stored separately from onboarding state.** Replaying the tour
must never require resetting onboarding. Keyed by role, because a demo persona
switches between L1/L2/L3 and each has its own tour.

**Restore focus to a control that still exists.** A menu item that launches the
tour unmounts when its menu closes, so entry points register their *persistent
trigger* (the Help button, the user-menu button) as the focus-restore target.

**Mascot on at most three cards per tour** — opening, one middle beat, and the
celebrating finish. A character on every step is wallpaper.

## 11d. Alpha assistant (post-Task-7 extension)

`src/features/assistant/`. A page-aware, permission-aware assistant with **no
generative backend** — and nothing in the UI may imply otherwise.

| File | Owns |
|---|---|
| `assistantModel.ts` | `PageContext` contract, `AssistantAnswer` shape |
| `glossary.ts` | Platform terms, defined as *this product* uses them |
| `responseEngine.ts` | Deterministic intent matching + answer composition |
| `assistantService.ts` | `demo` / `live` boundary, mirroring the data adapter |
| `AssistantProvider.tsx` | Registry + controller + capability filtering |
| `AssistantPanel.tsx` / `AssistantLauncher.tsx` | Docked panel, header control |

**The assistant may only say what a page told it.** It never reads the DOM and
never re-derives a figure. Pages publish a memo-free `PageContext` via
`useRegisterPageContext`; unregistered pages fall back to navigation help built
from the `NAVIGATION` model. If a page has not published a fact, the assistant
says it cannot answer.

**Warnings are the page's own `Reaction`, restated verbatim.** The reaction
engines already carry cause-specific headlines, source metrics and
non-guaranteeing reassurance. Re-writing that in the assistant would create a
second, unreviewed voice for the same event.

**Capability filtering happens once, in the provider** — never in the engine.
Route actions are dropped unless the role holds the capability *and* the route
sits under the role's own prefix. A future live model cannot be trusted to
respect permissions, so the filter must stay outside it.

**The registry compares by value, not identity.** Page contexts are built from
engine results that are rebuilt every render; requiring stable identities would
have been a trap that manifests as an infinite render loop.

**Disclosure once, in the header.** Per-answer chips are reserved for `demo`
provenance, so a badge's *absence* is meaningful.

## 12. Responsive behaviour

Verified at 1440px and 1024px; 1024 is the supported minimum.

- Mascots are `hidden lg:block`. They are decorative, so dropping them below
  1024 costs nothing.
- KPI strips: `sm:grid-cols-2 xl:grid-cols-4`, with dividers only at `xl`.
- Wide content — tables, charts — scrolls inside its own container. The page
  body never scrolls horizontally.
- The persona label in the role switcher is dropped below 1280px so six nav
  items still fit at 1024.
- The demo controller scrolls horizontally inside its own pill.

---

## 13. What to reuse, and what not to

**Reuse**

- `Card` and its four tones for every surface.
- `HeroFigure`, `MetricRow`, `ProgressTrack`, `DataLegend`, `Pill` from
  `@/components/platform/figures`.
- `ReactionStrip`, `MascotReaction`, `focusRing`, `Decoration`.
- `DemoController` for any state-dependent page.
- `usePrefersReducedMotion`, `useReplay`, `useCountUp` from `@/hooks/useMotion`.
- `SectionPage`, `PageHeader`, `ChartPanel`, `Disclosure`, `Button`.

**Do not reuse**

- My Plan's **layout**. The hero-card composition belongs to that page. A
  dense operational table must not be forced into it.
- My Plan's **thresholds**, anywhere.
- My Plan's **reveal choreography** (`BEAT`). Each page stages its own, or
  none.
- The mascot as a default page ornament.

### Page-specific flexibility

Pages keep their own composition, their own reveal timing, their own reaction
vocabulary, and their own decision about whether a mascot appears at all. What
they share is the surface language, the figure vocabulary, the reaction
contract, the motion tokens, and the demo behaviour.

A page that only reports figures — a trade blotter, an audit log — should use
the shared surfaces and **no reaction at all**. Silence is a valid design.
