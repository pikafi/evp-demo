# BRAND AND VISUAL DIRECTION

## 1. Purpose

This document defines the visual identity for the Alpha EVP platform.

The application is already structurally complete and functional. This is **not** permission to rebuild routes, calculations, workflows, data models, or application architecture.

The objective is to add:

- a distinctive brand personality,
- a warmer and more visually appealing experience,
- selective mascot usage,
- clearer hierarchy,
- more emotional clarity for employees,
- a professional visual system that still feels friendly and memorable.

The final product should feel like a **friendly financial companion**, not a cold enterprise dashboard and not a children's application.

---

## 2. Governing design principle

The interface should be:

- warm,
- optimistic,
- calm,
- polished,
- reassuring,
- visually memorable,
- professional enough for HR, finance, and investment-management use.

It should not feel:

- generic,
- sterile,
- overly corporate,
- visually flat,
- crowded,
- cartoon-heavy,
- childish,
- gamified for the sake of gamification,
- like every section was generated from the same card template.

The product may be cute. It must still communicate credibility.

---

## 3. Brand personality

Use the following personality keywords as design constraints:

### Primary traits

- Friendly
- Reassuring
- Clear
- Hopeful
- Competent
- Calm

### Secondary traits

- Soft
- Light
- Personal
- Encouraging
- Modern

### Traits to avoid

- Loud
- Hyperactive
- Juvenile
- Decorative without purpose
- Sales-driven
- Overly luxurious
- Highly institutional

---

## 4. Mascot strategy

The company mascot is a recurring supporting character.

The mascot must have a purpose whenever it appears. It should:

- guide,
- welcome,
- reassure,
- explain,
- acknowledge progress,
- soften empty states,
- support milestone moments.

It should not:

- sit inside every card,
- appear beside every number,
- distract from financial information,
- replace labels or explanations,
- appear during serious errors,
- be used as random decoration.

### Recommended mascot frequency by role

#### L3 Employee

Most expressive use.

Appropriate locations:

- onboarding welcome,
- onboarding completion,
- My Plan value callout,
- retirement milestone,
- contribution recommendation,
- calculator result,
- empty transaction state,
- KYC completion,
- help or guidance panel.

Maximum guideline:

- no more than one meaningful mascot appearance per primary screen,
- zero is acceptable when the screen already has strong visual content.

#### L2 Company Administrator

Restrained use.

Appropriate locations:

- onboarding,
- empty employee state,
- import completion,
- EVP insight summary,
- participation milestone,
- help content.

Do not place the mascot next to every KPI.

#### L1 Fund Manager

Minimal use.

Appropriate locations:

- onboarding,
- successful model publication,
- successful simulation completion,
- empty organization state,
- system guidance.

Do not use the mascot inside dense operational tables, audit logs, or serious warnings.

---

## 5. Mascot asset rules

Place the final mascot asset at:

```text
src/assets/brand/mascot.png
```

The supplied mascot image is currently a visual reference. If it is not a transparent, high-resolution asset:

- do not repeatedly enlarge it,
- do not generate distorted variants in code,
- do not fake new poses with CSS transforms,
- do not crop it awkwardly,
- do not use it as a full-width hero image.

Until a proper pose library exists, use the mascot in:

- one onboarding panel,
- one L3 value callout,
- selected empty states,
- selected completion states.

Use rounded brand illustrations and icons elsewhere.

### Future pose library

If additional official mascot poses become available, support a simple asset structure:

```text
src/assets/brand/mascot/
  welcome.png
  guide.png
  celebrate.png
  planning.png
  empty.png
  professional.png
```

Do not invent unofficial mascot poses without approval.

---

## 6. Brand colour direction

Use the existing company blue as the primary brand colour.

The visual system should include:

- a confident brand blue,
- a pale blue supporting surface,
- a warm off-white or soft gray application background,
- soft green for growth and positive progress,
- soft orange for attention and pending actions,
- muted violet for future projections,
- red only for genuine errors, failed transactions, or material risk.

### Recommended token structure

Exact colours may be adjusted after checking the official brand asset.

```text
--brand-primary
--brand-primary-hover
--brand-primary-soft
--brand-primary-subtle

--surface-app
--surface-card
--surface-warm
--surface-accent

--positive
--positive-soft
--attention
--attention-soft
--future
--future-soft
--danger
--danger-soft

--text-primary
--text-secondary
--text-muted
--border-subtle
```

### Colour behaviour

- Use strong blue for primary actions and selected navigation.
- Use pale brand surfaces for guidance and value callouts.
- Avoid blue outlines around every card.
- Avoid using five accent colours in one viewport.
- Use one accent colour per message.
- Keep financial tables primarily neutral.
- Use colour to explain meaning, not simply to decorate.

---

## 7. Visual character

### Surfaces

- Soft application background
- White or lightly tinted main surfaces
- Rounded corners
- Sparse borders
- Subtle depth
- Occasional tinted callout panels
- Avoid excessive nested cards

### Corner radius

Use a consistent rounded system:

```text
Small controls: 8px
Buttons and inputs: 10px
Cards and panels: 14px
Large guidance or onboarding surfaces: 18px
```

Do not make every component pill-shaped.

### Shadows

- Use minimal shadows.
- Prefer border and surface contrast.
- Use a soft shadow only for drawers, menus, dialogs, and floating guidance.

### Icons

Use one consistent rounded icon family.

Icons should:

- support labels,
- clarify actions,
- add friendliness,
- remain visually quieter than the main number.

Avoid mixing:

- outlined icons,
- filled cartoon icons,
- emojis,
- unrelated illustration packs.

### Charts

Charts should feel soft and editorial:

- restrained grid lines,
- rounded bars,
- gentle fills,
- readable labels,
- clear reference lines,
- no 3D effects,
- no decorative gradients that reduce legibility.

Use the brand palette consistently across roles.

---

## 8. Role-specific visual balance

### L3 Employee

Visual personality:

- warmest,
- most personal,
- most expressive,
- strongest use of mascot and gentle colour,
- lowest information density,
- clearest cause-and-effect storytelling.

### L2 Company Administrator

Visual personality:

- balanced,
- approachable,
- insight-driven,
- moderate information density,
- selective brand callouts,
- limited mascot use.

### L1 Fund Manager

Visual personality:

- most restrained,
- highest information density,
- stronger table and chart emphasis,
- minimal mascot use,
- professional operational language.

All three roles must still feel like one product.

---

## 9. Typography and number hierarchy

The product should not treat every number as equally important.

Each primary page should have:

1. one dominant figure,
2. one or two supporting figures,
3. quieter assumptions and details.

### Number scale

Suggested hierarchy:

```text
Primary value: 34–42px, bold
Secondary value: 24–30px, semibold
Supporting value: 18–22px, semibold
Table value: 14–16px, medium
Assumption or methodology: 12–14px, regular
```

### Formatting rules

- Use tabular numerals.
- Keep currency formatting consistent.
- Use `NT$814,000` or `81.4 萬` deliberately, not randomly.
- Do not repeat the same value in multiple formats within one panel.
- Positive growth may receive semantic green.
- Principal should remain neutral.
- Targets and assumptions should not compete with current value.

---

## 10. Cute but professional interaction moments

Use small, restrained moments of delight.

Appropriate examples:

- a mascot greeting during onboarding,
- a soft milestone badge,
- a gentle highlight after completing a calculation,
- a short message when employer contributions arrive,
- a subtle progress animation,
- a friendly empty state.

Avoid:

- confetti,
- bouncing numbers,
- cartoon sound effects,
- constant movement,
- celebratory treatment for normal navigation,
- playful treatment for errors or financial risk.

---

## 11. Image and illustration strategy

Priority order:

1. Official mascot
2. Branded icons
3. Simple abstract illustrations
4. Carefully selected free illustrations
5. Stock photography only when necessary

Avoid generic stock photographs of:

- people pointing at laptops,
- staged office handshakes,
- fake finance teams,
- smiling employees beside charts.

Do not mix multiple illustration styles.

If external free assets are introduced:

- use one source or one consistent collection,
- record the source and license,
- store the source information in `docs/ASSET_CREDITS.md`,
- do not download or embed unlicensed material.

---

## 12. Page-composition standard

Each primary page should answer, in order:

1. What matters most?
2. What does it mean?
3. What should I do next?
4. Where can I inspect the detail?

The first viewport should not attempt to show every feature.

### Preferred structure

```text
Page title and short purpose
Primary value area
Interpretation or value message
One next action
Supporting overview
Detailed sections below
```

### Avoid

```text
Page title
Four equal KPI cards
Four more equal cards
Two charts
Two tables
Long methodology text
```

---

## 13. Implementation guardrails

Do not:

- change routes,
- replace working calculations,
- remove existing functionality,
- change role permissions,
- change the mock/live adapter,
- rebuild completed screens from scratch,
- introduce a second design system,
- add a large animation library,
- add an illustration dependency without approval.

Implement the visual direction by changing:

- design tokens,
- shared components,
- spacing,
- typography,
- card treatment,
- value callouts,
- mascot placement,
- selective copy,
- chart presentation.

---

## 14. First implementation checkpoint

Before propagating this style across the application, apply it to:

1. L3 My Plan
2. L3 Portfolio Overview
3. L2 Overview
4. L2 EVP Dashboard
5. L1 Overview

For each page:

- preserve data and functionality,
- define the dominant number,
- reduce equal-weight metrics,
- add at most one mascot moment,
- make value clearer,
- verify at 1440px and 1024px.

Stop for visual review before changing every remaining screen.

---

## 15. Acceptance criteria

The brand pass is successful when:

- the interface no longer feels like generic enterprise SaaS,
- the mascot feels purposeful,
- the application remains financially credible,
- the L3 experience feels warm and personal,
- L2 and L1 remain professional,
- the first viewport has a clear reading order,
- important numbers are visually distinct,
- colour communicates meaning,
- no screen becomes more crowded,
- no existing calculation or workflow breaks.
