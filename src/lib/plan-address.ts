import { useEffect, useState } from 'react';

import { loadPlaceRowLite, savePlaceInfo } from './api';
import { itemIsListed, itemPlaceKey } from './discover';
import { osmDetails, type StoredPlaceInfo } from './place-info';
import { planKind } from './plan-kind';
import { selectPlaceRow, useStore } from './store';
import type { ItineraryItem } from './types';

/** Where an address shown on a plan came from: typed or picked for this plan, or found for its place. */
export type PlanAddress = { address: string; found: boolean };

const sameTown = (address: string, town: string) => !town || address.toLowerCase().includes(town.toLowerCase());

/**
 * The street address of a stay or activity. The plan's own address (picked with the place, or typed) comes
 * first. Plans added before addresses were saved borrow their place's: the one stored in our catalog
 * (places.info, from OpenStreetMap), else one OpenStreetMap finds now, kept only when it's in the plan's
 * own town (so a same-named place elsewhere never shows). Never Google's address (its terms). Looked up
 * only while `enabled` (the plan is open), at most once per place.
 */
export function usePlanAddress(item: ItineraryItem, enabled: boolean): PlanAddress | null {
  const d = item.details;
  const own = d.address?.trim();
  const look = enabled && !own && (item.category === 'stay' || item.category === 'activity') && !d.loungeId;
  const placeKey = look ? itemPlaceKey(item) : null;
  const row = useStore(selectPlaceRow(placeKey ?? ''), placeKey ?? '');
  const town = d.location?.split(',')[0].trim() ?? '';
  const kind = placeKey ? planKind(item, town) : null;
  const name = kind?.kind === 'place' ? kind.name : '';
  const stored = (row?.info as StoredPlaceInfo | undefined)?.osm?.address;
  const [osm, setOsm] = useState<{ key: string; address?: string } | null>(null);

  useEffect(() => {
    if (!placeKey || row !== undefined) return;
    void loadPlaceRowLite(placeKey);
  }, [placeKey, row]);

  useEffect(() => {
    // Only once we know the catalog has no address for it.
    if (!placeKey || !name || row === undefined || stored || osm?.key === placeKey) return;
    let live = true;
    const query = town && !name.toLowerCase().includes(town.toLowerCase()) ? `${name}, ${town}` : name;
    void osmDetails(query).then((info) => {
      if (!live) return;
      const address = info?.address && sameTown(info.address, town) ? info.address : undefined;
      setOsm({ key: placeKey, address });
      // Keep it on the place, so the next person reads it from the database (public places only).
      if (address && info && itemIsListed(item)) {
        const keep: StoredPlaceInfo = { ...((row?.info as StoredPlaceInfo | undefined) ?? {}), osm: info };
        void savePlaceInfo({ placeKey, name, category: item.category, subtype: item.subtype, location: d.location }, keep).catch(() => undefined);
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
  if (stored && sameTown(stored, town)) return { address: stored, found: true };
  if (osm?.key === placeKey && osm.address) return { address: osm.address, found: true };
  return null;
}
