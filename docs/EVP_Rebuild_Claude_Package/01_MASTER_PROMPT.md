# Master Prompt for Claude

You are rebuilding the **Alpha EVP Platform** from a blank canvas.

This is a new interface and a new information architecture. Do not modify, restyle, or incrementally improve the previous UI. Do not import old visual components. The previous screenshots are references only for business functionality, data fields, calculations, tables, graphs, and permissions.

## Primary objective

Build a polished, role-based enterprise web application that helps:

- **L1 Fund Managers** manage organizations, portfolio models, employee investments, trades, simulations, and system-wide AUM.
- **L2 Company Administrators** monitor investment outcomes, quantify EVP and retention value, manage employees, inspect portfolio models, record trades, and run simulations.
- **L3 Employees** understand personal portfolio growth, retirement readiness, transactions, risk profile, retirement projections, and withdrawal scenarios.

## Non-negotiable rules

1. Preserve every function in `02_FEATURES.md`.
2. Follow the role-specific navigation in `03_APP_STRUCTURE.md`.
3. Implement the onboarding flows in `05_ONBOARDING.md`.
4. Follow every screen specification in `06_SCREEN_SPECS.md`.
5. Follow the visual and interaction rules in `07_DESIGN_SYSTEM.md`.
6. Build reusable components from `08_COMPONENT_LIBRARY.md`.
7. Preserve chart purpose and data semantics described in `09_CHART_AND_DATA_REQUIREMENTS.md`.
8. Execute tasks in the order listed in `10_BUILD_ORDER.md`.
9. Do not recreate the old card-grid homepage.
10. Do not create separate pages merely because separate screenshots existed before.
11. Do not use placeholder Lorem Ipsum.
12. Do not simplify away tables, calculations, filters, import/export, or role permissions.
13. Do not ask for visual direction unless the specification contains a genuine contradiction.
14. Use Traditional Chinese for the application UI.
15. Build desktop-first for 1440px screens, but remain usable at 1024px and above.
16. Keep the application demo-ready even when backend endpoints are unavailable by using a typed mock-data layer that can later be replaced.

## Technical approach

First inspect the supplied repository and identify its framework, routing, charting library, state management, API layer, authentication, and business calculation modules.

- Reuse domain calculations, schemas, API clients, and validation logic when reliable.
- Do not reuse old page layouts or old presentation components.
- Place the new interface in a clean app structure.
- If the repository has no maintainable frontend foundation, use React + TypeScript, the existing build tool where possible, Tailwind CSS, and Recharts.
- Create a typed adapter layer so mock data and live API data use the same interfaces.
- Preserve real calculations. Do not replace formulas with hard-coded display values.
- Create seed/demo data matching the current screenshots where possible.

## Build behavior

For each task:

1. State which files will be created or changed.
2. Implement the task.
3. Run the relevant build, type check, and tests.
4. Report what works, what remains mocked, and any real blocker.
5. Stop at the end of the assigned task.

Begin with **Task 0** from `10_BUILD_ORDER.md`. Do not jump ahead.
