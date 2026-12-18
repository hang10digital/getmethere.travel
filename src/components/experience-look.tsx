import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useContentVotes } from '@/hooks/use-content-votes';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { cityKeyFromParam, tipKey, type Place } from '@/lib/discover';
import { experienceCost, experienceGroups, type ExpGroup } from '@/lib/experience-types';
import { experienceHeartKey } from '@/lib/hearts';
import { subtypeOf } from '@/lib/item-types';
import { moreTickets } from '@/lib/ticket-catalog';

import { experienceIcon } from './ideas-ui';
import { LineIcon } from './line-icon';
import { useLookPush } from './look-push';
import { Photo } from './place-card';
import { VoteArrows } from './reviews';
import { ThemedText } from './themed-text';

/** The quick look's card for one kind of experience in a city ("Harbor cruise" in New York). */
export type ExpLookCard = { kind: 'expgroup'; cityKey: string; cityName: string; key: string; name: string; standIn: string; section: ExpGroup['section'] };

/** A city's experience groups, worked out the way its page does. Null while loading or when it's gone. */
export function useExpGroup(card: Pick<ExpLookCard, 'cityKey' | 'key'>): { group: ExpGroup | null; loading: boolean } {
  const { cities, loading } = useCityTrips(card.cityKey);
  const city = cities.find((c) => c.key === cityKeyFromParam(card.cityKey, cities));
  const group = useMemo(
    () => (city ? (experienceGroups(city.experiences, moreTickets(city.key), city.key).find((g) => g.key === card.key) ?? null) : null),
    [city, card.key],
  );
  return { group, loading };
}

/**
 * One kind of experience: the same photo as its card, votes, who runs it and where travellers went (each
 * opens its place in the same fly-out), what they said, and every way to book it.
 */
export function ExperienceLook({ card }: { card: ExpLookCard }) {
  const theme = useTheme();
  const push = useLookPush();
  const { group, loading } = useExpGroup(card);
  const votes = useContentVotes('experience', experienceHeartKey(card.cityKey, card.key));
  const exp = group?.exp;
  const operators = exp?.places.filter((p) => p.operator) ?? [];
  const where = exp?.places.filter((p) => !p.operator).slice(0, 6) ?? [];
  const offers = group?.offers ?? [];
  const seen = new Set<string>();
  const tips = (exp ? [...exp.ideas.flatMap((i) => i.tips), ...exp.places.flatMap((p) => p.tips)] : []).filter(
    (t) => !seen.has(tipKey(t.text)) && !!seen.add(tipKey(t.text)),
  );
  const trips = exp?.trips.length ?? 0;
  const facts = [group ? experienceCost(group).label : '', trips ? `In ${trips} ${trips === 1 ? 'trip' : 'trips'}` : ''].filter(Boolean).join(' · ');

  const placeRow = (p: Place, i: number) => {
    const open = push
      ? () => push({ kind: 'place', name: p.title, cityKey: p.cityKey, slug: p.key, category: p.category, subtype: p.subtype, location: p.location, photo: p.photoUrl })
      : undefined;
    return (
      <Pressable
        key={p.key}
        disabled={!open}
        onPress={open}
        accessibilityRole={open ? 'button' : undefined}
        accessibilityLabel={open ? `Open ${p.title}` : undefined}
        style={({ pressed }) => [styles.row, i > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }, pressed && { opacity: 0.7 }]}>
        {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
          <>
            <ThemedText style={{ fontSize: 18 }}>{subtypeOf(p.category, p.subtype).icon}</ThemedText>
            <View style={{ flex: 1, minWidth: 0 }}>
              <ThemedText type="smallBold" numberOfLines={1} style={hovered && open ? { color: Accent } : undefined}>
                {p.title}
              </ThemedText>
              {p.area || p.location ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {p.area ?? p.location}
                </ThemedText>
              ) : null}
            </View>
            {open ? <LineIcon name="chevronRight" color={theme.textSecondary} size={14} /> : null}
          </>
        )}
      </Pressable>
    );
  };

  return (
    <>
      <View style={styles.photo}>
        {/* Same id and stand-in as the card, so it's the same picture. */}
        <Photo id={`${card.cityKey}|${card.key}`} icon={experienceIcon(card)} height={200} alt={card.name} standIn={card.standIn} now />
      </View>
      <View style={{ gap: 4 }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          {card.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[`Experience in ${card.cityName}`, facts].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
      <View style={{ alignSelf: 'flex-start' }}>
        <VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />
      </View>
      {!group ? (
        <ThemedText type="small" themeColor="textSecondary">
          {loading ? 'Loading…' : `We don't have details for this in ${card.cityName} right now.`}
        </ThemedText>
      ) : null}

      {/* One way to book is the footer's Book on Tiqets; several are compared here. */}
      {offers.length > 1 ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">{offers.length} ways to book it</ThemedText>
          <View style={[styles.offers, { borderColor: theme.backgroundSelected }]}>
            {offers.map((o, i) => (
              <Pressable
                key={o.id}
                onPress={() => openPartner(o.url, 'city')}
                accessibilityRole="link"
                style={({ pressed }) => [styles.offer, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }, pressed && { opacity: 0.6 }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <ThemedText type="small" numberOfLines={2}>
                    {o.title.replace(new RegExp(`^${card.cityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( Bay)?:\\s*`, 'i'), '')}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                    {o.provider === 'Tiqets' ? 'On Tiqets' : `${o.provider} · on Tiqets`}
                  </ThemedText>
                </View>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  See prices ↗
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {operators.length ? (
        <View>
          <ThemedText type="smallBold">Who runs it</ThemedText>
          {operators.map(placeRow)}
        </View>
      ) : null}
      {where.length ? (
        <View>
          <ThemedText type="smallBold">Where travellers did it</ThemedText>
          {where.map(placeRow)}
        </View>
      ) : null}

      {tips.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">What travellers say</ThemedText>
          {tips.slice(0, 4).map((t) => (
            <ThemedText key={tipKey(t.text)} type="small" style={{ fontStyle: 'italic', lineHeight: 20 }}>
              “{t.text}”
            </ThemedText>
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
  offers: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three },
  offer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two + 2 },
});
