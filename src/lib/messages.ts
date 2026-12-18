/**
 * Messages between travel friends (friend-messages.sql): one-to-one, text only, friends only, free on every plan.
 *
 * - Inbox (/messages): your conversations, newest first, from dm_inbox().
 * - A conversation (/messages/<id>): its messages, read straight from dm_messages (only the two people can).
 * - Unread: each person's dm_members row keeps its own count, so the 💬 badge is one small read, and the inbox
 *   refreshes live from changes to your own dm_members rows (realtime filtered to you).
 * - Safety: block (ends the friendship, hides the chat, stops messages both ways) and report (a message or a
 *   person; goes to Admin → Safety → Reports). Reports and blocks are shared with other social features.
 *
 * One small shared cache like notifications.ts, so the badge, inbox and conversation agree. Demo mode (no
 * Supabase) keeps made-up conversations in memory.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { clip, LIMITS } from './limits';
import { watchChannel } from './live-channels';
import { liveOr } from './live';
import { supabase } from './supabase';

export type Conversation = {
  threadId: string;
  otherId: string;
  lastAt: string;
  preview: string;
  fromMe: boolean;
  unread: number;
  muted: boolean;
  /** Still travel friends and nobody has blocked anyone. */
  canSend: boolean;
};

export type DirectMessage = { id: string; threadId: string; senderId: string; body: string; createdAt: string };

export type ThreadMeta = { threadId: string; otherId: string; muted: boolean; canSend: boolean; blockedByMe: boolean };

export type ReportReason = 'spam' | 'harassment' | 'scam' | 'inappropriate' | 'other';
export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: 'spam', label: 'Spam or selling' },
  { id: 'harassment', label: 'Bullying or harassment' },
  { id: 'scam', label: 'Scam or fake account' },
  { id: 'inappropriate', label: 'Inappropriate' },
  { id: 'other', label: 'Something else' },
];

export const NEEDS_SQL = 'Messages need a database update first: run friend-messages.sql in the Supabase SQL Editor.';
const missing = (m?: string) => !!m && /relation|schema cache|does not exist|function .* not found|Could not find the function/i.test(m);
const fail = (e: { message: string } | null) => {
  if (!e) return;
  throw new Error(missing(e.message) ? NEEDS_SQL : e.message);
};

type State = {
  userId: string | null;
  inbox: Conversation[] | null;
  missingTable: boolean;
  threads: Record<string, DirectMessage[]>;
  meta: Record<string, ThreadMeta>;
  blocked: string[];
};
let state: State = { userId: null, inbox: null, missingTable: false, threads: {}, meta: {}, blocked: [] };
const listeners = new Set<() => void>();
const put = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useState_ = () => useSyncExternalStore(subscribe, () => state, () => state);

/** Forget everything (sign out / another account). */
export function resetMessages() {
  loadedAt = 0;
  put({ userId: null, inbox: null, missingTable: false, threads: {}, meta: {}, blocked: [] });
}

// ── Demo mode ───────────────────────────────────────────────────────────────────────────────────────────

let demo: { messages: DirectMessage[]; meta: Record<string, ThreadMeta>; reads: Record<string, string> } | null = null;
function demoData(me: string) {
  if (demo) return demo;
  const at = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString();
  const m = (id: string, threadId: string, senderId: string, body: string, mins: number): DirectMessage => ({ id, threadId, senderId, body, createdAt: at(mins) });
  demo = {
    messages: [
      m('d1', 'dm-ana', 'u-ana', 'Are you still thinking about Lisbon in May?', 60 * 26),
      m('d2', 'dm-ana', me, 'Yes! Probably the second week. Any neighbourhood I should stay in?', 60 * 25),
      m('d3', 'dm-ana', 'u-ana', 'Príncipe Real if you like quiet streets and good coffee. Alfama if you want the old town on your doorstep.', 60 * 25 - 4),
      m('d4', 'dm-ana', 'u-ana', 'Also, Taberna da Rua das Flores for dinner. Go early, they don’t take bookings.', 35),
      m('d5', 'dm-ana', 'u-ana', 'Want me to add it to your trip ideas?', 34),
      m('d6', 'dm-sam', me, 'How was the Iceland ring road? Thinking of doing it in September.', 60 * 50),
      m('d7', 'dm-sam', 'u-sam', 'Unreal. Do it counter-clockwise and give the East Fjords two nights, everyone rushes them.', 60 * 49),
      m('d8', 'dm-sam', me, 'Perfect, thank you 🙏', 60 * 48),
    ],
    meta: {
      'dm-ana': { threadId: 'dm-ana', otherId: 'u-ana', muted: false, canSend: true, blockedByMe: false },
      'dm-sam': { threadId: 'dm-sam', otherId: 'u-sam', muted: false, canSend: true, blockedByMe: false },
    },
    reads: { 'dm-ana': at(60 * 25 - 5), 'dm-sam': at(1) },
  };
  return demo;
}
function demoInbox(me: string): Conversation[] {
  const d = demoData(me);
  return Object.values(d.meta)
    .filter((t) => !state.blocked.includes(t.otherId))
    .map((t) => {
      const list = d.messages.filter((x) => x.threadId === t.threadId);
      const last = list[list.length - 1];
      return {
        threadId: t.threadId,
        otherId: t.otherId,
        lastAt: last?.createdAt ?? '',
        preview: last?.body ?? '',
        fromMe: last?.senderId === me,
        unread: list.filter((x) => x.senderId !== me && x.createdAt > (d.reads[t.threadId] ?? '')).length,
        muted: t.muted,
        canSend: t.canSend,
      };
    })
    .filter((c) => c.lastAt)
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

// ── Reads ───────────────────────────────────────────────────────────────────────────────────────────────

type InboxRow = { thread_id: string; other_id: string; last_message_at: string; last_preview: string | null; last_from_me: boolean | null; unread: number; muted: boolean; can_send: boolean };
type MsgRow = { id: string; thread_id: string; sender_id: string; body: string; created_at: string };
const toMsg = (r: MsgRow): DirectMessage => ({ id: r.id, threadId: r.thread_id, senderId: r.sender_id, body: r.body, createdAt: r.created_at });

let loadedAt = 0;
let inflight: Promise<void> | null = null;

/** Your conversations. Cheap enough to call on focus; skips if it ran in the last 20 seconds unless forced. */
export async function loadInbox(force = false): Promise<void> {
  const me = state.userId;
  if (!me) return;
  if (!supabase) {
    put({ inbox: demoInbox(me) });
    return;
  }
  if (!force && state.inbox && Date.now() - loadedAt < 20_000) return;
  if (inflight) return inflight;
  inflight = (async () => {
    const { data, error } = await supabase!.rpc('dm_inbox', { p_limit: 100 });
    loadedAt = Date.now();
    if (error) {
      put({ inbox: state.inbox ?? [], missingTable: missing(error.message) });
      return;
    }
    const inbox = ((data ?? []) as InboxRow[]).map((r) => ({
      threadId: r.thread_id,
      otherId: r.other_id,
      lastAt: r.last_message_at,
      preview: r.last_preview ?? '',
      fromMe: !!r.last_from_me,
      unread: r.unread,
      muted: r.muted,
      canSend: r.can_send,
    }));
    put({ inbox, missingTable: false });
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** A conversation's header and its latest messages (up to 300). */
export async function loadThread(threadId: string): Promise<ThreadMeta | null> {
  const me = state.userId;
  if (!me) return null;
  if (!supabase) {
    const d = demoData(me);
    const meta = d.meta[threadId] ?? null;
    put({ threads: { ...state.threads, [threadId]: d.messages.filter((x) => x.threadId === threadId) }, meta: meta ? { ...state.meta, [threadId]: meta } : state.meta });
    return meta;
  }
  const [head, msgs] = await Promise.all([
    supabase.rpc('dm_thread', { p_thread: threadId }),
    supabase.from('dm_messages').select('id, thread_id, sender_id, body, created_at').eq('thread_id', threadId).order('created_at', { ascending: false }).limit(300),
  ]);
  fail(head.error);
  fail(msgs.error);
  const row = ((head.data ?? []) as { thread_id: string; other_id: string; muted: boolean; can_send: boolean; blocked_by_me: boolean }[])[0];
  if (!row) return null;
  const meta: ThreadMeta = { threadId, otherId: row.other_id, muted: row.muted, canSend: row.can_send, blockedByMe: row.blocked_by_me };
  put({
    meta: { ...state.meta, [threadId]: meta },
    threads: { ...state.threads, [threadId]: ((msgs.data ?? []) as MsgRow[]).map(toMsg).reverse() },
  });
  return meta;
}

/** Opens (or finds) your conversation with a travel friend. Returns its id. */
export async function openConversation(otherId: string): Promise<string> {
  const me = state.userId;
  if (!me) throw new Error('Sign in first.');
  if (!supabase) {
    const d = demoData(me);
    const found = Object.values(d.meta).find((t) => t.otherId === otherId);
    if (found) return found.threadId;
    const id = `dm-${otherId}`;
    d.meta[id] = { threadId: id, otherId, muted: false, canSend: true, blockedByMe: false };
    return id;
  }
  const { data, error } = await supabase.rpc('dm_open', { p_other: otherId });
  fail(error);
  return data as string;
}

// ── Writes ──────────────────────────────────────────────────────────────────────────────────────────────

const putMessage = (m: DirectMessage) => {
  const list = state.threads[m.threadId] ?? [];
  if (list.some((x) => x.id === m.id)) return;
  put({ threads: { ...state.threads, [m.threadId]: [...list, m].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) } });
};
const dropMessage = (threadId: string, id: string) => {
  const list = state.threads[threadId];
  if (list?.some((x) => x.id === id)) put({ threads: { ...state.threads, [threadId]: list.filter((x) => x.id !== id) } });
};
/** Moves a conversation to the top of the inbox with its new last message. */
const bump = (m: DirectMessage) => {
  const me = state.userId;
  const inbox = state.inbox ?? [];
  const cur = inbox.find((c) => c.threadId === m.threadId);
  const meta = state.meta[m.threadId];
  const next: Conversation = {
    threadId: m.threadId,
    otherId: cur?.otherId ?? meta?.otherId ?? '',
    lastAt: m.createdAt,
    preview: m.body.replace(/\s+/g, ' ').slice(0, 160),
    fromMe: m.senderId === me,
    unread: cur?.unread ?? 0,
    muted: cur?.muted ?? meta?.muted ?? false,
    canSend: cur?.canSend ?? meta?.canSend ?? true,
  };
  if (!next.otherId) return;
  put({ inbox: [next, ...inbox.filter((c) => c.threadId !== m.threadId)] });
};

export async function sendMessage(threadId: string, body: string): Promise<void> {
  const me = state.userId;
  const text = clip(body.trim(), LIMITS.chat);
  if (!me || !text) return;
  if (!supabase) {
    const m: DirectMessage = { id: `d-${Date.now()}`, threadId, senderId: me, body: text, createdAt: new Date().toISOString() };
    demoData(me).messages.push(m);
    putMessage(m);
    bump(m);
    return;
  }
  const { data, error } = await supabase
    .from('dm_messages')
    .insert({ thread_id: threadId, sender_id: me, body: text })
    .select('id, thread_id, sender_id, body, created_at')
    .single<MsgRow>();
  fail(error);
  const m = toMsg(data!);
  putMessage(m);
  bump(m);
}

/** Unsend one of your own messages. */
export async function unsendMessage(threadId: string, id: string): Promise<void> {
  const before = state.threads[threadId];
  dropMessage(threadId, id);
  if (!supabase) {
    if (demo) demo.messages = demo.messages.filter((x) => x.id !== id);
    if (state.userId) put({ inbox: demoInbox(state.userId) });
    return;
  }
  const { error } = await supabase.from('dm_messages').delete().eq('id', id);
  if (error) {
    put({ threads: { ...state.threads, [threadId]: before ?? [] } });
    fail(error);
  }
  void loadInbox(true);
}

/** Reading a conversation clears its unread count and its 🔔. */
export async function markThreadRead(threadId: string): Promise<void> {
  const inbox = state.inbox;
  if (inbox?.some((c) => c.threadId === threadId && c.unread)) put({ inbox: inbox.map((c) => (c.threadId === threadId ? { ...c, unread: 0 } : c)) });
  if (!supabase) {
    if (demo) demo.reads[threadId] = new Date().toISOString();
    return;
  }
  await supabase.rpc('dm_mark_read', { p_thread: threadId });
}

export async function setMuted(threadId: string, muted: boolean): Promise<void> {
  const patchMeta = (m: boolean) => {
    const meta = state.meta[threadId];
    put({
      meta: meta ? { ...state.meta, [threadId]: { ...meta, muted: m } } : state.meta,
      inbox: (state.inbox ?? []).map((c) => (c.threadId === threadId ? { ...c, muted: m } : c)),
    });
  };
  patchMeta(muted);
  if (!supabase) {
    if (demo?.meta[threadId]) demo.meta[threadId].muted = muted;
    return;
  }
  const { error } = await supabase.rpc('dm_set', { p_thread: threadId, p_muted: muted, p_clear: false });
  if (error) {
    patchMeta(!muted);
    fail(error);
  }
}

/** "Delete chat": clears it for you only. It comes back if a new message arrives. */
export async function clearConversation(threadId: string): Promise<void> {
  put({ inbox: (state.inbox ?? []).filter((c) => c.threadId !== threadId), threads: { ...state.threads, [threadId]: [] } });
  if (!supabase) {
    if (demo) demo.messages = demo.messages.filter((x) => x.threadId !== threadId);
    return;
  }
  fail((await supabase.rpc('dm_set', { p_thread: threadId, p_muted: null, p_clear: true })).error);
}

// ── Block and report (shared by messages, profiles and, later, other social features) ─────────────────────

export async function loadBlocks(): Promise<string[]> {
  if (!supabase) return state.blocked;
  const { data, error } = await supabase.rpc('my_blocks');
  if (error) return state.blocked;
  const ids = ((data ?? []) as { user_id: string }[]).map((r) => r.user_id);
  put({ blocked: ids });
  return ids;
}

/** Block (or unblock) someone. Blocking also ends your travel friendship and follows, and hides your chat. */
export async function setBlocked(userId: string, block: boolean): Promise<void> {
  if (supabase) fail((await supabase.rpc('block_user', { p_user: userId, p_block: block })).error);
  blockedLocally(userId, block);
  if (!block) void loadInbox(true);
}

/** Report a message or a person, and block them too if asked. */
export async function report(kind: 'message' | 'person', targetId: string, reason: ReportReason, note: string, block: boolean, userId: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('report_content', {
      p_kind: kind,
      p_target: targetId,
      p_reason: reason,
      p_note: clip(note.trim(), LIMITS.reportNote) || null,
      p_block: block,
    });
    fail(error);
  }
  // The server already blocked them (p_block); mirror it here.
  if (block) blockedLocally(userId, true);
}

function blockedLocally(userId: string, block: boolean) {
  put({
    blocked: block ? [...new Set([...state.blocked, userId])] : state.blocked.filter((x) => x !== userId),
    inbox: block ? (state.inbox ?? []).filter((c) => c.otherId !== userId) : state.inbox,
    meta: Object.fromEntries(
      Object.entries(state.meta).map(([k, m]) => [k, m.otherId === userId ? { ...m, blockedByMe: block, canSend: block ? false : m.canSend } : m]),
    ),
  });
}

// ── Hooks ───────────────────────────────────────────────────────────────────────────────────────────────

const REFRESH_MS = 3 * 60_000;

/**
 * Your conversations and the unread total, kept fresh: live while signed in (changes to your own dm_members
 * rows), plus on focus and every few minutes as a fallback. Pass your id; null when signed out.
 */
export function useInbox(userId?: string | null): { inbox: Conversation[] | null; unread: number; missingTable: boolean; blocked: string[] } {
  const s = useState_();
  useEffect(() => {
    if (!userId) return;
    if (state.userId !== userId) {
      loadedAt = 0;
      demo = null;
      put({ userId, inbox: null, missingTable: false, threads: {}, meta: {}, blocked: [] });
      void loadBlocks();
    }
    void loadInbox();
    // Only while the page is in front: a hidden tab catches up on focus below.
    const timer = setInterval(() => {
      if (Platform.OS !== 'web' || typeof document === 'undefined' || document.visibilityState !== 'hidden') void loadInbox(true);
    }, REFRESH_MS);
    const onFocus = () => void loadInbox();
    let off = () => {};
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
      off = () => window.removeEventListener('focus', onFocus);
    } else {
      const sub = AppState.addEventListener('change', (st) => st === 'active' && onFocus());
      off = () => sub.remove();
    }
    // A new message (or a read on another device) changes one of your dm_members rows.
    let pending: ReturnType<typeof setTimeout> | null = null;
    const changed = () => {
      if (pending) clearTimeout(pending);
      pending = setTimeout(() => void loadInbox(true), 400);
    };
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes.
    const stop = liveOr(
      `user:${userId}`,
      (c) => c.table === 'dm_members' && changed(),
      () =>
        watchChannel(`dm-inbox:${userId}`, (client) =>
          client
            .channel(`dm-inbox:${userId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'dm_members', filter: `user_id=eq.${userId}` }, changed)
            .subscribe(),
        ),
    );
    return () => {
      clearInterval(timer);
      off();
      stop();
      if (pending) clearTimeout(pending);
    };
  }, [userId]);
  const inbox = userId && s.userId === userId ? s.inbox : null;
  return {
    inbox,
    unread: (inbox ?? []).filter((c) => !c.muted).reduce((n, c) => n + c.unread, 0),
    missingTable: s.missingTable,
    blocked: s.blocked,
  };
}

/** One conversation's messages and header; new messages arrive live while it's open. */
export function useThread(threadId: string | undefined): { messages: DirectMessage[] | null; meta: ThreadMeta | null } {
  const s = useState_();
  useEffect(() => {
    if (!threadId || !supabase) return;
    const fresh = (row: MsgRow) => {
      const m = toMsg(row);
      putMessage(m);
      bump(m);
    };
    // By Broadcast once live-broadcast.sql has run (see live.ts); until then, Postgres Changes. The old
    // channel is named dm-old:<thread> so it never shares a name with the private dm:<thread> channel.
    return liveOr(
      `dm:${threadId}`,
      (c) => {
        if (c.table !== 'dm_messages') return;
        if (c.op === 'insert' && c.new) fresh(c.new as MsgRow);
        if (c.op === 'delete') c.ids?.forEach((id) => id && dropMessage(threadId, id));
      },
      () =>
        watchChannel(`dm-old:${threadId}`, (client) =>
          client
            .channel(`dm-old:${threadId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages', filter: `thread_id=eq.${threadId}` }, (p) => fresh(p.new as MsgRow))
            .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'dm_messages' }, (p) => {
              const id = p.old && 'id' in p.old ? String(p.old.id) : '';
              if (id) dropMessage(threadId, id);
            })
            .subscribe(),
        ),
    );
  }, [threadId]);
  return { messages: threadId ? (s.threads[threadId] ?? null) : null, meta: threadId ? (s.meta[threadId] ?? null) : null };
}

// ── Words ───────────────────────────────────────────────────────────────────────────────────────────────

/** "12:04", "Yesterday", "Tue", "Mar 4": when the last message came, for the inbox. */
export function inboxWhen(iso: string, clock: (iso: string) => string, now = new Date()): string {
  const d = new Date(iso);
  if (d.toDateString() === now.toDateString()) return clock(iso);
  if (new Date(now.getTime() - 86400_000).toDateString() === d.toDateString()) return 'Yesterday';
  if (now.getTime() - d.getTime() < 6 * 86400_000) return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
