/**
 * Data hooks shared by every L3 screen. Each resolves the signed-in employee
 * from the session, so no screen has to know how identity is established.
 */

import { useSession } from '@/auth/RoleContext';
import { useAsync } from '@/hooks/useAsync';
import type { AsyncState } from '@/hooks/useAsync';
import type { PersonalPortfolio } from '@/data/adapter';
import type { EmployeeFinancialProfile, Transaction } from '@/domain/types';

function useEmployeeId(): string | null {
  return useSession().user?.employeeId ?? null;
}

const NO_EMPLOYEE = new Error('目前的登入身分沒有對應的員工資料。');

export function useProfile(): AsyncState<EmployeeFinancialProfile> {
  const { adapter } = useSession();
  const employeeId = useEmployeeId();
  return useAsync(
    () => (employeeId ? adapter.getEmployeeProfile(employeeId) : Promise.reject(NO_EMPLOYEE)),
    [adapter, employeeId],
  );
}

export function usePortfolio(): AsyncState<PersonalPortfolio> {
  const { adapter } = useSession();
  const employeeId = useEmployeeId();
  return useAsync(
    () => (employeeId ? adapter.getPersonalPortfolio(employeeId) : Promise.reject(NO_EMPLOYEE)),
    [adapter, employeeId],
  );
}

export function useTransactions(): AsyncState<Transaction[]> {
  const { adapter } = useSession();
  const employeeId = useEmployeeId();
  return useAsync(
    () => (employeeId ? adapter.listTransactions(employeeId) : Promise.reject(NO_EMPLOYEE)),
    [adapter, employeeId],
  );
}

export function useDataFreshness(): AsyncState<string> {
  const { adapter } = useSession();
  return useAsync(() => adapter.getDataFreshness(), [adapter]);
}

export { useEmployeeId };
