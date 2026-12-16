import type { LineIconName } from '@/components/line-icon';

/**
 * Our points tools, one page each under /rewards/tools/<slug>, with /rewards/tools as the hub. Each tool
 * has a short intro, the steps to use it, a few things worth knowing, and the how-tos that go with it.
 * The calculators themselves live in src/components/points-tools.tsx; the page is in
 * src/app/rewards/tools/[tool].tsx. Written by us, December 2026. Text is plain, with **bold** and
 * [label](/path) links.
 */

export type PointsToolSlug = 'award-value' | 'transfers' | 'my-points' | 'status' | 'point-values' | 'best-card';

export type PointsTool = {
  slug: PointsToolSlug;
  /** The name on cards and the page heading. */
  title: string;
  icon: LineIconName;
  /** One line for the hub card and link cards elsewhere. */
  note: string;
  /** The search and share description. */
  description: string;
  /** The opening paragraph on the tool's page. */
  intro: string;
  /** At a glance: what you need, how long it takes, what it covers. */
  glance: { icon: LineIconName; label: string; value: string }[];
  steps: { title: string; text: string }[];
  tips: string[];
  /** Points how-to ids (src/lib/rewards-learn.ts) that go with the tool. */
  guides: string[];
  /** Which program kinds the `?program=` link should preselect. */
  takes?: 'valued' | 'card' | 'status';
};

export const POINTS_TOOLS: PointsTool[] = [
  {
    slug: 'award-value',
    title: 'Is it worth it?',
    icon: 'sliders',
    note: 'Compare an award with the cash price to see what each point gets you.',
    description: 'Is this award a good use of points? Put in the cash price, the points price and the fees, and see the cents per point against what that program is usually worth.',
    intro: 'Before you spend points on a flight or a hotel night, check what each point is actually buying. This calculator takes the cash price, the points price and any award fees, and tells you the value per point against what that program’s points are usually worth.',
    glance: [
      { icon: 'clock', label: 'Takes', value: 'Under a minute' },
      { icon: 'search', label: 'You need', value: 'The cash price and the points price' },
      { icon: 'sliders', label: 'You get', value: 'Cents per point and a verdict' },
    ],
    steps: [
      { title: 'Pick the points you’d pay with', text: 'Choose the program, like Chase Ultimate Rewards or United MileagePlus. We compare your answer with our usual value for it.' },
      { title: 'Find the cash price', text: 'Look up the same flight or room for cash, same dates and same cabin. Our [flight search](/flights/search) helps.' },
      { title: 'Add the points and the fees', text: 'Put in the points the award costs and the taxes and fees you still pay on it. Fees matter: they come off the value.' },
      { title: 'Read the verdict', text: 'You see cents per point and whether it’s a great, good or break-even use, or better to pay cash and keep the points.' },
    ],
    tips: [
      'The sum is **(cash price − award fees) ÷ points × 100** cents per point.',
      'Compare like with like. A business class award is only worth the business fare if you’d really have paid it.',
      'Cash fares earn miles and hotel points; awards usually don’t. On a close call, that tips it to cash.',
      'Some card points have a floor: Chase points are always worth **1¢** as cash back, so never use them for less.',
    ],
    guides: ['worth', 'award-seats', 'hotel-points'],
    takes: 'valued',
  },
  {
    slug: 'transfers',
    title: 'Transfer calculator',
    icon: 'copy',
    note: 'See what your card points become at each airline and hotel partner.',
    description: 'What do your Amex, Chase, Capital One, Citi or Bilt points become at each airline and hotel partner? Add a transfer bonus and see the miles and their value.',
    intro: 'Card points are most useful when you move them to an airline or hotel. This calculator shows what a balance becomes at every partner of your card, with any transfer bonus added, sorted by what the result is usually worth.',
    glance: [
      { icon: 'clock', label: 'Takes', value: 'Seconds' },
      { icon: 'wallet', label: 'Covers', value: 'Amex, Chase, Capital One, Citi and Bilt' },
      { icon: 'copy', label: 'You get', value: 'Miles or points at each partner, and their value' },
    ],
    steps: [
      { title: 'Pick your card points', text: 'Tap the program your points sit in.' },
      { title: 'Put in how many to move', text: 'Try the amount the award needs, or your whole balance.' },
      { title: 'Bonuses are added for you', text: 'Transfer bonuses on right now are already in the table, marked in green. Expect one we don’t list yet? Type it under Extra bonus.' },
      { title: 'Compare the partners', text: 'Partners worth the most come first. Tap a column heading to sort by name, ratio or points instead, and a partner to read its guide.' },
    ],
    tips: [
      'Transfers can’t be undone. **Find the seat or room first**, then move the points.',
      'Most transfers are instant, but some take a day or two, and award space can go in that time.',
      'A 1:2 rate into a hotel program isn’t automatically good: those points are often worth less each.',
      'See every partner at a glance in [how transfers work](/rewards/learn/transfers).',
    ],
    guides: ['transfers', 'award-seats', 'basics'],
    takes: 'card',
  },
  {
    slug: 'my-points',
    title: 'What your points are worth',
    icon: 'wallet',
    note: 'Your balances in dollars, from your wallet or typed in.',
    description: 'What are your points and miles worth in dollars? See your wallet balances valued at our cautious cents-per-point values, or check any balance.',
    intro: 'Points are easier to use well when you know roughly what they’re worth. This tool turns your balances into dollars at our cautious values: from your wallet if you’ve added them, or any balance you type in.',
    glance: [
      { icon: 'clock', label: 'Takes', value: 'Seconds' },
      { icon: 'wallet', label: 'Uses', value: 'Your wallet, or a balance you type' },
      { icon: 'sliders', label: 'You get', value: 'A dollar value per program and in total' },
    ],
    steps: [
      { title: 'Add your balances', text: 'Put your points in [your wallet](/settings/wallet) once and they show here, valued, every time.' },
      { title: 'Or try any balance', text: 'Pick a program and type a balance to see it in dollars.' },
      { title: 'Use the number as a yardstick', text: 'Compare it with what an award would save you. If an award gets less, cash may be better.' },
    ],
    tips: [
      'Our values are what a point **usually** gets when it’s used well, not a promise or a cash-out price.',
      'A great award can be worth far more; cash back or gift cards usually far less.',
      'Points can lose value when programs change their charts, so don’t save them up for years.',
      'See every value in the [point values chart](/rewards/tools/point-values).',
    ],
    guides: ['worth', 'basics'],
  },
  {
    slug: 'status',
    title: 'Status calculator',
    icon: 'up',
    note: 'How far you are from the next tier, and the pace to get there.',
    description: 'How far are you from the next airline or hotel status tier? Put in what you’ve earned this year and see what’s left and the monthly pace to reach it by December.',
    intro: 'Elite status brings upgrades, lounge access and better rooms, but only if you reach it. Put in what you’ve earned so far this year and see how far you are from each tier, and the pace that gets you there by the end of the year.',
    glance: [
      { icon: 'clock', label: 'Takes', value: 'Seconds' },
      { icon: 'globe', label: 'Covers', value: 'Big US airlines, partners and hotel chains' },
      { icon: 'up', label: 'You get', value: 'What’s left, and a monthly pace' },
    ],
    steps: [
      { title: 'Pick your program', text: 'Airlines count things like PQP, MQDs or Loyalty Points; hotels mostly count nights.' },
      { title: 'Put in what you have', text: 'Find this year’s number in the program’s app or account page.' },
      { title: 'See each tier', text: 'The bar shows where you stand against every tier, with the ones you’ve reached ticked.' },
      { title: 'Plan the rest', text: 'We work out how much you need a month to reach the next tier by December.' },
    ],
    tips: [
      'We count the main way to each tier. Some programs also count flights, segments or card spend, so check the program’s own page.',
      'Credit cards often add status credits or nights. Those count too.',
      'Before chasing a tier, check what it actually brings in the [status how-to](/rewards/learn/status).',
    ],
    guides: ['status', 'basics'],
    takes: 'status',
  },
  {
    slug: 'best-card',
    title: 'Which card to use',
    icon: 'banknote',
    note: 'The card in your wallet that earns the most on this purchase.',
    description: 'Which credit card should I use for dining, groceries, gas, flights or hotels? See what each card earns on a purchase, valued at our cents-per-point, from your wallet or every card we cover.',
    intro: 'Different cards earn different points on different things. Pick what you’re buying and how much, and see which card returns the most, in points and in dollars at our values: from the cards in your wallet, or every card we cover.',
    glance: [
      { icon: 'clock', label: 'Takes', value: 'Seconds' },
      { icon: 'wallet', label: 'Uses', value: 'Your wallet, or every card we cover' },
      { icon: 'sliders', label: 'You get', value: 'Points and dollars back, best first' },
    ],
    steps: [
      { title: 'Pick what you’re buying', text: 'Dining, groceries, gas, flights, hotels or anything else.' },
      { title: 'Put in the amount', text: 'The bill, or a typical month of that spending.' },
      { title: 'Your cards first', text: 'Cards in [your wallet](/settings/wallet) are ranked on their own. Switch to every card to see what you’re missing.' },
      { title: 'Read the return', text: 'The % is what the points are worth against what you spent, at our values. Tap a card for its full guide.' },
    ],
    tips: [
      'Rates are on the card alone. Booking through a card’s travel portal often earns more on flights and hotels.',
      'Airline and hotel cards earn their top rate only with their own airline or hotel group.',
      'Some top rates have yearly caps or only count in the US. Each card’s guide has the small print.',
      'Points are only worth our values if you use them well. Cash-back cards are worth exactly what they say.',
    ],
    guides: ['basics', 'worth'],
  },
  {
    slug: 'point-values',
    title: 'Point values chart',
    icon: 'globe',
    note: 'Our cents-per-point values for every airline, hotel and card program.',
    description: 'What are points and miles worth? Our own cautious cents-per-point values for airline miles, hotel points and credit card points, December 2026.',
    intro: 'Our own cautious values for every program we cover: what a point usually gets when it’s used well on flights and hotels. Use them as a yardstick for whether an award is a good deal.',
    glance: [
      { icon: 'calendar', label: 'Updated', value: 'December 2026' },
      { icon: 'globe', label: 'Covers', value: 'Airlines, hotels and card points' },
      { icon: 'sliders', label: 'In', value: 'Cents per point' },
    ],
    steps: [
      { title: 'Find your program', text: 'Programs are grouped into card points, airlines and hotels, best value first.' },
      { title: 'Check an award against it', text: 'If an award gets more cents per point than our value, it’s a good use. Our [Is it worth it?](/rewards/tools/award-value) tool does the sum.' },
      { title: 'Tap a program to learn more', text: 'Each one opens its guide: how you earn, status and good uses.' },
    ],
    tips: [
      'Hotel points are usually worth less each than miles. That’s normal: hotel awards cost more points.',
      'Card points are worth more than cash back because they can move to many partners.',
      'These are our own values, not anyone else’s, and we change them when programs change.',
    ],
    guides: ['worth', 'transfers'],
  },
];

export const pointsToolBySlug = (slug: string | undefined | null) => POINTS_TOOLS.find((t) => t.slug === slug) ?? null;

export const pointsToolHref = (slug: PointsToolSlug, program?: string) =>
  `/rewards/tools/${slug}${program ? `?program=${encodeURIComponent(program)}` : ''}`;
