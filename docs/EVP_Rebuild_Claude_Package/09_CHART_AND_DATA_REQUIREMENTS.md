# Chart and Data Requirements

The new layout may change, but the chart meaning and calculation source must remain.

## Shared rules

- Charts use typed data.
- Every chart includes unit, period, and freshness.
- No graph may be recreated from hard-coded SVG coordinates.
- Preserve existing calculation functions where available.
- If data is mocked, label the mock-data adapter in code, not in the user-facing interface.
- Financial projections must include assumptions and must not imply guaranteed returns.

## Existing chart inventory

### Organization/account composition
Current reference: L1 organization management.
- Small allocation/contribution donut for each organization.
- AUM and contribution values.
- New UX: place these in organization rows/detail, not three equal homepage cards.

### Platform AUM growth
Current reference: L1 system monitoring.
- Total AUM KPI.
- Monthly AUM growth bar chart by organization.
- Positive/negative percentage labels.
- Preserve organization categories and time period.

### Portfolio model allocation
Current references: L1/L2 model screens.
- Holdings and percentage allocation.
- Horizontal stacked allocation bar.
- Optional small donut in comparison view.
- Allocation total must equal 100%.

### Investment monitoring
Current reference: L2 investment dashboard.
- Total AUM.
- Employee contribution amount.
- Participation rate.
- Contribution-source mix donut.
- Risk-model allocation donut.
- Risk-model value-growth line.
- Employee investment detail table.

### EVP quantification
Current reference: L2 EVP dashboard.
- Coverage/participation percentage.
- Employee self-contribution percentage.
- Estimated long-horizon value.
- Add trend/comparison only when supported by data.
- Preserve the original calculation engine and horizon assumptions.

### Weekly market simulation
Current references: L1/L2 simulation.
- Indexed model performance line chart.
- Daily return matrix by ETF/security.
- Organization asset trend line chart.
- Employee market-value change table.
- Summary metrics:
  - current AUM,
  - best model,
  - worst model,
  - maximum-gain date/security.
- Handle weekends/non-trading days exactly as current logic.

### Personal goal status
Current reference: L3 personal investment dashboard.
- Current value and retirement target.
- Goal progress bar or ring.
- Contribution source indicator.
- Recommended self-contribution.
- Current risk model.

### Retirement projection
Current reference: L3 retirement planning.
- Projected cumulative assets over age/time.
- Input assumptions:
  - current assets,
  - current age,
  - retirement age,
  - monthly contribution,
  - expected annual return.
- Output value must update from the existing formula.

### Dynamic withdrawal
Current reference: L3 withdrawal calculator.
- Asset balance declines or evolves over retirement age/time.
- Inputs:
  - starting assets,
  - withdrawal age,
  - monthly withdrawal,
  - expected return.
- Output sustainable/depletion age.

### Retirement preparation breakdown
Current reference: L3 retirement progress.
- Progress percentage.
- Estimated future asset amount.
- Estimated retirement age.
- Breakdown of:
  - employer contributions,
  - employee contributions,
  - investment growth,
  - recurring employer benefit/gift.
- Use consistent colors across breakdown and chart.

## Data interfaces to define

At minimum create typed models for:

```text
User
Role
Organization
Employee
RiskProfile
PortfolioModel
Holding
Contribution
InvestmentAccount
TradeBatch
TradeLine
Transaction
SimulationRun
SimulationModelResult
SimulationDailyReturn
AumHistoryPoint
EvpMetrics
RetirementInputs
RetirementProjectionPoint
WithdrawalInputs
WithdrawalProjectionPoint
Notification
AuditEvent
```

## Unknown or repository-dependent logic

The screenshots do not reveal every formula. Claude must inspect and preserve the current repository logic for:

- no-sell advice rules,
- rebalance rules,
- risk-profile scoring,
- AUM calculations,
- participation-rate definition,
- EVP projected-value formula,
- retirement projection formula,
- withdrawal projection formula,
- simulation market-return generation,
- contribution timing,
- weekend/holiday behavior.

Do not guess these formulas when implementation already exists.
