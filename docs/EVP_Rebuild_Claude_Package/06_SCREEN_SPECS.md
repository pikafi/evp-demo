# Screen Specifications

## Shared: App shell

### Purpose
Provide a consistent role-aware structure without reproducing the old sidebar.

### Required layout
- Compact top bar.
- Logo/product title at left.
- Maximum six primary navigation items.
- Active navigation state.
- Help, notifications, user menu, and demo role switcher at right.
- Breadcrumb only on deep detail/edit pages.
- Page title, concise description, and relevant primary action.
- Page-level tabs for related functions.
- Main content max width around 1280px.

---

# L1 Screens

## L1 Overview

### Primary goal
Let a fund manager understand the platform state in under 30 seconds and start common work.

### Sections
1. Header with greeting, data freshness, and primary action.
2. KPI strip:
   - total platform AUM,
   - monthly change,
   - active organizations,
   - employees/investors,
   - unresolved alerts.
3. Organization growth chart.
4. Organization allocation/AUM summary.
5. Recent activity feed.
6. Quick actions:
   - add organization,
   - create/edit model,
   - import employees,
   - record trade,
   - run simulation.

### Do not
- Show a grid of links to every module.
- Use access-permission badges as the main content.

## L1 Organizations list

### Required
- Search.
- Status filter.
- Sort by name, AUM, growth, or employee count.
- Table or structured list.
- Organization name, code, administrator, AUM, monthly change, employee count, plan status.
- Add organization.
- Open detail.
- Empty state and import option.

## L1 Organization detail

### Header
- Organization identity and status.
- AUM and monthly change.
- Primary administrator.
- Actions: edit, manage accounts, import employees.

### Tabs
- Overview.
- Employees.
- Portfolio allocation.
- AUM history.
- Accounts/permissions.

### Charts
- Allocation donut.
- AUM trend line.
- Contribution breakdown where data exists.

## L1 Portfolio model library

### Required
- R3/R4/R5 model cards or rows.
- Risk category, downside tolerance, target return, status, last updated.
- Allocation preview.
- Create model.
- Compare models.
- Open model editor.

## L1 Portfolio model editor

### Required
- Model name and risk category.
- Risk assumptions.
- Holdings table:
  - symbol,
  - security name,
  - allocation percentage,
  - remove action.
- Add holding.
- Allocation total with live validation.
- Allocation visualization.
- Save draft.
- Publish.
- Unsaved-change warning.
- Prevent publish when total is not 100%.

## L1 Advice calculator

### Layout
Use a three-stage workflow on one page:

1. **Setup**
   - scenario/mode selector,
   - trial date,
   - search/filter employees,
   - no-sell/rebalance explanation.
2. **Inputs**
   - employee rows,
   - risk category,
   - employer contribution,
   - employee contribution,
   - current/previous values where available,
   - bulk edit.
3. **Results**
   - suggested allocation/actions,
   - warnings,
   - totals,
   - save/export,
   - optional “建立交易批次”.

### Required
- Download template.
- Excel import/export.
- Calculation history.

## L1 Employee management

### Required
- Search by ID/name.
- Department and risk filters.
- Add employee.
- Template download.
- Excel import with preview and validation.
- Table columns preserved from the old system.
- Employee detail drawer or page.
- AUM history access.
- Privacy-aware actions.

## L1 Trade entry

### Layout
Use a stepper or clearly separated sections:

1. Transaction settings.
2. Participants.
3. Security amounts.
4. Validation and review.

### Required fields and actions
- Buy/sell.
- All/individual/group input mode.
- Trade date.
- Batch/transaction type.
- Contribution source or input role.
- Employee and security selection.
- Numeric amount fields.
- Batch import.
- Real-time total.
- Review before submit.
- Success receipt with batch ID.
- Link to trade history.

## L1 Trade history

### Required
- Search.
- Date, source, type, and status filters.
- Batch ID, date, organization, participants, amount, status.
- Expand row.
- Download evidence.
- Retry/correct failed or draft batch when permitted.

## L1 Simulation

### Header
- Week/date range.
- Trading-day explanation.
- Run/re-run action.
- Data status.

### Summary KPIs
- Current total AUM.
- Best model.
- Worst model.
- Highest-gain date/security.

### Visuals
- Indexed model performance line chart.
- Daily return matrix.
- Organization asset trend line chart.
- Employee value-change table.

### Interaction
- Hover tooltips.
- Select model/organization to highlight.
- Export result.
- Preserve exact simulation calculation logic.

## L1 System

### Tabs
- AUM overview.
- Organizations.
- Notifications.
- System settings.

### Required
- Total AUM.
- Monthly AUM growth bar chart by organization.
- Operational alerts.
- Data synchronization/status indicators.
- Settings forms with explicit save behavior.

---

# L2 Screens

## L2 Overview

### Primary goal
Combine investment performance and EVP health into one decision page.

### Sections
1. KPI strip:
   - total investment AUM,
   - employee self-contribution,
   - participation rate,
   - contribution source mix.
2. EVP summary:
   - coverage/participation,
   - self-contribution ratio,
   - estimated multi-year employee value.
3. Risk-model performance cards with allocation donuts and value lines.
4. Employee investment exceptions or notable changes.
5. Quick actions:
   - add/import employees,
   - run advice,
   - record trade,
   - run simulation.

## L2 People

Use the employee-management specification above, scoped to the company.

## L2 EVP value dashboard

### Required
- Clear status statement.
- Coverage/participation KPI.
- Employee self-contribution ratio.
- Estimated 10-year or configured-horizon employee asset value.
- Methodology/assumption disclosure.
- Department/segment filter.
- Trend or comparison view when historical data exists.
- Link to calculation tool.
- Never present a score without explaining inputs.

## L2 Portfolio models

### Required
- Read-only or permission-aware model details.
- Risk assumptions.
- Holdings and allocations.
- Comparison between R3/R4/R5.
- Allocation bar/donut.
- No edit controls unless permission allows.

## L2 Advice calculator, Trade entry/history, Simulation

Use the L1 specifications with company-scoped permissions and data.

---

# L3 Screens

## L3 My Plan

### Primary goal
Answer:
- Where am I now?
- Am I on track?
- What should I do next?

### Hero
- Goal status statement.
- Current portfolio value.
- Retirement target.
- Progress visualization.
- Current risk model.
- Data freshness.

### Next action
- Recommended personal contribution.
- Employer contribution message.
- One primary CTA such as “調整我的規劃”.
- Explain assumptions briefly.

### Supporting sections
- Contribution split.
- Recent change.
- Retirement preparation preview.
- Recent transaction.
- Link to portfolio and planning tools.

### Do not
- Present a menu of six modules.
- Use celebratory wording when the data does not support it.

## L3 Portfolio overview

### Required
- Current market value.
- Allocation by security/asset class.
- Performance over time.
- Contributions versus investment growth.
- Current model and risk category.
- Time-range selector.
- Plain-language explanation of changes.

## L3 Transactions

### Required
- Search and filters.
- Date, transaction ID, source, type, security, amount, and status.
- Expandable details.
- Download evidence.
- Company/employee source labels.
- Empty and failed states.

## L3 Retirement projection

### Input panel
- Current assets.
- Current age.
- Retirement age.
- Monthly contribution.
- Expected annual return.

### Output panel
- Projected retirement assets.
- Required/target comparison where available.
- Asset-growth area or line chart.
- Assumptions.
- Recalculate.
- Invalid-age and invalid-return validation.

## L3 Dynamic withdrawal

### Input panel
- Starting retirement balance/target.
- Starting withdrawal age.
- Monthly withdrawal.
- Expected annual return.

### Output panel
- Estimated sustainable/depletion age.
- Asset balance curve.
- Warning when funds deplete before the selected horizon.
- Recalculate.
- Planning-estimate caveat.

## L3 Retirement preparation

### Required
- Progress ring.
- Estimated future retirement assets.
- Estimated retirement age.
- Source breakdown list:
  - future employer contributions,
  - future employee contributions,
  - investment growth,
  - recurring employer benefit/gift contributions.
- Source colors must match the chart/legend.
- Methodology note.
- Link back to edit assumptions.

## L3 Profile

### Header
- Employee identity.
- Employer/department.
- Current risk category.

### Tabs or accordions
- Personal information.
- Risk/KYC.
- Security/password.
- Notifications.

### Required
- KYC last completed date.
- Retake assessment.
- Save confirmation.
- Sign out.
