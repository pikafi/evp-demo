# EVP Rebuild Package

This package is the source of truth for rebuilding the Alpha EVP platform from a blank canvas.

## What to give Claude

Start a **new Claude chat/project** and provide:

1. The current codebase or repository.
2. Every Markdown file in this package.
3. The `reference_screens` folder.
4. Any real API documentation, database schema, seed data, or calculation formulas that are not visible in the screenshots.

The screenshots are references for **features, calculations, fields, tables, and charts only**. They are explicitly **not** visual references.

## What Claude must preserve

- Existing business calculations.
- Existing data fields and sample data.
- Existing graph meanings and underlying datasets.
- Existing import/export behavior.
- Existing role permissions.
- Existing trade, simulation, portfolio, retirement, and EVP logic.

## What Claude must discard

- Current page layouts.
- Current navigation.
- Current card-grid home screens.
- Current visual hierarchy.
- Current styling and component arrangement.
- Any assumption that one old screenshot must become one new page.

## Starting order

1. Paste `01_MASTER_PROMPT.md` into a fresh Claude conversation.
2. Attach the remaining specification files and reference screenshots.
3. Ask Claude to complete **Task 0 only** from `10_BUILD_ORDER.md`.
4. Review the produced app shell.
5. Continue task by task. Do not ask Claude to rebuild the full application in one uncontrolled pass.

## Important

The rebuilt app may merge old screens, but every function listed in `02_FEATURES.md` must remain reachable and demonstrable.
