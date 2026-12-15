import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { logPartnerClick } from './affiliate';

/**
 * Where a card's Apply button goes. Until we join a card affiliate program every button opens the
 * issuer's own card page. Once approved, put the tracking links in the EXPO_PUBLIC_CARD_LINKS env var
 * on Vercel as JSON keyed by card id, e.g. {"amex-gold":"https://...","chase-sapphire-preferred":"https://..."},
 * and redeploy: those cards switch to the partner link and show the commission note, with no code change.
 *
 * Partner links must keep the issuer's exact offer and terms; the guide text never changes because a
 * card pays us.
 */
function readLinks(): Record<string, string> {
  try {
    const raw = process.env.EXPO_PUBLIC_CARD_LINKS;
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(Object.entries(parsed as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string' && /^https:\/\//.test(e[1])));
  } catch {
    return {};
  }
}

const LINKS = readLinks();

/** True when the card's button is a partner link that can pay us. */
export const isPartnerCard = (id: string) => !!LINKS[id];

/** True when any card links through a partner, so list pages show the commission note. */
export const anyPartnerCards = () => Object.keys(LINKS).length > 0;

export const applyUrl = (id: string, issuerPage: string) => LINKS[id] ?? issuerPage;

/** Opens the card's apply page in a new tab, and counts the tap on the admin dashboard. */
export function openApply(id: string, issuerPage: string) {
  // Card links go straight out: /api/go only knows Travelpayouts brands.
  const url = applyUrl(id, issuerPage);
  logPartnerClick(url, 'cards');
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  else WebBrowser.openBrowserAsync(url).catch(() => undefined);
}

export const PARTNER_NOTE = 'We may earn a commission if you’re approved through this link. It never changes what we write or how we rank cards.';
