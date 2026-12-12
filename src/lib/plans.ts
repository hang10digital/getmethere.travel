import type { PlanId } from './types';

export type Plan = {
  id: PlanId;
  name: string;
  pricePerYear: number; // USD
  tripLimit: number | null; // null = unlimited (keep in step with enforce_trip_limit in trip-limits.sql)
  audience: string;
  features: string[];
};

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pricePerYear: 0,
    tripLimit: 50,
    audience: 'Trying it out',
    features: ['Up to 50 trips', 'Plan with friends', 'Post trips publicly', 'Browse and copy trips'],
  },
  {
    id: 'traveller',
    name: 'Traveller',
    pricePerYear: 19,
    tripLimit: 250,
    audience: 'Regular travellers',
    features: ['Up to 250 trips', 'Flights, hotels and transport', 'Unlimited co-planners'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    pricePerYear: 39,
    tripLimit: 250,
    audience: 'Frequent travellers',
    features: ['Everything in Traveller', 'AI trip drafts', 'Offline access', 'Live flight status'],
  },
  {
    id: 'planner',
    name: 'Planner',
    pricePerYear: 99,
    tripLimit: 250,
    audience: 'Travel planners and agents',
    features: ['Everything in Explorer', 'Plan trips for clients', 'Share with clients who have no account', 'Planner badge'],
  },
];

export function planById(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Trips a user owns count against their plan; trips they were invited to do not. */
export function canCreateTrip(plan: PlanId, ownedTripCount: number): boolean {
  const limit = planById(plan).tripLimit;
  return limit === null || ownedTripCount < limit;
}
