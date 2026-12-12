import { Link, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { experienceOffers, openPartner } from '@/lib/affiliate';
import { timeLabel, type City, type Experience, type Idea, type IdeaArea } from '@/lib/discover';

import { KIND_LABEL, type TicketKind, type TicketProduct } from '@/lib/ticket-catalog';

import { Photo, PlacePhoto, placeHref } from './place-card';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';

const trips = (n: number) => `${n} ${n === 1 ? 'trip' : 'trips'}`;

/** The Places / Experiences / Ideas switch on Things to do: quiet text tabs with counts. */
export function KindTabs<K extends string>({ tabs, active, onChange }: { tabs: { value: K; label: string; count: number }[]; active: K; onChange: (k: K) => void }) {
  const theme = useTheme();
  return (
    // Scrolls sideways on a phone when the tabs don't fit.
    <View style={[styles.tabsLine, { borderColor: theme.backgroundSelected }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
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
      </ScrollView>
    </View>
  );
}

/** A real place as a small link: "Café Coyote · 3 trips". */
function PlaceChip({ place }: { place: { cityKey: string; key: string; title: string; trips: unknown[] } }) {
  const theme = useTheme();
  return (
    <Link href={placeHref(place)} style={StyleSheet.flatten([styles.chip, { borderColor: theme.backgroundSelected }])}>
      <ThemedText type="small" numberOfLines={1}>
        {place.title}
      </ThemedText>
    </Link>
  );
}

/**
 * A bookable experience, however travellers wrote it: how many did it, a few of their own words for it,
 * the places they did it at, and partners' offers.
 */
export function ExperienceCard({ exp, city }: { exp: Experience; city: City }) {
  const theme = useTheme();
  const ways = exp.ideas.filter((i) => i.title.toLowerCase() !== exp.name.toLowerCase()).slice(0, 3);
  const tip = [...exp.ideas.flatMap((i) => i.tips), ...exp.places.flatMap((p) => p.tips)][0];
  const first = exp.ideas[0] ?? exp.places[0];
  const subtype = first?.subtype ?? 'tour';
  // A traveller's own photo, else the place they did it at, else one found for "Whale watching" in the city.
  const own = exp.ideas.find((i) => i.photoUrl)?.photoUrl;
  const at = exp.places[0];
  const photo = at && !own
    ? { title: at.title, location: at.location, category: at.category, subtype: at.subtype, photoUrl: at.photoUrl }
    : { title: exp.name, location: city.name, category: 'activity' as const, subtype, photoUrl: own };
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.photo}>
        <PlacePhoto place={photo} id={exp.key} height={160} />
        <View style={styles.overlay}>
          <ThemedText style={styles.photoTitle} numberOfLines={2}>
            {exp.name}
          </ThemedText>
          <ThemedText style={styles.photoNote}>In {trips(exp.trips.length)}</ThemedText>
        </View>
      </View>
      {ways.length > 0 && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {ways.map((w) => w.title).join(' · ')}
        </ThemedText>
      )}
      {tip ? (
        <ThemedText type="small" numberOfLines={2} style={{ fontStyle: 'italic' }}>
          “{tip.text}”
        </ThemedText>
      ) : null}
      {exp.places.length > 0 && (
        <View style={{ gap: 6 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Where travellers did it
          </ThemedText>
          <View style={styles.chips}>
            {exp.places.slice(0, 4).map((p) => (
              <PlaceChip key={p.key} place={p} />
            ))}
          </View>
        </View>
      )}
      <View style={styles.actions}>
        {experienceOffers(exp.name, city.name, city.key).map((o) => (
          <Pressable key={o.url} onPress={() => openPartner(o.url, 'city')} accessibilityRole="link">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {o.label} ↗
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
              {o.partner}
            </ThemedText>
          </Pressable>
        ))}
        <SaveToTrip quiet place={{ title: exp.name, category: 'activity', subtype, location: city.name }} tip={tip?.text} />
      </View>
    </View>
  );
}

/** One part of town: what travellers did there, loosely, and the real places they picked there. */
export function AreaCard({ area, city, href }: { area: IdeaArea; city: City; href?: Href }) {
  const theme = useTheme();
  const name = area.name ?? `Around ${city.name}`;
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected, borderWidth: 1 }]}>
      <View>
        {href ? (
          <Link href={href}>
            <ThemedText type="smallBold" style={styles.title}>
              {name} →
            </ThemedText>
          </Link>
        ) : (
          <ThemedText type="smallBold" style={styles.title}>
            {name}
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Ideas from {trips(area.trips.length)}
          {href ? ' · Open the neighbourhood guide' : ''}
        </ThemedText>
      </View>
      <View style={{ gap: Spacing.two }}>
        {area.ideas.slice(0, 6).map((i) => (
          <IdeaLine key={i.key} idea={i} area={area.name} />
        ))}
      </View>
      {area.places.length > 0 && (
        <View style={{ gap: 6 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Places travellers picked {area.name ? `in ${area.name}` : 'nearby'}
          </ThemedText>
          <View style={styles.chips}>
            {area.places.slice(0, 5).map((p) => (
              <PlaceChip key={p.key} place={p} />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function IdeaLine({ idea, area }: { idea: Idea; area?: string }) {
  const tip = idea.tips[0];
  const meta = [idea.trips.length > 1 ? trips(idea.trips.length) : '', timeLabel(idea.timeOfDay)].filter(Boolean).join(' · ');
  return (
    <View style={styles.idea}>
      <View style={{ flex: 1, gap: 1 }}>
        <ThemedText type="small">
          {idea.title}
          {meta ? <ThemedText type="small" themeColor="textSecondary">{`  ${meta}`}</ThemedText> : null}
        </ThemedText>
        {tip ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={{ fontStyle: 'italic' }}>
            “{tip.text}”
          </ThemedText>
        ) : null}
      </View>
      <SaveToTrip
        quiet
        label="+ Add"
        place={{ title: area ? `${idea.title} in ${area}` : idea.title, category: idea.category, subtype: idea.subtype, location: idea.location }}
        tip={tip?.text}
      />
    </View>
  );
}

const KIND_ICON: Record<TicketKind, string> = { entry: '🎟️', cruise: '⛴️', tour: '🗺️', thrill: '🚤', pass: '🎫' };

/**
 * Something you can book on Tiqets that no traveller's trip has yet (a harbor cruise, a city pass). The
 * button opens that exact product, so it always has tickets, and it earns us a commission.
 */
export function TicketCard({ product, city }: { product: TicketProduct; city: City }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.photo}>
        <Photo id={product.id} icon={KIND_ICON[product.kind]} height={120} />
        <View style={styles.overlay}>
          <ThemedText style={styles.photoTitle} numberOfLines={2}>
            {product.title}
          </ThemedText>
        </View>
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
        <SaveToTrip quiet place={{ title: product.title, category: 'activity', subtype: product.kind === 'entry' ? 'museum' : 'tour', location: city.name }} />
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
  idea: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
});
