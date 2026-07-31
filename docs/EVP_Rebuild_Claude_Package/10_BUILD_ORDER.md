# One-Week Build Order

Complete one task at a time. Each task must leave the application runnable.

## Task 0: repository audit and new-app plan

Deliver:
- framework and dependency audit,
- domain logic inventory,
- API/data inventory,
- list of old UI files that will not be reused,
- proposed new folder structure,
- typed domain interfaces,
- route map,
- risks/blockers.

No UI beyond a temporary route placeholder.

## Task 1: foundation and app shell

Build:
- design tokens,
- typography,
- top application bar,
- role-aware primary navigation,
- page header/tabs,
- demo role switcher,
- mock/live data adapter,
- loading/error/empty states,
- route guards.

Acceptance:
- L1/L2/L3 routes render inside the new shell.
- No old sidebar or old page components appear.
- Type check and build pass.

## Task 2: onboarding

Build:
- shared onboarding shell,
- progress persistence,
- L1 onboarding,
- L2 onboarding,
- L3 onboarding,
- review/completion screens,
- KYC flow and result mapping.

Acceptance:
- each role can complete onboarding from start to finish,
- refreshing resumes the correct step,
- completion routes to the correct homepage.

## Task 3: L3 employee experience

Build:
- My Plan,
- Portfolio overview,
- Transactions,
- Retirement projection,
- Dynamic withdrawal,
- Retirement preparation,
- Profile/KYC/security/notifications.

Acceptance:
- all L3 calculations and charts work,
- transaction expansion/download works,
- input validation is complete.

## Task 4: L2 company experience

Build:
- Overview,
- People,
- EVP value dashboard,
- Portfolio models,
- Advice calculator,
- Trade entry/history,
- Simulation.

Acceptance:
- filters and tables work,
- import preview works,
- advice and trade workflows validate and complete,
- chart data matches existing logic.

## Task 5: L1 fund manager experience

Build:
- Overview,
- Organizations list/detail,
- employee/account management,
- portfolio model library/editor,
- advice calculator,
- trade entry/history,
- simulation,
- global system monitoring.

Acceptance:
- organization and model CRUD works in demo mode,
- allocation validation prevents invalid publish,
- system charts and operations are reachable.

## Task 6: cross-role integration

Build/refine:
- permission rules,
- shared L1/L2 components,
- global search/command menu,
- notifications/help,
- import/export,
- audit/status indicators,
- deep links,
- data freshness.

Acceptance:
- role cannot access prohibited routes/actions,
- no duplicated near-identical pages,
- mock/live adapter boundary is clear.

## Task 7: polish and QA

Complete:
- 1024px and 1440px layouts,
- keyboard navigation,
- focus states,
- reduced motion,
- loading/empty/error states,
- confirmation dialogs,
- form persistence,
- table overflow,
- currency and percentage formatting,
- Traditional Chinese copy review,
- build/type/test pass,
- demo seed reset.

## Definition of done

- Every feature in `02_FEATURES.md` is implemented or clearly marked as a real external dependency.
- No screen is a visual copy of the old screenshots.
- No old card-grid home screen remains.
- All charts are backed by typed data.
- All forms validate.
- All important actions have success/failure feedback.
- The application is presentation-ready.
