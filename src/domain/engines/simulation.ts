/**
 * Weekly market simulation — verbatim port of `simulateWeek()` and its universe
 * constants (index.html:1991–2024).
 *
 * A systematic market factor is drawn per trading day, then each asset's daily
 * return is `r = μ + σ·(0.8·β·mkt + 0.6·ε)` — β makes equities co-move and
 * bonds move mildly against them. Weekend handling: `SIM_DAYS` is a literal
 * five-entry list; non-trading days are simply absent, not filtered by date.
 * The organization risk mix (`alpha 30/45/25, beta 50/40/10, gamma 0/20/80`,
 * index.html:2031) is legacy-demo-specific and lives in `data/mock/l1.ts`.
 *
 * `buildSimulationRun` is new composition logic — the legacy build recomputed
 * this inline inside `MarketSimPage`. It is shared by L1 (all organizations)
 * and L2 (one organization) per the reuse rule in 08_COMPONENT_LIBRARY.md.
 */

import { mulberry32 } from '@/domain/engines/montecarlo';
import type {
  Employee,
  Organization,
  PortfolioModel,
  RiskKey,
  SimulationAsset,
  SimulationDailyReturn,
  SimulationDay,
  SimulationEmployeeImpact,
  SimulationModelResult,
  SimulationOrganizationSeries,
  SimulationRun,
  SimulationSummary,
} from '@/domain/types';

/** @legacy SIM_DAYS — index.html:1991. 2026/07/01–07/07, 5 trading days. */
export const SIM_DAYS: SimulationDay[] = [
  { label: '07/01', weekday: '三', date: '2026-07-01' },
  { label: '07/02', weekday: '四', date: '2026-07-02' },
  { label: '07/03', weekday: '五', date: '2026-07-03' },
  { label: '07/06', weekday: '一', date: '2026-07-06' },
  { label: '07/07', weekday: '二', date: '2026-07-07' },
];

/** @legacy SIM_ASSETS — index.html:1995. */
export const SIM_ASSETS: SimulationAsset[] = [
  { code: 'VT', name: '全球股票 ETF (VT)', beta: 1.0, vol: 0.008, mu: 0.0006 },
  { code: 'QQQ', name: 'NASDAQ 100 (QQQ)', beta: 1.35, vol: 0.012, mu: 0.0008 },
  { code: 'BND', name: '全球債券 ETF (BND)', beta: -0.15, vol: 0.0022, mu: 0.0002 },
  { code: 'CASH', name: '現金', beta: 0, vol: 0, mu: 0.00005 },
  { code: 'TW000T0575Y8', name: '元大全球ETF穩健組合', beta: 0.45, vol: 0.0035, mu: 0.0003 },
  { code: 'TW000T3620Y9', name: '安聯四季回報債券組合', beta: -0.08, vol: 0.0018, mu: 0.0002 },
  { code: 'TW000T3209A1', name: '野村全球短期收益', beta: 0.02, vol: 0.0008, mu: 0.0001 },
  { code: 'TW000T0429Y8', name: '復華全球債券組合', beta: -0.1, vol: 0.002, mu: 0.0002 },
];

interface SimulateWeekResult {
  /** Per-asset daily return, keyed by code. */
  returns: Record<string, number[]>;
  /** Per-asset indexed level (base 100), keyed by code, length = days + 1. */
  index: Record<string, number[]>;
  /** Per-model indexed level, keyed by model id. */
  modelIndex: Record<string, number[]>;
}

/** @legacy simulateWeek — index.html:2005. */
export function simulateWeek(seed: number, models: PortfolioModel[]): SimulateWeekResult {
  const rand = mulberry32(seed);
  const gauss = () => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // Systematic market factor shared across assets, one draw per trading day.
  const mkt = SIM_DAYS.map(() => gauss());

  const returns: Record<string, number[]> = {};
  SIM_ASSETS.forEach((asset) => {
    returns[asset.code] = mkt.map((m) =>
      asset.vol === 0 ? asset.mu : asset.mu + asset.vol * (0.8 * asset.beta * m + 0.6 * gauss()),
    );
  });

  const index: Record<string, number[]> = {};
  SIM_ASSETS.forEach((asset) => {
    let x = 100;
    index[asset.code] = [100, ...returns[asset.code].map((r) => (x = x * (1 + r)))];
  });

  const modelIndex: Record<string, number[]> = {};
  models.forEach((model) => {
    modelIndex[model.id] = Array.from({ length: SIM_DAYS.length + 1 }, (_, t) =>
      model.holdings.reduce(
        (sum, holding) => sum + (holding.weightPct / 100) * (index[holding.code]?.[t] ?? 100),
        0,
      ),
    );
  });

  return { returns, index, modelIndex };
}

export interface OrganizationRiskMix {
  organizationId: string;
  /** Share of AUM in each risk model, 0–1, sums to 1. */
  mix: Partial<Record<RiskKey, number>>;
}

/**
 * Assembles the full `SimulationRun` presentation shape from a raw
 * `simulateWeek` result — daily return matrix, model performance, organization
 * trend, employee impact, and summary KPIs.
 */
export function buildSimulationRun({
  seed,
  models,
  organizations,
  riskMixes,
  employees,
}: {
  seed: number;
  models: PortfolioModel[];
  organizations: Organization[];
  riskMixes: OrganizationRiskMix[];
  /** Employees with non-zero market value; scope is whatever the caller already filtered. */
  employees: Employee[];
}): SimulationRun {
  const sim = simulateWeek(seed, models);

  const dailyReturns: SimulationDailyReturn[] = SIM_ASSETS.map((asset) => ({
    code: asset.code,
    name: asset.name,
    returns: sim.returns[asset.code],
    index: sim.index[asset.code],
  }));

  const modelResults: SimulationModelResult[] = models.map((model) => {
    const idx = sim.modelIndex[model.id];
    return {
      modelId: model.id,
      riskKey: model.riskKey,
      name: model.name,
      index: idx,
      weekReturnPct: idx[idx.length - 1] - 100,
    };
  });

  const modelReturnByKey = new Map(modelResults.map((m) => [m.riskKey, m.weekReturnPct / 100]));

  const organizationSeries: SimulationOrganizationSeries[] = organizations.map((org) => {
    const riskMix = riskMixes.find((entry) => entry.organizationId === org.id)?.mix ?? {};
    const points = Array.from({ length: SIM_DAYS.length + 1 }, (_, t) => {
      const factor = (Object.entries(riskMix) as [RiskKey, number][]).reduce(
        (sum, [riskKey, share]) => sum + share * ((sim.modelIndex[modelIdOf(models, riskKey)]?.[t] ?? 100) / 100),
        0,
      );
      return org.aum * factor;
    });
    const weekReturnPct = (points[points.length - 1] / points[0] - 1) * 100;
    return { organizationId: org.id, name: org.name, points, weekReturnPct };
  });

  const employeeImpacts: SimulationEmployeeImpact[] = employees
    .filter((employee) => employee.marketValue > 0)
    .map((employee) => {
      const ret = modelReturnByKey.get(employee.riskKey) ?? 0;
      const valueBefore = employee.marketValue;
      const valueAfter = valueBefore * (1 + ret);
      return {
        employeeId: employee.id,
        employeeLabel: `${employee.name} ${employee.id}`,
        riskKey: employee.riskKey,
        valueBefore,
        valueAfter,
        changeAmount: valueAfter - valueBefore,
        changePct: ret * 100,
      };
    });

  const totalAumBefore = organizationSeries.reduce((sum, s) => sum + s.points[0], 0);
  const totalAumAfter = organizationSeries.reduce((sum, s) => sum + s.points[s.points.length - 1], 0);

  const ranked = [...modelResults].sort((a, b) => b.weekReturnPct - a.weekReturnPct);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];

  let maxGain = { date: SIM_DAYS[0].label, code: SIM_ASSETS[0].code, returnPct: -Infinity };
  SIM_ASSETS.forEach((asset) => {
    sim.returns[asset.code].forEach((r, dayIndex) => {
      const pct = r * 100;
      if (pct > maxGain.returnPct) maxGain = { date: SIM_DAYS[dayIndex].label, code: asset.code, returnPct: pct };
    });
  });

  const summary: SimulationSummary = {
    totalAumBefore,
    totalAumAfter,
    bestModel: { modelId: best.modelId, name: best.name, returnPct: best.weekReturnPct },
    worstModel: { modelId: worst.modelId, name: worst.name, returnPct: worst.weekReturnPct },
    maxGain,
  };

  return {
    id: `SIM-${seed}`,
    seed,
    weekLabel: `${SIM_DAYS[0].label} – ${SIM_DAYS[SIM_DAYS.length - 1].label}`,
    days: SIM_DAYS,
    runAt: new Date().toISOString().slice(0, 19),
    organizationId: organizations.length === 1 ? organizations[0].id : undefined,
    dailyReturns,
    modelResults,
    organizationSeries,
    employeeImpacts,
    summary,
  };
}

function modelIdOf(models: PortfolioModel[], riskKey: RiskKey): string {
  return models.find((model) => model.riskKey === riskKey)?.id ?? riskKey;
}
