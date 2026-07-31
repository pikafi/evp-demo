/**
 * User/role menu with the sign-out entry point (02_FEATURES.md §Global) and,
 * from Task 7, the two consequential demo actions: re-running setup and
 * resetting the seed data.
 *
 * Both are confirmed before they run. 重新設定 discards onboarding progress and
 * 重設示範資料 discards everything the demo has entered — a presenter who hits
 * either by accident mid-session loses their setup, so neither fires on a
 * single click.
 */

import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { ROLE_LABELS } from '@/auth/permissions';
import { useDismissable } from '@/hooks/useDismissable';
import { ChevronDownIcon } from '@/components/shell/icons';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useTour } from '@/features/tour/TourProvider';

/** Which confirmation is on screen, if any. */
type Pending = 'restart' | 'reset' | null;

export function UserMenu() {
  const { user, adapter, role, signOut, restartOnboarding } = useSession();
  const tour = useTour();
  // See HelpDrawer: the menu item unmounts with the menu, so focus returns to
  // the always-mounted trigger instead.
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const navigate = useNavigate();
  const { open, close, toggle, ref } = useDismissable();
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const initial = user.name.slice(0, 1);

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`使用者選單，${user.name}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface pl-1.5 pr-2.5 transition-colors duration-200 hover:bg-subtle"
      >
        <span
          aria-hidden
          className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-label text-white"
        >
          {initial}
        </span>
        {/* Name is dropped below 1280px so the primary nav keeps its space. */}
        <span className="hidden text-small text-ink xl:inline">{user.name}</span>
        <ChevronDownIcon />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-64 rounded-control-lg bg-surface p-2 shadow-float ring-1 ring-ink-navy/8"
        >
          <div className="border-b border-line px-2 pb-3 pt-1">
            <p className="text-body font-medium text-ink">{user.name}</p>
            <p className="text-small text-muted">
              {ROLE_LABELS[user.role]}
              {user.title ? ` · ${user.title}` : ''}
            </p>
            {user.email ? <p className="mt-1 text-small text-muted">{user.email}</p> : null}
          </div>
          {/* The tour is replayable from here without touching onboarding
              state — the two are stored separately for exactly this reason. */}
          {role ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                tour.setLauncher(triggerRef.current);
                close();
                tour.start(role);
              }}
              className="mt-2 w-full rounded-lg px-2 py-2 text-left text-body text-ink transition-colors duration-200 hover:bg-subtle"
            >
              {tour.state.recordOf(role).completed ? '重新查看導覽' : '功能導覽'}
              <span className="mt-0.5 block text-small text-muted">
                認識這個角色最常用的頁面與操作
              </span>
            </button>
          ) : null}
          {/* 05_ONBOARDING.md: completed users only re-enter the flow by
              explicitly choosing 重新設定. */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              setPending('restart');
            }}
            className="w-full rounded-lg px-2 py-2 text-left text-body text-ink transition-colors duration-200 hover:bg-subtle"
          >
            重新設定
            <span className="mt-0.5 block text-small text-muted">重新執行引導設定流程</span>
          </button>
          {/* Demo affordance, tagged as one so it can never be mistaken for a
              production capability — the same convention as the role switcher. */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              setPending('reset');
            }}
            className="w-full rounded-lg px-2 py-2 text-left text-body text-ink transition-colors duration-200 hover:bg-subtle"
          >
            <span className="flex items-center gap-2">
              重設示範資料
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-label text-orange-600">
                展示
              </span>
            </span>
            <span className="mt-0.5 block text-small text-muted">
              清除本機輸入，回到原始示範資料
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              signOut();
              navigate('/');
            }}
            className="w-full rounded-lg px-2 py-2 text-left text-body text-ink transition-colors duration-200 hover:bg-subtle"
          >
            登出
          </button>
        </div>
      ) : null}

      <ConfirmDialog
        open={pending === 'restart'}
        title="重新執行設定流程？"
        description="目前的引導設定進度將被清除，並回到設定流程的第一步。已投入的資產與交易資料不受影響。"
        confirmLabel="重新設定"
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setBusy(true);
          void restartOnboarding()
            .then(() => {
              setPending(null);
              navigate('/onboarding');
            })
            .finally(() => setBusy(false));
        }}
      />

      <ConfirmDialog
        open={pending === 'reset'}
        title="重設示範資料？"
        description={
          <>
            將清除此瀏覽器中所有示範輸入 — 引導設定、風險評估、個人設定、新增與匯入的員工、儲存的投組模型、交易批次、試算紀錄與通知已讀狀態 —
            並回到原始示範資料。目前的示範身分會保留。
            <span className="mt-2 block">
              由於引導設定進度一併清除，重設後會回到設定流程的第一步。此操作無法復原。
            </span>
          </>
        }
        confirmLabel="重設示範資料"
        tone="danger"
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setBusy(true);
          void adapter
            .resetDemoData()
            .then(() => {
              // A full reload is the honest way to re-seed: every screen holds
              // adapter results in local state, and reloading guarantees none
              // of them keeps a stale copy of data that no longer exists.
              window.location.reload();
            })
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}
