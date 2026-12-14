import { useIsAdmin } from './admin';
import { selectCurrentUser, useStore } from './store';
import { POINTS_PLANS } from './plans';

/**
 * What each plan unlocks beyond Free, in one place (the pricing page's COMPARE table says the same).
 * - Inviting people to a trip: any paid plan. One paid planner on a trip is enough; anyone can accept.
 *   Enforced by trip_members / friend_invites triggers in paid-invites.sql.
 * - Points tools (wallet, award deals, calculators): Explorer and Planner. The data behind them costs money.
 *   Program guides and how-to articles stay free.
 */
export { canInviteOnPlan, INVITE_PLANS, POINTS_PLANS } from './plans';

/** Can the signed-in person use the points tools? null while we check if they're an admin (admins always can). */
export function usePointsAccess(): boolean | null {
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  if (user && POINTS_PLANS.includes(user.plan)) return true;
  if (!user) return false;
  return admin;
}
