import { PhotoScrim, onPhotoText } from '@/components/photo-scrim';
import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { EventCard, eventsHref } from '@/components/event-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { AskBox } from '@/components/ask-box';
import { GuideCard, guideEntries, QuickDoors } from '@/components/home-feed';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { CityCard } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard } from '@/components/trip-card';
import { Button } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTripSearch } from '@/hooks/use-cities';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { findCities, type CityHit } from '@/lib/api';
import { upcoming as upcomingEvents, useEventsFor } from '@/lib/city-events';
import { curatedCover } from '@/lib/city-photos';
import { SAMPLE_FLIGHT_DEALS, percentOff } from '@/lib/deals';
import { EMPTY_FILTERS } from '@/lib/explore';
import { useLiveFares } from '@/lib/fares';

const SHELF_MAX = 8;
const titleCase = (x: string) => x.replace(/\b\w/g, (c) => c.toUpperCase());

const STEPS: { icon: LineIconName; title: string; text: string }[] = [
  { icon: 'globe', title: 'Get ideas', text: 'Browse real trips, city guides and neighbourhoods from travellers who have been. Heart what you like.' },
  { icon: 'lightbulb', title: 'Build your trip', text: 'Copy a trip, or ask the AI Planner. Flights, stays and things to do land on days you can change.' },
  { icon: 'plane', title: 'Go, together', text: 'Invite friends to vote and plan with you. Keep tickets and bookings in one place, even offline.' },
];

/**
 * Home for visitors who aren't signed in: the front door. A pitch with sign-up and AI Planner calls to
 * action, then what travellers are doing right now (popular trips and cities, fares, events, guides),
 * how it works, and a last invitation. Nothing here is personal.
 */
export function PublicHome() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 640;
  const wide = width >= 900;

  const [cities, setCities] = useState<CityHit[]>([]);
  useLoad(async () => setCities((await findCities({}, 0, SHELF_MAX)).cities), 'public-home-cities');
  const { trips, facts } = useTripSearch({ filters: EMPTY_FILTERS, sort: 'popular' }, 6);
  const { events } = useEventsFor(cities.slice(0, 6).map((c) => c.key));
  const soon = upcomingEvents(events, SHELF_MAX);
  const fares = useLiveFares('');
  const deals = (fares.available && fares.deals.length ? fares.deals : SAMPLE_FLIGHT_DEALS)
    .slice()
    .sort((a, b) => percentOff(b.price, b.usual) - percentOff(a.price, a.usual) || a.price - b.price)
    .slice(0, SHELF_MAX);
  const guides = guideEntries(cities.map((c) => c.key)).slice(0, SHELF_MAX);
  const photo = curatedCover('kyoto')?.url;

  return (
    <>
      {/* Phones: edge to edge and up to the header, like the signed-in slider. */}
      <View style={[s.hero, { height: phone ? 420 : wide ? 500 : 460 }, phone && { borderRadius: 0, marginHorizontal: -Spacing.four, marginTop: -Spacing.four }]}>
        <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /> : null}
        <PhotoScrim reach={0.62} strong />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.12)' }]} pointerEvents="none" />
        <View style={[s.heroText, phone && { padding: Spacing.four, paddingBottom: Spacing.four }]}>
          <ThemedText {...heading(1)} style={[s.headline, phone && { fontSize: 30, lineHeight: 35 }]}>Plan the trip.{phone ? '\n' : ' '}Go together.</ThemedText>
          <ThemedText style={[s.pitch, phone && { fontSize: 15, lineHeight: 21 }, onPhotoText]} numberOfLines={2}>
            Copy trips real travellers took, or let AI draft one. Flights, stays and tickets in one place.
          </ThemedText>
          <View style={[s.ctas, { justifyContent: 'flex-start', alignItems: 'center' }]}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/sign-in')} style={s.ctaPrimary}>
              <ThemedText style={s.ctaPrimaryText}>Start free</ThemedText>
            </Pressable>
            <Pressable accessibilityRole="link" onPress={() => router.push('/trips/ai')} hitSlop={8}>
              <ThemedText style={s.ctaLink}>✨ Plan with AI</ThemedText>
            </Pressable>
          </View>
        </View>
      </View>

      <QuickDoors />

      <AskBox />

      {cities.length > 0 && (
        <Shelf title="Popular cities" hint="Where travellers are going" more={{ href: '/world/cities', label: 'View all' }}>
          {cities.map((c) => (
            <CityCard key={c.key} city={c} />
          ))}
        </Shelf>
      )}

      {trips.length > 0 && (
        <Shelf title="Trips people love" hint="Copy any trip and make it yours" more={{ href: '/world/trips', label: 'View all' }}>
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={facts.get(trip.id)?.places[0] ?? ''} />
          ))}
        </Shelf>
      )}

      {deals.length > 0 && (
        <Shelf title="Flight deals" more={{ href: '/flights/deals', label: 'View all' }}>
          {deals.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={false} />
          ))}
        </Shelf>
      )}

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
          How it works
        </ThemedText>
        <View style={[s.steps, !wide && { flexDirection: 'column' }]}>
          {STEPS.map((st, i) => (
            <View key={st.title} style={[s.step, { backgroundColor: theme.backgroundElement }]}>
              <View style={s.stepHead}>
                <View style={s.stepIcon}>
                  <LineIcon name={st.icon} size={20} color="#ffffff" />
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Step {i + 1}
                </ThemedText>
              </View>
              <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
                {st.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {st.text}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>

      {soon.length > 0 && (
        <Shelf title="Happening soon" hint={[...new Set(soon.map((e) => titleCase(e.cityKey)))].join(' · ')} more={{ href: eventsHref(soon[0].cityKey), label: 'View all' }}>
          {soon.map((e) => (
            <EventCard key={e.id} event={e} cityName={titleCase(e.cityKey)} />
          ))}
        </Shelf>
      )}

      {guides.length > 0 && (
        <Shelf title="Travel guides" hint="Written guides to cities and neighbourhoods">
          {guides.map((g) => (
            <GuideCard key={g.key} entry={g} />
          ))}
        </Shelf>
      )}

      <View style={[s.final, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="subtitle" style={{ fontSize: 24, lineHeight: 30, textAlign: 'center' }}>
          Your next trip starts here
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center', maxWidth: 520 }}>
          Make a free account to save trips, plan with friends and get fares and ideas picked for you.
        </ThemedText>
        <View style={s.ctas}>
          <Button label="Create a free account" onPress={() => router.push('/sign-in')} />
          <Link href="/pricing" asChild>
            <Pressable accessibilityRole="link">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                See plans →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#1d2a30', justifyContent: 'flex-end' },
  heroText: { padding: Spacing.five, paddingBottom: Spacing.six, gap: Spacing.two, maxWidth: 760 },
  kicker: { color: 'rgba(255,255,255,0.9)', fontSize: 12, lineHeight: 16, fontWeight: '800', letterSpacing: 1.3 },
  headline: { color: '#ffffff', ...onPhotoText, fontSize: 50, lineHeight: 56, fontWeight: '800' },
  pitch: { color: '#ffffff', fontSize: 17, lineHeight: 24, maxWidth: 600 },
  ctas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: Spacing.three, marginTop: Spacing.two },
  ctaPrimary: { backgroundColor: Accent, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 13 },
  ctaPrimaryText: { color: '#ffffff', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  ctaLink: { color: '#ffffff', fontSize: 16, lineHeight: 20, fontWeight: '700', ...onPhotoText },
  ctaGhost: { backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 12, paddingHorizontal: 20, paddingVertical: 13 },
  ctaGhostText: { color: '#10302a', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  steps: { flexDirection: 'row', gap: Spacing.three },
  step: { flex: 1, borderRadius: 18, padding: Spacing.four, gap: Spacing.two },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  final: { borderRadius: 24, padding: Spacing.six, alignItems: 'center', gap: Spacing.three },
});
