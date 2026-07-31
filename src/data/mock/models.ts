/**
 * Portfolio model seed — transcribed verbatim from the legacy `MODELS` constant
 * (index.html:123), including expected return, volatility, and every holding
 * weight. Allocation totals are asserted at 100% by the onboarding review step.
 */

import type { PortfolioModel } from '@/domain/types';

export const MOCK_MODELS: PortfolioModel[] = [
  {
    id: 'RR3',
    riskKey: 'RR3',
    name: '保守型 (RR3)',
    description: '低風險，追求穩健現金收益。',
    expectedReturnPct: 4,
    volatilityPct: 5,
    status: 'published',
    updatedAt: '2026-06-24T15:10:22',
    holdings: [
      { code: 'TW000T0575Y8', name: '元大全球ETF穩健組合基金-新台幣A類型', weightPct: 40 },
      { code: 'TW000T3620Y9', name: '安聯四季回報債券組合基金-A類型(累積)-新臺幣', weightPct: 30 },
      { code: 'TW000T3209A1', name: '野村全球短期收益基金-新臺幣計價', weightPct: 30 },
    ],
  },
  {
    id: 'RR4',
    riskKey: 'RR4',
    name: '穩健型 (RR4)',
    description: '平衡成長與收益，適度參與股市。',
    expectedReturnPct: 7,
    volatilityPct: 10,
    status: 'published',
    updatedAt: '2026-06-24T15:10:22',
    holdings: [
      { code: 'TW000T0429Y8', name: '復華全球債券組合基金', weightPct: 20 },
      { code: 'VT', name: 'Vanguard Total World Stock ETF', weightPct: 55 },
      { code: 'BND', name: 'Vanguard Total Bond Market ETF', weightPct: 20 },
      { code: 'CASH', name: '現金', weightPct: 5 },
    ],
  },
  {
    id: 'RR5',
    riskKey: 'RR5',
    name: '積極型 (RR5)',
    description: '追求長期資本增值，波動較高。',
    expectedReturnPct: 10,
    volatilityPct: 16,
    status: 'published',
    updatedAt: '2026-06-24T15:10:22',
    holdings: [
      { code: 'VT', name: 'Vanguard Total World Stock ETF', weightPct: 70 },
      { code: 'QQQ', name: 'Invesco NASDAQ 100 ETF', weightPct: 20 },
      { code: 'BND', name: 'Vanguard Total Bond Market ETF', weightPct: 10 },
    ],
  },
];

export function totalWeight(model: PortfolioModel): number {
  return model.holdings.reduce((sum, holding) => sum + holding.weightPct, 0);
}
