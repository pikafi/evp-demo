# L3 MY PLAN — CURRENT VISUAL DIRECTION

> **Scope note (added when the platform theme was extracted):** this document
> is still the authority for the **L3 My Plan page specifically** — its
> composition, its reveal choreography, and the reasoning behind both.
>
> For anything **shared across pages** — colour roles, the card system,
> typography, the reaction contract, mascot rules, motion tokens, demo-mode
> requirements — the authority is now
> **`docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md`**. Where the two disagree about a
> shared component, that document wins. This page's layout and thresholds are
> deliberately *not* generalised: they belong here and must not be copied onto
> other pages.

> **Status: this direction has been chosen and built.** The concept round in §7
> closed — three mockups were produced, **示意 A (the hero-card composition)** was
> approved, implemented, and refined over four further passes. §2 and §5 below
> describe the *old* page they were written against and are kept only as the
> reasoning behind the current one.
>
> For what is actually in the tree — files, tokens, the reaction layer, the
> shared blue app bar, responsive breakpoints and known concerns — read
> **`VISUAL_REDESIGN_HANDOFF.md`** at the app root. This file remains the
> authority on *why* the page looks the way it does and on the principles any
> further change must respect.

## 1. Authority and scope

This is the current visual-design authority for **L3 My Plan**.

It supersedes conflicting visual recommendations in:

- `BRAND_AND_VISUAL_DIRECTION.md`
- `BRAND_AND_VALUE_IMPLEMENTATION_PROMPT.md`
- `VISUAL_DIRECTION_V2.md`
- `FINAL_BRAND_IMPLEMENTATION_BRIEF.md`
- the visual recommendations in `UX_BRAND_VALUE_AUDIT.md`

Those files remain useful as history, factual audit, or technical context. They do not control the next visual concept.

`VISUAL_REDESIGN_HANDOFF.md` remains authoritative for project status and rejected attempts. `CURRENT_PROJECT_HANDOFF.md` remains authoritative for the wider product except where it marks content as superseded.

The L3 My Plan implementation is now **built and reviewed**. It must still not
be propagated to any other page — see `VISUAL_REDESIGN_HANDOFF.md` §12.

Anything further must leave untouched: routes, calculations, permissions,
adapters, data models, workflows, data freshness, contribution logic, retirement
logic, and the exact figures in §6.

---

## 2. Diagnosis — HISTORICAL

> This was written against the page as it stood *before* the redesign. It is the
> reasoning that produced the current direction, not a description of the page
> today. Every problem listed here has been addressed.

The page has **brand ornament without brand architecture**.

It is functional and cleaner than the previous demo, but still reads as a generic corporate dashboard with robot decoration added afterwards.

Key structural problems:

- same-width rounded rectangles stacked on one left edge
- Alpha blue used mainly as an accent rather than meaningful territory
- a generic title, subtitle, and timestamp row shared with other screens
- a mascot that can be removed without changing the composition
- repeated semicircle and arch motifs used for unrelated information
- large pale background arches that look decorative, bulky, and ambiguous
- too many competing hero objects instead of one connected story

The answer is not simply “make the top blue.” Without a stronger concept, that could become a generic fintech dashboard in Alpha colours.

---

## 3. Settled identity

The interface must remain:

- Alpha blue and white
- cute futuristic
- character-led
- financially credible
- clear about the employer benefit
- calm, precise, and usable
- recognisably Alpha even without the logo

Avoid:

- pink, peach, yellow, lavender, or warm-pastel startup styling
- generic enterprise-dashboard composition
- neon, gaming, crypto, or sci-fi control-panel aesthetics
- childish edtech styling
- copying another product
- stickers, emoji, novelty effects, or decorative gradients as a substitute for design

“Gen Z” does not mean memes or chaos. It means a younger design eye: bolder composition, stronger contrast, fewer unnecessary containers, confident whitespace, deliberate asymmetry, and one memorable decision.

The standard is a young graphic/product designer working inside a highly capable modern product team. Professional does not have to mean joyless; cute does not have to mean childish.

---

## 4. Visual principles

### One composition, not a dashboard stack

The first viewport should feel like one designed composition. Below it, use lighter editorial grouping instead of another sequence of equal full-width cards.

Prefer open sections, unequal widths based on importance, thin dividers, exact labels, controlled spacing, and only one or two meaningful visual objects.

### Every major shape must mean something

Do not use arches or curves merely because they look futuristic.

- **Progress toward a target** may use a directional or incomplete form: an arc, trajectory, line, or another controlled progress treatment.
- **Composition of a total** should use a complete form: a full circle, donut, or another clearly whole object divided into parts.

For `資產組成`, employer contribution, employee contribution, and investment growth form one total. A full-circle or equivalent complete-form visual is more appropriate than another semicircle.

Do not repeat the same arch language across unrelated sections.

### Employer contribution is structural

Employer contribution is not secondary fine print. It is the largest source of current assets and the clearest expression of EVP value.

The relationship between total assets and employer-funded value should be immediately understandable through the composition, not only through a label or pill.

### The mascot must affect the layout

Use the official mascot once. It should guide, present, reveal, or support the key interpretation or recommendation through overlap, spacing, alignment, boundary-breaking, or directional relationships.

Do not invent poses, redraw or recolour it, fake pointing with CSS, distort it, crop it aggressively, place it in a square icon box, use it as a tiny sticker, or isolate it in a chatbot-style card.

The available asset is front-facing and neutral. Integration must come from the page reacting to the mascot, not from pretending the mascot has a pose that does not exist.

### Blue must own meaningful territory

Alpha blue should define part of the page architecture rather than appear only on buttons and chart strokes. This does not automatically require a full-width blue hero. The blue area needs a clear conceptual role.

Meaningful content should remain aligned to the existing product grid even if a background treatment extends beyond it.

---

## 5. Do not preserve by default — HISTORICAL

> The list below names elements of the *pre-redesign* page. All of them are gone.
> It is retained so a future session does not reintroduce them; the live
> equivalent is the rejected-directions list in `VISUAL_REDESIGN_HANDOFF.md` §9,
> which is longer and current.


- the giant white console
- the large pale 3D background arches
- the detached floating recommendation card
- the isolated semicircle gauge
- repeated small semicircle visuals below the fold
- the generic page-title row
- equal-width horizontal card stacks
- heavy recommendation shadows
- multiple competing badges and pills
- a large blue field with a floating number but no stronger concept

Any existing element may survive only if the new concept gives it a clear semantic and structural reason.

---

## 6. Financial content that must remain exact

- Current retirement assets: `NT$814,000`
- Employer contribution balance: `NT$580,000`
- Employee contribution balance: `NT$190,000`
- Investment growth balance: `NT$44,000`
- Retirement target: `NT$2,400,000`
- Progress: `33.9%`
- Projected target age: `48.6 歲`
- Employer monthly contribution: `NT$6,000`
- Employee monthly contribution: `NT$3,000`
- Recommended increase in employee contribution: `NT$3,000`
- Projected additional assets: `NT$1,757,000`

The headline figures should retain exact `NT$` presentation.

`NT$1,757,000` is a display value derived from an engine result of approximately `1,757,204.xx`, rounded to the nearest thousand for display only. Do not change the underlying calculation.

Do not apply stock-market red-up / green-down conventions to this page.

- Alpha blue: brand, contributions, progress, and primary action
- green or mint: sparingly, for an explicit positive status
- red: warnings, shortfalls, errors, or material risk
- employer contribution remains blue, not red

---

## 7. Concept round — CLOSED

**Outcome.** Three rendered mockups were produced (主卡 / 兩欄工作區 / 圓為中心).
**示意 A「主卡」— the hero-card composition — was approved and built.**

Why it won, against the criteria at the end of this section:

- It is the only one of the three where the circle, its exact figures **and** the
  employer message live inside a single surface.
- The blue panel stating `NT$580,000` and the blue 71.3% wedge are the same
  colour saying the same thing, which carries the employer story without a
  connector line.
- Lowest responsive risk of the three, and the easiest to make denser or airier
  later.

Refinements applied after approval, in order: an Alpha-blue app bar; purple
replacing amber for 投資成長; a cuteness pass (36px radius, soft card shadows, a
tinted inset panel seating the circle, status chips, a hovering mascot); and the
reaction layer with its five states and demo control. The exploded pie slice
introduced during the cuteness pass was removed again on instruction — the chart
is contiguous and calculation-based.

Ideas carried in from the other two mockups: the `目前資產 NT$814,000` total rule
under the legend (from 圓為中心), which is what makes the circle read as a whole.

> The brief below is kept because its criteria still apply to any future
> page-level change. It is no longer an instruction to produce concepts.

Before implementation, propose **2–3 genuinely distinct page-level concepts**.

For each concept, explain:

1. the dominant visual idea and silhouette
2. what the upper area is doing
3. where Alpha blue owns meaningful territory
4. how the mascot changes the composition
5. how employer contribution becomes structurally visible
6. how current assets, target progress, and the recommendation connect spatially
7. how `資產組成` uses composition-of-a-whole logic
8. how the page transitions into a credible lower section
9. what makes it contemporary rather than corporate
10. what could fail or become visually cliché

A strong concept should remain recognisable as Alpha without the logo, visibly privilege employer contribution, give every major shape a meaning, avoid the stacked-card silhouette, look distinctive as a small or grayscale thumbnail, and still feel capable of shipping as a trustworthy financial product.

Aim for **one memorable design decision**, not many small effects.

Do not choose a direction on the user’s behalf.

*(The original instruction here — "do not write code, stop after presenting the
concepts" — applied to the round that is now closed. It is not a standing rule.
Whether a future change needs a concept round first is the user's call; small
refinements to the built page have been implemented directly.)*
