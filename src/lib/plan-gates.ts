import { useIsAdmin } from './admin';
import { selectCurrentUser, useStore } from './store';
import { ALERT_PLANS, alertPlans, DEAL_ALERT_LIMIT, MAX_ALERTS, POINTS_PLANS } from './plans';

/**
 * What each plan unlocks beyond Free, in one place (the pricing page's COMPARE table says the same).
 * - People on one trip (you included): Traveller 10, Explorer 20, Jetsetter 50, Professional no limit (PEOPLE_CAP),
 *   by the best plan among the trip's planners. Enforced by trip-people-cap.sql triggers; joining stays free.
 * - Inviting people to a trip: any paid plan. One paid planner on a trip is enough; anyone can accept.
 *   Enforced by trip_members / friend_invites triggers in paid-invites.sql.
 * - Group budgeting (Per person, who paid, settle up, guests with someone other than the owner): the same
 *   rule as invites (trip_can_invite). Enforced by triggers in paid-group-budget.sql; prices, the total and
 *   your own share stay free.
 * - Group polls (making options with Add an option / Compare with…): the same rule as invites, checked in the
 *   trip page (canMakeOptions). Voting and picking are free; Professional planners always can.
 * - Points tools (award deals, calculators): Explorer and up. The data behind them costs money.
 *   The Wallet (typed-in cards, status and balances), program guides and how-to articles stay free.
 * - Reading booking emails and uploaded files with AI: Explorer and up (EMAIL_IMPORT_PLANS, enforced in api/email-in.ts
 *   and api/file-read.ts).
 * - Wallet balances from forwarded statement emails: Explorer and up (STATEMENT_PLANS, enforced in api/email-in.ts).
 */
export { ALERT_PLANS, canInviteOnPlan, INVITE_PLANS, POINTS_PLANS, STATEMENT_PLANS } from './plans';

/** Can the signed-in person use the points tools? null while we check if they're an admin (admins always can). */
export function usePointsAccess(): boolean | null {
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  if (user && POINTS_PLANS.includes(user.plan)) return true;
  if (!user) return false;
  return admin;
}

/**
 * Can the signed-in person save alerts? Deal (cash fare) alerts: Explorer and up. Points seat alerts: Jetsetter
 * and Professional. With no kind: any alerts at all. null while we check for admin.
 */
/** How many fare deal alerts the signed-in person may keep (admins: MAX_ALERTS). */
export function useDealAlertLimit(): number {
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  if (!user) return 0;
  return admin ? MAX_ALERTS : (DEAL_ALERT_LIMIT[user.plan] ?? 1);
}

export function useAlertsAccess(kind?: 'points' | 'cash'): boolean | null {
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  if (user && (kind ? alertPlans(kind) : ALERT_PLANS).includes(user.plan)) return true;
  if (!user) return false;
  return admin;
}
