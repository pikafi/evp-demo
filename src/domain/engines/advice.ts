/**
 * Portfolio advice engines — DEV_02 B / C / D, verbatim port of
 * `topUpRebalance`, `redemptionRebalance`, `swapRebalance` (index.html:225–310).
 *
 * B = 加碼再平衡 (no-sell top-up, bottleneck-asset method)
 * C = 贖回再平衡 (redemption, rebalance or proportional mode)
 * D = 一買一賣再平衡 (cash-neutral swap)
 *
 * Fee/step constants are the legacy values and must not be re-derived.
 */

import type { AdviceFeeConstants, RebalanceRow } from '@/domain/types';

export const ADVICE_FEES: AdviceFeeConstants = {
  buyFeeRate: 0.001425,
  sellFeeRate: 0.004425,
  minBuy: 1000,
  buyStep: 100,
};

const { buyFeeRate: FEE_B, sellFeeRate: FEE_S, minBuy: MIN_B, buyStep: STEP_B } = ADVICE_FEES;

export interface HoldingInput {
  code: string;
  name: string;
  /** Current market value. */
  value: number;
  /** Target weight, 0–1. */
  weight: number;
}

export interface RebalanceOutput {
  rows: RebalanceRow[];
  /** @legacy iActual */
  investedAmount: number;
  fees: number;
  /** @legacy cashNeed (B) */
  cashNeeded: number;
  /** @legacy netCash (C) */
  netCash: number;
  /** @legacy residual (D) */
  residualCash?: number;
}

/**
 * B — 加碼再平衡 (no-sell top-up). @legacy topUpRebalance — index.html:228.
 * Bottleneck-asset method: AUM_ideal = max(V_i / w_i), gaps = ideal·w_i − V_i.
 * Insufficient cash → pro-rata by gap; sufficient → fill gaps then distribute
 * the remainder by target weight. Discretised by the largest-remainder method;
 * buys below MIN_B are zeroed and that cash is simply not deployed.
 */
export function topUpRebalance(holdings: HoldingInput[], investAmount: number): RebalanceOutput {
  const values = holdings.map((h) => h.value);
  const weights = holdings.map((h) => h.weight);
  const AUM0 = values.reduce((a, b) => a + b, 0);
  const I = investAmount;

  let raw: number[];
  if (AUM0 <= 0) {
    raw = weights.map((w) => I * w);
  } else {
    const ratios = values.map((v, i) => (weights[i] > 0 ? v / weights[i] : 0));
    const ideal = Math.max(...ratios);
    const gaps = values.map((v, i) => Math.max(0, ideal * weights[i] - v));
    const S = gaps.reduce((a, b) => a + b, 0);
    raw =
      S > 0 && I < S
        ? gaps.map((g) => (I * g) / S)
        : gaps.map((g, i) => g + (I - S) * weights[i]);
  }

  // Discretise by the largest-remainder method.
  let step = raw.map((v) => (v >= MIN_B ? Math.floor(v / STEP_B) * STEP_B : 0));
  const rem = raw.map((v, i) => v - step[i]);
  const iTarget = Math.floor(I / STEP_B) * STEP_B;
  let K = Math.round((iTarget - step.reduce((a, b) => a + b, 0)) / STEP_B);
  const order = rem.map((r, i): [number, number] => [r, i]).sort((a, b) => b[0] - a[0]);
  for (let j = 0; j < order.length && K > 0; j++) {
    const i = order[j][1];
    if (step[i] > 0 || raw[i] >= MIN_B) {
      step[i] += STEP_B;
      K--;
    }
  }

  const buys = step;
  const iActual = buys.reduce((a, b) => a + b, 0);
  const fees = buys.reduce((a, b) => a + b * FEE_B, 0);

  return {
    rows: holdings.map((h, i) => ({
      code: h.code,
      name: h.name,
      before: h.value,
      buy: buys[i],
      sell: 0,
      after: h.value + buys[i],
      weightAfter: (h.value + buys[i]) / (AUM0 + iActual || 1),
    })),
    investedAmount: iActual,
    fees,
    cashNeeded: iActual + fees,
    netCash: 0,
  };
}

/**
 * C — 贖回再平衡. @legacy redemptionRebalance — index.html:264.
 * `rebalance` mode recomputes targets against AUM0 − G; `proportional` mode
 * scales every position down and buys nothing. G ≥ AUM0 forces full redemption.
 */
export function redemptionRebalance(
  holdings: HoldingInput[],
  grossRedemption: number,
  mode: 'rebalance' | 'proportional',
): RebalanceOutput {
  const values = holdings.map((h) => h.value);
  const weights = holdings.map((h) => h.weight);
  const AUM0 = values.reduce((a, b) => a + b, 0);
  const g = Math.min(grossRedemption, AUM0);

  let tv: number[];
  if (g >= AUM0) {
    tv = values.map((v) => -v);
  } else if (mode === 'proportional') {
    const R = g / AUM0;
    tv = values.map((v) => -(v * R));
  } else {
    const target = AUM0 - g;
    tv = values.map((v, i) => target * weights[i] - v);
    tv = tv.map((v) => (v > 0 ? (v >= MIN_B ? Math.floor(v / STEP_B) * STEP_B : 0) : v));
  }

  const sells = tv.filter((v) => v < 0).reduce((a, b) => a + Math.abs(b), 0);
  const buys = tv.filter((v) => v > 0).reduce((a, b) => a + b, 0);
  const fees = tv.reduce((a, v) => a + Math.abs(v) * (v > 0 ? FEE_B : FEE_S), 0);
  const netCash = sells - buys - fees;

  return {
    rows: holdings.map((h, i) => ({
      code: h.code,
      name: h.name,
      before: h.value,
      buy: Math.max(0, tv[i]),
      sell: Math.max(0, -tv[i]),
      after: h.value + tv[i],
      weightAfter: (h.value + tv[i]) / (AUM0 + buys - sells || 1),
    })),
    investedAmount: buys,
    fees,
    cashNeeded: 0,
    netCash,
  };
}

/**
 * D — 一買一賣再平衡 (cash-neutral). @legacy swapRebalance — index.html:290.
 * Sell overweights, net proceeds ×(1−FEE_S), investable ÷(1+FEE_B), allocate to
 * underweights pro-rata by gap; the step-truncation residual stays in cash.
 */
export function swapRebalance(holdings: HoldingInput[]): RebalanceOutput {
  const values = holdings.map((h) => h.value);
  const weights = holdings.map((h) => h.weight);
  const AUM0 = values.reduce((a, b) => a + b, 0);
  const target = values.map((_, i) => AUM0 * weights[i]);

  const sellIdx: number[] = [];
  const buyIdx: number[] = [];
  values.forEach((v, i) => {
    if (v > target[i]) sellIdx.push(i);
    else if (v < target[i]) buyIdx.push(i);
  });

  const sells = values.map((v, i) => (sellIdx.includes(i) ? v - target[i] : 0));
  const cashTotal = sells.reduce((a, b) => a + b * (1 - FEE_S), 0);
  const iAvail = cashTotal / (1 + FEE_B);

  const gaps = values.map((v, i) => (buyIdx.includes(i) ? target[i] - v : 0));
  const gapSum = gaps.reduce((a, b) => a + b, 0);
  let buys = gaps.map((gp) => (gapSum > 0 ? (iAvail * gp) / gapSum : 0));
  buys = buys.map((v) => (v >= MIN_B ? Math.floor(v / STEP_B) * STEP_B : 0));

  const buySum = buys.reduce((a, b) => a + b, 0);
  const fees = sells.reduce((a, b) => a + b * FEE_S, 0) + buySum * FEE_B;
  const residual = cashTotal - buySum * (1 + FEE_B);

  return {
    rows: holdings.map((h, i) => ({
      code: h.code,
      name: h.name,
      before: h.value,
      buy: buys[i],
      sell: sells[i],
      after: h.value - sells[i] + buys[i],
      weightAfter: (h.value - sells[i] + buys[i]) / (AUM0 || 1),
    })),
    investedAmount: buySum,
    fees,
    cashNeeded: 0,
    netCash: 0,
    residualCash: residual,
  };
}
