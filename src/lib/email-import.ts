import { useCallback, useEffect, useState } from 'react';

import { addItem } from './api';
import { draftInput, type DraftItem } from './ai-trip';
import { loadAttachments } from './attachments';
import { setItemCost } from './budget';
import { clip, LIMITS } from './limits';
import type { NewItem } from './store';
import { supabase } from './supabase';
import type { PlanId } from './types';

/**
 * Plans from forwarded booking emails (api/email-in.ts, email-import.sql).
 *
 * Each trip has its own address, and plans@ files a booking into the trip whose dates fit. Only mail from a
 * planner's verified account email is read. What the AI finds waits here as an import until a planner adds
 * the plans (one tap, or Add all) or dismisses it. The email's files are already on the trip's Files tab
 * and move onto their plan when it's added.
 */
export const EMAIL_IN_DOMAIN = process.env.EXPO_PUBLIC_EMAIL_IN_DOMAIN || 'in.getmethere.travel';
export const PLANS_ADDRESS = `plans@${EMAIL_IN_DOMAIN}`;
/** Plans that include reading booking emails (keep in step with PAID in api/email-in.ts). */
export const EMAIL_IMPORT_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];

/** A plan the AI found in an email (api/email-in.ts EmailItem). */
export type EmailItem = DraftItem & {
  confirmation: string;
  airline: string;
  flightNumber: string;
  fromCode: string;
  toCode: string;
  price: string;
  currency: string;
  /** Stays: the last day to cancel for free (YYYY-MM-DD) or "nonrefundable"; missing/"" when not said. */
  cancelBy?: string;
  /** Attachment numbers in the email that belong to this plan. */
  files: number[];
  /** From a link (api/link-read.ts): a loose idea that doesn't name one place, kept as an idea when added. */
  keepIdea?: boolean;
};

export type ImportStatus = 'processing' | 'ready' | 'done' | 'dismissed' | 'not_travel' | 'no_credits' | 'needs_plan' | 'failed' | 'rejected';
/** idDocument: an uploaded file the AI saw was a passport or ID (api/file-read.ts); nothing was copied from it. */
export type ImportFile = { attachmentId: string; name: string; mimeType: string; number: number; idDocument?: boolean; renamedFrom?: string };

export type EmailImport = {
  id: string;
  /**
   * email: a forwarded email. file: a file on the trip read with AI (api/file-read.ts). link: places from a
   * shared link or screenshots (api/link-read.ts), added to Ideas; fromEmail then holds the link.
   */
  source: 'email' | 'file' | 'link';
  tripId: string | null;
  fromEmail: string;
  subject: string;
  status: ImportStatus;
  summary: string;
  items: EmailItem[];
  files: ImportFile[];
  /** Plans already added or skipped. */
  handled: number[];
  createdAt: string;
};

type Row = {
  id: string;
  email_id: string;
  trip_id: string | null;
  from_email: string;
  subject: string;
  status: ImportStatus;
  summary: string;
  items: EmailItem[] | null;
  files: ImportFile[] | null;
  handled: number[] | null;
  created_at: string;
};

const toImport = (r: Row): EmailImport => ({
  id: r.id,
  source: r.email_id?.startsWith('file:') ? 'file' : /^(link|shot):/.test(r.email_id ?? '') ? 'link' : 'email',
  tripId: r.trip_id,
  fromEmail: r.from_email,
  subject: r.subject,
  status: r.status,
  summary: r.summary,
  items: r.items ?? [],
  files: r.files ?? [],
  handled: r.handled ?? [],
  createdAt: r.created_at,
});

/** Plans in an import that still wait for a planner. */
export const pendingIndexes = (imp: EmailImport) => imp.items.map((_, n) => n).filter((n) => !imp.handled.includes(n));

/** A short URL-friendly name for the trip, used in front of the address so people can tell addresses apart. */
export function addressName(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
    .replace(/-+$/g, '');
  return slug || 'trip';
}

/** The trip's own address (made the first time). reset = a new address; the old one stops working. */
export async function tripInboxAddress(tripId: string, title: string, reset = false): Promise<string> {
  if (!supabase) throw new Error('Email import needs the live site.');
  const { data, error } = await supabase.rpc('trip_inbox_token', { p_trip: tripId, p_reset: reset });
  if (error) throw new Error(/function .* does not exist|could not find the function/i.test(error.message) ? 'Email import isn’t set up yet: run email-import.sql in Supabase.' : error.message);
  return `${addressName(title)}-${data as string}@${EMAIL_IN_DOMAIN}`;
}

/** The trip's imports, newest first: the last 30 days, without dismissed ones. Empty before the SQL has run. */
export async function loadImports(tripId: string): Promise<EmailImport[]> {
  if (!supabase) return [];
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data, error } = await supabase
    .from('email_imports')
    .select('id,email_id,trip_id,from_email,subject,status,summary,items,files,handled,created_at')
    .eq('trip_id', tripId)
    .neq('status', 'dismissed')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error || !data) return [];
  return (data as Row[]).map(toImport);
}

/** The trip's imports, refreshed every 30 seconds while the trip is open (only for planners). */
export function useEmailImports(tripId: string, enabled: boolean) {
  const [imports, setImports] = useState<EmailImport[]>([]);
  const reload = useCallback(async () => {
    if (enabled) setImports(await loadImports(tripId));
  }, [tripId, enabled]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () => loadImports(tripId).then((list) => live && setImports(list));
    void load();
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void load();
    }, 30_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [enabled, tripId]);
  // Something being read right now: check again every few seconds until it's done.
  const busy = imports.some((i) => i.status === 'processing');
  useEffect(() => {
    if (!enabled || !busy) return;
    const timer = setTimeout(() => void loadImports(tripId).then(setImports), 4000);
    return () => clearTimeout(timer);
  }, [enabled, busy, imports, tripId]);
  return { imports, reload, setImports };
}

// ---------- Reading uploaded files with AI (api/file-read.ts) ----------

/** Why a file read didn't happen: needsPlan (Free/Traveller), noCredits, or anything else. */
export class FileReadError extends Error {
  constructor(message: string, readonly reason: 'needsPlan' | 'noCredits' | 'other' = 'other') {
    super(message);
  }
}

/** The import a file was read into (newest), if any. */
export const importForFile = (imports: EmailImport[], attachmentId: string) =>
  imports.find((i) => i.source === 'file' && i.files.some((f) => f.attachmentId === attachmentId));

/** Reads one of the trip's files with AI. Plans it finds wait as an import (the same card as emails). */
export async function readFileWithAi(attachmentId: string): Promise<{ importId: string; status: ImportStatus; plans?: number; idDocument?: boolean; renamed?: string | null }> {
  if (!supabase) throw new FileReadError('Reading files with AI needs the live site.');
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/file-read', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ attachmentId }),
    });
  } catch {
    throw new FileReadError('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; needsPlan?: boolean; noCredits?: boolean; importId?: string; status?: ImportStatus; plans?: number; idDocument?: boolean; renamed?: string | null };
  if (!res.ok || !body.importId) {
    throw new FileReadError(body.error ?? 'Something went wrong reading that file.', body.needsPlan ? 'needsPlan' : body.noCredits ? 'noCredits' : 'other');
  }
  return { importId: body.importId, status: body.status ?? 'ready', plans: body.plans, idDocument: body.idDocument, renamed: body.renamed };
}

/**
 * "Read new uploads with AI" for a trip: the trips this traveller switched it on for, kept on their account
 * (Supabase auth user_metadata, so no table is needed and it follows them between devices). Off by default.
 */
const AUTO_KEY = 'auto_read_trips';
let autoTrips: string[] | null = null;

export async function loadAutoRead(): Promise<string[]> {
  if (autoTrips) return autoTrips;
  if (!supabase) return (autoTrips = []);
  const user = (await supabase.auth.getSession()).data.session?.user;
  const list = user?.user_metadata?.[AUTO_KEY];
  autoTrips = Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  return autoTrips;
}

export async function setAutoRead(tripId: string, on: boolean): Promise<void> {
  const now = await loadAutoRead();
  const next = on ? [tripId, ...now.filter((t) => t !== tripId)].slice(0, 200) : now.filter((t) => t !== tripId);
  autoTrips = next;
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ data: { [AUTO_KEY]: next } });
  if (error) {
    autoTrips = now;
    throw new Error(error.message);
  }
}

/** One plan from an email in the shape addItem takes, with the booking details the form shows. */
export function emailItemInput(e: EmailItem): NewItem {
  const base = draftInput(e);
  const ok = (s: string | undefined, max: number) => (s && s.trim() ? clip(s.trim(), max) : undefined);
  const code = (s: string | undefined) => (s && /^[A-Za-z]{3}$/.test(s.trim()) ? s.trim().toUpperCase() : undefined);
  const details = {
    ...base.details,
    confirmation: ok(e.confirmation, LIMITS.confirmation),
    airline: e.category === 'travel' ? ok(e.airline, LIMITS.itemPlace) : undefined,
    flightNumber: e.subtype === 'flight' ? ok(e.flightNumber, LIMITS.flightNumber) : undefined,
    fromCode: e.subtype === 'flight' ? code(e.fromCode) : undefined,
    toCode: e.subtype === 'flight' ? code(e.toCode) : undefined,
    // Stays: free cancellation (price watch watches a stay's rate until then) or non-refundable.
    freeCancelUntil: e.category === 'stay' && /^\d{4}-\d{2}-\d{2}$/.test(e.cancelBy ?? '') ? e.cancelBy : undefined,
    nonRefundable: e.category === 'stay' && /non.?refundable/i.test(e.cancelBy ?? '') ? true : undefined,
    // A booked plan is never a loose idea, even without a day. A loose idea from a link ("Try street tacos") is.
    idea: e.keepIdea ? true : undefined,
  };
  return { ...base, details: Object.fromEntries(Object.entries(details).filter(([, v]) => v !== undefined)) as NewItem['details'] };
}

/** The price in an email plan, when it has one. */
export function emailItemCost(e: EmailItem): { amount: number; currency: string } | null {
  const amount = Number(String(e.price ?? '').replace(/[^0-9.]/g, ''));
  const currency = (e.currency ?? '').trim().toUpperCase();
  return amount > 0 && /^[A-Z]{3}$/.test(currency) ? { amount, currency } : null;
}

async function markHandled(imp: EmailImport, handled: number[]) {
  const done = imp.items.every((_, n) => handled.includes(n));
  if (supabase) {
    await supabase
      .from('email_imports')
      .update({ handled, status: done ? 'done' : imp.status, updated_at: new Date().toISOString() })
      .eq('id', imp.id);
  }
  return { ...imp, handled, status: done ? ('done' as const) : imp.status };
}

/**
 * Adds plans from an import to its trip, with their prices and files. Returns the import as it now stands.
 * Plans another planner added meanwhile are skipped.
 */
export async function addFromImport(imp: EmailImport, indexes: number[]): Promise<EmailImport> {
  if (!imp.tripId) throw new Error('This email isn’t on a trip.');
  const tripId = imp.tripId;
  // Someone else may have added some already.
  let current = imp;
  if (supabase) {
    const { data } = await supabase.from('email_imports').select('handled').eq('id', imp.id).maybeSingle();
    if (data) current = { ...imp, handled: (data as { handled: number[] | null }).handled ?? [] };
  }
  const todo = indexes.filter((n) => imp.items[n] && !current.handled.includes(n));
  const handled = [...current.handled];
  let filesMoved = false;
  for (const n of todo) {
    const e = imp.items[n];
    const itemId = await addItem(tripId, emailItemInput(e));
    handled.push(n);
    const cost = emailItemCost(e);
    if (cost) await setItemCost(tripId, itemId, { ...cost, perPerson: false }).catch(() => undefined);
    // Its ticket or confirmation moves from the trip's files onto the plan.
    const ids = imp.files.filter((f) => (e.files ?? []).includes(f.number)).map((f) => f.attachmentId);
    if (ids.length && supabase) {
      const { error } = await supabase.from('item_attachments').update({ item_id: itemId }).in('id', ids).is('item_id', null);
      if (!error) filesMoved = true;
    }
  }
  if (filesMoved) void loadAttachments(tripId);
  return markHandled(current, handled);
}

/** Skips one plan (it won't be offered again). */
export async function skipFromImport(imp: EmailImport, n: number): Promise<EmailImport> {
  return markHandled(imp, [...new Set([...imp.handled, n])]);
}

/** "Something wrong?": what the AI got wrong, for Admin → Reliability (reliability.sql). */
export async function reportImportProblem(id: string, note: string): Promise<void> {
  if (!supabase) throw new Error('Reporting needs the live site.');
  const { error } = await supabase.rpc('report_import_problem', { p_import: id, p_note: clip(note.trim(), 500) });
  if (error) throw new Error(error.message);
}

/** Hides an import. Its files stay on the trip. */
export async function dismissImport(imp: EmailImport) {
  if (supabase) await supabase.from('email_imports').update({ status: 'dismissed', updated_at: new Date().toISOString() }).eq('id', imp.id);
}

// ---------- Extra addresses people forward from (sender-emails.sql, api/sender-email.ts) ----------

/** An extra address the traveller forwards bookings from. Pending until they type the emailed code. */
export type SenderEmail = { id: string; email: string; verified: boolean };
export const MAX_SENDER_EMAILS = 2;

/** The traveller's extra addresses. Empty before the SQL has run or in demo mode. */
export async function loadSenderEmails(): Promise<SenderEmail[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('account_emails').select('id,email,verified_at').order('created_at');
  if (error || !data) return [];
  return (data as { id: string; email: string; verified_at: string | null }[]).map((r) => ({ id: r.id, email: r.email, verified: !!r.verified_at }));
}

/** Emails a 6-digit code to the address (and adds it as pending). */
export async function sendSenderCode(email: string) {
  if (!supabase) throw new Error('Extra emails need the live site.');
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/sender-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new Error('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(body.error ?? 'Couldn’t send the code.');
}

/** Confirms an address with the code from the email. False when the code is wrong. */
export async function verifySenderEmail(email: string, code: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('account_email_verify', { p_email: email, p_code: code });
  if (error) throw new Error(error.message);
  return data === true;
}

export async function removeSenderEmail(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from('account_emails').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
