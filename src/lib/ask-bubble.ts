import { useEffect, useState, useSyncExternalStore } from 'react';

import { ASK_MESSAGE_MAX } from './ask-href';
import { pageLabel } from './nav-trail';

/*
 * The floating Ask AI bubble (components/ask-bubble.tsx): whether it is open, which pages or parts of a page
 * hide it (the place page's booking bar on phones, trip Chat...), and what page the visitor is looking at,
 * so an answer can fit it ("is this place worth it?").
 */

/** The page sent with a question. api/ask.ts works out the kind from the path and reads the rest itself. */
export type AskPage = { path: string; title: string };

let open = false;
let used = false;
let bannerUp = false;
const hiders = new Set<symbol>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const openAskBubble = () => {
  open = true;
  used = true;
  emit();
};
export const closeAskBubble = () => {
  open = false;
  emit();
};
/** Wide screens: the panel as a large popup in the middle instead of at the side. Remembered in this browser. */
const BIG_KEY = 'ask-bubble-big';
let big = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(BIG_KEY) === '1';
  } catch {
    return false;
  }
})();
export const setAskBubbleBig = (on: boolean) => {
  big = on;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(BIG_KEY, on ? '1' : '0');
  } catch {
    // Private mode: it just isn't remembered.
  }
  emit();
};
export const useAskBubbleBig = () => useSyncExternalStore(subscribe, () => big, () => false);
export const useAskBubbleOpen = () => useSyncExternalStore(subscribe, () => open, () => false);
/** Opened at least once this visit (the panel then stays mounted, keeping the conversation). */
export const useAskBubbleUsed = () => useSyncExternalStore(subscribe, () => used, () => false);

/**
 * A question typed somewhere else on the page (the Home and city ask boxes): opens the panel, which asks it
 * as a new question. Kept until the panel takes it, so it also works when the panel mounts for the first time.
 */
let waiting: { q: string; n: number } | null = null;
let asks = 0;
export const askInBubble = (q: string) => {
  const m = q.trim().slice(0, ASK_MESSAGE_MAX);
  if (!m) return;
  waiting = { q: m, n: ++asks };
  // It's for the general chat, so on a Discover page the panel shows "Ask anything", not the page's tab.
  pageMode = false;
  openAskBubble();
};
/** Changes each time askInBubble is called (0 before). */
export const useBubbleAsk = () => useSyncExternalStore(subscribe, () => waiting?.n ?? 0, () => 0);
/** The waiting question, taken (only once). */
export const takeBubbleAsk = () => {
  const w = waiting;
  waiting = null;
  return w?.q ?? null;
};

/** The conversation on screen in the panel (null before the first question), for "Full page". */
let panelChat: string | null = null;
export const setPanelChat = (id: string | null) => {
  if (panelChat === id) return;
  panelChat = id;
  emit();
};
export const panelChatId = () => panelChat;
/** Whether the panel has a conversation on screen (its header then offers "New question"). */
export const usePanelHasChat = () => useSyncExternalStore(subscribe, () => panelChat !== null, () => false);

/** The panel header's "New question": the conversation in the panel clears when this changes. */
let newChats = 0;
export const newPanelChat = () => {
  newChats++;
  emit();
};
export const useNewPanelChat = () => useSyncExternalStore(subscribe, () => newChats, () => 0);

/** Hides the bubble while `hide` is true and the calling component is on screen. */
export function useHideAskBubble(hide = true) {
  useEffect(() => {
    if (!hide) return;
    const me = Symbol('hide');
    hiders.add(me);
    emit();
    return () => {
      hiders.delete(me);
      emit();
    };
  }, [hide]);
}
export const useAskBubbleHidden = () => useSyncExternalStore(subscribe, () => hiders.size > 0, () => false);

/** The signed-out "Create free account" banner is showing along the bottom: the bubble moves up out of its way. */
export function useAskBubbleLift(up: boolean) {
  useEffect(() => {
    bannerUp = up;
    emit();
    return () => {
      bannerUp = false;
      emit();
    };
  }, [up]);
}
export const useAskBubbleLifted = () => useSyncExternalStore(subscribe, () => bannerUp, () => false);

/** A bar floats along the bottom of the page (the place page's Get tickets bar on phones), `height` px tall:
 * the Ask AI bubble and the Jump to button stack above it. 0 = none. */
let barHeight = 0;
export function useAskBubbleBar(height: number) {
  useEffect(() => {
    barHeight = height;
    emit();
    return () => {
      barHeight = 0;
      emit();
    };
  }, [height]);
}
export const useAskBubbleBarHeight = () => useSyncExternalStore(subscribe, () => barHeight, () => 0);

/** Pages with no bubble: they are AI already, or a form where it would only get in the way. */
export const NO_BUBBLE = /^\/(ask|trips\/ai|routes\/build|sign-in|reset-password|admin|invite|join|welcome)(\/|$)|^\/messages\/./;

/** What the visitor is looking at, as the question is asked. */
export function askPageFor(path: string): AskPage {
  return { path: path.slice(0, 160), title: (docTitle(path) ?? pageLabel(path)).slice(0, 100) };
}

/** On the web, the page's own title ("La Jolla Cove · getmethere.travel"), when it is for this path. */
function docTitle(path: string): string | undefined {
  if (typeof document === 'undefined' || typeof window === 'undefined' || window.location.pathname !== path) return undefined;
  const t = document.title.split(' · ')[0].trim();
  // A page's name ("La Jolla Cove, San Diego"), not a tagline or description (the home page's title is one).
  return t && t.length <= 48 && !/getmethere/i.test(t) ? t : undefined;
}

const titleCase = (s: string) => decodeURIComponent(s).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Example questions that fit the page (the bubble's start screen): a pool to pick a few from on each visit.
 * Empty: use the general ones (generalIdeas).
 */
export function pageStarters(page: AskPage): string[] {
  const parts = page.path.split('/').filter(Boolean);
  const name = page.title && page.title !== 'Back' ? page.title : '';
  if (parts[0] === 'places' && parts[1]) {
    const city = titleCase(parts[1]);
    if (parts.length === 3 && !['guide', 'areas', 'days', 'events', 'lists', 'stays', 'trips', 'people', 'see-and-do', 'eat-and-drink', 'things-to-do', 'experiences', 'day-trips'].includes(parts[2])) {
      const place = name.split(',')[0].trim() || titleCase(parts[2]);
      return [
        `Is ${place} worth it?`,
        `What's near ${place}?`,
        `Best time to go to ${place}?`,
        `Where to eat near ${place}?`,
        `How long do I need at ${place}?`,
        `Is ${place} good for kids?`,
        `How do I get to ${place}?`,
        `What to pair with ${place} in a day`,
        `Is ${place} busy on weekends?`,
        `Tips for visiting ${place}`,
      ];
    }
    if (parts[2] === 'areas' && parts[3]) {
      const area = titleCase(parts[3]);
      return [
        `Is ${area} a good place to stay?`,
        `Best food in ${area}`,
        `A perfect day in ${area}`,
        `Getting around from ${area}`,
        `Is ${area} safe at night?`,
        `Is ${area} good for families?`,
        `Best coffee in ${area}`,
        `What's ${area} known for?`,
        `${area} or downtown for a first visit?`,
      ];
    }
    if (parts[2] === 'stays') return [`Where should I stay in ${city}?`, `Best area in ${city} for families`, `Hotels near the beach in ${city}`, `Most-saved hotels in ${city}`, `Boutique hotels in ${city}`, `Where to stay in ${city} without a car`, `Best area in ${city} for nightlife`];
    if (parts[2] === 'eat-and-drink') return [`What food is ${city} known for?`, `Best breakfast spots in ${city}`, `Date night ideas in ${city}`, `Best tacos in ${city}`, `Rooftop bars in ${city}`, `Cheap eats in ${city}`, `Where locals eat in ${city}`];
    if (parts[2] === 'days') return [`A perfect first day in ${city}`, `A rainy day in ${city}`, `A day in ${city} with kids`, `A day in ${city} without a car`, `A food-lover's day in ${city}`];
    if (parts[2] === 'events') return [`What's on in ${city} next month?`, `Biggest festivals in ${city}`, `Best month for events in ${city}`, `Free things on in ${city} this weekend`];
    if (parts[2] === 'lists') return [`Best lists for a first visit to ${city}`, `Most-saved places in ${city}`, `Hidden gems in ${city}`];
    return cityIdeas(city);
  }
  if (parts[0] === 'airports' && parts[1]) {
    const code = parts[1].toUpperCase();
    return [
      `How do I get into town from ${code}?`,
      `Best lounges at ${code}?`,
      `How early should I get to ${code}?`,
      `Where to eat at ${code}?`,
      `Can I leave ${code} on a long layover?`,
      `Cheapest parking at ${code}`,
      `Which terminal is my airline at ${code}?`,
      `Hotels near ${code} for an early flight`,
      `Is ${code} easy to connect through?`,
    ];
  }
  if (parts[0] === 'airlines' && parts[1]) {
    const airline = name && name !== 'Airline' ? name : parts[1].toUpperCase();
    return [
      `What's ${airline} economy like?`,
      `${airline} bag rules`,
      `Best way to earn ${airline} miles`,
      `Is ${airline} business worth it?`,
      `Best seats on ${airline}`,
      `How do I get ${airline} status?`,
      `Can I use points on ${airline}?`,
      `Where does ${airline} fly nonstop?`,
      `Does ${airline} have wifi?`,
    ];
  }
  if (parts[0] === 'lounges' && parts[1]) return ['Can I get into this lounge?', 'Is this lounge worth the wait?', 'Other lounges at this airport?', 'Which card gets me in here?', 'Can I bring a guest?', 'Does this lounge have showers?'];
  if (parts[0] === 'trips' && parts[1] && /^[0-9a-f-]{36}$/i.test(parts[1])) {
    return [
      "What's missing from this trip?",
      'Ideas for a free day on this trip',
      'How do we get around on this trip?',
      'Rainy day ideas for this trip',
      'What should we pack for this trip?',
      'Is this trip too rushed?',
      'Best restaurants on this route',
      'Day trips from here',
      'What to book ahead on this trip?',
    ];
  }
  if (parts[0] === 'lists' && parts[1]) return ['Which of these should I do first?', 'Can I fit these into one day?', 'What else is like these?', 'Best time to visit these?'];
  if (parts[0] === 'hotel-brands') return ['Which hotel brand is best for points?', 'How do I get status fast?', 'Best hotels for a points stay', 'Is the co-branded card worth it?', 'Best aspirational redemptions', 'How do free night certificates work?'];
  if (parts[0] === 'rewards') return ['Which card should I get first?', 'How do I use my points well?', 'Best way to fly business on points', 'Transfer partners worth knowing', 'Are my points about to expire?', 'Points or cash for this trip?'];
  if (parts[0] === 'flights') return ['When is the cheapest time to fly?', 'Is a layover worth the savings?', 'Best seats for a long flight', 'Cheapest places to fly next month', 'Is basic economy worth it?', 'How far ahead should I book?', 'Best ways to beat jet lag'];
  if (parts[0] === 'hotels') return ['Which area should I stay in?', 'Is a hotel or a rental better?', 'How do I get a room upgrade?', 'Is it cheaper to book direct?', 'Best family-friendly resorts', 'Boutique hotels worth the splurge'];
  // Settings, plans, support and your profile: questions about the app itself (free answers from the help map).
  if (['settings', 'pricing', 'support', 'account', 'credits', 'pro', 'saved', 'alerts', 'notifications', 'people'].includes(parts[0] ?? '')) {
    // Written out here (not read from lib/app-help.ts) so this light module doesn't pull the help map into every page.
    if (parts[0] === 'pricing' || parts[0] === 'credits' || parts[0] === 'pro')
      return ['What plan am I on?', 'What do the paid plans include?', 'How do Travel credits work?', 'What plan do I need to invite friends?', 'Can I save my Known Traveler Number?', 'Can we split costs on a trip?'];
    if (parts[0] === 'alerts' || parts[0] === 'notifications')
      return ['How do I set a fare alert?', 'Will it tell me if my flight is delayed?', 'Can it tell me if my hotel price drops?', 'How do I stop the emails?'];
    return ['Where do I see my profile?', 'Can I save my Known Traveler Number?', 'How do I share a trip?', 'How do I switch to dark mode?', 'How do I delete my account?', 'Where are the places I saved?', 'How do I contact support?'];
  }
  if (parts[0] === 'discover') return ['Where should I go next?', 'Best long weekend trips', 'Where is warm next month?', 'Trips like the ones I saved', 'Underrated cities in Europe', 'Best road trips in the US'];
  return [];
}

/** Questions about one city (city pages, the city ask box). */
export function cityIdeas(city: string): string[] {
  return [
    `Top things to do in ${city}`,
    `Where should I stay in ${city}?`,
    `Best time to visit ${city}?`,
    `Hidden gems in ${city}`,
    `Best area to stay in ${city}?`,
    `Most-saved trips to ${city}`,
    `${city} in 3 days`,
    `Best food to try in ${city}`,
    `${city} with kids`,
    `Day trips from ${city}`,
    `Getting around ${city} without a car`,
    `Free things to do in ${city}`,
    `Rainy day ideas in ${city}`,
    `Best views in ${city}`,
  ];
}

/** Questions for anywhere (Home, /ask, pages with no ideas of their own). `home` personalises a few. */
export function generalIdeas(home?: string): string[] {
  const town = home?.split(',')[0].trim();
  return [
    town ? `Honeymoon ideas from ${town}` : 'Honeymoon ideas',
    town ? `Most-saved trips from ${town}` : 'What are the most-saved trips right now?',
    town ? `Cheap long weekends from ${town}` : 'Ideas for a cheap long weekend',
    town ? `Cheapest flights from ${town} this month` : 'Cheapest places to fly this month',
    'Where’s warm in February?',
    'How do I get from my hotel to the airport?',
    'Best time to visit Japan?',
    'What should I pack for Iceland in winter?',
    'Best beaches in Mexico for families',
    'Two weeks in Italy: where to go?',
    'Is Lisbon or Porto better for a first trip?',
    'Best places to see the northern lights',
    'Where to go in Europe in the fall',
    'A road trip on the Pacific Coast Highway',
    'Best islands in Greece for a honeymoon',
    'Which credit card gets me lounge access?',
    'Is travel insurance worth it?',
    'Best cities for a food trip',
    'Underrated places in Southeast Asia',
    'A girls’ weekend somewhere sunny',
  ];
}

/** A few ideas picked at random from a pool: a new pick on each visit, the same one while the page is open. */
export function useIdeas(pool: string[], n: number): string[] {
  const [seed] = useState(() => Math.random());
  return pickIdeas(pool, n, seed);
}

/** A seeded shuffle of the pool (same seed, same order), first n. */
export function pickIdeas(pool: string[], n: number, seed: number): string[] {
  let x = Math.floor(seed * 2147483646) + 1;
  const rand = () => ((x = (x * 48271) % 2147483647) - 1) / 2147483646;
  const out = [...pool];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, n);
}

/**
 * On a trip page the panel is the trip's assistant for people who can edit it ("This trip"), with a switch to
 * the general chat ("Ask anything"). Remembered while the visit lasts.
 */
let tripMode = true;
export const setBubbleTripMode = (on: boolean) => {
  tripMode = on;
  emit();
};
export const useBubbleTripMode = () => useSyncExternalStore(subscribe, () => tripMode, () => true);

/**
 * A question for a trip's assistant (Trip check's "Fix with assistant", Ask AI's "Make this change"): opens the
 * panel on "This trip" and asks it there. Kept until that trip's assistant takes it, so it also works when the
 * trip page opens afterwards.
 */
let tripAsk: { tripId: string; text: string; n: number } | null = null;
let tripAsks = 0;
export const askTripAssistant = (tripId: string, text: string) => {
  tripAsk = { tripId, text, n: ++tripAsks };
  tripMode = true;
  openAskBubble();
};
export const useTripAssistantAsk = (tripId: string) => useSyncExternalStore(subscribe, () => (tripAsk?.tripId === tripId ? tripAsk.n : 0), () => 0);
export const takeTripAssistantAsk = (tripId: string) => {
  if (tripAsk?.tripId !== tripId) return null;
  const t = tripAsk.text;
  tripAsk = null;
  return t;
};

/**
 * A Discover page's ✨ AI search (components/ai-search.tsx), while that page is on screen: the panel then has a
 * page tab ("✈ Flight deals") beside "Ask anything", where a question sets the page's filters and picks.
 * `handle` is the page's search; this file doesn't look inside it.
 */
export type PageAiInfo = { key: symbol; label: string; handle: unknown };
let pageAi: PageAiInfo | null = null;
export const setPageAi = (info: PageAiInfo) => {
  pageAi = info;
  emit();
};
export const clearPageAi = (key: symbol) => {
  if (pageAi?.key !== key) return;
  pageAi = null;
  emit();
};
export const usePageAi = () => useSyncExternalStore(subscribe, () => pageAi, () => null);

/** Which tab shows on a page with AI search: the page's own (true) or "Ask anything". Remembered this visit. */
let pageMode = true;
export const setBubblePageMode = (on: boolean) => {
  pageMode = on;
  emit();
};
export const useBubblePageMode = () => useSyncExternalStore(subscribe, () => pageMode, () => true);
/** The ✨ Ask AI button by a Discover search bar: opens the panel on the page's tab. */
export const openPageAi = () => {
  pageMode = true;
  openAskBubble();
};
