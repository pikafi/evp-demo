# Required Feature Inventory

Every item below must survive the rebuild. Screens may be merged, renamed, or reorganized.

## Global

- Role-based access for L1, L2, and L3.
- Demo role switcher.
- Authentication/sign-out entry points.
- Role-aware navigation and permissions.
- First-use onboarding and resumable onboarding progress.
- Page-level loading, empty, error, and success states.
- Traditional Chinese application copy.
- Contextual help and FAQ access.
- Data freshness timestamp where financial data is shown.
- Search, filters, sorting, pagination where relevant.
- Confirmation dialogs for destructive or consequential actions.
- CSV/Excel import and export where present in the current system.
- Downloadable transaction or execution evidence.
- Demo-safe mock data mode.

## L1 Fund Manager

### Organization and account management
- View all client organizations.
- Organization cards/rows with AUM and contribution data.
- Organization-level allocation composition.
- Organization status.
- Add organization/account.
- Open organization detail.
- View organization-associated employees.
- View organization AUM history.

### Portfolio model management
- Create and edit risk models.
- Support at least conservative R3, balanced R4, and aggressive R5 models.
- Store risk parameters such as downside tolerance and target/expected return.
- Configure securities, names, symbols, and allocation percentages.
- Validate allocation total equals 100%.
- Publish or activate models.
- Delete/remove holdings with confirmation.
- Display allocation composition.

### Portfolio advice calculator
- Select advice mode/scenario.
- Preserve no-sell logic and rebalance assumptions.
- Search employees.
- Show employee risk category.
- Enter company contribution and employee self-contribution values.
- Calculate suggested actions.
- Trial date selector.
- Execute trial calculation.
- Download sample/template.
- Import/export Excel.
- View calculation history.

### Employee investment management
- Search by employee ID or name.
- View employee ID, name, risk category, department, company contribution, employee contribution, current market value, cumulative return, and contribution ratio where available.
- Add employee.
- Import employees from Excel.
- Download template.
- View/edit employee record.
- View AUM history.
- Preserve role-based edit permissions.

### Trade reporting
- Buy/sell selector.
- Input mode selector such as all employees, individual, or group.
- Trade date.
- Transaction/batch selector.
- Investment input role or contribution source.
- Search/select employee or fund.
- Enter per-employee, per-security trade amounts.
- Import trade batch.
- Submit trade report.
- View trade history.
- Validate totals and required fields.

### System monitoring
- Total platform AUM.
- Monthly AUM growth by organization.
- Organization comparison.
- Tabs for AUM overview, institution overview, and notification/system settings.
- Global alerts and operational state.

### Market simulation
- Select or display simulation week ID.
- Re-run the same week.
- Current total AUM.
- Best-performing model.
- Worst-performing model.
- Date/security with largest gain.
- Indexed model performance line chart.
- Daily return matrix/table.
- Organization asset trend line chart.
- Employee market-value change table.
- Weekend/non-trading-day handling.

## L2 Company Administrator

### Investment monitoring dashboard
- Total investment assets/AUM.
- Employee self-contribution amount.
- Participation rate.
- Contribution source mix.
- Risk-category portfolio cards.
- Allocation donut charts.
- Value growth lines.
- Employee investment detail table.
- Organization/department filter.

### EVP retention quantification dashboard
- Retirement-plan coverage or participation metric.
- Employee self-contribution ratio.
- Estimated multi-year employee asset/benefit value.
- Status/health summary.
- Tabs or sections for dashboard and EVP calculation tools.
- Explanatory text showing how benefits translate into employee value.

### Employee management
- Search by employee ID or name.
- Download template.
- Import Excel.
- Add employee.
- View employee risk category, department, contribution data, investment status, and AUM history.
- Preserve privacy/role boundaries.

### Portfolio models
- Read-only company view of available risk models.
- Model risk assumptions.
- Security allocation table.
- Allocation composition bar.
- Model comparison.

### Portfolio advice
- Same calculation engine as L1 with L2 permissions.
- Search employees, enter contribution amounts, execute trial, import/export, and history.

### Trade reporting
- Same trade-entry workflow as L1 with L2 permissions.

### Market simulation
- Same graph set and simulation logic as L1, scoped to the company.

## L3 Employee

### Personal investment overview
- Current portfolio value.
- Retirement target status.
- Goal progress visualization.
- Current contribution/asset amount.
- Employer contribution message.
- Recommended self-contribution amount.
- Link to contribution or planning action.
- Current risk model.
- Data freshness timestamp.

### Personal transaction history
- Search/filter transactions.
- Transaction date, ID, source, transaction type, security, amount, and status.
- Expandable transaction detail.
- Download execution evidence or transaction proof.
- Contribution source labels such as company and employee.

### Retirement planning calculator
- Current retirement assets.
- Current age.
- Target retirement age.
- Monthly contribution.
- Expected annual return.
- Calculated required/projected retirement assets.
- Projected asset curve.
- Recalculate action.
- Validation and assumptions note.

### Dynamic withdrawal calculator
- Retirement asset target/start balance.
- Starting withdrawal age.
- Monthly withdrawal.
- Expected annual return.
- Calculated age at which funds may be depleted or remain sustainable.
- Asset balance over time chart.
- Recalculate action.
- Clear caveat that output is a planning estimate.

### Member center
- Profile summary.
- Current risk category.
- KYC/risk assessment status and retake action.
- Basic personal information.
- Security/password settings.
- System notification settings.
- Sign out.

### Retirement preparation progress
- Progress ring/percentage.
- Estimated future retirement assets.
- Estimated retirement age.
- Breakdown of asset sources:
  - future employer contributions,
  - future employee contributions,
  - projected investment growth,
  - recurring company benefit/gift contributions.
- Explanation of how the estimate was formed.
