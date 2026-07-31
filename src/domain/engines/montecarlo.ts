/**
 * Monte Carlo asset projection — verbatim port of `mulberry32` and `monteCarlo`
 * (index.html:317 and :325). Geometric Brownian motion, monthly steps,
 * 400 paths, seeded so a run is reproducible.
 *
 * ⚠ DEV_01, the specification for this algorithm, is an empty document
 * (SYSTEM-OVERVIEW.md §7.1, Task 0 risk R1). This is the prototype author's
 * standard GBM implementation, ported unchanged and awaiting spec calibration.
 * Do not "improve" the parameters here.
 *
 * One deliberate difference from the legacy call site: the legacy L3 dashboard
 * hard-coded `mu = 0.07, sigma = 0.10` regardless of the employee's model. The
 * caller now passes the retirement calculator's expected return as `mu` and the
 * matched model's volatility as `sigma`, so the band cannot disagree with the
 * deterministic line drawn beside it.
 */

export interface MonteCarloInput {
  start: number;
  monthly: number;
  /** Expected annual return, decimal. */
  mu: number;
  /** Annualized volatility, decimal. */
  sigma: number;
  years: number;
  paths?: number;
  seed?: number;
}

export interface MonteCarloBands {
  /** One entry per year including year 0. */
  p10: number[];
  p50: number[];
  p90: number[];
}

/** Seeded PRNG so repeated renders produce an identical band. */
export function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function monteCarlo({
  start,
  monthly,
  mu,
  sigma,
  years,
  paths = 400,
  seed = 42,
}: MonteCarloInput): MonteCarloBands {
  const rand = mulberry32(seed);
  const steps = years * 12;
  const dt = 1 / 12;

  const gauss = () => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const yearly: number[][] = Array.from({ length: years + 1 }, () => []);
  for (let p = 0; p < paths; p++) {
    let x = start;
    yearly[0].push(x);
    for (let s = 1; s <= steps; s++) {
      x = x * Math.exp((mu - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * gauss()) + monthly;
      if (s % 12 === 0) yearly[s / 12].push(x);
    }
  }

  const quantile = (values: number[], p: number) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  };

  return {
    p10: yearly.map((values) => quantile(values, 0.1)),
    p50: yearly.map((values) => quantile(values, 0.5)),
    p90: yearly.map((values) => quantile(values, 0.9)),
  };
}
