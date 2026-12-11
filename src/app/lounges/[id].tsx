import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AdminEditButton, LoungeEditor } from '@/components/admin-edit';

import { Photo } from '@/components/place-card';
import { HeartButton, useThingStats } from '@/components/heart-button';
import { RateBox, ReviewRow } from '@/components/reviews';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { deleteLoungeRating, loadLoungeReviews, rateLounge } from '@/lib/api';
import { accessTo, airportByCode, hasOwnHours, loungeById, loungeDetails, loungeRules, loungesAt, ratingSummary } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectCurrentUser, selectLoungeReviews, selectMyWallet, useStore } from '@/lib/store';
import { walletSize } from '@/lib/wallet';

/** A lounge's own page: photo, whether you're in, hours, what's there, who gets in, and travellers' ratings. */
export default function LoungeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lounge = loungeById(id ?? '');
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const reviews = useStore(selectLoungeReviews(id ?? ''), id ?? '');
  useLoad(() => loadLoungeReviews(lounge ? [lounge.id] : []), id ?? '');
  const airport = lounge ? airportByCode(lounge.airport) : undefined;
  const own = usePlacePhoto(lounge ? `${lounge.name} ${airport?.city ?? ''}` : '');
  const airportPhoto = usePlacePhoto(airport?.name ?? '');
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const stats = useThingStats('lounge', lounge?.id ?? '');

  if (!lounge || !airport) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We couldn&apos;t find that lounge.</ThemedText>
        <Link href="/lounges">
          <ThemedText style={{ color: Accent }}>See all lounges →</ThemedText>
        </Link>
      </Screen>
    );
  }

  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const access = accessTo(lounge, wallet);
  const details = loungeDetails(lounge);
  const summary = ratingSummary(reviews);
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const others = loungesAt(lounge.airport).filter((l) => l.id !== lounge.id);
  const auto = own ?? airportPhoto;
  const photo = lounge.photo ?? auto;

  return (
    <Screen>
      <View style={styles.top}>
        <Link href={{ pathname: '/lounges', params: { airport: airport.code } }}>
          <ThemedText type="small" themeColor="textSecondary">
            ← Lounges at {airport.code}
          </ThemedText>
        </Link>
        <AdminEditButton onPress={() => setEditing(true)} />
      </View>
      {editing ? <LoungeEditor lounge={lounge} autoPhoto={auto?.url} onClose={() => setEditing(false)} /> : null}

      <View>
        <Photo id={lounge.id} url={photo?.url} icon="🛋️" height={300} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            {details.kindLabel} · {airport.name}
          </ThemedText>
          <ThemedText style={styles.heroTitle}>{lounge.name}</ThemedText>
          <ThemedText style={styles.kicker}>
            {[
              lounge.terminal,
              summary ? `★ ${summary.average.toFixed(1)} (${summary.count})` : '',
              stats?.hearts ? `♥ ${stats.hearts} ${stats.hearts === 1 ? 'heart' : 'hearts'}` : '',
              stats?.trips ? `In ${stats.trips} ${stats.trips === 1 ? 'trip' : 'trips'}` : '',
            ]
              .filter(Boolean)
              .join('  ·  ')}
          </ThemedText>
        </View>
        <HeartButton thing={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${airport.code} · ${lounge.terminal}`, photoUrl: photo?.url }} />
      </View>
      {lounge.photo?.credit ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, marginTop: -Spacing.three }}>
          {lounge.photo.credit}
        </ThemedText>
      ) : !lounge.photo && airportPhoto && !own ? (
        <Pressable onPress={() => Linking.openURL(airportPhoto.link)} style={{ marginTop: -Spacing.three }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
            Photo of {airport.name}, from {airportPhoto.credit}
          </ThemedText>
        </Pressable>
      ) : null}

      <SaveToTrip
        items={[
          {
            category: 'other',
            subtype: 'lounge',
            title: lounge.name,
            day: null,
            time: null,
            details: { location: `${airport.code}, ${lounge.terminal}`, loungeId: lounge.id, photoUrl: lounge.photo?.url },
          },
        ]}
        newTripTitle={`${airport.city} trip`}
      />

      {/* Your way in, front and centre. */}
      {access.yours ? (
        <View style={[styles.access, { backgroundColor: AccentTint }]}>
          <ThemedText type="smallBold" style={{ color: Accent, fontSize: 16 }}>
            ✓ You&apos;re in
          </ThemedText>
          <ThemedText type="small" style={{ color: '#0B3B35' }}>
            With {access.yours}
            {access.condition ? `, ${access.condition}` : ''}.
          </ThemedText>
        </View>
      ) : (
        <Card>
          <ThemedText type="smallBold">{wallet ? 'Not with your current cards or status' : 'Can you get in?'}</ThemedText>
          <Link href={user ? '/wallet' : '/sign-in'}>
            <ThemedText type="small" style={{ color: Accent }}>
              {wallet ? 'Update your cards and memberships →' : user ? 'Add your cards and memberships to find out →' : 'Sign in and add your cards to find out →'}
            </ThemedText>
          </Link>
        </Card>
      )}

      <View style={styles.stats}>
        <Stat icon="🕘" value={details.hours} label={hasOwnHours(lounge) ? 'Hours' : 'Hours (approximate)'} />
        <Stat icon="📍" value={lounge.terminal} label="Where" />
        <Stat icon="⭐" value={summary ? `${summary.average.toFixed(1)} of 5` : 'No ratings yet'} label={summary ? `${summary.count} ${summary.count === 1 ? 'rating' : 'ratings'}` : 'Be the first'} />
      </View>

      <Section title="About">
        <ThemedText>{details.about}</ThemedText>
        <Row>
          {details.amenities.map((a) => (
            <Chip key={a} label={a} />
          ))}
        </Row>
      </Section>

      <Section title="Who gets in">
        {loungeRules(lounge).map((r) => (
          <ThemedText key={r} type="small">
            • {r}
          </ThemedText>
        ))}
        <ThemedText type="small" themeColor="textSecondary">
          Guest rules, visit limits and hours change often. Check with the lounge or your card before you go.
        </ThemedText>
      </Section>

      <Section title="Traveller ratings">
        {user ? (
          <RateBox
            mine={mine}
            onSave={(rating, note) => rateLounge(lounge.id, rating, note)}
            onRemove={() => deleteLoungeRating(lounge.id)}
            placeholder="What should people know? Food, crowds, the best seat… (optional)"
          />
        ) : (
          <Link href="/sign-in">
            <ThemedText type="small" style={{ color: Accent }}>
              Sign in to rate this lounge →
            </ThemedText>
          </Link>
        )}
        {reviews.filter((r) => r.userId !== user?.id).length === 0 && !mine ? (
          <ThemedText type="small" themeColor="textSecondary">
            No ratings yet. Been here? Tell other travellers what it&apos;s like.
          </ThemedText>
        ) : null}
        {reviews.map((r) => (
          <ReviewRow key={r.userId} review={r} />
        ))}
      </Section>

      {others.length > 0 && (
        <Section title={`Other lounges at ${airport.code}`}>
          {others.map((l) => {
            const a = accessTo(l, wallet);
            return (
              <Link key={l.id} href={`/lounges/${l.id}`} asChild>
                <Pressable style={StyleSheet.flatten([styles.other, { borderColor: theme.backgroundSelected }])}>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="smallBold">{l.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {l.terminal}
                    </ThemedText>
                  </View>
                  {a.yours ? (
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                      You&apos;re in
                    </ThemedText>
                  ) : null}
                  <ThemedText type="small" themeColor="textSecondary">
                    ›
                  </ThemedText>
                </Pressable>
              </Link>
            );
          })}
        </Section>
      )}

      <Pressable
        onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lounge.name} ${airport.name}`)}`)}
        hitSlop={8}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          📍 Open in Maps
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={{ fontSize: 20 }}>{icon}</ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.92 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  access: { borderRadius: 16, padding: Spacing.three, gap: 2 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: 160, borderRadius: 14, padding: Spacing.three, gap: 2 },
  other: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});
