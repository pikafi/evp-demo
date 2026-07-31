/**
 * L1 fund-manager onboarding steps — 05_ONBOARDING.md §L1 onboarding.
 * Five steps: manager profile → first client organization → model library →
 * employee import → review and launch.
 */

import { Card } from '@/components/ui/Card';
import {
  Field,
  FormGrid,
  NumberInput,
  RadioCardGroup,
  TextInput,
} from '@/components/ui/Field';
import { InlineAlert, StatusBadge } from '@/components/feedback/states';
import { EmployeeImportStep } from '@/features/onboarding/EmployeeImportStep';
import { ModelReviewStep } from '@/features/onboarding/ModelReviewStep';
import { formatNT } from '@/lib/format';
import type { FieldErrors, L1OnboardingData, NotificationPreference, OrganizationStatusInput } from '@/domain/onboarding';
import type { PortfolioModel } from '@/domain/types';

const NOTIFICATION_OPTIONS: { value: NotificationPreference; label: string; description: string }[] = [
  { value: 'all', label: '全部通知', description: '交易、匯入、警示與月報都寄送。' },
  { value: 'important', label: '僅重要事項', description: '偏離率警示、失敗交易與權限變更。' },
  { value: 'none', label: '不寄送', description: '僅在平台內顯示通知。' },
];

const STATUS_OPTIONS: { value: OrganizationStatusInput; label: string; description: string }[] = [
  { value: 'signed', label: '已簽署', description: '合約已完成，可開始投資作業。' },
  { value: 'negotiating', label: '洽談中', description: '尚未簽約，資料先行建立。' },
];

interface L1StepsProps {
  stepId: string;
  data: L1OnboardingData;
  onChange: (next: L1OnboardingData) => void;
  errors: FieldErrors;
  models: PortfolioModel[];
}

export function L1Steps({ stepId, data, onChange, errors, models }: L1StepsProps) {
  if (stepId === 'profile') {
    const { profile } = data;
    return (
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
          <Field label="所屬單位" required error={errors.team}>
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                value={profile.team}
                invalid={invalid}
                describedBy={describedBy}
                onChange={(team) => onChange({ ...data, profile: { ...profile, team } })}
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

        <div className="mt-6">
          <p className="mb-2 text-small font-medium text-ink">通知偏好</p>
          <RadioCardGroup
            legend="通知偏好"
            value={profile.notification}
            onChange={(notification) => onChange({ ...data, profile: { ...profile, notification } })}
            options={NOTIFICATION_OPTIONS}
            columns={3}
          />
        </div>
      </Card>
    );
  }

  if (stepId === 'organization') {
    const { organization } = data;
    return (
      <Card>
        <FormGrid>
          <Field label="機構名稱" required error={errors.name}>
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                value={organization.name}
                invalid={invalid}
                describedBy={describedBy}
                onChange={(name) => onChange({ ...data, organization: { ...organization, name } })}
              />
            )}
          </Field>
          <Field
            label="機構代碼"
            required
            error={errors.code}
            hint="用於報表與匯入檔案對應，例如 ALPHA。"
          >
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                value={organization.code}
                invalid={invalid}
                describedBy={describedBy}
                onChange={(code) =>
                  onChange({ ...data, organization: { ...organization, code: code.toUpperCase() } })
                }
              />
            )}
          </Field>
          <Field label="主要管理人" required error={errors.administrator}>
            {({ id, invalid, describedBy }) => (
              <TextInput
                id={id}
                value={organization.administrator}
                invalid={invalid}
                describedBy={describedBy}
                onChange={(administrator) =>
                  onChange({ ...data, organization: { ...organization, administrator } })
                }
              />
            )}
          </Field>
          <Field
            label="初始資產"
            error={errors.initialAum}
            hint="若尚未入金可留空，之後由成交回報累計。"
          >
            {({ id, invalid, describedBy }) => (
              <NumberInput
                id={id}
                value={organization.initialAum}
                invalid={invalid}
                describedBy={describedBy}
                unit="NT$"
                unitPosition="leading"
                min={0}
                onChange={(initialAum) =>
                  onChange({ ...data, organization: { ...organization, initialAum } })
                }
              />
            )}
          </Field>
        </FormGrid>

        <div className="mt-6">
          <p className="mb-2 text-small font-medium text-ink">機構狀態</p>
          <RadioCardGroup
            legend="機構狀態"
            value={organization.status}
            onChange={(status) => onChange({ ...data, organization: { ...organization, status } })}
            options={STATUS_OPTIONS}
            columns={2}
          />
        </div>
      </Card>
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
        editable
        acknowledgeLabel="我已檢視三個模型的風險假設與標的配置。"
        errors={errors}
      />
    );
  }

  if (stepId === 'employees') {
    return (
      <EmployeeImportStep
        value={data.employees}
        onChange={(employees) => onChange({ ...data, employees })}
      />
    );
  }

  return <L1Review data={data} models={models} />;
}

/* -------------------------------------------------------------- Step 5 */

function L1Review({ data, models }: { data: L1OnboardingData; models: PortfolioModel[] }) {
  const enabledModels = models.filter((model) => data.models.availableModelIds.includes(model.id));
  const employeeCount = data.employees.rows.length;
  const unassessed = data.employees.rows.filter((row) => !row.riskKey).length;

  const warnings: string[] = [];
  if (employeeCount === 0) warnings.push('尚未匯入員工名單，機構建立後無法立即執行試算或交易。');
  if (unassessed > 0)
    warnings.push(`${unassessed} 位員工尚未評估風險屬性，系統無法為其配對投組模型。`);
  if (data.organization.status === 'negotiating')
    warnings.push('機構狀態為「洽談中」，簽署完成後請於機構管理更新狀態。');
  if (data.organization.initialAum === null)
    warnings.push('未填寫初始資產，AUM 將自第一筆成交回報起累計。');

  return (
    <>
      <Card>
        <h3 className="text-h3 text-ink">機構</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <SummaryItem label="機構名稱" value={data.organization.name} />
          <SummaryItem label="機構代碼" value={data.organization.code} />
          <SummaryItem label="主要管理人" value={data.organization.administrator} />
          <SummaryItem
            label="狀態"
            value={data.organization.status === 'signed' ? '已簽署' : '洽談中'}
          />
          <SummaryItem
            label="初始資產"
            value={data.organization.initialAum === null ? '未填寫' : formatNT(data.organization.initialAum)}
          />
        </dl>
      </Card>

      <Card>
        <h3 className="text-h3 text-ink">投組模型</h3>
        {enabledModels.length === 0 ? (
          <p className="mt-3 text-body text-muted">尚未開放任何模型。</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {enabledModels.map((model) => (
              <li key={model.id} className="flex items-center justify-between gap-4">
                <span className="text-body text-ink">{model.name}</span>
                <span className="tnum text-small text-muted">
                  預期報酬 {model.expectedReturnPct}% · 波動度 {model.volatilityPct}% ·{' '}
                  {model.holdings.length} 檔標的
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-h3 text-ink">員工</h3>
          <StatusBadge tone={employeeCount > 0 ? 'success' : 'attention'}>
            {employeeCount} 位
          </StatusBadge>
        </div>
        <p className="mt-3 text-body text-muted">
          {employeeCount > 0
            ? `已加入 ${employeeCount} 位員工${data.employees.fileName ? `，來源檔案 ${data.employees.fileName}` : ''}。`
            : '尚未加入員工，可於「機構 → 員工」隨時匯入。'}
        </p>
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
          所有必要項目皆已填寫，可以進入管理平台。
        </InlineAlert>
      )}
    </>
  );
}

export function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-label text-muted">{label}</dt>
      <dd className="mt-1 text-body text-ink">{value || '未填寫'}</dd>
    </div>
  );
}
