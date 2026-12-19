/** Cards with a page of their own, shown as photo cards in a sideways row (the rest take the full width). */
export const PHOTO_CARD_KINDS = ['city', 'trip', 'place', 'experience', 'guide', 'airport', 'list', 'day', 'area', 'airline', 'brand', 'rewards', 'card', 'howto', 'event', 'route'] as const;

/** A card under an Ask AI answer (api/ask.ts builds them, components/ask-ai.tsx draws them). */
export type AskCard =
  /** Not shown as a card: where the answer came from, shown as a line under it. Empty = general knowledge. */
  | { kind: 'sources'; from: string[] }
  /** Hands a change to the trip assistant on that trip (it shows the edits to apply, with Undo). */
  | { kind: 'tripchange'; tripId: string; tripTitle: string; change: string }
  /**
   * Starts a new trip: `plan` opens the AI planner with the request filled in and drafting straight away;
   * an empty trip (just a name, maybe dates) is made at once and opened.
   */
  | { kind: 'newtrip'; request: string; title: string; plan: boolean; start?: string; end?: string }
  /** A side-by-side table: options (with a photo and page when we know them) and rows of short cells. */
  | { kind: 'compare'; title: string; options: { name: string; photo?: string; path?: string }[]; rows: { label: string; values: string[] }[]; verdict?: string }
  /** A city page of ours (/places/<city>): its photo, how many trips go there and things to do. */
  | { kind: 'city'; key: string; name: string; country?: string; photo?: string; trips: number; things: number; styles: string[]; weather?: string }
  | { kind: 'trip'; id: string; title: string; destination?: string; cover?: string; saves: number; days?: number; places: string[]; styles: string[]; from?: string }
  | { kind: 'place'; name: string; cityKey: string; slug: string; category: string; subtype?: string; location?: string; photo?: string; saves?: number }
  | { kind: 'experience'; title: string; url: string; provider: string; label: string; city: string }
  | { kind: 'guide'; cityKey: string; areaKey?: string; title: string; dek: string }
  | { kind: 'airport'; code: string; name: string; place: string; toTown?: string; photo?: string }
  | { kind: 'list'; id: string; title: string; cityKey: string; places: number; saves: number; intro?: string; photo?: string; ranked?: boolean }
  | { kind: 'day'; cityKey: string; dayId: string; title: string; stops: string[]; photo?: string; month?: string }
  /** A city route travellers took (Explore → Routes): names in order, typical nights, how they got between them. */
  | { kind: 'route'; slug: string; names: string[]; nights: number[]; modes: string[]; travellers: number; days: number; months?: string; countries?: string[]; stops?: string[]; trips?: number }
  | { kind: 'area'; cityKey: string; areaKey: string; name: string; blurb: string; tags: string[] }
  | { kind: 'airline'; code: string; name: string; alliance?: string; country?: string; hubs: string[]; loyalty?: string; summary?: string }
  | { kind: 'brand'; id: string; name: string; loyalty?: string; brands: string[]; summary: string }
  | { kind: 'rewards'; id: string; name: string; by: string; unit: string; programKind: string; summary: string; uses: string[] }
  /** A credit card guide, with its welcome offer when one is current (checked date included). */
  | { kind: 'card'; id: string; name: string; fee: string; bestFor: string; offer?: string; programName?: string; pros: string[]; cons: string[] }
  /** A rewards how-to or tool page (/rewards/learn/…, /rewards/transfers, /rewards/bonuses, /rewards/sweet-spots, /rewards/cards),
   *  or one of our travel how-to articles (/how-to/…, `travel`), with its cover and section headings. */
  /** A city or world event (city_events): its next dates, where, and a photo. */
  | { kind: 'event'; id: string; cityKey: string; name: string; dates: string; place: string; eventKind: string; summary: string; photo?: string; cost?: string; location?: string }
  | { kind: 'howto'; path: string; title: string; blurb: string; travel?: boolean; photo?: string; sections?: string[] }
  | { kind: 'flights'; from: string; to: string; depart: string; return?: string; adults?: number; cabin?: string }
  | { kind: 'hotels'; where: string; checkin: string; checkout: string; adults: number }
  | { kind: 'directions'; from: string; to: string; mode: 'transit' | 'driving' | 'walking' }
  /** A page of the app itself (Ask AI answering "where is…" / "can I…"; lib/app-help.ts): where it is, how, and the plan it needs. */
  | { kind: 'app'; id: string; title: string; where: string; how: string; path: string; plan?: string };

/** Same as slug() in lib/discover.ts (kept here so api/ask.ts doesn't pull in the app's data layer). */
export const linkSlug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ßæøœłđþðı]/g, (c) => ({ ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', ł: 'l', đ: 'd', þ: 'th', ð: 'd', ı: 'i' })[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const cityPath = (cityKey: string) => `/places/${linkSlug(cityKey) || encodeURIComponent(cityKey)}`;

/** The getmethere page a card (or a link in an answer) opens, if it has one. */
export function askCardPath(card: AskCard): string | null {
  switch (card.kind) {
    case 'city':
      return cityPath(card.key);
    case 'trip':
      return `/trips/${card.id}`;
    case 'place':
      return `${cityPath(card.cityKey)}/${card.slug}`;
    case 'guide':
      return card.areaKey ? `${cityPath(card.cityKey)}/areas/${card.areaKey}/guide` : `${cityPath(card.cityKey)}/guide`;
    case 'airport':
      return `/airports/${card.code}`;
    case 'list':
      return `/lists/${card.id}`;
    case 'day':
      return `${cityPath(card.cityKey)}/days/${encodeURIComponent(card.dayId)}`;
    case 'area':
      return `${cityPath(card.cityKey)}/areas/${card.areaKey}`;
    case 'route':
      return /^[a-z0-9%-]+$/.test(card.slug) ? `/routes/${card.slug}` : null;
    case 'airline':
      return `/airlines/${card.code}`;
    case 'brand':
      return `/hotel-brands/${card.id}`;
    case 'rewards':
      return `/rewards/${card.id}`;
    case 'card':
      return `/rewards/cards/${card.id}`;
    case 'event':
      return `${cityPath(card.cityKey)}/events/${card.id.slice(card.id.indexOf('|') + 1)}`;
    case 'app':
      return /^\/[A-Za-z0-9/_?=&.-]*$/.test(card.path) ? card.path : null;
    case 'howto':
      return /^\/rewards\/[a-z0-9/-]*$/.test(card.path) || /^\/how-to\/[a-z0-9-]+(\?[A-Za-z0-9=&.]*)?$/.test(card.path) || /^\/news\/[a-z0-9-]+$/.test(card.path) || /^\/resources\/[a-z0-9/-]*$/.test(card.path) ? card.path : null;
    default:
      return null;
  }
}

/** A city's page on getmethere ("San Diego" → /places/san-diego). */
export const askCityPath = (city: string) => cityPath(city.split(',')[0].trim().toLowerCase());
