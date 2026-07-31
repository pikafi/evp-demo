/**
 * Demo role switcher — 02_FEATURES.md §Global, 05_ONBOARDING.md.
 *
 * Demo affordance only. It is labelled 「展示模式」 so it can never be mistaken
 * for a production capability, and 05_ONBOARDING.md requires it be hidden during
 * real onboarding — that gating lands with the onboarding shell in Task 2.
 */

import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_HOME, ROLE_LABELS } from '@/auth/permissions';
import { useDismissable } from '@/hooks/useDismissable';
import { useAsync } from '@/hooks/useAsync';
import { ChevronDownIcon } from '@/components/shell/icons';
import type { RoleKey } from '@/domain/types';

export function RoleSwitcher() {
  const { role, adapter, signIn } = useSession();
  const navigate = useNavigate();
  const { open, close, toggle, ref } = useDismissable();
  // The switcher is a demo convenience: if personas fail to load, the menu shows
  // an explanatory line rather than taking down the shell.
  const { data, status } = useAsync(() => adapter.listDemoPersonas(), [adapter]);
  const personas = data ?? [];

  const select = (next: RoleKey) => {
    close();
    signIn(next);
    navigate(ROLE_HOME[next]);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`展示模式，目前身分 ${role ? ROLE_LABELS[role] : '未選擇'}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-small text-muted transition-colors duration-200 hover:bg-subtle"
      >
        <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-label text-orange-600">
          展示模式
        </span>
        {/* The persona label is dropped below 1280px so six primary nav items
            still fit at the 1024px minimum width. */}
        <span className="hidden text-ink xl:inline">{role ? ROLE_LABELS[role] : '選擇身分'}</span>
        <ChevronDownIcon />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-72 rounded-control-lg bg-surface p-2 shadow-float ring-1 ring-ink-navy/8"
        >
          <p className="px-2 py-1.5 text-label text-muted">切換示範身分</p>
          {status === 'error' ? (
            <p className="px-2 py-4 text-center text-small text-muted">無法載入示範身分。</p>
          ) : null}
          {personas.map((persona) => {
            const active = persona.role === role;
            return (
              <button
                key={persona.role}
                type="button"
                role="menuitem"
                onClick={() => select(persona.role)}
                className={[
                  'flex w-full flex-col items-start gap-0.5 rounded-lg px-2 py-2 text-left transition-colors duration-200',
                  active ? 'bg-blue-100' : 'hover:bg-subtle',
                ].join(' ')}
              >
                <span className="text-body font-medium text-ink">{ROLE_LABELS[persona.role]}</span>
                <span className="text-small text-muted">
                  {persona.name} · {persona.title}
                  {persona.organizationName ? ` · ${persona.organizationName}` : ''}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
