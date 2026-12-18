import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { pinnedFirst } from "@/lib/profile-style";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";

import { Avatar } from "./avatar";
import { ThemedText } from "./themed-text";
import { Grid } from "./ui";
import { Accent, Spacing } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import {
  progressLabel,
  progressOf,
  MAX_LEVEL,
  RANKS,
  rankBandProgress,
  rankSpan,
  showcase,
  type Badge,
  type BadgeIcon,
  type BadgeReport,
  type BadgeTrack,
  type Metal,
  METAL_NAMES,
} from "@/lib/badges";
import { GLYPHS, type GlyphName } from "@/lib/badge-glyphs";
import { formatShortDistance } from "@/lib/prefs";
import type { User } from "@/lib/types";
import { WORLD_SHAPES } from "@/lib/world-map-data";
import { usePopupEdge } from "@/hooks/use-popup-edge";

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
  const key = `${codes.join(" ")}|${ink}`;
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
  if (!pieces.length) return "";
  const x0 = Math.min(...pieces.map((p) => p.box[0]));
  const y0 = Math.min(...pieces.map((p) => p.box[1]));
  const x1 = Math.max(...pieces.map((p) => p.box[2]));
  const y1 = Math.max(...pieces.map((p) => p.box[3]));
  const scale = 28 / Math.max(x1 - x0, y1 - y0, 4);
  const tx = 32 - ((x0 + x1) / 2) * scale;
  const ty = 32 - ((y0 + y1) / 2) * scale;
  const out =
    `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})" fill="${ink}" fill-opacity="0.28" stroke="${ink}" ` +
    `stroke-width="${(0.9 / scale).toFixed(3)}" stroke-linejoin="round"><path d="${pieces.map((p) => p.d).join("")}"/></g>`;
  mapCache.set(key, out);
  return out;
}

/** The bounds of one map piece (absolute M, then relative l/h/v steps). */
function pathBox(d: string): [number, number, number, number] {
  const tokens = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+/g) ?? [];
  let x = 0;
  let y = 0;
  let cmd = "M";
  const box: [number, number, number, number] = [
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
  ];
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
    if (cmd === "h" || cmd === "H") {
      x = cmd === "h" ? x + a : a;
      i++;
    } else if (cmd === "v" || cmd === "V") {
      y = cmd === "v" ? y + a : a;
      i++;
    } else {
      const b = Number(tokens[i + 1]);
      if (cmd === "l" || cmd === "m") {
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
const area = (b: [number, number, number, number]) =>
  (b[2] - b[0]) * (b[3] - b[1]);
const mid = (b: [number, number, number, number]) =>
  [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] as const;

function glyphOf(icon: BadgeIcon, ink: string): string {
  if (icon.startsWith("map:")) return mapGlyph(icon.slice(4).split(" "), ink);
  return `<g transform="translate(19 19) scale(1.083)" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[icon as GlyphName]}</g>`;
}

/** Muted finishes: ring, glyph and tint for light and dark screens. */
const FINISH: Record<
  Metal,
  { ring: string; ink: string; inkDark: string; deep: [string, string] }
> = {
  0: {
    ring: "#B98A5E",
    ink: "#8A5E37",
    inkDark: "#D9AE85",
    deep: ["#C8956A", "#8A5A33"],
  }, // bronze
  1: {
    ring: "#9AA5B0",
    ink: "#5C6873",
    inkDark: "#C3CCD5",
    deep: ["#A9B4C0", "#66727F"],
  }, // silver
  2: {
    ring: "#C9A54A",
    ink: "#8A6B1C",
    inkDark: "#E3C677",
    deep: ["#E0BC55", "#A27A1E"],
  }, // gold
  3: {
    ring: "#6FA3AE",
    ink: "#2F6672",
    inkDark: "#9CCAD3",
    deep: ["#7DB8C4", "#336F7C"],
  }, // platinum
  4: {
    ring: "#8E83C4",
    ink: "#54498E",
    inkDark: "#BDB4E8",
    deep: ["#A396E0", "#5B4D9E"],
  }, // diamond
};

/** The full-colour background of a badge with every level done, in its final finish. */
export const finishGradient = (m: Metal) => FINISH[m].deep;

/** The finish's colour, for small marks such as progress bars and level dots. */
export const metalColor = (m: Metal) => FINISH[m].ring;

function medalUri(
  icon: BadgeIcon,
  metal: Metal | null,
  dark: boolean,
  solid = false,
): string {
  if (solid && metal !== null) {
    // Every level done: a white medallion on the finish's colour, with the glyph in the deep finish.
    const deep = FINISH[metal].deep[1];
    return (
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
          `<circle cx="32" cy="32" r="30" fill="#ffffff" fill-opacity="0.95" stroke="#ffffff" stroke-width="2"/>` +
          `<circle cx="32" cy="32" r="25.5" fill="none" stroke="${deep}" stroke-opacity="0.5" stroke-width="1.2"/>` +
          glyphOf(icon, deep) +
          `</svg>`,
      )
    );
  }
  const f = metal === null ? null : FINISH[metal];
  const ring = f ? f.ring : dark ? "#4a4f55" : "#c9cdd1";
  const ink = f ? (dark ? f.inkDark : f.ink) : dark ? "#6b7177" : "#a9aeb3";
  const tint = f ? `${f.ring}${dark ? "33" : "24"}` : "none";
  const dash = f ? "" : ' stroke-dasharray="3 3"';
  return (
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
        `<circle cx="32" cy="32" r="30" fill="${tint}" stroke="${ring}" stroke-width="2"${dash}/>` +
        (f
          ? `<circle cx="32" cy="32" r="25.5" fill="none" stroke="${ring}" stroke-opacity="0.45" stroke-width="1"/>`
          : "") +
        glyphOf(icon, ink) +
        `</svg>`,
    )
  );
}

/** A badge's medallion; `metal` null draws it locked. */
export function BadgeMedal({
  icon,
  metal,
  size = 56,
  solid,
}: {
  icon: BadgeIcon;
  metal: Metal | null;
  size?: number;
  solid?: boolean;
}) {
  const dark = useColorScheme() === "dark";
  return (
    <Image
      source={{ uri: medalUri(icon, metal, dark, solid) }}
      style={{ width: size, height: size }}
      contentFit="contain"
    />
  );
}

/** "Mar 2025", for when a badge was earned. */
export function earnedLabel(b: Badge): string {
  if (!b.earned) return "";
  if (!b.earnedOn)
    return b.group === "community" ? "Earned" : "From your countries";
  const d = new Date(`${b.earnedOn}T00:00:00Z`);
  return `Earned ${d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}`;
}

/** A medal with its name and level under it, for the profile's row of badges. */
export function BadgeChip({
  badge,
  size = 60,
}: {
  badge: Badge;
  size?: number;
}) {
  return (
    <View
      style={styles.chip}
      accessibilityLabel={`${badge.name}, ${METAL_NAMES[badge.metal]}. ${badge.goal}`}
    >
      <BadgeMedal icon={badge.icon} metal={badge.metal} size={size} />
      <ThemedText type="smallBold" style={styles.chipName} numberOfLines={2}>
        {keepLastWordsTogether(badge.name)}
      </ThemedText>
      <ThemedText
        type="small"
        themeColor="textSecondary"
        style={styles.chipSub}
        numberOfLines={1}
      >
        {badge.levels > 1
          ? `Level ${badge.level} of ${badge.levels}`
          : METAL_NAMES[badge.metal]}
      </ThemedText>
    </View>
  );
}

/** A thin bar in the next level's finish. */
export function ProgressBar({ value, metal }: { value: number; metal: Metal }) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
      <View
        style={[
          styles.barFill,
          {
            width: `${Math.round(value * 100)}%`,
            backgroundColor: metalColor(metal),
          },
        ]}
      />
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
        <View
          key={b.key}
          style={[
            styles.dot,
            {
              backgroundColor: b.earned
                ? metalColor(b.metal)
                : theme.backgroundSelected,
            },
          ]}
        />
      ))}
    </View>
  );
}

/**
 * A little shine for badges with every level done: a soft highlight across the top, a diagonal sheen and
 * two small sparkles. On a computer the sheen brightens and the card lifts a touch on hover.
 */
function Shine({ bright }: { bright?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={["rgba(255,255,255,0.12)", "rgba(255,255,255,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.55 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          "rgba(255,255,255,0)",
          bright ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.1)",
          "rgba(255,255,255,0)",
        ]}
        locations={bright ? [0.3, 0.45, 0.6] : [0.4, 0.52, 0.64]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <ThemedText
        style={[styles.sparkle, { top: 12, right: 16, fontSize: 14 }]}
      >
        ✦
      </ThemedText>
    </View>
  );
}

/** React Native Web adds `hovered` to a Pressable's state; phones never set it. */
const isHovered = (state: object) => !!(state as { hovered?: boolean }).hovered;

/** A soft white glow behind a finished badge's medallion. */
function Glow({ size, children }: { size: number; children: ReactNode }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        shadowColor: "#ffffff",
        shadowOpacity: 0.4,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
      }}
    >
      {children}
    </View>
  );
}

/** Joins the last two words with a no-break space, so a line never ends with one word left on its own. */
export const keepLastWordsTogether = (text: string) =>
  text.replace(/ (\S+)$/, "\u00A0$1");

/** First words of badge goals and how they read once done: "Visit 25 countries" → "Visited 25 countries". */
const PAST: Record<string, string> = {
  Visit: "Visited",
  Fly: "Flew",
  Go: "Went",
  Drive: "Drove",
  Take: "Took",
  See: "Saw",
  Set: "Set",
  Stay: "Stayed",
  Reach: "Reached",
  Travel: "Travelled",
  Start: "Started",
  Plan: "Planned",
  Have: "Had",
  Get: "Got",
  Make: "Made",
  Share: "Shared",
  Put: "Put",
  Add: "Added",
  Copy: "Copied",
  Cross: "Crossed",
  Spend: "Spent",
  Ride: "Rode",
  Join: "Joined",
  Organise: "Organised",
  Hike: "Hiked",
  Sleep: "Slept",
  Eat: "Ate",
  Try: "Tried",
  Do: "Did",
  Catch: "Caught",
  Use: "Used",
  Land: "Landed",
  Book: "Booked",
  Collect: "Collected",
  Explore: "Explored",
  Swim: "Swam",
  Spot: "Spotted",
  Walk: "Walked",
  Camp: "Camped",
  Sail: "Sailed",
  Cruise: "Cruised",
  Pass: "Passed",
  Follow: "Followed",
  Help: "Helped",
  Earn: "Earned",
  Be: "Were",
};

/** What a finished badge's top level took, said as done: "Visited every country in the Nordics". */
export function achieved(goal: string): string {
  // Collections list their countries after a colon; the card only needs the headline.
  const [first, ...rest] = goal.split(":")[0].split(" ");
  const past = PAST[first];
  return keepLastWordsTogether(
    past ? [past, ...rest].join(" ") : goal.split(":")[0],
  );
}

/** "✓ Gold · All 5 levels · Jul 2026" for a finished badge. */
function doneTag(t: BadgeTrack): string {
  const top = t.top!;
  const levels = t.badges.length;
  const when = top.earnedOn ? earnedLabel(top).replace("Earned ", "") : "";
  return [
    "✓ " + METAL_NAMES[top.metal],
    levels > 1 ? `All ${levels} levels` : "",
    when,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** True when every level of a track is done. */
export const isComplete = (t: BadgeTrack) => !t.next && !!t.top;

/** A track's state for sorting and filters: done, started, or not started. */
export function trackState(t: BadgeTrack): "complete" | "progress" | "new" {
  if (isComplete(t)) return "complete";
  return t.value > 0 || t.top ? "progress" : "new";
}

/**
 * Badges done first (best finish, then newest), then in progress by how much of the whole badge is done
 * (levels earned plus progress to the next), then not started, as listed.
 */
export function sortByDone(list: BadgeTrack[]): BadgeTrack[] {
  const order = { complete: 0, progress: 1, new: 2 };
  return [...list].sort((a, b) => {
    const sa = trackState(a);
    const sb = trackState(b);
    if (sa !== sb) return order[sa] - order[sb];
    if (sa === "complete")
      return (
        b.top!.metal - a.top!.metal ||
        (b.top!.earnedOn ?? "").localeCompare(a.top!.earnedOn ?? "")
      );
    if (sa === "progress")
      return (
        (b.top?.level ?? 0) / b.badges.length +
        progressOf(b) / b.badges.length -
        ((a.top?.level ?? 0) / a.badges.length +
          progressOf(a) / a.badges.length)
      );
    return 0;
  });
}

/**
 * One track on the badges page: the level reached (or the first, locked), what the next one needs with a
 * progress bar, and level dots. Every card is the same height (two lines for the goal, a progress row even
 * when there's nothing to show), so the grid reads evenly. A track with every level done turns full colour
 * in its final finish (diamond, gold...). Tap to see every level in a sheet.
 */
export function TrackCard({ track }: { track: BadgeTrack }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const shown = track.top ?? track.badges[0];
  const next = track.next;
  const km = formatShortDistance;
  const levels = track.badges.length;
  const done = isComplete(track);
  const white = done ? { color: "#ffffff" } : null;
  const soft = done ? { color: "rgba(255,255,255,0.85)" } : null;
  const body = (
    <>
      <View style={styles.cardHead}>
        {done ? (
          <Glow size={52}>
            <BadgeMedal
              icon={shown.icon}
              metal={track.top!.metal}
              size={52}
              solid
            />
          </Glow>
        ) : (
          <BadgeMedal
            icon={shown.icon}
            metal={track.top ? track.top.metal : null}
            size={52}
          />
        )}
        <View style={styles.cardText}>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={[styles.kicker, soft]}
            numberOfLines={1}
          >
            {track.title}
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={[styles.cardName, white]}
            numberOfLines={1}
          >
            {track.top ? track.top.name : "Not yet"}
          </ThemedText>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            numberOfLines={2}
            style={[styles.goal, soft]}
          >
            {next
              ? keepLastWordsTogether(
                  `${track.top ? "Next: " : ""}${next.goal}`,
                )
              : achieved(track.top!.goal)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.cardFoot}>
        {next && (levels > 1 || track.value > 0) ? (
          <View style={styles.progressRow}>
            <View style={{ flex: 1 }}>
              <ProgressBar value={progressOf(track)} metal={next.metal} />
            </View>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.progressText}
              numberOfLines={1}
            >
              {progressLabel(track, km)}
            </ThemedText>
          </View>
        ) : done ? (
          <View style={styles.progressRow}>
            <View style={styles.doneTag}>
              <ThemedText style={styles.doneTagText}>
                {doneTag(track)}
              </ThemedText>
            </View>
          </View>
        ) : (
          <View style={styles.progressRow} />
        )}
        <View style={styles.footRow}>
          <View style={{ flex: 1 }}>
            {done ? null : <LevelDots track={track} />}
          </View>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={[styles.progressText, soft]}
          >
            {levels > 1
              ? `${track.badges.filter((b) => b.earned).length} of ${levels} levels ›`
              : "Details ›"}
          </ThemedText>
        </View>
      </View>
    </>
  );
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${track.title}${done ? ", complete" : ""}: see ${levels === 1 ? "the badge" : `all ${levels} levels`}`}
        style={(state) => [
          styles.card,
          { backgroundColor: theme.backgroundElement },
          done ? styles.cardDone : null,
          done && isHovered(state) ? styles.lift : null,
        ]}
      >
        {(state) =>
          done ? (
            <LinearGradient
              colors={finishGradient(track.top!.metal)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.card, styles.fill]}
            >
              <Shine bright={isHovered(state)} />
              {body}
            </LinearGradient>
          ) : (
            body
          )
        }
      </Pressable>
      <LevelsSheet track={track} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * A small centred tile for a badge: medal on top, name, then the level or progress. Fully earned ones are
 * full colour with a little shine; in progress ones show a thin bar; not started ones are quiet grey. `large`
 * is the size of the badges page's cards (its Earned filter); the View all page uses the small one.
 */
export function BadgeTile({
  track,
  large,
}: {
  track: BadgeTrack;
  large?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const done = isComplete(track);
  const shown = track.top ?? track.badges[0];
  const levels = track.badges.length;
  const sub = done
    ? doneTag(track)
    : track.top
      ? `Level ${track.top.level} of ${levels}`
      : track.value > 0
        ? progressLabel(track, formatShortDistance)
        : "Not started";
  const medal = large ? 64 : 56;
  const big = large ? styles.tileLarge : null;
  const inner = (
    <>
      {done ? (
        <Glow size={medal}>
          <BadgeMedal
            icon={shown.icon}
            metal={track.top!.metal}
            size={medal}
            solid
          />
        </Glow>
      ) : (
        <BadgeMedal
          icon={shown.icon}
          metal={track.top ? track.top.metal : null}
          size={medal}
        />
      )}
      {/* One-level badges are often named after their track; don't say it twice. */}
      <ThemedText
        type="small"
        style={[
          styles.tileKicker,
          { color: done ? "rgba(255,255,255,0.85)" : theme.textSecondary },
        ]}
        numberOfLines={1}
      >
        {track.title === (track.top ?? shown).name ? " " : track.title}
      </ThemedText>
      <ThemedText
        type="smallBold"
        style={[
          styles.tileName,
          large ? styles.tileNameLarge : null,
          done ? { color: "#fff" } : !track.top ? { opacity: 0.6 } : null,
        ]}
        numberOfLines={1}
      >
        {track.top ? track.top.name : shown.name}
      </ThemedText>
      {done ? (
        <ThemedText
          type="small"
          style={[styles.tileDid, large ? styles.tileDidLarge : null]}
          numberOfLines={2}
        >
          {achieved(track.top!.goal)}
        </ThemedText>
      ) : null}
      {!done && track.next && (track.top || track.value > 0) ? (
        <View style={{ alignSelf: "stretch", paddingHorizontal: Spacing.two }}>
          <ProgressBar value={progressOf(track)} metal={track.next.metal} />
        </View>
      ) : null}
      <ThemedText
        type="small"
        style={[
          styles.tileSub,
          large ? styles.tileSubLarge : null,
          { color: done ? "rgba(255,255,255,0.9)" : theme.textSecondary },
        ]}
        numberOfLines={1}
      >
        {sub}
      </ThemedText>
    </>
  );
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${track.title}, ${sub}`}
        style={(state) => [
          styles.tile,
          big,
          { backgroundColor: theme.backgroundElement },
          done ? styles.cardDone : null,
          done && isHovered(state) ? styles.lift : null,
        ]}
      >
        {(state) =>
          done ? (
            <LinearGradient
              colors={finishGradient(track.top!.metal)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.tile, big, styles.fill]}
            >
              <Shine bright={isHovered(state)} />
              {inner}
            </LinearGradient>
          ) : (
            inner
          )
        }
      </Pressable>
      <LevelsSheet track={track} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Every level of a track: medal, name, what it takes, and when it was earned. */
function LevelsSheet({
  track,
  open,
  onClose,
}: {
  track: BadgeTrack;
  open: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.background }, edge]}
          onPress={() => {}}
        >
          <View style={styles.sheetHead}>
            <BadgeMedal
              icon={track.icon}
              metal={track.top ? track.top.metal : null}
              size={44}
            />
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold" style={styles.cardName}>
                {track.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {track.badges.filter((b) => b.earned).length} of{" "}
                {track.badges.length} earned
                {track.next
                  ? ` · ${progressLabel(track, formatShortDistance)}`
                  : ""}
              </ThemedText>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <ThemedText
                style={{ fontSize: 22, lineHeight: 24 }}
                themeColor="textSecondary"
              >
                ×
              </ThemedText>
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: 460 }}
            contentContainerStyle={styles.levels}
          >
            {track.badges.map((b) => (
              <View key={b.key} style={styles.levelRow}>
                <BadgeMedal
                  icon={b.icon}
                  metal={b.earned ? b.metal : null}
                  size={34}
                />
                <View style={{ flex: 1 }}>
                  <ThemedText
                    type="smallBold"
                    style={{ opacity: b.earned ? 1 : 0.6 }}
                    numberOfLines={1}
                  >
                    {b.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {keepLastWordsTogether(b.goal)}
                  </ThemedText>
                </View>
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  style={styles.levelDate}
                  numberOfLines={1}
                >
                  {b.earned
                    ? earnedLabel(b).replace("Earned ", "")
                    : METAL_NAMES[b.metal]}
                </ThemedText>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Each rank's colours (by rank 1 to 10, not level), from first steps (slate) through blues and purples to Legend gold. */
const RANK_COLORS: [string, string][] = [
  ["#7B8794", "#4B5563"], // Newcomer
  ["#4FB39C", "#2F7A6A"], // Stroller
  ["#3BAFC8", "#1D6F82"], // Rover
  ["#4A90E2", "#24569B"], // Pathfinder
  ["#F29A4A", "#B4511E"], // Trailblazer
  ["#5C6FE0", "#2C3A8F"], // Navigator
  ["#9B6BE8", "#5A2FA3"], // Jet-setter
  ["#E0609A", "#8F2560"], // Nomad
  ["#3A4256", "#141824"], // Odyssey
  ["#F2C14E", "#B07A12"], // Legend
];
export const rankColors = (tier: number) =>
  RANK_COLORS[Math.max(0, Math.min(RANK_COLORS.length - 1, tier - 1))];

/** A shield in the rank's colours with the level number on it, drawn in SVG so it looks the same on web and phones. */
export function RankEmblem({
  level,
  tier,
  size = 44,
}: {
  level: number;
  tier: number;
  size?: number;
}) {
  const [a, b] = rankColors(tier);
  const uri =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="72" viewBox="0 0 64 72">` +
        `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
        `<path d="M32 3 L59 12 L59 36 C59 52 47 63 32 69 C17 63 5 52 5 36 L5 12 Z" fill="url(#s)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M32 10 L52 17 L52 36 C52 48 43 56 32 61 C21 56 12 48 12 36 L12 17 Z" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.5"/>` +
        `</svg>`,
    );
  return (
    <View
      style={{
        width: size,
        height: size * 1.125,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
      />
      <ThemedText
        style={{
          color: "#fff",
          fontWeight: "800",
          fontSize: size * (level >= 10 ? 0.34 : 0.4),
          lineHeight: size * 0.48,
          marginTop: -size * 0.06,
        }}
      >
        {level}
      </ThemedText>
    </View>
  );
}

/**
 * The opt-in mini rank badge on a profile (Settings → Profile → Show my rank): the shield with the level on
 * it and "Nomad · Level 37" in the rank's colour. Taps through to the badges page.
 */
export function RankPill({
  report,
  href,
}: {
  report: BadgeReport;
  href?: string;
}) {
  const r = report.rank;
  const [a, b] = rankColors(r.tier);
  const body = (
    <View
      style={[styles.rankPill, { borderColor: a, backgroundColor: `${a}1f` }]}
    >
      <RankEmblem level={r.level} tier={r.tier} size={20} />
      <ThemedText
        type="smallBold"
        style={{ color: b, fontSize: 13, lineHeight: 18 }}
      >
        {r.name} · Level {r.level}
      </ThemedText>
    </View>
  );
  if (!href) return body;
  return (
    <Pressable
      onPress={() => router.push(href as Href)}
      accessibilityRole="link"
      accessibilityLabel={`${r.name}, level ${r.level} of 50. See badges`}
      style={({ pressed }) => [
        { alignSelf: "flex-start" },
        pressed && { opacity: 0.8 },
      ]}
    >
      {body}
    </Pressable>
  );
}

/** Small solid medallions with how many levels of each finish, diamond first. */
export function MetalCounts({
  report,
  onColour,
}: {
  report: BadgeReport;
  onColour?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.metalRow}>
      {([4, 3, 2, 1, 0] as Metal[]).map((m) => {
        const n = report.earned.filter((b) => b.metal === m).length;
        return (
          <View
            key={m}
            style={[styles.metal, { opacity: n ? 1 : 0.45 }]}
            accessibilityLabel={`${n} ${METAL_NAMES[m].toLowerCase()}`}
          >
            <LinearGradient
              colors={finishGradient(m)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.metalCoin}
            >
              <ThemedText style={styles.metalNum}>{n}</ThemedText>
            </LinearGradient>
            <ThemedText
              style={[
                styles.metalName,
                {
                  color: onColour
                    ? "rgba(255,255,255,0.85)"
                    : theme.textSecondary,
                },
              ]}
            >
              {METAL_NAMES[m]}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Ten steps, one per rank: done ones solid, the current one filling up through its five levels, the rest
 * faint. Hover a step (or tap it on a phone) to see that rank's name, levels and points.
 */
function RankLadder({
  report,
  peek,
  onPeek,
}: {
  report: BadgeReport;
  peek: number | null;
  onPeek: (i: number | null) => void;
}) {
  const r = report.rank;
  const fill = rankBandProgress(r, report.points);
  return (
    <View style={styles.ladder}>
      {RANKS.map((x, i) => {
        const tier = i + 1;
        const w =
          tier < r.tier ? 1 : tier === r.tier ? Math.max(0.08, fill) : 0;
        return (
          <Pressable
            key={x.name}
            onHoverIn={() => onPeek(i)}
            onHoverOut={() => onPeek(null)}
            onPress={() => onPeek(peek === i ? null : i)}
            accessibilityRole="button"
            accessibilityLabel={`${x.name}, levels ${rankSpan(tier).from} to ${rankSpan(tier).to}, from ${x.at.toLocaleString("en-US")} points`}
            style={styles.stepHit}
          >
            <View
              style={[
                styles.step,
                { backgroundColor: "rgba(255,255,255,0.22)" },
                peek === i ? styles.stepPeek : null,
              ]}
            >
              <View
                style={{
                  width: `${Math.round(w * 100)}%`,
                  height: "100%",
                  backgroundColor: "#fff",
                  borderRadius: 3,
                }}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** "Navigator · levels 26–30 · 360 points · 82 to go", for the ladder step being looked at. */
function peekLabel(i: number, report: BadgeReport): string {
  const x = RANKS[i];
  const tier = i + 1;
  const span = rankSpan(tier);
  const status =
    tier < report.rank.tier
      ? "reached"
      : tier === report.rank.tier
        ? "you’re here"
        : `${(x.at - report.points).toLocaleString("en-US")} to go`;
  return `${x.name} · levels ${span.from}–${span.to} · ${x.at.toLocaleString("en-US")} points · ${status}`;
}

/** Every rank with the points it takes, the ones reached ticked and yours highlighted. */
function RanksSheet({
  report,
  open,
  onClose,
}: {
  report: BadgeReport;
  open: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const r = report.rank;
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.background }, edge]}
          onPress={() => {}}
        >
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold" style={styles.cardName}>
                Traveller levels
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {report.points.toLocaleString("en-US")} points so far: level{" "}
                {r.level} of {MAX_LEVEL}. Ten ranks of five levels each. Badge
                levels are worth 1 (bronze), 2 (silver), 3 (gold), 5 (platinum)
                or 8 (diamond).
              </ThemedText>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <ThemedText
                style={{ fontSize: 22, lineHeight: 24 }}
                themeColor="textSecondary"
              >
                ×
              </ThemedText>
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: 480 }}
            contentContainerStyle={{ gap: Spacing.one }}
          >
            {RANKS.map((x, i) => {
              const tier = i + 1;
              const span = rankSpan(tier);
              const here = tier === r.tier;
              const reached = tier <= r.tier;
              return (
                <View
                  key={x.name}
                  style={[
                    styles.rankRow,
                    here ? { backgroundColor: theme.backgroundElement } : null,
                  ]}
                >
                  <View style={{ opacity: reached ? 1 : 0.45 }}>
                    <RankEmblem
                      level={here ? r.level : span.from}
                      tier={tier}
                      size={30}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText
                      type="smallBold"
                      style={{ opacity: reached ? 1 : 0.7 }}
                    >
                      {x.name}
                    </ThemedText>
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      style={styles.progressText}
                    >
                      {`Levels ${span.from}–${span.to} · `}
                      {x.at
                        ? `from ${x.at.toLocaleString("en-US")} points`
                        : "where everyone starts"}
                    </ThemedText>
                  </View>
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    style={styles.progressText}
                  >
                    {here
                      ? `You’re level ${r.level}`
                      : reached
                        ? "✓ Reached"
                        : `${(x.at - report.points).toLocaleString("en-US")} to go`}
                  </ThemedText>
                </View>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * The traveller's level, as a colourful card in their rank's colours: their picture (or traveller skin) with
 * the level shield, the rank name, a ladder of all ten ranks, and how far to the next level. The full version (the
 * badges page) also counts medals by finish and, on your own page, lets you change your traveller.
 */
export function RankCard({
  report,
  compact,
  user,
  onChangeSkin,
}: {
  report: BadgeReport;
  compact?: boolean;
  user?: Pick<User, "id" | "name" | "avatarUrl">;
  onChangeSkin?: () => void;
}) {
  const r = report.rank;
  const [w, setW] = useState(0);
  const [peek, setPeek] = useState<number | null>(null);
  const [ranksOpen, setRanksOpen] = useState(false);
  const wide = w >= 720;
  const pic = compact ? 56 : 92;
  const left = r.next ? r.next.at - report.points : 0;
  return (
    <LinearGradient
      colors={rankColors(r.tier)}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[styles.hero, compact ? styles.heroCompact : null]}
    >
      <View
        style={[
          styles.heroMain,
          wide ? { flexDirection: "row", alignItems: "center" } : null,
        ]}
      >
        <View style={styles.heroWho}>
          {user ? (
            <View>
              <View
                style={[
                  styles.heroPic,
                  {
                    width: pic + 8,
                    height: pic + 8,
                    borderRadius: (pic + 8) / 2,
                  },
                ]}
              >
                <Avatar user={user} size={pic} />
              </View>
              <View style={styles.heroShield}>
                <RankEmblem
                  level={r.level}
                  tier={r.tier}
                  size={compact ? 26 : 36}
                />
              </View>
            </View>
          ) : (
            <RankEmblem
              level={r.level}
              tier={r.tier}
              size={compact ? 44 : 56}
            />
          )}
          <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
            <ThemedText style={styles.heroKicker}>
              {r.next
                ? `Level ${r.level} of ${MAX_LEVEL}`
                : `Level ${MAX_LEVEL} · Maxed out`}
            </ThemedText>
            <ThemedText
              style={[
                styles.heroName,
                compact ? { fontSize: 22, lineHeight: 28 } : null,
              ]}
              numberOfLines={1}
            >
              {r.name}
            </ThemedText>
            <View style={styles.heroPills}>
              <View style={styles.pill}>
                <ThemedText style={styles.pillText}>
                  ★ {report.points.toLocaleString("en-US")} points
                </ThemedText>
              </View>
              {!compact ? (
                <View style={styles.pill}>
                  <ThemedText style={styles.pillText}>
                    {report.badgesEarned} of {report.total} badges ·{" "}
                    {report.earned.length} levels
                  </ThemedText>
                </View>
              ) : null}
            </View>
          </View>
        </View>
        {!compact ? (
          <View
            style={[styles.heroSide, wide ? { alignItems: "flex-end" } : null]}
          >
            <MetalCounts report={report} onColour />
            {onChangeSkin ? (
              <Pressable
                onPress={onChangeSkin}
                accessibilityRole="button"
                style={styles.heroButton}
              >
                <ThemedText style={styles.heroButtonText}>
                  Change your traveller
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      <View style={{ gap: 6 }}>
        <RankLadder report={report} peek={peek} onPeek={setPeek} />
        <View style={styles.ladderLabels}>
          <ThemedText
            style={[styles.ladderText, { flexShrink: 1 }]}
            numberOfLines={1}
          >
            {peek === null ? r.name : peekLabel(peek, report)}
          </ThemedText>
          <View style={styles.ladderRight}>
            {peek === null ? (
              <ThemedText style={styles.ladderText}>
                {r.next
                  ? `${left.toLocaleString("en-US")} points to level ${r.next.level}${r.next.name !== r.name ? ` (${r.next.name})` : ""}`
                  : "Every level reached. Legendary."}
              </ThemedText>
            ) : null}
            <Pressable
              onPress={() => setRanksOpen(true)}
              hitSlop={6}
              accessibilityRole="button"
            >
              <ThemedText style={[styles.ladderText, styles.ladderLink]}>
                See all levels ›
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
      <RanksSheet
        report={report}
        open={ranksOpen}
        onClose={() => setRanksOpen(false)}
      />
    </LinearGradient>
  );
}

/**
 * The profile's badges: how many earned, the best of each track, and on your own profile the ones you're
 * closest to. "See all" opens the full page.
 */
export function ProfileBadges({
  report,
  href,
  own,
  almost,
  pinned,
}: {
  report: BadgeReport;
  href: string;
  own?: boolean;
  almost: BadgeTrack[];
  /** Badges (track ids) the traveller pinned in Customize profile: they lead the row. */
  pinned?: string[];
}) {
  const theme = useTheme();
  const best = pinnedFirst(showcase(report), { showcase: pinned });
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [x, setX] = useState(0);
  const step = CHIP + Spacing.two;
  const total = best.length * step - Spacing.two;
  const overflows = width > 0 && total > width + 4;
  const page = (dir: 1 | -1) =>
    scroller.current?.scrollTo({
      x: Math.max(0, x + dir * Math.max(step, Math.floor(width / step) * step)),
      animated: true,
    });
  return (
    <View style={styles.profile}>
      <RankCard report={report} compact />
      <View style={styles.rowHead}>
        <ThemedText type="small" themeColor="textSecondary">
          {report.badgesEarned.toLocaleString("en-US")} of{" "}
          {report.total.toLocaleString("en-US")} badges earned ·{" "}
          {report.earned.length.toLocaleString("en-US")} levels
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
                  accessibilityLabel={
                    dir < 0 ? "Previous badges" : "More badges"
                  }
                  style={[
                    styles.arrow,
                    {
                      borderColor: theme.backgroundSelected,
                      opacity: on ? 1 : 0.35,
                    },
                  ]}
                >
                  <ThemedText style={{ fontSize: 18, lineHeight: 20 }}>
                    {dir < 0 ? "‹" : "›"}
                  </ThemedText>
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
          contentContainerStyle={styles.badgeRow}
        >
          {best.map((b) => (
            <View key={b.key} style={{ width: CHIP }}>
              <BadgeChip badge={b} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {own && almost.length ? (
        <View style={styles.almost}>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.kicker}
          >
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
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    style={styles.progressText}
                    numberOfLines={1}
                  >
                    {progressLabel(t, formatShortDistance)}
                  </ThemedText>
                </View>
              </View>
            ))}
          </Grid>
        </View>
      ) : null}
      <Link href={href as never} asChild>
        <Pressable
          hitSlop={6}
          style={{ alignSelf: "flex-start" }}
          accessibilityRole="link"
        >
          <ThemedText type="small" style={{ color: Accent }}>
            See all {report.total.toLocaleString("en-US")} badges
          </ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

/** Width of one badge in the profile's row. */
const CHIP = 112;

const styles = StyleSheet.create({
  rankPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 2,
    paddingLeft: 4,
    paddingRight: 10,
  },
  rowHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
  arrows: { flexDirection: "row", gap: Spacing.two },
  arrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeRow: { gap: Spacing.two, paddingBottom: Spacing.one },
  chip: { alignItems: "center", gap: 2 },
  chipName: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 17,
    marginTop: Spacing.one,
  },
  chipSub: { textAlign: "center", fontSize: 11, lineHeight: 14 },
  bar: { height: 4, borderRadius: 2, overflow: "hidden" },
  barFill: { height: 4, borderRadius: 2 },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: 4, flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  cardDone: {
    padding: 0,
    overflow: "hidden",
    alignItems: "stretch",
    justifyContent: "flex-start",
  },
  fill: { flex: 1, alignSelf: "stretch", borderRadius: 0 },
  doneTag: {
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  doneTagText: {
    color: "#fff",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
  },
  tileDid: {
    color: "#ffffff",
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
    fontWeight: "600",
  },
  tileDidLarge: { fontSize: 14, lineHeight: 19 },
  tileLarge: { minHeight: 168, gap: 6 },
  tileNameLarge: { fontSize: 17, lineHeight: 22 },
  tileSubLarge: { fontSize: 13, lineHeight: 18 },
  lift: {
    transform: [{ translateY: -2 }],
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  sparkle: {
    position: "absolute",
    color: "#ffffff",
    lineHeight: 18,
    opacity: 0.75,
  },
  tile: {
    flex: 1,
    minHeight: 150,
    borderRadius: 14,
    padding: Spacing.three,
    gap: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tileKicker: {
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontSize: 10,
    lineHeight: 14,
    marginTop: Spacing.one,
    textAlign: "center",
  },
  tileName: { fontSize: 14, lineHeight: 19, textAlign: "center" },
  tileSub: { fontSize: 12, lineHeight: 16, textAlign: "center" },
  card: {
    flex: 1,
    minHeight: 168,
    borderRadius: 14,
    padding: Spacing.three,
    gap: Spacing.two,
    justifyContent: "space-between",
  },
  goal: { minHeight: 40 },
  cardFoot: { gap: Spacing.two, paddingLeft: 52 + Spacing.three },
  footRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
    minHeight: 16,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
  sheet: {
    width: "100%",
    maxWidth: 460,
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  hero: {
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.three,
    overflow: "hidden",
  },
  heroCompact: { padding: Spacing.three, borderRadius: 14 },
  heroMain: { gap: Spacing.three, justifyContent: "space-between" },
  heroWho: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    flexShrink: 1,
  },
  heroPic: {
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroShield: { position: "absolute", right: -8, bottom: -6 },
  heroKicker: {
    color: "rgba(255,255,255,0.8)",
    textTransform: "uppercase",
    letterSpacing: 1,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
  },
  heroName: { color: "#fff", fontSize: 30, lineHeight: 36, fontWeight: "800" },
  heroPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.one,
    marginTop: 2,
  },
  pill: {
    backgroundColor: "rgba(0,0,0,0.18)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillText: { color: "#fff", fontSize: 12, lineHeight: 16, fontWeight: "600" },
  heroSide: { gap: Spacing.two },
  heroButton: {
    alignSelf: "flex-start",
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroButtonText: {
    color: "#fff",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  ladder: { flexDirection: "row", gap: 4, marginVertical: -6 },
  step: { height: 8, borderRadius: 3, overflow: "hidden" },
  ladderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  ladderLink: { textDecorationLine: "underline" },
  stepHit: { flex: 1, paddingVertical: 6 },
  stepPeek: {
    outlineWidth: 2,
    outlineColor: "#ffffff",
    outlineStyle: "solid",
    transform: [{ scaleY: 1.4 }],
  },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.two,
    borderRadius: 10,
  },
  ladderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  ladderText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  metalRow: { flexDirection: "row", gap: Spacing.two },
  metal: { alignItems: "center", gap: 3, width: 54 },
  metalCoin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
  },
  metalNum: { color: "#fff", fontWeight: "800", fontSize: 15, lineHeight: 19 },
  metalName: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  cardHead: {
    flexDirection: "row",
    gap: Spacing.three,
    alignItems: "flex-start",
  },
  cardText: { flex: 1, gap: 2, minWidth: 0 },
  kicker: { textTransform: "uppercase", letterSpacing: 0.8, fontSize: 11 },
  cardName: { fontSize: 16, lineHeight: 22 },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    minHeight: 16,
  },
  progressText: { fontSize: 12, lineHeight: 16 },
  levels: { gap: Spacing.three },
  levelRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  levelDate: { fontSize: 12 },
  profile: { gap: Spacing.three },
  almost: { gap: Spacing.two },
  almostRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
});
