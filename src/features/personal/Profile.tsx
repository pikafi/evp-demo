/**
 * L3 profile — 06_SCREEN_SPECS.md §L3 Profile.
 * Identity header shared by all four tabs, personal details, risk/KYC with a
 * retake flow, security, and notification preferences. Every form reports an
 * explicit save confirmation.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Checkbox, Field, FormGrid, RadioCardGroup, TextInput } from '@/components/ui/Field';
import {
  ErrorState,
  InlineAlert,
  LoadingSkeleton,
  StatusBadge,
} from '@/components/feedback/states';
import { useAsync } from '@/hooks/useAsync';
import { useEmployeeId, useProfile } from '@/features/personal/usePersonal';
import {
  KYC_MAX_SCORE,
  KYC_QUESTIONS,
  RISK_RESULT_EXPLANATION,
  isComplete,
  scoreAnswers,
  scoreToRiskKey,
} from '@/domain/kyc';
import { MOCK_MODELS } from '@/data/mock/models';
import { formatDate, formatRatio } from '@/lib/format';
import type { NotificationPreferences, PersonalDetails } from '@/data/adapter';
import type { KycAssessment, RiskKey } from '@/domain/types';

const RISK_LABELS: Record<RiskKey, string> = {
  RR3: '保守型 (RR3)',
  RR4: '穩健型 (RR4)',
  RR5: '積極型 (RR5)',
};

/* ------------------------------------------------------------------ header */

function ProfileHeader() {
  const employeeId = useEmployeeId();
  const { adapter } = useSession();
  const details = useAsync(
    () => (employeeId ? adapter.getPersonalDetails(employeeId) : Promise.reject(new Error('無員工資料'))),
    [adapter, employeeId],
  );
  const kyc = useAsync(
    () => (employeeId ? adapter.getKycAssessment(employeeId) : Promise.resolve(null)),
    [adapter, employeeId],
  );

  if (!details.data) return null;
  const risk = kyc.data?.result;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-h3 text-white"
          >
            {details.data.name.slice(0, 1)}
          </span>
          <div>
            <p className="text-h3 text-ink">{details.data.name}</p>
            <p className="mt-0.5 text-small text-muted">
              {details.data.employer}．{details.data.department}．員工編號{' '}
              {details.data.employeeId}
            </p>
          </div>
        </div>
        {risk ? <StatusBadge tone="info">{RISK_LABELS[risk]}</StatusBadge> : null}
      </div>
    </Card>
  );
}

/** Inline save confirmation, per 06_SCREEN_SPECS.md ("Save confirmation"). */
function SaveNotice({ state }: { state: 'idle' | 'saving' | 'saved' | 'error'; }) {
  if (state === 'saved') return <InlineAlert tone="success">已儲存變更。</InlineAlert>;
  if (state === 'error') return <InlineAlert tone="error">儲存失敗，請稍後再試。</InlineAlert>;
  return null;
}

/* ---------------------------------------------------------- personal info */

export function ProfileDetails() {
  const employeeId = useEmployeeId();
  const { adapter, signOut } = useSession();
  const navigate = useNavigate();
  const loaded = useAsync(
    () => (employeeId ? adapter.getPersonalDetails(employeeId) : Promise.reject(new Error('無員工資料'))),
    [adapter, employeeId],
  );

  const [form, setForm] = useState<PersonalDetails | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (loaded.data) setForm(loaded.data);
  }, [loaded.data]);

  const save = async () => {
    if (!form) return;
    const found: Record<string, string> = {};
    if (!form.name.trim()) found.name = '請輸入姓名。';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = '電子郵件格式不正確。';
    if (!/^[0-9-+() ]{8,20}$/.test(form.phone.trim())) found.phone = '請輸入有效的聯絡電話。';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setState('idle');
      return;
    }

    setState('saving');
    try {
      await adapter.savePersonalDetails(form);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  return (
    <SectionPage title="個人設定" description="基本資料、風險屬性、安全與通知設定。">
      <ProfileHeader />

      {loaded.status === 'loading' ? <LoadingSkeleton rows={4} label="載入個人資料" /> : null}
      {loaded.status === 'error' ? (
        <ErrorState title="無法載入個人資料" error={loaded.error} onRetry={loaded.reload} />
      ) : null}

      {form ? (
        <Card>
          <h2 className="text-h3 text-ink">基本資料</h2>
          <p className="mt-1 text-small text-muted">
            員工編號、公司與部門由雇主維護，無法自行修改。
          </p>

          <div className="mt-5 space-y-5">
            <FormGrid>
              <Field label="員工編號">
                {({ id }) => (
                  <TextInput id={id} value={form.employeeId} disabled onChange={() => {}} />
                )}
              </Field>
              <Field label="姓名" required error={errors.name}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    value={form.name}
                    invalid={invalid}
                    describedBy={describedBy}
                    onChange={(name) => setForm({ ...form, name })}
                  />
                )}
              </Field>
              <Field label="電子郵件" required error={errors.email}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    type="email"
                    value={form.email}
                    invalid={invalid}
                    describedBy={describedBy}
                    onChange={(email) => setForm({ ...form, email })}
                  />
                )}
              </Field>
              <Field label="聯絡電話" required error={errors.phone}>
                {({ id, invalid, describedBy }) => (
                  <TextInput
                    id={id}
                    value={form.phone}
                    invalid={invalid}
                    describedBy={describedBy}
                    onChange={(phone) => setForm({ ...form, phone })}
                  />
                )}
              </Field>
              <Field label="任職公司">
                {({ id }) => <TextInput id={id} value={form.employer} disabled onChange={() => {}} />}
              </Field>
              <Field label="部門">
                {({ id }) => (
                  <TextInput id={id} value={form.department} disabled onChange={() => {}} />
                )}
              </Field>
            </FormGrid>

            <SaveNotice state={state} />

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={save} disabled={state === 'saving'}>
                {state === 'saving' ? '儲存中…' : '儲存變更'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  signOut();
                  navigate('/');
                }}
              >
                登出
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </SectionPage>
  );
}

/* ------------------------------------------------------------------- KYC */

export function ProfileKyc() {
  const employeeId = useEmployeeId();
  const { adapter } = useSession();
  const profile = useProfile();
  const loaded = useAsync(
    () => (employeeId ? adapter.getKycAssessment(employeeId) : Promise.resolve(null)),
    [adapter, employeeId],
  );

  const [retaking, setRetaking] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const complete = isComplete(answers);
  const score = scoreAnswers(answers);
  const pendingResult = complete ? scoreToRiskKey(score) : null;

  const current = loaded.data;
  const currentModel = useMemo(
    () => MOCK_MODELS.find((model) => model.riskKey === current?.result),
    [current?.result],
  );

  const startRetake = () => {
    setAnswers(current?.answers ?? {});
    setRetaking(true);
    setState('idle');
    setError(null);
  };

  const submit = async () => {
    if (!employeeId || !pendingResult) {
      setError('請回答全部五個問題。');
      return;
    }
    setError(null);
    setState('saving');
    try {
      const assessment: KycAssessment = {
        id: `KYC-${employeeId}-${Date.now()}`,
        employeeId,
        completedAt: new Date().toISOString().slice(0, 19),
        answers,
        totalScore: score,
        result: pendingResult,
      };
      await adapter.saveKycAssessment(assessment);
      setState('saved');
      setRetaking(false);
      loaded.reload();
      profile.reload();
    } catch {
      setState('error');
    }
  };

  return (
    <SectionPage title="個人設定" description="基本資料、風險屬性、安全與通知設定。">
      <ProfileHeader />

      {loaded.status === 'loading' ? <LoadingSkeleton rows={4} label="載入風險屬性" /> : null}
      {loaded.status === 'error' ? (
        <ErrorState title="無法載入風險屬性" error={loaded.error} onRetry={loaded.reload} />
      ) : null}

      {loaded.status === 'ready' && !current ? (
        <InlineAlert tone="warning" title="尚未完成風險屬性評估">
          完成評估後，系統才能為您配對合適的投資組合。
        </InlineAlert>
      ) : null}

      {current && !retaking ? (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h3 text-ink">目前的風險屬性</h2>
              <p className="tnum mt-3 text-h2 text-ink">{RISK_LABELS[current.result]}</p>
              <p className="mt-2 text-small text-muted">
                上次評估日期 {formatDate(current.completedAt)}．得分 {current.totalScore} /{' '}
                {KYC_MAX_SCORE}
              </p>
            </div>
            <Button variant="secondary" onClick={startRetake}>
              重新評估
            </Button>
          </div>

          <p className="mt-4 text-body text-muted">{RISK_RESULT_EXPLANATION[current.result]}</p>

          {currentModel ? (
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-small text-muted">
                配對投組：{currentModel.name}．模型長期預期年化報酬{' '}
                {formatRatio(currentModel.expectedReturnPct)}．年化波動度{' '}
                {formatRatio(currentModel.volatilityPct)}
              </p>
              <p className="mt-2 text-small text-muted">
                模型的長期預期報酬描述投資組合本身的特性，與退休試算頁面可調整的假設報酬
                {profile.data
                  ? ` ${formatRatio(profile.data.assumedAnnualReturnRate * 100)}`
                  : ''}
                是不同的參數。
              </p>
            </div>
          ) : null}

          <div className="mt-5">
            <SaveNotice state={state} />
          </div>
        </Card>
      ) : null}

      {retaking ? (
        <>
          <InlineAlert tone="info">
            重新評估會覆蓋目前的風險屬性，並依新結果重新配對投資組合。
          </InlineAlert>

          {KYC_QUESTIONS.map((question, index) => (
            <Card key={question.id}>
              <p className="text-label text-muted">
                問題 {index + 1} / {KYC_QUESTIONS.length}
              </p>
              <h3 className="mt-1.5 text-h3 text-ink">{question.prompt}</h3>
              <p className="mt-1.5 text-small text-muted">為什麼要問：{question.rationale}</p>
              <div className="mt-4">
                <RadioCardGroup
                  legend={question.prompt}
                  value={answers[question.id] ?? ''}
                  onChange={(optionId) => setAnswers({ ...answers, [question.id]: optionId })}
                  options={question.options.map((option) => ({
                    value: option.id,
                    label: option.label,
                  }))}
                />
              </div>
            </Card>
          ))}

          {pendingResult ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-h3 text-ink">新的評估結果</h3>
                <StatusBadge tone="info">
                  得分 {score} / {KYC_MAX_SCORE}
                </StatusBadge>
              </div>
              <p className="tnum mt-4 text-h2 text-ink">{RISK_LABELS[pendingResult]}</p>
              <p className="mt-2 text-body text-muted">{RISK_RESULT_EXPLANATION[pendingResult]}</p>
              {current && pendingResult !== current.result ? (
                <div className="mt-4">
                  <InlineAlert tone="warning" title="風險屬性將變更">
                    由 {RISK_LABELS[current.result]} 變更為 {RISK_LABELS[pendingResult]}
                    ，確認後系統會重新配對投資組合。
                  </InlineAlert>
                </div>
              ) : null}
            </Card>
          ) : null}

          {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
          <SaveNotice state={state} />

          <div className="flex flex-wrap gap-3">
            <Button onClick={submit} disabled={state === 'saving'}>
              {state === 'saving' ? '儲存中…' : '確認新的風險屬性'}
            </Button>
            <Button variant="secondary" onClick={() => setRetaking(false)}>
              取消
            </Button>
          </div>
        </>
      ) : null}
    </SectionPage>
  );
}

/* -------------------------------------------------------------- security */

export function ProfileSecurity() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    const found: Record<string, string> = {};
    if (!current) found.current = '請輸入目前密碼。';
    if (next.length < 12) found.next = '新密碼至少需 12 個字元。';
    else if (!/[A-Za-z]/.test(next) || !/[0-9]/.test(next))
      found.next = '新密碼需同時包含英文字母與數字。';
    else if (next === current) found.next = '新密碼不可與目前密碼相同。';
    if (confirm !== next) found.confirm = '兩次輸入的新密碼不一致。';

    setErrors(found);
    setSubmitted(Object.keys(found).length === 0);
  };

  return (
    <SectionPage title="個人設定" description="基本資料、風險屬性、安全與通知設定。">
      <ProfileHeader />

      <Card>
        <h2 className="text-h3 text-ink">變更密碼</h2>
        <p className="mt-1 text-small text-muted">
          密碼至少 12 個字元，需同時包含英文字母與數字。
        </p>

        <div className="mt-5 max-w-md space-y-5">
          <Field label="目前密碼" required error={errors.current}>
            {({ id, invalid, describedBy }) => (
              <input
                id={id}
                type="password"
                value={current}
                autoComplete="current-password"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(event) => setCurrent(event.target.value)}
                className={`h-10 w-full rounded-lg border bg-surface px-3 text-body text-ink ${
                  invalid ? 'border-red-600' : 'border-line'
                }`}
              />
            )}
          </Field>
          <Field label="新密碼" required error={errors.next}>
            {({ id, invalid, describedBy }) => (
              <input
                id={id}
                type="password"
                value={next}
                autoComplete="new-password"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(event) => setNext(event.target.value)}
                className={`h-10 w-full rounded-lg border bg-surface px-3 text-body text-ink ${
                  invalid ? 'border-red-600' : 'border-line'
                }`}
              />
            )}
          </Field>
          <Field label="確認新密碼" required error={errors.confirm}>
            {({ id, invalid, describedBy }) => (
              <input
                id={id}
                type="password"
                value={confirm}
                autoComplete="new-password"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(event) => setConfirm(event.target.value)}
                className={`h-10 w-full rounded-lg border bg-surface px-3 text-body text-ink ${
                  invalid ? 'border-red-600' : 'border-line'
                }`}
              />
            )}
          </Field>

          {submitted ? (
            <InlineAlert tone="warning" title="尚未完成變更">
              密碼變更需要身分驗證服務，目前尚未串接後端，因此無法實際更新。輸入格式已通過驗證。
            </InlineAlert>
          ) : null}

          <Button onClick={submit}>變更密碼</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-h3 text-ink">登入安全</h2>
        <dl className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
            <dt className="text-body text-ink">兩階段驗證</dt>
            <dd className="text-small text-muted">尚未啟用（需身分驗證服務）</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-body text-ink">最近登入</dt>
            <dd className="tnum text-small text-muted">本次工作階段</dd>
          </div>
        </dl>
      </Card>
    </SectionPage>
  );
}

/* --------------------------------------------------------- notifications */

const PREFERENCE_LABELS: Record<keyof NotificationPreferences, { label: string; hint: string }> = {
  tradeConfirmations: { label: '交易完成通知', hint: '每筆提撥或交易完成時寄送電子郵件。' },
  monthlyStatement: { label: '每月對帳單', hint: '每月結算後寄送資產與提撥摘要。' },
  rebalanceAlerts: { label: '再平衡提醒', hint: '投資組合偏離目標配置達門檻時通知。' },
  productUpdates: { label: '產品與服務更新', hint: '新功能與服務調整說明。' },
};

export function ProfileNotifications() {
  const employeeId = useEmployeeId();
  const { adapter } = useSession();
  const loaded = useAsync(
    () =>
      employeeId
        ? adapter.getNotificationPreferences(employeeId)
        : Promise.reject(new Error('無員工資料')),
    [adapter, employeeId],
  );

  const [form, setForm] = useState<NotificationPreferences | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (loaded.data) setForm(loaded.data);
  }, [loaded.data]);

  const save = async () => {
    if (!form || !employeeId) return;
    setState('saving');
    try {
      await adapter.saveNotificationPreferences(employeeId, form);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  return (
    <SectionPage title="個人設定" description="基本資料、風險屬性、安全與通知設定。">
      <ProfileHeader />

      {loaded.status === 'loading' ? <LoadingSkeleton rows={4} label="載入通知設定" /> : null}
      {loaded.status === 'error' ? (
        <ErrorState title="無法載入通知設定" error={loaded.error} onRetry={loaded.reload} />
      ) : null}

      {form ? (
        <Card>
          <h2 className="text-h3 text-ink">通知設定</h2>
          <p className="mt-1 text-small text-muted">
            交易與對帳相關通知會寄送至您在基本資料設定的電子郵件。
          </p>

          <div className="mt-5 space-y-4">
            {(Object.keys(PREFERENCE_LABELS) as (keyof NotificationPreferences)[]).map((key) => (
              <div key={key} className="border-b border-line pb-4 last:border-0 last:pb-0">
                <Checkbox
                  checked={form[key]}
                  onChange={(checked) => {
                    setForm({ ...form, [key]: checked });
                    setState('idle');
                  }}
                  label={
                    <span>
                      {PREFERENCE_LABELS[key].label}
                      <span className="mt-0.5 block text-small text-muted">
                        {PREFERENCE_LABELS[key].hint}
                      </span>
                    </span>
                  }
                />
              </div>
            ))}

            <SaveNotice state={state} />

            <Button onClick={save} disabled={state === 'saving'}>
              {state === 'saving' ? '儲存中…' : '儲存設定'}
            </Button>
          </div>
        </Card>
      ) : null}
    </SectionPage>
  );
}
