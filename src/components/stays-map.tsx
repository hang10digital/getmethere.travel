import type { LatLng } from '@/lib/geocode';

export type MapPin = { key: string; name: string; label: string; at: LatLng; href: string };

/** The hotels map is web-only for now; the phone apps show the list. */
export function StaysMap(_props: { pins: MapPin[]; active?: string | null; onHover?: (key: string | null) => void; height?: number; pending?: number }) {
  return null;
}
