/**
 * The ✨ AI switch in the Discover search bars (Cities, Trips, Flights, Hotels): a question becomes this page's
 * own filters and sort (api/discover-ai.ts), plus a few top picks when the question asks for "the best".
 */
import { AiPlanError, localToday } from './ai-trip';
import { supabase } from './supabase';

export type DiscoverPage = 'cities' | 'trips' | 'lists' | 'days' | 'flights' | 'hotels';

/**
 * One filter the AI may set. `get`/`set` read and change the page's own state, so the chips under the
 * answer always show what is really applied, and removing one changes the page's dropdown too.
 */
export type AiField =
  | { key: string; label: string; kind: 'multi'; options: { value: string; label: string }[]; hint?: string; get: () => string[]; set: (v: string[]) => void }
  | { key: string; label: string; kind: 'text'; hint?: string; get: () => string; set: (v: string) => void };

export type AiPicks = {
  /** "cities", "hotels", "destinations": how the AI and the strip talk about them. */
  noun: string;
  /** The page's own list to pick from. Left out, the AI names them (cities) and the page matches the names. */
  from?: { id: string; label: string }[];
};

export type AiPick = { id: string; why: string };

export type AiResult = {
  fits: boolean;
  offTopic: boolean;
  answer: string;
  filters: Record<string, string[] | string>;
  sort: string;
  picks: AiPick[];
  /** Pages with a list: every item that fits a quality the filters can't express ("beach"). Empty = no such filter. */
  matches: string[];
  matchLabel: string;
  credits?: { used: number; left: number };
};

export const AI_QUESTION_MAX = 300;

/** Asks the AI search. Usually 2 to 6 seconds. */
export async function askDiscoverAi(req: {
  page: DiscoverPage;
  question: string;
  fields: AiField[];
  sorts: { value: string; label: string }[];
  picks?: AiPicks;
}): Promise<AiResult> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  let res: Response;
  try {
    res = await fetch('/api/discover-ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({
        page: req.page,
        question: req.question.trim().slice(0, AI_QUESTION_MAX),
        today: localToday(),
        fields: req.fields.map((f) => ({ key: f.key, label: f.label, kind: f.kind, hint: f.hint, options: f.kind === 'multi' ? f.options : undefined })),
        sorts: req.sorts,
        picks: req.picks,
      }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach AI search. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<AiResult> & { error?: string; upgrade?: boolean };
  if (!res.ok || typeof body.answer !== 'string') throw new AiPlanError(body.error ?? 'AI search hit a problem. Please try again.', !!body.upgrade);
  return {
    fits: body.fits !== false,
    offTopic: body.offTopic === true,
    answer: body.answer,
    filters: body.filters ?? {},
    sort: body.sort ?? '',
    picks: body.picks ?? [],
    matches: body.matches ?? [],
    matchLabel: body.matchLabel ?? '',
    credits: body.credits,
  };
}
