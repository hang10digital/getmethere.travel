/**
 * Short how-to guides for points and miles, written by us (December 2026). Plain words, no jargon
 * without an explanation, and each one ends with where to go next on the site.
 */
export type LearnGuide = {
  id: string;
  title: string;
  blurb: string;
  sections: { heading: string; lines: string[] }[];
  /** Where to go next: a path on the site and its label. */
  next: { href: string; label: string }[];
};

export const LEARN: LearnGuide[] = [
  {
    id: 'basics',
    title: 'Points and miles, the basics',
    blurb: 'Three kinds of points, and why the card ones matter most.',
    sections: [
      {
        heading: 'Three kinds of points',
        lines: [
          'Airline miles, like United MileagePlus or Flying Blue, book flights on that airline and its partners.',
          'Hotel points, like Hyatt or Marriott Bonvoy, book free nights.',
          'Card points, like Chase Ultimate Rewards or Amex Membership Rewards, are the flexible ones: you can move them to many airlines and hotels when you know where you’re going.',
        ],
      },
      {
        heading: 'Why card points come first',
        lines: [
          'Most people earn far more from everyday spending than from flying. Card points don’t lock you in until you move them, so you can wait for the right trip and the right program.',
          'Keep earning in one or two card programs, and only move points when you’ve found the seat or room you want.',
        ],
      },
      {
        heading: 'Where the value is',
        lines: [
          'Points go furthest on trips that cost a lot in cash: business class on long flights, and hotels in expensive cities or busy weeks.',
          'They go least far on gift cards, shopping and most cash-back options. Our points tools show what a redemption gets you.',
        ],
      },
    ],
    next: [
      { href: '/rewards/learn/transfers', label: 'How transfers work' },
      { href: '/rewards/tools', label: 'Points tools' },
    ],
  },
  {
    id: 'transfers',
    title: 'How transfer partners work',
    blurb: 'Moving card points to airlines and hotels, and the rules to know first.',
    sections: [
      {
        heading: 'How it works',
        lines: [
          'Each card program has a list of airline and hotel partners. You link your airline or hotel account, choose how many points to send, and they arrive in minutes to a few days.',
          'Most move at 1:1, so 50,000 card points become 50,000 miles. Some move at other rates, like 2:1.5 or 5:4.',
        ],
      },
      {
        heading: 'Rules to know first',
        lines: [
          'Transfers can’t be undone. Find the award seat or room first, then move exactly what you need.',
          'Banks run transfer bonuses, often 20% to 40%, a few times a year. If you can wait, a bonus is free points.',
          'The same seat can often be booked through several programs at different prices. Compare before you move anything.',
        ],
      },
    ],
    next: [
      { href: '/rewards/tools', label: 'Transfer calculator' },
      { href: '/rewards', label: 'Card points programs' },
    ],
  },
  {
    id: 'award-seats',
    title: 'Finding award seats',
    blurb: 'Where to look, when to book, and how to stay flexible.',
    sections: [
      {
        heading: 'Where to look',
        lines: [
          'Airlines release only some seats for points, and partners see fewer still. Search the airline whose miles you’ll use, not just the airline you’ll fly.',
          'Award search tools like seats.aero, point.me and Roame search many programs at once and can alert you when seats open.',
        ],
      },
      {
        heading: 'When to book',
        lines: [
          'Many airlines release seats about 11 months ahead, and again in the last two weeks before the flight.',
          'Flexibility wins: a day either side, a nearby airport, or a connection can turn up seats a direct search misses.',
        ],
      },
      {
        heading: 'Watch the fees',
        lines: [
          'Some programs add fuel surcharges to awards, which can cost hundreds of dollars. United, Aeroplan and Avianca LifeMiles mostly don’t.',
          'Check the total, points and cash together, before you move points.',
        ],
      },
    ],
    next: [
      { href: '/flights/points', label: 'Points deals' },
      { href: '/rewards/tools', label: 'Is it worth it?' },
    ],
  },
  {
    id: 'worth',
    title: 'What points are worth',
    blurb: 'Cents per point, and when to pay cash instead.',
    sections: [
      {
        heading: 'Cents per point',
        lines: [
          'Take the cash price, less any taxes and fees you still pay on the award, and divide by the points. A $600 flight for 40,000 points and $50 in fees is worth about 1.4 cents a point.',
          'Compare that with what the points usually get. If it’s lower, pay cash and save the points for a better trip.',
        ],
      },
      {
        heading: 'Our values',
        lines: [
          'We set our own cautious value for each program, based on what a point usually gets when it’s used well. They’re a guide, not a promise: the same points can be worth much more on the right trip.',
          'Programs that price awards by the cash fare, like Southwest and JetBlue, have a steady value. Programs with award charts swing more.',
        ],
      },
    ],
    next: [{ href: '/rewards/tools', label: 'Points tools' }],
  },
  {
    id: 'status',
    title: 'Status, and whether to chase it',
    blurb: 'What elite status brings, and when it pays to go for it.',
    sections: [
      {
        heading: 'What status brings',
        lines: [
          'Airline status brings free bags, better seats, upgrades and, higher up, lounges. Hotel status brings later checkout, upgrades and, at the top, breakfast and suites.',
          'Alliance status carries across partners: oneworld Emerald or Star Alliance Gold opens lounges worldwide.',
        ],
      },
      {
        heading: 'When it pays',
        lines: [
          'If you’ll travel anyway, put it all with one airline and one hotel group. Spread out, you earn points but rarely status.',
          'Many cards now count toward status, and some give it outright. Check the guide for your program before a status run.',
        ],
      },
    ],
    next: [
      { href: '/rewards/tools', label: 'Status calculator' },
      { href: '/wallet', label: 'Your wallet' },
    ],
  },
];

export const learnById = (id: string | undefined | null) => LEARN.find((g) => g.id === id) ?? null;
