/// <reference types="node" />
/**
 * The points watch (Jetsetter and Professional: POINTS_WATCH_PLANS).
 *
 *   GET /api/points-watch     Vercel Cron, once a day (vercel.json, CRON_SECRET).
 *
 * Three kinds of 🔔 notification ('points_watch', in the "Points and miles" category), emailed and pushed by the
 * 10-minute run in api/email.ts:
 *
 * - Transfer bonuses: each live bonus in transfer-bonuses.ts, to people whose Wallet earns that bank's points
 *   (or who have no bank cards in their Wallet yet, so they still hear about them). Once per bonus.
 * - Card offers: offers in card-offers.ts that went up at the last weekly check (`was`), for cards not in their
 *   Wallet. Once per card and offer.
 * - Points expiry: Wallet balances with an expiry month, 90 and 30 days before the month ends. Once each.
 *
 * All from data we already keep (the weekly-slot refresh and people's own Wallets), so it costs nothing per run.
 * Notifications dedupe on (user, dedupe_key), so running twice sends nothing new.
 *
 * Env: SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET. Needs notifications.sql and plan-reshuffle.sql.
 */
import { cardGuide, cardGuideHref, cardName } from '../src/lib/card-guides';
import { currentOffer, CARD_OFFERS } from '../src/lib/card-offers';
import { POINTS_WATCH_PLANS } from '../src/lib/plans';
import { BANK_SHORT } from '../src/lib/rewards-overviews';
import { partnerOf } from '../src/lib/rewards';
import { daysLeft, liveBonuses, type TransferBonus } from '../src/lib/transfer-bonuses';
import { BANK_CURRENCIES, cardById, cleanWallet, pointsName, unitOf, type Wallet } from '../src/lib/wallet';
import { reply, serviceMe, type Me } from './_ai';
import { sdb } from './_email';

type Note = { user_id: string; kind: 'points_watch'; title: string; body: string; href: string; dedupe_key: string; data: Record<string, unknown> };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Last day of a "YYYY-MM" month, as a time. */
const monthEnd = (ym: string) => Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0, 23, 59);

/** The bank currencies this Wallet earns (its cards, or a balance from a statement). */
const banksOf = (w: Wallet) =>
  BANK_CURRENCIES.filter((c) => c.cards.some((id) => w.cards.includes(id)) || w.points.some((b) => b.id === c.id)).map((c) => c.id as string);

export function bonusNote(user: string, b: TransferBonus, now = Date.now()): Note {
  const to = partnerOf(b.to).name;
  const left = daysLeft(b, now);
  return {
    user_id: user,
    kind: 'points_watch',
    title: `${b.bonus}% bonus: ${BANK_SHORT[b.from]} → ${to}`.slice(0, 200),
    body: `${left === 0 ? 'Last day to transfer' : `${left} day${left === 1 ? '' : 's'} left`}${b.usual ? `. Usually ${b.usual}` : ''}. ${b.note ?? ''}`.trim().slice(0, 600),
    href: '/rewards/bonuses',
    dedupe_key: `bonus:${b.from}:${b.to}:${b.ends}`.slice(0, 200),
    data: { what: 'bonus', from: b.from, to: b.to, bonus: b.bonus, ends: b.ends },
  };
}

/** Notes for one person. */
export function notesFor(user: string, w: Wallet, now = Date.now()): Note[] {
  const out: Note[] = [];
  // Transfer bonuses for the points they earn (everyone, if their Wallet has no bank cards yet).
  const banks = banksOf(w);
  for (const b of liveBonuses(now)) if (!banks.length || banks.includes(b.from)) out.push(bonusNote(user, b, now));

  // Card offers that went up, for cards they don't hold.
  for (const id of Object.keys(CARD_OFFERS)) {
    const o = currentOffer(id, now);
    if (!o?.was || w.cards.includes(id)) continue;
    const g = cardGuide(id);
    const card = cardById(id);
    if (!g || !card) continue;
    out.push({
      user_id: user,
      kind: 'points_watch',
      title: `${cardName(card)}: ${o.upTo ? 'up to ' : ''}${o.bonus}`.slice(0, 200),
      body: `Up from ${o.was}, ${o.spend}.${o.ends ? ` Ends ${o.ends}.` : ''}`.slice(0, 600),
      href: cardGuideHref(id),
      dedupe_key: `offer:${id}:${o.bonus}`.slice(0, 200),
      data: { what: 'offer', card: id },
    });
  }

  // Points that expire: 90 and 30 days before the end of the month they go.
  for (const p of w.points) {
    if (!p.expires || !p.balance) continue;
    const days = Math.ceil((monthEnd(p.expires) - now) / 864e5);
    if (days < 0 || days > 90) continue;
    const stage = days <= 30 ? 30 : 90;
    const name = pointsName(p.id);
    out.push({
      user_id: user,
      kind: 'points_watch',
      title: `${p.balance.toLocaleString('en-US')} ${name} ${unitOf(p.id)} expire in ${days} day${days === 1 ? '' : 's'}`.slice(0, 200),
      body: `They go at the end of ${MONTHS[Number(p.expires.slice(5, 7)) - 1]}. Earning or using any ${unitOf(p.id)} usually resets the clock.`.slice(0, 600),
      href: '/wallet',
      dedupe_key: `expiry:${p.id}:${p.expires}:${stage}`,
      data: { what: 'expiry', program: p.id, expires: p.expires },
    });
  }
  return out;
}

export async function runAll(svc: Me, now = Date.now()) {
  const people = (await sdb<{ id: string }[]>(svc, `profiles?select=id&plan=in.(${POINTS_WATCH_PLANS.join(',')})&limit=10000`)) ?? [];
  let notes = 0;
  let made = 0;
  for (let i = 0; i < people.length; i += 150) {
    const ids = people.slice(i, i + 150).map((p) => p.id);
    const wallets = (await sdb<{ user_id: string; cards: string[]; programs: unknown; memberships: string[]; points: unknown }[]>(svc, `traveller_wallets?select=user_id,cards,programs,memberships,points&user_id=in.(${ids.join(',')})`)) ?? [];
    const byUser = new Map(wallets.map((w) => [w.user_id, cleanWallet(w as unknown as Partial<Wallet>)]));
    const batch = ids.flatMap((id) => notesFor(id, byUser.get(id) ?? cleanWallet(null), now));
    notes += batch.length;
    for (let j = 0; j < batch.length; j += 500) {
      const res = await sdb<{ id: string }[]>(svc, 'notifications?on_conflict=user_id,dedupe_key', { method: 'POST', body: batch.slice(j, j + 500), prefer: 'resolution=ignore-duplicates,return=representation' });
      made += res?.length ?? 0;
    }
  }
  return { people: people.length, notes, made };
}

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCron(request)) return reply({ error: 'Not allowed.' }, 401);
  const svc = serviceMe();
  if (!svc) return reply({ error: 'Not set up.' }, 503);
  return reply(await runAll(svc));
}
