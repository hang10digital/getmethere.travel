export type PlanId = 'free' | 'traveller' | 'explorer' | 'planner';

export type Visibility = 'private' | 'unlisted' | 'public';

export type User = {
  id: string;
  name: string;
  email: string;
  homeCity?: string;
  plan: PlanId;
  avatarUrl?: string;
  bio?: string;
  /** IATA code, e.g. "LAX". */
  homeAirport?: string;
  travelStyles?: string[];
  dreamDestinations?: string[];
  /** ISO country codes, e.g. ["JP", "PT"]. */
  countriesVisited?: string[];
};

/** The parts of a profile people edit themselves. */
export type ProfilePatch = Partial<
  Pick<User, 'name' | 'homeCity' | 'avatarUrl' | 'bio' | 'homeAirport' | 'travelStyles' | 'dreamDestinations' | 'countriesVisited'>
>;

export type Category = 'travel' | 'stay' | 'activity' | 'other';

/** Optional fields; which ones apply depends on the category (see src/lib/item-types.ts). */
export type ItemDetails = {
  from?: string; // travel
  to?: string; // travel
  location?: string; // stay, activity, other
  airline?: string; // flights
  flightNumber?: string; // flights
  endDay?: string; // YYYY-MM-DD: arrival day for travel, check-out for stays
  endTime?: string; // HH:MM
  confirmation?: string;
  notes?: string;
  photoUrl?: string;
};

export type ItineraryItem = {
  id: string;
  tripId: string;
  category: Category;
  subtype: string; // e.g. flight, hotel, hike (see item-types.ts)
  title: string;
  day: string | null; // YYYY-MM-DD; null = not scheduled yet
  time: string | null; // HH:MM
  details: ItemDetails;
  createdBy: string;
};

/** Dates and places aren't entered on the trip: they come from its itinerary items. */
export type Trip = {
  id: string;
  ownerId: string;
  title: string;
  coverEmoji: string;
  coverUrl?: string;
  visibility: Visibility;
  memberIds: string[]; // co-planners, not including owner
  copiedFromId?: string;
  startDate: string | null; // earliest item day, kept up to date by the backend
  endDate: string | null; // latest item day (or check-out / arrival)
  likes: number;
  copies: number;
  createdAt: string;
  /** Picked by an admin to show first on Discover. */
  featured?: boolean;
};

/** A traveller's rating of an airport lounge (1 to 5) with an optional short note. One per person per lounge. */
export type LoungeReview = {
  loungeId: string;
  userId: string;
  rating: number;
  note?: string;
  createdAt: string;
};
