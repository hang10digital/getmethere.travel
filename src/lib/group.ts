/**
 * Trips with friends: who is on a trip, what they can do, and whether they're coming.
 *
 * The owner always plans and is going. Everyone else is a member with a role (planner edits, viewer only
 * looks) and an RSVP. People who join through the invite link are going planners; people someone adds
 * by name or email start as invited and answer Going, Maybe or Can't make it.
 */
import type { Rsvp, Trip, TripMember, TripRole } from './types';

/** Every member with their role and RSVP; older trips without details count as planners who are going. */
export function membersOf(trip: Pick<Trip, 'memberIds' | 'members'>): TripMember[] {
  const known = new Map((trip.members ?? []).map((m) => [m.userId, m]));
  return trip.memberIds.map((id) => known.get(id) ?? { userId: id, role: 'planner', rsvp: 'going' });
}

export function memberOf(trip: Pick<Trip, 'memberIds' | 'members'>, userId: string | null | undefined): TripMember | undefined {
  if (!userId) return;
  return membersOf(trip).find((m) => m.userId === userId);
}

/** Planners can change the trip. */
export function isPlannerOf(trip: Pick<Trip, 'ownerId' | 'memberIds' | 'members'>, userId: string | null | undefined): boolean {
  if (!userId) return false;
  if (trip.ownerId === userId) return true;
  return memberOf(trip, userId)?.role === 'planner';
}

/** Owner or any member: can see the trip even when it's private. */
export function isOnTrip(trip: Pick<Trip, 'ownerId' | 'memberIds'>, userId: string | null | undefined): boolean {
  return !!userId && (trip.ownerId === userId || trip.memberIds.includes(userId));
}

export const RSVP_LABEL: Record<Rsvp, string> = { going: 'Going', maybe: 'Maybe', invited: 'Invited', no: "Can't make it" };
export const RSVP_CHOICES: { value: Exclude<Rsvp, 'invited'>; label: string }[] = [
  { value: 'going', label: 'Going' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: "Can't make it" },
];
export const ROLE_LABEL: Record<TripRole, string> = { planner: 'Can plan', viewer: 'Can view' };

/** How many people of each answer, counting the owner as going. */
export function rsvpCounts(trip: Pick<Trip, 'memberIds' | 'members'>) {
  const counts: Record<Rsvp, number> = { going: 1, maybe: 0, invited: 0, no: 0 };
  for (const m of membersOf(trip)) counts[m.rsvp] += 1;
  return counts;
}

/** "5 going · 2 maybe · 1 invited", or "Just you so far". */
export function groupSummary(trip: Pick<Trip, 'memberIds' | 'members'>): string {
  if (!trip.memberIds.length) return 'Just you so far';
  const c = rsvpCounts(trip);
  return [
    `${c.going} going`,
    c.maybe ? `${c.maybe} maybe` : '',
    c.invited ? `${c.invited} invited` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Who's coming, for splitting costs: everyone going, plus maybes (they can be taken off in the budget). */
export function headcount(trip: Pick<Trip, 'memberIds' | 'members'>): number {
  const c = rsvpCounts(trip);
  return Math.max(1, c.going + c.maybe);
}

/** People in the order a list should show them: owner, going, maybe, invited, can't make it. */
const ORDER: Record<Rsvp, number> = { going: 0, maybe: 1, invited: 2, no: 3 };
export function sortMembers(members: TripMember[]): TripMember[] {
  return [...members].sort((a, b) => ORDER[a.rsvp] - ORDER[b.rsvp]);
}
