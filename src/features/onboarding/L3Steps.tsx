/**
 * L3 employee onboarding steps — 05_ONBOARDING.md §L3 onboarding.
 * Six steps: identity confirmation → retirement goal → risk/KYC assessment →
 * contribution preference → first plan preview → complete.
 */

import { Card } from '@/components/ui/Card';
import {
  Checkbox,
  Field,
  FormGrid,
  NumberInput,
  RadioCardGroup,
} from '@/components/ui/Field';
import { InlineAlert, StatusBadge } from '@/components/feedback/states';
import { SummaryItem } from '@/features/onboarding/L1Steps';
import {
  KYC_MAX_SCORE,
  KYC_QUESTIONS,
  RISK_RESULT_EXPLANATION,
  isComplete,
  scoreAnswers,
  scoreToRiskKey,
} from '@/domain/kyc';
import {
  ONBOARDING_ASSUMED_ANNUAL_RETURN,
  projectRetirement,
} from '@/domain/engines/retirement';
import { formatCurrency, formatNT, formatRatio } from '@/lib/format';
import type { FieldErrors, L3OnboardingData } from '@/domain/onboarding';
import type { PortfolioModel, RiskKey } from '@/domain/types';

const RISK_LABELS: Record<RiskKey, string> = {
  RR3: '保守型 (RR3)',
  RR4: '穩健型 (RR4)',
  RR5: '積極型 (RR5)',
};

const RETURN_LABEL = `${(ONBOARDING_ASSUMED_ANNUAL_RETURN * 100).toFixed(1)}%`;

const ESTIMATE_CAVEAT =
  `以下金額為依您填寫的條件與假設年化報酬 ${RETURN_LABEL} 推估的結果，並非保證報酬。` +
  '實際結果會隨市場波動、提撥變動與費用而不同。';

/** Total monthly contribution used by every L3 projection in this flow. */
function monthlyTotal(data: L3OnboardingData): number {
  const self = data.contribution.monthlyContribution ?? data.goal.monthlyContribution ?? 0;
  return data.identity.employerContribution + self;
}

function projectToRetirement(data: L3OnboardingData, monthly: number) {
  const age = data.goal.currentAge ?? 0;
  const retireAge = data.goal.targetRetirementAge ?? age + 1;
  return projectRetirement({
    age,
    retireAge,
    monthly,
    start: data.goal.currentAssets ?? 0,
    r: ONBOARDING_ASSUMED_ANNUAL_RETURN,
  });
}

interface L3StepsProps {
  stepId: string;
  data: L3OnboardingData;
  onChange: (next: L3OnboardingData) => void;
  errors: FieldErrors;
  models: PortfolioModel[];
}

export function L3Steps({ stepId, data, onChange, errors, models }: L3StepsProps) {
  if (stepId === 'identity') return <IdentityStep data={data} />;
  if (stepId === 'goal') return <GoalStep data={data} onChange={onChange} errors={errors} />;
  if (stepId === 'kyc') return <KycStep data={data} onChange={onChange} errors={errors} />;
  if (stepId === 'contribution')
    return <ContributionStep data={data} onChange={onChange} errors={errors} />;
  if (stepId === 'preview') return <PreviewStep data={data} models={models} />;
  return <CompleteStep data={data} models={models} />;
}

/* -------------------------------------------------------------- Step 1 */

function IdentityStep({ data }: { data: L3OnboardingData }) {
  return (
    <>
      <InlineAlert tone="info" title="這些資料由雇主提供">
        姓名、任職公司、部門與雇主提撥金額由您的公司管理人維護，無法在此修改。如有誤請聯繫公司人資。
      </InlineAlert>

      <Card>
        <dl className="grid gap-5 sm:grid-cols-2">
          <SummaryItem label="姓名" value={data.identity.name} />
          <SummaryItem label="任職公司" value={data.identity.employer} />
          <SummaryItem label="部門" value={data.identity.department} />
          <SummaryItem
            label="雇主每月提撥"
            value={formatCurrency(data.identity.employerContribution)}
          />
        </dl>
      </Card>
    </>
  );
}

/* -------------------------------------------------------------- Step 2 */

function GoalStep({
  data,
  onChange,
  errors,
}: {
  data: L3OnboardingData;
  onChange: (next: L3OnboardingData) => void;
  errors: FieldErrors;
}) {
  const { goal } = data;
  const update = (patch: Partial<L3OnboardingData['goal']>) =>
    onChange({ ...data, goal: { ...goal, ...patch } });

  return (
    <Card>
      <FormGrid>
        <Field label="目前年齡" required error={errors.currentAge}>
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={goal.currentAge}
              invalid={invalid}
              describedBy={describedBy}
              unit="歲"
              min={18}
              max={75}
              onChange={(currentAge) => update({ currentAge })}
            />
          )}
        </Field>
        <Field label="目標退休年齡" required error={errors.targetRetirementAge}>
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={goal.targetRetirementAge}
              invalid={invalid}
              describedBy={describedBy}
              unit="歲"
              min={19}
              max={90}
              onChange={(targetRetirementAge) => update({ targetRetirementAge })}
            />
          )}
        </Field>
        <Field
          label="目前退休資產"
          required
          error={errors.currentAssets}
          hint="已累積的退休相關資產，尚未累積請填 0。"
        >
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={goal.currentAssets}
              invalid={invalid}
              describedBy={describedBy}
              unit="NT$"
              unitPosition="leading"
              min={0}
              onChange={(currentAssets) => update({ currentAssets })}
            />
          )}
        </Field>
        <Field
          label="每月個人提撥"
          required
          error={errors.monthlyContribution}
          hint="雇主提撥之外，您預計每月自行投入的金額。"
        >
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={goal.monthlyContribution}
              invalid={invalid}
              describedBy={describedBy}
              unit="NT$"
              unitPosition="leading"
              min={0}
              onChange={(monthlyContribution) => update({ monthlyContribution })}
            />
          )}
        </Field>
        <Field
          label="目標退休資產"
          required
          error={errors.targetAssets}
          hint="您希望退休時累積到的總金額。"
        >
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={goal.targetAssets}
              invalid={invalid}
              describedBy={describedBy}
              unit="NT$"
              unitPosition="leading"
              min={0}
              onChange={(targetAssets) => update({ targetAssets })}
            />
          )}
        </Field>
      </FormGrid>
    </Card>
  );
}

/* -------------------------------------------------------------- Step 3 */

function KycStep({
  data,
  onChange,
  errors,
}: {
  data: L3OnboardingData;
  onChange: (next: L3OnboardingData) => void;
  errors: FieldErrors;
}) {
  const { answers } = data.kyc;
  const complete = isComplete(answers);
  const score = scoreAnswers(answers);
  const result = complete ? scoreToRiskKey(score) : null;

  const answer = (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    const nextComplete = isComplete(nextAnswers);
    onChange({
      ...data,
      kyc: {
        answers: nextAnswers,
        result: nextComplete ? scoreToRiskKey(scoreAnswers(nextAnswers)) : null,
        // Changing an answer invalidates a previous confirmation.
        confirmed: false,
      },
    });
  };

  return (
    <>
      {KYC_QUESTIONS.map((question, index) => (
        <Card key={question.id}>
          <p className="text-label text-muted">問題 {index + 1} / {KYC_QUESTIONS.length}</p>
          <h3 className="mt-1.5 text-h3 text-ink">{question.prompt}</h3>
          <p className="mt-1.5 text-small text-muted">為什麼要問：{question.rationale}</p>
          <div className="mt-4">
            <RadioCardGroup
              legend={question.prompt}
              value={answers[question.id] ?? ''}
              onChange={(optionId) => answer(question.id, optionId)}
              options={question.options.map((option) => ({
                value: option.id,
                label: option.label,
              }))}
            />
          </div>
        </Card>
      ))}

      {errors.answers ? <InlineAlert tone="error">{errors.answers}</InlineAlert> : null}

      {result ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-h3 text-ink">評估結果</h3>
            <StatusBadge tone="info">
              得分 {score} / {KYC_MAX_SCORE}
            </StatusBadge>
          </div>
          <p className="tnum mt-4 text-h2 text-ink">{RISK_LABELS[result]}</p>
          <p className="mt-2 text-body text-muted">{RISK_RESULT_EXPLANATION[result]}</p>
          <p className="mt-3 text-small text-muted">
            評分區間：5–8 分為保守型 RR3、9–12 分為穩健型 RR4、13–15 分為積極型
            RR5。日後可於「個人設定 → 風險屬性」重新評估。
          </p>

          <div className="mt-5 border-t border-line pt-4">
            <Checkbox
              checked={data.kyc.confirmed}
              onChange={(confirmed) => onChange({ ...data, kyc: { ...data.kyc, confirmed } })}
              label="我已了解評估結果，並同意以此風險屬性配對投資組合。"
              error={errors.confirmed}
            />
          </div>
        </Card>
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------- Step 4 */

function ContributionStep({
  data,
  onChange,
  errors,
}: {
  data: L3OnboardingData;
  onChange: (next: L3OnboardingData) => void;
  errors: FieldErrors;
}) {
  const employer = data.identity.employerContribution;
  const self = data.contribution.monthlyContribution ?? data.goal.monthlyContribution ?? 0;

  const employerOnly = projectToRetirement(data, employer);
  const withSelf = projectToRetirement(data, employer + self);
  const difference = withSelf.final - employerOnly.final;
  const canProject = data.goal.currentAge !== null && data.goal.targetRetirementAge !== null;

  return (
    <>
      <Card>
        <h3 className="text-h3 text-ink">雇主提撥</h3>
        <p className="tnum mt-2 text-h2 text-ink">
          NT${employer.toLocaleString('zh-TW')}
          <span className="ml-2 text-body font-normal text-muted">／月</span>
        </p>
        <p className="mt-2 text-small text-muted">
          由公司每月為您投入，不需要您額外負擔，會與自提金合併投入同一個投資組合。
        </p>
      </Card>

      <Card>
        <Field
          label="我每月想自行投入"
          error={errors.monthlyContribution}
          hint="可以先填 0，日後隨時在個人頁面調整。"
        >
          {({ id, invalid, describedBy }) => (
            <NumberInput
              id={id}
              value={data.contribution.monthlyContribution}
              invalid={invalid}
              describedBy={describedBy}
              unit="NT$"
              unitPosition="leading"
              min={0}
              step={500}
              onChange={(monthlyContribution) =>
                onChange({ ...data, contribution: { monthlyContribution } })
              }
            />
          )}
        </Field>

        {canProject ? (
          <div className="mt-6 border-t border-line pt-5">
            <h4 className="text-h3 text-ink">對退休資產的影響</h4>
            <dl className="mt-4 grid gap-5 sm:grid-cols-3">
              <div>
                <dt className="text-label text-muted">僅雇主提撥</dt>
                <dd className="tnum mt-1 text-h3 text-ink">{formatNT(employerOnly.final)}</dd>
              </div>
              <div>
                <dt className="text-label text-muted">加上自提後</dt>
                <dd className="tnum mt-1 text-h3 text-ink">{formatNT(withSelf.final)}</dd>
              </div>
              <div>
                <dt className="text-label text-muted">差額</dt>
                <dd className="tnum mt-1 text-h3 text-blue-600">
                  {self > 0 ? `+${formatNT(difference)}` : '—'}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-small text-muted">{ESTIMATE_CAVEAT}</p>
          </div>
        ) : null}
      </Card>
    </>
  );
}

/* -------------------------------------------------------------- Step 5 */

function PreviewStep({ data, models }: { data: L3OnboardingData; models: PortfolioModel[] }) {
  const result = data.kyc.result;
  const model = models.find((candidate) => candidate.riskKey === result);

  const employer = data.identity.employerContribution;
  const self = data.contribution.monthlyContribution ?? data.goal.monthlyContribution ?? 0;
  const total = monthlyTotal(data);
  const projection = projectToRetirement(data, total);

  const target = data.goal.targetAssets ?? 0;
  const achievementPct = target > 0 ? (projection.final / target) * 100 : null;
  const onTrack = achievementPct !== null && achievementPct >= 100;
  const shortfall = target - projection.final;

  return (
    <>
      <Card>
        <h3 className="text-h3 text-ink">您的風險屬性與投資組合</h3>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StatusBadge tone="info">{result ? RISK_LABELS[result] : '尚未評估'}</StatusBadge>
          {model ? (
            <span className="text-body text-muted">
              配對投組：{model.name}．{model.holdings.length} 檔標的．預期年化報酬{' '}
              {formatRatio(model.expectedReturnPct)}
            </span>
          ) : null}
        </div>
      </Card>

      <Card>
        <h3 className="text-h3 text-ink">每月投入結構</h3>
        <dl className="mt-4 grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">雇主提撥</dt>
            <dd className="tnum mt-1 text-h3 text-ink">
              NT${employer.toLocaleString('zh-TW')}
            </dd>
          </div>
          <div>
            <dt className="text-label text-muted">個人自提</dt>
            <dd className="tnum mt-1 text-h3 text-ink">NT${self.toLocaleString('zh-TW')}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">每月合計</dt>
            <dd className="tnum mt-1 text-h3 text-ink">NT${total.toLocaleString('zh-TW')}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
            <span
              style={{
                width: `${total > 0 ? (employer / total) * 100 : 0}%`,
                backgroundColor: 'var(--color-blue-600)',
              }}
            />
            <span
              style={{
                width: `${total > 0 ? (self / total) * 100 : 0}%`,
                backgroundColor: 'var(--color-green-600)',
              }}
            />
          </div>
          <div className="mt-2 flex gap-4 text-small text-muted">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--color-blue-600)' }}
              />
              雇主提撥
            </span>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--color-green-600)' }}
              />
              個人自提
            </span>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-h3 text-ink">退休資產推估</h3>
        <dl className="mt-4 grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted">
              {data.goal.targetRetirementAge} 歲時推估資產
            </dt>
            <dd className="tnum mt-1 text-h2 text-ink">{formatNT(projection.final)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">您設定的目標</dt>
            <dd className="tnum mt-1 text-h2 text-ink">{formatNT(target)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted">達成度</dt>
            <dd className="tnum mt-1 text-h2 text-ink">
              {achievementPct === null ? '—' : formatRatio(achievementPct)}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-small text-muted">
          推估期間 {projection.years} 年，每月投入 NT${total.toLocaleString('zh-TW')}。{ESTIMATE_CAVEAT}
        </p>
      </Card>

      {achievementPct === null ? null : onTrack ? (
        <InlineAlert tone="info" title="下一步建議">
          依目前條件推估，退休資產可達成您設定的目標。建議完成設定後於「規劃工具 →
          退休試算」調整假設，確認不同報酬情境下的結果。
        </InlineAlert>
      ) : (
        <InlineAlert tone="warning" title="下一步建議">
          依目前條件推估，距離目標尚有 {formatNT(shortfall)}。可考慮提高每月自提金額、延後退休年齡，
          或於「規劃工具 → 退休試算」檢視不同情境。
        </InlineAlert>
      )}
    </>
  );
}

/* -------------------------------------------------------------- Step 6 */

function CompleteStep({ data, models }: { data: L3OnboardingData; models: PortfolioModel[] }) {
  const model = models.find((candidate) => candidate.riskKey === data.kyc.result);

  return (
    <>
      <InlineAlert tone="success" title="您的退休計畫已建立">
        往後每月的雇主提撥與自提金會依配對的投資組合自動投入，您可以隨時調整假設與自提金額。
      </InlineAlert>

      <Card>
        <dl className="grid gap-5 sm:grid-cols-2">
          <SummaryItem label="風險屬性" value={model ? model.name : '尚未評估'} />
          <SummaryItem
            label="每月投入合計"
            value={formatCurrency(monthlyTotal(data))}
          />
          <SummaryItem
            label="目標退休年齡"
            value={data.goal.targetRetirementAge === null ? '未設定' : `${data.goal.targetRetirementAge} 歲`}
          />
          <SummaryItem
            label="目標退休資產"
            value={data.goal.targetAssets === null ? '未設定' : formatNT(data.goal.targetAssets)}
          />
        </dl>
      </Card>
    </>
  );
}
