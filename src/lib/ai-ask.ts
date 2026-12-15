import type { AskCard } from './ask-cards';
import type { AskPage } from './ask-bubble';
import { AiPlanError, localToday } from './ai-trip';
import { supabase } from './supabase';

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
  model?: string;
  createdAt: string;
};

export type AskChat = { chatId: string; title: string; messages: number; lastAt: string };

export const ASK_MESSAGE_MAX = 1000;

/** /ask, asking `q` straight away when there is one. */
export const askHref = (q?: string) => {
  const m = q?.trim().slice(0, ASK_MESSAGE_MAX);
  return m ? `/ask?q=${encodeURIComponent(m)}` : '/ask';
};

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
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  let res: Response;
  try {
    res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ chatId, message, today: localToday(), regenerate, ...(page ? { page } : {}) }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach Ask AI. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    upgrade?: boolean;
    question?: { id?: number; createdAt?: string };
    answer?: { id?: number; createdAt?: string; reply?: string; cards?: AskCard[]; followups?: string[]; model?: string };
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
      model: body.answer.model,
      createdAt: body.answer.createdAt ?? now,
    },
    credits: body.credits,
  };
}
