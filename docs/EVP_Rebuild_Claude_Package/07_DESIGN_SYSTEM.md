# Design System

## Visual direction

Professional, reassuring, and financially credible. The interface should feel modern and human without becoming playful, gamified, or decorative.

Use the current dark navy, blue, green, orange, and red only as semantic inspiration. Do not copy the old styling.

## Layout

- Desktop-first canvas: 1440px.
- Minimum supported width: 1024px.
- Main content max width: 1280px.
- Page horizontal padding: 32px at desktop, 24px at smaller widths.
- Section gap: 24px.
- Card gap: 16px.
- Use a 12-column grid.
- Top app bar: approximately 64px.
- Avoid full-height sidebar.
- Avoid huge empty areas caused by undersized content.

## Typography

Use a Traditional Chinese-capable system stack:

```css
font-family:
  Inter,
  "Noto Sans TC",
  "PingFang TC",
  "Microsoft JhengHei",
  sans-serif;
```

Suggested scale:
- Display: 32/40, 700.
- H1: 28/36, 700.
- H2: 22/30, 650.
- H3: 18/26, 650.
- Body: 15/24, 400.
- Small: 13/20, 400.
- Label: 12/16, 600.

Do not use oversized bold text inside every card.

## Color tokens

```text
--bg-app: #F5F7FA
--bg-surface: #FFFFFF
--bg-subtle: #EEF2F7
--text-primary: #172033
--text-secondary: #5C677D
--border: #DCE2EA

--navy-900: #13203B
--blue-600: #2563EB
--blue-100: #EAF1FF
--green-600: #169B62
--green-100: #E8F7F0
--orange-600: #D97706
--orange-100: #FFF3DE
--red-600: #D64545
--red-100: #FDECEC
```

Use semantic tokens instead of hard-coded colors throughout components.

## Cards

- Radius: 12px.
- Border: 1px solid border token.
- Default shadow: none or extremely subtle.
- Padding: 20px to 24px.
- A card must contain one coherent concept.
- Do not put every value inside a separate card.
- Avoid nested cards deeper than one level.

## Buttons

- Primary: filled blue.
- Secondary: white with border.
- Destructive: red, only for destructive actions.
- Text/tertiary: for low-priority actions.
- Minimum height: 40px.
- One primary CTA per page or workflow step.
- Icons must support labels, not replace them for important actions.

## Status

- Green: successful/healthy/completed.
- Orange: attention/pending.
- Red: failed/high risk.
- Blue: informational/current.
- Gray: inactive/read-only.

Do not use green to imply guaranteed positive financial outcomes.

## Charts

- Use consistent series colors across pages.
- Use legends and units.
- Show data freshness.
- Tooltips must display full values and dates.
- Avoid unnecessary gradients and 3D effects.
- No pie/donut with more than five slices; use bars instead.
- Use a line chart for trends.
- Use a bar chart for organization/category comparison.
- Use a donut for a small contribution or allocation composition.
- Empty charts must explain why data is unavailable.

## Forms

- Labels above inputs.
- Required fields clearly indicated.
- Inline validation.
- Numeric inputs include unit/currency.
- Do not rely on placeholders as labels.
- Long workflows use sections or steps.
- Preserve user inputs after validation errors.

## Tables

- Sticky header for long tables.
- Right-align money and percentages.
- Use tabular numerals.
- Keep row actions in a final column or overflow menu.
- Allow horizontal scroll only when unavoidable.
- Provide empty, loading, and error states.

## Motion

- 150–220ms for hover, disclosure, and drawer transitions.
- 250–350ms for page-level panel changes.
- Respect reduced-motion preference.
- No confetti.
- Use a restrained success animation only after consequential completion.

## Copy

- Traditional Chinese.
- Direct and specific.
- Do not overpraise users.
- Avoid vague labels such as “進入”.
- Use action labels such as “查看組織”, “執行試算”, “新增員工”, “提交交易”.
