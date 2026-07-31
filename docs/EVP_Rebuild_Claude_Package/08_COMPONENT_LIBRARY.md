# Reusable Component Library

Claude should create these before duplicating markup across pages.

## Shell

- `AppHeader`
- `PrimaryNav`
- `RoleSwitcher` (demo only)
- `UserMenu`
- `NotificationMenu`
- `PageHeader`
- `PageTabs`
- `Breadcrumbs`
- `HelpDrawer`

## Feedback and states

- `LoadingSkeleton`
- `EmptyState`
- `ErrorState`
- `InlineAlert`
- `StatusBadge`
- `Toast`
- `ConfirmDialog`
- `UnsavedChangesDialog`
- `SuccessReceipt`

## Data display

- `KpiStrip`
- `KpiItem`
- `ChartPanel`
- `DataFreshness`
- `ContributionBreakdown`
- `AllocationLegend`
- `RiskBadge`
- `MoneyValue`
- `PercentChange`
- `ActivityFeed`
- `DetailDrawer`

## Tables

- `DataTable`
- `TableToolbar`
- `SearchInput`
- `FilterPopover`
- `ColumnVisibilityMenu`
- `Pagination`
- `ExpandableRow`
- `RowActionMenu`

## Forms and workflows

- `FormSection`
- `CurrencyInput`
- `PercentageInput`
- `DateInput`
- `EmployeePicker`
- `SecurityPicker`
- `BulkEditBar`
- `ImportDropzone`
- `ImportPreviewTable`
- `ValidationSummary`
- `WorkflowStepper`
- `ReviewPanel`

## Domain components

- `OrganizationSummary`
- `OrganizationAumChart`
- `PortfolioModelCard`
- `PortfolioAllocationEditor`
- `PortfolioAllocationChart`
- `AdviceScenarioSelector`
- `AdviceEmployeeRow`
- `TradeBatchEditor`
- `TradeReceipt`
- `SimulationSummary`
- `DailyReturnMatrix`
- `EmployeeInvestmentTable`
- `EvpHealthSummary`
- `RetirementGoalHero`
- `RetirementProjectionChart`
- `WithdrawalProjectionChart`
- `RetirementSourceBreakdown`
- `KycAssessment`
- `KycResult`

## Reuse rule

If the same business concept appears for L1 and L2, use one component with permissions and scope passed as props. Do not create separate nearly identical L1 and L2 implementations.
