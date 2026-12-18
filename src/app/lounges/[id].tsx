import { usePageTitle } from '@/lib/nav-trail';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AdminEditButton, LoungeEditor } from '@/components/admin-edit';

import { useThingStats } from '@/components/heart-button';
import { HeroTop, heroUp } from '@/components/hero-top';
import { HeroFacts } from '@/components/hero-facts';
import { LoungePhoto, useLoungePhoto } from '@/components/lounge-card';
import { Comments, commentsOf, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { SaveToTrip } from '@/components/save-to-trip';
import { heading, ThemedText } from '@/components/themed-text';
import { Card, Chip, Row, Screen } from '@/components/ui';
import { CardTile, MarkLogo, StatusBadge } from '@/components/wallet-ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { airportHref } from '@/lib/airport-guide';
import { airlineHref, loungeAirline } from '@/lib/airline-guide';
import { useTheme } from '@/hooks/use-theme';
import { deleteLoungeRating, loadLoungeReviews, voteLounge } from '@/lib/api';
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
import { allianceMetal, currencyMark, membershipMark, type Mark } from '@/lib/wallet-art';
import { QuietLinks } from '@/components/brand-ui';
import { rewardsForAirline, rewardsForCards, rewardsHref } from '@/lib/rewards';
import { usePageMeta } from '@/lib/page-meta';
import { SomethingWrong } from '@/components/something-wrong';

/** A lounge's own page: photo, whether you're in, hours, what's there, who gets in, Google's reviews and travellers' tips. */
export default function LoungeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lounge = loungeById(id ?? '');
  usePageTitle(lounge?.name);
  usePageMeta(
    lounge
      ? {
          title: `${lounge.name}, ${lounge.airport}`,
          description: `${lounge.name} at ${lounge.airport}: who gets in, hours, where to find it and what travellers say.`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: lounge.name,
            ...(lounge.photo?.url ? { image: lounge.photo.url } : {}),
            containedInPlace: { '@type': 'Airport', iataCode: lounge.airport, ...(lounge.terminal ? { name: `${lounge.airport} ${lounge.terminal}` } : {}) },
          },
        }
      : null,
  );
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const reviews = useStore(selectLoungeReviews(id ?? ''), id ?? '');
  useLoad(() => loadLoungeReviews(lounge ? [lounge.id] : []), id ?? '');
  const airport = lounge ? airportByCode(lounge.airport) : undefined;
  const freePhoto = useLoungePhoto(lounge ?? { id: '', airport: '', name: '', terminal: '' });
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const stats = useThingStats('lounge', lounge?.id ?? '');
  // Free photos only (admin, Wikipedia): Google lookups for lounges were a paid call on every visit.
  const photo = freePhoto;

  if (!lounge || !airport) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We couldn&apos;t find that lounge.</ThemedText>
        <Link href="/flights/lounges">
          <ThemedText style={{ color: Accent }}>See all lounges →</ThemedText>
        </Link>
      </Screen>
    );
  }

  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const access = accessTo(lounge, wallet);
  const details = loungeDetails(lounge);
  const owner = loungeAirline(lounge);
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const comments = commentsOf(reviews);
  const save = (vote: 1 | -1 | null, note: string) => voteLounge(lounge.id, vote, note);
  const remove = () => deleteLoungeRating(lounge.id);
  const others = loungesAt(lounge.airport).filter((l) => l.id !== lounge.id);

  return (
    <Screen>
      {editing ? <LoungeEditor lounge={lounge} autoPhoto={freePhoto?.url} onClose={() => setEditing(false)} /> : null}

      <View style={heroUp}>
        <LoungePhoto lounge={lounge} url={photo?.url} height={320} />
        <HeroTop links={[{ label: `← Lounges at ${airport.code}`, href: { pathname: '/flights/lounges', params: { airport: airport.code } } }]}>
          <AdminEditButton onPress={() => setEditing(true)} />
        </HeroTop>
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
          {owner ? (
            <Link href={airlineHref(owner.code)}>
              <ThemedText type="small" style={{ color: Accent }}>
                {owner.name}
              </ThemedText>
            </Link>
          ) : (
            details.kindLabel
          )}{' '}
          ·{' '}
          <Link href={airportHref(airport.code)}>
            <ThemedText type="small" style={{ color: Accent }}>
              {airport.name}
            </ThemedText>
          </Link>
        </ThemedText>
        <ThemedText {...heading(1)} type="title" style={styles.title}>
          {lounge.name}
        </ThemedText>
        <View style={{ marginTop: Spacing.two }}>
          <HeroFacts
            kicker={lounge.terminal}
            votes={<VoteArrows votes={reviews} mine={mine} signedIn={!!user} onSave={save} onRemove={remove} />}
            trips={stats?.trips ?? 0}
            save={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${airport.code} · ${lounge.terminal}`, photoUrl: freePhoto?.url }}
          />
        </View>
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
          <Link href={user ? '/settings/wallet' : '/sign-in'}>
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
            : lounge.sourceUrl
              ? 'From the page below. Gates and entrances can move, so check the airport map on the day.'
              : 'Approximate, from public lounge guides. Gates and entrances move, so check the airport map on the day.'}
          {lounge.checked ? ` Access rules reviewed ${new Date(`${lounge.checked}-15`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.` : ''}
        </InfoRow>
        {lounge.sourceUrl ? (
          <Pressable onPress={() => Linking.openURL(lounge.sourceUrl!)} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary">
              Source: <ThemedText type="small" style={{ color: Accent }}>{lounge.source?.replace(/ \(read [^)]*\)$/, '') ?? new URL(lounge.sourceUrl).host} ↗</ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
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
        <QuietLinks links={loungeGuides(lounge).map((r) => ({ href: rewardsHref(r.id), label: `How ${r.name} works` }))} />
      </Section>

      <Section title="Good to know">
        <InfoRow icon="👥" title="Guests">
          {details.guests}
        </InfoRow>
        <InfoRow icon="💡" title="Tip">
          {details.tip}
        </InfoRow>
      </Section>

      {PUBLIC_COMMENTS && (
<Section title={comments.length ? `Comments (${comments.length})` : 'Comments'}>
        <Comments votes={reviews} mine={mine} signedIn={!!user} what="lounge" onSave={save} onRemove={remove} />
      </Section>
)}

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

      <SomethingWrong record={{ kind: 'lounge', key: lounge.id, label: `${lounge.name}, ${lounge.airport} ${lounge.terminal}` }} />
    </Screen>
  );
}

/** The rewards programs behind the ways in: the cards' points and the lounge airline's program. */
function loungeGuides(lounge: Parameters<typeof loungeWays>[0]) {
  const cards = loungeWays(lounge).flatMap((w) => (w.kind === 'network' ? w.cards.map((c) => c.card.id) : []));
  const own = rewardsForAirline(loungeAirline(lounge)?.code);
  return [...(own ? [own] : []), ...rewardsForCards(cards).filter((r) => r.id !== own?.id)].slice(0, 4);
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
  centurion: currencyMark('amex-mr'),
  'chase-sapphire': currencyMark('chase-ur'),
  'capital-one': currencyMark('capital-one-miles'),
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
