export type PlanId = 'free' | 'traveller' | 'explorer' | 'planner';

export type Visibility = 'private' | 'unlisted' | 'public';

export type User = {
  id: string;
  name: string;
  email: string;
  homeCity?: string;
  plan: PlanId;
};

export type FlightDetails = {
  kind: 'flight';
  airline: string;
  flightNumber: string;
  from: string; // IATA code, e.g. LAX
  to: string;
  departAt: string; // ISO date-time, local to departure airport
  arriveAt: string;
  confirmation?: string;
};

export type HotelDetails = {
  kind: 'hotel';
  name: string;
  address?: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  confirmation?: string;
};

export type TransportDetails = {
  kind: 'transport';
  mode: 'train' | 'bus' | 'car' | 'ferry' | 'transfer';
  from: string;
  to: string;
  departAt: string;
  arriveAt?: string;
  confirmation?: string;
};

export type ActivityDetails = {
  kind: 'activity';
  place: string;
  startsAt?: string; // HH:MM
  notes?: string;
};

export type ItemDetails = FlightDetails | HotelDetails | TransportDetails | ActivityDetails;

export type ItineraryItem = {
  id: string;
  tripId: string;
  day: string; // YYYY-MM-DD the item sits on
  title: string;
  details: ItemDetails;
  createdBy: string;
};

export type Trip = {
  id: string;
  ownerId: string;
  title: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  coverEmoji: string;
  visibility: Visibility;
  memberIds: string[]; // co-planners, not including owner
  copiedFromId?: string;
  likes: number;
  copies: number;
  createdAt: string;
};
