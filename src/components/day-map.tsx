import type { LatLng } from '@/lib/geocode';

export type DayPin = { n: number; name: string; at: LatLng };

/** The day map is web-only for now; the phone apps show the stops' travel times only. */
export function DayMap(_props: { pins: DayPin[]; height?: number }) {
  return null;
}
