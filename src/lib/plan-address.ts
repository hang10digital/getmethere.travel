import { useEffect, useState } from 'react';

import { loadPlaceRowLite, savePlaceInfo } from './api';
import { cityKeyOf, placeId } from './discover';
import { isListedPlace } from './travel-place';
import { osmDetails, usableAddress, type StoredPlaceInfo } from './place-info';
import { itemPlaceName } from './plan-kind';
import { selectPlaceRow, useStore } from './store';
import type { ItineraryItem } from './types';

/** Where an address shown on a plan came from: typed or picked for this plan, or found for its place. */
export type PlanAddress = { address: string; found: boolean };

/**
 * The street address of a stay or activity, the same one the place pop-up (ⓘ) and place page show. The
 * plan's own address (picked with the place, or typed) comes first. Plans without one (older plans, sample
 * trips) use their place's: the one stored in our catalog (places.info, from OpenStreetMap), else one
 * OpenStreetMap finds now, which is then kept on the place for everyone. Never Google's address (its terms).
 * Partial addresses ("1, Chiyoda 100-0004") are skipped. Looked up only while `enabled` (the plan is open).
 */
export function usePlanAddress(item: ItineraryItem, enabled: boolean): PlanAddress | null {
  const d = item.details;
  const town = d.location || undefined;
  const townName = town?.split(',')[0].trim();
  const own = usableAddress(d.address, townName);
  const name = itemPlaceName(item);
  const look = enabled && !own && !!name && (item.category === 'stay' || item.category === 'activity') && !d.loungeId;
  // The same key the place pop-up and the place's own page use.
  const placeKey = look ? `${cityKeyOf(town) ?? 'anywhere'}/${placeId(name!)}` : null;
  const row = useStore(selectPlaceRow(placeKey ?? ''), placeKey ?? '');
  const storedInfo = row?.info as StoredPlaceInfo | undefined;
  const stored = usableAddress(storedInfo?.osm?.address, townName);
  const [osm, setOsm] = useState<{ key: string; address?: string } | null>(null);

  useEffect(() => {
    if (!placeKey || row !== undefined) return;
    void loadPlaceRowLite(placeKey);
  }, [placeKey, row]);

  useEffect(() => {
    // Only once we know the catalog has no usable address for it.
    if (!placeKey || !name || row === undefined || stored || osm?.key === placeKey) return;
    let live = true;
    // The same search the place pop-up makes, so both find the same place (and share the cached answer).
    const query = town && !name.toLowerCase().includes(town.toLowerCase()) ? `${name}, ${town}` : name;
    void osmDetails(query).then((info) => {
      if (!live) return;
      const address = usableAddress(info?.address, townName);
      setOsm({ key: placeKey, address });
      // Keep it on the place, so the next person reads it from the database (public places only).
      if (address && info && isListedPlace(placeKey, name)) {
        void savePlaceInfo({ placeKey, name, category: item.category, subtype: item.subtype, location: town }, { ...(storedInfo ?? {}), osm: info }).catch(() => undefined);
      }
    });
    return () => {
      live = false;
    };
    // The place key covers the plan's name and town.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey, row === undefined, stored]);

  if (own) return { address: own, found: false };
  if (!placeKey) return null;
  if (stored) return { address: stored, found: true };
  if (osm?.key === placeKey && osm.address) return { address: osm.address, found: true };
  return null;
}
