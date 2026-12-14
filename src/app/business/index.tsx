import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { placeHrefFor, VerifiedTag } from '@/components/business-ui';
import { SearchBox } from '@/components/explore-ui';
import { FEATURED_EVERY, FEATURED_FIRST, FeaturedBadge, useFeatured } from '@/components/featured';
import { Check, Eyebrow, Faq, Highlight, SectionHead, Tag, tint } from '@/components/pricing-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageTitle } from '@/lib/nav-trail';
import { searchCatalog, type CatalogPlace } from '@/lib/api';
import { BUSINESS_PRICE, useMyBusinesses, type Business, type Claim } from '@/lib/business';
import { subtypeOf } from '@/lib/item-types';
import { selectCurrentUser, useStore } from '@/lib/store';

const FREE = [
  'Claim your page and get the ✓ Verified owner mark',
  'Your own words, shown as “From the owner”',
  'Up to 8 of your photos at the top of the page',
  'Your phone, website and email',
  'Page views for the last 30 days',
];
const PAID = [
  'Everything in Free',
  'A “Book direct” button to your own booking page',
  'Stats day by day: views, saves, trip adds, taps',
  'Featured spots in your city’s lists, shared at random',
];

/** For businesses: what claiming gets you, the yearly plan, your places and claims, and finding yours to claim. */
export default function BusinessHome() {
  usePageTitle('For businesses');
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const businesses = mine.data?.businesses ?? [];
  const claims = mine.data?.claims ?? [];
  const wide = useWindowDimensions().width >= 900;

  return (
    <Screen>
      <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.heroText, wide && { flex: 1.15 }]}>
          <Eyebrow label="For businesses" />
          <ThemedText type="title" style={[styles.heroTitle, !wide && { fontSize: 34, lineHeight: 40 }]}>
            Your place, in your own words.
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.heroLead}>
            Travellers already plan trips around hotels, restaurants and places to visit on getmethere. Claim your page for free, add
            your photos and story, and see how many people find you.
          </ThemedText>
          <View style={styles.ctaRow}>
            <Pressable accessibilityRole="button" onPress={() => jumpTo('find')} style={({ pressed }) => [styles.cta, { backgroundColor: Accent }, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                Claim your place free
              </ThemedText>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => jumpTo('plans')} style={({ pressed }) => [styles.ctaGhost, { borderColor: tint('55') }, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                See plans
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Votes, saves and rankings come from travellers only. They are never for sale, on any plan.
          </ThemedText>
        </View>
        <View style={[styles.heroArt, wide && { flex: 1 }]}>
          <PreviewCard />
        </View>
      </View>

      {user && (businesses.length > 0 || claims.length > 0) ? (
        <View style={{ gap: Spacing.three }}>
          <SectionHead title="Your places" />
          <ErrorText message={mine.error} />
          <Grid minWidth={300} max={3} rowGap={Spacing.three}>
            {[...businesses.map((b) => <BusinessCard key={b.id} business={b} />), ...claims.map((c) => <ClaimCard key={c.id} claim={c} />)]}
          </Grid>
        </View>
      ) : null}

      <View style={styles.highlights}>
        <Highlight icon="✓" title="Verified owner" basis={220} text="A mark on your page so travellers know the words and photos come from you." />
        <Highlight icon="🔗" title="Book direct" basis={220} text="A button straight to your own booking page, next to the usual price links." tag="Business" />
        <Highlight icon="📈" title="Stats page" basis={220} text="Views, saves, trip adds and link taps, day by day, so you see what works." tag="Business" />
        <Highlight icon="⭐" title="Featured" basis={220} text="Your place takes turns in your city’s lists, with a small Featured badge." tag="Business" />
      </View>

      <View style={styles.section}>
        <SectionHead title="How it works" lead="Four steps, about five minutes. Claiming is free, and you can upgrade any time." />
        <View style={styles.steps}>
          <Step n={1} title="Find" text="Search for your place below, or open its page and tap “Claim this page”." />
          <Step n={2} title="Claim" text="Tell us who you are and your role. One claim per place." />
          <Step n={3} title="Verify" text="Get a code at an email on your website’s domain, or our team checks by hand." />
          <Step n={4} title="Manage" text="Write your story, add photos and contact details, and watch your numbers." />
        </View>
      </View>

      <View nativeID="find" style={styles.section}>
        <FindYourPlace />
      </View>

      <View nativeID="plans" style={styles.section}>
        <SectionHead title="Plans" lead="One simple yearly price per place. No contracts, no bidding, no ads." />
        <View style={styles.cards}>
          <PlanCard
            name="Free"
            audience="Every place, forever"
            price="$0"
            per="forever"
            sub="No card needed"
            lines={FREE}
            cta={{ label: 'Claim your place', onPress: () => jumpTo('find') }}
          />
          <PlanCard
            name="Business"
            audience="For places that take bookings"
            price={`$${BUSINESS_PRICE}`}
            per="/ year per place"
            sub={`About $${(BUSINESS_PRICE / 12).toFixed(2)}/mo, billed yearly`}
            lines={PAID}
            highlight
            cta={
              businesses.length
                ? { label: 'Upgrade from your dashboard', onPress: () => router.push(`/business/${businesses[0].id}` as Href) }
                : { label: 'Claim first, then upgrade', onPress: () => jumpTo('find') }
            }
            note="Checkout opens soon. Claim now and we’ll tell you when it’s ready."
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHead title="Your stats page" lead="Business places see every number day by day. Free places see their page views for the last 30 days." />
        <StatsPreview />
      </View>

      <View style={styles.section}>
        <SectionHead
          title="How Featured works"
          lead={`The 3rd card in a city’s See & do, Eat & drink and Stays lists is a Featured spot, and so is every ${FEATURED_EVERY}th card after it. Each time someone opens the page, every paying business in that list goes into the same hat and the spots are drawn at random.`}
        />
        <FeaturedDiagram />
        <View style={{ gap: Spacing.two }}>
          <Check text="A Featured card looks just like the others, with a small Featured badge on its photo." />
          <Check text="No bidding and no paying more to show more: every paying business has the same chance." />
          <Check text="The rest of the list keeps travellers’ own order. Votes and rankings never change." />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHead title="Questions" />
        <View>
          <Faq q="Can I pay to rank higher or get better votes?" a="No. Votes, saves and rankings come from travellers only, on every plan. The only thing the Business plan buys is a fair share of the Featured spots, a Book direct button and your stats." />
          <Faq q="How is the Featured business picked?" a={`At random, each time the page opens, from every paying business in that city list. There's one spot at the 3rd card and another every ${FEATURED_EVERY} cards after, and a business never shows twice in the same list.`} />
          <Faq q="Is Free really free?" a="Yes, forever. Claiming, your own words and photos, contact details and 30 days of page views cost nothing." />
          <Faq q="How do you check I own the place?" a="We email a code to an address on your website's domain. If that doesn't fit, a quick check by our team approves it instead." />
          <Faq q="What if my place isn't on getmethere yet?" a="A place gets a page once a traveller adds it to a trip. Until then, write to us through Help & support and we'll add it." />
          <Faq q="Is it per place?" a={`Yes. Each place has its own page, so the Business plan is $${BUSINESS_PRICE} a year for each one. Free covers as many places as you run.`} />
        </View>
      </View>

      <View style={[styles.band, { borderColor: tint('40'), backgroundColor: tint('0A') }]}>
        <ThemedText type="smallBold" style={{ fontSize: 18, textAlign: 'center' }}>
          Ready to tell travellers about your place?
        </ThemedText>
        <Pressable accessibilityRole="button" onPress={() => jumpTo('find')} style={({ pressed }) => [styles.cta, { backgroundColor: Accent }, pressed && { opacity: 0.85 }]}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            Find your place
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

/** Scroll a section into view (web; on phones the page simply scrolls on). */
function jumpTo(id: string) {
  if (Platform.OS !== 'web') return;
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** What a claimed, featured place looks like: a real paying place from San Diego when there is one. */
function PreviewCard() {
  const theme = useTheme();
  const featured = useFeatured('san diego', 'stay');
  const pick = featured.find((f) => f.photo_url) ?? null;
  const name = pick?.name ?? 'Your hotel';
  const about = pick?.about ?? 'A few lines in your own words: what makes your place special, and who it’s for.';
  return (
    <View style={[styles.preview, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <View style={[styles.previewPhoto, { backgroundColor: tint('33') }]}>
        {pick?.photo_url ? (
          <Image source={{ uri: pick.photo_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} />
        ) : (
          <ThemedText style={{ fontSize: 48 }}>🏨</ThemedText>
        )}
        <FeaturedBadge />
      </View>
      <View style={{ padding: Spacing.three, gap: Spacing.two }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <ThemedText type="smallBold" style={{ fontSize: 18 }} numberOfLines={1}>
            {name}
          </ThemedText>
          <VerifiedTag />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={styles.fromOwner}>
          FROM THE OWNER
        </ThemedText>
        <ThemedText type="small" numberOfLines={3}>
          {about}
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.one }}>
          <View style={[styles.fakeBtn, { backgroundColor: Accent }]}>
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              Book direct
            </ThemedText>
          </View>
          <View style={[styles.fakeBtn, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">See prices</ThemedText>
          </View>
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.previewNote}>
        How a claimed place on the Business plan looks
      </ThemedText>
    </View>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.step, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.stepNum, { backgroundColor: Accent }]}>
        <ThemedText type="smallBold" style={{ color: '#fff' }}>
          {n}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {text}
      </ThemedText>
    </View>
  );
}

function PlanCard({
  name,
  audience,
  price,
  per,
  sub,
  lines,
  cta,
  highlight,
  note,
}: {
  name: string;
  audience: string;
  price: string;
  per: string;
  sub: string;
  lines: string[];
  cta: { label: string; onPress: () => void };
  highlight?: boolean;
  note?: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
        highlight && { borderColor: Accent, borderWidth: 2, padding: Spacing.four - 1, backgroundColor: tint('0A') },
      ]}>
      <View style={styles.cardTop}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {name}
        </ThemedText>
        {highlight ? <Tag label="Best for bookings" solid /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {audience}
      </ThemedText>
      <View style={styles.priceRow}>
        <ThemedText style={styles.price}>{price}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: 8 }}>
          {per}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }} numberOfLines={1}>
        {sub}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        onPress={cta.onPress}
        style={({ pressed }) => [styles.cta, { backgroundColor: highlight ? Accent : theme.backgroundSelected }, pressed && { opacity: 0.85 }]}>
        <ThemedText type="smallBold" style={{ color: highlight ? '#fff' : theme.text }}>
          {cta.label}
        </ThemedText>
      </Pressable>
      <View style={{ gap: Spacing.two }}>
        {lines.map((f) => (
          <Check key={f} text={f} strong={f.startsWith('Everything in')} />
        ))}
      </View>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

// Sample numbers for the preview only: a gentle weekly rhythm with busier weekends.
const SAMPLE_DAYS = Array.from({ length: 30 }, (_, i) => Math.round(22 + 9 * Math.sin(i / 2.2) + (i % 7 === 5 || i % 7 === 6 ? 12 : 0) + i * 0.4));

function StatsPreview() {
  const theme = useTheme();
  const max = Math.max(...SAMPLE_DAYS);
  const tiles = [
    ['Page views', SAMPLE_DAYS.reduce((a, b) => a + b, 0).toLocaleString()],
    ['Saves', '64'],
    ['Added to trips', '27'],
    ['Link taps', '118'],
  ] as const;
  return (
    <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.statTiles}>
        {tiles.map(([label, value]) => (
          <View key={label} style={[styles.statTile, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {label}
            </ThemedText>
            <ThemedText style={styles.statValue}>{value}</ThemedText>
          </View>
        ))}
      </View>
      <View style={styles.bars} accessibilityLabel="Sample chart of page views over 30 days">
        {SAMPLE_DAYS.map((v, i) => (
          <View key={i} style={[styles.bar, { height: `${Math.round((v / max) * 100)}%`, backgroundColor: i >= 23 ? Accent : tint('55') }]} />
        ))}
      </View>
      <View style={styles.cardTop}>
        <ThemedText type="small" themeColor="textSecondary">
          Last 30 days · sample numbers
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Also: Book direct, website and phone taps, and Featured views
        </ThemedText>
      </View>
    </View>
  );
}

/** Twelve cards in a list, with the Featured spots (3rd, then every 9th) marked. */
function FeaturedDiagram() {
  const theme = useTheme();
  const slots = new Set<number>();
  for (let i = FEATURED_FIRST; i < 12; i += FEATURED_EVERY) slots.add(i);
  return (
    <View style={styles.diagram}>
      {Array.from({ length: 12 }, (_, i) => {
        const on = slots.has(i);
        return (
          <View key={i} style={[styles.tile, { backgroundColor: on ? tint('22') : theme.backgroundElement, borderColor: on ? Accent : 'transparent' }]}>
            <ThemedText type="smallBold" style={{ color: on ? Accent : theme.textSecondary }}>
              {on ? `${i + 1} · Featured` : i + 1}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

function BusinessCard({ business: b }: { business: Business }) {
  const type = subtypeOf(b.category ?? 'activity', b.subtype ?? 'other');
  return (
    <Link href={`/business/${b.id}` as Href} asChild>
      <Pressable>
        <Card style={{ gap: 4 }}>
          <ThemedText type="small" themeColor="textSecondary">
            {type.icon} {[type.label, b.location].filter(Boolean).join(' · ')}
          </ThemedText>
          <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
            {b.name}
          </ThemedText>
          <ThemedText type="small" themeColor={b.status === 'active' ? 'textSecondary' : undefined} style={b.status === 'active' ? undefined : { color: '#D93F3F' }}>
            {b.status !== 'active' ? 'Paused by our team' : b.paid ? 'Business plan' : 'Free plan'} · Manage →
          </ThemedText>
        </Card>
      </Pressable>
    </Link>
  );
}

function ClaimCard({ claim: c }: { claim: Claim }) {
  const pending = c.status === 'pending';
  return (
    <Card style={{ gap: 4 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {pending ? 'Claim waiting' : 'Claim not approved'}
      </ThemedText>
      <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
        {c.place_name}
      </ThemedText>
      {pending ? (
        <Link href={{ pathname: '/business/claim', params: { claim: c.id } }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {c.email_verified_at ? 'Email verified. Our team is checking →' : c.work_email ? 'Enter your code or wait for our team →' : 'Verify by email or wait for our team →'}
          </ThemedText>
        </Link>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {c.reason ?? 'Our team couldn’t confirm it. Reply through Help & support if that’s wrong.'}
        </ThemedText>
      )}
    </Card>
  );
}

/** Search our places by name, then open the claim form for one. */
function FindYourPlace() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<CatalogPlace[]>([]);
  const [searched, setSearched] = useState('');
  useEffect(() => {
    const typed = q.trim();
    if (typed.length < 3) return;
    let live = true;
    const t = setTimeout(() => {
      void searchCatalog(typed, { limit: 8 }).then((r) => {
        if (live) {
          setRows(r);
          setSearched(typed);
        }
      });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const shown = q.trim().length >= 3 ? rows : [];
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead title="Find your place" lead="Hotels, restaurants, bars, museums, tours and anything else travellers add to their trips." />
      <SearchBox value={q} onChange={setQ} placeholder="Your hotel, restaurant or attraction’s name" />
      {shown.map((p) => {
        const type = subtypeOf(p.category, p.subtype ?? 'other');
        return (
          <View key={p.placeKey} style={styles.result}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Link href={placeHrefFor({ key: p.placeKey, name: p.name, category: p.category, subtype: p.subtype, location: p.location })}>
                <ThemedText type="smallBold">{p.name}</ThemedText>
              </Link>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {type.icon} {[type.label, p.location].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
            <Link
              href={{
                pathname: '/business/claim',
                params: { place: p.placeKey, name: p.name, cat: p.category, ...(p.subtype ? { sub: p.subtype } : {}), ...(p.location ? { where: p.location } : {}) },
              }}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Claim →
              </ThemedText>
            </Link>
          </View>
        );
      })}
      {q.trim().length >= 3 && searched === q.trim() && !shown.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No place by that name yet. A place gets a page once a traveller adds it to a trip; until then, write to us through{' '}
          <Link href="/support">
            <ThemedText type="small" style={{ color: Accent }}>
              Help & support
            </ThemedText>
          </Link>
          .
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Or open your place’s page and tap “Claim this page”.
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: Spacing.four, paddingTop: Spacing.three },
  heroWide: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.five },
  heroText: { gap: Spacing.three },
  heroTitle: { letterSpacing: -0.5 },
  heroLead: { maxWidth: 600, fontSize: 18, lineHeight: 27 },
  heroArt: { alignItems: 'center' },
  ctaRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  cta: { borderRadius: 999, paddingVertical: 12, paddingHorizontal: Spacing.four, alignItems: 'center' },
  ctaGhost: { borderRadius: 999, paddingVertical: 11, paddingHorizontal: Spacing.four, alignItems: 'center', borderWidth: 1 },
  preview: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  previewPhoto: { height: 200, alignItems: 'center', justifyContent: 'center' },
  previewNote: { textAlign: 'center', paddingBottom: Spacing.three, fontSize: 12 },
  fromOwner: { letterSpacing: 1, fontSize: 11 },
  fakeBtn: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: Spacing.three },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.four },
  section: { gap: Spacing.three, marginTop: Spacing.five + Spacing.two },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  step: { flexGrow: 1, flexBasis: 200, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { flexGrow: 1, flexBasis: 300, borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 26, flexWrap: 'wrap' },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  price: { fontSize: 44, lineHeight: 50, fontWeight: '700', letterSpacing: -1 },
  stats: { borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three },
  statTiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  statTile: { flexGrow: 1, flexBasis: 140, borderRadius: 14, padding: Spacing.three, gap: 2 },
  statValue: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  bars: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { flex: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  diagram: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, maxWidth: 560 },
  tile: { flexBasis: '31%', flexGrow: 1, height: 56, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  band: { marginTop: Spacing.five, borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three, alignItems: 'center' },
  result: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
});
