import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { ArticleColumns, articleStyles, Faq, PointList, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { BrandHotelList, BrandLoyalty, BrandTrips, hotelsOf, useBrandHotels } from '@/components/brand-hotels';
import { HotelPhotoHero } from '@/components/hotel-photo-hero';
import { BrandLogo, brandStyles, LinkPill, PillRow } from '@/components/brand-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  groupLogo,
  hotelBrandById,
  hotelBrandHref,
  subBrandBySlug,
  subBrandHref,
  subBrandLogo,
  subBrandOf,
  subBrandSources,
  subBrandsOf,
  subBrandWords,
  type SubBrand,
} from '@/lib/hotel-brands';
import { GROUP_GUIDE_CHECKED, groupGuide, KIND_TIERS } from '@/lib/hotel-group-guide';
import { brandFacts, brandPhoto } from '@/lib/hotel-sub-brand-guide';
import { usePageMeta } from '@/lib/page-meta';
import { SomethingWrong } from '@/components/something-wrong';

/**
 * One brand inside a hotel group (W Hotels in Marriott, Hampton in Hilton…), laid out like the group
 * guide: a photo of one of its hotels where we have one, At a glance (type, group, program, breakfast,
 * kitchens), what to expect, points and perks, its hotels our travellers stayed at (and our picks)
 * with See prices, trips that stayed there, the group's other brands and a short FAQ. Bundled data
 * (hotel-sub-brand-guide.ts) and our own trips only.
 */
export default function HotelSubBrandScreen() {
  const { id, brand } = useLocalSearchParams<{ id: string; brand: string }>();
  const group = hotelBrandById(id);
  const b = subBrandBySlug(group, brand);
  if (!b) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a page for that hotel brand.</ThemedText>
        <Link href={group ? hotelBrandHref(group.id) : '/hotels/brands'}>
          <ThemedText style={{ color: Accent }}>{group ? `See ${group.name} →` : 'See all hotel brands →'}</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <SubBrandPage key={`${b.group.id}/${b.slug}`} b={b} />;
}

function SubBrandPage({ b }: { b: SubBrand }) {
  const theme = useTheme();
  const g = b.group;
  usePageMeta({
    title: `${b.name} hotels`,
    description: `${b.name}, part of ${g.name}: what to expect, breakfast and rooms, ${g.loyalty ?? 'loyalty'} and where to find its hotels.`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'Brand', name: b.name, parentOrganization: { '@type': 'Organization', name: g.name } },
  });
  const isOurs = (name: string) => {
    const s = subBrandOf(name);
    return s?.name === b.name && s.group.id === g.id;
  };
  const found = useBrandHotels(subBrandWords(b), isOurs);
  const siblings = subBrandsOf(g).filter((s) => s.name !== b.name);
  const sameKind = siblings.filter((s) => s.kind === b.kind);
  const others = [...sameKind, ...siblings.filter((s) => s.kind !== b.kind)];
  const photo = brandPhoto(g.id, b.name);
  const facts = brandFacts(b.name);
  const sources = subBrandSources(b.name);
  // The group's own tier for this brand (Marriott's "Select"), else what we call its kind.
  const tier = groupGuide(g.id).tiers?.find((t) => t.brands.includes(b.name));
  const kind = KIND_TIERS.find((k) => k.kind === b.kind);
  const level = tier?.name ?? kind?.name ?? b.kind;
  const breakfast = facts.allInclusive ? 'Included (all-inclusive)' : facts.breakfast === 'yes' ? 'Free at every hotel' : facts.breakfast === 'most' ? 'Free at most hotels' : undefined;

  const glance: GlanceFact[] = [
    { icon: 'sliders', label: 'Type', value: level },
    { icon: 'copy', label: 'Part of', value: g.name },
    { icon: 'wallet', label: 'Loyalty program', value: g.loyalty ?? 'None' },
    ...(breakfast ? [{ icon: 'utensils' as const, label: 'Breakfast', value: breakfast }] : []),
    ...(facts.kitchens ? [{ icon: 'bed' as const, label: 'Kitchens', value: 'In every room' }] : []),
    ...(facts.adultsOnly ? [{ icon: 'users' as const, label: 'Who for', value: 'Adults only' }] : []),
    ...(found?.hotels.length ? [{ icon: 'luggage' as const, label: 'In our travellers’ trips', value: `${found.hotels.length} ${found.hotels.length === 1 ? 'hotel' : 'hotels'}` }] : []),
    { icon: 'check', label: 'Checked', value: GROUP_GUIDE_CHECKED },
  ];

  const expect = [
    tier ? `${tier.name} at ${g.name}: ${tier.blurb[0].toLowerCase()}${tier.blurb.slice(1)}` : kind ? kind.blurb : undefined,
    facts.allInclusive ? `All-inclusive: meals and drinks are in the price${facts.adultsOnly ? ', and only adults stay' : ''}.` : undefined,
    !facts.allInclusive && facts.breakfast === 'yes' ? 'Breakfast is free at every hotel.' : undefined,
    facts.breakfast === 'most' ? 'Most hotels include a simple free breakfast; check when you book.' : undefined,
    facts.kitchens ? 'Every room or suite has a kitchen, made for longer stays.' : undefined,
    facts.pets,
    facts.note,
  ].filter((x): x is string => !!x);

  const faq = [
    { q: `Is ${b.name} part of ${g.name}?`, a: `Yes. ${b.name} is one of ${g.name}’s brands${g.loyalty ? `, so stays earn ${g.loyalty} points and status perks apply` : ''}.` },
    ...(breakfast ? [{ q: `Does ${b.name} include breakfast?`, a: facts.allInclusive ? 'Yes, it’s all-inclusive.' : facts.breakfast === 'yes' ? 'Yes, breakfast is free at every hotel.' : 'Most hotels include a simple free breakfast; check the hotel’s page when you book.' }] : []),
    ...(facts.kitchens ? [{ q: `Do ${b.name} rooms have kitchens?`, a: 'Yes, every room or suite has a kitchen.' }] : []),
  ];

  const sections: ArticleSection[] = [
    { id: 'expect', heading: 'What to expect', body: <PointList items={expect} /> },
    { id: 'loyalty', heading: 'Points and perks', body: <BrandLoyalty b={g} brand={b.name} /> },
    {
      id: 'hotels',
      heading: hotelsOf(b.name)[0].toUpperCase() + hotelsOf(b.name).slice(1),
      body: (
        <View style={{ gap: Spacing.two }}>
          {found?.hotels.length ? <ThemedText themeColor="textSecondary">Where our travellers stayed, and our picks. Tap See prices for live rates.</ThemedText> : null}
          <BrandHotelList found={found} name={b.name} />
        </View>
      ),
    },
    ...(found?.trips.length ? [{ id: 'trips', heading: `Trips that stayed with ${b.name}`, body: <BrandTrips trips={found.trips} /> }] : []),
    ...(others.length
      ? [
          {
            id: 'more',
            heading: `More from ${g.name}`,
            body: (
              <PillRow>
                {others.map((s) => (
                  <LinkPill key={s.slug} href={subBrandHref(s)} label={s.name} />
                ))}
              </PillRow>
            ),
          },
        ]
      : []),
    { id: 'faq', heading: 'Questions people ask', body: <Faq items={faq} /> },
  ];

  return (
    <Screen>
      <BackLink parent={{ label: g.name, href: hotelBrandHref(g.id) }} title={b.name} style={styles.back} />
      {photo ? (
        <HotelPhotoHero hero={photo} logo={subBrandLogo(b)} name={b.name} line={`${level} · part of ${g.name} · ${photo.caption}`} phoneLine={`${level} · part of ${g.name}`} />
      ) : (
        <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
          <BrandLogo {...subBrandLogo(b)} name={b.name} width={132} height={84} />
          <View style={{ gap: 4, flexShrink: 1 }}>
            <ThemedText {...heading(1)} type="title" style={brandStyles.name}>
              {b.name}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {level} · part of {g.name}
            </ThemedText>
          </View>
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Hotel brand guide · Checked {GROUP_GUIDE_CHECKED}
      </ThemedText>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            {b.summary ? <ThemedText style={articleStyles.dek}>{b.summary}</ThemedText> : null}
            <Link href={hotelBrandHref(g.id)} asChild>
              <Pressable style={StyleSheet.flatten([styles.group, { borderColor: theme.backgroundSelected }])}>
                <BrandLogo {...groupLogo(g)} name={g.name} width={64} height={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <ThemedText type="smallBold">{g.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {g.brands.length} brands{g.loyalty ? ` · ${g.loyalty}` : ''}
                  </ThemedText>
                </View>
                <ThemedText type="small" style={{ color: Accent }}>
                  Group guide →
                </ThemedText>
              </Pressable>
            </Link>
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <View style={{ gap: Spacing.two }}>
            {b.summary && sources.length ? (
              <View style={{ gap: 4 }}>
                <ThemedText type="smallBold">Sources</ThemedText>
                {sources.map((url) => (
                  <Link key={url} href={url as Href} target="_blank">
                    <ThemedText type="small" style={{ color: Accent }}>
                      {sourceLabel(url)} ↗
                    </ThemedText>
                  </Link>
                ))}
              </View>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">
              A guide to {b.name}, checked {GROUP_GUIDE_CHECKED} against {g.name}&apos;s own pages. Hotels are matched by name, so a few may be missed or belong elsewhere.
            </ThemedText>
          </View>
        }
      />
      <SomethingWrong record={{ kind: 'hotel-sub-brand', key: b.name, label: `${b.name} (${g.name})` }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  group: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.two, paddingRight: Spacing.three, maxWidth: 520 },
});

/** "Wikipedia: Westin Hotels & Resorts" or the site's name ("marriott.com") for a source link. */
function sourceLabel(url: string): string {
  const wiki = url.match(/wikipedia\.org\/wiki\/([^#?]+)/);
  if (wiki) return `Wikipedia: ${decodeURIComponent(wiki[1]).replace(/_/g, ' ')}`;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
