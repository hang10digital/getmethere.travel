/**
 * Sample lounge ratings from the sample travellers, so lounge pages aren't empty on day one.
 * The same ratings are in /mnt/project-files/supabase/lounge-reviews.sql for the live database.
 * `who` is the sample traveller's home airport, used to pick their id in each mode.
 */
export const SAMPLE_LOUNGE_REVIEWS: { lounge: string; who: string; rating: number; note: string; daysAgo: number }[] = [
  { lounge: 'san-chase-sapphire-lounge-by-the-club-terminal-2', who: 'LAX', rating: 5, note: 'Best way to start a trip out of San Diego. Order the breakfast tacos and grab a seat by the windows.', daysAgo: 6 },
  { lounge: 'san-chase-sapphire-lounge-by-the-club-terminal-2', who: 'DEN', rating: 4, note: 'Really good food for the size. Gets busy before the morning bank of flights.', daysAgo: 20 },
  { lounge: 'san-airspace-lounge-terminal-2', who: 'JFK', rating: 3, note: 'Small and simple, but quieter than the gate and the coffee is fine.', daysAgo: 34 },
  { lounge: 'san-united-club-terminal-2', who: 'ORD', rating: 3, note: 'Fine for a quick drink. Kids were happy with the snacks.', daysAgo: 41 },
  { lounge: 'lax-the-centurion-lounge-tom-bradley-international', who: 'LAX', rating: 5, note: 'Worth getting to the airport early for. Great cocktails and the hot food is a real meal.', daysAgo: 3 },
  { lounge: 'lax-the-centurion-lounge-tom-bradley-international', who: 'SYD', rating: 4, note: 'Lovely before the long flight home. Expect a line at peak times.', daysAgo: 15 },
  { lounge: 'lax-star-alliance-lounge-tom-bradley-international', who: 'KIX', rating: 5, note: 'The terrace is a nice surprise. Calm before my ANA flight.', daysAgo: 27 },
  { lounge: 'lax-qantas-business-lounge-tom-bradley-international', who: 'SYD', rating: 4, note: 'Solid dinner before the overnight to Sydney. Showers were spotless.', daysAgo: 12 },
  { lounge: 'jfk-chase-sapphire-lounge-terminal-4', who: 'JFK', rating: 5, note: 'My favourite at JFK. Proper sit-down food and room to spread out.', daysAgo: 9 },
  { lounge: 'jfk-the-centurion-lounge-terminal-4', who: 'JFK', rating: 4, note: 'Good food, can feel crowded in the evening.', daysAgo: 48 },
  { lounge: 'lhr-british-airways-galleries-club-terminal-5', who: 'LHR', rating: 4, note: 'Big and reliable. Head to the quieter end away from the main bar.', daysAgo: 18 },
  { lounge: 'lhr-cathay-pacific-lounge-terminal-3', who: 'LHR', rating: 5, note: 'The noodle bar is the reason to fly from Terminal 3.', daysAgo: 30 },
  { lounge: 'hnd-ana-lounge-terminal-3', who: 'KIX', rating: 5, note: 'Fresh noodles, great beer machine and very quiet. Classic Japan.', daysAgo: 22 },
  { lounge: 'syd-qantas-international-business-lounge-terminal-1-international', who: 'SYD', rating: 4, note: 'Good coffee and a view of the planes. Busy before the evening US departures.', daysAgo: 8 },
  { lounge: 'lis-ana-lounge-terminal-1', who: 'LIS', rating: 3, note: 'Basic but handy before a long flight. Pastéis de nata in the morning.', daysAgo: 11 },
  { lounge: 'lis-tap-premium-lounge-terminal-1', who: 'LIS', rating: 4, note: 'Nice Portuguese wines and snacks. Can be busy at lunchtime.', daysAgo: 25 },
];
