/**
 * What Travel credits pay for, in words people can picture, for /credits and /credits/about.
 * AI costs come from the admin's AI settings (they're charged from real token use, so these are typical
 * amounts); per-use costs (flight searches and lookups) are fixed in plans.ts.
 */
import { changeCredits, draftCredits, minAskCredits, type AiSettings } from './ai-settings';
import { formatCredits } from './ai-trip';
import { USE_CREDITS } from './plans';

export type CreditUse = { icon: string; title: string; text: string; credits: string; per: number };

export function creditUses(ai: AiSettings): CreditUse[] {
  const draft = draftCredits(ai);
  const ask = minAskCredits(ai);
  const change = changeCredits(ai);
  return [
    { icon: '✨', title: 'A whole trip drafted by AI', text: 'Describe a trip and get every day planned, with stays and things to do.', credits: `about ${formatCredits(draft)}`, per: draft },
    { icon: '💬', title: 'A question to the trip assistant or Ask AI', text: 'Ask anything about your trip or where to go next.', credits: `up to about ${formatCredits(ask)}`, per: ask },
    { icon: '🔁', title: 'A change to a draft by chat', text: '"Swap day 3 for the beach" and the plan updates.', credits: `about ${formatCredits(change)}`, per: change },
    { icon: '📩', title: 'A booking email or ticket read for you', text: 'Forward a confirmation or upload a ticket and the plans fill in.', credits: `up to about ${formatCredits(ask)}`, per: ask },
    { icon: '✈️', title: 'A live flight search past your free ones', text: 'Every plan gets free searches each month first.', credits: formatCredits(USE_CREDITS.flight_search), per: USE_CREDITS.flight_search },
    { icon: '🔢', title: 'A flight number lookup past your free ones', text: 'Type a flight number and the times and terminals fill in.', credits: formatCredits(USE_CREDITS.flight_lookup), per: USE_CREDITS.flight_lookup },
    { icon: '🛫', title: 'Live travel-day updates for a flight past your free ones', text: 'Gate changes, delays and landing, checked through the day. Check-in and leave-now reminders stay free.', credits: formatCredits(USE_CREDITS.flight_watch), per: USE_CREDITS.flight_watch },
    { icon: '🎙️', title: 'A voice question past your free ones', text: 'Tap the mic, talk, and your words are written out for you. Past your free ones with no credits, the mic uses your browser’s own dictation.', credits: formatCredits(USE_CREDITS.voice), per: USE_CREDITS.voice },
  ];
}

/** Extra credits a pack gives over the smallest pack's rate, as a whole percent (0 for the first). */
export function packBonus(ai: AiSettings, i: number): number {
  const base = ai.packs[0].credits / ai.packs[0].price;
  const rate = ai.packs[i].credits / ai.packs[i].price;
  return Math.round((rate / base - 1) * 100);
}

/** "1 trip draft", "12 trip drafts". */
export const draftsLabel = (n: number, word = 'trip draft') => `${Math.max(0, n).toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
