import type { PlanId } from './types';

export type Plan = {
  id: PlanId;
  name: string;
  pricePerYear: number; // USD
  tripLimit: number | null; // null = unlimited
  audience: string;
  features: string[];
};

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pricePerYear: 0,
    tripLimit: 2,
    audience: 'Trying it out',
    features: ['2 trips', 'Plan with friends', 'Post trips publicly', 'Browse and copy trips'],
  },
  {
    id: 'traveller',
    name: 'Traveller',
    pricePerYear: 19,
    tripLimit: null,
    audience: 'Regular travellers',
    features: ['Unlimited trips', 'Flights, hotels and transport', 'Unlimited co-planners'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    pricePerYear: 39,
    tripLimit: null,
    audience: 'Frequent travellers',
    features: ['Everything in Traveller', 'AI trip drafts', 'Offline access', 'Live flight status'],
  },
  {
    id: 'planner',
    name: 'Planner',
    pricePerYear: 99,
    tripLimit: null,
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
