/**
 * The ✨ AI switch in the Discover search bars: a question becomes this page's own filters and sort, then a
 * stronger model keeps only the results that really fit and picks the best few (api/discover-ai.ts).
 */
import { AiPlanError, localToday } from './ai-trip';
import { liveSession, SIGN_IN_TROUBLE, storedSignIn } from './supabase';

export type DiscoverPage = 'cities' | 'trips' | 'lists' | 'days' | 'flights' | 'hotels' | 'flightpoints' | 'hotelpoints' | 'saved' | 'countries' | 'events' | 'routes';

/**
 * One filter the AI may set. `get`/`set` read and change the page's own state, so the chips under the
 * answer always show what is really applied, and removing one changes the page's dropdown too.
 */
export type AiField =
  | { key: string; label: string; kind: 'multi'; options: { value: string; label: string }[]; hint?: string; get: () => string[]; set: (v: string[]) => void }
  | { key: string; label: string; kind: 'text'; hint?: string; get: () => string; set: (v: string) => void };

/**
 * The relevance check: after the filters are set, the page loads what they find (`load`, given the new
 * filter values and sort, since the page's own state hasn't updated yet), and a stronger model keeps only
 * the items that really fit the question. Paid only when something fits.
 */
export type AiJudge<T> = {
  /** "cities", "trips", "destinations": how the AI and the page talk about them. */
  noun: string;
  load: (values: Record<string, string[] | string>, sort: string) => Promise<T[]>;
  id: (item: T) => string;
  /** One line the AI judges by: name, place, styles, what's in it. */
  label: (item: T) => string;
};

export type AiPick = { id: string; why: string };

export type AiResult = {
  fits: boolean;
  offTopic: boolean;
  answer: string;
  filters: Record<string, string[] | string>;
  sort: string;
  /** A follow-up that only changed plain filters: the results already checked can be narrowed for free. */
  needsCheck: boolean;
  /** The qualities the search asks for beyond the filters ("beach"): past checks for these are reused. */
  criteria: string[];
  credits?: { used: number; left: number };
};

export type AiVerdict = {
  offTopic: boolean;
  answer: string;
  /** Every candidate that fits the whole question. Empty = nothing fits (and nothing was charged). */
  matches: string[];
  matchLabel: string;
  picks: AiPick[];
  credits?: { used: number; left: number };
};

export const AI_QUESTION_MAX = 300;
/** The most results sent to the judge: enough for a page or two of the best, small enough to stay cheap. */
export const AI_JUDGE_MAX = 120;

async function post<T>(body: object): Promise<T> {
  const session = await liveSession();
  if (!session && (await storedSignIn())) throw new AiPlanError(SIGN_IN_TROUBLE);
  let res: Response;
  try {
    res = await fetch('/api/discover-ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach AI search. Check your connection and try again.');
  }
  const out = (await res.json().catch(() => ({}))) as T & { answer?: unknown; error?: string; upgrade?: boolean };
  if (!res.ok || typeof out.answer !== 'string') throw new AiPlanError(out.error ?? 'AI search hit a problem. Please try again.', !!out.upgrade);
  return out;
}

/** Step 1: the question becomes this page's filters and sort. Free. Usually 1 to 3 seconds. */
export async function askDiscoverAi(req: { page: DiscoverPage; question: string; earlier?: string[]; fields: AiField[]; sorts: { value: string; label: string }[] }): Promise<AiResult> {
  const body = await post<Partial<AiResult>>({
    page: req.page,
    question: req.question.trim().slice(0, AI_QUESTION_MAX),
    earlier: req.earlier ?? [],
    today: localToday(),
    fields: req.fields.map((f) => ({ key: f.key, label: f.label, kind: f.kind, hint: f.hint, options: f.kind === 'multi' ? f.options : undefined })),
    sorts: req.sorts,
  });
  return {
    fits: body.fits !== false,
    offTopic: body.offTopic === true,
    answer: body.answer ?? '',
    filters: body.filters ?? {},
    sort: body.sort ?? '',
    needsCheck: body.needsCheck !== false,
    criteria: Array.isArray(body.criteria) ? body.criteria.filter((c): c is string => typeof c === 'string').slice(0, 3) : [],
    credits: body.credits,
  };
}

/** Step 2: which of these really fit the question. Travel credits only when some do. Usually 3 to 8 seconds. */
export async function judgeDiscoverAi(req: {
  page: DiscoverPage;
  question: string;
  /** Earlier questions in the same search, oldest first. */
  earlier?: string[];
  criteria?: string[];
  /** What the search is for ("Summer cities in Europe"), for answers built from saved checks. */
  label?: string;
  noun: string;
  applied: string;
  candidates: { id: string; label: string }[];
}): Promise<AiVerdict> {
  const body = await post<Partial<AiVerdict>>({ step: 'judge', ...req, candidates: req.candidates.slice(0, AI_JUDGE_MAX) });
  return {
    offTopic: body.offTopic === true,
    answer: body.answer ?? '',
    matches: body.matches ?? [],
    matchLabel: body.matchLabel ?? '',
    picks: body.picks ?? [],
    credits: body.credits,
  };
}
