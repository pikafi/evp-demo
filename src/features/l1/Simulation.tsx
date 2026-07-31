/**
 * L1 Simulation — 06_SCREEN_SPECS.md §L1 Simulation. Thin wrapper supplying
 * every organization to `features/company/Simulation.tsx`, which already
 * generalizes to an arbitrary organization list rather than duplicating the
 * single-organization L2 screen.
 */

import { ErrorState, LoadingSkeleton } from '@/components/feedback/states';
import { Simulation } from '@/features/company/Simulation';
import { useOrganizations } from '@/features/company/useCompany';

export function L1Simulation() {
  const { data, status, error, reload } = useOrganizations();

  if (status === 'loading') return <LoadingSkeleton rows={8} label="載入機構列表" />;
  if (status === 'error' || !data) return <ErrorState title="無法載入機構列表" error={error} onRetry={reload} />;
  if (data.length === 0) {
    return <ErrorState title="尚未建立任何機構" description="請先於「機構」新增至少一個客戶機構，才能執行市場模擬。" />;
  }
  return <Simulation organizations={data} />;
}
