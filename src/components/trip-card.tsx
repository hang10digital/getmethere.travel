import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRange, monthLabel } from '@/lib/dates';
import { BUDGETS, mainStyle, STYLE_ICONS, type TripFacts } from '@/lib/explore';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';
import { STAGE_HINT, STAGE_LABEL, type TripStage } from '@/lib/trip-stage';
import type { Badge } from '@/lib/badges';
import type { Trip } from '@/lib/types';

import { BadgeMedal, metalColor } from './badge-ui';
import { HoverHint } from './hover-hint';
import { AddToTripButton } from './save-to-trip';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { Grid } from './ui';
import { LookLink } from './look-group';
import type { LookCard } from './ask-quick-look';
import { TripCover } from './trip-cover';

/**
 * A trip as a big photo with only its title over it, then two quiet lines: who made it (`note` replaces
 * this) with `actions` (e.g. save and copy) at the right, and small icons for when it is, how long, and
 * how often it's been copied. Each icon has a hover label.
 */
/** Up to three badge stamps, slightly tilted, in the photo's top corner. */
function TripStickers({ badges }: { badges: Badge[] }) {
  const shown = badges.slice(0, 3);
  return (
    <View style={styles.stickers} pointerEvents="box-none">
      {shown.map((b, i) => (
        <HoverHint key={b.key} label={`Earned here: ${b.name}`}>
          <View style={[styles.sticker, { borderColor: metalColor(b.metal), transform: [{ rotate: `${[-10, 8, -4][i]}deg` }] }]}>
            <BadgeMedal icon={b.icon} metal={b.metal} size={34} />
          </View>
        </HoverHint>
      ))}
      {badges.length > shown.length ? (
        <View style={[styles.sticker, styles.more]}>
          <ThemedText type="smallBold" style={{ fontSize: 12 }}>
            +{badges.length - shown.length}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

export function TripCard({
  trip,
  actions,
  note,
  noteNode,
  facts,
  onCopy,
  stage,
  stickers,
}: {
  trip: Trip;
  /** Badges earned on this trip, as stamp stickers on the photo (Customize profile → Trip stickers). */
  stickers?: Badge[];
  /** Your own trips (My travel): a small Dreaming / Planning / Booked / Past label on the photo. */
  stage?: TripStage;
  /** Makes the copy count, beside `actions`, the copy button (always shown, 0 too). */
  onCopy?: () => void;
  actions?: React.ReactNode;
  note?: string;
  /** An icon row in place of `note` (My travel). Never wraps. */
  noteNode?: React.ReactNode;
  /** Where it goes and its budget, when the page has worked them out (explore.ts tripFacts). */
  facts?: Pick<TripFacts, 'places' | 'budget' | 'styles'>;
}) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  const me = useStore(selectCurrentUser);
  // Someone else's trip: + keeps it with one of yours (on its Resources tab), to borrow
  // plans from while you plan. Never on a trip you own or are already on.
  const theirs = !me || (trip.ownerId !== me.id && !trip.memberIds.includes(me.id));
  return (
    <View style={styles.card}>
      {/* Someone else's trip opens a quick look inside a LookGroup (Explore); your own always opens. */}
      <LookLink href={`/trips/${trip.id}`} look={theirs ? tripLook(trip, facts) : null}>
        <Pressable>
          <TripCover trip={trip} height={260}>
            {stage ? (
              <HoverHint label={STAGE_HINT[stage]} style={styles.stageWrap}>
                <View style={styles.stage}>
                  <ThemedText style={[styles.stageText, stage === 'booked' && { color: Accent }]}>
                    {stage === 'booked' ? '✓ ' : ''}
                    {STAGE_LABEL[stage].toUpperCase()}
                  </ThemedText>
                </View>
              </HoverHint>
            ) : null}
            {stickers?.length ? <TripStickers badges={stickers} /> : null}
            <View style={styles.overlay}>
              <ThemedText style={styles.title} numberOfLines={2}>
                {trip.title}
              </ThemedText>
            </View>
          </TripCover>
        </Pressable>
      </LookLink>
      {theirs ? (
        <AddToTripButton
          label="Save to one of your trips"
          thing={{ kind: 'trip', key: trip.id, name: trip.title, location: trip.destination, photoUrl: trip.coverUrl }}
        />
      ) : null}
      <View style={styles.meta}>
        {noteNode ? (
          <View style={styles.noteRow}>{noteNode}</View>
        ) : (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {note ?? (
            <>
              by{' '}
              <ThemedText type="small" themeColor="text" onPress={() => router.push(`/people/${trip.ownerId}`)}>
                {owner?.name ?? 'someone'}
              </ThemedText>
            </>
          )}
        </ThemedText>
        )}
        {actions || onCopy ? (
          <View style={styles.actions}>
            {actions}
            {onCopy ? (
              <CardAction
                icon="copy"
                label={`${trip.copies}`}
                a11y={`Copy this trip to your trips · copied ${trip.copies} ${trip.copies === 1 ? 'time' : 'times'}`}
                onPress={onCopy}
              />
            ) : null}
          </View>
        ) : null}
      </View>
      <View style={styles.meta}>
        <TripStats trip={trip} facts={facts} copyButton={!!onCopy} />
      </View>
    </View>
  );
}

/** "Sep 22–28, 2027", or "Sep 30 – Oct 4, 2027" across months. */
export function shortRange(start: string, end: string): string {
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  if (sameYear && s.getUTCMonth() === e.getUTCMonth()) return `${month(s)} ${s.getUTCDate()}–${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  return `${month(s)} ${s.getUTCDate()}${sameYear ? '' : `, ${s.getUTCFullYear()}`} – ${month(e)} ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
}

/** Whole days a trip spans, counting both ends. */
export function tripDays(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
}

/** A trip's quick look card (LookGroup). */
function tripLook(trip: Trip, facts?: Pick<TripFacts, 'places' | 'budget' | 'styles'>): LookCard {
  return {
    kind: 'trip',
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    cover: trip.coverUrl,
    saves: trip.likes,
    days: trip.startDate && trip.endDate ? tripDays(trip.startDate, trip.endDate) : undefined,
    places: facts?.places ?? [],
    styles: facts?.styles ?? [],
  };
}

/** When, how long, how many places, budget and how often copied, as small icons with hover labels. Each hides when unknown or zero. */
function TripStats({ trip, facts, copyButton }: { trip: Trip; facts?: Pick<TripFacts, 'places' | 'budget' | 'styles'>; copyButton?: boolean }) {
  const theme = useTheme();
  const dated = !!(trip.startDate && trip.endDate);
  const days = dated ? tripDays(trip.startDate!, trip.endDate!) : 0;
  const places = facts?.places ?? [];
  const budget = BUDGETS.find((b) => b.value === facts?.budget);
  const style = mainStyle(facts?.styles);
  const others = facts?.styles.filter((s) => s !== style) ?? [];
  // Never wraps: when the dates and icons don't fit the card, drop the lowest priority icon first
  // (copies, then places, then budget, then style). Widths are estimated from the text (13px semibold).
  const [width, setWidth] = useState(0);
  const est = (text: string, icon = true) => (icon ? 18 : 0) + text.length * 7.4;
  const rough = !dated && trip.roughMonth ? monthLabel(trip.roughMonth) : '';
  const dateText = dated ? shortRange(trip.startDate!, trip.endDate!) : rough ? `~${rough}` : 'No dates';
  const daysText = `${days} ${days === 1 ? 'day' : 'days'}`;
  const copiesShown = !copyButton && trip.copies > 0;
  const parts = [
    { key: 'days', w: days > 0 ? est(daysText) : 0 },
    { key: 'style', w: style ? 20 : 0 },
    { key: 'budget', w: budget ? est(budget.label, false) : 0 },
    { key: 'places', w: places.length ? est(`${places.length}`) : 0 },
    { key: 'copies', w: copiesShown ? est(`${trip.copies}`) : 0 },
  ];
  const hidden = new Set<string>();
  if (width) {
    const total = () => est(dateText) + 12 + parts.filter((p) => p.w && !hidden.has(p.key)).reduce((n, p) => n + p.w + 10, 0);
    for (const k of ['copies', 'places', 'budget', 'style']) if (total() > width) hidden.add(k);
  }
  const chip = (icon: LineIconName | null, label: string, text: string) => (
    <HoverHint label={label} style={styles.chip}>
      {icon ? <LineIcon name={icon} color={theme.textSecondary} size={14} /> : null}
      <ThemedText type="small" themeColor="textSecondary" style={styles.num} numberOfLines={1}>
        {text}
      </ThemedText>
    </HoverHint>
  );
  return (
    <View style={styles.stats} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {dated
        ? <View style={styles.dates}>{chip('calendar', formatRange(trip.startDate!, trip.endDate!), shortRange(trip.startDate!, trip.endDate!))}</View>
        : <View style={styles.dates}>{(rough ? chip('calendar', `Around ${rough}, no exact dates yet`, `~${rough}`) : chip('calendar', 'Dates not set yet', 'No dates'))}</View>}
      {/* Everything else at the right end, so the dates read first. */}
      <View style={styles.statsRight}>
        {days > 0 ? chip('clock', `${days} ${days === 1 ? 'day' : 'days'}`, `${days} ${days === 1 ? 'day' : 'days'}`) : null}
        {style && !hidden.has('style') ? (
          <HoverHint label={others.length ? `${style} trip · also ${others.join(', ').toLowerCase()}` : `${style} trip`} style={styles.chip}>
            <ThemedText style={styles.styleIcon}>{STYLE_ICONS[style]}</ThemedText>
          </HoverHint>
        ) : null}
        {budget && !hidden.has('budget') ? chip(null, `Budget: ${budget.label} · ${budget.hint.toLowerCase()}`, budget.label) : null}
        {places.length && !hidden.has('places') ? chip('pin', places.length > 4 ? `${places.length} places: ${places.slice(0, 4).join(', ')} and more` : `${places.length} ${places.length === 1 ? 'place' : 'places'}: ${places.join(', ')}`, `${places.length}`) : null}
        {copyButton || hidden.has('copies') ? null : trip.copies > 0 ? (
          chip('copy', `Copied ${trip.copies} ${trip.copies === 1 ? 'time' : 'times'}`, `${trip.copies}`)
        ) : null}
      </View>
    </View>
  );
}

/** A small, quiet text button for card actions. Give no `label` for an icon-only button: `a11y` is then its hover label too. */
export function CardAction({ label, onPress, active, icon, a11y }: { label?: string; onPress: () => void; active?: boolean; icon?: LineIconName; a11y?: string }) {
  const theme = useTheme();
  const color = active ? Accent : theme.textSecondary;
  const button = (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={active !== undefined ? { selected: active } : undefined}
      accessibilityLabel={a11y}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon ? <LineIcon name={icon} color={color} fill={active ? color : undefined} size={15} /> : null}
      {label ? (
        <ThemedText type="small" style={{ color }}>
          {label}
        </ThemedText>
      ) : null}
    </Pressable>
  );
  // Hover only matters on web; on phones a wrapping label would hide the button from screen readers.
  return a11y && Platform.OS === 'web' ? (
    <HoverHint label={a11y} align="right">
      {button}
    </HoverHint>
  ) : (
    button
  );
}

/** Trip cards in a responsive grid: one column on phones, two on tablets, three on desktop. */
export function TripGrid({ children }: { children: React.ReactNode }) {
  return (
    <Grid minWidth={300} max={3}>
      {children}
    </Grid>
  );
}

const styles = StyleSheet.create({
  stickers: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 4 },
  sticker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: 'dashed',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: { borderColor: '#ffffff', borderStyle: 'solid' },
  card: { flex: 1, gap: Spacing.one },
  stageWrap: { position: 'absolute', top: Spacing.three, left: Spacing.three },
  stage: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  stageText: { color: '#10302a', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.6 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  title: { color: '#ffffff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, paddingHorizontal: 2 },
  // One line, never wrapping: small gaps so dates, days, places, budget and copies fit a three-across card.
  noteRow: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 10, minWidth: 0, overflow: 'hidden' },
  stats: { flex: 1, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 10, minWidth: 0 },
  statsRight: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 10, flexShrink: 0 },
  // Quiet, like the line icons: the style's emoji in grey.
  styleIcon: { fontSize: 13, lineHeight: 18, filter: 'grayscale(1)', opacity: 0.75 } as object,
  dates: { flexShrink: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minWidth: 0 },
  num: { fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
