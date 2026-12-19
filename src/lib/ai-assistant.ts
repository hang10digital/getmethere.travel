import { AiPlanError, localToday, type DraftItem } from './ai-trip';
import type { AskCard } from './ask-cards';
import { liveSession, SIGN_IN_TROUBLE, storedSignIn, supabase } from './supabase';

/** One message in a trip's assistant conversation (trip_ai_messages, ai-assistant.sql). */
export type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** Plans the assistant suggested, in the planner's item shape. */
  suggestions: DraftItem[];
  /** Fixes to plans already on the trip, applied with one tap. */
  changes: PlanChange[];
  /** Guides, lists, sample days and neighbourhoods to save to the trip (Saved for this trip). */
  resources: SaveableCard[];
  /** The model that answered (latest answers only; for feedback). */
  model?: string;
  /** Next questions to tap (latest answer only; not saved). */
  followups?: string[];
  /** Who asked (user messages only). */
  userId: string | null;
  createdAt: string;
};

export const ASSISTANT_MESSAGE_MAX = 1000;

/** Something the assistant offers to save to the trip. */
export type SaveableCard = Extract<AskCard, { kind: 'guide' | 'list' | 'day' | 'area' }>;

/** A change the assistant suggests to a plan already on the trip (api/trip-assistant.ts). */
export type PlanChange = {
  itemId: string;
  title: string;
  action: 'move' | 'remove';
  fromDay: string | null;
  fromTime: string | null;
  day: string | null;
  time: string | null;
  /**
   * A new end day (a stay's check-out, a journey's arrival, a hire car's drop-off), when the change sets one:
   * "extend the Kyoto hotel to Jan 17". Missing on older changes and when the end day just follows a move.
   */
  endDay?: string | null;
  fromEndDay?: string | null;
  reason: string;
};

/** The trip's assistant conversation, oldest first. Empty when the table isn't set up yet or in demo mode. */
export async function loadAssistant(tripId: string): Promise<AssistantMessage[]> {
  if (!supabase) return [];
  const read = (cols: string) =>
    supabase!.from('trip_ai_messages').select(cols).eq('trip_id', tripId).order('created_at', { ascending: false }).limit(60);
  // The changes column comes with ai-report.sql, resources with trip-assistant-resources.sql; read without
  // them until those are run.
  let { data, error } = await read('id,role,content,suggestions,changes,resources,user_id,created_at');
  if (error) ({ data, error } = await read('id,role,content,suggestions,changes,user_id,created_at'));
  if (error) ({ data, error } = await read('id,role,content,suggestions,user_id,created_at'));
  if (error || !data) return [];
  type Row = { id: number; role: 'user' | 'assistant'; content: string; suggestions: DraftItem[] | null; changes?: PlanChange[] | null; resources?: SaveableCard[] | null; user_id: string | null; created_at: string };
  return (data as unknown as Row[])
    .reverse()
    .map((m) => ({ id: String(m.id), role: m.role, content: m.content, suggestions: m.suggestions ?? [], changes: m.changes ?? [], resources: m.resources ?? [], userId: m.user_id, createdAt: m.created_at }));
}

/** Removes one saved message (an answer replaced by Try again). */
export async function deleteAssistantMessage(id: string) {
  if (supabase && /^\d+$/.test(id)) await supabase.from('trip_ai_messages').delete().eq('id', Number(id));
}

/** Clears the trip's assistant conversation for everyone planning it. */
export async function clearAssistant(tripId: string) {
  if (supabase) await supabase.from('trip_ai_messages').delete().eq('trip_id', tripId);
}

export type AssistantAnswer = {
  question: AssistantMessage;
  answer: AssistantMessage;
  credits?: { used: number; left: number };
};

/** Asks the trip assistant. Takes 10-40 seconds. */
/** regenerate: ask the last question again for a new answer (Try again). */
export async function askAssistant(tripId: string, message: string, userId: string, regenerate = false, checks: string[] = []): Promise<AssistantAnswer> {
  const session = await liveSession();
  if (!session && (await storedSignIn())) throw new AiPlanError(SIGN_IN_TROUBLE);
  let res: Response;
  try {
    res = await fetch('/api/trip-assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ tripId, message, today: localToday(), regenerate, checks: checks.slice(0, 12) }),
    });
  } catch {
    throw new AiPlanError('Couldn’t reach the assistant. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    upgrade?: boolean;
    question?: { id?: number; createdAt?: string };
    answer?: { id?: number; createdAt?: string; reply?: string; suggestions?: DraftItem[]; changes?: PlanChange[]; resources?: SaveableCard[]; followups?: string[]; model?: string };
    credits?: { used: number; left: number };
  };
  if (!res.ok || !body.answer?.reply) throw new AiPlanError(body.error ?? 'The assistant hit a problem. Please try again.', !!body.upgrade);
  const now = new Date().toISOString();
  return {
    question: { id: String(body.question?.id ?? `q-${now}`), role: 'user', content: message, suggestions: [], changes: [], resources: [], userId, createdAt: body.question?.createdAt ?? now },
    answer: {
      id: String(body.answer.id ?? `a-${now}`),
      role: 'assistant',
      content: body.answer.reply,
      suggestions: body.answer.suggestions ?? [],
      changes: body.answer.changes ?? [],
      resources: body.answer.resources ?? [],
      followups: body.answer.followups ?? [],
      model: body.answer.model,
      userId: null,
      createdAt: body.answer.createdAt ?? now,
    },
    credits: body.credits,
  };
}
