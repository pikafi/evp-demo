/**
 * Shared onboarding shell — 05_ONBOARDING.md §Shared onboarding behavior.
 *
 * Full-screen focused flow with no normal application navigation: no primary
 * nav, no notifications, no user menu. Carries the progress indicator, the back
 * button, the demo-data action, and the demo-only role switcher.
 */

import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_LABELS } from '@/auth/permissions';
import { Button } from '@/components/ui/Button';
import { useDismissable } from '@/hooks/useDismissable';
import { ChevronDownIcon } from '@/components/shell/icons';
import type { OnboardingStepDef } from '@/domain/onboarding';
import type { RoleKey } from '@/domain/types';

const ROLES: RoleKey[] = ['L1', 'L2', 'L3'];

/**
 * 05_ONBOARDING.md: "Role switcher is hidden during real onboarding and
 * available only in demo mode." Demo mode is the mock adapter.
 */
function OnboardingRoleSwitcher() {
  const { role, signIn } = useSession();
  const navigate = useNavigate();
  const { open, close, toggle, ref } = useDismissable();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`展示模式，目前身分 ${role ? ROLE_LABELS[role] : '未選擇'}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-small transition-colors duration-200 hover:bg-subtle"
      >
        <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-label text-orange-600">
          展示模式
        </span>
        <span className="hidden text-ink sm:inline">{role ? ROLE_LABELS[role] : '選擇身分'}</span>
        <ChevronDownIcon />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-56 rounded-control-lg bg-surface p-2 shadow-float ring-1 ring-ink-navy/8"
        >
          <p className="px-2 py-1.5 text-label text-muted">切換示範身分</p>
          {ROLES.map((candidate) => (
            <button
              key={candidate}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                signIn(candidate);
                navigate('/onboarding', { replace: true });
              }}
              className={[
                'w-full rounded-lg px-2 py-2 text-left text-body transition-colors duration-200',
                candidate === role ? 'bg-blue-100 font-medium text-ink' : 'text-ink hover:bg-subtle',
              ].join(' ')}
            >
              {ROLE_LABELS[candidate]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function StepProgress({ steps, currentIndex }: { steps: OnboardingStepDef[]; currentIndex: number }) {
  return (
    <nav aria-label="設定進度">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
        {steps.map((step, index) => {
          const done = index < currentIndex;
          const current = index === currentIndex;
          return (
            <li key={step.id} className="flex items-center gap-2">
              <span
                aria-hidden
                className={[
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-label transition-colors duration-200',
                  done
                    ? 'bg-green-600 text-white'
                    : current
                      ? 'bg-blue-600 text-white'
                      : 'bg-subtle text-muted',
                ].join(' ')}
              >
                {done ? '✓' : index + 1}
              </span>
              <span
                className={[
                  'whitespace-nowrap text-small',
                  current ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-muted',
                ].join(' ')}
                aria-current={current ? 'step' : undefined}
              >
                {step.label}
              </span>
              <span className="sr-only">
                {done ? '已完成' : current ? '目前步驟' : '尚未完成'}
              </span>
              {index < steps.length - 1 ? (
                <span aria-hidden className="ml-1 hidden h-px w-6 bg-line lg:block" />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface OnboardingShellProps {
  steps: OnboardingStepDef[];
  currentIndex: number;
  /** Disabled on the first step. */
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  nextLabel: string;
  busy?: boolean;
  /** Hidden on the final completion screen. */
  showFooter?: boolean;
  onFillDemoData: () => void;
  children: ReactNode;
}

export function OnboardingShell({
  steps,
  currentIndex,
  onBack,
  onNext,
  onSkip,
  nextLabel,
  busy = false,
  showFooter = true,
  onFillDemoData,
  children,
}: OnboardingShellProps) {
  const step = steps[currentIndex];

  return (
    <div className="min-h-screen bg-app">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className="flex h-7 w-7 items-center justify-center rounded-md bg-navy-900 text-label text-white"
            >
              A
            </span>
            <span className="text-body font-semibold text-ink">企業留才平台</span>
            <span className="ml-1 text-small text-muted">· 引導設定</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="tertiary" size="sm" onClick={onFillDemoData}>
              填入示範資料
            </Button>
            <OnboardingRoleSwitcher />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-8">
        <StepProgress steps={steps} currentIndex={currentIndex} />

        <div className="mt-8">
          <p className="text-label text-muted">
            步驟 {currentIndex + 1} / {steps.length}
          </p>
          <h1 className="mt-1.5 text-h1 text-ink">{step.heading}</h1>
          <p className="mt-2 max-w-2xl text-body text-muted">{step.description}</p>
        </div>

        <div className="mt-8 space-y-6">{children}</div>

        {showFooter ? (
          <footer className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-6">
            <Button variant="secondary" onClick={onBack} disabled={currentIndex === 0 || busy}>
              上一步
            </Button>
            <div className="flex items-center gap-3">
              {step.skippable ? (
                <Button variant="tertiary" onClick={onSkip} disabled={busy}>
                  稍後再設定
                </Button>
              ) : null}
              <Button onClick={onNext} disabled={busy}>
                {busy ? '儲存中…' : nextLabel}
              </Button>
            </div>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
