/**
 * L3 retirement preparation — 06_SCREEN_SPECS.md §L3 Retirement preparation.
 * Progress ring, estimated future assets, estimated age of reaching the goal,
 * and the four-source breakdown with colours shared by list, bar, and legend.
 */

import { Link } from 'react-router-dom';

import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { ErrorState, InlineAlert, LoadingSkeleton } from '@/components/feedback/states';
import { computePreparation } from '@/domain/engines/preparation';
import {
  monthlyContribution,
  projectAgeReachingTarget,
  retirementProgressPct,
} from '@/domain/engines/retirement';
import { formatNT, formatRatio } from '@/lib/format';
import { useProfile } from '@/features/personal/usePersonal';
import type { EmployeeFinancialProfile } from '@/domain/types';

export function Preparation() {
  const { data: profile, status, error, reload } = useProfile();

  return (
    <SectionPage
      title="退休準備進度"
      description="目前的準備程度，以及未來資產由哪些來源組成。"
      showFreshness
    >
      {status === 'loading' ? <LoadingSkeleton rows={6} label="載入準備進度" /> : null}
      {status === 'error' ? (
        <ErrorState title="無法載入準備進度" error={error} onRetry={reload} />
      ) : null}
      {profile ? <PreparationBody profile={profile} /> : null}
    </SectionPage>
  );
}

function PreparationBody({ profile }: { profile: EmployeeFinancialProfile }) {
  const preparation = computePreparation(profile);
  const progress = retirementProgressPct(profile);
  const targetAge = projectAgeReachingTarget(profile);
  const total = preparation.sources.reduce((sum, source) => sum + source.amount, 0);
  const returnLabel = formatRatio(profile.assumedAnnualReturnRate * 100);

  return (
    <>
      <Card>
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center">
          <ProgressRing value={progress} label="目標達成度" />
          <dl className="grid flex-1 gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-label text-muted">目前累積資產</dt>
              <dd className="tnum mt-1 text-h2 text-ink">{formatNT(profile.totalAssets)}</dd>
            </div>
            <div>
              <dt className="text-label text-muted">退休目標</dt>
              <dd className="tnum mt-1 text-h2 text-ink">
                {formatNT(profile.retirementTargetAssets)}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted">
                {profile.targetRetirementAge} 歲時推估資產
              </dt>
              <dd className="tnum mt-1 text-h2 text-ink">
                {formatNT(preparation.estimatedAssets)}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted">預估達成目標年齡</dt>
              <dd className="tnum mt-1 text-h2 text-ink">
                {Number.isFinite(targetAge) ? `${targetAge.toFixed(1)} 歲` : '目前條件無法達成'}
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <Card>
        <h2 className="text-h3 text-ink">未來資產的組成</h2>
        <p className="mt-1 text-small text-muted">
          {profile.targetRetirementAge} 歲時推估的 {formatNT(preparation.estimatedAssets)}{' '}
          由以下四個來源組成。
        </p>

        <div className="mt-5 flex h-4 w-full overflow-hidden rounded-full bg-subtle">
          {preparation.sources.map((source) => {
            const share = total > 0 ? (source.amount / total) * 100 : 0;
            if (share <= 0) return null;
            return (
              <span
                key={source.key}
                title={`${source.label} ${formatNT(source.amount)}`}
                style={{ width: `${share}%`, backgroundColor: source.color }}
              />
            );
          })}
        </div>

        <ul className="mt-5 space-y-3">
          {preparation.sources.map((source) => {
            const share = total > 0 ? (source.amount / total) * 100 : 0;
            const isBenefit = source.key === 'employer-benefit';
            return (
              <li
                key={source.key}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3 last:border-0"
              >
                <span className="flex items-center gap-2 text-body text-ink">
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: source.color }}
                  />
                  {source.label}
                  {isBenefit && preparation.benefitNotConfigured ? (
                    <span className="text-small text-muted">（尚未設定）</span>
                  ) : null}
                </span>
                <span className="tnum text-body text-ink">
                  {formatNT(source.amount)}
                  <span className="ml-2 text-small text-muted">{formatRatio(share)}</span>
                </span>
              </li>
            );
          })}
        </ul>

        {preparation.benefitNotConfigured ? (
          <div className="mt-5">
            <InlineAlert tone="info" title="關於「公司定期福利金」">
              您的公司目前沒有設定定期福利金項目，因此金額為 0。雇主每月的固定提撥已計入「雇主提撥」，不會重複計算。
            </InlineAlert>
          </div>
        ) : null}
      </Card>

      <Card>
        <h2 className="text-h3 text-ink">這個估算是怎麼來的</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-body text-muted">
          <li>
            以目前資產 {formatNT(profile.totalAssets)} 為起點，每月投入 NT$
            {monthlyContribution(profile).toLocaleString('zh-TW')}
            （雇主 NT${profile.monthlyEmployerContribution.toLocaleString('zh-TW')}、個人 NT$
            {profile.monthlyEmployeeContribution.toLocaleString('zh-TW')}），
            推估至 {profile.targetRetirementAge} 歲。
          </li>
          <li>
            假設年化報酬 {returnLabel}，以每月複利計算。這是退休試算的規劃參數，可在規劃工具中調整。
          </li>
          <li>
            「雇主提撥」與「個人自提」為已投入加上未來將投入的金額；「投資成長」為推估總額扣除所有提撥後的餘額。四個來源相加等於推估總額。
          </li>
          <li>達成度以目前累積資產除以退休目標計算，不含未來提撥。</li>
          <li>所有數字為規劃估算，非保證報酬。</li>
        </ul>

        <div className="mt-5 flex flex-wrap gap-4">
          <Link to="/l3/planning/retirement" className="text-body text-blue-600 hover:underline">
            調整試算假設
          </Link>
          <Link to="/l3/planning/withdrawal" className="text-body text-blue-600 hover:underline">
            試算退休後提領
          </Link>
        </div>
      </Card>
    </>
  );
}
