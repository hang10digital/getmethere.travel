import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type TextStyle } from 'react-native';

/**
 * One shade for every photo that carries white text (Home and section sliders, page cover photos, trip
 * covers). The top of the photo stays clear; over the lower `reach` of the photo (75% by default; the top quarter stays clear) it
 * darkens on an eased curve, so there's no hard band, and the bottom, where the text sits, is dark enough
 * for white text on bright photos (beaches, snow, white buildings). Put it right after the photo and
 * before the text.
 *
 * `strong` is for big sliders whose text runs three or four lines (kicker, title, two lines of blurb);
 * raise `reach` when the text block is tall for the photo (sliders on phones).
 */
export function PhotoScrim({ strong = false, reach = 0.75 }: { strong?: boolean; reach?: number }) {
  const { colors, locations } = scrim(strong ? 0.86 : 0.8, strong ? 0.05 : 0, reach);
  return <LinearGradient colors={colors} locations={locations} style={StyleSheet.absoluteFill} pointerEvents="none" />;
}

// An "easing gradient": a straight two-stop ramp shows a visible edge where it starts, so the shade
// follows a curve. With max 0.8 even a pure white spot under the lower third of the text area comes
// out dark enough for WCAG AA (4.5:1 small text, 3:1 large titles), and photos get the text shadow too.
const CURVE = [0, 0.1, 0.3, 0.56, 0.8, 0.92, 1];
const AT = [0, 0.18, 0.38, 0.58, 0.8, 0.9, 1];
function scrim(max: number, base: number, reach: number) {
  const start = 1 - Math.min(Math.max(reach, 0.2), 1);
  const colors = ['rgba(0,0,0,' + base + ')'] as string[];
  const locations = [0];
  AT.forEach((t, i) => {
    colors.push(`rgba(0,0,0,${(base + (max - base) * CURVE[i]).toFixed(3)})`);
    locations.push(start + (1 - start) * t);
  });
  return { colors: colors as unknown as readonly [string, string, ...string[]], locations: locations as unknown as readonly [number, number, ...number[]] };
}

/**
 * A soft shadow under white text on photos: keeps a bright spot that pokes through the shade (a white
 * roof, a cloud) from eating the letters, without looking like an outline. Spread it into any style used
 * for text over a photo.
 */
export const onPhotoText: TextStyle = {
  textShadowColor: 'rgba(0,0,0,0.55)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 10,
};
