/**
 * Real ticket pages on Tiqets (a partner we earn commission from), checked by hand.
 *
 * A thing to do only gets a tickets button when it's matched to one of these (or an admin set its exact
 * ticket page with ✎ Tickets), so the button always opens something you can actually buy. Products we
 * don't have a place for are listed as their own bookable experiences on the city's Things to do page.
 *
 * San Diego checked 2026-12-12: every product here was on sale that day. Products Tiqets had but couldn't
 * sell (USS Midway, San Diego City Card, LEGOLAND Resort Hopper) are left out. The monthly hotel check also
 * re-checks these and suggests new ones.
 */
export type TicketKind = 'entry' | 'cruise' | 'tour' | 'thrill' | 'pass';

export type TicketProduct = {
  /** Tiqets product id, e.g. "p975083". */
  id: string;
  title: string;
  url: string;
  kind: TicketKind;
  /** Who runs it, as Tiqets says. */
  provider: string;
  /** Our place slugs it's the ticket for ("san-diego-zoo"). */
  places?: string[];
  /** Travellers' experiences it's a booking for ("Whale watching"). */
  experience?: RegExp;
};

type CityCatalog = { cityKeys: string[]; products: TicketProduct[] };

const T = 'https://www.tiqets.com/en/san-diego-attractions-c81920/';

const CATALOG: Record<string, CityCatalog> = {
  'san diego': {
    // Places in town that our trips file under a neighbourhood or nearby town.
    cityKeys: ['san diego', 'la jolla', 'coronado', 'carlsbad', 'chula vista', 'mission bay', 'mission beach', 'pacific beach', 'point loma', 'old town', 'balboa park', 'embarcadero', 'downtown san diego'],
    products: [
      // Matched to places travellers went to.
      { id: 'p975083', title: 'San Diego Zoo: Entry Ticket', url: `${T}tickets-for-san-diego-zoo-skip-the-ticket-line-p975083/`, kind: 'entry', provider: 'San Diego Zoo', places: ['san-diego-zoo'] },
      { id: 'p985300', title: 'The Fleet Science Center: Fast Track Ticket', url: `${T}tickets-for-the-fleet-science-center-fast-track-p985300/`, kind: 'entry', provider: 'Fleet Science Center', places: ['fleet-science-center', 'reuben-h-fleet-science-center'] },
      { id: 'p975189', title: 'SeaWorld San Diego: Fast Track Ticket', url: `${T}tickets-for-seaworld-san-diego-fast-track-p975189/`, kind: 'entry', provider: 'Tiqets', places: ['seaworld-san-diego', 'seaworld'] },
      { id: 'p976172', title: 'LEGOLAND California + SEA LIFE California', url: 'https://www.tiqets.com/en/carlsbad-attractions-c81709/tickets-for-legoland-r-sea-life-r-california-p976172/', kind: 'entry', provider: 'LEGOLAND California Resort', places: ['legoland-california', 'legoland'] },
      { id: 'p1030018', title: 'Belmont Park Ride & Play Pass', url: `${T}tickets-for-belmont-park-ride-play-pass-p1030018/`, kind: 'entry', provider: 'Belmont Park', places: ['belmont-park'] },
      { id: 'p1112709', title: 'San Diego Museum of Art: Entry Ticket', url: `${T}tickets-for-san-diego-museum-of-art-entry-ticket-p1112709/`, kind: 'entry', provider: 'San Diego Museum of Art', places: ['san-diego-museum-of-art'] },
      { id: 'p1104402', title: 'Maritime Museum of San Diego: Entry + Swift Boat Tour', url: `${T}tickets-for-maritime-museum-of-san-diego-entry-swift-boat-naval-history-tour-p1104402/`, kind: 'entry', provider: 'Maritime Museum of San Diego', places: ['maritime-museum-of-san-diego', 'maritime-museum'] },
      { id: 'p1132256', title: 'Birch Aquarium: Entry Ticket', url: `${T}tickets-for-birch-aquarium-p1132256/`, kind: 'entry', provider: 'Tiqets', places: ['birch-aquarium'] },
      { id: 'p1095928', title: 'Whaley House Museum: Daytime Self-Guided Tour', url: `${T}tickets-for-whaley-house-self-guided-haunted-tour-p1095928/`, kind: 'entry', provider: 'Historic Tours of America', places: ['whaley-house', 'whaley-house-museum'] },
      { id: 'p1053237', title: 'San Diego Harbor: 2-Hour Cruise with Live Guide', url: `${T}tickets-for-san-diego-bay-boat-tour-p1053237/`, kind: 'cruise', provider: 'Flagship Cruises & Events', places: ['flagship-cruises'] },
      // Bookings for travellers' experiences.
      { id: 'p975056', title: 'San Diego Whale & Dolphin Watching Adventure', url: `${T}tickets-for-san-diego-whale-dolphin-watching-adventure-p975056/`, kind: 'cruise', provider: 'City Cruises', experience: /whale|dolphin/i },
      { id: 'p1115660', title: 'La Jolla: Guided Kayak Tour for Two', url: `${T}tickets-for-la-jolla-san-diego-guided-kayak-tour-for-two-p1115660/`, kind: 'tour', provider: 'Everyday California', experience: /kayak/i },
      // More to book in San Diego, not yet in travellers' trips.
      { id: 'p976056', title: 'Old Town Trolley: Hop-on Hop-off Tour', url: `${T}tickets-for-san-diego-old-town-trolley-p976056/`, kind: 'tour', provider: 'Historic Tours of America' },
      { id: 'p976145', title: 'Seal Tour on an Amphibious Bus', url: `${T}tickets-for-san-diego-seal-tour-p976145/`, kind: 'tour', provider: 'Historic Tours of America' },
      { id: 'p1036484', title: 'Petco Park Tour', url: `${T}tickets-for-petco-park-tours-home-of-the-san-diego-padres-p1036484/`, kind: 'tour', provider: 'San Diego Padres' },
      { id: 'p975263', title: 'San Diego Zoo Safari Park: Entry Ticket', url: `${T}tickets-for-san-diego-zoo-safari-park-skip-the-ticket-line-p975263/`, kind: 'entry', provider: 'San Diego Zoo' },
      { id: 'p1131253', title: 'Navy SEAL Museum San Diego', url: `${T}tickets-for-navy-seal-museum-san-diego-p1131253/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p1026991', title: 'Sesame Place San Diego: Entry Ticket', url: 'https://www.tiqets.com/en/chula-vista-attractions-c268202/tickets-for-sesame-place-san-diego-p1026991/', kind: 'entry', provider: 'Tiqets' },
      { id: 'p1082216', title: 'San Diego Bay: 90-Minute Sightseeing Cruise', url: `${T}tickets-for-90-minute-best-of-the-bay-cruise-p1082216/`, kind: 'cruise', provider: 'City Cruises' },
      { id: 'p1038510', title: 'San Diego Bay: Dinner Cruise + 1 Drink', url: `${T}tickets-for-dinner-cruise-on-san-diego-bay-p1038510/`, kind: 'cruise', provider: 'Flagship Cruises & Events' },
      { id: 'p1017410', title: 'San Diego: 3-Course Dinner Cruise', url: `${T}tickets-for-san-diego-dinner-cruise-p1017410/`, kind: 'cruise', provider: 'City Cruises' },
      { id: 'p1035953', title: 'San Diego: Buffet Dinner Cruise', url: `${T}tickets-for-san-diego-signature-dinner-cruise-p1035953/`, kind: 'cruise', provider: 'City Cruises' },
      { id: 'p1041248', title: 'San Diego: Champagne Brunch Cruise', url: `${T}tickets-for-san-diego-champagne-brunch-cruise-p1041248/`, kind: 'cruise', provider: 'Flagship Cruises & Events' },
      { id: 'p975059', title: 'San Diego: Brunch Cruise + Unlimited Drinks', url: `${T}tickets-for-san-diego-brunch-cruise-unlimited-drinks-p975059/`, kind: 'cruise', provider: 'City Cruises' },
      { id: 'p975618', title: 'Speed Boat Adventure San Diego', url: `${T}tickets-for-speed-boat-adventure-san-diego-p975618/`, kind: 'thrill', provider: 'Speedboat Adventures' },
      { id: 'p976184', title: 'Patriot Jet Boat Thrill Ride', url: `${T}tickets-for-patriot-jet-boat-thrill-ride-p976184/`, kind: 'thrill', provider: 'Flagship Cruises & Events' },
      { id: 'p976125', title: 'City Lights Night Tour by Trolley', url: `${T}tickets-for-san-diego-city-lights-night-tour-p976125/`, kind: 'tour', provider: 'Historic Tours of America' },
      { id: 'p1032915', title: 'Coronado: History and Highlights Walking Tour', url: `${T}tickets-for-coronado-history-and-highlights-p1032915/`, kind: 'tour', provider: 'San Diego Walks' },
      { id: 'p975558', title: 'GoCar San Diego: Self-Guided Tour', url: `${T}tickets-for-gocar-san-diego-p975558/`, kind: 'tour', provider: 'GoCar San Diego' },
      { id: 'p1083646', title: 'Best of San Diego: E-Bike Tour', url: `${T}tickets-for-best-of-san-diego-e-bike-tour-p1083646/`, kind: 'tour', provider: 'Unlimited Biking' },
      { id: 'p1091671', title: 'North Coast E-Bike Tour to Encinitas', url: `${T}tickets-for-san-diego-guided-north-coast-ebike-tour-to-encinitas-moonlight-beach-p1091671/`, kind: 'tour', provider: 'Ride Solana Beach' },
      { id: 'p1095657', title: 'Solana Beach: Guided E-Bike Tour', url: `${T}tickets-for-solana-beach-guided-e-bike-tour-p1095657/`, kind: 'tour', provider: 'Ride Solana Beach' },
      { id: 'p1034003', title: 'San Diego CityPASS: Choose 4 or 5 Attractions', url: `${T}tickets-for-san-diego-citypass-choose-4-or-5-attractions-p1034003/`, kind: 'pass', provider: 'CityPASS' },
      { id: 'p975121', title: 'Go City San Diego: All-Inclusive Pass', url: `${T}tickets-for-go-city-san-diego-all-inclusive-pass-plus-35-attractions-p975121/`, kind: 'pass', provider: 'Go City' },
      { id: 'p1007013', title: 'Go City San Diego Explorer Pass', url: `${T}tickets-for-go-city-san-diego-explorer-pass-choose-attractions-including-san-diego-zoo-p1007013/`, kind: 'pass', provider: 'Go City' },
    ],
  },
};

/** The catalog a city key falls under ("la jolla" → San Diego's), if any. */
function catalogFor(cityKey: string): TicketProduct[] {
  for (const c of Object.values(CATALOG)) if (c.cityKeys.includes(cityKey)) return c.products;
  return [];
}

/** "birch-aquarium-in-la-jolla" → "birch-aquarium", as trips often add the neighbourhood. */
const bare = (slug: string) => slug.replace(/-in-[a-z0-9-]+$/, '');

/** The ticket page for a place, by its place key ("san diego/san-diego-zoo"). */
export function ticketForPlace(placeKey: string): TicketProduct | undefined {
  const [cityKey, slug = ''] = placeKey.split('/');
  const products = catalogFor(cityKey);
  return products.find((p) => p.places?.includes(slug)) ?? products.find((p) => p.places?.includes(bare(slug)));
}

/** The booking for a travellers' experience ("Whale watching" in San Diego). */
export const ticketForExperience = (cityKey: string, name: string) => catalogFor(cityKey).find((p) => p.experience?.test(name));

/** Products in a city that aren't a place or experience travellers already have: listed on their own. */
export const moreTickets = (cityKey: string) => catalogFor(cityKey).filter((p) => !p.places && !p.experience);

export const KIND_LABEL: Record<TicketKind, string> = { entry: 'Entry ticket', cruise: 'Cruise', tour: 'Tour', thrill: 'Thrill ride', pass: 'City pass' };
