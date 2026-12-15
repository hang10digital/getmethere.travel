import { useEffect, useSyncExternalStore } from 'react';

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
  const m = q.trim();
  if (!m) return;
  waiting = { q: m, n: ++asks };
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

/** Pages with no bubble: they are AI already, or a form where it would only get in the way. */
export const NO_BUBBLE = /^\/(ask|trips\/ai|sign-in|reset-password|admin|invite|join)(\/|$)/;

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

/** Example questions that fit the page (the bubble's start screen). Empty: use the general ones. */
export function pageStarters(page: AskPage): string[] {
  const parts = page.path.split('/').filter(Boolean);
  const name = page.title && page.title !== 'Back' ? page.title : '';
  if (parts[0] === 'places' && parts[1]) {
    const city = titleCase(parts[1]);
    if (parts.length === 3 && !['guide', 'areas', 'days', 'events', 'lists', 'stays', 'trips', 'people', 'see-and-do', 'eat-and-drink', 'things-to-do', 'experiences', 'day-trips'].includes(parts[2])) {
      const place = name.split(',')[0].trim() || titleCase(parts[2]);
      return [`Is ${place} worth it?`, `What's near ${place}?`, `Best time to go to ${place}?`, `Where to eat near ${place}?`];
    }
    if (parts[2] === 'areas' && parts[3]) {
      const area = titleCase(parts[3]);
      return [`Is ${area} a good place to stay?`, `Best food in ${area}`, `A perfect day in ${area}`, `Getting around from ${area}`];
    }
    if (parts[2] === 'stays') return [`Where should I stay in ${city}?`, `Best area in ${city} for families`, `Hotels near the beach in ${city}`];
    if (parts[2] === 'eat-and-drink') return [`What food is ${city} known for?`, `Best breakfast spots in ${city}`, `Date night ideas in ${city}`];
    return [`Top things to do in ${city}`, `Where should I stay in ${city}?`, `Best time to visit ${city}?`, `Hidden gems in ${city}`];
  }
  if (parts[0] === 'airports' && parts[1]) {
    const code = parts[1].toUpperCase();
    return [`How do I get into town from ${code}?`, `Best lounges at ${code}?`, `How early should I get to ${code}?`, `Where to eat at ${code}?`];
  }
  if (parts[0] === 'airlines' && parts[1]) {
    const airline = name && name !== 'Airline' ? name : parts[1].toUpperCase();
    return [`What's ${airline} economy like?`, `${airline} bag rules`, `Best way to earn ${airline} miles`, `Is ${airline} business worth it?`];
  }
  if (parts[0] === 'lounges' && parts[1]) return ['Can I get into this lounge?', 'Is this lounge worth the wait?', 'Other lounges at this airport?'];
  if (parts[0] === 'trips' && parts[1] && /^[0-9a-f-]{36}$/i.test(parts[1])) {
    return ["What's missing from this trip?", 'Ideas for a free day on this trip', 'How do we get around on this trip?', 'Rainy day ideas for this trip'];
  }
  if (parts[0] === 'hotel-brands') return ['Which hotel brand is best for points?', 'How do I get status fast?', 'Best hotels for a points stay'];
  if (parts[0] === 'rewards') return ['Which card should I get first?', 'How do I use my points well?', 'Best way to fly business on points'];
  if (parts[0] === 'flights') return ['When is the cheapest time to fly?', 'Is a layover worth the savings?', 'Best seats for a long flight'];
  if (parts[0] === 'hotels') return ['Which area should I stay in?', 'Is a hotel or a rental better?', 'How do I get a room upgrade?'];
  return [];
}

/**
 * Ask AI's "Make this change": the trip page opens its ✨ Assistant tab and asks it this. Kept until that
 * trip's page takes it, so it also works when the page opens afterwards.
 */
let tripAsk: { tripId: string; text: string; n: number } | null = null;
let tripAsks = 0;
export const askTripAssistant = (tripId: string, text: string) => {
  tripAsk = { tripId, text, n: ++tripAsks };
  emit();
};
export const useTripAssistantAsk = (tripId: string) => useSyncExternalStore(subscribe, () => (tripAsk?.tripId === tripId ? tripAsk.n : 0), () => 0);
export const takeTripAssistantAsk = (tripId: string) => {
  if (tripAsk?.tripId !== tripId) return null;
  const t = tripAsk.text;
  tripAsk = null;
  return t;
};
