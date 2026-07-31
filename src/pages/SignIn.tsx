/**
 * Sign-in / demo entry.
 *
 * There is no authentication backend (Task 0 risk R6), so the only way in today
 * is the demo path. 05_ONBOARDING.md forbids exposing three role cards in
 * production authentication, so the demo entry is explicitly labelled as such
 * and kept separate from the (not yet built) credential form. Real sign-in and
 * role detection arrive with Task 2 and a backend.
 */

import { Navigate, useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_DESCRIPTIONS, ROLE_HOME, ROLE_LABELS } from '@/auth/permissions';
import { LoadingSkeleton } from '@/components/feedback/states';
import { useAsync } from '@/hooks/useAsync';
import type { RoleKey } from '@/domain/types';

export function SignIn() {
  const { role, adapter, signIn } = useSession();
  const navigate = useNavigate();
  const { data, status } = useAsync(() => adapter.listDemoPersonas(), [adapter]);

  if (role) return <Navigate to={ROLE_HOME[role]} replace />;

  const enter = (next: RoleKey) => {
    signIn(next);
    navigate(ROLE_HOME[next]);
  };

  return (
    <div className="min-h-screen bg-app">
      <div className="mx-auto max-w-3xl px-6 py-20 xl:px-8">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-900 text-body font-semibold text-white"
          >
            A
          </span>
          <span className="text-h3 text-ink">企業留才平台</span>
        </div>

        <h1 className="mt-8 text-display text-ink">將企業福利金，轉換成看得見的留才價值</h1>
        <p className="mt-3 max-w-xl text-body text-muted">
          為投研管理、公司管理人與員工提供同一套投資組合、交易與退休準備資料，並量化企業留才效益。
        </p>

        <section className="mt-10 rounded-panel bg-surface p-6 shadow-card">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-1 text-label text-orange-600">
              展示模式
            </span>
            <h2 className="text-h3 text-ink">選擇示範身分</h2>
          </div>
          <p className="mt-2 text-small text-muted">
            正式環境由帳號決定身分，不會出現身分選擇；此處僅供簡報示範使用。
          </p>

          {status === 'loading' ? (
            <div className="mt-6">
              <LoadingSkeleton rows={3} label="載入示範身分" />
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {(data ?? []).map((persona) => (
                <li key={persona.role}>
                  <button
                    type="button"
                    onClick={() => enter(persona.role)}
                    className="flex w-full items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-4 text-left transition-colors duration-200 hover:border-blue-600 hover:bg-blue-100"
                  >
                    <span>
                      <span className="block text-body font-semibold text-ink">
                        {ROLE_LABELS[persona.role]}
                      </span>
                      <span className="mt-0.5 block text-small text-muted">
                        {ROLE_DESCRIPTIONS[persona.role]}
                      </span>
                    </span>
                    <span className="shrink-0 text-small text-muted">
                      {persona.name} · {persona.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
