/**
 * Platform glossary.
 *
 * Terms defined as *this product* uses them, not in general. 「偏離率」 is
 * defined against the 3% operational threshold the exceptions lists actually
 * use; 「方案本金」 is defined as the one-time capital-preserving principal the
 * DEV_03 engine models, not as any principal. A definition that is true in the
 * abstract but does not match the number on screen is worse than none.
 *
 * Wording for the four terms that also appear in the FAQ is kept consistent
 * with the FAQ seed, so the assistant and the help drawer never disagree.
 */

import type { GlossaryEntry } from '@/features/assistant/assistantModel';

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: '偏離率',
    aliases: ['偏離', 'drift', '配置偏離'],
    definition:
      '實際持倉與目標配置的差距。本平台以 3% 為門檻，超過就會列入待檢視帳戶，並可透過再平衡試算產生調整建議。',
    route: '/l1/portfolios/advice',
  },
  {
    term: '公提金與自提金',
    aliases: ['公提', '自提', '公提金', '自提金', '雇主提撥'],
    definition:
      '公提金是雇主每月為你投入的福利金；自提金是你自願額外投入的部分。兩者都進入你專屬的信託帳戶，並依相同投資組合管理。',
  },
  {
    term: '投資成長',
    aliases: ['投資成長', '成長', 'growth'],
    definition: '目前資產中扣掉累積投入本金後的部分，也就是投資本身產生的損益。',
  },
  {
    term: '方案本金',
    aliases: ['方案本金', 'p0', '本金'],
    definition:
      '公司一次性投入的計畫資金。本模型為保本型：年度公提金由本金的投資收益支應，本金於期末取回，因此不會逐年累加。',
    route: '/l2/plan/evp',
  },
  {
    term: '回本年',
    aliases: ['回本', '回本年', 'payback'],
    definition:
      '累積的離職成本節省追平方案本金的年度。在圖表上就是「累積節省」與「方案本金」兩條線交會的位置。',
    route: '/l2/plan/evp',
  },
  {
    term: 'MOIC',
    aliases: ['moic', '回收倍率', '投資報酬倍數'],
    definition: '合計回收 ÷ 方案本金。大於 1 代表回收超過投入。',
    route: '/l2/plan/evp',
  },
  {
    term: 'Gen Z 佔比',
    aliases: ['gen z', 'genz', '世代', 'z 世代'],
    definition:
      '年輕世代在員工中的比重。留才模型假設此族群對退休福利的敏感度較高，超過 30% 時會提高留任效果係數。',
    route: '/l2/plan/evp',
  },
  {
    term: '風險屬性 RR3／RR4／RR5',
    aliases: ['rr3', 'rr4', 'rr5', '風險屬性', 'kyc', '風險等級'],
    definition:
      'KYC 評估結果決定配對的投資組合模型：RR3 保守型、RR4 穩健型、RR5 積極型。員工端為檢視權限，重新評估後由系統重新配對。',
  },
  {
    term: '達標年齡',
    aliases: ['達標', '達成年齡', '預估達成', '幾歲達標'],
    definition:
      '依目前每月投入與假設年化報酬推估，資產首次達到退休目標的年齡。此為估算值，會隨投入與市場變化更新。',
  },
  {
    term: '參與率',
    aliases: ['參與率', '涵蓋率', 'coverage'],
    definition: '有提撥紀錄的員工人數 ÷ 全體員工人數，代表有多少同事實際使用這項福利。',
  },
];

/** Case-insensitive lookup across term and aliases. */
export function findGlossary(query: string): GlossaryEntry | undefined {
  const needle = query.toLowerCase();
  return GLOSSARY.find(
    (entry) =>
      needle.includes(entry.term.toLowerCase()) ||
      entry.aliases.some((alias) => needle.includes(alias)),
  );
}

export function glossaryByTerm(term: string): GlossaryEntry | undefined {
  return GLOSSARY.find((entry) => entry.term === term);
}
