import { JumpMenu } from '@/components/jump-menu';
import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { HeroTop, heroUp } from '@/components/hero-top';
import { HeroFacts } from '@/components/hero-facts';
import { CityMissing, CitySection, experienceHref, experiencesHref, useCity } from '@/components/city-ui';
import { experienceHeart, experienceIcon } from '@/components/ideas-ui';
import { Comments, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { useContentVotes } from '@/hooks/use-content-votes';
import { experienceHeartKey } from '@/lib/hearts';
import { CardGrid, cityHref, Photo, PlaceCard } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { usePageTitle } from '@/lib/nav-trail';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { slug, tipKey, type Tip } from '@/lib/discover';
import { experienceCost, experienceGroups } from '@/lib/experience-types';
import { moreTickets } from '@/lib/ticket-catalog';
import { usePageMeta } from '@/lib/page-meta';

/**
 * One kind of experience in a city ("Surf lesson"), whether one business runs it or several: what it
 * is, every way to book it, the businesses travellers went with (each with its own place page), where
 * they went, what they said, and the trips that included it.
 */
export default function ExperienceScreen() {
  const { exp: param } = useLocalSearchParams<{ exp: string }>();
  const { city, loading, error } = useCity();
  const theme = useTheme();
  const groups = useMemo(() => (city ? experienceGroups(city.experiences, moreTickets(city.key), city.key) : []), [city]);
  const group = groups.find((g) => slug(g.key) === param);
  usePageTitle(group?.name);
  usePageMeta(group ? { title: group.name, description: `${group.name}: tours and experiences, what they cost and how to book.` } : null);
  const votes = useContentVotes('experience', city && group ? experienceHeartKey(city.key, group.key) : '');

  if (!city || !group) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
        {city && !group ? (
          <ThemedText themeColor="textSecondary">
            We don&apos;t know that experience in {city.name}.{' '}
            <Link href={experiencesHref(city)}>
              <ThemedText style={{ color: Accent }}>See its experiences</ThemedText>
            </Link>
          </ThemedText>
        ) : null}
      </Screen>
    );
  }

  const exp = group.exp;
  const operators = exp?.places.filter((p) => p.operator) ?? [];
  const where = exp?.places.filter((p) => !p.operator) ?? [];
  // Partners whose business travellers didn't name: shown as booking options only.
  const offers = group.offers;
  const seen = new Set<string>();
  const tips: Tip[] = (exp ? [...exp.ideas.flatMap((i) => i.tips), ...exp.places.flatMap((p) => p.tips)] : []).filter(
    (t) => !seen.has(tipKey(t.text)) && !!seen.add(tipKey(t.text)),
  );
  const subtype = exp?.ideas[0]?.subtype ?? 'tour';
  const others = groups.filter((g) => g.key !== group.key).slice(0, 12);
  const runBy =
    operators.length + offers.length === 0
      ? 'Travellers planned this themselves.'
      : operators.length === 1 && !offers.length
        ? `Run by ${operators[0].title}.`
        : `${operators.length + offers.length} ways to do it in ${city.name}.`;

  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={`${city.key}|${group.key}`} icon={experienceIcon(group)} height={300} alt={`${group.name} in ${city.name}`} standIn={group.standIn} now hero />
        <HeroTop links={[{ label: `← ${city.name}`, href: cityHref(city) }, { label: 'All experiences', href: experiencesHref(city) }]} />
        <View style={styles.heroText} pointerEvents="none">
          <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={2}>
            {group.name}
          </ThemedText>
        </View>
      </View>

      <HeroFacts
        kicker={`Experience in ${city.name} · ${experienceCost(group).label}`}
        votes={<VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />}
        trips={exp?.trips.length ?? 0}
        time={group.time}
        save={experienceHeart(group, city)}
      />

      <View style={{ gap: Spacing.three }}>
        <ThemedText style={styles.summary}>{runBy}</ThemedText>
        <View style={styles.actions}>
          <SaveToTrip place={{ title: group.name, category: 'activity', subtype, location: city.name }} />
        </View>
      </View>

      {offers.length > 0 && (
        <CitySection title="Book it" note="Tickets from our partners. Prices and times are on their page.">
          <View style={[styles.offers, { borderColor: theme.backgroundSelected }]}>
            {offers.map((o, i) => (
              <Pressable
                key={o.id}
                onPress={() => openPartner(o.url, 'city')}
                accessibilityRole="link"
                style={({ pressed }) => [styles.offer, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }, pressed && { opacity: 0.6 }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <ThemedText numberOfLines={2}>{o.title.replace(new RegExp(`^${city.name}( Bay)?:\\s*`, 'i'), '')}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {o.provider === 'Tiqets' ? 'On Tiqets' : `${o.provider} · on Tiqets`}
                  </ThemedText>
                </View>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  See prices ↗
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </CitySection>
      )}

      {operators.length > 0 && (
        <CitySection title={operators.length === 1 ? 'Who runs it' : 'Who runs it'} note="The businesses travellers went with. Open one for its own page.">
          <CardGrid>
            {operators.map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {where.length > 0 && (
        <CitySection title="Where travellers did it">
          <CardGrid>
            {where.slice(0, 6).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {(PUBLIC_COMMENTS || tips.length > 0) && (
<CitySection title="What travellers say" note={PUBLIC_COMMENTS ? `Vote it up or down and leave a tip for the next person.` : undefined}>
        <View style={{ gap: Spacing.four }}>
          {PUBLIC_COMMENTS ? <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="experience" onSave={votes.save} onRemove={votes.remove} /> : null}
          {tips.length > 0 ? (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                From travellers&apos; plans
              </ThemedText>
              {tips.slice(0, 8).map((t) => (
                <ThemedText key={tipKey(t.text)} style={{ fontStyle: 'italic' }}>
                  “{t.text}”
                </ThemedText>
              ))}
            </View>
          ) : null}
        </View>
      </CitySection>
)}

      {exp && exp.trips.length > 0 && (
        <CitySection title={`Trips that included ${group.name.toLowerCase()}`}>
          <TripGrid>
            {exp.trips.slice(0, 6).map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </CitySection>
      )}

      {others.length > 0 && (
        <CitySection title={`More experiences in ${city.name}`}>
          <View style={styles.chips}>
            {others.map((g) => (
              <Link key={g.key} href={experienceHref(city, g.key)}>
                <ThemedText type="small" style={styles.chip}>
                  {g.name}
                </ThemedText>
              </Link>
            ))}
          </View>
        </CitySection>
      )}
      <JumpMenu />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', ...onPhotoText },
  summary: { fontSize: 18, lineHeight: 28 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.four },
  offers: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three },
  offer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderColor: 'rgba(127,127,127,0.35)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
});
