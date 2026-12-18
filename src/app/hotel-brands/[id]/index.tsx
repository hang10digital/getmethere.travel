import { Link, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ArticleColumns, articleStyles, Callout, Compare, Faq, IconCards, InfoTable, PointList, TextCards, ToolsEnd, type ArticleSection, type GlanceFact, type ToolLink } from '@/components/article-ui';
import { BrandHotelList, BrandTrips, hotelsOf, useBrandHotels } from '@/components/brand-hotels';
import { BrandLogo, brandStyles } from '@/components/brand-ui';
import { BackLink } from '@/components/hero-top';
import { HotelPhotoHero } from '@/components/hotel-photo-hero';
import { heading, ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DIRECT_VS_SITES, groupFull, type GroupFull } from '@/lib/hotel-group-guide-full';
import { GROUP_GUIDE_CHECKED, groupGuide, KIND_TIERS, type GroupTier } from '@/lib/hotel-group-guide';
import { brandLogo, groupLogo, hotelBrandById, hotelBrandOf, searchWords, subBrandHref, subBrandLogo, subBrandOf, subBrandsOf, type HotelBrand } from '@/lib/hotel-brands';
import { centsLabel, pointValue, STATUS_GOALS } from '@/lib/points';
import { rewardsById, rewardsHref } from '@/lib/rewards';
import { beginnerFor } from '@/lib/rewards-beginner';
import { selectMyWallet, useStore } from '@/lib/store';
import { statusIn } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';
import { SomethingWrong } from '@/components/something-wrong';

/**
 * A hotel group's page (Marriott, Hilton, Hyatt…), laid out like the airline and city guides: a hero
 * photo of one of its landmark hotels, then a reading column with At a glance and "In this guide" beside
 * it on wide screens. Sections: its brands in the group's own tiers with what to expect from each, its
 * loyalty program in short (value, free nights, status tiers, with the reader's own status), its hotels
 * our travellers stayed at (search + city filter), and trips that stayed with it. Bundled data and our
 * own trips only, so a visit costs nothing.
 */
export default function HotelBrandScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const b = hotelBrandById(id);
  if (!b) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a page for that hotel brand.</ThemedText>
        <Link href="/hotels/brands">
          <ThemedText style={{ color: Accent }}>See all hotel brands →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <BrandPage key={b.id} b={b} />;
}

/** The group's brands in tiers: its own (Marriott's Luxury, Premium…) or, failing that, by each brand's kind. */
function tiersOf(b: HotelBrand): GroupTier[] {
  const own = groupGuide(b.id).tiers;
  if (own) return own;
  const subs = subBrandsOf(b);
  if (subs.length < 2) return [];
  return KIND_TIERS.map((k) => ({ name: k.name, blurb: k.blurb, brands: subs.filter((s) => s.kind === k.kind).map((s) => s.name) })).filter((t) => t.brands.length);
}

function BrandPage({ b }: { b: HotelBrand }) {
  usePageMeta({
    title: `${b.name} hotels`,
    description: `${b.name}: its brands, loyalty program, what the points are worth and where to find its hotels.`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'Organization', name: b.name, ...(b.programInfo ? { brand: { '@type': 'Brand', name: b.programInfo.name } } : {}) },
  });
  const theme = useTheme();
  const guide = groupGuide(b.id);
  const program = rewardsById(b.program);
  const beginner = b.program ? beginnerFor(b.program) : undefined;
  const cents = pointValue(b.program);
  const wallet = useStore(selectMyWallet);
  const mine = b.programInfo && wallet ? statusIn(wallet, b.programInfo.id) : undefined;
  const isOurs = (name: string) => hotelBrandOf(name)?.id === b.id;
  const brandOf = (name: string) => subBrandOf(name, b)?.name;
  const found = useBrandHotels(searchWords(b), isOurs);
  const tiers = tiersOf(b);
  const brandCount = guide.brandCount ?? (b.brands.length > 1 ? `${b.brands.length}` : undefined);
  const full = groupFull(b.id);
  const tierList = program?.tiers ?? full?.program?.tiers ?? [];

  const glance: GlanceFact[] = [
    ...(guide.hotels ? [{ icon: 'bed' as const, label: 'Hotels', value: guide.hotels }] : []),
    ...(brandCount ? [{ icon: 'copy' as const, label: 'Brands', value: brandCount }] : []),
    ...(guide.based ? [{ icon: 'pin' as const, label: 'Based in', value: guide.based }] : []),
    ...(guide.founded ? [{ icon: 'calendar' as const, label: 'Founded', value: guide.founded }] : []),
    { icon: 'wallet', label: 'Loyalty program', value: b.loyalty ?? 'None' },
    ...(cents !== undefined ? [{ icon: 'sliders' as const, label: 'Points worth', value: `About ${centsLabel(cents)} each` }] : []),
    ...(tierList.length ? [{ icon: 'up' as const, label: 'Status tiers', value: `${tierList.length}, ${tierList[0].name} to ${tierList[tierList.length - 1].name}` }] : []),
    ...(found?.hotels.length ? [{ icon: 'luggage' as const, label: 'In our travellers’ trips', value: `${found.hotels.length} ${found.hotels.length === 1 ? 'hotel' : 'hotels'}` }] : []),
    { icon: 'check', label: 'Checked', value: GROUP_GUIDE_CHECKED },
  ];

  const sections: ArticleSection[] = [];
  if (tiers.length) {
    sections.push({ id: 'brands', heading: `${b.name}’s brands`, body: <Tiers b={b} tiers={tiers} /> });
  }
  if (full?.pick?.length) {
    sections.push({ id: 'pick', heading: 'Which brand for your trip', body: <InfoTable head={['Your trip', 'Look at', 'Why']} rows={full.pick.map((r) => [`**${r.trip}**`, r.brands, r.why])} /> });
  }
  if (full?.included?.length) sections.push({ id: 'included', heading: 'What rooms include', body: <IconCards items={full.included} /> });
  if (b.loyalty || !full?.perksWithout) {
    sections.push({
      id: 'loyalty',
      heading: b.loyalty ? `${b.loyalty} in short` : 'Loyalty',
      body: <Loyalty b={b} mine={mine} freeNights={guide.freeNights} full={full} />,
    });
  }
  if (full?.perksWithout?.length) sections.push({ id: 'perks', heading: 'How to get perks', body: <PointList items={full.perksWithout} icon="gift" /> });
  if (full?.perks?.length) sections.push({ id: 'status', heading: 'Status perks that matter', body: <PointList items={full.perks} icon="up" /> });
  if (full?.points?.length) {
    sections.push({
      id: 'points',
      heading: 'Using points well',
      body: (
        <View style={{ gap: Spacing.two }}>
          <PointList items={full.points} icon="wallet" />
          <Link href={program ? rewardsHref(program.id) : '/hotels/rewards'}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {program ? `The full ${program.name} guide →` : 'Hotel rewards programs compared →'}
            </ThemedText>
          </Link>
        </View>
      ),
    });
  }
  if (b.loyalty) sections.push({ id: 'direct', heading: 'Book direct or on a booking site?', body: <Compare {...DIRECT_VS_SITES(b.loyalty)} /> });
  sections.push({
    id: 'hotels',
    heading: hotelsOf(b.name)[0].toUpperCase() + hotelsOf(b.name).slice(1),
    body: (
      <View style={{ gap: Spacing.two }}>
        {found?.hotels.length ? (
          <ThemedText themeColor="textSecondary">Where our travellers stayed, and our picks. Tap See prices for live rates.</ThemedText>
        ) : null}
        <BrandHotelList found={found} name={b.name} brandOf={tiers.length ? brandOf : undefined} />
      </View>
    ),
  });
  if (found?.trips.length) sections.push({ id: 'trips', heading: `Trips that stayed with ${b.name}`, body: <BrandTrips trips={found.trips} /> });
  if (full?.tips.length) sections.push({ id: 'tips', heading: 'Tips', body: <TextCards items={full.tips} /> });
  if (full?.faq.length) sections.push({ id: 'faq', heading: 'Questions people ask', body: <Faq items={full.faq} /> });

  const tools: ToolLink[] = [
    ...(program ? [{ href: rewardsHref(program.id), icon: 'wallet' as const, title: `${program.name} guide`, note: 'Earning, status, free nights and the best uses.' }] : []),
    ...(b.program && STATUS_GOALS[b.program] ? [{ href: `/rewards/tools/status?program=${b.program}`, icon: 'up' as const, title: 'Status calculator', note: `How far you are from the next ${b.loyalty} tier.` }] : []),
    { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Hotels where your points go furthest.' },
  ];

  return (
    <Screen>
      <BackLink parent={{ label: 'All hotel brands', href: '/hotels/brands' }} title={b.name} />

      {guide.hero ? (
        <Hero b={b} />
      ) : (
        <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
          <BrandLogo {...groupLogo(b)} name={b.name} width={132} height={84} />
          <View style={{ gap: 4, flexShrink: 1 }}>
            <ThemedText {...heading(1)} type="title" style={brandStyles.name}>
              {b.name}
            </ThemedText>
            {b.loyalty ? <ThemedText themeColor="textSecondary">{b.loyalty}</ThemedText> : null}
          </View>
        </View>
      )}
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          Hotel group guide · Checked {GROUP_GUIDE_CHECKED}
        </ThemedText>
        {guide.site ? (
          <Pressable onPress={() => Linking.openURL(guide.site!)} accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent }}>
              {guide.site.replace(/^https:\/\/(www\.)?/, '')} ↗
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            {b.summary ? <ThemedText style={articleStyles.dek}>{b.summary}</ThemedText> : null}
            {guide.bestFor || beginner?.bestFor ? <Callout kind="tip" label="Best for" title="" text={(guide.bestFor ?? beginner?.bestFor)!} /> : null}
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <>
            <ToolsEnd items={tools} />
            <ThemedText type="small" themeColor="textSecondary">
              A guide to {b.name}, checked {GROUP_GUIDE_CHECKED} against {b.name}&apos;s own pages. Hotels are matched by name, so a few may be missed or belong elsewhere.
            </ThemedText>
          </>
        }
      />
      <SomethingWrong record={{ kind: 'hotel-brand', key: b.id, label: b.name }} />
    </Screen>
  );
}

/** One of the group's landmark hotels, with the group's logo and name over it, and the photo's credit. */
function Hero({ b }: { b: HotelBrand }) {
  const h = groupGuide(b.id).hero!;
  return <HotelPhotoHero hero={h} logo={groupLogo(b)} name={b.name} line={[b.loyalty, h.caption].filter(Boolean).join(' · ')} phoneLine={b.loyalty} />;
}

/** The brands, tier by tier: the tier, what to expect, then its logos (each opens the brand's page). */
function Tiers({ b, tiers }: { b: HotelBrand; tiers: GroupTier[] }) {
  const theme = useTheme();
  const subs = subBrandsOf(b);
  return (
    <View style={{ gap: Spacing.three }}>
      {tiers.map((t) => (
        <View key={t.name} style={[styles.tier, { borderColor: theme.backgroundSelected }]}>
          <View style={styles.tierText}>
            <ThemedText type="smallBold">{t.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.blurb}
            </ThemedText>
          </View>
          <View style={styles.logos}>
            {t.brands.map((n) => {
              const sub = subs.find((x) => x.name === n);
              const tile = (
                <>
                  <BrandLogo {...(sub ? subBrandLogo(sub) : brandLogo(b, n))} name={n} width={112} height={56} />
                  <ThemedText type="small" themeColor={sub ? 'text' : 'textSecondary'} numberOfLines={1} style={{ textAlign: 'center' }}>
                    {n}
                  </ThemedText>
                </>
              );
              return sub ? (
                <Link key={n} href={subBrandHref(sub)} asChild>
                  <Pressable accessibilityLabel={`About ${n}`} style={StyleSheet.flatten(styles.brand)}>
                    {tile}
                  </Pressable>
                </Link>
              ) : (
                <View key={n} style={styles.brand}>
                  {tile}
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** The program in short: what points are worth, how free nights work, the status tiers, and yours. */
function Loyalty({ b, mine, freeNights, full }: { b: HotelBrand; mine?: string; freeNights?: string; full?: GroupFull }) {
  const theme = useTheme();
  const program = rewardsById(b.program);
  const cents = pointValue(b.program);
  if (!b.loyalty) {
    return <ThemedText>{b.name} doesn&apos;t run a points program. Book direct, or through a travel adviser who can add perks like breakfast and upgrades.</ThemedText>;
  }
  const expiry = program?.goodToKnow.find((l) => /expire/i.test(l));
  const facts = [
    cents !== undefined ? { big: `≈ ${centsLabel(cents)}`, small: 'What a point is worth, used well' } : null,
    freeNights ? { big: 'Free nights', small: freeNights } : null,
    expiry ? { big: 'Expiry', small: expiry } : null,
  ].filter((f): f is { big: string; small: string } => !!f);
  return (
    <View style={{ gap: Spacing.three }}>
      {mine ? (
        <Callout kind="note" label="Yours" title="" text={mine === 'member' ? `You're a ${b.loyalty} member, so you earn points at every ${b.name} hotel.` : `You have ${mine} status, so your perks apply at every ${b.name} hotel.`} />
      ) : !program && !full?.program ? (
        <ThemedText>Stays at {b.name} hotels earn {b.loyalty} points or perks.</ThemedText>
      ) : null}
      {facts.length ? (
        <Grid minWidth={200} max={3} rowGap={Spacing.three}>
          {facts.map((f) => (
            <View key={f.big} style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ color: Accent, fontSize: 18, lineHeight: 24 }}>
                {f.big}
              </ThemedText>
              <ThemedText type="small">{f.small}</ThemedText>
            </View>
          ))}
        </Grid>
      ) : null}
      {program?.tiers?.length ? (
        <InfoTable head={['Status', 'You need', 'Key perks']} rows={program.tiers.map((t) => [mine === t.name ? `**${t.name}** ✓` : `**${t.name}**`, t.needs, t.perks])} note={program.tiersNote} />
      ) : full?.program ? (
        <InfoTable head={['Status', 'You need', 'Key perks']} rows={full.program.tiers.map((t) => [`**${t.name}**`, t.needs, t.perks])} note={full.program.note} />
      ) : null}
      <View style={styles.links}>
        {program ? (
          <Link href={rewardsHref(program.id)}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              How {program.name} works →
            </ThemedText>
          </Link>
        ) : null}
        {!program && full?.program ? (
          <Pressable onPress={() => Linking.openURL(full.program!.site)} accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {b.loyalty} site ↗
            </ThemedText>
          </Pressable>
        ) : null}
        {b.programInfo ? (
          <Link href="/settings/wallet">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {mine ? 'See your wallet →' : 'Add it to your wallet →'}
            </ThemedText>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.two },
  // Text beside the logos when there's room, so a tier with one or two brands stays short.
  tier: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  tierText: { gap: 2, flexGrow: 1, flexShrink: 1, flexBasis: 220 },
  logos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, flexShrink: 1 },
  brand: { width: 112, gap: 6 },
  stat: { borderRadius: 14, padding: Spacing.three, gap: 4 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
});
