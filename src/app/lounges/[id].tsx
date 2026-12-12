import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AdminEditButton, LoungeEditor } from '@/components/admin-edit';

import { HeartButton, useThingStats } from '@/components/heart-button';
import { LoungePhoto, useLoungePhoto } from '@/components/lounge-card';
import { GoogleReviews, TipBox, TipRow } from '@/components/reviews';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Card, Chip, Row, Screen } from '@/components/ui';
import { CardTile, MarkLogo, StatusBadge } from '@/components/wallet-ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { deleteLoungeTip, loadLoungeReviews, saveLoungeTip } from '@/lib/api';
import { useGoogleLoungeDetails, useGoogleLoungePhoto } from '@/lib/google-lounges';
import {
  accessTo,
  airlineName,
  airportByCode,
  hasOwnHours,
  loungeById,
  loungeDetails,
  loungesAt,
  loungeWays,
  type LoungeWay,
} from '@/lib/lounges';
import { selectCurrentUser, selectLoungeReviews, selectMyWallet, useStore } from '@/lib/store';
import { ALLIANCE_NAMES, allianceStatus, levelRank, NETWORK_NAMES, walletSize, type Network, type Wallet } from '@/lib/wallet';
import { allianceMetal, membershipMark, type Mark } from '@/lib/wallet-art';

/** A lounge's own page: photo, whether you're in, hours, what's there, who gets in, Google's reviews and travellers' tips. */
export default function LoungeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lounge = loungeById(id ?? '');
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const reviews = useStore(selectLoungeReviews(id ?? ''), id ?? '');
  useLoad(() => loadLoungeReviews(lounge ? [lounge.id] : []), id ?? '');
  const airport = lounge ? airportByCode(lounge.airport) : undefined;
  const freePhoto = useLoungePhoto(lounge ?? { id: '', airport: '', name: '', terminal: '' });
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const stats = useThingStats('lounge', lounge?.id ?? '');
  const google = useGoogleLoungeDetails(lounge ?? null);
  // Google's photo only when there's no free one (each Google photo shown is billed).
  const googlePhoto = useGoogleLoungePhoto(google, !!freePhoto);
  const photo = freePhoto ?? googlePhoto;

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
  const mine = user ? reviews.find((r) => r.userId === user.id && r.note) : undefined;
  const tips = reviews.filter((r) => r.note).map((r) => ({ text: r.note!, userId: r.userId }));
  const others = loungesAt(lounge.airport).filter((l) => l.id !== lounge.id);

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
      {editing ? <LoungeEditor lounge={lounge} autoPhoto={freePhoto?.url} onClose={() => setEditing(false)} /> : null}

      <View>
        <LoungePhoto lounge={lounge} url={photo?.url} height={320} />
        <HeartButton thing={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${airport.code} · ${lounge.terminal}`, photoUrl: freePhoto?.url }} />
      </View>
      {photo?.credit ? (
        <Pressable onPress={() => photo.link && Linking.openURL(photo.link)} disabled={!photo.link} style={{ marginTop: -Spacing.three }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
            {photo.credit}
          </ThemedText>
        </Pressable>
      ) : null}
      <View style={{ gap: 4 }}>
        <ThemedText type="small" themeColor="textSecondary">
          {details.kindLabel} · {airport.name}
        </ThemedText>
        <ThemedText type="title" style={styles.title}>
          {lounge.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[
            lounge.terminal,
            google?.rating ? `★ ${google.rating.toFixed(1)} on Google` : '',
            stats?.hearts ? `♥ ${stats.hearts}` : '',
            stats?.trips ? `In ${stats.trips} ${stats.trips === 1 ? 'trip' : 'trips'}` : '',
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </ThemedText>
      </View>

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

      <Section title="Where it is">
        <InfoRow icon="📍" title={lounge.where ?? `${lounge.terminal}, ${airport.name}`}>
          {lounge.whereChecked
            ? 'Checked by our team.'
            : 'Approximate, from public lounge guides. Gates and entrances move, so check the airport map on the day.'}
        </InfoRow>
        <InfoRow icon="🕘" title={details.hours}>
          {hasOwnHours(lounge) ? 'Opening hours' : 'Typical for this kind of lounge, not confirmed for this one.'}
        </InfoRow>
        <Pressable
          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lounge.name} ${airport.name}`)}`)}
          hitSlop={8}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            Open in Maps →
          </ThemedText>
        </Pressable>
      </Section>

      <Section title="About">
        <ThemedText>{details.about}</ThemedText>
        {lounge.highlight ? <ThemedText>{lounge.highlight}</ThemedText> : null}
        <Row>
          {details.amenities.map((a) => (
            <Chip key={a} label={a} />
          ))}
        </Row>
      </Section>

      <Section title="Who gets in">
        {loungeWays(lounge).map((w, i) => (
          <WayRow key={i} way={w} wallet={wallet} />
        ))}
        <ThemedText type="small" themeColor="textSecondary">
          Guest rules, visit limits and hours change often. Check with the lounge or your card before you go.
        </ThemedText>
      </Section>

      <Section title="Good to know">
        <InfoRow icon="👥" title="Guests">
          {details.guests}
        </InfoRow>
        <InfoRow icon="💡" title="Tip">
          {details.tip}
        </InfoRow>
      </Section>

      {google?.rating ? <GoogleReviews g={google} mapsLink={google.mapsLink ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lounge.name}, ${airport.name}`)}`} /> : null}

      <Section title="Tips from travellers">
        {user ? (
          <TipBox
            key={mine?.note ?? ''}
            mine={mine?.note}
            placeholder="Food, crowds, the best seat, when it gets busy… one thing worth knowing"
            onSave={(text) => saveLoungeTip(lounge.id, text)}
            onRemove={() => deleteLoungeTip(lounge.id)}
          />
        ) : (
          <Link href="/sign-in">
            <ThemedText type="small" style={{ color: Accent }}>
              Sign in to leave a tip →
            </ThemedText>
          </Link>
        )}
        {tips.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            No tips yet. Been here? Share one thing other travellers should know.
          </ThemedText>
        ) : (
          tips.map((t) => <TipRow key={t.userId} tip={t} />)
        )}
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

function InfoRow({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <View style={styles.info}>
      <ThemedText style={styles.infoIcon}>{icon}</ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {children}
        </ThemedText>
      </View>
    </View>
  );
}

/** Card lounges have no membership to buy, so they get a monogram in the issuer's colour. */
const NETWORK_MARKS: Partial<Record<Network, Mark>> = {
  centurion: { text: 'AMEX', color: '#006FCF' },
  'chase-sapphire': { text: 'CS', color: '#1A3A6B' },
  'capital-one': { text: 'C1', color: '#0B3B5C' },
};

/** One way in: a logo or badge, what it is, and the cards that include it. A ✓ marks the ones you have. */
function WayRow({ way, wallet }: { way: LoungeWay; wallet: Wallet | null }) {
  const theme = useTheme();
  const box = [styles.way, { borderColor: theme.backgroundSelected }];
  const yours = <ThemedText type="small" style={styles.yours}>✓ Yours</ThemedText>;

  if (way.kind === 'status') {
    const mine = wallet ? allianceStatus(wallet)[way.alliance] : undefined;
    const has = !!mine && levelRank(mine.level) >= levelRank(way.min);
    return (
      <View style={box}>
        <View style={styles.wayHead}>
          <StatusBadge label={way.min} metal={allianceMetal(way.min)} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            or higher, flying {ALLIANCE_NAMES[way.alliance]}
            {way.international ? ' on an international trip' : ''}
          </ThemedText>
          {has ? yours : null}
        </View>
      </View>
    );
  }
  if (way.kind === 'ticket') {
    return (
      <View style={box}>
        <View style={styles.wayHead}>
          <View style={[styles.ticket, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText>✈️</ThemedText>
          </View>
          <ThemedText type="smallBold" style={{ flex: 1 }}>
            {way.text}
          </ThemedText>
        </View>
      </View>
    );
  }

  const mark = way.membership ? membershipMark(way.membership) : (NETWORK_MARKS[way.network] ?? { text: NETWORK_NAMES[way.network][0], color: '#3A3F47' });
  const hasMembership = !!way.membership && !!wallet?.memberships.includes(way.membership.id);
  const heldCards = new Set(wallet?.cards ?? []);
  const has = hasMembership || way.cards.some((c) => heldCards.has(c.card.id));
  return (
    <View style={box}>
      <View style={styles.wayHead}>
        <MarkLogo mark={mark} size={36} />
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">{NETWORK_NAMES[way.network]}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {way.membership && way.cards.length
              ? 'Members, or with one of these cards'
              : way.membership
                ? 'Members'
                : way.cards.length === 1
                  ? 'With this card'
                  : 'With one of these cards'}
          </ThemedText>
        </View>
        {has ? yours : null}
      </View>
      {way.cards.length ? (
        <View style={styles.cards}>
          {way.cards.map(({ card, onlyAirline }) => (
            <View key={card.id} style={{ gap: 4, width: 120 }}>
              <CardTile card={card} width={120} dimmed={!!wallet && !heldCards.has(card.id)} />
              {onlyAirline ? (
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
                  When flying {airlineName(onlyAirline)}
                </ThemedText>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  title: { fontSize: 32, lineHeight: 38 },
  access: { borderRadius: 16, padding: Spacing.three, gap: 2 },
  info: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  infoIcon: { fontSize: 18, width: 24, textAlign: 'center' },
  way: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  wayHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  ticket: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  yours: { color: Accent, fontWeight: '700' },
  other: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});
