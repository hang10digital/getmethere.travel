import type { ProfileStyle } from './profile-style';
/**
 * 'planner' is the Professional plan (for people who plan trips for clients, /pro). The key stays 'planner'
 * so the database, the pro tools and existing accounts keep working; only the name on screen changed.
 */
export type PlanId = 'free' | 'traveller' | 'explorer' | 'jetsetter' | 'planner';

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
  /** Countries found on past trips that the traveller says are wrong: they don't count anywhere. */
  countriesHidden?: string[];
  /** Short handle for the share link getmethere.travel/u/<username> (public-profiles.sql). */
  username?: string;
  /** Who can see the profile page. Undefined until public-profiles.sql has run. */
  profileVisibility?: ProfileVisibility;
  /** Show trips that haven't happened yet on the profile (they say when you're away). Default true. */
  showUpcomingTrips?: boolean;
  /** Name parts (profile-extras.sql). `name` stays the full name everything else shows. */
  firstName?: string;
  lastName?: string;
  /** The profile banner. Empty = made from the person's trip covers. */
  profileCoverUrl?: string;
  /** Instagram username, without the @. */
  instagram?: string;
  /** Show a small rank badge ("Level 45 · Nomad") on the profile. Off unless they turn it on (show-rank.sql). */
  showRank?: boolean;
  /** Things unlocked with badges and ranks: picture ring, title, pinned badges, map pins (profile-style.sql). */
  profileStyle?: ProfileStyle;
};

/**
 * public: anyone with the link, signed in or not, with a link preview for social media.
 * travellers: anyone signed in to getmethere.travel (the default).
 * private: only you and your travel friends.
 */
export type ProfileVisibility = 'public' | 'travellers' | 'private';

/** The parts of a profile people edit themselves. */
export type ProfilePatch = Partial<
  Pick<
    User,
    | 'name'
    | 'homeCity'
    | 'avatarUrl'
    | 'bio'
    | 'homeAirport'
    | 'travelStyles'
    | 'dreamDestinations'
    | 'countriesVisited'
    | 'countriesHidden'
    | 'username'
    | 'profileVisibility'
    | 'showUpcomingTrips'
    | 'firstName'
    | 'lastName'
    | 'profileCoverUrl'
    | 'instagram'
    | 'showRank'
    | 'profileStyle'
  >
>;

export type Category = 'travel' | 'stay' | 'activity' | 'other';

/** One flight of a journey with connections. Times are local at each airport, as on a ticket. */
export type FlightLeg = {
  from?: string;
  to?: string;
  /** IATA codes, when known. Otherwise the airport is worked out from `from` / `to`. */
  fromCode?: string;
  toCode?: string;
  day?: string; // YYYY-MM-DD
  time?: string; // HH:MM
  endDay?: string;
  endTime?: string;
  airline?: string;
  flightNumber?: string;
  /** Terminals, when a flight lookup knew them ("2", "B"). */
  fromTerminal?: string;
  toTerminal?: string;
};

/** Optional fields; which ones apply depends on the category (see src/lib/item-types.ts). */
export type ItemDetails = {
  from?: string; // travel
  to?: string; // travel
  location?: string; // stay, activity, other
  /** Full street address of `location`, when it was picked from the suggestions (the map pin uses it). */
  address?: string;
  /** Rental cars: where it goes back, when that isn't where it was picked up (`location`). */
  dropoff?: string;
  /**
   * Plans that go from A to B (drives, transfers, trains, flights): the street address it leaves from and
   * the one it gets to, when someone added them. Optional; `from` / `to` stay the towns. A rental car's
   * drop-off address is `toAddress` (its pick-up is `address`).
   */
  fromAddress?: string;
  toAddress?: string;
  airline?: string; // flights
  flightNumber?: string; // flights
  /** IATA codes for flights, when known (e.g. "SAN"). Otherwise worked out from `from` / `to`. */
  fromCode?: string;
  toCode?: string;
  /** Flights: terminals at the first take-off and last landing, when a flight lookup knew them. */
  fromTerminal?: string;
  toTerminal?: string;
  /**
   * Connecting flights, in order, when there are two or more. The item's own from/day/time are then the
   * first take-off and to/endDay/endTime the last landing, so every view still reads it as one journey.
   */
  legs?: FlightLeg[];
  /**
   * An AI draft's flight with no real flight picked yet (no live fares for that route and day): the times
   * are the planner's rough guess. Cards say "Flight not picked yet" and offer Find flights.
   */
  flightTbd?: boolean;
  /**
   * Trains, buses and ferries an AI draft planned: a real route, but times are typical ones, since most
   * timetables come out only weeks ahead. Shows "AI-planned times, check with the operator" until someone edits the time.
   */
  timesTypical?: boolean;
  endDay?: string; // YYYY-MM-DD: arrival day for travel, check-out for stays
  /**
   * Ideas only: the date it's meant for (YYYY-MM-DD), if someone set one. It stays in Ideas until it's moved
   * to the itinerary, where it becomes the plan's day. `ideaEndDay` is a stay's check-out (or a multi-day
   * plan's last day). Moving a plan back to Ideas keeps its dates here.
   */
  ideaDay?: string;
  ideaEndDay?: string;
  endTime?: string; // HH:MM
  confirmation?: string;
  /** Set by the database when a confirmation number is saved (the number itself is planners-only). */
  hasConfirmation?: boolean;
  notes?: string;
  photoUrl?: string;
  /**
   * Google's id for the place (hotel, sight, restaurant), when it was picked from Google's suggestions.
   * Google lets apps keep place ids; everything else (hours, phone, photos) is fetched live.
   */
  googlePlaceId?: string;
  /**
   * Our own reading of Google's types for that place when it was picked: true for an everyday stop (barber,
   * gym, dentist), false for a travel one (museum, restaurant), missing when Google's types didn't say.
   * Keeps everyday stops out of the public index (src/lib/travel-rules.ts). Google's types themselves
   * aren't stored, only this yes/no.
   */
  everyday?: boolean;
  /**
   * Group trips: who's doing this (user ids), when only part of the group is. Missing or empty = everyone.
   * Lets a big group plan different things on the same day.
   */
  who?: string[];
  /**
   * Budget guests (people not on Getmethere, ids from the trip budget) on this plan. Missing: each guest
   * comes along whenever the person they're with does (unless they only join picked plans).
   */
  guests?: string[];
  /**
   * Where an item without a time sits in its day, as a hidden "HH:MM(.fraction)" sort key, set when
   * someone moves it with the up/down arrows. Never shown; a real time always wins.
   */
  sortAt?: string;
  /**
   * The real place a plan happens at, when its title says what you do rather than where: "Dinner in Old
   * Town" at "Café Coyote". Its googlePlaceId is then this place's. See src/lib/plan-kind.ts.
   */
  placeName?: string;
  /** The traveller kept this as a loose idea ("Dinner in Old Town"), not one particular place. */
  idea?: boolean;
  /** The airport lounge this item is (src/lib/lounges.ts id), when it was added from a lounge page. */
  loungeId?: string;
  /**
   * Options to choose from (src/lib/options.ts): plans offered as alternatives for the same slot share this
   * group id, and the client (or planner) picks one.
   */
  choice?: string;
  /** The option that was picked in its set. */
  picked?: boolean;
  /** A poll's name ("Lunch in Mammoth"), set by a planner; kept the same on every option in the set. */
  pollName?: string;
  /**
   * A to-do on the plan: it still needs booking (src/lib/trip-todos.ts). `bookBy` is the person doing it
   * (a user id), missing for "anyone". Both clear when the plan is marked booked.
   */
  toBook?: boolean;
  bookBy?: string;
  /** Marked ✓ Booked without a confirmation number (a confirmation number also counts as booked). */
  booked?: boolean;
  /**
   * Stays: the last day it can be cancelled for free (YYYY-MM-DD), or `refundable` when it can be with no
   * date given, or `nonRefundable`. Price watch only watches stays that can still be cancelled
   * (src/lib/price-watch-rules.ts).
   */
  freeCancelUntil?: string;
  refundable?: boolean;
  nonRefundable?: boolean;
  /**
   * How it was paid when not in cash: 'points' (an award flight, or a stay on points or miles) or
   * 'free-night' (a hotel's free night certificate). Set with the price; counts toward the points badges.
   */
  paidWith?: 'points' | 'free-night';
  /** Points or miles used, when paid with points (any taxes and fees stay the plan's price). */
  pointsUsed?: number;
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
  /** When it was added (ISO), for sorting ideas newest first. Missing on made-up items. */
  createdAt?: string;
};

/**
 * What someone on a trip can do: planners change everything, contributors add ideas and vote but can't
 * change the itinerary, viewers only see it (and chat). See src/lib/group.ts.
 */
export type TripRole = 'planner' | 'contributor' | 'viewer';
/** Whether someone added to a trip is coming. People added by someone else start as invited. */
export type Rsvp = 'invited' | 'going' | 'maybe' | 'no';
/** Someone on a trip other than its owner. */
export type TripMember = { userId: string; role: TripRole; rsvp: Rsvp; invitedBy?: string };

/** Dates and places aren't entered on the trip: they come from its itinerary items. */
export type Trip = {
  id: string;
  ownerId: string;
  title: string;
  coverEmoji: string;
  coverUrl?: string;
  visibility: Visibility;
  memberIds: string[]; // everyone on the trip (planners and viewers), not including owner
  /** Each member's role and RSVP. Missing (older data) means everyone in memberIds plans and is going. */
  members?: TripMember[];
  /** The main place the trip goes, picked when it was made ("Portugal"). Optional: items still say where it goes. */
  destination?: string;
  copiedFromId?: string;
  startDate: string | null; // earliest item day, kept up to date by the backend
  endDate: string | null; // latest item day (or check-out / arrival)
  likes: number;
  copies: number;
  createdAt: string;
  /** Picked by an admin to show first on Discover. */
  featured?: boolean;
  /** Pro planners: kept as a starting point for new client trips (pro-planners.sql). */
  isTemplate?: boolean;
  /** Put away by its owner (trip-archive.sql): out of My travel's shelves and Home, still viewable and still counted. */
  archived?: boolean;
  /** Owner's pick from Trip settings (trip-stages.sql). Unset = worked out from dates and bookings (lib/trip-stage.ts). */
  stage?: 'dreaming' | 'planning' | 'booked';
  /** Dates picked on the trip itself (New trip, Trip settings), before or beside any plans (trip-stages.sql). startDate/endDate cover these and every plan's days. */
  plannedStart?: string;
  plannedEnd?: string;
  /** A rough month for a trip without dates yet, "2027-06" (trip-stages.sql). Shown as "~Jun 2027". */
  roughMonth?: string;
  /** Pro planners: the client this trip is for (planner_clients, planner-clients.sql). */
  clientId?: string;
};

/** A traveller's rating of an airport lounge (1 to 5) with an optional short note. One per person per lounge. */
export type LoungeReview = {
  loungeId: string;
  userId: string;
  rating: number;
  /** Thumbs up (1) or down (-1); none for a comment without a vote. */
  vote?: 1 | -1;
  note?: string;
  createdAt: string;
};

/** A traveller's rating of a place (hotel, sight, restaurant) with an optional short note. One per person per place. */
export type PlaceReview = {
  /** "<city key>/<place slug>", e.g. "coronado/hotel-del-coronado". */
  placeKey: string;
  userId: string;
  rating: number;
  /** Thumbs up (1) or down (-1); none for a comment without a vote. */
  vote?: 1 | -1;
  note?: string;
  createdAt: string;
};

/**
 * A message in a trip's chat, optionally about one plan. Only people on the trip see these.
 * A reply sits in the thread under a top-level message (`parentId`); replies are one level deep.
 */
export type TripComment = { id: string; tripId: string; itemId?: string; parentId?: string; userId: string; body: string; createdAt: string };
