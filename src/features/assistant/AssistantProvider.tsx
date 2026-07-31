/**
 * Assistant controller and page-context registry.
 *
 * Two responsibilities, deliberately in one provider because they are two ends
 * of the same wire:
 *
 *  1. **Registry.** A page calls `useRegisterPageContext(ctx)` to publish what
 *     it is showing. Nothing else in the app knows the assistant exists — a
 *     page hands over a plain object and is done. Unregistering on unmount
 *     means the assistant can never answer using a page the user has left.
 *
 *  2. **Controller.** Open state, the short local history, and asking the
 *     service. History is per-open: closing the panel clears it, because a
 *     conversation grounded in one page's figures is misleading once the user
 *     has walked to another page.
 *
 * **Capability filtering happens here, once.** Every action returned by the
 * engine is filtered against the signed-in role before it reaches the panel, so
 * no answer can offer a destination the user would be refused at. Doing it at
 * this boundary rather than inside the engine means a future live model — which
 * cannot be trusted to respect permissions — is filtered by exactly the same
 * code.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

import { useSession } from '@/auth/RoleContext';
import { NAVIGATION, findNavItem } from '@/navigation';
import { getAssistantService } from '@/features/assistant/assistantService';
import type {
  AssistantAction,
  AssistantAnswer,
  AssistantTurn,
  PageContext,
} from '@/features/assistant/assistantModel';

/** Longest local history kept in one open session. */
const HISTORY_LIMIT = 8;

interface AssistantContextValue {
  open: boolean;
  /** The context published by the current page, or null. */
  page: PageContext | null;
  turns: AssistantTurn[];
  /** The opening answer, shown before any question is asked. */
  intro: AssistantAnswer | null;
  busy: boolean;
  /**
   * A question chosen while an answer was still arriving. It replaces any
   * earlier queued question — the newest choice is the one the user meant —
   * and runs the moment the current answer lands.
   */
  pending: string | null;
  /** Suggested questions for the current page. */
  suggestions: string[];

  openPanel: (launcher?: HTMLElement | null) => void;
  closePanel: () => void;
  ask: (question: string) => void;
  /** Drops the queued question without answering it. */
  cancelPending: () => void;
  reset: () => void;
  /** Filters an answer's actions to those this role may actually follow. */
  allowedActions: (actions: AssistantAction[]) => AssistantAction[];
}

const AssistantCtx = createContext<AssistantContextValue | null>(null);

/** Registry channel — separate context so a page registering does not
 *  re-render every consumer of the controller. */
const RegistryCtx = createContext<
  ((ctx: PageContext | null, clearingPageId?: string) => void) | null
>(null);

export function useAssistant(): AssistantContextValue {
  const value = useContext(AssistantCtx);
  if (!value) throw new Error('useAssistant must be used inside <AssistantProvider>');
  return value;
}

/**
 * Publish this page's assistant context.
 *
 * Callers may pass a freshly built object every render. The registry compares
 * by **value**, not identity, so an unmemoized context — or a `useMemo` whose
 * own dependencies are unstable, which is the same thing — updates once and
 * then goes quiet instead of looping. Pages compute their context from engine
 * results that are themselves rebuilt each render, so requiring stable
 * identities here would have been a trap rather than a contract.
 *
 * The cleanup clears *only this page's* registration. During a client-side
 * route change the outgoing page's cleanup can run after the incoming page has
 * already registered; an unconditional clear would then wipe the new context
 * and silently drop the assistant back to generic navigation help.
 */
export function useRegisterPageContext(context: PageContext | null): void {
  const register = useContext(RegistryCtx);
  // The effect is keyed on the *serialized* context, so it runs once per
  // distinct value rather than once per render. Keying on the object itself
  // re-ran the register/cleanup pair on every render — and since the cleanup
  // clears the registration, the assistant spent half of each cycle with no
  // context at all and fell back to generic navigation help.
  const json = context ? JSON.stringify(context) : null;
  const latest = useRef<PageContext | null>(context);
  latest.current = context;

  useEffect(() => {
    const ctx = latest.current;
    if (!register || !json || !ctx) return;
    register(ctx);
    return () => register(null, ctx.pageId);
  }, [register, json]);
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { role, can } = useSession();
  const { pathname } = useLocation();
  const service = useMemo(getAssistantService, []);

  const [open, setOpen] = useState(false);
  const [registered, setRegistered] = useState<PageContext | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [intro, setIntro] = useState<AssistantAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  /**
   * Synchronous in-flight guard.
   *
   * `busy` is state, so it is stale inside a callback captured on the previous
   * render: three chip clicks in the same tick all read `busy === false` and
   * all three fire, which is the bug the queue was meant to fix. A ref is
   * updated immediately and read immediately, so the second and third clicks
   * see the first one already running and queue instead.
   */
  const inFlight = useRef(false);

  const launcherRef = useRef<HTMLElement | null>(null);

  /**
   * Mirror of the live registration, kept in refs so `register` can decide
   * synchronously.
   *
   * The bookkeeping deliberately happens *outside* any `setState` updater. An
   * earlier version mutated these refs inside the updater, which React is free
   * to invoke more than once (and does under StrictMode) — leaving the guard
   * and the state disagreeing, so a legitimate re-registration was swallowed
   * as a duplicate and the page fell back to generic navigation help.
   */
  const registeredJson = useRef<string | null>(null);
  const registeredId = useRef<string | null>(null);

  const register = useCallback((ctx: PageContext | null, clearingPageId?: string) => {
    if (ctx) {
      const next = JSON.stringify(ctx);
      if (next === registeredJson.current) return;
      registeredJson.current = next;
      registeredId.current = ctx.pageId;
      setRegistered(ctx);
      return;
    }
    // A clear only applies if the page doing the clearing is still the one
    // registered. Otherwise a later page has taken over and must keep it.
    if (clearingPageId && registeredId.current && registeredId.current !== clearingPageId) return;
    registeredJson.current = null;
    registeredId.current = null;
    setRegistered(null);
  }, []);

  /**
   * Pages that publish nothing still get a useful assistant, built from the
   * navigation model rather than by reading the screen. It knows where the
   * user is and everywhere their role can go, which is honest and genuinely
   * useful — and it degrades to that instead of guessing at content.
   */
  const fallback = useMemo<PageContext | null>(() => {
    if (!role) return null;
    const item = findNavItem(role, pathname);
    const title = item?.label ?? '這個頁面';
    return {
      pageId: `nav:${pathname}`,
      title,
      summary: `我還沒有這一頁的詳細資料，但可以帶你到其他地方，或說明平台名詞與常見問題。`,
      metrics: [],
      actions: NAVIGATION[role]
        .filter((nav) => nav.to !== pathname)
        .slice(0, 3)
        .map((nav) => ({ label: `前往${nav.label}`, kind: 'route' as const, to: nav.to })),
      glossary: [],
      suggestions: ['這一頁是做什麼用的？', '我可以去哪些地方？', '偏離率是什麼？'],
      provenance: 'seeded',
    };
  }, [pathname, role]);

  const page = registered ?? fallback;

  /**
   * Actions a role may follow, de-duplicated.
   *
   * Two filters and a dedupe, at the one choke point every answer passes
   * through. A recommendation and a page context often point at the same
   * route, and offering 「查看退休規劃」 twice in one card looks broken.
   */
  const allowedActions = useCallback(
    (actions: AssistantAction[]) => {
      const seen = new Set<string>();
      return actions.filter((action) => {
        if (action.capability && !can(action.capability)) return false;
        if (action.kind === 'route') {
          if (!action.to) return false;
          // Belt and braces: never offer a route outside the role's own
          // prefix, even if a context declared one by mistake.
          if (!role || !action.to.startsWith(`/${role.toLowerCase()}`)) return false;
        }
        const key = `${action.kind}:${action.to ?? action.label}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
    [can, role],
  );

  const closePanel = useCallback(() => {
    setOpen(false);
    setTurns([]);
    setIntro(null);
    setPending(null);
    const launcher = launcherRef.current;
    if (launcher?.isConnected) launcher.focus();
  }, []);

  const openPanel = useCallback(
    (launcher?: HTMLElement | null) => {
      if (launcher) launcherRef.current = launcher;
      setOpen(true);
      setTurns([]);
      if (!page) {
        setIntro(null);
        return;
      }
      inFlight.current = true;
      setBusy(true);
      void service
        .greet(page)
        .then(setIntro)
        .finally(() => {
          inFlight.current = false;
          setBusy(false);
        });
    },
    [page, service],
  );

  /**
   * Ask, or queue.
   *
   * A click that arrives while an answer is still resolving used to be dropped
   * on the floor — the chips were disabled, so the press did nothing and said
   * nothing. Now the newest question is held and runs as soon as the current
   * one lands, and the panel shows what is waiting. Replace-latest rather than
   * a growing queue: someone clicking three chips quickly wants the third
   * answer, not a backlog of three.
   */
  const ask = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || !page) return;
      if (inFlight.current) {
        setPending(trimmed);
        return;
      }
      inFlight.current = true;
      setBusy(true);
      void service
        .ask(page, trimmed)
        .then((answer) => {
          setTurns((current) =>
            [...current, { id: answer.id, question: trimmed, answer }].slice(-HISTORY_LIMIT),
          );
        })
        .finally(() => {
          inFlight.current = false;
          setBusy(false);
        });
    },
    [page, service],
  );

  const cancelPending = useCallback(() => setPending(null), []);

  // Run the queued question once the current answer has landed.
  useEffect(() => {
    if (busy || inFlight.current || !pending || !page) return;
    const question = pending;
    setPending(null);
    inFlight.current = true;
    setBusy(true);
    void service
      .ask(page, question)
      .then((answer) => {
        setTurns((current) =>
          [...current, { id: answer.id, question, answer }].slice(-HISTORY_LIMIT),
        );
      })
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  }, [busy, pending, page, service]);

  const reset = useCallback(() => {
    setTurns([]);
    setPending(null);
    if (!page) return;
    inFlight.current = true;
    setBusy(true);
    void service
      .greet(page)
      .then(setIntro)
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  }, [page, service]);

  // A conversation grounded in one page does not survive the walk to another,
  // and neither does a question queued against it.
  useEffect(() => {
    setTurns([]);
    setPending(null);
  }, [pathname]);

  // Refresh the opening answer when the page context changes underneath an
  // open panel — otherwise a route change leaves a stale summary on screen.
  useEffect(() => {
    if (!open || !page) return;
    inFlight.current = true;
    setBusy(true);
    void service
      .greet(page)
      .then(setIntro)
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  }, [open, page, service]);

  const value = useMemo<AssistantContextValue>(
    () => ({
      open,
      page,
      turns,
      intro,
      busy,
      pending,
      suggestions: page?.suggestions ?? [],
      openPanel,
      closePanel,
      ask,
      cancelPending,
      reset,
      allowedActions,
    }),
    [
      open,
      page,
      turns,
      intro,
      busy,
      pending,
      openPanel,
      closePanel,
      ask,
      cancelPending,
      reset,
      allowedActions,
    ],
  );

  return (
    <RegistryCtx.Provider value={register}>
      <AssistantCtx.Provider value={value}>{children}</AssistantCtx.Provider>
    </RegistryCtx.Provider>
  );
}
