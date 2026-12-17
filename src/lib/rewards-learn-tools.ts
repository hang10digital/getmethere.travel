import type { Tool } from './rewards-learn';

// The tools we link to, in one place so their wording stays the same everywhere.
export const LEARN_TOOLS = {
  worth: { href: '/rewards/tools/award-value', icon: 'sliders', title: 'Is it worth it?', note: 'Check what each point gets you on an award.' },
  transfer: { href: '/rewards/tools/transfers', icon: 'copy', title: 'Transfer calculator', note: 'See what your card points become with each partner.' },
  status: { href: '/rewards/tools/status', icon: 'up', title: 'Status calculator', note: 'How far you are from the next tier.' },
  wallet: { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Your cards, points and status in one place.' },
  deals: { href: '/flights/points', icon: 'plane', title: 'Points deals', note: 'Award trips where points go furthest.' },
  hotelPoints: { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Hotels where your points go furthest.' },
  search: { href: '/flights/search', icon: 'search', title: 'Flight search', note: 'The cash price, to compare with the award.' },
  programs: { href: '/rewards/airlines', icon: 'globe', title: 'Program guides', note: 'Earning, status and good uses for 30 programs.' },
  chart: { href: '/rewards/transfers', icon: 'shuffle', title: 'Transfer chart', note: 'Which card points move where, and which book each airline.' },
  spots: { href: '/rewards/sweet-spots', icon: 'lightbulb', title: 'Sweet spots', note: 'Awards that cost far fewer points than you’d expect.' },
  bonuses: { href: '/rewards/bonuses', icon: 'gift', title: 'Transfer bonuses', note: 'Live bonuses on moving card points, checked weekly.' },
  lounges: { href: '/flights/lounges', icon: 'luggage', title: 'Lounges', note: 'Which lounges your cards and status open.' },
  bestCard: { href: '/rewards/tools/best-card', icon: 'wallet', title: 'Best card for it', note: 'Which of your cards earns most on a purchase.' },
  cards: { href: '/rewards/cards', icon: 'wallet', title: 'Compare cards', note: 'Every travel card side by side: fees, earning, perks.' },
  learn: { href: '/rewards/learn', icon: 'lightbulb', title: 'All points how-tos', note: 'Short guides to earning, transferring and booking.' },
  alerts: { href: '/pricing', icon: 'clock', title: 'Award seat alerts', note: 'Coming to the Jetsetter plan.', soon: true },
} satisfies Record<string, Tool>;
