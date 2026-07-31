/**
 * Global search / command menu — 03_APP_STRUCTURE.md §Global shell.
 *
 * The one Task 6 surface that did not exist before. Task 1 deliberately left it
 * out rather than ship it dead, so this is its first implementation.
 *
 * What it searches is decided by *role*, and the index is built from the same
 * adapter data the pages read — never from a hand-maintained list that could
 * drift out of step with the routes:
 *
 *   navigation   every primary nav item and page tab the role can reach
 *   organizations   L1 only (L2/L3 have exactly one, so searching is pointless)
 *   employees    L1 and L2, honouring the de-identification boundary — the
 *                adapter has already replaced `name` with `maskedName` for L2,
 *                so this searches whatever it was given and cannot leak an
 *                identity the role may not read
 *   models       L1 and L2
 *
 * Because every destination comes from the role's own navigation model or from
 * scope-filtered adapter data, a result can never link somewhere the role is
 * forbidden to go — which is the same failure the notification seeds had.
 *
 * Keyboard: ⌘K / Ctrl-K opens, ↑ ↓ move, Enter opens, Escape closes.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { NAVIGATION } from '@/navigation';
import { useAsync } from '@/hooks/useAsync';
import { useModalFocus } from '@/hooks/useModalFocus';
import { formatCurrency } from '@/lib/format';
import type { Employee, Organization, PortfolioModel, RoleKey } from '@/domain/types';

type ResultKind = 'page' | 'organization' | 'employee' | 'model';

interface SearchResult {
  id: string;
  kind: ResultKind;
  title: string;
  /** Secondary line — what makes two similar results distinguishable. */
  detail?: string;
  to: string;
  /** Lower-cased haystack, built once at index time. */
  haystack: string;
}

const KIND_LABEL: Record<ResultKind, string> = {
  page: '頁面',
  organization: '機構',
  employee: '員工',
  model: '投組模型',
};

/** Order results appear in. Pages first: navigation is the common case. */
const KIND_ORDER: ResultKind[] = ['page', 'organization', 'employee', 'model'];

/** Every nav item and tab the role can reach, as searchable destinations. */
function pageResults(role: RoleKey): SearchResult[] {
  const results: SearchResult[] = [];
  NAVIGATION[role].forEach((item) => {
    results.push({
      id: `page:${item.to}`,
      kind: 'page',
      title: item.label,
      to: item.to,
      haystack: item.label.toLowerCase(),
    });
    item.tabs?.forEach((tab) => {
      // An index tab repeats its section's route; keep the section entry only.
      if (tab.to === item.to) return;
      results.push({
        id: `page:${tab.to}`,
        kind: 'page',
        title: tab.label,
        detail: item.label,
        to: tab.to,
        haystack: `${tab.label} ${item.label}`.toLowerCase(),
      });
    });
  });
  return results;
}

export function CommandMenu() {
  const { role, adapter, scope } = useSession();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // Focus is placed on the input explicitly below, so the trap does not need
  // to choose an initial target — it only has to keep Tab inside and put
  // focus back on the search button when the dialog closes.
  const dialogRef = useModalFocus<HTMLDivElement>(open, { autoFocus: false });

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setCursor(0);
  }, []);

  // Index data is fetched only once the menu has been opened.
  const { data: organizations } = useAsync<Organization[]>(
    () => (open && role === 'L1' ? adapter.listOrganizations() : Promise.resolve([])),
    [adapter, open, role],
  );
  const { data: employees } = useAsync<Employee[]>(
    () =>
      open && scope && (role === 'L1' || role === 'L2')
        ? adapter.listEmployees(scope)
        : Promise.resolve([]),
    [adapter, open, role, scope],
  );
  const { data: models } = useAsync<PortfolioModel[]>(
    () => (open && role !== 'L3' ? adapter.listPortfolioModels() : Promise.resolve([])),
    [adapter, open, role],
  );

  const index = useMemo<SearchResult[]>(() => {
    if (!role) return [];
    const results = pageResults(role);

    (organizations ?? []).forEach((org) => {
      results.push({
        id: `org:${org.id}`,
        kind: 'organization',
        title: org.name,
        detail: `${org.code}．AUM ${formatCurrency(org.aum)}`,
        to: `/l1/organizations/${org.id}`,
        haystack: `${org.name} ${org.code}`.toLowerCase(),
      });
    });

    (employees ?? []).forEach((employee) => {
      // Always `name`, never `maskedName`. The adapter has already replaced
      // `name` with the masked label for an organization scope (DEV_10 L1-4),
      // so reading it here gives L2 `EMP-001` and L1 the real identity without
      // this component deciding anything. Preferring `maskedName` would have
      // masked L1 too — the seed rows carry the field regardless of scope.
      results.push({
        id: `emp:${employee.id}`,
        kind: 'employee',
        title: employee.name,
        detail: `${employee.id}．${employee.department}．${employee.riskKey}`,
        to: role === 'L1' ? '/l1/organizations/employees' : '/l2/people',
        haystack: `${employee.name} ${employee.id} ${employee.department}`.toLowerCase(),
      });
    });

    (models ?? []).forEach((model) => {
      results.push({
        id: `model:${model.id}`,
        kind: 'model',
        title: model.name,
        detail: model.description,
        to: role === 'L1' ? `/l1/portfolios/models/${model.id}` : '/l2/plan/models',
        haystack: `${model.name} ${model.riskKey} ${model.description}`.toLowerCase(),
      });
    });

    return results;
  }, [role, organizations, employees, models]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pool = needle
      ? index.filter((result) => result.haystack.includes(needle))
      : index.filter((result) => result.kind === 'page');
    return [...pool]
      .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
      .slice(0, 12);
  }, [index, query]);

  // ⌘K / Ctrl-K from anywhere, and Escape from anywhere while open.
  //
  // Escape is handled at the document rather than only on the input: focus can
  // leave the field (clicking a result, tabbing out) and the dialog must still
  // be dismissable from the keyboard, not only by clicking the overlay.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Keep the cursor inside the result list as it shrinks under typing.
  useEffect(() => setCursor(0), [query]);

  const run = (result: SearchResult) => {
    navigate(result.to);
    close();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCursor((c) => (matches.length === 0 ? 0 : (c + 1) % matches.length));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCursor((c) => (matches.length === 0 ? 0 : (c - 1 + matches.length) % matches.length));
      return;
    }
    if (event.key === 'Enter' && matches[cursor]) {
      event.preventDefault();
      run(matches[cursor]);
    }
  };

  if (!role) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="搜尋"
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-small text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink"
      >
        <SearchIcon />
        <span className="hidden xl:inline">搜尋</span>
        {/* The shortcut hint is dropped below 1280px with the label, so the
            control stays a single square icon at the 1024px minimum. */}
        <kbd className="hidden rounded border border-line px-1 text-[10px] text-muted xl:inline">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-navy-900/20"
            aria-hidden
            onClick={close}
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="搜尋"
            className="fixed left-1/2 top-24 z-50 w-full max-w-xl -translate-x-1/2 overflow-hidden rounded-control-lg bg-surface shadow-float ring-1 ring-ink-navy/8"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <SearchIcon />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="搜尋頁面、機構、員工或投組模型…"
                aria-label="搜尋"
                className="h-12 flex-1 bg-transparent text-body text-ink placeholder:text-muted"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">
                Esc
              </kbd>
            </div>

            {matches.length === 0 ? (
              <p className="px-4 py-8 text-center text-small text-muted">
                找不到符合「{query}」的項目。
              </p>
            ) : (
              <ul className="max-h-80 overflow-y-auto p-2">
                {matches.map((result, i) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setCursor(i)}
                      onClick={() => run(result)}
                      aria-current={i === cursor}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 ${
                        i === cursor ? 'bg-blue-100' : 'hover:bg-subtle'
                      }`}
                    >
                      <span className="w-14 shrink-0 text-label text-muted">
                        {KIND_LABEL[result.kind]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body text-ink">{result.title}</span>
                        {result.detail ? (
                          <span className="tnum block truncate text-small text-muted">
                            {result.detail}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-small text-muted">
              <span>↑ ↓ 選擇</span>
              <span>Enter 開啟</span>
              <span>Esc 關閉</span>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
