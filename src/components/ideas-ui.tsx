import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { audioToursUrl, openPartner } from '@/lib/affiliate';
import type { CityArea } from '@/lib/areas';
import type { City, Idea, IdeaArea, Place, TimeOfDay } from '@/lib/discover';
import { experienceCost, operatorsOf, type ExpGroup } from '@/lib/experience-types';
import { experienceHeartKey, type Heartable } from '@/lib/hearts';
import { CUISINES, cuisinesOf, kindOf } from '@/lib/thing-kinds';

import { KIND_LABEL, type TicketKind, type TicketProduct } from '@/lib/ticket-catalog';

import { AreaPhoto, areaHeart } from './area-ui';
import { experienceHref } from './city-ui';
import { CardStats } from './card-stats';
import { useThingStats } from './heart-button';
import { LineIcon, type LineIconName } from './line-icon';
import { LookLink } from './look-group';
import { Photo, placeHref } from './place-card';
import { AddToTripButton, SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';
import { HScroll } from '@/components/hscroll';

const trips = (n: number) => `${n} ${n === 1 ? 'trip' : 'trips'}`;

/** The Places / Experiences / Ideas switch on Things to do: quiet text tabs with counts. */
export function KindTabs<K extends string>({ tabs, active, onChange }: { tabs: { value: K; label: string; count: number }[]; active: K; onChange: (k: K) => void }) {
  const theme = useTheme();
  return (
    // Scrolls sideways on a phone when the tabs don't fit.
    <View style={[styles.tabsLine, { borderColor: theme.backgroundSelected }]}>
      <HScroll contentContainerStyle={styles.tabs} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.value === active;
        return (
          <Pressable
            key={t.value}
            onPress={() => onChange(t.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.tab, { borderColor: on ? theme.text : 'transparent' }]}>
            <ThemedText type="smallBold" themeColor={on ? 'text' : 'textSecondary'}>
              {t.label} <ThemedText type="small" themeColor="textSecondary">{t.count}</ThemedText>
            </ThemedText>
          </Pressable>
        );
      })}
      </HScroll>
    </View>
  );
}

/** Names as links in one line: "Juniper & Ivy · Puesto · Mona Lisa". */
function PlaceLinks({ label, places }: { label: string; places: { cityKey: string; key: string; title: string }[] }) {
  if (!places.length) return null;
  return (
    <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
      {label}{' '}
      {places.map((p, i) => (
        <ThemedText key={p.key} type="small">
          {i ? <ThemedText type="small" themeColor="textSecondary">{' · '}</ThemedText> : null}
          <Link href={placeHref(p)} style={styles.link}>
            {p.title}
          </Link>
        </ThemedText>
      ))}
    </ThemedText>
  );
}

const SECTION_ICON: Record<string, string> = { water: '⛵', tours: '🚎', food: '🍷', outdoors: '🎈', passes: '🎫' };

/** What saving an experience keeps ("Whale watching", San Diego). */
export const experienceHeart = (group: Pick<ExpGroup, 'key' | 'name'>, city: Pick<City, 'key' | 'name'>): Heartable => ({
  kind: 'experience',
  key: experienceHeartKey(city.key, group.key),
  name: group.name,
  location: city.name,
});

/** An experience's icon for when no photo loads. */
export const experienceIcon = (g: Pick<ExpGroup, 'section'>) => SECTION_ICON[g.section] ?? '🎟️';

/**
 * One kind of experience ("Dinner cruise"), the same shape whether travellers did it or it's only on sale:
 * a stock photo of the activity (never another place's photo), how many trips had it and when, who runs it,
 * one traveller's words, and every way to book it (several dinner cruises are options on one card).
 */
export function ExperienceTile({ group, city }: { group: ExpGroup; city: City }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const exp = group.exp;
  const tip = exp ? [...exp.ideas.flatMap((i) => i.tips), ...exp.places.flatMap((p) => p.tips)][0] : undefined;
  const ops = operatorsOf(group);
  const where = exp?.places.filter((p) => !p.operator).slice(0, 3) ?? [];
  const offers = group.offers;
  const audio = /walking|history|ghost/i.test(group.name) ? audioToursUrl(city.name) : null;
  const subtype = exp?.ideas[0]?.subtype ?? 'tour';
  const stats = useThingStats('experience', experienceHeartKey(city.key, group.key));
  return (
    <View style={styles.tile}>
      {/* On a page with quick looks (city pages, Experiences), it opens in the fly-out; elsewhere its page. */}
      <LookLink
        href={experienceHref(city, group.key)}
        look={{ kind: 'expgroup', cityKey: city.key, cityName: city.name, key: group.key, name: group.name, standIn: group.standIn, section: group.section }}>
        <Pressable accessibilityRole="link" accessibilityLabel={`${group.name} in ${city.name}`}>
          <Photo id={`${city.key}|${group.key}`} icon={SECTION_ICON[group.section]} height={200} alt={`${group.name} in ${city.name}`} standIn={group.standIn} now />
          <View style={styles.tileText} pointerEvents="none">
            <ThemedText style={styles.tileTitle} numberOfLines={2}>
              {group.name}
            </ThemedText>
          </View>
        </Pressable>
      </LookLink>
      <AddToTripButton place={{ title: group.name, category: 'activity', subtype, location: city.name }} />
      <CardStats
        stats={{ ups: stats?.ups, downs: stats?.downs, trips: exp?.trips.length ?? 0 }}
        time={group.time}
        cost={experienceCost(group)}
        save={experienceHeart(group, city)}
      />
      {ops.length ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          Run by {ops.slice(0, 2).join(', ')}
          {ops.length > 2 ? ` and ${ops.length - 2} more` : ''}
        </ThemedText>
      ) : null}
      {where.length ? <PlaceLinks label="Travellers went to" places={where} /> : null}
      {tip ? (
        <ThemedText type="small" numberOfLines={2} style={{ fontStyle: 'italic' }}>
          “{tip.text}”
        </ThemedText>
      ) : null}
      <View style={styles.tileActions}>
        {offers.length === 1 ? (
          <Pressable onPress={() => openPartner(offers[0].url, 'city')} accessibilityRole="link" accessibilityLabel={`Book ${offers[0].title} on Tiqets`}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Book on Tiqets ↗
            </ThemedText>
          </Pressable>
        ) : offers.length > 1 ? (
          <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Compare {offers.length} options {open ? '▲' : '▼'}
            </ThemedText>
          </Pressable>
        ) : null}
        {audio ? (
          <Pressable onPress={() => openPartner(audio, 'city')} accessibilityRole="link">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Audio tours ↗
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <View style={[styles.offers, { borderColor: theme.backgroundSelected }]}>
          {offers.map((o) => (
            <Pressable key={o.id} onPress={() => openPartner(o.url, 'city')} accessibilityRole="link" style={({ pressed }) => [styles.offer, pressed && { opacity: 0.6 }]}>
              <View style={{ flex: 1 }}>
                <ThemedText type="small" numberOfLines={1}>
                  {o.title.replace(/^San Diego( Bay)?:\s*/i, '')}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                  {o.provider === 'Tiqets' ? 'Tiqets' : `${o.provider} · Tiqets`}
                </ThemedText>
              </View>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                ↗
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Kinds of place (src/lib/thing-kinds.ts) that fit a food or drink plan: "Brunch" → brunch spots and cafés. */
const PLAN_KINDS: [RegExp, string[]][] = [
  [/\b(breakfast|brunch)\b/i, ['brunch', 'coffee']],
  [/\b(coffee|caf[eé]|pastr)/i, ['coffee', 'brunch']],
  [/\b(dessert|ice cream|gelato|sweets?)\b/i, ['sweets']],
  [/\b(drinks?|cocktails?|bars?|nightcap|happy hour)\b/i, ['bars', 'beer', 'music']],
  [/\b(beer|brew)/i, ['beer', 'bars']],
  [/\b(wine)\b/i, ['beer', 'bars']],
  [/\b(lunch|dinner|supper|meal|food|eat|tacos?|pizza|seafood)\b/i, ['restaurants', 'casual', 'fine', 'markets']],
];

/**
 * Which of an area's places go with a plan, or null for plans that aren't about food and drink (a
 * place travellers picked in Old Town isn't where they went "Shopping"). A cuisine in the plan
 * ("Mexican food") must match too.
 */
function picksFor(idea: Idea): ((p: Place) => boolean) | null {
  const kinds = PLAN_KINDS.find(([re]) => re.test(idea.title))?.[1];
  if (!kinds) return null;
  const cuisine = CUISINES.find((c) => c.words.test(idea.title))?.value;
  return (p) => kinds.includes(kindOf(p).value) && (!cuisine || cuisinesOf(p).includes(cuisine));
}
const TIME_ICON: Record<TimeOfDay, LineIconName> = { morning: 'sunrise', afternoon: 'sun', evening: 'moon', 'full day': 'clock' };

/**
 * One part of town and the loose plans travellers made there: a photo of the neighbourhood, each plan on
 * one line with when they went and how many did, the real places they picked for food and drink plans,
 * and the rest of the places they picked there. `photo` is off on the neighbourhood's own page.
 */
export function AreaCard({ area, city, href, cityArea, photo = false }: { area: IdeaArea; city: City; href?: Href; cityArea?: CityArea; photo?: boolean }) {
  const theme = useTheme();
  const name = area.name ?? `Around ${city.name}`;
  // Places to eat and drink go with food plans ("Dinner" → Juniper & Ivy); the rest are listed after.
  const used = new Set<string>();
  const ideas = area.ideas.slice(0, 5).map((i) => {
    const fits = picksFor(i);
    const picks = fits ? area.places.filter((p) => !used.has(p.key) && fits(p)).slice(0, 3) : [];
    picks.forEach((p) => used.add(p.key));
    return { idea: i, picks };
  });
  const rest = area.places.filter((p) => !used.has(p.key)).slice(0, 4);
  const head = (
    <View>
      {cityArea ? <AreaPhoto area={cityArea} cityName={city.name} height={150} /> : <Photo id={area.key} icon="🏘️" height={150} standIn="neighbourhoods" now />}
      <View style={styles.tileText} pointerEvents="none">
        <ThemedText style={styles.kicker} numberOfLines={1}>
          {href ? 'Neighbourhood guide →' : `Ideas from ${trips(area.trips.length)}`}
        </ThemedText>
        <ThemedText style={styles.tileTitle} numberOfLines={1}>
          {name}
        </ThemedText>
      </View>
    </View>
  );
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected, borderWidth: 1 }]}>
      {photo ? (
        <View style={styles.photo}>
          {href ? (
            <Link href={href} asChild>
              <Pressable accessibilityLabel={`${name} neighbourhood guide`}>{head}</Pressable>
            </Link>
          ) : (
            head
          )}
          {cityArea ? <AddToTripButton thing={areaHeart(cityArea, city.name)} /> : null}
        </View>
      ) : null}
      <View style={{ gap: Spacing.three }}>
        {ideas.map(({ idea, picks }) => (
          <IdeaLine key={idea.key} idea={idea} area={area.name} picks={picks} />
        ))}
      </View>
      {rest.length ? (
        <View style={[styles.rest, { borderColor: theme.backgroundSelected }]}>
          <PlaceLinks label={area.name ? `Also in ${area.name}:` : 'Also nearby:'} places={rest} />
        </View>
      ) : null}
    </View>
  );
}

function IdeaLine({ idea, area, picks }: { idea: Idea; area?: string; picks: Place[] }) {
  const theme = useTheme();
  const tip = idea.tips[0];
  const n = idea.trips.length;
  const time = idea.timeOfDay;
  return (
    <View style={styles.idea}>
      <View style={styles.ideaIcon} accessibilityLabel={time ? `Usually ${time === 'full day' ? 'a full day' : `in the ${time}`}` : undefined}>
        <LineIcon name={time ? TIME_ICON[time] : 'pin'} color={theme.textSecondary} size={16} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">
          {idea.title}
          {n > 1 ? <ThemedText type="small" themeColor="textSecondary">{`  ·  ${trips(n)}`}</ThemedText> : null}
        </ThemedText>
        {picks.length ? <PlaceLinks label="Try" places={picks} /> : null}
        {tip ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontStyle: 'italic' }}>
            “{tip.text}”
          </ThemedText>
        ) : null}
      </View>
      <SaveToTrip
        quiet
        label="+ Add"
        place={{ title: area ? `${idea.title} in ${area}` : idea.title, category: idea.category, subtype: idea.subtype, location: idea.location }}
      />
    </View>
  );
}

const KIND_ICON: Record<TicketKind, string> = { entry: '🎟️', cruise: '⛴️', tour: '🗺️', thrill: '🚤', show: '🎭', pass: '🎫' };

/**
 * Something you can book on Tiqets that no traveller's trip has yet (a harbor cruise, a city pass). The
 * button opens that exact product, so it always has tickets, and it earns us a commission.
 */
export function TicketCard({ product, city }: { product: TicketProduct; city: City }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.photo}>
        <Photo id={product.id} icon={KIND_ICON[product.kind]} height={120} alt={product.title} />
        <View style={styles.overlay}>
          <ThemedText style={styles.photoTitle} numberOfLines={2}>
            {product.title}
          </ThemedText>
        </View>
        <AddToTripButton place={{ title: product.title, category: 'activity', subtype: product.kind === 'entry' ? 'museum' : 'tour', location: city.name }} />
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {KIND_LABEL[product.kind]} · {product.provider}
      </ThemedText>
      <View style={styles.actions}>
        <Pressable onPress={() => openPartner(product.url, 'city')} accessibilityRole="link">
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Get tickets ↗
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
            Tiqets
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabsLine: { borderBottomWidth: 1 },
  tabs: { flexDirection: 'row', gap: Spacing.four },
  tab: { paddingBottom: Spacing.two, marginBottom: -1, borderBottomWidth: 2 },
  card: { flexGrow: 1, borderRadius: 18, padding: Spacing.three + 2, gap: Spacing.two + 2 },
  photo: { margin: -(Spacing.three + 2), marginBottom: Spacing.one, borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  photoTitle: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  photoNote: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  title: { fontSize: 17, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 4, maxWidth: 240 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: Spacing.four, rowGap: Spacing.one, marginTop: 'auto' },
  idea: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two + 2 },
  ideaIcon: { paddingTop: 2 },
  link: { textDecorationLine: 'none' },
  rest: { borderTopWidth: 1, paddingTop: Spacing.two + 2 },
  tile: { gap: 6 },
  tileText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.two + 4, gap: 2 },
  tileTitle: { color: '#ffffff', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  kicker: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, opacity: 0.9 },
  tileActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.one, marginTop: 2 },
  offers: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one },
  offer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 6 },
});
