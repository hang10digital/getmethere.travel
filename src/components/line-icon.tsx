import { Image } from 'expo-image';

/**
 * Small single-colour line icons (shapes from Lucide, ISC licence), drawn as inline SVG so they need no
 * icon font or extra package. Use for quiet actions where an emoji would be too loud.
 */
const SHAPES = {
  pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  clip: '<path d="m16 6-8.41 8.59a2 2 0 0 0 2.83 2.83l8.41-8.59a4 4 0 1 0-5.66-5.66l-8.38 8.55a6 6 0 1 0 8.49 8.49l8.38-8.55"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  up: '<path d="M9 18v-6H5l7-7 7 7h-4v6H9z"/>',
  down: '<path d="M15 6v6h4l-7 7-7-7h4V6h4z"/>',
} as const;

export type LineIconName = keyof typeof SHAPES;

const uri = (name: LineIconName, color: string, fill?: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="${fill ?? 'none'}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SHAPES[name]}</svg>`,
  );

/** `fill` fills the shape too (a chosen vote arrow). */
export function LineIcon({ name, color, size = 18, fill }: { name: LineIconName; color: string; size?: number; fill?: string }) {
  return <Image source={{ uri: uri(name, color, fill) }} style={{ width: size, height: size }} contentFit="contain" />;
}
