# EVP Visual Direction V2

## Status

This document is the governing source of truth for all future visual-design work on the EVP demo.

It overrides visual recommendations in:

- `docs/UX_BRAND_VALUE_AUDIT.md`
- the earlier Phase 0 / Phase 1 visual implementation
- any older design-system guidance that conflicts with this document

The earlier audit must **not** be deleted. It remains useful for:

- factual UX findings
- data inconsistencies
- page-level content observations
- functionality and hierarchy issues
- implementation history

Where the earlier audit and this document conflict on visual direction, **this document wins**.

---

# 1. Why a V2 direction is necessary

The current application is technically strong and cleaner than the legacy demo, but its visual language still feels like a conventional enterprise SaaS dashboard.

Current characteristics include:

- cool gray application background
- white rectangular cards with thin borders
- navy text and standard blue actions
- repeated card-grid layouts
- equal visual weight across too many metrics
- standard corporate badges and outlined controls
- mascot placement that feels inserted into a panel rather than integrated into the page
- visual consistency without a distinctive product personality

This does not fully match the intended direction.

The EVP platform should feel:

- cute
- warm
- pleasant
- reassuring
- approachable
- polished
- financially credible
- distinctive enough to feel designed for this product

The target is **not** a childish game interface and **not** a cartoon-heavy dashboard.

The target is a warm, polished employee-benefits and fintech experience with the friendliness of contemporary Japanese or Korean lifestyle applications.

---

# 2. Core design personality

The interface should communicate:

> “Your financial future is understandable, supported, and manageable.”

The emotional tone should be:

- calm rather than sterile
- friendly rather than corporate
- optimistic rather than celebratory
- warm rather than cool
- clear rather than dense
- supportive rather than instructional
- precise rather than technical

The interface must still feel trustworthy enough for:

- retirement planning
- employee contributions
- investment performance
- portfolio decisions
- employer-benefit communication

---

# 3. Visual principles

## 3.1 One page, one dominant story

Each page should have one clear focal message.

For L3 My Plan, the first viewport must answer only:

1. Where am I now?
2. Am I on track?
3. What should I do next?

Supporting information must appear lower on the page or behind disclosure.

## 3.2 Fewer boxes

Do not place every concept inside an identical white bordered card.

Prefer:

- open sections
- softly tinted surfaces
- grouped content without borders
- asymmetrical compositions
- visual layering
- large areas of intentional whitespace
- one or two prominent surfaces rather than six equal cards

## 3.3 Clear numerical hierarchy

Only one number should dominate a page.

Use three levels:

- **Primary:** the single number that tells the main story
- **Secondary:** supporting values needed for interpretation
- **Tertiary:** assumptions, context, methodology, and details

Do not give every financial metric the same heading size or card weight.

## 3.4 Warm, restrained color

Blue remains the core brand color.

Add a restrained supporting palette:

- soft mint for positive progress or participation
- soft peach for supportive guidance
- muted lavender for future projections
- warm yellow for attention or gentle emphasis
- warm off-white for the application background

Pastels must be used as real surfaces and compositional tools, not only as tiny badges.

## 3.5 Cute, not childish

Cute should come from:

- rounded forms
- warm surfaces
- friendly spacing
- softer icon containers
- mascot moments
- gentle microcopy
- approachable charts
- subtle visual charm

Cute must not come from:

- excessive emoji
- confetti
- cartoon speech bubbles everywhere
- childish fonts
- oversized stickers
- random pastel colors
- game-like rewards

## 3.6 Financial credibility remains intact

Retain:

- precise typography for money
- aligned numerals
- clear units
- visible assumptions
- consistent chart legends
- accurate labels
- restrained motion
- clean tables
- explicit caveats for projections

---

# 4. Color direction

The exact values may be adjusted during the prototype, but the visual relationships must remain.

## Foundation

```text
Application background: warm off-white
Primary text: soft navy
Secondary text: muted blue-gray
Primary brand: confident medium blue
Primary brand soft: pale blue tint
```

## Supporting accents

```text
Mint: progress, employer support, positive participation
Peach: guidance, next action, warm emphasis
Lavender: future values, projections, retirement scenarios
Warm yellow: gentle attention, incomplete action, supportive reminder
Red: errors and genuine risk only
```

## Rules

- Avoid a predominantly cool-gray page.
- Avoid white-on-gray card grids.
- Do not use all accent colors on every screen.
- Each page should use at most two supporting accent families beyond blue.
- Charts must use the same semantic color meaning across pages.
- Green must not imply guaranteed financial outcomes.

---

# 5. Surface and shape direction

## Page background

Use a warm, lightly tinted application background instead of a cool gray canvas.

## Main surfaces

Prominent surfaces may use:

- pale blue tint
- warm cream
- pale mint
- pale lavender
- white only when contrast is genuinely useful

## Radius

Use a softer radius system:

- controls: gently rounded
- standard surfaces: visibly softer than current enterprise cards
- hero surfaces: larger radius
- pills only for compact status or filtering controls

## Borders

- Reduce full borders.
- Prefer tonal separation or very soft shadows.
- Cards should not all share the same border treatment.
- Avoid nested bordered panels.

## Shadows

Use shadows only for:

- floating menus
- dialogs
- drawers
- carefully chosen elevated hero surfaces

Do not add shadows to every card.

---

# 6. Typography direction

Typography should remain clear and professional, but the rhythm should feel softer.

## Hierarchy

- One dominant display number.
- One clear page title.
- Short supporting sentence.
- Secondary values at visibly lower weight.
- Assumptions and methodology in small text or disclosure.

## Copy rules

- Shorten explanatory paragraphs.
- Prefer one sentence over three bullets when the meaning is simple.
- Avoid repeating the same values in prose after showing them visually.
- Use direct action labels.
- Avoid overly enthusiastic praise.
- Avoid vague corporate phrasing.

---

# 7. Official mascot

## Asset

Use:

```text
src/assets/brand/friendly_white_robot_mascot.png
```

This is the official transparent mascot asset.

Do not use the old reference image.

## Mascot personality

The mascot should feel:

- calm
- helpful
- friendly
- quietly optimistic
- supportive
- slightly futuristic

It should not feel:

- childish
- hyperactive
- sales-like
- decorative for its own sake
- like a chatbot sticker pasted onto the interface

## Placement rules

Use the mascot only in meaningful moments such as:

- onboarding welcome
- first-plan reveal
- employer-support explanation
- empty states
- import completion
- milestone moments
- help or guidance
- simulation completion

Do not use it:

- beside every financial number
- inside dense tables
- inside charts
- repeatedly on the same page
- as a tiny icon
- as a boxed sticker panel
- as a replacement for navigation icons

## Rendering rules

- Preserve aspect ratio.
- Do not recolor.
- Do not stretch.
- Do not crop the body aggressively.
- Do not place it on a solid blue square.
- Do not add a new background behind the image itself.
- Integrate it into the page composition with whitespace or a soft surrounding surface.
- One mascot placement per page maximum.

---

# 8. L3 My Plan prototype

L3 My Plan is the only page to redesign before approval.

No other page may be visually propagated until this prototype is approved.

## 8.1 First viewport

The first viewport must communicate:

- current retirement assets
- progress toward target
- retirement target
- projected target age
- one clear recommended action

## 8.2 Hero composition

The hero must not be a large white bordered rectangle containing every metric.

The hero should:

- use a warmer or softly tinted surface
- create a clear dominant focus on current assets
- integrate progress visually without making it compete with the main number
- show target and projected age as supporting facts
- include substantial breathing room
- use the mascot once, naturally, as a supportive presence
- avoid a large legend-heavy contribution block inside the hero

## 8.3 Recommended action

The next action should be concise.

It should show:

- one recommendation
- one impact figure
- one primary CTA

Example structure:

```text
提高每月自提 NT$3,000
預估可多累積 NT$175.7萬
[調整我的規劃]
```

Calculation assumptions belong behind a disclosure.

## 8.4 Supporting information below the fold

Move the following lower:

- employer / employee / investment-growth composition
- monthly change
- retirement preparation preview
- recent transaction
- detailed assumptions

## 8.5 Contribution composition

Retain the real values:

- employer contribution balance: NT$580,000
- employee contribution balance: NT$190,000
- investment growth balance: NT$44,000
- total: NT$814,000

Present this as a compact secondary section.

Do not:

- insert it into the hero
- use a large panel with three equal legends
- let it compete with the current-asset figure

## 8.6 Mascot placement on My Plan

Use the mascot once.

Preferred roles:

- quietly accompanying the recommended action
- standing beside a concise employer-support message
- appearing as part of the hero composition without being boxed

The mascot must not be inside a blue square or sticker-like container.

---

# 9. Required prototype behavior

The prototype must preserve:

- all current data
- all calculations
- all routes
- all permissions
- all interactions
- all disclosures
- all navigation
- responsive behavior
- data freshness
- contribution logic
- retirement logic

Only visual composition, styling, typography, spacing, copy hierarchy, and mascot integration may change.

---

# 10. Automatic rejection criteria

The redesign is automatically rejected if any of the following are true:

- It looks like the current interface with only small spacing changes.
- It remains a grid of similar white bordered cards.
- The background remains predominantly cool gray.
- The mascot appears inside a rectangular sticker-like panel.
- The mascot is treated as decoration rather than part of the composition.
- Every metric still has equal visual weight.
- Pastel colors appear only in badges.
- The first viewport tells more than one major story.
- Contribution composition remains inside the hero.
- The page still feels like generic enterprise SaaS.
- The result is cute only because of the mascot.
- The design becomes childish or game-like.
- Financial numbers become harder to read.
- Important assumptions disappear entirely.
- Other application pages are modified before prototype approval.

---

# 11. Success criteria

The prototype succeeds if:

- it is visibly different from the current corporate SaaS visual language
- the main financial position is understood within three seconds
- the page feels warm and pleasant before the mascot is even noticed
- the mascot feels naturally integrated
- the page has fewer rigid containers
- the dominant number is unmistakable
- supporting information is easy to find without overwhelming the first viewport
- the design remains credible for retirement and investment information
- the same visual direction could later scale to L1 and L2 without becoming childish

---

# 12. Implementation process

## Step 1

Read this document and inspect the current L3 My Plan implementation.

## Step 2

Before coding, state:

- the new composition
- which existing sections will move
- which containers will be removed
- where the mascot will appear
- which tokens/shared components must change

Do not provide a generic summary.

## Step 3

Implement L3 My Plan only.

## Step 4

Show the page in the browser at:

- 1440px
- 1024px

## Step 5

Perform a self-review against every automatic rejection criterion.

Explicitly state pass/fail for each criterion.

## Step 6

Stop for human approval.

Do not modify any other page.
Do not begin Phase 2.
Do not propagate visual tokens globally beyond what is required for this isolated prototype.

---

# 13. Future propagation

Only after the L3 My Plan prototype is explicitly approved may the chosen direction be propagated.

Likely order:

1. L3 Portfolio Overview
2. L3 Retirement Projection
3. L2 Overview
4. L2 EVP Dashboard
5. L1 Overview
6. L1 Simulation
7. shared components and remaining pages

Propagation must happen in controlled batches with review checkpoints.
