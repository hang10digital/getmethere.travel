import { useEffect, useMemo, useState } from 'react';

import { usePublicTripsOnce } from '@/hooks/use-cities';

import { tripFacts } from './explore';
import { resolvePlace } from './geo';
import { photoKey, placeImages } from './place-photos';
import { selectPublicTrips, useStore, type State } from './store';

export type CoverIdea = { url: string; credit: string };

const selectAllItems = (s: State) => s.items;
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Cover photos for a trip to `destination`: covers of popular public trips that go there (hand-picked
 * photos, so they look good), mixed with photos of the place from Wikipedia. Best first.
 */
export function useCoverIdeas(destination: string): { ideas: CoverIdea[]; looking: boolean } {
  usePublicTripsOnce();
  const trips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const name = destination.trim();
  const place = useMemo(() => (name ? resolvePlace(name) : undefined), [name]);

  const fromTrips = useMemo<CoverIdea[]>(() => {
    if (!name) return [];
    const word = norm(place?.name ?? name.split(',')[0]);
    const out: CoverIdea[] = [];
    const ranked = trips.filter((t) => t.coverUrl).sort((a, b) => b.likes - a.likes);
    for (const t of ranked) {
      if (out.length >= 8) break;
      let hit = norm(t.title).includes(word);
      if (!hit && place) hit = tripFacts(t, items.filter((i) => i.tripId === t.id)).placeKeys.includes(place.key);
      if (hit) out.push({ url: t.coverUrl!, credit: `From "${t.title}"` });
    }
    return out;
  }, [name, place, trips, items]);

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
