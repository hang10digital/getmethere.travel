/**
 * Which places belong in the public index (city pages, Things to do, Explore, list ideas).
 *
 * People put everyday stops in their trips too: a barber, the gym, a dentist, a laundromat, a friend's
 * house. Those stay on the traveller's own trip, but other travellers shouldn't find them when they
 * browse a city. How we tell, in order:
 *  1. An admin's choice for that place (Admin → Content → Hidden places, or "Hide" on its page):
 *     site_content kind "place", key "<city key>/<slug>", data.hidden true (hide) or false (show anyway).
 *  2. Google's place types, read when the place was picked from Google's suggestions and kept on the
 *     item as our own yes/no (details.everyday; Google's types themselves aren't stored). A travel type (museum, restaurant, park…) always wins over an everyday one,
 *     so a hotel that also lists a gym stays in.
 *  3. The name, read with plain rules: words like "barber", "dentist", "laundromat", well-known
 *     everyday chains ("Planet Fitness", "CVS"), and someone's home ("Mom's house").
 *     A travel word in the name ("Wells Fargo Museum") keeps it in, except for chains and homes.
 *
 * The rules lean towards keeping a place: a wrongly hidden museum is worse than a gym slipping through,
 * which an admin can hide in one tap.
 */
/** Google place types for everyday errands and services (Places API (New) "Table A" types). */
const EVERYDAY_TYPES = new Set([
  // Hair, nails, fitness
  'barber_shop', 'hair_salon', 'hair_care', 'nail_salon', 'beauty_salon', 'gym', 'fitness_center',
  // Health
  'dentist', 'dental_clinic', 'doctor', 'pharmacy', 'drugstore', 'physiotherapist', 'chiropractor', 'medical_lab',
  'medical_clinic', 'general_hospital', 'hospital', 'veterinary_care', 'optician', 'skin_care_clinic',
  // Errands and services
  'laundry', 'dry_cleaner', 'bank', 'atm', 'post_office', 'accounting', 'lawyer', 'insurance_agency',
  'real_estate_agency', 'tax_preparation_service', 'consultant', 'employment_agency', 'storage', 'self_storage',
  'moving_company', 'locksmith', 'plumber', 'electrician', 'painter', 'roofing_contractor', 'general_contractor',
  'telecommunications_service_provider', 'funeral_home', 'courier_service', 'child_care_agency', 'pet_care',
  // Cars
  'car_repair', 'car_wash', 'car_dealer', 'gas_station', 'electric_vehicle_charging_station', 'parking', 'parking_lot', 'parking_garage',
  // Everyday shops
  'supermarket', 'grocery_store', 'convenience_store', 'hardware_store', 'home_improvement_store', 'auto_parts_store',
  'cell_phone_store', 'electronics_store', 'discount_store', 'warehouse_store', 'pet_store', 'furniture_store', 'home_goods_store',
  // Offices, schools, homes
  'corporate_office', 'coworking_space', 'local_government_office', 'embassy', 'police', 'fire_station', 'courthouse',
  'school', 'primary_school', 'secondary_school', 'preschool', 'apartment_building', 'apartment_complex',
  'condominium_complex', 'housing_complex', 'single_family_residence', 'premise', 'subpremise', 'street_address',
]);

/** Google types that make a place worth listing, whatever else it is. */
const TRAVEL_TYPES = new Set([
  'tourist_attraction', 'museum', 'art_gallery', 'park', 'national_park', 'state_park', 'amusement_park', 'zoo', 'aquarium',
  'beach', 'hiking_area', 'garden', 'botanical_garden', 'historical_landmark', 'historical_place', 'monument', 'church',
  'place_of_worship', 'hindu_temple', 'mosque', 'synagogue', 'castle', 'cultural_landmark', 'cultural_center',
  'performing_arts_theater', 'concert_hall', 'opera_house', 'stadium', 'marina', 'observation_deck', 'visitor_center',
  'tour_agency', 'travel_agency', 'lodging', 'hotel', 'hostel', 'resort_hotel', 'campground', 'bed_and_breakfast',
  'restaurant', 'cafe', 'coffee_shop', 'bakery', 'bar', 'pub', 'wine_bar', 'night_club', 'winery', 'brewery', 'food',
  'market', 'farmers_market', 'spa', 'ski_resort', 'water_park', 'casino', 'shopping_mall', 'plaza', 'event_venue',
]);

/** Everyday words in a name. Checked whole-word, any case. */
const EVERYDAY_WORDS = new RegExp(
  '\\b(' +
    [
      // Hair, nails, fitness
      'barbers?', 'barber ?shop', 'hair ?(salon|dresser|cut)s?', 'haircut', 'nail (salon|bar|spa)', 'nails', 'manicure', 'pedicure',
      'blow ?dry', 'blowout', 'gym', 'fitness', 'crossfit', 'personal trainer',
      // Health
      'dentist', 'dental', 'orthodont\\w*', 'doctor', "doctor's", 'dr\\.? appointment', 'physio(therapy)?', 'physical therapy',
      'chiropract\\w*', 'urgent care', 'walk-in clinic', 'medical (center|centre|clinic)', 'pharmacy', 'optometrist',
      'eye doctor', 'vet', 'veterinar\\w*', 'blood test', 'lab work',
      // Errands and services
      'laundromat', 'laundrette', 'launderette', 'laundry (service|day|run)', 'do laundry', 'wash (and|&|n) fold', 'dry clean\\w*',
      'atm', 'bank branch', 'post office', 'usps', 'fedex', 'ups store', 'dmv', 'storage unit', 'self storage', 'u-?haul',
      'car wash', 'auto repair', 'oil change', 'mechanic', 'tire shop', 'tyre shop', 'gas station', 'petrol station',
      'parking (lot|garage)', 'car park', 'embassy', 'consulate', 'visa appointment',
      // Work and school
      'coworking', 'co-working', 'wework', 'regus', 'head office', 'office (visit|day)', 'work meeting', 'business meeting', 'team meeting', 'appointment', 'interview',
      'daycare', 'day care', 'preschool', 'kindergarten', '(elementary|primary|middle|high|secondary) school', 'school (run|pick ?up|drop ?off)',
      // Everyday shops
      'grocery', 'groceries', 'supermarket', 'convenience store', 'hardware store',
    ].join('|') +
    ')\\b',
  'i',
);

/** Everyday chains. A travel word in the name doesn't save these ("Whole Foods Market"). */
const CHAINS =
  /\b(planet fitness|24 hour fitness|anytime fitness|la fitness|gold'?s gym|equinox|orangetheory|snap fitness|pure ?gym|the gym group|cvs|walgreens|rite aid|duane reade|boots pharmacy|great clips|supercuts|sport clips|costco|walmart|sam'?s club|trader joe'?s|whole foods|safeway|kroger|ralphs|vons|albertsons|publix|aldi|lidl|tesco|sainsbury'?s|asda|home depot|lowe'?s|ikea|best buy|staples|office depot|jiffy lube|autozone|kinko'?s|wells fargo|bank of america|chase bank|citibank|barclays bank|hsbc bank)\b/i;

/** Family and friends, whose homes people stay at or visit. */
const KIN = "(mom|mum|mam|dad|mother|father|grandma|grandpa|granny|nana|nan|parents|in-laws|aunt|auntie|uncle|cousin|sister|brother|friend|friends|bf|gf|boyfriend|girlfriend)";

/**
 * Someone's home or the plain word for one: "Mom's house", "Sam's apartment", "Home", "Our flat". A famous
 * person's house ("Neruda's house") is a sight, so "<name>'s house/home" alone isn't enough.
 */
const HOMES = new RegExp(
  `^(home|work|office|my office|gym|the gym|bank|the bank|laundry)$` +
    `|^(my|our|his|her|their) (house|home|apartment|apt|flat|condo|place|office|work)\\b` +
    `|\\b${KIN}['’]?s?['’]?s? (house|home|apartment|apt|flat|condo|place)\\b` +
    `|^[\\p{L}-]+['’]s (apartment|apt|flat|condo)$`,
  'iu',
);

/** A travel word in a name keeps an everyday-word match in ("Barber Museum", "Gym at Muscle Beach"). */
const TRAVEL_WORDS =
  /\b(museum|gallery|park|beach|tour|zoo|garden|gardens|cathedral|church|temple|castle|palace|aquarium|trail|monument|memorial|tower|bridge|cove|pier|harbou?r|island|falls|lake|mountain|hotel|resort|restaurant|caf[eé]|bar|brewery|winery|spa|theatre|theater|historic|old town|lookout|viewpoint|village|waters?)\b/i;

export type TravelCheck = { travel: boolean; reason?: string };

/** What the rules say about a place by its name and Google types, before any admin choice. */
export function checkTravelPlace(name: string, types?: string[]): TravelCheck {
  const n = name.trim();
  if (!n) return { travel: true };
  if (types?.length) {
    if (types.some((t) => TRAVEL_TYPES.has(t))) return { travel: true };
    const everyday = types.find((t) => EVERYDAY_TYPES.has(t));
    if (everyday) return { travel: false, reason: `Google lists it as ${everyday.replace(/_/g, ' ')}` };
  }
  const chain = n.match(CHAINS);
  if (chain) return { travel: false, reason: `everyday chain (${chain[0]})` };
  if (HOMES.test(n)) return { travel: false, reason: 'someone’s home or work' };
  const word = n.match(EVERYDAY_WORDS);
  // The travel word must be outside the everyday phrase: "Nail bar" is still a nail salon.
  if (word && !TRAVEL_WORDS.test(n.replace(word[0], ' '))) return { travel: false, reason: `name says “${word[0].toLowerCase()}”` };
  return { travel: true };
}


/** Our yes/no from Google's types at pick time: true everyday, false travel, undefined when they don't say. */
export function everydayFromTypes(types: string[] | undefined): boolean | undefined {
  if (!types?.length) return undefined;
  if (types.some((t) => TRAVEL_TYPES.has(t))) return false;
  return types.some((t) => EVERYDAY_TYPES.has(t)) ? true : undefined;
}
