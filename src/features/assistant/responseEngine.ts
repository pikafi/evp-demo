/**
 * Deterministic grounded response engine.
 *
 * Given a question and the current `PageContext`, produce a structured answer
 * built **from that context's own figures**. The engine holds no financial
 * knowledge, no thresholds, and no copy about any specific account — every
 * number it quotes was handed to it by the page that is displaying it.
 *
 * Intent matching is keyword-based, and that is deliberate: there is no
 * generative backend, and pretending otherwise would be dishonest. But keyword
 * matching only picks *which question is being asked*. The answer is then
 * composed from live context, which is the part the legacy `ChatWidget` never
 * did — it matched a keyword straight to a fixed paragraph, so it could never
 * tell you anything about your own balance.
 *
 * When nothing matches, the engine says so and offers the routes and help that
 * would actually get the user further. It never invents an answer to keep the
 * conversation going.
 */

import { findGlossary, glossaryByTerm } from '@/features/assistant/glossary';
import type {
  AssistantAction,
  AssistantAnswer,
  AssistantMetric,
  PageContext,
} from '@/features/assistant/assistantModel';

let sequence = 0;
const nextId = () => `ans-${++sequence}`;

/** Standing actions every answer can fall back to. */
const HELP_ACTION: AssistantAction = { label: '查看完整說明', kind: 'help' };
const TOUR_ACTION: AssistantAction = { label: '開啟功能導覽', kind: 'tour' };

interface Matcher {
  /** Any of these in the question selects this intent. */
  keys: string[];
  build: (ctx: PageContext, question: string) => AssistantAnswer | null;
}

function answer(
  ctx: PageContext,
  partial: Omit<AssistantAnswer, 'id' | 'sourcePageId' | 'provenance'>,
): AssistantAnswer {
  return {
    id: nextId(),
    sourcePageId: ctx.pageId,
    provenance: ctx.provenance,
    ...partial,
  };
}

/* ------------------------------------------------------------- builders */

function explainPage(ctx: PageContext): AssistantAnswer {
  return answer(ctx, {
    type: 'page',
    headline: ctx.title,
    body: ctx.summary,
    // The three most important figures, as evidence rather than decoration.
    metrics: ctx.metrics.slice(0, 3),
    actions: [...ctx.actions.slice(0, 2), TOUR_ACTION],
    pose: 'presenting',
    tone: 'calm',
  });
}

/**
 * The page's own reaction, restated. Nothing here is composed by the
 * assistant: headline, cause and reassurance all come from the reaction engine
 * that produced them, so the assistant cannot describe a warning differently
 * from the strip six inches above it.
 */
function explainReaction(ctx: PageContext): AssistantAnswer | null {
  const reaction = ctx.reaction;
  if (!reaction) return null;

  const attention = reaction.severity === 'warning' || reaction.severity === 'notice';
  return answer(ctx, {
    type: attention ? 'warning' : 'page',
    headline: reaction.headline,
    body: reaction.body,
    note: reaction.reassurance,
    metrics: ctx.metrics.filter((m) => m.key === reaction.focus).slice(0, 2),
    actions: [...ctx.actions.slice(0, 2), HELP_ACTION],
    pose: reaction.pose,
    tone: reaction.tone,
    // A reaction built from a demo scenario must not be reported as account fact.
    ...(reaction.usesDemoData ? { provenance: 'demo' as const } : {}),
  });
}

function explainRecommendation(ctx: PageContext): AssistantAnswer | null {
  const rec = ctx.recommendation;
  if (!rec) return null;
  return answer(ctx, {
    type: 'recommendation',
    headline: rec.headline,
    body: rec.detail,
    note: '推估值會隨你的投入、時間與市場變化更新，並非保證結果。',
    metrics: [],
    actions: [...(rec.action ? [rec.action] : []), ...ctx.actions.slice(0, 1)],
    pose: 'presenting',
    tone: 'bright',
  });
}

/** Find the metric a question is asking about, by label or key. */
function matchMetric(ctx: PageContext, question: string): AssistantMetric | undefined {
  const needle = question.toLowerCase();
  return ctx.metrics.find(
    (metric) =>
      needle.includes(metric.label.toLowerCase()) || needle.includes(metric.key.toLowerCase()),
  );
}

function explainMetric(ctx: PageContext, metric: AssistantMetric): AssistantAnswer {
  return answer(ctx, {
    type: 'metric',
    headline: `${metric.label}：${metric.value}`,
    body: metric.hint ?? `這是本頁目前顯示的${metric.label}。`,
    metrics: [metric],
    actions: metric.route
      ? [{ label: '查看詳細資料', kind: 'route', to: metric.route }, HELP_ACTION]
      : [HELP_ACTION],
    pose: 'presenting',
    tone: 'calm',
  });
}

function explainGlossary(ctx: PageContext, question: string): AssistantAnswer | null {
  // Prefer a term the page itself flagged as relevant, then fall back to a
  // free search — so 「成長」 on My Plan resolves to 投資成長 rather than to
  // whichever entry happens to match first.
  const local = ctx.glossary
    .map(glossaryByTerm)
    .find((entry) => entry && findGlossary(question)?.term === entry.term);
  const entry = local ?? findGlossary(question);
  if (!entry) return null;

  return answer(ctx, {
    type: 'glossary',
    headline: entry.term,
    body: entry.definition,
    metrics: [],
    actions: [
      ...(entry.route ? [{ label: '查看相關頁面', kind: 'route' as const, to: entry.route }] : []),
      HELP_ACTION,
    ],
    pose: 'neutral',
    tone: 'calm',
  });
}

function explainNavigation(ctx: PageContext, question: string): AssistantAnswer | null {
  const needle = question.toLowerCase();
  // Only routes this page already offered — which the provider has already
  // filtered by capability, so a suggested destination is always reachable.
  const routeActions = ctx.actions.filter((a) => a.kind === 'route');
  const hit = routeActions.find((a) => needle.includes(a.label.toLowerCase().replace(/^查看|^前往/, '')));

  return answer(ctx, {
    type: 'navigate',
    headline: hit ? `可以從這裡前往${hit.label.replace(/^查看|^前往/, '')}` : '你可以前往這些地方',
    body: hit
      ? '點下面的按鈕就會直接開啟。'
      : '以下是從目前頁面最常前往的地方；也可以用 ⌘K 搜尋任何頁面、機構或員工。',
    metrics: [],
    actions: hit ? [hit, TOUR_ACTION] : [...routeActions.slice(0, 3), TOUR_ACTION],
    pose: 'guiding-right',
    tone: 'calm',
  });
}

/**
 * "What should I do next?" — answered from what the page is actually showing.
 * A live warning outranks a recommendation, which outranks generic orientation,
 * mirroring the priority the reaction engines already use.
 */
function explainNext(ctx: PageContext): AssistantAnswer {
  const reaction = ctx.reaction;
  if (reaction && (reaction.severity === 'warning' || reaction.severity === 'notice')) {
    return answer(ctx, {
      type: 'next',
      headline: '先看這件事',
      body: `${reaction.headline}${reaction.body ? `：${reaction.body}` : ''}`,
      note: reaction.reassurance,
      metrics: ctx.metrics.filter((m) => m.key === reaction.focus).slice(0, 1),
      actions: [...ctx.actions.slice(0, 2), HELP_ACTION],
      pose: 'thinking',
      tone: reaction.tone,
      ...(reaction.usesDemoData ? { provenance: 'demo' as const } : {}),
    });
  }

  if (ctx.recommendation) {
    const rec = explainRecommendation(ctx);
    if (rec) return { ...rec, type: 'next', headline: '可以考慮這一步' };
  }

  return answer(ctx, {
    type: 'next',
    headline: '目前沒有需要立即處理的事',
    body: `${ctx.title}沒有待處理的警示。你可以繼續了解這一頁，或前往其他區域。`,
    metrics: ctx.metrics.slice(0, 2),
    actions: [...ctx.actions.slice(0, 2), TOUR_ACTION],
    pose: 'neutral',
    tone: 'calm',
  });
}

function unsupported(ctx: PageContext): AssistantAnswer {
  return answer(ctx, {
    type: 'unsupported',
    headline: '這個問題我無法從這一頁的資料判斷',
    body: `我只能依「${ctx.title}」目前顯示的資料回答。你可以查看完整說明，或前往其他頁面取得更多資訊。`,
    metrics: [],
    actions: [...ctx.actions.slice(0, 2), HELP_ACTION, TOUR_ACTION],
    pose: 'thinking',
    tone: 'calm',
  });
}

/* -------------------------------------------------------------- matching */

const MATCHERS: Matcher[] = [
  {
    keys: ['下一步', '該做什麼', '要做什麼', '接下來', '怎麼辦', 'next'],
    build: (ctx) => explainNext(ctx),
  },
  {
    keys: ['警示', '警告', '留意', '為什麼會', '需要處理', '優先', '風險'],
    build: (ctx) => explainReaction(ctx),
  },
  {
    keys: ['建議', '推薦', '多投入', '調整', '差別'],
    build: (ctx) => explainRecommendation(ctx),
  },
  {
    keys: ['帶我去', '前往', '在哪', '怎麼去', '找到', '開啟'],
    build: (ctx, q) => explainNavigation(ctx, q),
  },
  {
    keys: ['這一頁', '這個頁面', '這頁', '這是什麼', '這個工具', '做什麼用'],
    build: (ctx) => explainPage(ctx),
  },
];

/**
 * Resolve a question against the current page.
 *
 * Order matters. A metric the page is displaying is checked before the
 * glossary, so 「參與率是多少」 answers with the actual figure rather than the
 * definition; the glossary then catches 「參與率是什麼」.
 */
export function respond(ctx: PageContext, question: string): AssistantAnswer {
  const q = question.trim().toLowerCase();
  if (!q) return explainPage(ctx);

  const askingWhat = /是什麼|什麼是|怎麼算|如何計算|意思|定義/.test(q);

  if (!askingWhat) {
    const metric = matchMetric(ctx, q);
    if (metric) return explainMetric(ctx, metric);
  }

  const glossary = explainGlossary(ctx, q);
  if (askingWhat && glossary) return glossary;

  for (const matcher of MATCHERS) {
    if (matcher.keys.some((key) => q.includes(key))) {
      const built = matcher.build(ctx, question);
      if (built) return built;
    }
  }

  // A metric match is still better than nothing for a "what is" question the
  // glossary did not cover.
  const metric = matchMetric(ctx, q);
  if (metric) return explainMetric(ctx, metric);
  if (glossary) return glossary;

  return unsupported(ctx);
}

/** The opening answer when the panel is first opened on a page. */
export function greet(ctx: PageContext): AssistantAnswer {
  return explainPage(ctx);
}
