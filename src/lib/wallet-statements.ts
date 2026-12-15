import { EMAIL_IN_DOMAIN } from './email-import';
import { supabase } from './supabase';

/**
 * Wallet balances from forwarded statement emails (api/email-in.ts, points-statements SQL).
 *
 * Each traveller has a private Wallet address (points-<token>@in.getmethere.travel) that a mail filter
 * forwards statements to. What came in shows on the Wallet as short notes: balances updated, Gmail's
 * confirmation code, and emails we couldn't use. The emails themselves are never kept.
 */

const missing = (m: string) => /function .* does not exist|could not find the function|schema cache/i.test(m);
const NOT_SET_UP = 'Statement emails aren’t set up yet: run points-statements.sql in Supabase.';

/** Your Wallet address (made the first time). reset = a new address; the old one stops working. */
export async function walletInboxAddress(reset = false): Promise<string> {
  if (!supabase) return `points-${reset ? '7c41d09e2b5a' : '3f9a1c2b7d4e'}@${EMAIL_IN_DOMAIN}`; // demo mode
  const { data, error } = await supabase.rpc('wallet_inbox_token', { p_reset: reset });
  if (error) throw new Error(missing(error.message) ? NOT_SET_UP : error.message);
  return `points-${data as string}@${EMAIL_IN_DOMAIN}`;
}

export type StatementNote = { kind: 'statement'; program: string; name: string; balance: number | null; tier: string; expires: string; asOf: string };
export type GmailNote = { kind: 'gmail'; code: string; link: string; account: string };

/** One email that came in for the Wallet. */
export type WalletEmail = {
  id: string;
  fromEmail: string;
  subject: string;
  status: 'processing' | 'done' | 'not_travel' | 'no_credits' | 'needs_plan' | 'failed' | 'rejected';
  summary: string;
  statements: StatementNote[];
  gmail: GmailNote | null;
  createdAt: string;
};

type Row = { id: string; from_email: string; subject: string; status: WalletEmail['status']; summary: string; items: { kind?: string }[] | null; created_at: string };

/** The last 60 days of Wallet emails, newest first. Empty before the SQL has run or when signed out. */
export async function loadWalletEmails(): Promise<WalletEmail[]> {
  if (!supabase) return DEMO_EMAILS;
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const { data, error } = await supabase
    .from('email_imports')
    .select('id,from_email,subject,status,summary,items,created_at')
    .is('trip_id', null)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error || !data) return [];
  return (data as Row[])
    .filter((r) => ['statement', 'gmail', 'wallet'].includes(r.items?.[0]?.kind ?? ''))
    // Gmail's confirmation code only matters for a day.
    .filter((r) => r.items?.[0]?.kind !== 'gmail' || Date.now() - new Date(r.created_at).getTime() < 864e5)
    .slice(0, 8)
    .map((r) => {
      const items = r.items ?? [];
      return {
        id: r.id,
        fromEmail: r.from_email,
        subject: r.subject,
        status: r.status,
        summary: r.summary,
        statements: items.filter((i): i is StatementNote => i.kind === 'statement'),
        gmail: (items.find((i) => i.kind === 'gmail') as GmailNote | undefined) ?? null,
        createdAt: r.created_at,
      };
    });
}

/** Travel credits owed from reading emails past zero (they come off the next credits). 0 before the SQL has run. */
export async function creditsOwed(): Promise<number> {
  if (!supabase) return 0;
  const { data, error } = await supabase.rpc('ai_credits_owed');
  return error ? 0 : Number(data) || 0;
}

/** Demo mode: what a few weeks of statements look like. */
const DEMO_EMAILS: WalletEmail[] = [
  {
    id: 'demo-1',
    fromEmail: 'mileageplus@news.united.com',
    subject: 'Your MileagePlus statement',
    status: 'done',
    summary: 'United MileagePlus 182,400 Premier Gold',
    statements: [{ kind: 'statement', program: 'united', name: 'United MileagePlus', balance: 182400, tier: 'Premier Gold', expires: '', asOf: '2026-12-12' }],
    gmail: null,
    createdAt: '2026-12-12T14:05:00Z',
  },
  {
    id: 'demo-2',
    fromEmail: 'marriottbonvoy@email-marriott.com',
    subject: 'Your Marriott Bonvoy account summary',
    status: 'done',
    summary: 'Marriott Bonvoy 96,250 Gold Elite',
    statements: [{ kind: 'statement', program: 'marriott', name: 'Marriott Bonvoy', balance: 96250, tier: 'Gold Elite', expires: '', asOf: '2026-12-03' }],
    gmail: null,
    createdAt: '2026-12-03T09:12:00Z',
  },
  { id: 'demo-3', fromEmail: 'deals@news.united.com', subject: 'Fly to Hawaii for less', status: 'not_travel', summary: '', statements: [], gmail: null, createdAt: '2026-11-28T17:40:00Z' },
];
