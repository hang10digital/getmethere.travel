/**
 * The longer half of a hotel group's guide, like the airline guides' fares, cabins, tips and FAQ: which
 * brand to pick for which trip, what rooms include (breakfast, kitchens, fees, Wi-Fi), the status perks
 * that make a real difference at the hotel, how to use points well, tips and questions people ask.
 *
 * Program details (earning, tiers, transfer partners, award charts) live on the rewards program pages
 * (/rewards/<id>) and Hotels → Rewards; these sections say only what a guest notices at the hotel and
 * link there for the rest. Groups without a program page here carry their own short tier table
 * (`program`), from each program's own page.
 *
 * Our own words, checked December 2026 against the groups' own pages, their 2026 results and fact
 * sheets, and each loyalty program's member-level page. No prices: a fee is "a fee".
 */

export type PickRow = { trip: string; brands: string; why: string };
export type Included = { icon: 'utensils' | 'bed' | 'tag' | 'wifi' | 'parking' | 'users' | 'gift' | 'clock' | 'heart' | 'sun'; title: string; text: string };
export type OwnProgram = {
  /** Status tiers, lowest first. */
  tiers: { name: string; needs: string; perks: string }[];
  note?: string;
  site: string;
};

export type GroupFull = {
  /** Which brand for which trip. */
  pick?: PickRow[];
  /** What rooms include, and what costs extra. */
  included?: Included[];
  /** A program with no page in rewards-data.ts: its tiers, from its own page. */
  program?: OwnProgram;
  /** Status perks that make a difference at the hotel. */
  perks?: string[];
  /** How to use the points well, in short, with links to the program guide. */
  points?: string[];
  /** For groups without a points program: how to get perks anyway. */
  perksWithout?: string[];
  tips: string[];
  faq: { q: string; a: string }[];
};

export const GROUP_FULL: Record<string, GroupFull> = {
  marriott: {
    pick: [
      { trip: 'A road trip or a family stay', brands: 'Fairfield, SpringHill Suites, Residence Inn', why: 'Free breakfast, and SpringHill and Residence Inn rooms have space to spread out.' },
      { trip: 'A week or more', brands: 'Residence Inn, TownePlace Suites, Element', why: 'Suites with full kitchens and free breakfast.' },
      { trip: 'A city break on a budget', brands: 'Moxy, AC Hotels, Courtyard', why: 'Small, smart rooms at Moxy and AC; Courtyard is the steady choice.' },
      { trip: 'Work trips', brands: 'Courtyard, Marriott Hotels, Westin, Sheraton', why: 'Restaurants, gyms and meeting rooms, near offices and airports.' },
      { trip: 'Somewhere with character', brands: 'Autograph Collection, Tribute Portfolio, The Luxury Collection', why: 'Independent hotels with their own names, still on Bonvoy.' },
      { trip: 'A big occasion', brands: 'The Ritz-Carlton, St. Regis, EDITION, JW Marriott', why: 'The best addresses, spas and service.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at **Fairfield, SpringHill Suites, Residence Inn, TownePlace Suites and Element**. Elsewhere it costs extra, unless you’re Platinum and pick it as your welcome gift.' },
      { icon: 'bed', title: 'Kitchens', text: 'Every room at **Residence Inn, TownePlace Suites and Element** has a kitchen, made for longer stays.' },
      { icon: 'tag', title: 'Resort and destination fees', text: 'Many resorts and some city hotels add a daily fee. Marriott shows it in the total before you book, and it is charged on award stays too.' },
      { icon: 'wifi', title: 'Wi-Fi', text: 'Free standard Wi-Fi when you’re a Bonvoy member and book direct.' },
    ],
    perks: [
      '**Gold (25 nights)** brings 2 p.m. checkout and better rooms when they’re free. It also comes with some premium credit cards.',
      '**Platinum (50 nights)** is the one that changes a stay: club lounge access, breakfast as a welcome gift at most brands, 4 p.m. checkout and suite upgrades when available.',
      'Status perks don’t apply at **Design Hotels**, and some resorts and collection hotels set their own rules for lounges and breakfast.',
    ],
    points: [
      'Book five award nights and pay points for four.',
      'Award prices follow demand, so a quiet date at a pricey city hotel is usually the best value.',
      'A yearly free night from a Marriott card can be topped up with up to 15,000 points to reach a pricier hotel.',
      'Points also work at Homes & Villas by Marriott, its rental homes.',
    ],
    tips: [
      'Collection hotels (Autograph, Tribute, Luxury Collection) keep their own names, so look for the collection’s name on booking sites to know you’ll earn points.',
      'Check the total, not the nightly rate, at resorts: the daily fee can add a lot, and some include credits you can use.',
      'Mobile check-in and Mobile Key in the Marriott app let you skip the front desk at most hotels.',
      'Gold or Platinum from a credit card counts at every brand, so it’s worth adding to your wallet before you book.',
    ],
    faq: [
      { q: 'Is Bonvoy the same as Marriott?', a: 'Marriott Bonvoy is the points program for all of Marriott’s 30-plus brands, including the old Starwood ones like W, Westin, Sheraton and St. Regis.' },
      { q: 'Which Marriott brands include breakfast?', a: 'Fairfield, SpringHill Suites, Residence Inn, TownePlace Suites and Element.' },
      { q: 'Do I earn points at Design Hotels?', a: 'Yes, you earn and use points, but status perks like upgrades and late checkout don’t apply.' },
      { q: 'Are resort fees charged on award nights?', a: 'Yes, at Marriott the daily fee is still charged when you pay with points.' },
    ],
  },
  hilton: {
    pick: [
      { trip: 'A road trip or a family stay', brands: 'Hampton, Hilton Garden Inn, Embassy Suites', why: 'Free breakfast at Hampton; two-room suites and cooked breakfast at Embassy Suites.' },
      { trip: 'A week or more', brands: 'Homewood Suites, Home2 Suites', why: 'Suites with kitchens and free breakfast.' },
      { trip: 'Cheap and simple', brands: 'Tru, Spark', why: 'The lowest prices at Hilton, with free breakfast and points.' },
      { trip: 'Somewhere with character', brands: 'Curio Collection, Tapestry Collection, Canopy, Graduate, Motto', why: 'Independent and boutique hotels, still on Hilton Honors.' },
      { trip: 'A big occasion', brands: 'Waldorf Astoria, Conrad, LXR', why: 'Landmark hotels, big suites and the best spas.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at **Hampton, Tru, Spark, Homewood Suites, Home2 Suites and Embassy Suites**, where it’s cooked to order. Gold and Diamond get a daily food and drink credit in the US, breakfast elsewhere.' },
      { icon: 'bed', title: 'Suites and kitchens', text: 'Every **Embassy Suites** room is a two-room suite. **Homewood** and **Home2** suites have kitchens.' },
      { icon: 'tag', title: 'Resort fees', text: 'Not charged on standard award stays, so points go further at resorts.' },
      { icon: 'wifi', title: 'Wi-Fi and keys', text: 'Free standard Wi-Fi for Hilton Honors members. The app lets you pick your room and use your phone as a key at most hotels.' },
    ],
    perks: [
      '**Silver (10 nights)** gets the fifth award night free, the perk most travellers notice.',
      '**Gold** brings the daily food and drink credit or breakfast and room upgrades. Some Hilton credit cards give it outright.',
      '**Diamond** adds executive lounge access at hotels that have one, and a room held for you if you book 48 hours ahead.',
    ],
    points: [
      'Points are cheap to earn and worth about half a cent each, so count in tens of thousands.',
      'Standard award stays of five nights get the fifth free with Silver status or higher.',
      'Free night certificates from Hilton cards work at almost every hotel, so save them for expensive ones.',
      'Pool points free with up to 10 friends or family to reach an award sooner.',
    ],
    tips: [
      'Families can book two connecting rooms together at many hotels, so the rooms really are side by side.',
      'Embassy Suites’ free evening reception and two-room suites make it a quiet favourite for families.',
      'Graduate hotels, in university towns, joined Hilton in 2024 and now earn Hilton Honors points.',
      'At Homewood Suites, check the hotel’s evening social days: free light dinner and drinks on some weeknights.',
    ],
    faq: [
      { q: 'Does Hampton include breakfast?', a: 'Yes, every Hampton includes a free hot breakfast.' },
      { q: 'Do award stays pay resort fees at Hilton?', a: 'No, standard award stays don’t pay them.' },
      { q: 'What’s the difference between Hilton Garden Inn and Hampton?', a: 'Hilton Garden Inn has a restaurant and bar and charges for breakfast; Hampton has no restaurant but breakfast is free.' },
      { q: 'Is Graduate part of Hilton?', a: 'Yes, since 2024.' },
    ],
  },
  hyatt: {
    pick: [
      { trip: 'Good value, breakfast included', brands: 'Hyatt Place, Hyatt House', why: 'Free breakfast, bigger rooms than most, and kitchens at Hyatt House.' },
      { trip: 'A week or more', brands: 'Hyatt House', why: 'Apartment-style suites with kitchens.' },
      { trip: 'A beach holiday, all in', brands: 'Secrets, Dreams', why: 'All-inclusive: Secrets is adults-only, Dreams is for families.' },
      { trip: 'Exploring a city', brands: 'Hyatt Centric, Andaz, Thompson', why: 'Central hotels with local food and a rooftop or lobby bar scene.' },
      { trip: 'A big occasion', brands: 'Park Hyatt, Alila, The Unbound Collection', why: 'Quiet luxury, remote eco resorts and one-of-a-kind historic hotels.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at **Hyatt Place and Hyatt House**. Globalists get a full breakfast or club lounge access at the others.' },
      { icon: 'sun', title: 'All-inclusive on points', text: 'At **Secrets, Dreams** and the rest of the Inclusive Collection an award night covers food and drinks for two.' },
      { icon: 'tag', title: 'Resort fees', text: 'Not charged on award stays, for everyone. Globalists don’t pay them on paid stays either.' },
      { icon: 'wifi', title: 'Wi-Fi', text: 'Free Wi-Fi for every guest.' },
    ],
    perks: [
      '**Explorist (30 nights)** brings room upgrades when they’re free; Chase’s Hyatt card gives Discoverist.',
      '**Globalist (60 nights)** is among the best top tiers anywhere: breakfast or lounge, suite upgrades even on award stays, 4 p.m. checkout, no resort fees, and free parking on award stays.',
      'Globalists can also share their perks with a friend they book on points (Guest of Honor).',
    ],
    points: [
      'Hyatt publishes its award chart: each hotel is in a category from 1 to 8, with five price levels by date. See the price before you move points.',
      'Chase Ultimate Rewards and Bilt points move to Hyatt 1:1, usually the best use of both.',
      'Points + Cash takes about half the points plus part of the cash rate.',
      'Many Small Luxury Hotels of the World can be booked with Hyatt points too.',
    ],
    tips: [
      'Hyatt has fewer hotels than Marriott or Hilton, so check the map before you plan around it.',
      'At Andaz there’s often no front desk: a host checks you in in the lounge.',
      'Park Hyatt Tokyo, the hotel from Lost in Translation, is one of the most asked-for award stays.',
      'All-inclusive award nights are priced per room, so the value is best for two people.',
    ],
    faq: [
      { q: 'Does Hyatt Place include breakfast?', a: 'Yes, every Hyatt Place and Hyatt House includes free breakfast.' },
      { q: 'Are Secrets and Dreams part of World of Hyatt?', a: 'Yes, they’re in Hyatt’s Inclusive Collection, so you earn and use World of Hyatt points.' },
      { q: 'Why do people say Hyatt points are worth more?', a: 'Because the chart caps the price of luxury hotels, a point often goes further than at other groups.' },
    ],
  },
  ihg: {
    pick: [
      { trip: 'A road trip', brands: 'Holiday Inn Express, avid', why: 'Simple, good-value rooms; Holiday Inn Express includes breakfast.' },
      { trip: 'A family holiday', brands: 'Holiday Inn, Holiday Inn Resort', why: 'Restaurants and pools, and kids eat free at many hotels.' },
      { trip: 'A week or more', brands: 'Staybridge Suites, Candlewood Suites, Atwell Suites', why: 'Suites with kitchens; Staybridge adds free breakfast and evening socials.' },
      { trip: 'Somewhere with character', brands: 'Kimpton, Hotel Indigo, Vignette Collection', why: 'Boutique hotels; Kimpton has a free evening wine hour and welcomes pets.' },
      { trip: 'A big occasion', brands: 'Six Senses, Regent, InterContinental', why: 'Wellness resorts, a revived Asian icon and IHG’s classic grand hotels.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at **Holiday Inn Express and Staybridge Suites**. At many **Holiday Inn** hotels kids eat free with a paying adult.' },
      { icon: 'bed', title: 'Kitchens', text: '**Staybridge Suites** and **Candlewood Suites** have kitchens in every suite.' },
      { icon: 'heart', title: 'Pets', text: '**Kimpton** welcomes pets with no extra fee. Elsewhere it’s up to each hotel.' },
      { icon: 'tag', title: 'Resort fees', text: 'Some resorts and city hotels add a daily fee; check the total before you book.' },
    ],
    perks: [
      '**Platinum (40 nights)** brings room upgrades when they’re free and a room guaranteed if you book 72 hours ahead. The IHG Premier card from Chase gives Platinum outright.',
      '**Milestone Rewards** from 20 nights let you pick a perk: breakfast, lounge access, food and drink credit or bonus points.',
      '**Diamond (70 nights)** adds a welcome amenity and a dedicated service line.',
    ],
    points: [
      'With an IHG credit card the fourth night of an award stay is free.',
      'Award prices follow the cash rate, so they swing a lot by date.',
      'IHG often sells points at a discount, a cheap way to top up for one stay.',
      'Points + Cash lets you pay part of an award with cash at any hotel.',
    ],
    tips: [
      'Kimpton’s evening social hour, with free wine, is one of the nicest free perks in a chain hotel.',
      'Holiday Inn Express and Holiday Inn are different: Express has no restaurant but includes breakfast.',
      'Staybridge Suites holds evening socials with free light food on some weeknights.',
      'IHG points expire after 12 months with no activity unless you have status, so a small stay or card spend keeps them alive.',
    ],
    faq: [
      { q: 'Do kids eat free at Holiday Inn?', a: 'At many Holiday Inn and Holiday Inn Resort hotels, kids 12 and under eat free from the kids’ menu with a paying adult. Check with the hotel.' },
      { q: 'Is Six Senses part of IHG One Rewards?', a: 'Yes, Six Senses and Regent hotels earn and use IHG points.' },
      { q: 'Does Holiday Inn Express include breakfast?', a: 'Yes, every Holiday Inn Express includes a free breakfast.' },
    ],
  },
  accor: {
    pick: [
      { trip: 'Cheap and simple', brands: 'ibis, ibis Styles, ibis budget', why: 'Low prices almost everywhere in Europe and Asia.' },
      { trip: 'A family stay', brands: 'Novotel', why: 'Two children under 16 stay free in their parents’ room, with free breakfast.' },
      { trip: 'A city break', brands: 'Mercure, Pullman, Swissôtel, Mövenpick', why: 'Central hotels with a local feel, or modern ones for work and play.' },
      { trip: 'Design and nightlife', brands: '25hours, Mama Shelter, SO/, Mondrian, The Hoxton', why: 'Ennismore, Accor’s lifestyle arm: playful, social hotels.' },
      { trip: 'A big occasion', brands: 'Raffles, Fairmont, Sofitel, Orient Express', why: 'Butlers at Raffles, grand landmarks at Fairmont.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Usually extra in Europe. At **Novotel**, two children under 16 eat breakfast free with their parents.' },
      { icon: 'gift', title: 'Brand touches', text: '**Mövenpick** hands out chocolate every afternoon, **Raffles** has butlers, and Fairmont has **Fairmont Gold** club floors.' },
      { icon: 'tag', title: 'Paying with points', text: 'Points come off the bill like cash at any hotel on any date, even for part of a stay.' },
      { icon: 'wifi', title: 'Wi-Fi', text: 'Free Wi-Fi at almost every hotel.' },
    ],
    perks: [
      '**Gold (30 nights)** brings room upgrades, early check-in or late checkout and a room guaranteed.',
      '**Platinum (60 nights)** adds lounge access and Suite Night Upgrades.',
      'Status Points count separately from the points you spend, so spending on food and spa at the hotel helps you move up.',
    ],
    points: [
      '2,000 points take €40 off a bill, at any hotel, any date. No charts, no blackout dates.',
      'Points can also pay for dining and spa at many hotels.',
      'Capital One, Bilt and Citi points move to ALL Accor.',
    ],
    tips: [
      'Accor is strongest in Europe, Asia and Australia; in the US its hotels are mostly Fairmont, Sofitel and lifestyle brands.',
      'Many Ennismore hotels (The Hoxton, 25hours, Mama Shelter) are worth a look even if you’re not after points.',
      'In Asia and the Pacific, Accor+ is a paid membership with room and dining discounts.',
    ],
    faq: [
      { q: 'What is ALL?', a: 'ALL - Accor Live Limitless is Accor’s points program across all its brands.' },
      { q: 'How much is an Accor point worth?', a: 'A fixed 2 euro cents: 2,000 points take €40 off.' },
      { q: 'Is Ennismore part of Accor?', a: 'Yes, it’s Accor’s lifestyle company, with brands like The Hoxton, SO/, Mondrian and 25hours, and its hotels earn ALL points.' },
    ],
  },
  wyndham: {
    pick: [
      { trip: 'A road trip on a budget', brands: 'Super 8, Days Inn, Microtel, Travelodge', why: 'Roadside hotels across the US, most with a simple free breakfast.' },
      { trip: 'A family stay', brands: 'La Quinta, Wingate, Baymont', why: 'Free breakfast and pools at many.' },
      { trip: 'A week or more', brands: 'Hawthorn, WaterWalk, ECHO Suites', why: 'Suites with kitchens.' },
      { trip: 'All-inclusive', brands: 'Wyndham Alltra', why: 'All-inclusive resorts in Mexico and the Caribbean.' },
      { trip: 'Something nicer', brands: 'Wyndham Grand, Registry Collection, Dolce', why: 'Wyndham’s upscale and independent luxury hotels.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at most **La Quinta, Microtel, Super 8, Days Inn, Wingate and Baymont** hotels. Usually extra at Wyndham and Wyndham Grand.' },
      { icon: 'bed', title: 'Kitchens', text: '**Hawthorn, WaterWalk and ECHO Suites** have kitchens for longer stays.' },
      { icon: 'tag', title: 'Free nights', text: 'Award nights cost a set number of points by hotel, priced per bedroom.' },
      { icon: 'gift', title: 'Extras', text: 'Wyndham Rewards also works at its vacation rentals, and higher tiers get a Caesars Rewards status match.' },
    ],
    program: {
      tiers: [
        { name: 'Blue', needs: 'Join', perks: 'Member rates, free Wi-Fi.' },
        { name: 'Gold', needs: '5 nights', perks: '10% bonus points, preferred room, late checkout.' },
        { name: 'Platinum', needs: '15 nights', perks: '15% bonus points, early check-in, car rental upgrades, Caesars Platinum match.' },
        { name: 'Diamond', needs: '40 nights', perks: '20% bonus points, suite upgrades, welcome amenity, Caesars Diamond match.' },
      ],
      note: 'Nights count from January to December, and extra nights roll over. Wyndham credit cards also give status.',
      site: 'https://www.wyndhamhotels.com/wyndham-rewards',
    },
    perks: ['Gold takes only 5 nights, one of the easiest tiers to reach anywhere.', 'Diamond’s Caesars status match can bring free stays and perks in Las Vegas.'],
    points: [
      'Since September 2026 award nights cost 5,000, 15,000, 30,000 or 45,000 points a bedroom a night, by hotel.',
      'Points + Cash nights start from a few hundred points plus cash.',
      'Chase, Capital One, Citi and Bilt points move to Wyndham, though rarely at their best value.',
    ],
    tips: [
      'Most of Wyndham’s 9,000-plus hotels are small franchised hotels in the US, so standards vary.',
      'Roadside brands vary a lot from one hotel to the next: read recent reviews.',
      'Award prices are per bedroom, so vacation rentals with several bedrooms cost more points.',
    ],
    faq: [
      { q: 'Is La Quinta part of Wyndham?', a: 'Yes, since 2018.' },
      { q: 'How many nights for Wyndham Gold?', a: 'Five qualifying nights in a calendar year.' },
      { q: 'Does Super 8 include breakfast?', a: 'Most Super 8 hotels include a simple free breakfast.' },
    ],
  },
  choice: {
    pick: [
      { trip: 'A road trip', brands: 'Comfort, Quality Inn, Sleep Inn', why: 'Simple hotels across the US with free breakfast.' },
      { trip: 'Cheap and simple', brands: 'Econo Lodge, Rodeway Inn', why: 'The basics at a low price.' },
      { trip: 'A week or more', brands: 'WoodSpring Suites, Everhome Suites, MainStay Suites', why: 'Suites with kitchens and weekly rates.' },
      { trip: 'Something nicer', brands: 'Cambria, Ascend Collection, Radisson', why: 'Choice’s upscale hotels; Ascend hotels keep their own names.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Free at **Comfort, Quality Inn, Sleep Inn, Clarion Pointe and Country Inn & Suites**. Usually extra at Cambria.' },
      { icon: 'bed', title: 'Kitchens', text: 'Choice’s extended-stay brands, like **WoodSpring and Everhome Suites**, have kitchens.' },
      { icon: 'tag', title: 'Radisson in the Americas', text: 'Radisson hotels in the US, Canada and the Caribbean belong to Choice and earn Choice Privileges points.' },
    ],
    program: {
      tiers: [
        { name: 'Member', needs: 'Join', perks: 'Member rates and points.' },
        { name: 'Gold', needs: '5 nights', perks: 'Bonus points and Milestone Rewards.' },
        { name: 'Platinum', needs: '15 nights', perks: 'More bonus points and perks at the hotel.' },
        { name: 'Diamond', needs: '35 nights', perks: 'The most bonus points, upgrades when free.' },
        { name: 'Titanium', needs: '55 nights', perks: 'A yearly award for half off a reward stay at some upscale hotels.' },
      ],
      note: 'New in 2026: lower night counts, the Titanium tier, and elite credits from spending as another way to qualify.',
      site: 'https://www.choicehotels.com/choice-privileges',
    },
    points: ['Award nights are priced by hotel, and small roadside hotels need few points.', 'Choice Privileges points also work at partner hotels and some vacation rentals.'],
    tips: [
      'Ascend Collection hotels keep their own names, so look for "Ascend" on booking sites to know you’ll earn points.',
      'Like any franchised brand, quality varies by hotel: read recent reviews.',
    ],
    faq: [
      { q: 'Does Comfort Inn include breakfast?', a: 'Yes, Comfort hotels include a free hot breakfast.' },
      { q: 'Are Radisson hotels in the US part of Choice?', a: 'Yes, Choice bought Radisson’s Americas business in 2022, so they earn Choice Privileges points.' },
    ],
  },
  radisson: {
    pick: [
      { trip: 'A big occasion', brands: 'Radisson Collection', why: 'Radisson’s top hotels, often in landmark buildings.' },
      { trip: 'Work trips and city breaks', brands: 'Radisson Blu, Radisson, Park Plaza', why: 'Full-service hotels in Europe, the Middle East, Africa and Asia.' },
      { trip: 'Design and art', brands: 'Radisson RED, art’otel', why: 'Playful hotels, each art’otel built around one artist.' },
      { trip: 'Simple and good value', brands: 'Park Inn, Country Inn & Suites, Prize by Radisson', why: 'Easy, bright hotels at lower prices.' },
    ],
    program: {
      tiers: [
        { name: 'Club', needs: 'Join', perks: 'Member rates, 10% off food and drink, priority check-in.' },
        { name: 'Premium', needs: '5 nights or 3 stays', perks: 'Upgrade when free, early check-in and late checkout, Discount Booster.' },
        { name: 'VIP', needs: '30 nights or 20 stays', perks: 'Free breakfast for two, best available upgrade, 15% off food and drink.' },
      ],
      note: 'Counted over 12 months, at hotels in Europe, the Middle East, Africa and Asia-Pacific. Radisson hotels in the Americas belong to Choice and use Choice Privileges.',
      site: 'https://www.radissonhotels.com',
    },
    perks: ['Premium takes only five nights and brings upgrades and late checkout.', 'VIP adds free breakfast for two, rare at this level elsewhere.'],
    points: ['Award prices follow demand. Premium and VIP members can trade their points for an upfront discount on the room (Discount Booster).'],
    tips: ['Outside the Americas, Radisson is a separate company from Choice, with its own Radisson Rewards.', 'The Radisson Collection Royal Hotel in Copenhagen was designed down to the cutlery by Arne Jacobsen; room 606 keeps the original look.'],
    faq: [
      { q: 'Why can’t I use Radisson Rewards in the US?', a: 'Choice Hotels bought Radisson’s Americas business in 2022, so those hotels use Choice Privileges.' },
      { q: 'What is Radisson Individuals?', a: 'Independent hotels that keep their own names but join Radisson for booking and points.' },
    ],
  },
  'best-western': {
    pick: [
      { trip: 'A road trip', brands: 'Best Western, Best Western Plus, SureStay', why: 'Independently owned hotels everywhere, most with free breakfast.' },
      { trip: 'Something nicer', brands: 'Best Western Premier, WorldHotels Collection', why: 'Upscale city hotels and independent luxury hotels.' },
      { trip: 'Boutique', brands: 'Aiden, Glō', why: 'Small, modern hotels with a local feel.' },
      { trip: 'A week or more', brands: 'Executive Residency, @HOME', why: 'Suites with kitchens for longer stays.' },
    ],
    included: [
      { icon: 'utensils', title: 'Breakfast', text: 'Most **Best Western, Best Western Plus and SureStay** hotels include a free breakfast.' },
      { icon: 'users', title: 'Every hotel is different', text: 'Each hotel is independently owned, so rooms and extras vary more than at most chains.' },
    ],
    program: {
      tiers: [
        { name: 'Bronze', needs: 'Join', perks: 'Points that don’t expire, no blackout dates.' },
        { name: 'Silver', needs: '5 nights', perks: '15% bonus points, 500 points a stay, welcome amenity.' },
        { name: 'Gold', needs: '20 nights', perks: '30% bonus points, early check-in and late checkout, fifth award night free.' },
      ],
      note: 'From 5 January 2027, when Best Western Rewards becomes WorldHotels Rewards. Gold for life at 100 nights. Until then, the five Best Western Rewards tiers apply.',
      site: 'https://www.bestwestern.com',
    },
    points: ['Points never expire, and award nights have no blackout dates.', 'From January 2027 Gold members get the fifth night free on five-night award stays.'],
    tips: [
      'In 2026 the company behind Best Western renamed its masterbrand WorldHotels; the hotels keep their Best Western names and signs.',
      'Best Western is a membership of independent owners, so read recent reviews for each hotel.',
    ],
    faq: [
      { q: 'Is Best Western changing its name?', a: 'The company (BWH Hotels) now goes by WorldHotels, and Best Western Rewards becomes WorldHotels Rewards on 5 January 2027. The hotels keep their Best Western names.' },
      { q: 'Do Best Western points expire?', a: 'No, they don’t expire.' },
    ],
  },
  melia: {
    pick: [
      { trip: 'A beach holiday, all in', brands: 'Paradisus by Meliá', why: 'All-inclusive resorts in Mexico, the Dominican Republic and beyond.' },
      { trip: 'A family beach holiday', brands: 'Sol by Meliá, Meliá', why: 'Lively beach hotels in Spain and the Caribbean.' },
      { trip: 'A city break', brands: 'INNSiDE, Meliá, ME by Meliá', why: 'Modern city hotels; ME for design and nightlife.' },
      { trip: 'A big occasion', brands: 'Gran Meliá, The Meliá Collection', why: 'Palaces and the best beaches, with the RedLevel club at Gran Meliá.' },
    ],
    program: {
      tiers: [
        { name: 'White', needs: 'Join', perks: 'Member prices and points.' },
        { name: 'Silver', needs: 'Stays, nights or points', perks: '10% more points.' },
        { name: 'Gold', needs: 'Stays, nights or points', perks: '30% more points, room discount vouchers.' },
        { name: 'Platinum', needs: 'Stays, nights or points', perks: '40% more points, the program’s top perks.' },
      ],
      note: 'From January 2027 spending also counts toward a level, travellers staying together can both earn nights, and extra nights roll over.',
      site: 'https://www.melia.com/en/meliarewards',
    },
    points: ['Points take money off stays at Meliá hotels.'],
    tips: ['Meliá is Spain’s biggest hotel group, strongest in Spain, the Caribbean and Cuba.', 'Gran Meliá’s RedLevel rooms come with their own lounge and check-in.'],
    faq: [{ q: 'Is Paradisus all-inclusive?', a: 'Yes, Paradisus resorts are all-inclusive.' }],
  },
  minor: {
    pick: [
      { trip: 'A big occasion', brands: 'Anantara, Tivoli, Elewana', why: 'Resorts from desert camps to the Maldives, Portuguese grand hotels and East African safari lodges.' },
      { trip: 'A city break in Europe', brands: 'NH Collection, nhow, NH', why: 'Reliable city hotels across Spain, Italy and Germany, bolder design at nhow.' },
      { trip: 'Easy resorts in Asia', brands: 'Avani', why: 'Relaxed, modern hotels and resorts.' },
      { trip: 'A family or a long stay', brands: 'Oaks', why: 'Apartment hotels in Australia and New Zealand.' },
    ],
    program: {
      tiers: [
        { name: 'Silver', needs: 'Join', perks: '4% back in DISCOVERY Dollars, member rates, free Wi-Fi.' },
        { name: 'Gold', needs: '2 stays or US$1,000', perks: '5% back.' },
        { name: 'Platinum', needs: '10 nights, US$5,000 or 2 brands', perks: '6% back, upgrade, 3 p.m. checkout, welcome amenity.' },
        { name: 'Titanium', needs: '30 nights, US$15,000 or 3 brands', perks: '7% back, two-level upgrade, 11 a.m. check-in, 4 p.m. checkout, room guaranteed.' },
      ],
      note: 'Minor DISCOVERY is part of GHA DISCOVERY, so status and DISCOVERY Dollars also work at Kempinski and other Global Hotel Alliance hotels.',
      site: 'https://www.minorhotels.com/en/loyalty',
    },
    points: ['DISCOVERY Dollars are cash back to spend on stays, dining and spa at any GHA hotel.'],
    tips: ['NH hotels in Europe joined Minor in 2018 and now sit in its Select and Premium tiers.', 'Staying with two different GHA brands in a year is a shortcut to Platinum.'],
    faq: [{ q: 'Is NH part of Minor Hotels?', a: 'Yes, NH, NH Collection and nhow are Minor brands.' }],
  },
  omni: {
    program: {
      tiers: [
        { name: 'Member', needs: 'Join', perks: 'Free Wi-Fi, bottled water and a welcome drink.' },
        { name: 'Insider', needs: '$1,000 in Tier Dollars', perks: 'Daily drinks, pressing or shoeshine.' },
        { name: 'Champion', needs: '$4,000 in Tier Dollars', perks: 'One-level upgrade, 1 p.m. check-in, 3 p.m. checkout, room guaranteed.' },
        { name: 'Icon', needs: '$8,000 in Tier Dollars', perks: 'Two-level upgrade, 9 a.m. check-in, 6 p.m. checkout, suite upgrades on free nights.' },
      ],
      note: 'Tier Dollars are what you spend with Omni in a year. Stays earn Omni Credits toward free nights.',
      site: 'https://www.omnihotels.com/loyalty',
    },
    tips: ['Omni has about 50 hotels and resorts, mostly in the US, many of them historic or golf resorts.', 'Every member gets free Wi-Fi and a welcome drink, so join before you go.'],
    faq: [{ q: 'Does Omni have a points program?', a: 'Yes, Select Guest. Stays earn Omni Credits toward free nights, and spending moves you up tiers.' }],
  },

  // ── Luxury groups, most without points ────────────────────────────────────────────────────────
  'four-seasons': {
    perksWithout: [
      'Four Seasons has no points program. The perks come from booking through a **Four Seasons Preferred Partner** travel adviser: breakfast for two, a hotel credit and an upgrade when available.',
      'Card travel programs like Amex Fine Hotels + Resorts include many Four Seasons hotels, with similar perks.',
    ],
    tips: ['Four Seasons is known for the same warm service everywhere, so a new city still feels familiar.', 'The Four Seasons app and chat let you message the hotel before you arrive, for anything from a cot to a dinner booking.'],
    faq: [
      { q: 'Does Four Seasons have a loyalty program?', a: 'No. Book through a Preferred Partner adviser or a card travel program for perks.' },
      { q: 'Is booking through an adviser more expensive?', a: 'Usually not: advisers book the same public rates, and the hotel pays their commission.' },
    ],
  },
  'mandarin-oriental': {
    perksWithout: [
      '**Fans of M.O.** is Mandarin Oriental’s free guest program, with perks at its hotels rather than points.',
      'Travel advisers in its **Fan Club** program add breakfast, a hotel credit and an upgrade when available.',
    ],
    tips: ['Each hotel has its own fan logo designed for its city.', 'The spas are a big part of the brand, so book treatments early.'],
    faq: [{ q: 'Does Mandarin Oriental have points?', a: 'No points: Fans of M.O. gives perks instead, and advisers can add more.' }],
  },
  aman: {
    perksWithout: ['Aman has no points or perks program, and few discounts. Travel advisers who know the brand can sometimes add extras.'],
    tips: ['Many Aman resorts are small, so the best dates sell out early.', 'Janu, Aman’s sister brand, is more social and a little easier to book.'],
    faq: [{ q: 'Does Aman have a loyalty program?', a: 'No.' }],
  },
  rosewood: {
    perksWithout: ['Rosewood has no points program. Booking through a **Rosewood Elite** travel adviser adds breakfast, a hotel credit and an upgrade when available.', 'Amex Fine Hotels + Resorts includes many Rosewood hotels too.'],
    tips: ['Rosewood hotels are each designed around their place, so two can feel nothing alike.'],
    faq: [{ q: 'Does Rosewood have points?', a: 'No. Advisers in the Rosewood Elite program get guests perks instead.' }],
  },
  peninsula: {
    perksWithout: ['The Peninsula has no points program. Booking through a **PenClub** travel adviser adds breakfast, a hotel credit and an upgrade when available.', 'Amex Fine Hotels + Resorts includes The Peninsula hotels too.'],
    tips: ['Afternoon tea in the lobby of The Peninsula Hong Kong is a classic, even if you stay elsewhere.'],
    faq: [{ q: 'Does The Peninsula have a loyalty program?', a: 'No points. Book through a PenClub adviser for perks.' }],
  },
  'shangri-la': {
    program: {
      tiers: [
        { name: 'Gold', needs: 'Join', perks: 'Points on stays, dining and shopping.' },
        { name: 'Jade', needs: '20 nights or 6,000 Tier Points', perks: '25% more points, upgrades, daily breakfast, room guaranteed.' },
        { name: 'Diamond', needs: '50 nights or 15,000 Tier Points', perks: '50% more points, club lounge access, breakfast, room guaranteed.' },
        { name: 'Polaris', needs: 'By invitation', perks: 'The top tier.' },
      ],
      note: 'Jade and Diamond also get matched to KrisFlyer Elite Silver with Singapore Airlines.',
      site: 'https://www.shangri-la.com/corporate/shangrilacircle/',
    },
    points: ['Points pay for stays, dining and more, alone or with cash, with no blackout dates.'],
    tips: ['Shangri-La is strongest in Asia, with grand city hotels and beach resorts.', 'Travel advisers in its Luxury Circle program can add breakfast and a hotel credit.'],
    faq: [{ q: 'What is Shangri-La Circle?', a: 'Shangri-La’s points program, across Shangri-La, Kerry and JEN hotels.' }],
  },
  belmond: {
    perksWithout: ['Belmond has no points program. Booking through a **Bellini Club** travel adviser adds breakfast, a hotel credit and an upgrade when available.'],
    tips: ['Belmond also runs famous trains, like the Venice Simplon-Orient-Express, and river cruises; book those well ahead.', 'Belmond is owned by LVMH, the group behind Louis Vuitton.'],
    faq: [{ q: 'Does Belmond have points?', a: 'No. Use a Bellini Club adviser for perks.' }],
  },
  kempinski: {
    program: {
      tiers: [
        { name: 'Silver', needs: 'Join', perks: 'DISCOVERY Dollars back on spending, member rates.' },
        { name: 'Gold', needs: '2 stays or US$1,000', perks: 'More back.' },
        { name: 'Platinum', needs: '10 nights, US$5,000 or 2 brands', perks: 'Upgrades, late checkout, welcome amenity.' },
        { name: 'Titanium', needs: '30 nights, US$15,000 or 3 brands', perks: 'The best upgrades, early check-in and late checkout, room guaranteed.' },
      ],
      note: 'Kempinski DISCOVERY is part of GHA DISCOVERY, so status and DISCOVERY Dollars work across the Global Hotel Alliance, including Anantara and NH.',
      site: 'https://www.kempinski.com',
    },
    tips: ['Kempinski is Europe’s oldest luxury hotel group, from the Adlon in Berlin to the Grand Hotel des Bains in St. Moritz.'],
    faq: [{ q: 'What are DISCOVERY Dollars?', a: 'Cash back in GHA DISCOVERY, spent on stays, dining and spa at GHA hotels.' }],
  },
  jumeirah: {
    tips: ['Jumeirah is best known for Dubai: the Burj Al Arab, Jumeirah Beach Hotel and Madinat Jumeirah.', 'Guests at many Dubai Jumeirah hotels get access to the Wild Wadi water park and private beaches; check what your hotel includes.'],
    faq: [{ q: 'What is Jumeirah One?', a: 'Jumeirah’s free loyalty program, with points and perks at its hotels and restaurants.' }],
  },
};

export const groupFull = (id: string): GroupFull | undefined => GROUP_FULL[id];

/** Booking direct against a booking site, the same for every group with a program. */
export const DIRECT_VS_SITES = (program: string) => ({
  good: {
    title: 'Book direct',
    items: [`Earn ${program} points and nights toward status`, 'Status perks like upgrades and late checkout apply', 'Member rates are often a little lower', 'Changes go straight to the hotel'],
  },
  poor: {
    title: 'Booking sites',
    items: ['Usually no points or status nights', 'Status perks may not apply', 'Changes go through the site, not the hotel'],
  },
});
