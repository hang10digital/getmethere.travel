import { Image } from 'expo-image';
import { createElement, useMemo } from 'react';
import { Platform, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode } from '@/lib/countries';
import { WORLD_DOTS, WORLD_HEIGHT, WORLD_SHAPES, WORLD_WIDTH, WORLD_X } from '@/lib/world-map-data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The map as one SVG: every country in a quiet grey, the visited ones filled in. */
function worldSvg(visited: Set<string>, land: string, fill: string, ring: string): string {
  const shapes = Object.entries(WORLD_SHAPES)
    .map(([code, d]) => {
      const name = countryByCode(code)?.name;
      const on = visited.has(code);
      return `<path d="${d}" fill="${on ? fill : land}">${name ? `<title>${esc(name)}</title>` : ''}</path>`;
    })
    .join('');
  // Small countries (Singapore, Malta, islands) only appear once visited, as a dot.
  const dots = Object.entries(WORLD_DOTS)
    .filter(([code]) => visited.has(code))
    .map(([code, [x, y]]) => `<circle cx="${x}" cy="${y}" r="5" fill="${fill}" stroke="${ring}" stroke-width="1.5"><title>${esc(countryByCode(code)?.name ?? code)}</title></circle>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORLD_X} 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}" width="100%" height="100%" style="display:block" stroke-linejoin="round"><g stroke="${ring}" stroke-width="0.6">${shapes}</g>${dots}</svg>`;
}

/**
 * A flat world map with the countries someone has been to filled in. Drawn from a built-in outline
 * (no map service, no key). On the web, hovering a country names it.
 */
export function WorldMap({ visited }: { visited: string[] }) {
  const theme = useTheme();
  const key = [...visited].sort().join(',');
  const svg = useMemo(
    () => worldSvg(new Set(visited.map((c) => c.toUpperCase())), theme.backgroundSelected, Accent, theme.background),
    // key stands in for visited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, theme.backgroundSelected, theme.background],
  );
  const label = `World map. Visited: ${visited.map((c) => countryByCode(c)?.name ?? c).join(', ') || 'none yet'}.`;
  if (Platform.OS === 'web') {
    return (
      <View accessibilityRole="image" accessibilityLabel={label} style={{ width: '100%', aspectRatio: WORLD_WIDTH / WORLD_HEIGHT }}>
        {createElement('div', { style: { width: '100%', height: '100%' }, dangerouslySetInnerHTML: { __html: svg } })}
      </View>
    );
  }
  return (
    <Image
      accessibilityLabel={label}
      source={{ uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` }}
      style={{ width: '100%', aspectRatio: WORLD_WIDTH / WORLD_HEIGHT }}
      contentFit="contain"
    />
  );
}
