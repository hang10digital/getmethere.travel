import { createContext, useContext } from 'react';

import type { LookCard } from './ask-quick-look';

/**
 * Inside a quick look, the rows of what a card holds (a trip's stops, a list's places, a route's cities) open
 * their own quick look in the same fly-out, with a back arrow to where you were (Mark, 2026-12-17: "open a new
 * page within the flyout … without ever leaving the flyout"). Kept apart from ask-quick-look.tsx so the row
 * components can use it without pulling in the whole fly-out. Null outside a quick look: rows stay plain.
 */
export const LookPushCtx = createContext<((card: LookCard) => void) | null>(null);

export const useLookPush = () => useContext(LookPushCtx);
