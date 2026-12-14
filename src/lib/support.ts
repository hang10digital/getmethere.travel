/**
 * Help & support requests (supabase/migrations/20261213100000_support.sql).
 * Reads go through row-level security (your own tickets, or every ticket for admins); every write is a
 * database function. People without an account follow their request through a private link (?key=).
 * Email isn't sent yet: each message is queued in the support_outbox view for a mailer (GoHighLevel) later.
 */
import { useEffect, useState } from 'react';

import { clip, LIMITS } from './limits';
import { PRIORITY_SUPPORT_PLANS } from './plans';
import { supabase } from './supabase';

export type SupportTopic = 'question' | 'problem' | 'account' | 'feedback' | 'other';
export type SupportStatus = 'open' | 'answered' | 'closed';

export const TOPICS: { value: SupportTopic; label: string }[] = [
  { value: 'question', label: 'A question' },
  { value: 'problem', label: 'Something isn’t working' },
  { value: 'account', label: 'My account or plan' },
  { value: 'feedback', label: 'An idea or feedback' },
  { value: 'other', label: 'Something else' },
];
export const topicLabel = (t: SupportTopic) =>
  ({ question: 'Question', problem: 'Problem', account: 'Account', feedback: 'Feedback', other: 'Other' })[t] ?? 'Other';

export type SupportTicket = {
  id: string;
  number: number;
  user_id: string | null;
  name: string;
  email: string;
  topic: SupportTopic;
  subject: string;
  status: SupportStatus;
  page: string | null;
  last_message_at: string;
  last_from_admin: boolean;
  user_seen_at: string | null;
  admin_seen_at: string | null;
  created_at: string;
  /** Admin list only: from someone on a plan with priority support (PRIORITY_SUPPORT_PLANS). */
  priority?: boolean;
};

export type SupportMessage = { id: string; ticket_id: string; from_admin: boolean; body: string; created_at: string };

const TICKET_COLUMNS =
  'id, number, user_id, name, email, topic, subject, status, page, last_message_at, last_from_admin, user_seen_at, admin_seen_at, created_at';

function db() {
  if (!supabase) throw new Error('Support requests need the live database.');
  return supabase;
}

function fail(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (error.code === 'PGRST202' || error.code === '42P01' || error.message.includes('Could not find')) {
    throw new Error('Support isn’t set up yet. Run support.sql in the Supabase SQL Editor.');
  }
  throw new Error(error.message);
}

/** Has the other side written since this person last looked? */
export const unreadForUser = (t: SupportTicket) => t.last_from_admin && (!t.user_seen_at || t.user_seen_at < t.last_message_at);
export const unreadForAdmin = (t: SupportTicket) => !t.last_from_admin && (!t.admin_seen_at || t.admin_seen_at < t.last_message_at);

export async function createTicket(input: {
  name: string;
  email: string;
  topic: SupportTopic;
  subject: string;
  body: string;
  page?: string;
  website?: string;
}): Promise<{ id: string | null; number: number; access_key: string | null }> {
  const { data, error } = await db().rpc('create_support_ticket', {
    p_name: clip(input.name.trim(), LIMITS.name),
    p_email: clip(input.email.trim(), LIMITS.email),
    p_topic: input.topic,
    p_subject: clip(input.subject.trim(), LIMITS.supportSubject),
    p_body: clip(input.body.trim(), LIMITS.supportMessage),
    p_page: input.page ?? null,
    p_website: input.website ?? null,
  });
  fail(error);
  return data;
}

/** Your own requests, newest activity first. */
export async function myTickets(userId: string): Promise<SupportTicket[]> {
  const { data, error } = await db().from('support_tickets').select(TICKET_COLUMNS).eq('user_id', userId).order('last_message_at', { ascending: false });
  fail(error);
  return (data ?? []) as SupportTicket[];
}

/** One request and its messages: yours or (for admins) anyone's, or through a private link. */
export async function loadTicket(id: string, key?: string): Promise<{ ticket: SupportTicket; messages: SupportMessage[] } | null> {
  if (key) {
    const { data, error } = await db().rpc('support_ticket_by_key', { p_ticket: id, p_key: key });
    fail(error);
    return data ?? null;
  }
  const [t, m] = await Promise.all([
    db().from('support_tickets').select(TICKET_COLUMNS).eq('id', id).maybeSingle(),
    db().from('support_messages').select('id, ticket_id, from_admin, body, created_at').eq('ticket_id', id).order('created_at'),
  ]);
  fail(t.error);
  fail(m.error);
  if (!t.data) return null;
  void db().rpc('mark_support_seen', { p_ticket: id });
  return { ticket: t.data as SupportTicket, messages: (m.data ?? []) as SupportMessage[] };
}

export async function replyTicket(id: string, body: string, key?: string) {
  const { error } = await db().rpc('reply_support_ticket', { p_ticket: id, p_body: clip(body.trim(), LIMITS.supportMessage), p_key: key ?? null });
  fail(error);
}

export async function setTicketStatus(id: string, status: SupportStatus, key?: string) {
  const { error } = await db().rpc('set_support_status', { p_ticket: id, p_status: status, p_key: key ?? null });
  fail(error);
}

// ---------- Admin ----------

export type TicketFilter = 'open' | 'answered' | 'closed' | 'all';

export async function adminTickets(filter: TicketFilter, search = ''): Promise<SupportTicket[]> {
  let q = db().from('support_tickets').select(TICKET_COLUMNS).order('last_message_at', { ascending: false }).limit(200);
  if (filter !== 'all') q = q.eq('status', filter);
  const s = search.trim().replace(/[%,()]/g, ' ');
  if (s) q = /^#?\d+$/.test(s) ? q.eq('number', Number(s.replace('#', ''))) : q.or(`subject.ilike.%${s}%,name.ilike.%${s}%,email.ilike.%${s}%`);
  const { data, error } = await q;
  fail(error);
  const tickets = (data ?? []) as SupportTicket[];
  // Priority support: tickets from Jetsetter and Professional members are marked and go first.
  const ids = [...new Set(tickets.map((t) => t.user_id).filter((id): id is string => !!id))];
  if (ids.length) {
    const { data: people } = await db().from('profiles').select('id, plan').in('id', ids);
    const priority = new Set((people ?? []).filter((p) => PRIORITY_SUPPORT_PLANS.includes(p.plan)).map((p) => p.id as string));
    for (const t of tickets) t.priority = !!t.user_id && priority.has(t.user_id);
  }
  // A stable sort keeps newest-first inside each group.
  return tickets.sort((a, b) => Number(!!b.priority) - Number(!!a.priority));
}

export async function deleteTicket(id: string) {
  const { error } = await db().rpc('admin_delete_support_ticket', { p_ticket: id });
  fail(error);
}

/** How many requests are waiting on a reply, for the Admin → Support tab. null until known. */
export function useOpenTicketCount(enabled: boolean): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled || !supabase) return;
    let live = true;
    supabase
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
      .then(({ count: n, error }) => live && !error && setCount(n ?? 0));
    return () => {
      live = false;
    };
  }, [enabled]);
  return count;
}

/** How many of your requests have a reply you haven't read. */
export function useUnreadReplies(userId: string | undefined): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!userId || !supabase) return;
    let live = true;
    myTickets(userId).then(
      (ts) => live && setCount(ts.filter(unreadForUser).length),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [userId]);
  return userId ? count : 0;
}
