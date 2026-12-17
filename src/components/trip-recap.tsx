import { Link } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { flag } from '@/lib/countries';
import { formatDay, formatRange } from '@/lib/dates';
import { formatDistanceValue, usePrefs } from '@/lib/prefs';
import { siteUrl } from '@/lib/share';
import type { ShareCardInput } from '@/lib/share-image';
import { ALBUM_LABEL, albumKind } from '@/lib/trip-album';
import { JOURNAL_LIMIT, useTripJournal, WHOLE_TRIP, type JournalEntry } from '@/lib/trip-journal';
import { reelSlides, tripRecap, type RecapDay, type TripRecap } from '@/lib/trip-recap';
import type { ItineraryItem, Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { PhotoReel } from './photo-reel';
import { ShareCardSheet } from './share-card-sheet';
import { ThemedText } from './themed-text';
import { Button } from './ui';

const shortName = (place: string) => place.split(',')[0].trim();

/** The recap's figures, in the order they show (only the ones that apply). */
function figures(r: TripRecap): { value: string; label: string }[] {
  const out = [
    { value: String(r.days), label: r.days === 1 ? 'Day' : 'Days' },
    { value: String(r.places), label: r.places === 1 ? 'Place' : 'Places' },
  ];
  if (r.countries.length > 1) out.push({ value: String(r.countries.length), label: 'Countries' });
  else if (r.stops.length > 1) out.push({ value: String(r.stops.length), label: 'Stops' });
  if (r.flights) out.push({ value: String(r.flights), label: r.flights === 1 ? 'Flight' : 'Flights' });
  if (r.flightKm >= 50) {
    const d = formatDistanceValue(r.flightKm);
    out.push({ value: d.value, label: `${d.unit} flown` });
  }
  return out;
}

/**
 * A trip's recap, once it's over: its numbers and route, a photo reel made from the plans' photos (played
 * full screen like a story), the shared album link, and a journal where each person on the trip writes about
 * the trip and each day. Share recap makes a picture for Instagram and the like.
 */
export function TripRecapView({
  trip,
  items,
  photoOf,
  user,
  people,
  onTrip,
  albumUrl,
}: {
  trip: Trip;
  items: ItineraryItem[];
  /** The itinerary's photo for a plan (stock stand-ins included), so the reel matches the page. */
  photoOf: (item: ItineraryItem) => string | null | undefined;
  user: User | null;
  people: User[];
  onTrip: boolean;
  albumUrl: string | null;
}) {
  const theme = useTheme();
  usePrefs(); // miles or km
  const recap = useMemo(() => tripRecap(trip, items), [trip, items]);
  const slides = reelSlides(trip, recap, photoOf);
  const [reelAt, setReelAt] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const journal = useTripJournal(trip.id, user?.id);
  const stats = figures(recap);
  // Flags only on a trip across borders, at each new country.
  const route = recap.stops
    .map((s, i) => {
      const newCountry = recap.countries.length > 1 && s.code && s.code !== recap.stops[i - 1]?.code;
      return `${newCountry ? `${flag(s.code!)} ` : ''}${shortName(s.name)}`;
    })
    .join('  →  ');
  const year = (trip.endDate ?? trip.startDate ?? '').slice(0, 4);
  const dates = trip.startDate ? formatRange(trip.startDate, trip.endDate ?? trip.startDate) : '';
  const canShareLink = trip.visibility !== 'private';

  const card: ShareCardInput = {
    kicker: 'Trip recap',
    title: trip.title,
    subtitle: [dates, recap.stops.map((s) => shortName(s.name)).slice(0, 5).join(' → ')].filter(Boolean).join(' · '),
    stats: stats.slice(0, 6),
    photos: slides.map((s) => s.url).slice(0, 4),
    map: recap.countries.length ? { visited: recap.countries, pins: [] } : undefined,
    note: journal.entries.find((e) => e.userId === user?.id && e.entry === WHOLE_TRIP)?.body,
    footer: siteUrl(`/trips/${trip.id}`).replace(/^https?:\/\//, ''),
  };

  const end = (
    <View style={styles.endCard}>
      <ThemedText type="smallBold" style={styles.endKicker}>
        That was {trip.title}
      </ThemedText>
      <View style={styles.figuresRow}>
        {stats.map((s) => (
          <Figure key={s.label} value={s.value} label={s.label} light />
        ))}
      </View>
      {route ? <ThemedText style={{ color: '#d9e4e1', textAlign: 'center' }}>{route}</ThemedText> : null}
      <Button
        label="Share recap"
        style={{ alignSelf: 'center' }}
        onPress={() => {
          setReelAt(null);
          setSharing(true);
        }}
      />
    </View>
  );

  return (
    <View style={{ gap: Spacing.four }}>
      {/* The trip in numbers. */}
      <View style={[styles.hero, { backgroundColor: '#0f1a1d' }]}>
        {slides[0] ? <Image source={{ uri: slides[0].url }} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} contentFit="cover" /> : null}
        <View style={{ gap: Spacing.three }}>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold" style={styles.endKicker}>
              Trip recap{dates ? ` · ${dates}` : ''}
            </ThemedText>
            {route ? <ThemedText style={styles.route}>{route}</ThemedText> : null}
          </View>
          <View style={styles.figuresRow}>
            {stats.map((s) => (
              <Figure key={s.label} value={s.value} label={s.label} light />
            ))}
          </View>
          <View style={styles.actions}>
            {slides.length ? <Button label={`Play photo reel (${slides.length})`} icon="▶" onPress={() => setReelAt(0)} /> : null}
            <Pressable onPress={() => setSharing(true)} accessibilityRole="button" style={styles.lightButton}>
              <ThemedText type="smallBold" style={{ color: '#0f1a1d' }}>
                Share recap
              </ThemedText>
            </Pressable>
            {onTrip && year ? (
              <Link href={`/year/${year}`} asChild>
                <Pressable hitSlop={6} accessibilityRole="link">
                  <ThemedText type="smallBold" style={{ color: '#fff' }}>
                    Your {year} in travel →
                  </ThemedText>
                </Pressable>
              </Link>
            ) : null}
          </View>
        </View>
      </View>

      {/* The reel as a strip: tap a photo to play from there. */}
      {slides.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Photo reel</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
            {slides.map((s, i) => (
              <Pressable key={s.key} onPress={() => setReelAt(i)} accessibilityRole="button" accessibilityLabel={`Play from ${s.title}`}>
                <Image source={{ uri: s.url }} style={styles.thumb} contentFit="cover" />
                <ThemedText type="small" numberOfLines={1} style={styles.thumbLabel}>
                  {s.title}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
          {onTrip ? (
            <ThemedText type="small" themeColor="textSecondary">
              Made from the photos on your plans. Add your own photo to a plan and it joins the reel.
            </ThemedText>
          ) : null}
        </View>
      ) : null}

      {albumUrl ? (
        <Pressable
          onPress={() => Linking.openURL(albumUrl)}
          accessibilityRole="link"
          style={[styles.album, { borderColor: theme.backgroundSelected }]}>
          <ThemedText style={{ fontSize: 22 }}>📷</ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold">Everyone’s photos</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {ALBUM_LABEL[albumKind(albumUrl)]}
            </ThemedText>
          </View>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Open ↗
          </ThemedText>
        </Pressable>
      ) : null}

      {journal.missingTable ? null : (
        <Journal trip={trip} recap={recap} user={onTrip ? user : null} people={people} journal={journal} canShare={canShareLink} />
      )}

      {reelAt !== null && slides.length ? <PhotoReel slides={slides} start={reelAt} title={trip.title} end={end} onClose={() => setReelAt(null)} /> : null}
      {sharing ? (
        <ShareCardSheet
          title="Share your recap"
          card={card}
          link={canShareLink ? siteUrl(`/trips/${trip.id}?tab=recap`) : null}
          linkNote={canShareLink ? undefined : 'This trip is private, so the link only opens for people on it. The picture is yours to post.'}
          fileName={`${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trip'}-recap`}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </View>
  );
}

function Figure({ value, label, light }: { value: string; label: string; light?: boolean }) {
  return (
    <View style={{ minWidth: 84 }}>
      <ThemedText style={[styles.figure, light && { color: '#fff' }]}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.figureLabel, light && { color: '#b9c8c4' }]}>
        {label}
      </ThemedText>
    </View>
  );
}

type JournalApi = ReturnType<typeof useTripJournal>;

/**
 * The journal: a note on the whole trip, then each day with what you did and everyone's notes on it.
 * `user` is set only for people on the trip (they write); others read notes that were shown on the trip.
 */
function Journal({ trip, recap, user, people, journal, canShare }: { trip: Trip; recap: TripRecap; user: User | null; people: User[]; journal: JournalApi; canShare: boolean }) {
  const theme = useTheme();
  const [error, setError] = useState<string | null>(null);
  const mine = journal.entries.filter((e) => e.userId === user?.id);
  const shared = mine.length ? mine.every((e) => e.shared) : false;
  const others = (entry: string) => journal.entries.filter((e) => e.entry === entry && e.userId !== user?.id);
  const hasAny = journal.entries.length > 0;
  if (!journal.loaded || (!user && !hasAny)) return null;

  const save = (entry: string) => (text: string) => journal.save(entry, text).then(() => setError(null), (e: Error) => setError(e.message));

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.journalHead}>
        <View style={{ flex: 1, gap: Spacing.half }}>
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            Trip journal
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {user
              ? people.length > 1
                ? 'Write what you want to remember. Everyone on the trip writes their own notes and reads each other’s.'
                : 'Write what you want to remember: the best meal, the view, what you’d tell a friend.'
              : 'Notes from the people who went.'}
          </ThemedText>
        </View>
        {user && canShare && mine.length ? (
          <View style={styles.shareSwitch}>
            <ThemedText type="small" themeColor="textSecondary">
              Show my notes on the trip
            </ThemedText>
            <Switch value={shared} onValueChange={(v) => journal.setShared(v).catch((e: Error) => setError(e.message))} trackColor={{ true: Accent }} />
          </View>
        ) : null}
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}

      <View style={[styles.dayCard, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">The whole trip</ThemedText>
        <Notes entries={others(WHOLE_TRIP)} people={people} />
        {user ? (
          <NoteBox
            value={mine.find((e) => e.entry === WHOLE_TRIP)?.body ?? ''}
            placeholder="Highlights, the best meal, what you’d tell a friend…"
            onSave={save(WHOLE_TRIP)}
          />
        ) : null}
      </View>

      {recap.dayList.map((d) => {
        const notes = others(d.day);
        const own = mine.find((e) => e.entry === d.day)?.body ?? '';
        if (!user && !notes.length) return null;
        return (
          <View key={d.day} style={[styles.dayCard, { borderColor: theme.backgroundSelected }]}>
            <DayHead d={d} />
            <Notes entries={notes} people={people} />
            {user ? <NoteBox value={own} placeholder={`How was day ${d.index}?`} onSave={save(d.day)} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function DayHead({ d }: { d: RecapDay }) {
  const things = d.plans.filter((p) => p.category !== 'other').map((p) => p.details.placeName ?? p.title);
  return (
    <View style={{ gap: Spacing.half }}>
      <ThemedText type="smallBold">
        Day {d.index} · {formatDay(d.day)}
        {d.town ? ` · ${shortName(d.town)}` : ''}
      </ThemedText>
      {things.length ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {things.slice(0, 6).join(' · ')}
          {things.length > 6 ? ` · +${things.length - 6} more` : ''}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Notes({ entries, people }: { entries: JournalEntry[]; people: User[] }) {
  if (!entries.length) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      {entries.map((e) => {
        const who = people.find((p) => p.id === e.userId);
        return (
          <View key={`${e.userId}-${e.entry}`} style={styles.note}>
            {who ? <Avatar user={who} size={28} /> : null}
            <View style={{ flex: 1 }}>
              {who ? <ThemedText type="smallBold">{who.name.split(' ')[0]}</ThemedText> : null}
              <ThemedText type="small">{e.body}</ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Your note: saves when you leave the box (or after a pause in typing). */
function NoteBox({ value, placeholder, onSave }: { value: string; placeholder: string; onSave: (text: string) => Promise<void> }) {
  const theme = useTheme();
  const [text, setText] = useState(value);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const dirty = text.trim() !== value.trim();
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      setState('saving');
      void onSave(text).then(() => setState('saved'));
    }, 1500);
    return () => clearTimeout(t);
    // onSave changes every render; the text is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, dirty]);
  return (
    <View style={{ gap: Spacing.one }}>
      <TextInput
        value={text}
        onChangeText={(t) => {
          setText(t);
          setState('idle');
        }}
        onBlur={() => {
          if (!dirty) return;
          setState('saving');
          void onSave(text).then(() => setState('saved'));
        }}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        multiline
        maxLength={JOURNAL_LIMIT}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      {state !== 'idle' || text.length > JOURNAL_LIMIT * 0.8 ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ alignSelf: 'flex-end' }}>
          {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved ✓' : ''}
          {text.length > JOURNAL_LIMIT * 0.8 ? `  ${text.length}/${JOURNAL_LIMIT}` : ''}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: Spacing.four, overflow: 'hidden' },
  route: { color: '#fff', fontSize: 20, lineHeight: 28, fontWeight: '700' },
  lightButton: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 },
  endKicker: { color: Accent, textTransform: 'uppercase', letterSpacing: 1.5 },
  figuresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  figure: { fontSize: 30, lineHeight: 34, fontWeight: '800' },
  figureLabel: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  thumb: { width: 132, height: 172, borderRadius: 12 },
  thumbLabel: { width: 132, marginTop: Spacing.one },
  album: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three },
  journalHead: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, alignItems: 'flex-start' },
  shareSwitch: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dayCard: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  note: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  input: { borderWidth: 1, borderRadius: 10, padding: Spacing.two, minHeight: 64, fontSize: 15, textAlignVertical: 'top' },
  endCard: { alignItems: 'center', gap: Spacing.four, maxWidth: 560 },
});
