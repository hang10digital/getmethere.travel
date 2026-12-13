import { PLACE_ITEMS, PLACE_TRIPS, PLACE_USERS } from './demo-places';
import type { ItineraryItem, Trip, User } from './types';

export const DEMO_USERS: User[] = [
  { id: 'u-ana', username: 'anaruiz', profileVisibility: 'public', name: 'Ana Ruiz', email: 'ana@example.com', homeCity: 'Lisbon', plan: 'explorer', homeAirport: 'LIS', bio: 'Long lunches, longer walks. Always hunting for the best pastel de nata outside Portugal.', travelStyles: ['Food', 'City breaks', 'Slow travel'], dreamDestinations: ['Oaxaca', 'Hokkaido in winter', 'Georgia (the country)'], countriesVisited: ['PT', 'ES', 'FR', 'IT', 'MA', 'BR', 'GB', 'NL'] },
  { id: 'u-kenji', username: 'kenji', profileVisibility: 'travellers', name: 'Kenji Mori', email: 'kenji@example.com', homeCity: 'Osaka', plan: 'traveller', homeAirport: 'KIX', bio: 'Trains, temples and ramen. I plan every minute so you do not have to.', travelStyles: ['Culture', 'Food', 'Solo'], dreamDestinations: ['Patagonia', 'Iceland ring road', 'Lisbon'], countriesVisited: ['JP', 'KR', 'TW', 'TH', 'VN', 'US'] },
  { id: 'u-sam', username: 'samcarter', profileVisibility: 'public', name: 'Sam Carter', email: 'sam@example.com', homeCity: 'Denver', plan: 'planner', homeAirport: 'DEN', bio: 'Campervans, glaciers and anywhere with a trailhead.', travelStyles: ['Adventure', 'Outdoors', 'Road trips', 'Camping'], dreamDestinations: ['Torres del Paine', 'Lofoten', 'New Zealand South Island'], countriesVisited: ['US', 'CA', 'MX', 'IS', 'NO', 'NZ', 'CL', 'PT', 'PE'] },
  ...PLACE_USERS,
];

const trip = (t: Omit<Trip, 'startDate' | 'endDate' | 'memberIds'> & { memberIds?: string[] }): Trip => ({
  memberIds: [],
  startDate: null,
  endDate: null,
  ...t,
});

// Start and end dates are filled in from the items when the demo store loads.
export const DEMO_TRIPS: Trip[] = [
  trip({ id: 't-tokyo', ownerId: 'u-kenji', title: 'Ten days of Tokyo and Kyoto', coverEmoji: '🗾', coverUrl: 'https://images.unsplash.com/photo-1578469645742-46cae010e5d4?w=1600&q=80&auto=format&fit=crop', visibility: 'public', likes: 214, copies: 38, createdAt: '2026-11-02T10:00:00Z' }),
  trip({ id: 't-lisbon', ownerId: 'u-ana', title: 'Long weekend in Lisbon', coverEmoji: '🚋', coverUrl: 'https://images.unsplash.com/photo-1585208798174-6cedd86e019a?w=1600&q=80&auto=format&fit=crop', visibility: 'public', memberIds: ['u-sam'], likes: 96, copies: 12, createdAt: '2026-11-20T10:00:00Z' }),
  trip({ id: 't-iceland', ownerId: 'u-sam', title: 'Iceland Ring Road for first-timers', coverEmoji: '🌋', coverUrl: 'https://images.unsplash.com/photo-1503104538136-7491acef4d5d?w=1600&q=80&auto=format&fit=crop', visibility: 'public', likes: 341, copies: 77, createdAt: '2026-10-11T10:00:00Z' }),
  ...PLACE_TRIPS,
];

const item = (i: Omit<ItineraryItem, 'details' | 'time'> & { time?: string; details?: ItineraryItem['details'] }): ItineraryItem => ({
  time: null,
  details: {},
  ...i,
});

export const DEMO_ITEMS: ItineraryItem[] = [
  item({ id: 'i-1', tripId: 't-tokyo', category: 'travel', subtype: 'flight', title: 'Fly LAX to Tokyo', day: '2027-04-02', time: '15:45', createdBy: 'u-kenji', details: { airline: 'ANA', flightNumber: 'NH125', from: 'LAX', to: 'Tokyo', endDay: '2027-04-03', endTime: '21:05', confirmation: 'DEMO42' } }),
  item({ id: 'i-2', tripId: 't-tokyo', category: 'stay', subtype: 'hotel', title: 'Shibuya Stream Hotel', day: '2027-04-03', createdBy: 'u-kenji', details: { location: 'Tokyo', endDay: '2027-04-07' } }),
  item({ id: 'i-3', tripId: 't-tokyo', category: 'activity', subtype: 'tour', title: 'Morning at Meiji Shrine', day: '2027-04-04', time: '09:00', createdBy: 'u-kenji', details: { location: 'Tokyo', notes: 'Go early, then walk to Harajuku.' } }),
  item({ id: 'i-4', tripId: 't-tokyo', category: 'travel', subtype: 'train', title: 'Shinkansen to Kyoto', day: '2027-04-07', time: '10:00', createdBy: 'u-kenji', details: { from: 'Tokyo', to: 'Kyoto', endTime: '12:15' } }),
  item({ id: 'i-4b', tripId: 't-tokyo', category: 'stay', subtype: 'rental', title: 'Machiya townhouse', day: '2027-04-07', createdBy: 'u-kenji', details: { location: 'Kyoto', endDay: '2027-04-11' } }),
  item({ id: 'i-4c', tripId: 't-tokyo', category: 'activity', subtype: 'food', title: 'Nishiki Market lunch', day: null, createdBy: 'u-kenji', details: { location: 'Kyoto' } }),
  item({ id: 'i-5', tripId: 't-lisbon', category: 'stay', subtype: 'rental', title: 'Casa do Alfama', day: '2027-05-14', createdBy: 'u-ana', details: { location: 'Lisbon', endDay: '2027-05-17' } }),
  item({ id: 'i-6', tripId: 't-lisbon', category: 'activity', subtype: 'food', title: 'Tram 28 and pastéis de nata', day: '2027-05-15', time: '10:00', createdBy: 'u-sam', details: { location: 'Lisbon' } }),
  item({ id: 'i-6b', tripId: 't-lisbon', category: 'activity', subtype: 'beach', title: 'Day trip to Cascais', day: '2027-05-16', createdBy: 'u-ana', details: { location: 'Cascais' } }),
  item({ id: 'i-7', tripId: 't-iceland', category: 'other', subtype: 'car-rental', title: 'Pick up the campervan', day: '2027-07-03', time: '14:00', createdBy: 'u-sam', details: { location: 'Keflavík Airport', endDay: '2027-07-12' } }),
  item({ id: 'i-8', tripId: 't-iceland', category: 'activity', subtype: 'tour', title: 'Golden Circle', day: '2027-07-04', time: '08:00', createdBy: 'u-sam', details: { location: 'Þingvellir' } }),
  item({ id: 'i-9', tripId: 't-iceland', category: 'stay', subtype: 'camping', title: 'Skaftafell campsite', day: '2027-07-06', createdBy: 'u-sam', details: { location: 'Skaftafell', endDay: '2027-07-07' } }),
  item({ id: 'i-10', tripId: 't-iceland', category: 'activity', subtype: 'hike', title: 'Glacier hike', day: '2027-07-06', time: '10:00', createdBy: 'u-sam', details: { location: 'Skaftafell' } }),
  ...PLACE_ITEMS,
];

/** Who follows whom in demo mode. */
export const DEMO_FOLLOWS: { follower: string; followee: string }[] = [
  ['u-ana', 'u-sam'], ['u-sam', 'u-ana'], ['u-kenji', 'u-sam'], ['u-kenji', 'u-ana'], ['u-maya', 'u-sam'],
  ['u-jordan', 'u-sam'], ['u-sam', 'u-jordan'], ['u-priya', 'u-ana'], ['u-lucas', 'u-sam'], ['u-noah', 'u-kenji'],
  ['u-ana', 'u-priya'], ['u-sam', 'u-kenji'], ['u-maya', 'u-ana'],
].map(([follower, followee]) => ({ follower, followee }));

/** Demo travel friends: [asked, was asked, accepted?]. */
export const DEMO_FRIENDSHIPS: { from: string; to: string; status: 'pending' | 'accepted' }[] = (
  [
    ['u-sam', 'u-ana', true], ['u-kenji', 'u-sam', true], ['u-sam', 'u-jordan', true], ['u-maya', 'u-sam', true],
    ['u-priya', 'u-sam', false], ['u-ana', 'u-kenji', true], ['u-lucas', 'u-sam', false],
  ] as [string, string, boolean][]
).map(([from, to, ok]) => ({ from, to, status: ok ? 'accepted' : 'pending' }));
