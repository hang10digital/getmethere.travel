import { useEffect, useState } from 'react';

import { loadSocialCounts } from '@/lib/api';
import type { SocialCounts } from '@/lib/badges';

// One fetch per person per visit: the numbers move slowly and several pages show the same badges.
const cache = new Map<string, Promise<SocialCounts | null>>();

/** A traveller's friends-and-sharing badge numbers from the database, or null until loaded (or without the SQL). */
export function useSocialCounts(userId: string | undefined): SocialCounts | null {
  const [counts, setCounts] = useState<{ id: string; value: SocialCounts | null } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    let p = cache.get(userId);
    if (!p) {
      p = loadSocialCounts(userId).catch(() => null);
      cache.set(userId, p);
    }
    p.then((value) => live && setCounts({ id: userId, value }));
    return () => {
      live = false;
    };
  }, [userId]);
  return counts && counts.id === userId ? counts.value : null;
}
