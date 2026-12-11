import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Photo } from '@/components/place-card';
import { Stars } from '@/components/stars';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { deleteLoungeRating, loadLoungeReviews, rateLounge } from '@/lib/api';
import { formatDay } from '@/lib/dates';
import { accessTo, airportByCode, loungeById, loungeDetails, loungeRules, loungesAt, ratingSummary } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectCurrentUser, selectLoungeReviews, selectMyWallet, selectUser, useStore } from '@/lib/store';
import type { LoungeReview } from '@/lib/types';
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
  const photo = own ?? airportPhoto;

  return (
    <Screen>
      <Link href={{ pathname: '/lounges', params: { airport: airport.code } }}>
        <ThemedText type="small" themeColor="textSecondary">
          ← Lounges at {airport.code}
        </ThemedText>
      </Link>

      <View>
        <Photo id={lounge.id} url={photo?.url} icon="🛋️" height={300} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            {details.kindLabel} · {airport.name}
          </ThemedText>
          <ThemedText style={styles.heroTitle}>{lounge.name}</ThemedText>
          <ThemedText style={styles.kicker}>
            {lounge.terminal}
            {summary ? `  ·  ★ ${summary.average.toFixed(1)} (${summary.count})` : ''}
          </ThemedText>
        </View>
      </View>
      {photo && !own ? (
        <Pressable onPress={() => Linking.openURL(photo.link)} style={{ marginTop: -Spacing.three }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
            Photo of {airport.name}, from {photo.credit}
          </ThemedText>
        </Pressable>
      ) : null}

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
        <Stat icon="🕘" value={details.hours} label="Hours (approximate)" />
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
        {user ? <RateBox loungeId={lounge.id} mine={mine} /> : (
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

/** Your rating: tap stars, add a short note, save. Shows your saved rating with Edit and Remove. */
function RateBox({ loungeId, mine }: { loungeId: string; mine?: LoungeReview }) {
  const theme = useTheme();
  const [editing, setEditing] = useState(!mine);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [note, setNote] = useState(mine?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (mine && !editing) {
    return (
      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary">
          You rated it {mine.rating} of 5.
        </ThemedText>
        <Row style={{ alignItems: 'center' }}>
          <Pressable
            onPress={() => {
              setRating(mine.rating);
              setNote(mine.note ?? '');
              setEditing(true);
            }}
            hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Edit
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => deleteLoungeRating(loungeId).catch((e: Error) => setError(e.message))} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Remove
            </ThemedText>
          </Pressable>
        </Row>
        <ErrorText message={error} />
      </View>
    );
  }

  const save = async () => {
    if (!rating) return setError('Tap the stars to rate it first.');
    setBusy(true);
    setError(null);
    try {
      await rateLounge(loungeId, rating, note);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold">{mine ? 'Update your rating' : 'Been here? Rate it'}</ThemedText>
      <Stars value={rating} onChange={setRating} size={30} />
      <TextInput
        value={note}
        onChangeText={setNote}
        maxLength={280}
        multiline
        placeholder="What should people know? Food, crowds, the best seat… (optional)"
        placeholderTextColor={theme.textSecondary}
        style={[styles.note, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save rating'} onPress={save} disabled={busy} />
        {mine ? (
          <Pressable onPress={() => setEditing(false)} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Cancel
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      <ErrorText message={error} />
    </Card>
  );
}

function ReviewRow({ review }: { review: LoungeReview }) {
  const author = useStore(selectUser(review.userId), review.userId);
  const name = author?.name ?? 'A traveller';
  return (
    <View style={styles.review}>
      <Link href={`/people/${review.userId}`} asChild>
        <Pressable>
          <Avatar user={{ id: review.userId, name, avatarUrl: author?.avatarUrl }} size={36} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.reviewHead}>
          <ThemedText type="smallBold">{name}</ThemedText>
          <Stars value={review.rating} size={14} />
          <ThemedText type="small" themeColor="textSecondary">
            {formatDay(review.createdAt.slice(0, 10))}
          </ThemedText>
        </View>
        {review.note ? <ThemedText type="small">{review.note}</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.92 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  access: { borderRadius: 16, padding: Spacing.three, gap: 2 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: 160, borderRadius: 14, padding: Spacing.three, gap: 2 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  note: { borderWidth: 1, borderRadius: 10, padding: Spacing.two + 2, minHeight: 70, fontSize: 15, textAlignVertical: 'top' },
  review: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', paddingVertical: Spacing.one },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  other: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});
