/**
 * Data hooks shared by every L2 screen, resolving the signed-in
 * administrator's organization scope from the session.
 */

import { useSession } from '@/auth/RoleContext';
import { useAsync } from '@/hooks/useAsync';
import type { AsyncState } from '@/hooks/useAsync';
import type {
  AdviceRun,
  AumHistoryPoint,
  AuditEvent,
  Employee,
  ImportResult,
  InvestmentAccount,
  Organization,
  PortfolioModel,
  Security,
  TradeBatch,
} from '@/domain/types';

const NO_ORG = new Error('目前的登入身分沒有對應的機構資料。');

function useOrganizationId(): string | null {
  return useSession().user?.organizationId ?? null;
}

/**
 * `organizationId` overrides the signed-in user's own organization — L1 has
 * none (global scope) and instead picks one explicitly, e.g. on an
 * organization detail page.
 */
export function useOrganization(organizationId?: string): AsyncState<Organization> {
  const { adapter } = useSession();
  const ownOrganizationId = useOrganizationId();
  const id = organizationId ?? ownOrganizationId;
  return useAsync(() => (id ? adapter.getOrganization(id) : Promise.reject(NO_ORG)), [adapter, id]);
}

export function useAumHistory(organizationId?: string): AsyncState<AumHistoryPoint[]> {
  const { adapter } = useSession();
  const ownOrganizationId = useOrganizationId();
  const id = organizationId ?? ownOrganizationId;
  return useAsync(
    () => (id ? adapter.getOrganizationAumHistory(id) : Promise.reject(NO_ORG)),
    [adapter, id],
  );
}

/** Every organization on the platform — L1 only. */
export function useOrganizations(): AsyncState<Organization[]> {
  const { adapter } = useSession();
  return useAsync(() => adapter.listOrganizations(), [adapter]);
}

export function useAuditEvents(): AsyncState<AuditEvent[]> {
  const { adapter } = useSession();
  return useAsync(() => adapter.listAuditEvents(), [adapter]);
}

export function useImportResults(): AsyncState<ImportResult[]> {
  const { adapter } = useSession();
  return useAsync(() => adapter.listImportResults(), [adapter]);
}

export function useEmployees(): AsyncState<Employee[]> {
  const { adapter, scope } = useSession();
  return useAsync(() => (scope ? adapter.listEmployees(scope) : Promise.reject(NO_ORG)), [adapter, scope]);
}

export function useInvestmentAccounts(): AsyncState<InvestmentAccount[]> {
  const { adapter, scope } = useSession();
  return useAsync(
    () => (scope ? adapter.listInvestmentAccounts(scope) : Promise.reject(NO_ORG)),
    [adapter, scope],
  );
}

export function usePortfolioModels(): AsyncState<PortfolioModel[]> {
  const { adapter } = useSession();
  return useAsync(() => adapter.listPortfolioModels(), [adapter]);
}

export function useSecurities(): AsyncState<Security[]> {
  const { adapter } = useSession();
  return useAsync(() => adapter.listSecurities(), [adapter]);
}

export function useTradeBatches(): AsyncState<TradeBatch[]> {
  const { adapter, scope } = useSession();
  return useAsync(() => (scope ? adapter.listTradeBatches(scope) : Promise.reject(NO_ORG)), [adapter, scope]);
}

export function useAdviceRuns(): AsyncState<AdviceRun[]> {
  const { adapter, scope } = useSession();
  return useAsync(() => (scope ? adapter.listAdviceRuns(scope) : Promise.reject(NO_ORG)), [adapter, scope]);
}

export { useOrganizationId };
export { useDataFreshness } from '@/features/personal/usePersonal';
