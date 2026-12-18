/**
 * Monthly allowances for paid lookups (flight number lookups, live flight searches): each plan gets some free a
 * month, then each use costs Travel credits, then the app falls back. usage_allow() in usage-allowance.sql counts;
 * the numbers are MONTHLY_ALLOWANCE / USE_CREDITS in src/lib/plans.ts.
 */
import { allowanceFor, USE_CREDITS, type MeteredUse } from '../src/lib/plans';
import { rpc, serviceMe, type Me } from './_ai';

export type UseCheck = {
  ok: boolean;
  /**
   * free = inside the allowance, credits = paid with Travel credits, none = neither left, unchecked = SQL not run yet.
   * confirm = email not confirmed yet, suspended = account suspended, paused = the day's free-use budget is spent
   * (free-credit-guard.sql).
   */
  via: 'free' | 'credits' | 'admin' | 'none' | 'unchecked' | 'confirm' | 'suspended' | 'paused';
  freeLeft?: number;
  creditsLeft?: number;
  /** The plan's monthly allowance and what one use costs past it, for the message. */
  allowance: number;
  credits: number;
};

export async function allowUse(me: Me, use: MeteredUse, note: string): Promise<UseCheck> {
  const allowance = allowanceFor(use, me.plan);
  const credits = USE_CREDITS[use];
  const sv = serviceMe();
  if (!sv) return { ok: true, via: 'unchecked', allowance, credits };
  const r = await rpc<{ ok: boolean; via: UseCheck['via']; free_left?: number; credits_left?: number }>(sv, 'usage_allow', {
    p_user: me.id,
    p_kind: use,
    p_free: allowance,
    p_cost: credits,
    p_note: note.slice(0, 200),
  });
  // Before usage-allowance.sql has run the call fails: don't block anyone (the hourly limits still apply).
  if (!r) return { ok: true, via: 'unchecked', allowance, credits };
  return { ok: r.ok, via: r.via, freeLeft: r.free_left, creditsLeft: r.credits_left, allowance, credits };
}

/** The error an endpoint answers with when a use isn't allowed (the app words each one). */
export function deniedError(use: UseCheck): 'allowance-used' | 'confirm-email' | 'free-paused' {
  if (use.via === 'confirm' || use.via === 'suspended') return 'confirm-email';
  if (use.via === 'paused') return 'free-paused';
  return 'allowance-used';
}
