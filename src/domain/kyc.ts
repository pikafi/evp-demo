/**
 * Risk (KYC) assessment — 05_ONBOARDING.md §L3 step 3.
 *
 * NET-NEW. The legacy build has no questionnaire and no scoring: the risk
 * profile is a hard-coded 「穩健型 (RR4)」 badge and the 「重新測驗」 button at
 * index.html:3515 has no handler. 09_CHART_AND_DATA_REQUIREMENTS.md lists
 * "risk-profile scoring" among the formulas to preserve rather than guess, so
 * this scale is defined here in one place, kept deliberately simple and
 * transparent, and must be replaced if a real DEV specification surfaces.
 *
 * What IS preserved is the output contract: the result maps onto the existing
 * RR3 / RR4 / RR5 models, which is what the rest of the system consumes.
 */

import type { KycOption, KycQuestion, RiskKey } from '@/domain/types';

/** Five questions × three options scoring 1–3 → a 5–15 range. */
export const KYC_QUESTIONS: KycQuestion[] = [
  {
    id: 'horizon',
    prompt: '距離您預計動用這筆退休資金，還有多少時間？',
    rationale: '投資期間越長，越有時間消化短期波動，可承受的風險也越高。',
    options: [
      { id: 'short', label: '5 年以內', score: 1 },
      { id: 'mid', label: '5 至 15 年', score: 2 },
      { id: 'long', label: '15 年以上', score: 3 },
    ],
  },
  {
    id: 'experience',
    prompt: '您過去的投資經驗為何？',
    rationale: '熟悉市場波動的投資人，較不容易在下跌時做出非計畫中的決定。',
    options: [
      { id: 'none', label: '幾乎沒有，主要是定存或儲蓄險', score: 1 },
      { id: 'some', label: '有基金或 ETF 的投資經驗', score: 2 },
      { id: 'much', label: '長期投資股票或其他波動性資產', score: 3 },
    ],
  },
  {
    id: 'drawdown',
    prompt: '若這筆資產在一年內下跌 20%，您會如何反應？',
    rationale: '這是風險承受度最直接的指標；您的實際反應會決定投資組合是否走得完全程。',
    options: [
      { id: 'sell', label: '會贖回大部分，避免再虧損', score: 1 },
      { id: 'hold', label: '會感到不安，但維持原本配置', score: 2 },
      { id: 'buy', label: '視為加碼機會，繼續投入', score: 3 },
    ],
  },
  {
    id: 'income',
    prompt: '您目前的收入穩定度如何？',
    rationale: '收入穩定時，較不需要在市場低點被迫變現。',
    options: [
      { id: 'unstable', label: '波動較大或近期可能變動', score: 1 },
      { id: 'stable', label: '穩定，足以支應日常開銷', score: 2 },
      { id: 'surplus', label: '穩定且有明顯結餘可長期投入', score: 3 },
    ],
  },
  {
    id: 'priority',
    prompt: '對這筆退休資金，您最重視什麼？',
    rationale: '保本與成長無法同時最大化；這題決定投資組合往哪一端傾斜。',
    options: [
      { id: 'preserve', label: '盡量保本，報酬低一些沒關係', score: 1 },
      { id: 'balance', label: '在可接受的波動下穩健成長', score: 2 },
      { id: 'grow', label: '追求長期最大化成長，可承受較大波動', score: 3 },
    ],
  },
];

export const KYC_MIN_SCORE = KYC_QUESTIONS.length; // 5
export const KYC_MAX_SCORE = KYC_QUESTIONS.length * 3; // 15

/** Score bands. Boundaries are stated in the UI alongside the result. */
export function scoreToRiskKey(score: number): RiskKey {
  if (score <= 8) return 'RR3';
  if (score <= 12) return 'RR4';
  return 'RR5';
}

export function scoreAnswers(answers: Record<string, string>): number {
  return KYC_QUESTIONS.reduce((total, question) => {
    const option = question.options.find((candidate) => candidate.id === answers[question.id]);
    return total + (option?.score ?? 0);
  }, 0);
}

export function isComplete(answers: Record<string, string>): boolean {
  return KYC_QUESTIONS.every((question) => Boolean(answers[question.id]));
}

export function findOption(questionId: string, optionId: string): KycOption | undefined {
  return KYC_QUESTIONS.find((q) => q.id === questionId)?.options.find((o) => o.id === optionId);
}

/** Plain-language explanation shown with the result before confirmation. */
export const RISK_RESULT_EXPLANATION: Record<RiskKey, string> = {
  RR3: '您的回答偏向保本與穩定現金流。保守型投組以債券與短期收益型標的為主，波動較低，長期預期報酬也較低。',
  RR4: '您的回答顯示願意承受一定波動以換取成長。穩健型投組在全球股票與債券之間取得平衡，是多數退休準備的預設選擇。',
  RR5: '您的回答顯示投資期間長且能承受較大波動。積極型投組以全球股票為主，長期成長潛力較高，但短期下跌幅度也較大。',
};
