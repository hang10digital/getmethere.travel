import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { ThemedText } from './themed-text';
import { Grid } from './ui';
import { Accent, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { progressLabel, progressOf, RANKS, rankProgress, showcase, type Badge, type BadgeIcon, type BadgeReport, type BadgeTrack, type Metal, METAL_NAMES } from '@/lib/badges';
import { formatShortDistance } from '@/lib/prefs';

/**
 * Travel badges, drawn as quiet medallions: a soft tint of the finish (bronze to diamond), a thin ring and
 * a line glyph. No ribbons or shine; locked badges are a grey dashed outline. Inline SVG, so it works the
 * same on web and phones with no icon package.
 */

/** Glyphs from Lucide (ISC licence), 24×24. */
const GLYPHS: Record<BadgeIcon, string> = {
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  snowflake: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  landing: '<path d="M2 22h20"/><path d="M3.77 10.77 2 9l2-4.5 1.1.55c.55.28.9.84.9 1.45s.35 1.17.9 1.45L8 8.5l3-6 1.05.53a2 2 0 0 1 1.09 1.52l.72 5.4a2 2 0 0 0 1.09 1.52l4.4 2.2c.42.22.78.55 1.01.96l.6 1.03c.49.88-.06 1.98-1.06 2.1l-1.18.15c-.47.06-.95-.02-1.37-.24L4.29 11.15a2 2 0 0 1-.52-.38Z"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  equator: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2v20" stroke-dasharray="2 3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  luggage: '<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/><path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  train: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
  ship: '<path d="M12 10.189V14"/><path d="M12 2v3"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-8.188-3.639a2 2 0 0 0-1.624 0L3 14a11.6 11.6 0 0 0 2.81 7.76"/><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  footprints: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
  tent: '<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  island: '<path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4"/><path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3"/><path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35"/><path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14"/>',
  arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  museum: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
};

/** Muted finishes: ring, glyph and tint for light and dark screens. */
const FINISH: Record<Metal, { ring: string; ink: string; inkDark: string }> = {
  0: { ring: '#B98A5E', ink: '#8A5E37', inkDark: '#D9AE85' }, // bronze
  1: { ring: '#9AA5B0', ink: '#5C6873', inkDark: '#C3CCD5' }, // silver
  2: { ring: '#C9A54A', ink: '#8A6B1C', inkDark: '#E3C677' }, // gold
  3: { ring: '#6FA3AE', ink: '#2F6672', inkDark: '#9CCAD3' }, // platinum
  4: { ring: '#8E83C4', ink: '#54498E', inkDark: '#BDB4E8' }, // diamond
};

/** The finish's colour, for small marks such as progress bars and level dots. */
export const metalColor = (m: Metal) => FINISH[m].ring;

function medalUri(icon: BadgeIcon, metal: Metal | null, dark: boolean): string {
  const f = metal === null ? null : FINISH[metal];
  const ring = f ? f.ring : dark ? '#4a4f55' : '#c9cdd1';
  const ink = f ? (dark ? f.inkDark : f.ink) : dark ? '#6b7177' : '#a9aeb3';
  const tint = f ? `${f.ring}${dark ? '33' : '24'}` : 'none';
  const dash = f ? '' : ' stroke-dasharray="3 3"';
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
        `<circle cx="32" cy="32" r="30" fill="${tint}" stroke="${ring}" stroke-width="2"${dash}/>` +
        (f ? `<circle cx="32" cy="32" r="25.5" fill="none" stroke="${ring}" stroke-opacity="0.45" stroke-width="1"/>` : '') +
        `<g transform="translate(19 19) scale(1.083)" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[icon]}</g>` +
        `</svg>`,
    )
  );
}

/** A badge's medallion; `metal` null draws it locked. */
export function BadgeMedal({ icon, metal, size = 56 }: { icon: BadgeIcon; metal: Metal | null; size?: number }) {
  const dark = useColorScheme() === 'dark';
  return <Image source={{ uri: medalUri(icon, metal, dark) }} style={{ width: size, height: size }} contentFit="contain" />;
}

/** "Mar 2025", for when a badge was earned. */
export function earnedLabel(b: Badge): string {
  if (!b.earned) return '';
  if (!b.earnedOn) return b.group === 'community' ? 'Earned' : 'From your countries';
  const d = new Date(`${b.earnedOn}T00:00:00Z`);
  return `Earned ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}`;
}

/** A medal with its name and level under it, for the profile's row of badges. */
export function BadgeChip({ badge, size = 60 }: { badge: Badge; size?: number }) {
  return (
    <View style={styles.chip} accessibilityLabel={`${badge.name}, ${METAL_NAMES[badge.metal]}. ${badge.goal}`}>
      <BadgeMedal icon={badge.icon} metal={badge.metal} size={size} />
      <ThemedText type="smallBold" style={styles.chipName} numberOfLines={2}>
        {badge.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.chipSub} numberOfLines={1}>
        {badge.levels > 1 ? `Level ${badge.level} of ${badge.levels}` : METAL_NAMES[badge.metal]}
      </ThemedText>
    </View>
  );
}

/** A thin bar in the next level's finish. */
export function ProgressBar({ value, metal }: { value: number; metal: Metal }) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
      <View style={[styles.barFill, { width: `${Math.round(value * 100)}%`, backgroundColor: metalColor(metal) }]} />
    </View>
  );
}

/** Small dots for a track's levels, filled up to the one reached. */
function LevelDots({ track }: { track: BadgeTrack }) {
  const theme = useTheme();
  if (track.badges.length < 2) return null;
  return (
    <View style={styles.dots}>
      {track.badges.map((b) => (
        <View key={b.key} style={[styles.dot, { backgroundColor: b.earned ? metalColor(b.metal) : theme.backgroundSelected }]} />
      ))}
    </View>
  );
}

/**
 * One track on the badges page: the level reached (or the first, locked), what the next one needs with a
 * progress bar, and level dots. Every card is the same height (two lines for the goal, a progress row even
 * when there's nothing to show), so the grid reads evenly. Tap to see every level in a sheet.
 */
export function TrackCard({ track }: { track: BadgeTrack }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const shown = track.top ?? track.badges[0];
  const next = track.next;
  const km = formatShortDistance;
  const levels = track.badges.length;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${track.title}: see ${levels === 1 ? 'the badge' : `all ${levels} levels`}`}
        style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        <View style={styles.cardHead}>
          <BadgeMedal icon={shown.icon} metal={track.top ? track.top.metal : null} size={52} />
          <View style={styles.cardText}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.kicker} numberOfLines={1}>
              {track.title}
            </ThemedText>
            <ThemedText type="smallBold" style={styles.cardName} numberOfLines={1}>
              {track.top ? track.top.name : 'Not yet'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={styles.goal}>
              {next ? `${track.top ? 'Next: ' : ''}${next.goal}` : levels > 1 ? 'Every level earned' : earnedLabel(track.top!)}
            </ThemedText>
          </View>
        </View>
        <View style={styles.cardFoot}>
          {next && (levels > 1 || track.value > 0) ? (
            <View style={styles.progressRow}>
              <View style={{ flex: 1 }}>
                <ProgressBar value={progressOf(track)} metal={next.metal} />
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={styles.progressText} numberOfLines={1}>
                {progressLabel(track, km)}
              </ThemedText>
            </View>
          ) : (
            <View style={styles.progressRow} />
          )}
          <View style={styles.footRow}>
            <View style={{ flex: 1 }}>
              <LevelDots track={track} />
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={styles.progressText}>
              {levels > 1 ? `${track.badges.filter((b) => b.earned).length} of ${levels} levels ›` : 'Details ›'}
            </ThemedText>
          </View>
        </View>
      </Pressable>
      <LevelsSheet track={track} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Every level of a track: medal, name, what it takes, and when it was earned. */
function LevelsSheet({ track, open, onClose }: { track: BadgeTrack; open: boolean; onClose: () => void }) {
  const theme = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={[styles.sheet, { backgroundColor: theme.background }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <BadgeMedal icon={track.icon} metal={track.top ? track.top.metal : null} size={44} />
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold" style={styles.cardName}>
                {track.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {track.badges.filter((b) => b.earned).length} of {track.badges.length} earned
                {track.next ? ` · ${progressLabel(track, formatShortDistance)}` : ''}
              </ThemedText>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <ThemedText style={{ fontSize: 22, lineHeight: 24 }} themeColor="textSecondary">
                ×
              </ThemedText>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={styles.levels}>
            {track.badges.map((b) => (
              <View key={b.key} style={styles.levelRow}>
                <BadgeMedal icon={b.icon} metal={b.earned ? b.metal : null} size={34} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ opacity: b.earned ? 1 : 0.6 }} numberOfLines={1}>
                    {b.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {b.goal}
                  </ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary" style={styles.levelDate} numberOfLines={1}>
                  {b.earned ? earnedLabel(b).replace('Earned ', '') : METAL_NAMES[b.metal]}
                </ThemedText>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** The traveller's rank from their badges, with a bar to the next one. */
export function RankCard({ report, compact }: { report: BadgeReport; compact?: boolean }) {
  const theme = useTheme();
  const r = report.rank;
  return (
    <View style={[styles.rank, compact ? null : { backgroundColor: theme.backgroundElement, padding: Spacing.three }]}>
      <View style={styles.rankRow}>
        <View style={[styles.rankBadge, { borderColor: Accent }]}>
          <ThemedText style={[styles.rankNum, { color: Accent }]}>{r.level}</ThemedText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
            Traveller rank {r.level} of {RANKS.length}
          </ThemedText>
          <ThemedText type="smallBold" style={styles.cardName}>
            {r.name}
          </ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={styles.progressText}>
          {report.points.toLocaleString('en-US')} points
        </ThemedText>
      </View>
      {r.next ? (
        <View style={{ gap: 4 }}>
          <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.barFill, { width: `${Math.round(rankProgress(r, report.points) * 100)}%`, backgroundColor: Accent }]} />
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={styles.progressText}>
            {(r.next.at - report.points).toLocaleString('en-US')} points to {r.next.name}. Bronze levels are worth 1, silver 2, gold 3, platinum 5, diamond 8.
          </ThemedText>
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={styles.progressText}>
          The top rank. Legendary.
        </ThemedText>
      )}
    </View>
  );
}

/**
 * The profile's badges: how many earned, the best of each track, and on your own profile the ones you're
 * closest to. "See all" opens the full page.
 */
export function ProfileBadges({ report, href, own, almost }: { report: BadgeReport; href: string; own?: boolean; almost: BadgeTrack[] }) {
  const theme = useTheme();
  const best = showcase(report);
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  const step = CHIP + Spacing.two;
  const total = best.length * step - Spacing.two;
  const overflows = width > 0 && total > width + 4;
  const page = (dir: 1 | -1) =>
    scroller.current?.scrollTo({ x: Math.max(0, x + dir * Math.max(step, Math.floor(width / step) * step)), animated: true });
  return (
    <View style={styles.profile}>
      <RankCard report={report} compact />
      <View style={styles.rowHead}>
        <ThemedText type="small" themeColor="textSecondary">
          {report.earned.length.toLocaleString('en-US')} of {report.total.toLocaleString('en-US')} badges earned
        </ThemedText>
        {overflows ? (
          <View style={styles.arrows}>
            {([-1, 1] as const).map((dir) => {
              const on = dir < 0 ? x > 4 : x + width < total - 4;
              return (
                <Pressable
                  key={dir}
                  onPress={() => page(dir)}
                  disabled={!on}
                  accessibilityRole="button"
                  accessibilityLabel={dir < 0 ? 'Previous badges' : 'More badges'}
                  style={[styles.arrow, { borderColor: theme.backgroundSelected, opacity: on ? 1 : 0.35 }]}>
                  <ThemedText style={{ fontSize: 18, lineHeight: 20 }}>{dir < 0 ? '‹' : '›'}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
      {best.length ? (
        // Every track's best level in one sideways row: swipe on phones, ‹ › on a computer.
        <ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onScroll={(e) => setX(e.nativeEvent.contentOffset.x)}
          scrollEventThrottle={32}
          snapToInterval={step}
          decelerationRate="fast"
          contentContainerStyle={styles.badgeRow}>
          {best.map((b) => (
            <View key={b.key} style={{ width: CHIP }}>
              <BadgeChip badge={b} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {own && almost.length ? (
        <View style={styles.almost}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
            Almost there
          </ThemedText>
          <Grid minWidth={220} max={3} gap={Spacing.three} rowGap={Spacing.two}>
            {almost.map((t) => (
              <View key={t.id} style={styles.almostRow}>
                <BadgeMedal icon={t.icon} metal={null} size={34} />
                <View style={{ flex: 1, gap: 3 }}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {t.next!.name}
                  </ThemedText>
                  <ProgressBar value={progressOf(t)} metal={t.next!.metal} />
                  <ThemedText type="small" themeColor="textSecondary" style={styles.progressText} numberOfLines={1}>
                    {progressLabel(t, formatShortDistance)}
                  </ThemedText>
                </View>
              </View>
            ))}
          </Grid>
        </View>
      ) : null}
      <Link href={href as never} asChild>
        <Pressable hitSlop={6} style={{ alignSelf: 'flex-start' }} accessibilityRole="link">
          <ThemedText type="small" style={{ color: Accent }}>
            See all {report.total.toLocaleString('en-US')} badges
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

/** Width of one badge in the profile's row. */
const CHIP = 112;

const styles = StyleSheet.create({
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.three },
  arrows: { flexDirection: 'row', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badgeRow: { gap: Spacing.two, paddingBottom: Spacing.one },
  chip: { alignItems: 'center', gap: 2 },
  chipName: { textAlign: 'center', fontSize: 13, lineHeight: 17, marginTop: Spacing.one },
  chipSub: { textAlign: 'center', fontSize: 11, lineHeight: 14 },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  card: { flex: 1, minHeight: 168, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, justifyContent: 'space-between' },
  goal: { minHeight: 40 },
  cardFoot: { gap: Spacing.two, paddingLeft: 52 + Spacing.three },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  sheet: { width: '100%', maxWidth: 460, borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rank: { borderRadius: 14, gap: Spacing.two },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rankBadge: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  rankNum: { fontSize: 18, lineHeight: 22, fontWeight: '700' },
  cardHead: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  cardText: { flex: 1, gap: 2, minWidth: 0 },
  kicker: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 11 },
  cardName: { fontSize: 16, lineHeight: 22 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 16 },
  progressText: { fontSize: 12, lineHeight: 16 },
  levels: { gap: Spacing.three },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  levelDate: { fontSize: 12 },
  profile: { gap: Spacing.three },
  almost: { gap: Spacing.two },
  almostRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
