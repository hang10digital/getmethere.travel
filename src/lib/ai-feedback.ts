import { supabase } from './supabase';

/** What a rating is about: a new trip draft, a change to one by chat, or a trip assistant answer. */
export type AiFeedbackKind = 'draft' | 'change' | 'assistant' | 'ask';

export type AiFeedback = {
  kind: AiFeedbackKind;
  rating: 1 | -1;
  /** The draft or message it rates, so rating again updates it. */
  ref: string;
  prompt: string;
  answer: unknown;
  model?: string;
  reason?: string;
  regenerated?: boolean;
};

/** Saves 👍 / 👎 (or Try again) on an AI answer with a copy of it (ai-feedback.sql). Quietly does nothing until that SQL has run. */
export async function rateAi(userId: string, f: AiFeedback) {
  if (!supabase) return;
  await supabase.from('ai_feedback').upsert(
    {
      user_id: userId,
      kind: f.kind,
      rating: f.rating,
      ref: f.ref.slice(0, 200),
      prompt: f.prompt.slice(0, 2000),
      answer: f.answer ?? null,
      model: f.model ?? null,
      reason: f.reason ? f.reason.slice(0, 500) : null,
      regenerated: !!f.regenerated,
    },
    { onConflict: 'user_id,kind,ref' },
  );
}

export type AiFeedbackRow = {
  id: number;
  userId: string;
  kind: AiFeedbackKind;
  rating: number;
  reason: string | null;
  prompt: string | null;
  answer: unknown;
  model: string | null;
  regenerated: boolean;
  createdAt: string;
};

/** Admin: ratings since a date (👍 and 👎 counts) and the latest thumbs-down with what was asked. */
export async function loadAiFeedback(since: Date): Promise<{ up: number; down: number; retries: number; recent: AiFeedbackRow[] }> {
  if (!supabase) throw new Error('The admin dashboard needs the live database (Supabase).');
  const iso = since.toISOString();
  const count = (rating: number, retry?: boolean) => {
    let q = supabase!.from('ai_feedback').select('id', { count: 'exact', head: true }).gte('created_at', iso).eq('rating', rating);
    if (retry) q = q.eq('regenerated', true);
    return q.then((r) => r.count ?? 0);
  };
  const [up, down, retries, list] = await Promise.all([
    count(1),
    count(-1),
    count(-1, true),
    supabase
      .from('ai_feedback')
      .select('id,user_id,kind,rating,reason,prompt,answer,model,regenerated,created_at')
      .gte('created_at', iso)
      .eq('rating', -1)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);
  if (list.error) throw new Error(list.error.message.includes('ai_feedback') ? 'Run ai-feedback.sql in Supabase to collect ratings.' : list.error.message);
  type Row = { id: number; user_id: string; kind: AiFeedbackKind; rating: number; reason: string | null; prompt: string | null; answer: unknown; model: string | null; regenerated: boolean; created_at: string };
  return {
    up,
    down,
    retries,
    recent: ((list.data ?? []) as Row[]).map((r) => ({
      id: r.id,
      userId: r.user_id,
      kind: r.kind,
      rating: r.rating,
      reason: r.reason,
      prompt: r.prompt,
      answer: r.answer,
      model: r.model,
      regenerated: r.regenerated,
      createdAt: r.created_at,
    })),
  };
}
