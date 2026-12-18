import { useEffect, useMemo, useState } from 'react';

import { searchPublicTrips } from './api';
import { EMPTY_FILTERS, tripFacts, type TripFacts } from './explore';
import { resolvePlace } from './geo';
import { photoKey, placeImages } from './place-photos';
import type { Trip } from './types';
import './geo-now';

export type CoverIdea = { url: string; credit: string };

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Cover photos for a trip to `destination`: covers of popular public trips that go there (hand-picked
 * photos, so they look good), mixed with photos of the place from Wikipedia. Best first.
 */
export function useCoverIdeas(destination: string): { ideas: CoverIdea[]; looking: boolean } {
  const name = destination.trim();
  const place = useMemo(() => (name ? resolvePlace(name) : undefined), [name]);

  // Public trips that go there (Explore's own search), most liked first.
  const [found, setFound] = useState<{ name: string; trips: Trip[]; facts: Map<string, TripFacts> } | null>(null);
  useEffect(() => {
    if (!name) return;
    let live = true;
    const t = setTimeout(() => {
      void searchPublicTrips({ filters: { ...EMPTY_FILTERS, to: place?.name ?? name.split(',')[0] } }, 0, 60)
        .then((r) => live && setFound({ name, trips: r.trips, facts: r.facts }))
        .catch(() => undefined);
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [name, place]);

  const fromTrips = useMemo<CoverIdea[]>(() => {
    if (!name) return [];
    const word = norm(place?.name ?? name.split(',')[0]);
    const out: CoverIdea[] = [];
    if (found?.name !== name) return out;
    const ranked = found.trips.filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes);
    for (const t of ranked) {
      if (out.length >= 8) break;
      let hit = norm(t.title).includes(word);
      if (!hit && place) hit = (found.facts.get(t.id) ?? tripFacts(t, [])).placeKeys.includes(place.key);
      if (hit) out.push({ url: t.coverUrl!, credit: `From "${t.title}"` });
    }
    return out;
  }, [name, place, found]);

  const [wiki, setWiki] = useState<{ name: string; photos: CoverIdea[] } | null>(null);
  useEffect(() => {
    if (!name) return;
    let live = true;
    const t = setTimeout(() => {
      void placeImages(place?.name ?? name).then((photos) => live && setWiki({ name, photos }));
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [name, place]);

  const ideas = useMemo(() => {
    const w = wiki?.name === name ? wiki.photos : [];
    // The place's own photo first, then other travellers' covers, then the rest.
    const all = [...w.slice(0, 1), ...fromTrips, ...w.slice(1)];
    const seen = new Set<string>();
    return all.filter((p) => !seen.has(photoKey(p.url)) && seen.add(photoKey(p.url))).slice(0, 10);
  }, [wiki, name, fromTrips]);

  return { ideas, looking: !!name && wiki?.name !== name };
}
