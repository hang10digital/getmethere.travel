/**
 * Traveller Q&A in the app: questions on city, neighbourhood and place pages, Explore → Questions, a page per
 * question (/questions/<id>). Posting goes through api/qa.ts (rules + AI screen); reading, voting, reporting
 * and taking your own post down are database functions (traveller-qa.sql). Demo mode keeps a few sample
 * questions in memory so pages can be seen without a database.
 */
import { useCallback, useEffect, useState } from 'react';

import { cacheAuthors } from './api';
import { citySlug, slug } from './discover';
import { qaReasonText } from './qa-rules';
import { supabase } from './supabase';

export type QaAboutKind = 'city' | 'area' | 'place';
/** What a question is about: a city, a neighbourhood ("<city>|<area>") or a place ("<city>/<slug>"). */
export type QaAbout = { kind: QaAboutKind; key: string; name: string; cityKey: string; cityName: string };

export type QaAnswer = {
  id: string;
  userId: string;
  body: string;
  score: number;
  createdAt: string;
  /** Past trips its writer took to this city (0 when none). */
  trips?: number;
  myVote?: 1 | -1 | null;
  /** Only its writer sees it for now (new account), or it was hidden after reports (status). */
  held?: boolean;
  status?: 'live' | 'hidden';
};

export type QaQuestion = {
  id: string;
  userId: string;
  cityKey: string;
  cityName: string;
  aboutKind: QaAboutKind;
  aboutKey: string;
  aboutName: string;
  body: string;
  createdAt: string;
  answers: number;
  lastAnswerAt?: string | null;
  topAnswer?: QaAnswer | null;
};

export type QaFull = QaQuestion & { status: 'live' | 'hidden'; held?: boolean; askerTrips?: number; answerList: QaAnswer[] };
export type QaSort = 'new' | 'unanswered' | 'active';
export type QaReportReason = 'spam' | 'harassment' | 'scam' | 'inappropriate' | 'other';

export const NEEDS_QA_SQL = 'Questions need a quick database update first: run traveller-qa.sql in Supabase.';

export const questionHref = (id: string) => `/questions/${id}` as const;
export const questionsHref = (cityKey?: string) => (cityKey ? (`/world/questions?city=${encodeURIComponent(citySlug(cityKey))}` as const) : ('/world/questions' as const));

/** The page a question is about. */
export function aboutHref(q: Pick<QaQuestion, 'aboutKind' | 'aboutKey' | 'cityKey'>): string {
  const city = `/places/${citySlug(q.cityKey)}`;
  if (q.aboutKind === 'area') return `${city}/areas/${slug(q.aboutKey.split('|')[1] ?? '')}`;
  if (q.aboutKind === 'place') return `${city}/${q.aboutKey.slice(q.aboutKey.indexOf('/') + 1)}`;
  return city;
}

// ── Reading ──────────────────────────────────────────────────────────────────────────────────────────

type ListRow = {
  id: string;
  user_id: string;
  city_key: string;
  city_name: string;
  about_kind: QaAboutKind;
  about_key: string;
  about_name: string;
  body: string;
  created_at: string;
  answers: number;
  last_answer_at: string | null;
  top_answer: { id: string; userId: string; body: string; score: number; createdAt: string } | null;
  total: number;
};

export type QaListQuery = { about?: Pick<QaAbout, 'kind' | 'key'>; city?: string; /** Any of these city keys (Explore → Questions "For you"). */ cities?: string[]; /** true: has answers; false: none yet. */ answered?: boolean; /** Your own: questions you asked or answered. */ by?: 'asked' | 'answered'; sort?: QaSort; query?: string; limit?: number; offset?: number };

export async function loadQuestions(q: QaListQuery): Promise<{ list: QaQuestion[]; total: number }> {
  if (!supabase) return demoList(q);
  const { data, error } = await supabase.rpc('qa_list', {
    p_about_kind: q.about?.kind ?? null,
    p_about_key: q.about?.key ?? null,
    p_city: q.city ?? null,
    p_sort: q.sort ?? 'new',
    p_query: q.query?.trim() || null,
    p_limit: q.limit ?? 20,
    p_offset: q.offset ?? 0,
    // Only sent when used, so the page keeps working before qa-for-you.sql is run.
    ...(q.cities ? { p_cities: q.cities } : {}),
    ...(q.answered !== undefined ? { p_answered: q.answered } : {}),
    ...(q.by ? { p_by: q.by } : {}),
  });
  if (error) throw new Error(/qa_list|schema cache|function/i.test(error.message) ? NEEDS_QA_SQL : error.message);
  const rows = (data ?? []) as ListRow[];
  const list = rows.map(fromRow);
  await cacheAuthors(list.flatMap((x) => [x.userId, x.topAnswer?.userId ?? '']));
  return { list, total: Number(rows[0]?.total ?? 0) };
}

const fromRow = (r: ListRow): QaQuestion => ({
  id: r.id,
  userId: r.user_id,
  cityKey: r.city_key,
  cityName: r.city_name,
  aboutKind: r.about_kind,
  aboutKey: r.about_key,
  aboutName: r.about_name,
  body: r.body,
  createdAt: r.created_at,
  answers: Number(r.answers),
  lastAnswerAt: r.last_answer_at,
  topAnswer: r.top_answer ? { ...r.top_answer, score: Number(r.top_answer.score) } : null,
});

export async function loadQuestion(id: string): Promise<QaFull | null> {
  if (!supabase) return demoGet(id);
  const { data, error } = await supabase.rpc('qa_get', { p_id: id });
  if (error) throw new Error(/qa_get|schema cache|function/i.test(error.message) ? NEEDS_QA_SQL : error.message);
  if (!data) return null;
  const d = data as Omit<QaFull, 'answerList' | 'answers'> & { answers: QaAnswer[] };
  const full: QaFull = { ...d, answers: d.answers.length, answerList: d.answers };
  await cacheAuthors([full.userId, ...full.answerList.map((a) => a.userId)]);
  return full;
}

export async function loadQaCities(): Promise<{ key: string; name: string; questions: number }[]> {
  if (!supabase) {
    const m = new Map<string, { key: string; name: string; questions: number }>();
    for (const q of demo) m.set(q.cityKey, { key: q.cityKey, name: q.cityName, questions: (m.get(q.cityKey)?.questions ?? 0) + 1 });
    return [...m.values()];
  }
  const { data, error } = await supabase.rpc('qa_cities');
  if (error) return [];
  return ((data ?? []) as { city_key: string; city_name: string; questions: number }[]).map((r) => ({ key: r.city_key, name: r.city_name, questions: Number(r.questions) }));
}

/** Questions for a page, reloaded when `version` changes (after posting). */
export function useQuestions(q: QaListQuery | null, version = 0) {
  type Got = { key: string; list: QaQuestion[]; total: number; error: string | null };
  const key = q ? `${JSON.stringify(q)}#${version}` : '';
  const [got, setGot] = useState<Got | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    loadQuestions(JSON.parse(key.slice(0, key.lastIndexOf('#'))) as QaListQuery).then(
      (r) => live && setGot({ key, ...r, error: null }),
      (e: Error) => live && setGot({ key, list: [], total: 0, error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [key]);
  const fresh = got?.key === key;
  // Keep showing the last list while the next one loads, so the section doesn't jump.
  return { list: got?.list ?? [], total: got?.total ?? 0, loading: !fresh, error: fresh ? got.error : null };
}

// ── Who can post ─────────────────────────────────────────────────────────────────────────────────────

export type QaCan = { reason: string | null; paid: boolean; trips: number };

export async function canPost(kind: 'ask' | 'answer', opts: { city?: string; question?: string }): Promise<QaCan> {
  if (!supabase) return { reason: null, paid: true, trips: 1 };
  const { data, error } = await supabase.rpc('qa_can_post', { p_kind: kind, p_city: opts.city ?? null, p_question: opts.question ?? null });
  if (error) return { reason: 'setup', paid: false, trips: 0 };
  return data as QaCan;
}

export function useCanPost(kind: 'ask' | 'answer', opts: { city?: string; question?: string }, signedIn: boolean) {
  const [got, setGot] = useState<{ key: string; can: QaCan } | null>(null);
  const [tick, setTick] = useState(0);
  const key = `${kind}:${opts.city ?? ''}:${opts.question ?? ''}:${signedIn}:${tick}`;
  useEffect(() => {
    let live = true;
    const ask = signedIn ? canPost(kind, { city: opts.city, question: opts.question }) : Promise.resolve<QaCan>({ reason: 'signin', paid: false, trips: 0 });
    ask.then((can) => live && setGot({ key, can }), () => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { can: got?.key === key ? got.can : null, refresh };
}

// ── Posting, voting, reporting ───────────────────────────────────────────────────────────────────────

export class QaError extends Error {
  constructor(
    message: string,
    readonly reason?: string,
  ) {
    super(message);
  }
}

async function post(body: Record<string, unknown>): Promise<{ id: string; question: string }> {
  if (!supabase) return demoPost(body);
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/qa', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new QaError('Couldn’t reach the site. Check your connection and try again.');
  }
  const out = (await res.json().catch(() => ({}))) as { id?: string; question?: string; error?: string; reason?: string };
  if (!res.ok || !out.id || !out.question) throw new QaError(out.error ?? 'Couldn’t post that. Please try again.', out.reason);
  return { id: out.id, question: out.question };
}

export const askQuestion = (about: QaAbout, text: string) =>
  post({ kind: 'ask', body: text, cityKey: about.cityKey, cityName: about.cityName, aboutKind: about.kind, aboutKey: about.key, aboutName: about.name });

export const answerQuestion = (questionId: string, text: string) => post({ kind: 'answer', body: text, question: questionId });

export async function voteAnswer(answerId: string, vote: 1 | -1 | null): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('qa_vote', { p_answer: answerId, p_vote: vote });
  if (error) throw new Error(error.message);
  return Number(data);
}

export async function reportPost(kind: 'question' | 'answer', id: string, reason: QaReportReason, note?: string): Promise<'reported' | 'hidden'> {
  if (!supabase) return 'reported';
  const { data, error } = await supabase.rpc('qa_report', { p_kind: kind, p_id: id, p_reason: reason, p_note: note ?? null });
  if (error) throw new Error(/content_reports|qa_report|schema cache/i.test(error.message) ? NEEDS_QA_SQL : error.message);
  return data as 'reported' | 'hidden';
}

export async function removePost(kind: 'question' | 'answer', id: string) {
  if (!supabase) {
    demo = kind === 'question' ? demo.filter((q) => q.id !== id) : demo.map((q) => ({ ...q, answerList: q.answerList.filter((a) => a.id !== id) }));
    return;
  }
  const { error } = await supabase.rpc('qa_remove', { p_kind: kind, p_id: id });
  if (error) throw new Error(error.message);
}

export { qaReasonText };

// ── Demo mode ────────────────────────────────────────────────────────────────────────────────────────

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
let demo: QaFull[] = [
  {
    id: 'qa-demo-1',
    userId: 'u-kenji',
    cityKey: 'san diego',
    cityName: 'San Diego',
    aboutKind: 'area',
    aboutKey: 'san diego|gaslamp-quarter',
    aboutName: 'Gaslamp Quarter',
    body: 'Is the Gaslamp Quarter OK to walk around at night with teenagers, or is it mostly bars?',
    createdAt: daysAgo(3),
    status: 'live',
    answers: 2,
    answerList: [
      { id: 'qa-demo-a1', userId: 'u-ana', body: 'Totally fine until about 10pm. Lots of families eat on Fifth Avenue early evening. After that it turns into a bar crowd, so we walked over to Seaport Village for ice cream instead.', score: 7, createdAt: daysAgo(2), trips: 2 },
      { id: 'qa-demo-a2', userId: 'u-sam', body: 'Petco Park game nights are busy but fun with kids. Parking is the real headache, take the trolley.', score: 3, createdAt: daysAgo(1), trips: 1 },
    ],
  },
  {
    id: 'qa-demo-2',
    userId: 'u-ana',
    cityKey: 'san diego',
    cityName: 'San Diego',
    aboutKind: 'place',
    aboutKey: 'san diego/balboa-park',
    aboutName: 'Balboa Park',
    body: 'Which Balboa Park museums are worth it if we only have one afternoon?',
    createdAt: daysAgo(6),
    status: 'live',
    answers: 1,
    answerList: [{ id: 'qa-demo-a3', userId: 'u-kenji', body: 'The Museum of Us and the Natural History museum. Save time for the Botanical Building and the free organ concert on Sundays.', score: 5, createdAt: daysAgo(5), trips: 1 }],
  },
  {
    id: 'qa-demo-3',
    userId: 'u-sam',
    cityKey: 'san diego',
    cityName: 'San Diego',
    aboutKind: 'city',
    aboutKey: 'san diego',
    aboutName: 'San Diego',
    body: 'Do we need a car for 4 days in San Diego, or can we get by with the trolley and rideshares?',
    createdAt: daysAgo(1),
    status: 'live',
    answers: 0,
    answerList: [],
  },
  {
    id: 'qa-demo-4',
    userId: 'u-kenji',
    cityKey: 'tokyo',
    cityName: 'Tokyo',
    aboutKind: 'city',
    aboutKey: 'tokyo',
    aboutName: 'Tokyo',
    body: 'Is a Suica card still the easiest way to pay for trains as a visitor?',
    createdAt: daysAgo(9),
    status: 'live',
    answers: 1,
    answerList: [{ id: 'qa-demo-a4', userId: 'u-ana', body: 'Yes, add it to your phone wallet before you land. It works on almost every train, bus and convenience store.', score: 4, createdAt: daysAgo(8), trips: 3 }],
  },
];

function demoList(q: QaListQuery) {
  let list = demo.filter((x) => (!q.about || (x.aboutKind === q.about.kind && x.aboutKey === q.about.key)) && (!q.city || x.cityKey === q.city) && (!q.cities || q.cities.includes(x.cityKey)));
  if (q.query?.trim()) list = list.filter((x) => `${x.body} ${x.aboutName} ${x.cityName}`.toLowerCase().includes(q.query!.trim().toLowerCase()));
  if (q.sort === 'unanswered') list = list.filter((x) => !x.answerList.length);
  if (q.answered !== undefined) list = list.filter((x) => (x.answerList.length > 0) === q.answered);
  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    list: sorted.slice(q.offset ?? 0, (q.offset ?? 0) + (q.limit ?? 20)).map((x) => ({ ...x, answers: x.answerList.length, topAnswer: [...x.answerList].sort((a, b) => b.score - a.score)[0] ?? null })),
    total: sorted.length,
  };
}

function demoGet(id: string): QaFull | null {
  const q = demo.find((x) => x.id === id);
  return q ? { ...q, answers: q.answerList.length } : null;
}

function demoPost(body: Record<string, unknown>) {
  const id = `qa-demo-${Date.now()}`;
  const text = String(body.body ?? '');
  if (body.kind === 'ask') {
    demo = [
      {
        id,
        userId: 'u-kenji',
        cityKey: String(body.cityKey),
        cityName: String(body.cityName),
        aboutKind: body.aboutKind as QaAboutKind,
        aboutKey: String(body.aboutKey),
        aboutName: String(body.aboutName),
        body: text,
        createdAt: new Date().toISOString(),
        status: 'live',
        answers: 0,
        answerList: [],
      },
      ...demo,
    ];
    return Promise.resolve({ id, question: id });
  }
  const qid = String(body.question);
  demo = demo.map((q) => (q.id === qid ? { ...q, answerList: [...q.answerList, { id, userId: 'u-kenji', body: text, score: 0, createdAt: new Date().toISOString(), trips: 1 }] } : q));
  return Promise.resolve({ id, question: qid });
}
