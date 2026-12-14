import type { LatLng } from '@/lib/geocode';

/** The place map is web-only for now; the phone apps get a native map later (the page has "Open in Maps"). */
export function PlaceMap(_props: { googleId: string | null; at: LatLng | null; googleAt?: LatLng; name: string; height?: number }) {
  return null;
}
