# FINAL BRAND IMPLEMENTATION BRIEF

## 1. Purpose

This file is the **single source of truth** for the next visual-design pass.

The product is already functionally complete through Tasks 0–5. Do not rebuild routes, calculations, permissions, adapters, onboarding, imports, exports, or existing workflows.

The current task is to redesign **L3 My Plan only** so the interface feels recognizably like Alpha Robo-Advisor:

- blue-and-white
- cute futuristic
- character-led
- financially credible
- clear about the value of the employer benefit

No other page should be visually redesigned until this prototype is approved.

---

## 2. Brand Direction

### Core identity

The interface should feel like a **friendly futuristic robo-advisor**, not a generic enterprise dashboard.

“Cute” means:

- rounded and characterful
- visually playful without becoming childish
- guided by a robot character with a clear role
- soft in shape and motion
- concise and friendly in copy
- distinctive even when the mascot is temporarily removed

“Cute” does **not** mean:

- pink, peach, yellow, or lavender startup styling
- “uwu” aesthetics
- childish game UI
- stickers scattered around the page
- confetti, rewards, badges everywhere, or cartoon speech bubbles
- sacrificing financial clarity

### Brand colours

Alpha blue and white remain dominant.

Use:

- Alpha primary blue: `#2563EB`
- Deep navy: `#14213D`
- White: `#FFFFFF`
- Icy blue surface: `#EEF5FF`
- Light cyan highlight: `#DDF4FF`
- Cool silver: `#E8EDF5`
- Soft cool gray: `#F6F8FC`
- Secondary text gray: `#64748B`
- Positive mint: `#22A06B`
- Warning orange: `#D97706`
- Error red: `#D64545`

Do not introduce warm cream, peach, butter yellow, pink, or lavender as decorative brand colours.

A dark or near-black theme is not part of this prototype. The interface remains primarily white and blue.

---

## 3. Character-Led Design System

### Mascot role

The robot is not decoration. It is the product’s guide.

On L3 My Plan, the mascot should:

- appear exactly once
- sit close to the main interpretation or recommendation
- visually point toward, support, or present the key information
- feel connected to the content rather than floating in an empty column
- retain its original proportions and colours
- use the official transparent asset

Do not:

- place it inside a square icon box
- place it alone at the far right of a wide banner
- use it as a tiny sticker
- crop, recolour, distort, or redraw it in code
- use multiple mascot copies on one screen

### Future mascot system

Later pages may use additional mascot poses, such as:

- neutral guide
- pointing
- celebrating
- thinking/loading
- warning
- holding a chart or shield

Do not create those poses during this task.

### Shape language

The interface should echo the mascot’s rounded form through:

- oval or capsule-like information surfaces
- curved progress treatments
- pill-shaped status controls
- rounded buttons with slightly chunky proportions
- soft blue glows or halo effects used sparingly
- subtle asymmetry and overlap
- clean alignment underneath the softer shapes

Avoid:

- rows of equal white cards
- rigid full-width rectangles stacked vertically
- very thin corporate-looking borders around every section
- large empty columns between the mascot and content
- tiny text spread across oversized containers

---

## 4. Value Storytelling

The employee must understand the benefit in plain language.

The first view should make these facts obvious:

1. **How much the employee currently has**
2. **How close the employee is to the retirement goal**
3. **How much of the current value came from the employer**
4. **What one action could improve the outcome**

Use the real seed values:

- Current retirement assets: `NT$814,000`
- Employer contribution balance: `NT$580,000`
- Employee contribution balance: `NT$190,000`
- Investment growth balance: `NT$44,000`
- Retirement target: `NT$2,400,000`
- Progress: `33.9%`
- Projected target age: `48.6`
- Current employer monthly contribution: `NT$6,000`
- Current employee monthly contribution: `NT$3,000`
- Recommended increase in employee contribution: `NT$3,000`
- Projected additional assets from the increase: `NT$1,757,000`

These values must reconcile exactly.

### Employer-benefit message

The employer-contributed portion should be highly visible and framed as a real benefit.

Preferred copy direction:

> 公司已為您累計投入 NT$580,000

Supporting copy may explain:

> 您目前的退休資產中，約 71% 來自公司提撥。

Do not describe the employer as “benevolent.” Do not use sentimental or exaggerated praise. The value should feel rewarding because the amount is visible and concrete.

### Financial copy rules

- Keep important numbers exact and readable.
- Use concise interpretation sentences.
- Avoid long technical paragraphs above the fold.
- Keep assumptions available through disclosure.
- Never imply guaranteed returns.
- Preserve the distinction between the calculator’s 5.0% assumption and the portfolio model’s expected return.

---

## 5. L3 My Plan Prototype

### Goal of the first viewport

The first viewport should answer only:

1. What do I currently have?
2. Am I on track?
3. What should I do next?

Everything else belongs below the fold.

### Required first-viewport composition

#### A. Page heading

Keep:

- `我的計畫`
- one short subtitle

The heading area should be compact.

#### B. Main status composition

Create one integrated composition, not a giant corporate hero banner.

Required content:

- dominant current asset figure: `NT$814,000`
- current risk category: `穩健型（RR4）`
- goal status
- progress: `33.9%`
- target: `NT$2,400,000`
- projected target age: `48.6 歲`
- one concise interpretation sentence
- one assumptions disclosure
- mascot integrated next to the interpretation or progress area

The mascot and content must feel like one visual unit.

Suggested information hierarchy:

1. `NT$814,000`
2. `33.9%` progress
3. employer contribution message
4. target and projected age
5. assumptions

Do not use a large empty right-hand mascot column.

#### C. Employer contribution highlight

Make the employer benefit visible inside or immediately adjacent to the main status composition.

Required message:

> 公司已為您累計投入 NT$580,000

Use a small visual treatment that connects this amount to the total, such as:

- a blue capsule
- a curved segmented indicator
- a short labelled bar
- a small visor-shaped highlight

Do not insert a second large panel inside the hero.

#### D. One guided next action

Show one recommendation:

> 每月自提提高 NT$3,000

Show one impact:

> 預估可多累積 NT$1,757,000

Use one primary CTA:

> 調整我的規劃

This should feel like the mascot is guiding the employee toward one useful action.

Do not create another full-width dashboard banner.

### Below-fold content

Move these below the first viewport:

- asset composition
- monthly contribution split
- monthly change
- retirement preparation preview
- recent transaction
- methodology and caveat text

#### Asset composition

Show:

- employer: `NT$580,000`
- employee: `NT$190,000`
- investment growth: `NT$44,000`

The employer segment should be visually dominant because it is the largest source, but all three sources must remain legible.

Use a compact, curved, segmented visual. Avoid a large bordered card.

#### Supporting metrics

Monthly contribution, monthly change, preparation preview, and recent transaction should be lightweight secondary sections.

They may use:

- small capsules
- short rows
- open sections separated by spacing
- subtle lines

They should not become four equal cards.

---

## 6. Typography and Spacing

### Typography

Use no more than four obvious hierarchy levels:

- Hero number: `48–56px`, bold, tabular numerals
- Main section heading or recommendation: `22–26px`, semibold
- Supporting metric: `16–18px`, semibold
- Body and labels: `13–15px`

Do not use tiny labels below `12px`.

### Spacing

- Page max width: approximately `1120–1200px`
- Main horizontal padding: `32px`
- Major section gap: `32–40px`
- Internal composition gap: `16–24px`
- Compact label gap: `6–10px`

### Radius

- Buttons and capsules: `14–18px`
- Main integrated status surface: `24–30px`
- Small status pills: full pill radius

Use radius deliberately. Do not round every item equally.

---

## 7. Motion and Interaction

For this prototype, use only subtle motion:

- mascot may have a very small floating or breathing movement
- progress may animate once on page load
- disclosure may expand smoothly
- button hover may use a slight lift or blue glow

Respect reduced-motion settings.

Do not add:

- bouncing
- confetti
- repeated pulsing
- game-like sound or reward effects

---

## 8. What Must Be Preserved

Do not change:

- routes
- calculations
- retirement engine
- withdrawal engine
- permissions
- role switching
- adapters
- domain types
- mock-data meaning
- links
- disclosures
- data freshness
- other L1, L2, or L3 pages

The current functional behaviour must remain intact.

---

## 9. What Must Be Removed or Reworked on My Plan

Remove or rework:

- the current warm cream page canvas
- the peach recommendation surface
- any warm startup-style colour treatment
- the mascot floating alone at the far right
- the large rigid hero-banner composition
- stacked full-width rectangles
- equal-weight secondary metrics
- long explanatory copy above the fold
- excessive empty space between content and mascot

Retain the useful information, but rebuild its composition.

---

## 10. Required Process

Claude must follow this order:

1. Read this brief and the current My Plan implementation.
2. Do not code yet.
3. Produce:
   - a text wireframe
   - exact element placement
   - exact palette
   - typography scale
   - spacing and radius values
   - mascot placement
   - employer-benefit treatment
   - list of elements deleted, moved, or transformed
4. Wait for approval.
5. After approval, implement L3 My Plan only.
6. Verify at 1440px and 1024px.
7. Run type check and production build.
8. Stop for review.
9. Do not propagate the design to other pages until explicitly approved.

---

## 11. Approval Criteria

The prototype is approved only if:

- it remains recognizably Alpha blue and white
- it feels cute and futuristic without relying only on the mascot
- the mascot has a clear guiding role
- the page no longer resembles a generic enterprise dashboard
- the employer contribution is immediately visible
- the first viewport tells one coherent story
- the current asset value remains financially precise
- the recommendation is obvious
- the page is not childish, warm-pastel, or game-like
- no other page has changed
