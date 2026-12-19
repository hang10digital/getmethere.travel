import type { AskCard } from './ask-cards';
import type { AskPage } from './ask-bubble';
import { AiPlanError, localToday } from './ai-trip';
import { dedupeNotes } from './ask-notes';
import { getPrefs } from './prefs';
import { liveSession, SIGN_IN_TROUBLE, storedSignIn, supabase } from './supabase';

export { ASK_MESSAGE_MAX, askHref } from './ask-href';

export type { AskCard };

/** One message in an Ask AI conversation (ai_ask_messages, ai-ask.sql). Private to the person asking. */
export type AskMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** Trips, places, experiences, guides, flight and hotel searches shown under an answer. */
  cards: AskCard[];
  /** Next questions to tap (latest answer only; not saved). */
  followups?: string[];
  /** Preferences Ask AI noted from this question (latest answer only; not saved with it). */
  remembered?: string[];
  model?: string;
  createdAt: string;
};

export type AskChat = { chatId: string; title: string; messages: number; lastAt: string };

/** A new conversation's id. */
export const newChatId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });

/** Your recent conversations, newest first. Empty until ai-ask.sql has run. */
export async function recentChats(): Promise<AskChat[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('ai_ask_chats', { p_limit: 30 });
  if (error || !data) return [];
  return (data as { chat_id: string; title: string | null; messages: number; last_at: string }[]).map((r) => ({
    chatId: r.chat_id,
    title: r.title ?? 'A question',
    messages: Number(r.messages),
    lastAt: r.last_at,
  }));
}

/** One conversation, oldest first. */
export async function loadChat(chatId: string): Promise<AskMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('ai_ask_messages').select('id,role,content,cards,created_at').eq('chat_id', chatId).order('created_at', { ascending: true }).limit(80);
  if (error || !data) return [];
  type Row = { id: number; role: 'user' | 'assistant'; content: string; cards: AskCard[] | null; created_at: string };
  return (data as Row[]).map((m) => ({ id: String(m.id), role: m.role, content: m.content, cards: m.cards ?? [], createdAt: m.created_at }));
}

export async function deleteChat(chatId: string) {
  if (supabase) await supabase.from('ai_ask_messages').delete().eq('chat_id', chatId);
}

/** Removes one saved answer (replaced by Try again). */
export async function deleteAskMessage(id: string) {
  if (supabase && /^\d+$/.test(id)) await supabase.from('ai_ask_messages').delete().eq('id', Number(id));
}

export type AskAnswer = { question: AskMessage; answer: AskMessage; credits?: { used: number; left: number } };

/**
 * Asks Ask AI. Takes 5-40 seconds (longer when it looks things up). regenerate: a new answer to the last question.
 * page: the page they asked from (the floating bubble), so the answer can fit it.
 */
export async function askAi(chatId: string, message: string, regenerate = false, page?: AskPage): Promise<AskAnswer> {
  const session = await liveSession();
  if (!session && (await storedSignIn())) throw new AiPlanError(SIGN_IN_TROUBLE);
  let res: Response;
  try {
    res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ chatId, message, today: localToday(), regenerate, prefs: askPrefs(), ...(page ? { page } : {}) }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach Ask AI. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    upgrade?: boolean;
    question?: { id?: number; createdAt?: string };
    answer?: { id?: number; createdAt?: string; reply?: string; cards?: AskCard[]; followups?: string[]; remembered?: string[]; model?: string };
    credits?: { used: number; left: number };
  };
  if (!res.ok || !body.answer?.reply) throw new AiPlanError(body.error ?? 'Ask AI hit a problem. Please try again.', !!body.upgrade);
  const now = new Date().toISOString();
  return {
    question: { id: String(body.question?.id ?? `q-${now}`), role: 'user', content: message, cards: [], createdAt: body.question?.createdAt ?? now },
    answer: {
      id: String(body.answer.id ?? `a-${now}`),
      role: 'assistant',
      content: body.answer.reply,
      cards: body.answer.cards ?? [],
      followups: body.answer.followups ?? [],
      remembered: body.answer.remembered ?? [],
      model: body.answer.model,
      createdAt: body.answer.createdAt ?? now,
    },
    credits: body.credits,
  };
}

/** The units and currency answers should use. */
function askPrefs() {
  const p = getPrefs();
  return { distance: p.distance, timeFormat: p.timeFormat, currency: p.currency };
}

/** What Ask AI remembers about them (empty before ai-traveller-notes.sql is run). */
export async function loadAskNotes(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('ai_traveller_notes').select('notes').eq('user_id', userId).maybeSingle<{ notes: string[] }>();
  return error ? [] : dedupeNotes(data?.notes ?? []);
}

/** Forgets one note (or puts the list back, for Undo). */
export async function saveAskNotes(userId: string, notes: string[]): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('ai_traveller_notes').upsert({ user_id: userId, notes: notes.slice(-12), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error('Couldn’t update what Ask AI remembers. Try again.');
}

// ---------- Shared answers (/answers/<id>): read-only copies, never call the AI ----------

export type SharedAnswer = { id: string; question: string; reply: string; cards: AskCard[]; createdAt: string };

const shareId = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => abc[b % abc.length]).join('');
};

/** Makes a read-only link to one question and its answer. Returns the link's id. */
export async function shareAnswer(question: string, answer: AskMessage): Promise<string> {
  if (!supabase) throw new Error('Sharing needs the live database.');
  const id = shareId();
  const { error } = await supabase.from('ai_ask_shares').insert({ id, question: question.slice(0, 1000) || 'A travel question', reply: answer.content.slice(0, 8000), cards: answer.cards.filter((c) => c.kind !== 'tripchange' && c.kind !== 'newtrip') });
  if (error) throw new Error(/ai_ask_shares|schema cache/.test(error.message) ? 'Sharing answers needs a quick database update first (ask-ai-v2.sql).' : 'Couldn’t make a link. Try again.');
  return id;
}

export async function loadSharedAnswer(id: string): Promise<SharedAnswer | null> {
  if (!supabase || !/^[A-Za-z0-9]{10}$/.test(id)) return null;
  type Row = { id: string; question: string; reply: string; cards: AskCard[] | null; created_at: string };
  // One answer by its link id (ask-share-lockdown.sql): the table itself can't be listed.
  const { data: rows, error } = await supabase.rpc('shared_answer', { p_id: id });
  let data: Row | null = ((rows ?? []) as Row[])[0] ?? null;
  if (error && /shared_answer|schema cache|PGRST202/.test(`${error.code} ${error.message}`)) {
    // Until the SQL has run, read it the old way.
    ({ data } = await supabase.from('ai_ask_shares').select('id,question,reply,cards,created_at').eq('id', id).maybeSingle<Row>());
  }
  return data ? { id: data.id, question: data.question, reply: data.reply, cards: data.cards ?? [], createdAt: data.created_at } : null;
}
