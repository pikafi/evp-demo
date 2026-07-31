/**
 * L2 company-administrator onboarding steps — 05_ONBOARDING.md §L2 onboarding.
 * Six steps: administrator profile → company plan settings → employee import →
 * portfolio models → EVP baseline → review and launch.
 */

import { Card } from '@/components/ui/Card';
import {
  Checkbox,
  Field,
  FormGrid,
  NumberInput,
  RadioCardGroup,
  TextInput,
} from '@/components/ui/Field';
import { InlineAlert, StatusBadge } from '@/components/feedback/states';
import { EmployeeImportStep } from '@/features/onboarding/EmployeeImportStep';
import { ModelReviewStep } from '@/features/onboarding/ModelReviewStep';
import { SummaryItem } from '@/features/onboarding/L1Steps';
import { CAPABILITY_LABELS, ROLE_CAPABILITIES } from '@/auth/permissions';
import { formatCurrency, formatDate, formatRatio } from '@/lib/format';
import type {
  EmployerContributionRule,
  FieldErrors,
  L2OnboardingData,
} from '@/domain/onboarding';
import type { PortfolioModel } from '@/domain/types';

const RULE_OPTIONS: { value: EmployerContributionRule; label: string; description: string }[] = [
  { value: 'percentage', label: '依薪資比例', description: '每月依員工薪資的固定百分比提撥。' },
  { value: 'fixed', label: '固定金額', description: '每月為每位員工提撥相同金額。' },
];

/* ============================================================
   EVP baseline
   ============================================================ */

export interface EvpBaseline {
  hasEmployees: boolean;
  headcount: number;
  participants: number;
  coveragePct: number | null;
  selfContributionRatioPct: number | null;
  /** Inputs the EVP engine needs that onboarding does not collect. */
  missingForValue: string[];
}

/**
 * 05_ONBOARDING.md §L2 step 5: "If data is incomplete, clearly show what is
 * missing. Do not fabricate a healthy score."
 *
 * Coverage and self-contribution ratio are computed from the imported list.
 * The estimated multi-year value is NOT computed: the DEV_03 engine needs
 * average salary, current turnover, plan principal, expected return, and the
 * replacement-cost multiple, none of which onboarding collects. Those are shown
 * as missing rather than filled with defaults.
 */
export function computeEvpBaseline(data: L2OnboardingData): EvpBaseline {
  const rows = data.employees.rows;
  const headcount = rows.length;

  const missingForValue = [
    '平均年薪',
    '目前年離職率',
    '方案本金與預期年化報酬率',
    '離職替補成本倍數',
  ];

  if (headcount === 0) {
    return {
      hasEmployees: false,
      headcount: 0,
      participants: 0,
      coveragePct: null,
      selfContributionRatioPct: null,
      missingForValue: ['員工名單', ...missingForValue],
    };
  }

  const participants = rows.filter(
    (row) => (row.employerContribution ?? 0) + (row.employeeContribution ?? 0) > 0,
  ).length;

  const employerTotal = rows.reduce((sum, row) => sum + (row.employerContribution ?? 0), 0);
  const employeeTotal = rows.reduce((sum, row) => sum + (row.employeeContribution ?? 0), 0);
  const contributionTotal = employerTotal + employeeTotal;

  return {
    hasEmployees: true,
    headcount,
    participants,
    coveragePct: (participants / headcount) * 100,
    selfContributionRatioPct: contributionTotal > 0 ? (employeeTotal / contributionTotal) * 100 : null,
    missingForValue,
  };
}

/* ============================================================
   Steps
   ============================================================ */

interface L2StepsProps {
  stepId: string;
  data: L2OnboardingData;
  onChange: (next: L2OnboardingData) => void;
  errors: FieldErrors;
  models: PortfolioModel[];
}

export function L2Steps({ stepId, data, onChange, errors, models }: L2StepsProps) {
  if (stepId === 'profile') {
    const { profile } = data;
    return (
      <>
        <Card>
          <FormGrid>
            <Field label="姓名" required error={errors.name}>
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  value={profile.name}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(name) => onChange({ ...data, profile: { ...profile, name } })}
                />
              )}
            </Field>
            <Field label="公司名稱" required error={errors.company}>
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  value={profile.company}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(company) => onChange({ ...data, profile: { ...profile, company } })}
                />
              )}
            </Field>
            <Field label="部門" required error={errors.department}>
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  value={profile.department}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(department) =>
                    onChange({ ...data, profile: { ...profile, department } })
                  }
                />
              )}
            </Field>
            <Field label="聯絡電子郵件" required error={errors.email}>
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  type="email"
                  value={profile.email}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(email) => onChange({ ...data, profile: { ...profile, email } })}
                />
              )}
            </Field>
          </FormGrid>
        </Card>

        <Card>
          <h3 className="text-h3 text-ink">您的權限範圍</h3>
          <p className="mt-1 text-small text-muted">
            公司管理人僅能存取本公司資料。員工投資明細以去識別化方式呈現，投組模型為唯讀。
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {ROLE_CAPABILITIES.L2.map((capability) => (
              <li key={capability} className="flex items-start gap-2 text-body text-ink">
                <span aria-hidden className="mt-1 text-green-600">
                  ✓
                </span>
                {CAPABILITY_LABELS[capability]}
              </li>
            ))}
          </ul>
        </Card>
      </>
    );
  }

  if (stepId === 'plan') {
    const { plan } = data;
    return (
      <Card>
        <div>
          <p className="mb-2 text-small font-medium text-ink">雇主提撥方式</p>
          <RadioCardGroup
            legend="雇主提撥方式"
            value={plan.employerRule}
            onChange={(employerRule) => onChange({ ...data, plan: { ...plan, employerRule } })}
            options={RULE_OPTIONS}
            columns={2}
          />
        </div>

        <div className="mt-6">
          <FormGrid>
            <Field
              label={plan.employerRule === 'percentage' ? '提撥比例' : '每月提撥金額'}
              required
              error={errors.employerValue}
            >
              {({ id, invalid, describedBy }) => (
                <NumberInput
                  id={id}
                  value={plan.employerValue}
                  invalid={invalid}
                  describedBy={describedBy}
                  unit={plan.employerRule === 'percentage' ? '%' : 'NT$'}
                  unitPosition={plan.employerRule === 'percentage' ? 'trailing' : 'leading'}
                  min={0}
                  onChange={(employerValue) =>
                    onChange({ ...data, plan: { ...plan, employerValue } })
                  }
                />
              )}
            </Field>
            <Field label="生效日期" required error={errors.effectiveDate}>
              {({ id, invalid, describedBy }) => (
                <TextInput
                  id={id}
                  type="date"
                  value={plan.effectiveDate}
                  invalid={invalid}
                  describedBy={describedBy}
                  onChange={(effectiveDate) =>
                    onChange({ ...data, plan: { ...plan, effectiveDate } })
                  }
                />
              )}
            </Field>
            <Field label="計價幣別" hint="目前僅支援新臺幣計價。">
              {({ id }) => <TextInput id={id} value={plan.currency} disabled onChange={() => {}} />}
            </Field>
          </FormGrid>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <Checkbox
            checked={plan.selfContributionEnabled}
            onChange={(selfContributionEnabled) =>
              onChange({ ...data, plan: { ...plan, selfContributionEnabled } })
            }
            label={
              <span>
                開放員工自提
                <span className="mt-0.5 block text-small text-muted">
                  員工可於個人頁面額外投入資金，依企業方案費率執行，與公提金合併為同一筆投入。
                </span>
              </span>
            }
          />
        </div>

        <div className="mt-6">
          <InlineAlert tone="info" title="試算基準">
            提撥條件會作為投組建議試算與留才價值試算的輸入依據。日後調整需重新執行試算才會反映。
          </InlineAlert>
        </div>
      </Card>
    );
  }

  if (stepId === 'employees') {
    return (
      <EmployeeImportStep
        value={data.employees}
        onChange={(employees) => onChange({ ...data, employees })}
        updatableFieldsNote="風險屬性、公提金與自提金可於匯入後在員工管理中調整；員工編號為唯一識別，匯入後不可修改。"
      />
    );
  }

  if (stepId === 'models') {
    return (
      <ModelReviewStep
        models={models}
        selectedIds={data.models.availableModelIds}
        onSelectionChange={(availableModelIds) =>
          onChange({ ...data, models: { ...data.models, availableModelIds } })
        }
        acknowledged={data.models.acknowledged}
        onAcknowledgedChange={(acknowledged) =>
          onChange({ ...data, models: { ...data.models, acknowledged } })
        }
        editable={false}
        acknowledgeLabel="我已確認開放給員工的投組模型範圍。"
        errors={errors}
      />
    );
  }

  if (stepId === 'evp') {
    return <L2EvpBaseline data={data} />;
  }

  return <L2Review data={data} models={models} />;
}

/* -------------------------------------------------------------- Step 5 */

function L2EvpBaseline({ data }: { data: L2OnboardingData }) {
  const baseline = computeEvpBaseline(data);

  return (
    <>
      <Card>
        <h3 className="text-h3 text-ink">目前可計算的基準</h3>
        <dl className="mt-5 grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">參與率</dt>
            <dd className="tnum mt-1 text-h2 text-ink">
              {baseline.coveragePct === null ? '資料不足' : formatRatio(baseline.coveragePct)}
            </dd>
            <p className="mt-1 text-small text-muted">
              {baseline.hasEmployees
                ? `${baseline.participants} / ${baseline.headcount} 位員工已有提撥資料`
                : '需要員工名單才能計算'}
            </p>
          </div>
          <div>
            <dt className="text-label text-muted">員工自提比例</dt>
            <dd className="tnum mt-1 text-h2 text-ink">
              {baseline.selfContributionRatioPct === null
                ? '資料不足'
                : formatRatio(baseline.selfContributionRatioPct)}
            </dd>
            <p className="mt-1 text-small text-muted">自提金額佔總提撥金額比重</p>
          </div>
          <div>
            <dt className="text-label text-muted">預估員工資產價值</dt>
            <dd className="mt-1 text-h2 text-muted">資料不足</dd>
            <p className="mt-1 text-small text-muted">需補齊下列輸入後才能試算</p>
          </div>
        </dl>
      </Card>

      <InlineAlert tone="warning" title="尚未取得的試算輸入">
        <p className="mt-1">
          留才效益的長期價值試算需要以下資料，引導設定不會代入預設值，以免產生失真的結果：
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {baseline.missingForValue.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-2">
          完成引導設定後，可於「計畫 → 留才價值」輸入這些條件並執行試算。
        </p>
      </InlineAlert>
    </>
  );
}

/* -------------------------------------------------------------- Step 6 */

function L2Review({ data, models }: { data: L2OnboardingData; models: PortfolioModel[] }) {
  const baseline = computeEvpBaseline(data);
  const enabledModels = models.filter((model) => data.models.availableModelIds.includes(model.id));
  const unassessed = data.employees.rows.filter((row) => !row.riskKey).length;

  const warnings: string[] = [];
  if (!baseline.hasEmployees) warnings.push('尚未匯入員工名單，留才價值與投資監控將沒有資料可呈現。');
  if (unassessed > 0) warnings.push(`${unassessed} 位員工尚未評估風險屬性，無法配對投組模型。`);
  if (!data.plan.selfContributionEnabled) warnings.push('未開放員工自提，自提比例將維持為 0%。');

  return (
    <>
      <Card>
        <h3 className="text-h3 text-ink">公司與計畫</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <SummaryItem label="公司名稱" value={data.profile.company} />
          <SummaryItem label="管理者" value={`${data.profile.name}／${data.profile.department}`} />
          <SummaryItem
            label="雇主提撥"
            value={
              data.plan.employerValue === null
                ? '未填寫'
                : data.plan.employerRule === 'percentage'
                  ? `薪資的 ${data.plan.employerValue}%`
                  : `每月 ${formatCurrency(data.plan.employerValue)}`
            }
          />
          <SummaryItem
            label="生效日期"
            value={data.plan.effectiveDate ? formatDate(data.plan.effectiveDate) : '未填寫'}
          />
          <SummaryItem label="員工自提" value={data.plan.selfContributionEnabled ? '開放' : '未開放'} />
          <SummaryItem label="計價幣別" value={data.plan.currency} />
        </dl>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-h3 text-ink">員工與基準</h3>
          <StatusBadge tone={baseline.hasEmployees ? 'success' : 'attention'}>
            {baseline.headcount} 位
          </StatusBadge>
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <SummaryItem
            label="參與率"
            value={baseline.coveragePct === null ? '資料不足' : formatRatio(baseline.coveragePct)}
          />
          <SummaryItem
            label="員工自提比例"
            value={
              baseline.selfContributionRatioPct === null
                ? '資料不足'
                : formatRatio(baseline.selfContributionRatioPct)
            }
          />
        </dl>
      </Card>

      <Card>
        <h3 className="text-h3 text-ink">開放的投組模型</h3>
        {enabledModels.length === 0 ? (
          <p className="mt-3 text-body text-muted">尚未開放任何模型。</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {enabledModels.map((model) => (
              <li key={model.id} className="text-body text-ink">
                {model.name}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {warnings.length > 0 ? (
        <InlineAlert tone="warning" title="以下項目尚未完成">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </InlineAlert>
      ) : (
        <InlineAlert tone="success" title="設定完成">
          所有必要項目皆已填寫，可以進入公司管理平台。
        </InlineAlert>
      )}
    </>
  );
}
