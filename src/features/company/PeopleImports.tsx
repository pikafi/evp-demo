/**
 * L2 People → 匯入與紀錄 — 06_SCREEN_SPECS.md §L1 Employee management
 * ("Excel import with preview and validation"), reused for L2 per
 * 08_COMPONENT_LIBRARY.md's shared-implementation rule.
 *
 * Reuses `EmployeeImportStep` (built for onboarding in Task 2) for the actual
 * parsing/preview/manual-add UI, then commits the staged rows into the real
 * company roster through the adapter on confirmation.
 */

import { useState } from 'react';

import { useSession } from '@/auth/RoleContext';
import { SectionPage } from '@/components/shell/SectionPage';
import { Card } from '@/components/ui/Card';
import { Button, ButtonLink } from '@/components/ui/Button';
import { InlineAlert } from '@/components/feedback/states';
import { EmployeeImportStep } from '@/features/onboarding/EmployeeImportStep';
import type { EmployeeImportState } from '@/domain/onboarding';
import type { Employee } from '@/domain/types';

const EMPTY: EmployeeImportState = { rows: [], fileName: null, skipped: false };

export function PeopleImports() {
  const { adapter, user } = useSession();
  const [staged, setStaged] = useState<EmployeeImportState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ added: Employee[]; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!user?.organizationId || staged.rows.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const added = await adapter.importEmployees(user.organizationId, staged.rows);
      setResult({ added, skipped: staged.rows.length - added.length });
      setStaged(EMPTY);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '匯入失敗。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SectionPage title="匯入與紀錄" description="員工名單匯入歷程與錯誤處理。">
      {result ? (
        <InlineAlert tone="success" title="匯入完成">
          成功加入 {result.added.length} 位員工
          {result.skipped > 0 ? `，${result.skipped} 位因員工編號重複而略過` : ''}。
        </InlineAlert>
      ) : null}

      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}

      <EmployeeImportStep
        value={staged}
        onChange={setStaged}
        updatableFieldsNote="風險屬性、公提金與自提金可於匯入後在員工列表中調整；員工編號為唯一識別，與現有名單重複的列會自動略過。"
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-body text-muted">
            {staged.rows.length > 0 ? `已準備 ${staged.rows.length} 筆待匯入。` : '尚未加入任何待匯入資料。'}
          </p>
          <div className="flex gap-3">
            <ButtonLink to="/l2/people" variant="secondary">
              返回員工列表
            </ButtonLink>
            <Button onClick={confirm} disabled={staged.rows.length === 0 || submitting}>
              {submitting ? '匯入中…' : `確認匯入（${staged.rows.length} 筆）`}
            </Button>
          </div>
        </div>
      </Card>
    </SectionPage>
  );
}
