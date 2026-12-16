/**
 * Real ticket pages on Tiqets (a partner we earn commission from), checked by hand.
 *
 * A thing to do only gets a tickets button when it's matched to one of these (or an admin set its exact
 * ticket page with ✎ Tickets), so the button always opens something you can actually buy. Products we
 * don't have a place for are listed as their own bookable experiences on the city's Things to do page.
 *
 * San Diego checked 2026-12-12: every product here was on sale that day. Products Tiqets had but couldn't
 * sell (USS Midway, San Diego City Card, LEGOLAND Resort Hopper) are left out. The monthly hotel check also
 * re-checks these and suggests new ones. A daily check adds 5 more cities at a time (busiest first), each
 * dated where it starts below.
 */
export type TicketKind = 'entry' | 'cruise' | 'tour' | 'thrill' | 'show' | 'pass';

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

const TQ = 'https://www.tiqets.com/en/';
const T = `${TQ}san-diego-attractions-c81920/`;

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
  // Paris: checked on Tiqets 2026-12-12, every product on sale that day.
  'paris': {
    cityKeys: ['paris', 'versailles', 'disneyland paris'],
    products: [
      // Matched to places travellers went to.
      { id: 'p977283', title: 'Eiffel Tower: 2nd Floor by Elevator + Audio Guide', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-eiffel-tower-reserved-entry-elevator-access-to-the-second-floor-audio-guide-p977283/`, kind: 'entry', provider: 'Tiqets', places: ['eiffel-tower-second-floor'] },
      { id: 'p975507', title: 'Eiffel Tower: Summit Access + Small Group Tour', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-eiffel-tower-summit-guided-visit-p975507/`, kind: 'entry', provider: 'Tiqets', places: ['eiffel-tower-summit-at-sunset'] },
      { id: 'p1065031', title: 'Louvre Museum: Reserved Entry + Tour of Masterpieces', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-louvre-museum-reserved-entry-masterpieces-guided-tour-p1065031/`, kind: 'entry', provider: 'Tiqets', places: ['louvre', 'louvre-highlights', 'louvre-family-trail'] },
      { id: 'p973980', title: 'Musée d\'Orsay: Dedicated Entrance', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-d-orsay-dedicated-entrance-p973980/`, kind: 'entry', provider: 'Musée d\'Orsay', places: ['musee-d-orsay'] },
      { id: 'p974438', title: 'Musée de l\'Orangerie: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-de-l-orangerie-p974438/`, kind: 'entry', provider: 'Musée de l\'Orangerie', places: ['musee-de-l-orangerie'] },
      { id: 'p978005', title: 'Musée Rodin: Skip The Line', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-rodin-skip-the-line-p978005/`, kind: 'entry', provider: 'Musée Rodin', places: ['musee-rodin'] },
      { id: 'p974519', title: 'Musée de l\'Armée & Napoleon\'s Tomb: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-de-l-armee-les-invalides-entry-ticket-p974519/`, kind: 'entry', provider: 'Musée de l\'Armée', places: ['musee-de-l-armee-and-napoleon-s-tomb'] },
      { id: 'p974486', title: 'Sainte-Chapelle & Conciergerie: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-sainte-chapelle-conciergerie-priority-entrance-p974486/`, kind: 'entry', provider: 'Tiqets', places: ['ile-de-la-cite-and-sainte-chapelle', 'sainte-chapelle-and-notre-dame'] },
      { id: 'p1130024', title: 'Palace of Versailles: Entry + Gardens + Trianon', url: `${TQ}versailles-attractions-c66594/tickets-for-palace-of-versailles-entry-ticket-gardens-estate-of-trianon-p1130024/`, kind: 'entry', provider: 'Tiqets', places: ['day-trip-to-versailles'] },
      { id: 'p974746', title: 'Cité des sciences et de l\'industrie: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-cite-des-sciences-et-de-l-industrie-p974746/`, kind: 'entry', provider: 'Cité des sciences', places: ['cite-des-sciences'] },
      { id: 'p982823', title: 'Seine River: Cruise by Bateaux-Mouches', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-seine-river-cruise-by-bateaux-mouches-p982823/`, kind: 'cruise', provider: 'Bateaux-Mouches', places: ['bateaux-mouches-cruise'] },
      { id: 'p1003911', title: 'Seine River: Evening Cruise with Music', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-aperitif-cruise-on-the-seine-p1003911/`, kind: 'cruise', provider: 'Vedettes de Paris', places: ['evening-cruise-on-the-seine'] },
      { id: 'p982924', title: 'Seine River: Dinner Cruise with Live Music', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-dinner-cruise-by-bateaux-mouches-p982924/`, kind: 'cruise', provider: 'Bateaux-Mouches', places: ['seine-dinner-cruise'] },
      { id: 'p1111509', title: 'Disneyland Paris: Admission Ticket', url: `${TQ}marne-la-vallee-attractions-c702/tickets-for-disneyland-paris-admission-p1111509/`, kind: 'entry', provider: 'Disneyland Paris', places: ['disneyland-paris'] },
      // More to book in Paris.
      { id: 'p975456', title: 'Catacombs of Paris: Entry + Audio Guide', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-catacombs-of-paris-and-audio-guide-p975456/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p974598', title: 'Palais Garnier: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-palais-garnier-self-guided-tour-p974598/`, kind: 'entry', provider: 'Opéra de Paris' },
      { id: 'p974146', title: 'Arc de Triomphe: Entry + Rooftop', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-arc-de-triomphe-rooftop-access-p974146/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p974682', title: 'Panthéon: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-pantheon-priority-entrance-p974682/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p974460', title: 'Musée Picasso Paris: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-national-picasso-paris-priority-entrance-p974460/`, kind: 'entry', provider: 'Musée Picasso' },
      { id: 'p1010182', title: 'Musée Marmottan Monet: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-musee-marmottan-monet-p1010182/`, kind: 'entry', provider: 'Musée Marmottan Monet' },
      { id: 'p974974', title: 'Fondation Louis Vuitton: Entry', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-fondation-louis-vuitton-premium-access-p974974/`, kind: 'entry', provider: 'Fondation Louis Vuitton' },
      { id: 'p974024', title: 'Grévin Wax Museum: Entry Ticket', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-grevin-wax-museum-p974024/`, kind: 'entry', provider: 'Grévin' },
      { id: 'p1123121', title: 'Moulin Rouge: Cabaret Show', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-moulin-rouge-cabaret-show-p1123121/`, kind: 'show', provider: 'Moulin Rouge' },
      { id: 'p973977', title: 'Seine River: Cruise by Bateaux Parisiens', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-sightseeing-cruise-on-the-seine-p973977/`, kind: 'cruise', provider: 'Bateaux Parisiens' },
      { id: 'p1129140', title: 'Tootbus Paris: Hop-on Hop-off Bus', url: `${TQ}things-to-do-in-paris-c66746/tickets-for-tootbus-paris-hop-on-hop-off-bus-p1129140/`, kind: 'tour', provider: 'Tootbus' },
      { id: 'p1036036', title: 'Paris: Top 3 Museums Pass', url: `${TQ}things-to-do-in-paris-c66746/paris-top-three-museums-p1036036/`, kind: 'pass', provider: 'Tiqets' },
      { id: 'p1015238', title: 'Paris City Card', url: `${TQ}things-to-do-in-paris-c66746/paris-city-card-p1015238/`, kind: 'pass', provider: 'Tiqets' },
    ],
  },
  // London: checked on Tiqets 2026-12-12, every product on sale that day.
  'london': {
    cityKeys: ['london'],
    products: [
      // Matched to places travellers went to.
      { id: 'p1086991', title: 'Warner Bros. Studio London: Entry + Train Transfer', url: `${TQ}london-attractions-c67458/tickets-for-harry-potter-warner-bros-studio-london-entry-train-transfer-p1086991/`, kind: 'entry', provider: 'Tiqets', places: ['harry-potter-studio-tour'] },
      { id: 'p981472', title: 'London Eye: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-london-eye-standard-entrance-p981472/`, kind: 'entry', provider: 'London Eye', places: ['london-eye'] },
      { id: 'p974054', title: 'Tower of London & Crown Jewels: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-tower-of-london-p974054/`, kind: 'entry', provider: 'Historic Royal Palaces', places: ['tower-of-london'] },
      // More to book in London.
      { id: 'p976342', title: 'Westminster Abbey: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-westminster-abbey-p976342/`, kind: 'entry', provider: 'Westminster Abbey' },
      { id: 'p975047', title: 'St Paul\'s Cathedral: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-st-pauls-cathedral-p975047/`, kind: 'entry', provider: 'St Paul\'s Cathedral' },
      { id: 'p979895', title: 'Tower Bridge: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-tower-bridge-exhibition-p979895/`, kind: 'entry', provider: 'Tower Bridge' },
      { id: 'p974059', title: 'Kensington Palace: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-kensington-palace-p974059/`, kind: 'entry', provider: 'Historic Royal Palaces' },
      { id: 'p1118150', title: 'Churchill War Rooms: Entry + Audio Guide', url: `${TQ}london-attractions-c67458/tickets-for-churchill-war-rooms-entry-audio-guide-p1118150/`, kind: 'entry', provider: 'IWM' },
      { id: 'p975988', title: 'Madame Tussauds London: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-madame-tussauds-london-p975988/`, kind: 'entry', provider: 'Madame Tussauds' },
      { id: 'p974596', title: 'London: Thames Evening Cruise', url: `${TQ}london-attractions-c67458/tickets-for-thames-evening-cruise-p974596/`, kind: 'cruise', provider: 'Tiqets' },
      { id: 'p974403', title: 'Kew Gardens: Entry Ticket', url: `${TQ}london-attractions-c67458/tickets-for-kew-gardens-entry-p974403/`, kind: 'entry', provider: 'Kew Gardens' },
      { id: 'p1102884', title: 'London: Hop-on Hop-off Bus Tour', url: `${TQ}london-attractions-c67458/tickets-for-london-hop-on-hop-off-bus-tour-audio-guide-p1102884/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p975513', title: 'Go City London Explorer Pass', url: `${TQ}london-attractions-c67458/tickets-for-go-city-london-explorer-pass-p975513/`, kind: 'pass', provider: 'Go City' },
    ],
  },
  // New York: checked on Tiqets 2026-12-12, every product on sale that day.
  'new york': {
    cityKeys: ['new york'],
    products: [
      // Matched to places travellers went to.
      { id: 'p974440', title: '9/11 Memorial & Museum: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-9-11-memorial-museum-p974440/`, kind: 'entry', provider: '9/11 Memorial & Museum', places: ['9-11-memorial'] },
      { id: 'p1111440', title: 'American Museum of Natural History: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-american-museum-of-natural-history-amnh-entry-ticket-p1111440/`, kind: 'entry', provider: 'AMNH', places: ['american-museum-of-natural-history'] },
      { id: 'p1086778', title: 'The Met: Skip The Line + Guided Tour', url: `${TQ}new-york-attractions-c260932/tickets-for-the-metropolitan-museum-of-art-skip-the-line-entry-guided-tour-p1086778/`, kind: 'entry', provider: 'Tiqets', places: ['met'] },
      { id: 'p1135654', title: 'Statue of Liberty & Ellis Island: Entry + Ferry', url: `${TQ}new-york-attractions-c260932/tickets-for-statue-of-liberty-ellis-island-entry-ticket-roundtrip-ferry-from-manhattan-p1135654/`, kind: 'entry', provider: 'Tiqets', places: ['statue-of-liberty', 'statue-of-liberty-and-ellis-island'] },
      { id: 'p1134029', title: 'Top of the Rock: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-top-of-the-rock-general-admission-p1134029/`, kind: 'entry', provider: 'Top of the Rock', places: ['top-of-the-rock', 'top-of-the-rock-at-sunset'] },
      { id: 'p986321', title: 'Christmas Spectacular Starring the Radio City Rockettes', url: `${TQ}new-york-attractions-c260932/tickets-for-new-york-city-christmas-spectacular-starring-the-radio-city-rockettes-p986321/`, kind: 'show', provider: 'Radio City', places: ['radio-city-christmas-spectacular'] },
      { id: 'p974402', title: 'Central Park Bike Rentals', url: `${TQ}new-york-attractions-c260932/tickets-for-new-york-city-bike-rentals-p974402/`, kind: 'tour', provider: 'Tiqets', places: ['central-park-bike-ride'] },
      { id: 'p1086695', title: 'Dyker Heights Christmas Lights Tour from Manhattan', url: `${TQ}new-york-attractions-c260932/tickets-for-new-york-dyker-heights-christmas-lights-tour-from-manhattan-p1086695/`, kind: 'tour', provider: 'Tiqets', places: ['dyker-heights-lights', 'dyker-heights-christmas-lights'] },
      // More to book in New York.
      { id: 'p1132665', title: 'Empire State Building: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-empire-state-building-entry-ticket-p1132665/`, kind: 'entry', provider: 'Empire State Building' },
      { id: 'p993845', title: 'Edge NYC: Flex Pass', url: `${TQ}new-york-attractions-c260932/tickets-for-edge-nyc-flex-pass-p993845/`, kind: 'entry', provider: 'Edge' },
      { id: 'p1142597', title: 'SUMMIT One Vanderbilt: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-summit-one-vanderbilt-entry-ticket-p1142597/`, kind: 'entry', provider: 'SUMMIT One Vanderbilt' },
      { id: 'p974081', title: 'MoMA: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-the-museum-of-modern-art-skip-the-line-p974081/`, kind: 'entry', provider: 'MoMA' },
      { id: 'p974093', title: 'Intrepid Museum: Entry Ticket', url: `${TQ}new-york-attractions-c260932/tickets-for-intrepid-sea-air-space-museum-priority-entrance-p974093/`, kind: 'entry', provider: 'Intrepid Museum' },
      { id: 'p974213', title: 'Circle Line Landmarks Cruise', url: `${TQ}new-york-attractions-c260932/tickets-for-new-york-circle-line-landmarks-sightseeing-cruise-p974213/`, kind: 'cruise', provider: 'Circle Line' },
      { id: 'p974212', title: 'Circle Line Harbor Lights Cruise', url: `${TQ}new-york-attractions-c260932/tickets-for-new-york-harbor-lights-cruise-p974212/`, kind: 'cruise', provider: 'Circle Line' },
    ],
  },
  // Rome: checked on Tiqets 2026-12-12, every product on sale that day.
  'rome': {
    cityKeys: ['rome'],
    products: [
      // Matched to places travellers went to.
      { id: 'p1126787', title: 'Colosseum, Arena, Forum & Palatine: Entry + Audio Guide', url: `${TQ}rome-attractions-c71631/colosseum-with-arena-roman-forum-palatine-hill-ticket-audio-guide-p1126787/`, kind: 'entry', provider: 'Tiqets', places: ['colosseum-and-roman-forum', 'colosseum-forum-and-palatine', 'colosseum-kids-tour'] },
      { id: 'p1111450', title: 'Vatican Museums & Sistine Chapel: Fast Track', url: `${TQ}rome-attractions-c71631/tickets-for-vatican-museums-sistine-chapel-fast-track-ticket-p1111450/`, kind: 'entry', provider: 'Tiqets', places: ['vatican-museums', 'vatican-museums-and-sistine-chapel'] },
      // More to book in Rome.
      { id: 'p1111462', title: 'Borghese Gallery: Reserved Entry', url: `${TQ}rome-attractions-c71631/tickets-for-borghese-gallery-reserved-entry-p1111462/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p974329', title: 'Castel Sant\'Angelo: Entry + Audio Guide', url: `${TQ}rome-attractions-c71631/tickets-for-castel-sant-angelo-entry-audio-guide-app-p974329/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p1141200', title: 'Pantheon: Fast Track Ticket', url: `${TQ}rome-attractions-c71631/tickets-for-rome-pantheon-fast-track-ticket-digital-audio-guide-p1141200/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p1131909', title: 'St. Peter\'s Basilica: Dome + Audio Guide', url: `${TQ}rome-attractions-c71631/tickets-for-st-peter-s-basilica-audio-guide-dome-access-via-stairs-p1131909/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p1053152', title: 'Big Bus Rome: Hop-on Hop-off', url: `${TQ}rome-attractions-c71631/tickets-for-big-bus-rome-hop-on-hop-off-tour-p1053152/`, kind: 'tour', provider: 'Big Bus' },
      { id: 'p978171', title: 'Catacombs: Guided Tour + Transfer', url: `${TQ}rome-attractions-c71631/tickets-for-rome-catacombs-guided-tour-transfer-p978171/`, kind: 'tour', provider: 'Tiqets' },
    ],
  },
  // Tokyo: checked on Tiqets 2026-12-12, every product on sale that day.
  'tokyo': {
    cityKeys: ['tokyo'],
    products: [
      // Matched to places travellers went to.
      { id: 'p994769', title: 'teamLab Planets Tokyo: Entry Ticket', url: `${TQ}tokyo-attractions-c72181/tickets-for-teamlab-planets-tokyo-p994769/`, kind: 'entry', provider: 'teamLab', places: ['teamlab-planets'] },
      // More to book in Tokyo.
      { id: 'p1012565', title: 'Tokyo Skytree: Entry Ticket', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-skytree-p1012565/`, kind: 'entry', provider: 'Tokyo Skytree' },
      { id: 'p1016650', title: 'Tokyo Tower: Observatory Ticket', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-tower-observatory-admission-ticket-p1016650/`, kind: 'entry', provider: 'Tokyo Tower' },
      { id: 'p1122478', title: 'Tokyo Disneyland: 1-Day Passport', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-disneyland-resort-tokyo-disneyland-1-day-passport-p1122478/`, kind: 'entry', provider: 'Tokyo Disney Resort' },
      { id: 'p1122437', title: 'Tokyo DisneySea: 1-Day Passport', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-disney-resort-tokyo-disneysea-1-day-passport-p1122437/`, kind: 'entry', provider: 'Tokyo Disney Resort' },
      { id: 'p1129130', title: 'Mount Fuji: Full-Day Tour from Tokyo', url: `${TQ}tokyo-attractions-c72181/tickets-for-mount-fuji-full-day-guided-tour-from-tokyo-p1129130/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p1142165', title: 'Sumo Show + Dinner', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-sumo-show-dinner-p1142165/`, kind: 'show', provider: 'Tiqets' },
      { id: 'p1121316', title: 'Tokyo Bay: Yakatabune Dinner Cruise', url: `${TQ}tokyo-attractions-c72181/tickets-for-tokyo-bay-yakatabune-cruise-live-show-meal-p1121316/`, kind: 'cruise', provider: 'Tiqets' },
    ],
  },
  // Lisbon: checked on Tiqets 2026-12-13, every product on sale that day.
  'lisbon': {
    cityKeys: ['lisbon', 'sintra', 'cascais'],
    products: [
      // Matched to places or experiences travellers have.
      { id: 'p1012358', title: 'Jerónimos Monastery: Entry Ticket', url: `${TQ}lisbon-attractions-c76528/tickets-for-jeronimos-monastery-entry-p1012358/`, kind: 'entry', provider: 'Tiqets', places: ['jeronimos-monastery'] },
      { id: 'p1013486', title: 'Belém Tower + Jerónimos Monastery', url: `${TQ}lisbon-attractions-c76528/the-belem-bundle-p1013486/`, kind: 'entry', provider: 'Tiqets', places: ['jeronimos-monastery-and-belem-tower'] },
      { id: 'p1025946', title: 'Sintra, Pena Palace & Quinta da Regaleira: Day Trip', url: `${TQ}lisbon-attractions-c76528/tickets-for-sintra-pena-palace-and-quinta-da-regaleira-guided-tour-from-lisbon-p1025946/`, kind: 'tour', provider: 'Tiqets', places: ['day-trip-to-sintra-and-pena-palace'] },
      { id: 'p1116513', title: 'Lisbon: Live Fado Show with Port Wine', url: `${TQ}lisbon-attractions-c76528/tickets-for-lisbon-live-fado-show-with-port-wine-p1116513/`, kind: 'show', provider: 'Tiqets', experience: /\bfado\b/i },
      // More to book in Lisbon.
      { id: 'p1012361', title: 'Belém Tower: Entry Ticket', url: `${TQ}lisbon-attractions-c76528/tickets-for-belem-tower-p1012361/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p975260', title: 'Oceanário de Lisboa: Entry Ticket', url: `${TQ}lisbon-attractions-c76528/tickets-for-oceanario-de-lisboa-p975260/`, kind: 'entry', provider: 'Oceanário de Lisboa' },
      { id: 'p1125357', title: 'São Jorge Castle: Entry + Audio Guide', url: `${TQ}lisbon-attractions-c76528/tickets-for-sao-jorge-castle-entry-ticket-audio-guide-p1125357/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p1106027', title: 'Quinta da Regaleira: Entry + Audio Guide', url: `${TQ}sintra-attractions-c76496/tickets-for-quinta-da-regaleira-entry-digital-audio-guide-p1106027/`, kind: 'entry', provider: 'Tiqets' },
      { id: 'p974847', title: 'Lisboa Card: 51 Attractions + Transport', url: `${TQ}lisbon-attractions-c76528/tickets-for-lisbon-card-p974847/`, kind: 'pass', provider: 'Lisboa Card' },
      { id: 'p1099561', title: 'Tagus River Sunset Cruise with Drinks', url: `${TQ}lisbon-attractions-c76528/tickets-for-lisbon-tagus-river-sunset-cruise-with-drinks-p1099561/`, kind: 'cruise', provider: 'Tiqets' },
      { id: 'p1125213', title: 'Tagus River Dinner Cruise + Fado Show', url: `${TQ}lisbon-attractions-c76528/tickets-for-lisbon-tagus-river-dinner-cruise-fado-show-p1125213/`, kind: 'cruise', provider: 'Tiqets' },
      { id: 'p1114883', title: 'Lisbon: Hop-on Hop-off Bus Tour', url: `${TQ}lisbon-attractions-c76528/tickets-for-classic-hop-on-hop-off-bus-tour-audio-guide-p1114883/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p1118193', title: 'Lisbon: Tram 28 Route by Tuk Tuk', url: `${TQ}lisbon-attractions-c76528/tickets-for-lisbon-guided-tram-28-route-tuk-tuk-tour-p1118193/`, kind: 'tour', provider: 'Tiqets' },
    ],
  },
  // Amsterdam: checked on Tiqets 2026-12-13, every product on sale that day.
  'amsterdam': {
    cityKeys: ['amsterdam', 'lisse'],
    products: [
      // Matched to places or experiences travellers have.
      { id: 'p974079', title: 'Van Gogh Museum: Entry Ticket', url: `${TQ}amsterdam-attractions-c75061/tickets-for-van-gogh-museum-p974079/`, kind: 'entry', provider: 'Van Gogh Museum', places: ['van-gogh-museum'] },
      { id: 'p1135171', title: 'Rijksmuseum: Entry Ticket', url: `${TQ}amsterdam-attractions-c75061/tickets-for-rijksmuseum-entry-ticket-p1135171/`, kind: 'entry', provider: 'Rijksmuseum', places: ['rijksmuseum'] },
      { id: 'p1073901', title: 'Rijksmuseum & Van Gogh Museum: Guided Tour', url: `${TQ}amsterdam-attractions-c75061/tickets-for-rijksmuseum-van-gogh-museum-semi-private-guided-tour-in-english-p1073901/`, kind: 'tour', provider: 'Tiqets', places: ['rijksmuseum-and-van-gogh-museum'] },
      { id: 'p706076', title: 'NEMO Science Museum: Entry Ticket', url: `${TQ}amsterdam-attractions-c75061/tickets-for-nemo-science-museum-p706076/`, kind: 'entry', provider: 'NEMO', places: ['nemo-science-museum'] },
      { id: 'p1111417', title: 'Keukenhof: Entry + Bus from Amsterdam', url: `${TQ}lisse-attractions-c260931/tickets-for-keukenhof-entry-ticket-bus-transport-p1111417/`, kind: 'entry', provider: 'Tiqets', places: ['keukenhof-tulip-gardens'] },
      { id: 'p1135497', title: 'Amsterdam: 1-Hour Canal Cruise', url: `${TQ}amsterdam-attractions-c75061/tickets-for-traditional-1-hour-canal-cruise-p1135497/`, kind: 'cruise', provider: 'Tiqets', places: ['canal-cruise', 'canal-boat-cruise'] },
      { id: 'p1104097', title: 'A\'DAM Lookout: Entry + 1 Drink', url: `${TQ}amsterdam-attractions-c75061/tickets-for-adam-lookout-entry-1-drink-p1104097/`, kind: 'entry', provider: 'A\'DAM Lookout', places: ['ferry-to-amsterdam-noord-and-the-a-dam-lookout'] },
      // More to book in Amsterdam.
      { id: 'p703726', title: 'Heineken Experience: Entry Ticket', url: `${TQ}amsterdam-attractions-c75061/tickets-for-heineken-experience-p703726/`, kind: 'entry', provider: 'Heineken Experience' },
      { id: 'p974351', title: 'Zaanse Schans: Tour from Amsterdam + Cheese Tasting', url: `${TQ}amsterdam-attractions-c75061/tickets-for-zaanse-schans-guided-or-self-guided-tour-from-amsterdam-dutch-cheese-tasting-p974351/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p974431', title: 'Moco Museum: Entry + Audio Guide', url: `${TQ}amsterdam-attractions-c75061/tickets-for-moco-museum-amsterdam-entry-p974431/`, kind: 'entry', provider: 'Moco Museum' },
      { id: 'p974600', title: 'Royal Palace Amsterdam: Entry + Audio Guide', url: `${TQ}amsterdam-attractions-c75061/tickets-for-royal-palace-amsterdam-fast-track-audio-guide-p974600/`, kind: 'entry', provider: 'Royal Palace' },
      { id: 'p706037', title: 'ARTIS Royal Zoo: Entry Ticket', url: `${TQ}amsterdam-attractions-c75061/tickets-for-artis-amsterdam-royal-zoo-entry-p706037/`, kind: 'entry', provider: 'ARTIS' },
      { id: 'p1093731', title: 'Amsterdam: Bike Rental', url: `${TQ}amsterdam-attractions-c75061/tickets-for-amsterdam-bike-rental-p1093731/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p1116652', title: 'Evening Canal Cruise with Drinks & Cheese', url: `${TQ}amsterdam-attractions-c75061/tickets-for-amsterdam-evening-canal-cruise-with-drinks-cheese-p1116652/`, kind: 'cruise', provider: 'Tiqets' },
    ],
  },
  // Barcelona: checked on Tiqets 2026-12-13, every product on sale that day.
  'barcelona': {
    cityKeys: ['barcelona'],
    products: [
      // Matched to places or experiences travellers have.
      { id: 'p1111400', title: 'Sagrada Familia: Fast Track Ticket', url: `${TQ}barcelona-attractions-c66342/tickets-for-sagrada-familia-entry-ticket-p1111400/`, kind: 'entry', provider: 'Tiqets', places: ['sagrada-familia'] },
      { id: 'p1111514', title: 'Park Güell: Entry + Audio Guide', url: `${TQ}barcelona-attractions-c66342/tickets-for-park-guell-entry-ticket-audio-guide-p1111514/`, kind: 'entry', provider: 'Tiqets', places: ['park-guell'] },
      { id: 'p1111363', title: 'Casa Batlló: Entry Ticket', url: `${TQ}barcelona-attractions-c66342/tickets-for-casa-batllo-entry-ticket-p1111363/`, kind: 'entry', provider: 'Casa Batlló', places: ['casa-batllo-and-the-eixample'] },
      // More to book in Barcelona.
      { id: 'p973460', title: 'Casa Milà - La Pedrera: Entry + Audio Guide', url: `${TQ}barcelona-attractions-c66342/tickets-for-la-pedrera-essential-p973460/`, kind: 'entry', provider: 'La Pedrera' },
      { id: 'p1141201', title: 'FC Barcelona Museum: Immersive Tour', url: `${TQ}barcelona-attractions-c66342/tickets-for-fc-barcelona-museum-barca-immersive-tour-entry-ticket-audio-guide-p1141201/`, kind: 'entry', provider: 'FC Barcelona' },
      { id: 'p1122803', title: 'Montserrat: Guided Tour from Barcelona', url: `${TQ}barcelona-attractions-c66342/tickets-for-montserrat-guided-tour-from-barcelona-p1122803/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p974325', title: 'Barcelona Bus Turístic: Hop-on Hop-off', url: `${TQ}barcelona-attractions-c66342/tickets-for-hop-on-hop-off-bus-barcelona-p974325/`, kind: 'tour', provider: 'Barcelona Bus Turístic' },
    ],
  },
  // Copenhagen: checked on Tiqets 2026-12-13, every product on sale that day.
  'copenhagen': {
    cityKeys: ['copenhagen'],
    products: [
      // Matched to places or experiences travellers have.
      { id: 'p1121827', title: 'Tivoli Gardens: Entry Ticket', url: `${TQ}copenhagen-attractions-c113/tickets-for-tivoli-gardens-entry-ticket-p1121827/`, kind: 'entry', provider: 'Tivoli', places: ['tivoli-gardens'] },
      { id: 'p1123553', title: 'Rosenborg Castle: Guided Visit + Canal Tour', url: `${TQ}copenhagen-attractions-c113/tickets-for-rosenborg-castle-guided-visit-canal-tour-p1123553/`, kind: 'tour', provider: 'Tiqets', places: ['rosenborg-castle'] },
      { id: 'p1086332', title: 'Copenhagen: Classic Canal Tour', url: `${TQ}copenhagen-attractions-c113/tickets-for-copenhagen-stromma-canal-tour-p1086332/`, kind: 'cruise', provider: 'Stromma', places: ['canal-tour-from-nyhavn'] },
      // More to book in Copenhagen.
      { id: 'p991370', title: 'Kronborg Castle: Entry Ticket', url: `${TQ}helsingr-attractions-c65326/tickets-for-kronborg-castle-p991370/`, kind: 'entry', provider: 'Kronborg Castle' },
      { id: 'p1123626', title: 'Christiansborg Palace: Guided Tour', url: `${TQ}copenhagen-attractions-c113/tickets-for-christiansborg-palace-guided-tour-p1123626/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p1068607', title: 'Copenhagen Card DISCOVER', url: `${TQ}copenhagen-attractions-c113/tickets-for-copenhagen-card-discover-p1068607/`, kind: 'pass', provider: 'Copenhagen Card' },
      { id: 'p975081', title: 'Copenhagen: Hop-on Hop-off Bus', url: `${TQ}copenhagen-attractions-c113/tickets-for-hop-on-hop-off-bus-copenhagen-p975081/`, kind: 'tour', provider: 'Red Sightseeing' },
    ],
  },
  // Sydney: checked on Tiqets 2026-12-13, every product on sale that day.
  'sydney': {
    cityKeys: ['sydney', 'blue mountains'],
    products: [
      // Matched to places or experiences travellers have.
      { id: 'p1013942', title: 'Sydney Opera House: Backstage Tour + Breakfast', url: `${TQ}sydney-attractions-c60400/tickets-for-sydney-opera-house-backstage-tour-with-breakfast-p1013942/`, kind: 'tour', provider: 'Sydney Opera House', places: ['sydney-opera-house-tour'] },
      { id: 'p1062880', title: 'Taronga Zoo Sydney: Entry Ticket', url: `${TQ}sydney-attractions-c60400/tickets-for-taronga-zoo-sydney-p1062880/`, kind: 'entry', provider: 'Taronga Zoo', places: ['taronga-zoo'] },
      // More to book in Sydney.
      { id: 'p1039839', title: 'Sydney Harbour: Sightseeing Cruise', url: `${TQ}sydney-attractions-c60400/tickets-for-sydney-harbour-sightseeing-cruise-p1039839/`, kind: 'cruise', provider: 'Tiqets' },
      { id: 'p1015736', title: 'Sydney Harbour: Discovery Cruise + Lunch', url: `${TQ}sydney-attractions-c60400/tickets-for-sydney-harbour-discovery-cruise-with-bbq-lunch-p1015736/`, kind: 'cruise', provider: 'Tiqets' },
      { id: 'p1126343', title: 'Blue Mountains: Half-Day Tour + Scenic World', url: `${TQ}sydney-attractions-c60400/tickets-for-blue-mountains-half-day-tour-from-sydney-scenic-world-rides-p1126343/`, kind: 'tour', provider: 'Tiqets' },
      { id: 'p977113', title: 'SEA LIFE Sydney Aquarium: Entry Ticket', url: `${TQ}sydney-attractions-c60400/tickets-for-sea-life-sydney-aquarium-p977113/`, kind: 'entry', provider: 'SEA LIFE' },
      { id: 'p977179', title: 'Sydney Tower Eye: Entry Ticket', url: `${TQ}sydney-attractions-c60400/tickets-for-sydney-tower-eye-p977179/`, kind: 'entry', provider: 'Sydney Tower Eye' },
    ],
  },
  // Mexico City: checked 2026-12-13. Every Tiqets product there (Frida Kahlo, Anthropology Museum,
  // Chapultepec, Xochimilco, lucha libre, Teotihuacán) was "Temporarily unavailable", so nothing is listed.
  'mexico city': { cityKeys: ['mexico city'], products: [] },
};

/** The catalog a city key falls under ("la jolla" → San Diego's), if any. */
function catalogFor(cityKey: string): TicketProduct[] {
  for (const c of Object.values(CATALOG)) if (c.cityKeys.includes(cityKey)) return c.products;
  return [];
}

/** The towns filed with a city in the catalog ("la jolla" → every San Diego key), or just the town itself. */
export function cityGroup(cityKey: string): string[] {
  for (const c of Object.values(CATALOG)) if (c.cityKeys.includes(cityKey)) return c.cityKeys;
  return [cityKey];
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

/** Every checked ticket product in a city (Ask AI's experiences lookup). */
export const ticketsInCity = (cityKey: string) => catalogFor(cityKey.trim().toLowerCase());

/** Products in a city that aren't a place or experience travellers already have: listed on their own. */
export const moreTickets = (cityKey: string) => catalogFor(cityKey).filter((p) => !p.places && !p.experience);

export const KIND_LABEL: Record<TicketKind, string> = { entry: 'Entry ticket', cruise: 'Cruise', tour: 'Tour', thrill: 'Thrill ride', show: 'Show', pass: 'City pass' };
