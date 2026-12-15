/** A card under an Ask AI answer (api/ask.ts builds them, components/ask-ai.tsx draws them). */
export type AskCard =
  | { kind: 'trip'; id: string; title: string; destination?: string; cover?: string; saves: number; days?: number; places: string[]; styles: string[]; from?: string }
  | { kind: 'place'; name: string; cityKey: string; slug: string; category: string; subtype?: string; location?: string; photo?: string; saves?: number }
  | { kind: 'experience'; title: string; url: string; provider: string; label: string; city: string }
  | { kind: 'guide'; cityKey: string; areaKey?: string; title: string; dek: string }
  | { kind: 'airport'; code: string; name: string; place: string; toTown?: string }
  | { kind: 'flights'; from: string; to: string; depart: string; return?: string; adults?: number; cabin?: string }
  | { kind: 'hotels'; where: string; checkin: string; checkout: string; adults: number }
  | { kind: 'directions'; from: string; to: string; mode: 'transit' | 'driving' | 'walking' };

/** Same as slug() in lib/discover.ts (kept here so api/ask.ts doesn't pull in the app's data layer). */
const linkSlug = (s: string) =>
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
    case 'trip':
      return `/trips/${card.id}`;
    case 'place':
      return `${cityPath(card.cityKey)}/${card.slug}`;
    case 'guide':
      return card.areaKey ? `${cityPath(card.cityKey)}/areas/${card.areaKey}/guide` : `${cityPath(card.cityKey)}/guide`;
    case 'airport':
      return `/airports/${card.code}`;
    default:
      return null;
  }
}

/** A city's page on getmethere ("San Diego" → /places/san-diego). */
export const askCityPath = (city: string) => cityPath(city.split(',')[0].trim().toLowerCase());
