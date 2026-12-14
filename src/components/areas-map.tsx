import type { LatLng } from '@/lib/geocode';

export type AreaPin = { key: string; name: string; at: LatLng; href: string };

/** The neighbourhoods map is web-only for now; the phone apps show the cards. */
export function AreasMap(_props: { pins: AreaPin[]; height?: number; pending?: number }) {
  return null;
}
