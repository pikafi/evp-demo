# New Information Architecture

The old application created a separate menu item for nearly every screenshot. The new application groups related tasks into role-based workspaces.

## Global shell

Top navigation:

- Product logo/name.
- Primary role-specific navigation.
- Global search or command menu.
- Help.
- Notifications.
- User/role menu.
- Demo role switcher.

Do not use the old full-height dark sidebar. Use a compact top application bar with clear page-level tabs.

## L1 Fund Manager

### 1. Overview
- Platform AUM.
- Organization growth.
- Alerts.
- Recent activity.
- Shortcuts to add organization, create model, import employees, record trades, and run simulation.

### 2. Organizations
Tabs:
- Organization list.
- Organization detail.
- Employees.
- Accounts and permissions.

### 3. Portfolios
Tabs:
- Model library.
- Model editor.
- Advice calculator.
- Allocation comparison.

### 4. Operations
Tabs:
- Trade entry.
- Trade history.
- Import history.

### 5. Simulation
- Weekly market simulation and all existing simulation outputs.

### 6. System
Tabs:
- Global monitoring.
- Notifications.
- Settings.
- Audit/status information.

## L2 Company Administrator

### 1. Overview
- Company investment dashboard.
- EVP retention summary.
- Alerts.
- Recent employee and trade activity.

### 2. People
Tabs:
- Employee list.
- Employee detail.
- Import and history.

### 3. Plan
Tabs:
- EVP value dashboard.
- Portfolio models.
- Advice calculator.

### 4. Operations
Tabs:
- Trade entry.
- Trade history.

### 5. Simulation
- Company-scoped weekly market simulation.

## L3 Employee

### 1. My Plan
- Personal goal status.
- Current value.
- Contribution summary.
- Next recommended action.
- Retirement readiness preview.

### 2. Portfolio
Tabs:
- Portfolio overview.
- Allocation and performance.
- Transactions.

### 3. Planning Tools
Tabs:
- Retirement projection.
- Dynamic withdrawal.
- Retirement preparation breakdown.

### 4. Profile
Tabs:
- Personal details.
- Risk/KYC.
- Security.
- Notifications.

## Route guidance

Suggested routes:

```text
/onboarding
/l1/overview
/l1/organizations
/l1/organizations/:id
/l1/portfolios
/l1/portfolios/models/:id
/l1/portfolios/advice
/l1/operations/trades/new
/l1/operations/trades
/l1/simulation
/l1/system

/l2/overview
/l2/people
/l2/people/:id
/l2/plan/evp
/l2/plan/models
/l2/plan/advice
/l2/operations/trades/new
/l2/operations/trades
/l2/simulation

/l3/plan
/l3/portfolio
/l3/portfolio/transactions
/l3/planning/retirement
/l3/planning/withdrawal
/l3/planning/progress
/l3/profile
```

The exact route syntax may follow the existing framework, but the hierarchy must remain.
