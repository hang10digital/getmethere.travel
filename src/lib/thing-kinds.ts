/**
 * What kind of place a thing to do is, finer than the six plan types: restaurants, tacos, cafés, bars,
 * breweries and the rest for eating and drinking, and beaches, parks, museums, views and so on for
 * everything else. Worked out from the place's name and what travellers said they did there
 * ("Tasting menu in Del Mar", "Rooftop drinks"), then their tips, so it needs no extra data.
 *
 * Each place gets one kind (the first rule that fits), so counts add up. Cuisines are separate and a
 * place can have several ("Fish tacos" is Mexican and Seafood).
 */
/** What the kinds read: a place, or a trip item shaped like one. */
export type KindSubject = { title: string; doing?: string[]; tips: { text: string }[]; subtype: string };

export type KindGroup = 'eat' | 'do';
export const GROUPS: { value: KindGroup; label: string }[] = [
  { value: 'eat', label: 'Eat & drink' },
  { value: 'do', label: 'See & do' },
];

export type Kind = { value: string; label: string; group: KindGroup; words?: RegExp };

/** In matching order: the first that fits wins. The last of each group is its catch-all. */
const EAT: Kind[] = [
  { value: 'shows', label: 'Shows & sports', group: 'do', words: /\b(theat(re|er)|comedy|opera|ballet|symphony|stadium|ballpark|game night|(padres|baseball|football|soccer|hockey|basketball) game|sports?)\b/i },
  { value: 'music', label: 'Clubs & live music', group: 'eat', words: /\b(night ?clubs?|clubbing|dancing|live music|concerts?|jazz|gig|dj)\b/i },
  { value: 'markets', label: 'Markets & food halls', group: 'eat', words: /\b(markets?|food hall|mercado)\b/i },
  { value: 'beer', label: 'Breweries & wine', group: 'eat', words: /\b(beers?|brew(ery|eries|ing|pub)?|taproom|tasting flight|ipa|winer(y|ies)|wine tasting|distiller(y|ies))\b/i },
  { value: 'coffee', label: 'Cafés & bakeries', group: 'eat', words: /\b(caf[eé]s?|coffee|espresso|roasters?|bakery|bakeries|patisserie|tea ?house)\b/i },
  { value: 'brunch', label: 'Breakfast & brunch', group: 'eat', words: /\b(breakfast|brunch|pancakes?|waffles?)\b/i },
  { value: 'sweets', label: 'Desserts & ice cream', group: 'eat', words: /\b(desserts?|ice cream|gelato|donuts?|doughnuts?|churros?|cookies?|chocolate|sweets|cakes?)\b/i },
  { value: 'bars', label: 'Bars & cocktails', group: 'eat', words: /\b(bars?|drinks|cocktails?|lounge|pubs?|speakeasy|tavern|saloon|happy hour|arcade|tiki)\b/i },
  { value: 'casual', label: 'Casual eats', group: 'eat', words: /\b(tacos?|taqueria|taco shop|burritos?|burgers?|cheeseburger|pizza|pizzeria|slices?|bbq|barbecue|sandwich(es)?|deli|food trucks?|street food|hot dogs?|fish (and|&) chips|lunch)\b/i },
  { value: 'fine', label: 'Fine dining', group: 'eat', words: /\b(tasting menu|michelin|omakase|fine dining|chef'?s table|special occasion)\b/i },
  { value: 'restaurants', label: 'Restaurants', group: 'eat' },
];

const DO: Kind[] = [
  { value: 'shows', label: 'Shows & sports', group: 'do', words: /\b(theat(re|er)|comedy|opera|ballet|symphony|stadium|ballpark|concerts?)\b/i },
  { value: 'theme', label: 'Theme parks', group: 'do', words: /\b(legoland|disney\w*|theme park|amusement|water ?park|six flags|universal studios|belmont park|seaworld|sea world)\b/i },
  { value: 'animals', label: 'Zoos & aquariums', group: 'do', words: /\b(zoo|aquarium|safari|wildlife|whale watching)\b/i },
  { value: 'water', label: 'On the water', group: 'do', words: /\b(kayak\w*|surf\w*|paddle ?board\w*|sup|snorkel\w*|scuba|div(e|ing)|sail\w*|cruises?|boat\w*|ferry|jet ?ski|harbou?r tour)\b/i },
  { value: 'museums', label: 'Museums & galleries', group: 'do', words: /\b(museums?|galler(y|ies)|science cent(er|re)|planetarium|exhibit\w*)\b/i },
  { value: 'beaches', label: 'Beaches & coast', group: 'do', words: /\b(beach(es)?|cove|tide ?pools?|caves?|cliffs?|pier|shores?|boardwalk|coast)\b/i },
  { value: 'hikes', label: 'Walks & hikes', group: 'do', words: /\b(hikes?|hiking|trails?|canyon|mountain|peak|rock|walks?)\b/i },
  { value: 'views', label: 'Views & sunsets', group: 'do', words: /\b(views?|viewpoint|lookout|overlook|sunsets?|observation|sky ?deck|gliderport|tower)\b/i },
  { value: 'parks', label: 'Parks & gardens', group: 'do', words: /\b(parks?|gardens?|botanic\w*|flower fields|reserve)\b/i },
  { value: 'shopping', label: 'Shopping', group: 'do', words: /\b(shop\w*|mall|outlets?|boutiques?|seaport village|bazaar)\b/i },
  { value: 'landmarks', label: 'Landmarks & history', group: 'do', words: /\b(missions?|basilica|cathedral|church|monument|memorial|historic\w*|old town|lighthouse|castle|palace|house|institute|bridge|hotel del)\b/i },
  { value: 'neighbourhoods', label: 'Neighbourhoods', group: 'do', words: /\b(quarter|village|little italy|chinatown|district|downtown|station|barrio)\b/i },
  { value: 'tours', label: 'Tours & activities', group: 'do' },
];

/** Every kind once, eat first, for filters and links. */
export const KINDS: Kind[] = [...new Map([...EAT, ...DO].map((k) => [k.value, k])).values()];
const BY_VALUE = new Map(KINDS.map((k) => [k.value, k]));
export const kindNamed = (value: string) => BY_VALUE.get(value);

const DEFAULT: Record<string, string> = { beach: 'beaches', hike: 'hikes', museum: 'museums', food: 'restaurants', nightlife: 'bars' };

const strong = (p: Pick<KindSubject, 'title' | 'doing'>) => [p.title, ...(p.doing ?? [])].join(' · ');
const all = (p: Pick<KindSubject, 'title' | 'doing' | 'tips'>) => [strong(p), ...p.tips.map((t) => t.text)].join(' · ');

/**
 * The kind of a place. Food and nightlife places only become eating and drinking kinds (or a show),
 * so "Hodad's in Ocean Beach" is a burger place, not a beach; everything else only the See & do kinds.
 */
export function kindOf(p: KindSubject): Kind {
  const text = strong(p);
  const eating = p.subtype === 'food' || p.subtype === 'nightlife';
  if (!eating) {
    const fixed = DEFAULT[p.subtype];
    // A beach, hike or museum stays one, unless it's really an aquarium or a surf school.
    const rules = fixed ? DO.filter((k) => k.value === 'animals' || k.value === 'water' || k.value === 'theme') : DO;
    return rules.find((k) => k.words?.test(text)) ?? BY_VALUE.get(fixed ?? 'tours')!;
  }
  const hit = EAT.find((k) => k.words?.test(text));
  if (hit) return hit;
  // Nothing in the name or plan: the tips can still say ("Get the bacon cheeseburger").
  const tips = p.tips.map((t) => t.text).join(' · ');
  const fromTips = EAT.find((k) => TIP_KINDS[p.subtype]?.includes(k.value) && k.words?.test(tips));
  return fromTips ?? BY_VALUE.get(DEFAULT[p.subtype])!;
}

/** Kinds a tip can decide. Not bars for food ("rooftop bar after" is about somewhere else). */
const TIP_KINDS: Record<string, string[]> = {
  food: ['coffee', 'brunch', 'sweets', 'beer', 'casual', 'fine'],
  nightlife: ['music', 'beer', 'bars'],
};

export const isEating = (k: Kind) => k.group === 'eat';

// ---------- Cuisines ----------

export const CUISINES: { value: string; label: string; words: RegExp }[] = [
  { value: 'mexican', label: 'Mexican', words: /\b(mexican|tacos?|taqueria|burritos?|adobada|al pastor|carne asada|tortillas?|margaritas?|enchiladas?|quesadillas?|tamales?|mole|cantina|baja)\b/i },
  { value: 'seafood', label: 'Seafood', words: /\b(seafoods?|fish|oysters?|lobster|crab|poke|shrimp|prawns?|ceviche|clams?|mussels|scallops?|chowder)\b/i },
  { value: 'italian', label: 'Italian', words: /\b(italian|pizza|pizzeria|pasta|trattoria|osteria|risotto|gelato|red-sauce|cannoli)\b/i },
  { value: 'japanese', label: 'Japanese & sushi', words: /\b(japanese|sushi|sashimi|ramen|izakaya|omakase|udon|yakitori|tempura)\b/i },
  { value: 'asian', label: 'Other Asian', words: /\b(thai|vietnamese|pho|banh mi|chinese|dim sum|dumplings?|korean|kbbq|indian|curry|filipino|asian|noodles?)\b/i },
  { value: 'american', label: 'American & BBQ', words: /\b(american|bbq|barbecue|burgers?|cheeseburger|steak\w*|ribs|smokehouse|diner|fried chicken|grits|wings)\b/i },
  { value: 'veggie', label: 'Vegetarian friendly', words: /\b(vegan|vegetarian|plant-based|salads?|a[cç]a[ií]|veggie)\b/i },
];

/** The cuisines a place serves, from its name, what travellers ate and their tips. Only for eating places. */
export function cuisinesOf(p: KindSubject): string[] {
  if (p.subtype !== 'food' && p.subtype !== 'nightlife') return [];
  const text = all(p);
  return CUISINES.filter((c) => c.words.test(text)).map((c) => c.value);
}

/** "Tacos, burgers & casual · Mexican": a card's kicker. */
export function kindLine(p: KindSubject): string {
  const k = kindOf(p);
  const c = cuisinesOf(p)[0];
  const cuisine = c ? CUISINES.find((x) => x.value === c)!.label : undefined;
  return [k.label, cuisine && !k.label.toLowerCase().includes(cuisine.toLowerCase()) ? cuisine : undefined].filter(Boolean).join(' · ');
}

/** Old ?interest= links (the six plan types) as kinds, so shared links keep working. */
export const KINDS_OF_INTEREST: Record<string, string[]> = {
  Beaches: ['beaches'],
  'Food & drink': EAT.filter((k) => k.group === 'eat').map((k) => k.value),
  Museums: ['museums'],
  'Walks & hikes': ['hikes'],
  'Tours & sights': ['tours', 'landmarks', 'views', 'water', 'neighbourhoods'],
  Nightlife: ['bars', 'music', 'shows'],
};

/** One of a See & do kind, for a place page's kicker ("Zoo · San Diego"). */
const ONE: Record<string, string | ((name: string) => string)> = {
  theme: 'Theme park',
  animals: (n) => (/aquarium/i.test(n) ? 'Aquarium' : /safari|wildlife/i.test(n) ? 'Wildlife park' : /zoo/i.test(n) ? 'Zoo' : 'Wildlife'),
  water: 'On the water',
  museums: (n) => (/galler/i.test(n) ? 'Gallery' : 'Museum'),
  beaches: (n) => (/pier/i.test(n) ? 'Pier' : /cove/i.test(n) ? 'Cove' : 'Beach'),
  hikes: (n) => (/hike|trail/i.test(n) ? 'Hike' : 'Walk'),
  views: 'Viewpoint',
  parks: (n) => (/garden|botanic/i.test(n) ? 'Garden' : 'Park'),
  shopping: 'Shopping',
  landmarks: 'Landmark',
  shows: 'Venue',
  neighbourhoods: 'Neighbourhood',
};

/**
 * What a sight is, in one word, from its name: "Zoo" for San Diego Zoo, not the "Tour" plan type it was
 * added under. Real tours keep "Tour"; anything unclear is a "Sight". Eating places keep their own label.
 */
export function sightLabel(name: string, subtype: string): string | null {
  if (subtype === 'food' || subtype === 'nightlife') return null;
  const k = kindOf({ title: name, tips: [], subtype });
  const one = ONE[k.value];
  if (one) return typeof one === 'string' ? one : one(name);
  return /\btours?\b/i.test(name) ? 'Tour' : 'Sight';
}
