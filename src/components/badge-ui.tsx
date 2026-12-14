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
import { GLYPHS, type GlyphName } from '@/lib/badge-glyphs';
import { formatShortDistance } from '@/lib/prefs';
import { WORLD_SHAPES } from '@/lib/world-map-data';

/**
 * Travel badges, drawn as quiet medallions: a soft tint of the finish (bronze to diamond), a thin ring and
 * a line glyph. No ribbons or shine; locked badges are a grey dashed outline. Inline SVG, so it works the
 * same on web and phones with no icon package.
 */

/**
 * A medallion's picture: a line glyph, or for `map:` icons (continents and collections) a small map of
 * those countries, drawn from the world map's shapes and fitted to the medallion.
 */
const mapCache = new Map<string, string>();
function mapGlyph(codes: string[], ink: string): string {
  const key = `${codes.join(' ')}|${ink}`;
  const hit = mapCache.get(key);
  if (hit) return hit;
  // Each country's shape is "M x y l dx dy ... z" pieces. Keep the pieces near its main one, so France's
  // overseas parts or Alaska don't stretch the map.
  const pieces: { d: string; box: [number, number, number, number] }[] = [];
  for (const code of codes) {
    const shape = WORLD_SHAPES[code];
    if (!shape) continue;
    const parts = shape.split(/(?=M)/).map((d) => ({ d, box: pathBox(d) }));
    const main = parts.reduce((x, y) => (area(y.box) > area(x.box) ? y : x));
    const [mx, my] = mid(main.box);
    for (const p of parts) {
      const [px, py] = mid(p.box);
      if (Math.hypot(px - mx, py - my) <= 45) pieces.push(p);
    }
  }
  if (!pieces.length) return '';
  const x0 = Math.min(...pieces.map((p) => p.box[0]));
  const y0 = Math.min(...pieces.map((p) => p.box[1]));
  const x1 = Math.max(...pieces.map((p) => p.box[2]));
  const y1 = Math.max(...pieces.map((p) => p.box[3]));
  const scale = 28 / Math.max(x1 - x0, y1 - y0, 4);
  const tx = 32 - ((x0 + x1) / 2) * scale;
  const ty = 32 - ((y0 + y1) / 2) * scale;
  const out =
    `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})" fill="${ink}" fill-opacity="0.28" stroke="${ink}" ` +
    `stroke-width="${(0.9 / scale).toFixed(3)}" stroke-linejoin="round"><path d="${pieces.map((p) => p.d).join('')}"/></g>`;
  mapCache.set(key, out);
  return out;
}

/** The bounds of one map piece (absolute M, then relative l/h/v steps). */
function pathBox(d: string): [number, number, number, number] {
  const tokens = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+/g) ?? [];
  let x = 0;
  let y = 0;
  let cmd = 'M';
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = () => {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  };
  for (let i = 0; i < tokens.length; ) {
    const t = tokens[i];
    if (/[A-Za-z]/.test(t)) {
      cmd = t;
      i++;
      continue;
    }
    const a = Number(tokens[i]);
    if (cmd === 'h' || cmd === 'H') {
      x = cmd === 'h' ? x + a : a;
      i++;
    } else if (cmd === 'v' || cmd === 'V') {
      y = cmd === 'v' ? y + a : a;
      i++;
    } else {
      const b = Number(tokens[i + 1]);
      if (cmd === 'l' || cmd === 'm') {
        x += a;
        y += b;
      } else {
        x = a;
        y = b;
      }
      i += 2;
    }
    add();
  }
  return box;
}
const area = (b: [number, number, number, number]) => (b[2] - b[0]) * (b[3] - b[1]);
const mid = (b: [number, number, number, number]) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] as const;

function glyphOf(icon: BadgeIcon, ink: string): string {
  if (icon.startsWith('map:')) return mapGlyph(icon.slice(4).split(' '), ink);
  return `<g transform="translate(19 19) scale(1.083)" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[icon as GlyphName]}</g>`;
}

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
        glyphOf(icon, ink) +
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
          {report.badgesEarned.toLocaleString('en-US')} of {report.total.toLocaleString('en-US')} badges earned · {report.earned.length.toLocaleString('en-US')} levels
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
