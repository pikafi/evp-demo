/**
 * Notification menu.
 *
 * Task 1 delivered the shell affordance and the adapter call; Task 6 adds the
 * behaviour that makes it a notification centre rather than a list:
 *
 *  - **Read state persists.** Opening a notification's link marks it read, and
 *    the receipt is stored, so the unread badge does not reappear on refresh.
 *  - **Links are role-correct.** The adapter now resolves each notification's
 *    destination per role. This screen simply trusts `item.href`, and renders
 *    an unlinked row when a role has nowhere useful to go — previously every
 *    seed pointed at `/l1/...`, so an L2 administrator's only notification led
 *    to the 403 page.
 *  - **Unread is visible per row**, not only in the aggregate badge.
 *
 * Read state is optimistic: the row updates immediately and the adapter write
 * follows. A failed write is not worth interrupting a demo for, and the worst
 * case is a badge that returns on the next load.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { useDismissable } from '@/hooks/useDismissable';
import { useAsync } from '@/hooks/useAsync';
import { BellIcon } from '@/components/shell/icons';
import { StatusBadge } from '@/components/feedback/states';
import type { StatusTone } from '@/components/feedback/states';
import { formatTimestamp } from '@/lib/format';
import type { Notification, NotificationSeverity } from '@/domain/types';

const SEVERITY_TONE: Record<NotificationSeverity, StatusTone> = {
  info: 'info',
  success: 'success',
  warning: 'attention',
  error: 'critical',
};

const SEVERITY_LABEL: Record<NotificationSeverity, string> = {
  info: '資訊',
  success: '完成',
  warning: '注意',
  error: '失敗',
};

export function NotificationMenu() {
  const { adapter, scope } = useSession();
  const { open, close, toggle, ref } = useDismissable();
  const { data, status } = useAsync<Notification[]>(
    () => (scope ? adapter.listNotifications(scope) : Promise.resolve([])),
    [adapter, scope],
  );

  // Local mirror so a read receipt shows instantly. Re-seeded whenever the
  // adapter returns a new list (role switch, reload).
  const [items, setItems] = useState<Notification[]>([]);
  useEffect(() => setItems(data ?? []), [data]);

  const unread = items.filter((item) => !item.readAt).length;

  const markRead = (id: string) => {
    if (items.find((item) => item.id === id)?.readAt) return;
    const now = new Date().toISOString().slice(0, 19);
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, readAt: now } : item)),
    );
    void adapter.markNotificationRead(id).catch(() => {});
  };

  const markAllRead = () => {
    const ids = items.filter((item) => !item.readAt).map((item) => item.id);
    if (ids.length === 0) return;
    const now = new Date().toISOString().slice(0, 19);
    setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? now })));
    void adapter.markAllNotificationsRead(ids).catch(() => {});
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={unread > 0 ? `通知，${unread} 則未讀` : '通知'}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink"
      >
        <BellIcon />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
            {unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-96 rounded-control-lg bg-surface p-2 shadow-float ring-1 ring-ink-navy/8"
        >
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-label text-muted">通知</p>
            {unread > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="text-small font-medium text-blue-600 transition-colors duration-200 hover:underline"
              >
                全部標為已讀
              </button>
            ) : null}
          </div>

          {status === 'error' ? (
            <p className="px-2 py-6 text-center text-small text-muted">無法載入通知。</p>
          ) : items.length === 0 ? (
            <p className="px-2 py-6 text-center text-small text-muted">目前沒有需要處理的通知。</p>
          ) : (
            <ul className="space-y-1">
              {items.map((item) => {
                const body = (
                  <>
                    <div className="flex items-center gap-2">
                      {!item.readAt ? (
                        <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      ) : null}
                      <StatusBadge tone={SEVERITY_TONE[item.severity]}>
                        {SEVERITY_LABEL[item.severity]}
                      </StatusBadge>
                      <span className="tnum text-small text-muted">
                        {formatTimestamp(item.createdAt)}
                      </span>
                    </div>
                    <p className={`mt-1 text-body ${item.readAt ? 'text-muted' : 'text-ink'}`}>
                      {item.title}
                    </p>
                    {item.body ? <p className="mt-0.5 text-small text-muted">{item.body}</p> : null}
                  </>
                );

                return (
                  <li key={item.id}>
                    {item.href ? (
                      <Link
                        to={item.href}
                        onClick={() => {
                          markRead(item.id);
                          close();
                        }}
                        className="block rounded-lg px-2 py-2 transition-colors duration-200 hover:bg-subtle"
                      >
                        {body}
                      </Link>
                    ) : (
                      // No destination this role may open. Still readable, and
                      // still dismissable — just not a link to nowhere.
                      <button
                        type="button"
                        onClick={() => markRead(item.id)}
                        className="block w-full rounded-lg px-2 py-2 text-left transition-colors duration-200 hover:bg-subtle"
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
