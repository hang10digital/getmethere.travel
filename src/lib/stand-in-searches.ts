/**
 * The stand-in searches and built-in backup photos, with no app modules, so the server (api/photos.ts) and the
 * app pick stock photos from the same library.
 */

export type StockPhoto = { url: string; credit: string; link: string; source: 'unsplash' | 'pexels' | 'commons' };

/**
 * The stand-in photo library: for each kind of place, a few searches we chose, up to 30 photos each, so a
 * page of cards of one kind rarely repeats a photo. Shown only when a place has no photo of its own (stored,
 * travellers', Wikipedia's or an admin's pick), always tagged "Stock photo", never passed off as the place.
 * Free: Unsplash answers are cached for a month. To change what a kind shows, edit its searches here.
 */
export const STAND_IN: Record<string, string[]> = {
  // Stays
  hotel: ['hotel room', 'hotel lobby', 'boutique hotel bedroom'],
  hostel: ['hostel dorm room', 'backpacker hostel'],
  rental: ['bright apartment interior', 'vacation rental living room'],
  camping: ['campsite tent', 'camping under stars'],
  lounge: ['airport lounge', 'airport lounge seating'],
  // Lounge cards with no photo of their own (lounge-card.tsx): a bar for card lounges, a dining room for first class.
  'lounge-bar': ['airport lounge bar', 'cocktail bar lounge interior'],
  'lounge-premium': ['luxury lounge interior', 'fine dining room interior'],
  // Getting there
  flight: ['airplane wing window view', 'airplane in sky', 'airport terminal departures'],
  train: ['train travel scenic', 'railway station platform'],
  // See & do (src/lib/thing-kinds.ts)
  beaches: ['beach coastline', 'sandy beach waves', 'ocean pier'],
  museums: ['museum gallery interior', 'art museum visitors', 'science museum exhibit'],
  animals: ['zoo animals', 'aquarium fish tank', 'wildlife safari'],
  theme: ['theme park rides', 'roller coaster amusement park'],
  water: ['kayaking ocean', 'sailing boat harbor', 'surfing waves'],
  hikes: ['hiking trail', 'mountain hiking path', 'coastal walking trail'],
  views: ['city viewpoint sunset', 'scenic overlook'],
  parks: ['city park', 'botanical garden'],
  shopping: ['shopping street boutiques', 'outdoor market stalls'],
  landmarks: ['historic building architecture', 'old church architecture', 'historic landmark'],
  shows: ['theater stage audience', 'comedy club stage microphone', 'concert hall stage'],
  neighbourhoods: ['colorful street neighborhood', 'old town street'],
  // People on a tour, not a famous skyline: a stand-in for San Diego mustn't be the Eiffel Tower.
  tours: ['tour guide group', 'guided walking tour group', 'tourists listening to guide'],
  // Eat & drink
  restaurants: ['restaurant dinner table', 'restaurant interior', 'plates of food restaurant'],
  // Casual places with no dish in the name: a plate of food, not a street stall (which read as a real scene).
  casual: ['burger and fries', 'sandwich lunch', 'casual restaurant food'],
  // A dish in the name picks its own photos (dishFor below): Pizzeria Luigi shows pizza.
  pizza: ['pizza', 'wood fired pizza'],
  tacos: ['tacos', 'mexican food tacos'],
  burgers: ['burger and fries', 'cheeseburger'],
  bbq: ['barbecue ribs', 'bbq brisket'],
  seafood: ['seafood platter', 'grilled fish plate', 'oysters'],
  sushi: ['sushi', 'sushi platter'],
  ramen: ['ramen bowl'],
  fine: ['fine dining plate', 'chef plating food'],
  coffee: ['coffee shop', 'latte art cafe', 'bakery pastries'],
  brunch: ['brunch table', 'pancakes breakfast'],
  sweets: ['ice cream cone', 'desserts bakery'],
  bars: ['cocktail bar', 'bar counter drinks'],
  beer: ['craft brewery taproom', 'wine tasting'],
  markets: ['food market hall', 'farmers market'],
  music: ['live music concert', 'nightclub lights'],
  // Experiences (src/lib/experience-types.ts): the activity itself, never a particular operator's boat.
  whales: ['whale watching boat', 'humpback whale tail', 'dolphins ocean'],
  'dinner cruise': ['dinner cruise yacht', 'harbor night lights boat'],
  'brunch cruise': ['yacht brunch', 'champagne on boat'],
  speedboat: ['speedboat ocean spray', 'jet boat'],
  // The boat and the people on it, not a waterfront: harbour shots tend to be one famous city (San Francisco's piers on a New York card).
  'harbor cruise': ['sightseeing boat passengers deck', 'tour boat on the water'],
  kayaking: ['sea kayaking', 'kayak sea cave'],
  'surf lesson': ['surf lesson beach', 'beginner surfer'],
  paddleboard: ['stand up paddle board'],
  snorkel: ['snorkeling', 'scuba diving reef'],
  trolley: ['trolley tour', 'vintage trolley street'],
  amphibious: ['amphibious bus', 'duck boat tour'],
  'bike tour': ['e-bike tour', 'cycling coastal path'],
  gocar: ['small yellow car city', 'convertible city street'],
  stadium: ['baseball stadium', 'ballpark seats'],
  helicopter: ['helicopter tour city'],
  'cooking class': ['cooking class', 'chef teaching cooking'],
  wine: ['wine tasting vineyard', 'vineyard rows', 'wine glasses tasting'],
  brewery: ['craft brewery taproom', 'beer flight tasting'],
  balloon: ['hot air balloon'],
  zipline: ['zipline forest'],
  'city pass': ['attraction tickets', 'tourists with map'],
  // Mountains in winter: a ski lesson or first chair shows skiing, not the resort village.
  snow: ['skiing powder snow', 'ski slope chairlift', 'snowboarding mountain'],
  gondola: ['gondola cable car mountain', 'aerial tramway snow'],
  // Plans no kind rule fits ("Other", "Paddle Lake Mary"): picked by a word in the name (ACTIVITY_WORDS).
  lake: ['mountain lake', 'alpine lake shore', 'lake dock'],
  canoe: ['canoe on lake', 'kayak on calm lake'],
  spa: ['spa massage', 'hot springs pool', 'spa relaxation'],
  golf: ['golf course', 'golfer on green'],
  yoga: ['yoga outdoors', 'yoga class'],
  horses: ['horseback riding trail', 'horse riding'],
  fishing: ['fly fishing river', 'fishing boat'],
  waterfall: ['waterfall forest', 'waterfall hike'],
  bikes: ['mountain biking trail', 'cycling path'],
  climbing: ['rock climbing', 'climbing wall'],
};

/**
 * Built-in stand-ins for when the stock photo service answers nothing (no key, a wrong key, or Unsplash's
 * hourly limit): free Wikimedia Commons photos of lounges in general, credited like any stock photo. Without
 * these every lounge card with no photo of its own went grey whenever Unsplash failed (Dec 2026).
 */
export const BUILT_IN: Record<string, StockPhoto[]> = {
  lounge: [
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/AM_Premier_AICM_01.jpg/960px-AM_Premier_AICM_01.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_01.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/ArlandaSkyTeamlounge02.jpg/960px-ArlandaSkyTeamlounge02.jpg', credit: 'Milliped · CC BY-SA 3.0', link: 'https://commons.wikimedia.org/wiki/File:ArlandaSkyTeamlounge02.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/HEL_SK_Business_Lounge_general_overview.jpg/960px-HEL_SK_Business_Lounge_general_overview.jpg', credit: 'Dave125 · CC BY-SA 2.5', link: 'https://commons.wikimedia.org/wiki/File:HEL_SK_Business_Lounge_general_overview.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg/960px-Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg', credit: 'Angelo DeSantis · CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Philadelphia_Airport_Lounge_%2836335419103%29.jpg/960px-Philadelphia_Airport_Lounge_%2836335419103%29.jpg', credit: 'Nelo Hotsuma · CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:Philadelphia_Airport_Lounge_%2836335419103%29.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Business_Class_Lounge_at_GLRB_New_Terminal.jpg/960px-Business_Class_Lounge_at_GLRB_New_Terminal.jpg', credit: 'Sm105 · CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:Business_Class_Lounge_at_GLRB_New_Terminal.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/AM_Premier_AICM_02.jpg/960px-AM_Premier_AICM_02.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_02.jpg', source: 'commons' },
  ],
  'lounge-bar': [
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/AM_Premier_AICM_03.jpg/960px-AM_Premier_AICM_03.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_03.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/AM_Premier_AICM_05.jpg/960px-AM_Premier_AICM_05.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_05.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/AM_Premier_AICM_06.jpg/960px-AM_Premier_AICM_06.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_06.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/OTP_BusinessLounge.jpg/960px-OTP_BusinessLounge.jpg', credit: 'Jjm2311 · CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:OTP_BusinessLounge.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/HEL_SK_Business_Lounge_general_overview.jpg/960px-HEL_SK_Business_Lounge_general_overview.jpg', credit: 'Dave125 · CC BY-SA 2.5', link: 'https://commons.wikimedia.org/wiki/File:HEL_SK_Business_Lounge_general_overview.jpg', source: 'commons' },
  ],
  'lounge-premium': [
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/AM_Premier_AICM_02.jpg/960px-AM_Premier_AICM_02.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_02.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/AM_Premier_AICM_06.jpg/960px-AM_Premier_AICM_06.jpg', credit: 'Vmzp85 · CC BY 4.0', link: 'https://commons.wikimedia.org/wiki/File:AM_Premier_AICM_06.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Caviar_%285793253044%29.jpg/960px-Caviar_%285793253044%29.jpg', credit: 'Matt @ PEK · CC BY-SA 2.0', link: 'https://commons.wikimedia.org/wiki/File:Caviar_%285793253044%29.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Tea_%285796500850%29.jpg/960px-Tea_%285796500850%29.jpg', credit: 'Matt @ PEK · CC BY-SA 2.0', link: 'https://commons.wikimedia.org/wiki/File:Tea_%285796500850%29.jpg', source: 'commons' },
    { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg/960px-Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg', credit: 'Angelo DeSantis · CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:Naples_airport_lounge_in_the_early_early_morning_%288751212170%29.jpg', source: 'commons' },
  ],
};

