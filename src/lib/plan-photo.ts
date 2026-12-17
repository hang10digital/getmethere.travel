import { useCallback } from 'react';

import { useItemPhoto, useTripPhotoChoice, type TripPhotos } from '@/lib/place-photos';
import { standInFor, useStandInPool, useStandInPools, type StockPhoto } from '@/lib/stock-photos';
import type { ItineraryItem } from '@/lib/types';

/** A stable pick from a list, so a plan keeps the same stand-in photo on every render and in every view. */
export const pickFor = <T,>(id: string, list: T[]): T => list[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];

export type PlanPhoto = {
  /** The picture to show; null while the trip is still choosing one, or when there is none. */
  url: string | null;
  /** Set when `url` is a stock stand-in (so views can tag it "Stock photo"). */
  stock: StockPhoto | null;
  /** The trip is still picking this plan's photo. */
  loading: boolean;
};

/**
 * THE one place that decides which photo a plan shows, for every view (Photos tiles, Cards and List thumbnails).
 * Its own / the trip's chosen photo, else a stock photo of its kind (stays and activities only). Never its
 * town's photo. Flights, drives and the like get none. `url` is null when the plan has no photo.
 */
export function usePlanPhoto(item: ItineraryItem): PlanPhoto {
  const choice = useTripPhotoChoice(item);
  const found = useItemPhoto(item);
  const loading = choice === 'loading';
  const own = choice === undefined ? found?.url ?? null : typeof choice === 'string' && !loading ? choice : null;
  const kind = item.category === 'activity' || item.category === 'stay' ? standInFor(item.category, item.subtype, item.title) : undefined;
  const pool = useStandInPool(kind, !!own || loading);
  const stock = !own && !loading && pool.length ? pickFor(item.id, pool) : null;
  return { url: own ?? stock?.url ?? null, stock, loading };
}

const kindOf = (i: ItineraryItem) => (i.category === 'activity' || i.category === 'stay' ? standInFor(i.category, i.subtype, i.title) : undefined);

/**
 * usePlanPhoto for a whole trip at once, as a function (for the cover's Preview reel and the share cards):
 * the trip's chosen photo, else the same stock stand-in the itinerary shows. Undefined while still loading.
 */
export function useTripPhotoOf(items: ItineraryItem[], photos: TripPhotos): (item: ItineraryItem) => string | null | undefined {
  const pools = useStandInPools(items.filter((i) => photos.get(i.id) === null).map((i) => kindOf(i) ?? ''));
  return useCallback(
    (i: ItineraryItem) => {
      if (i.category !== 'activity' && i.category !== 'stay') return null;
      const own = photos.get(i.id);
      if (own !== null) return own;
      const kind = kindOf(i);
      const pool = kind ? pools[kind] : undefined;
      return pool?.length ? pickFor(i.id, pool).url : pool ? null : undefined;
    },
    [photos, pools],
  );
}
