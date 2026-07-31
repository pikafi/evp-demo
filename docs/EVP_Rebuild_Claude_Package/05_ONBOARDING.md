# Onboarding Specification

Onboarding is mandatory in the rebuild. It must feel like guided setup, not a generic marketing slideshow.

## Shared onboarding behavior

- Full-screen focused flow with no normal app navigation.
- Progress indicator showing completed and remaining steps.
- Save-and-resume after every step.
- Back button.
- Clear validation.
- Review screen before completion.
- Demo data option for presentations.
- Skip is allowed only for non-required steps.
- Role switcher is hidden during real onboarding and available only in demo mode.
- Completion routes the user directly to the most relevant role homepage.
- Returning users with completed onboarding never see it again unless they choose “重新設定”.

## Welcome and role detection

### Screen
- Product name and one-sentence explanation.
- Sign-in or demo entry.
- Role is normally determined from the account.
- Demo mode may present L1, L2, and L3 role cards.
- Do not expose three role cards in production authentication.

## L1 onboarding

### Step 1: Manager profile
Fields:
- Name.
- Organization/team.
- Contact email.
- Preferred notification setting.

### Step 2: Add first client organization
Fields:
- Organization name.
- Organization code.
- Primary administrator.
- Status.
- Initial AUM, if available.

### Step 3: Configure portfolio model library
- Start from conservative R3, balanced R4, and aggressive R5 templates.
- Review risk assumptions.
- Review security allocations.
- Validate each model totals 100%.
- Allow editing now or later.

### Step 4: Import employees
- Download template.
- Drag-and-drop Excel/CSV.
- Preview parsed rows.
- Highlight invalid rows.
- Allow manual add.
- Show imported employee count.

### Step 5: Review and launch
- Organization summary.
- Model summary.
- Employee count.
- Missing setup warnings.
- “進入管理平台”.

## L2 onboarding

### Step 1: Administrator profile
Fields:
- Name.
- Company.
- Department.
- Contact email.
- Permission summary.

### Step 2: Company plan settings
Fields:
- Employer contribution rule.
- Employee self-contribution availability.
- Effective date.
- Default currency.
- Calculation assumptions where required.

### Step 3: Employee import
- Same import experience as L1.
- Preview department, risk category, and contribution fields.
- Explain which fields can be updated later.

### Step 4: Review portfolio models
- Display R3/R4/R5 models.
- Read-only or editable according to permissions.
- Confirm which models are available to employees.

### Step 5: EVP baseline
- Show initial coverage, self-contribution ratio, and estimated value if data is available.
- If data is incomplete, clearly show what is missing.
- Do not fabricate a healthy score.

### Step 6: Review and launch
- “進入公司管理平台”.

## L3 onboarding

### Step 1: Welcome and identity confirmation
- Name.
- Employer.
- Department.
- Current employer contribution.
- Explain that these values come from the employer and may be read-only.

### Step 2: Personal retirement goal
Fields:
- Current age.
- Target retirement age.
- Current retirement assets.
- Monthly personal contribution.
- Desired monthly retirement spending or target asset value.

### Step 3: Risk/KYC assessment
- One question per screen or compact grouped questions.
- Clear selected states.
- Explain why each category matters.
- Result must map to the existing R3/R4/R5 logic.
- Show result and brief explanation before confirmation.

### Step 4: Contribution preference
- Show employer contribution.
- Let employee enter intended personal contribution.
- Show illustrative impact without implying guaranteed returns.

### Step 5: First plan preview
- Current risk category.
- Current/proposed contribution split.
- Projected retirement asset preview.
- Recommended next action.
- Clear caveat that projections are estimates.

### Step 6: Complete
- “查看我的計畫”.
