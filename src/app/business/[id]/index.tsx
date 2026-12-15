import { Image } from '@/components/image';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { Breakdown, change, Funnel, KpiTile, LineChart, SmallBars } from '@/components/biz-charts';
import { BusinessLogo, OwnerPreview, placeHrefFor, VerifiedTag, WEEKDAYS } from '@/components/business-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { PhoneField, joinForSave, splitForField } from '@/components/phone-field';
import { DateField } from '@/components/date-field';
import { TimeSelect } from '@/components/time-select';
import { Button, Card, CharCount, Chip, ErrorText, Field, Grid, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  BUSINESS_LIMITS,
  OFFER_ICONS,
  BUSINESS_PRICE_LABEL,
  businessStats,
  cleanLink,
  requestUpgrade,
  updateBusiness,
  useBusinessLoad,
  useMyBusinesses,
  type Business,
  type StatsDay,
} from '@/lib/business';
import { parseDay, serializeDay, type DayHours } from '@/lib/business-hours';
import { usePageTitle } from '@/lib/nav-trail';
import { pickAndUploadPhoto } from '@/lib/photos';
import { selectCurrentUser, useStore } from '@/lib/store';

/** An owner's page for one business: edit what travellers see, photos, the plan, and a peek at stats. */
export default function BusinessDashboard() {
  const { id, welcome, tab } = useLocalSearchParams<{ id: string; welcome?: string; tab?: string }>();
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const b = mine.data?.businesses.find((x) => x.id === id);
  usePageTitle(b?.name ?? 'Your business');

  if (!b) {
    return (
      <Screen>
        <ErrorText message={mine.error} />
        {!mine.loading || !user ? (
          <ThemedText themeColor="textSecondary">
            {user ? 'This isn’t one of your places. ' : 'Sign in to manage your place. '}
            <Link href="/business">
              <ThemedText style={{ color: Accent }}>For businesses</ThemedText>
            </Link>
          </ThemedText>
        ) : null}
      </Screen>
    );
  }
  return <Dashboard key={b.id} business={b} welcome={welcome === '1'} tab={tab === 'edit' || welcome === '1' ? 'edit' : 'overview'} />;
}

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: 'Year' },
];
const CLICK_LABELS = { direct_click: 'Book direct', booking_click: 'See prices / Get tickets', website_click: 'Website and email', phone_click: 'Phone' } as const;

type Tab = 'overview' | 'edit';

function Dashboard({ business: b, welcome, tab: startTab }: { business: Business; welcome: boolean; tab: Tab }) {
  const [tab, setTab] = useState<Tab>(startTab);
  const wide = useWindowDimensions().width >= 960;
  const pageHref = placeHrefFor({ city_key: b.city_key, slug: b.slug, name: b.name, category: b.category, subtype: b.subtype, location: b.location });
  const cover = b.cover_photo ?? b.photos[0] ?? null;

  return (
    <Screen>
      <BackLink parent={{ label: 'Your businesses', href: '/business/dashboard' as Href }} />
      <OwnerHeader business={b} cover={cover} pageHref={pageHref} />

      {welcome ? (
        <Card style={{ borderLeftWidth: 4, borderLeftColor: Accent }}>
          <ThemedText type="smallBold">You’re verified. Welcome!</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Add a cover photo, your logo and a few words. They show on your page straight away.
          </ThemedText>
        </Card>
      ) : null}
      {b.status !== 'active' ? (
        <Card style={{ borderLeftWidth: 4, borderLeftColor: '#D93F3F' }}>
          <ThemedText type="smallBold">Paused by our team</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Your details are hidden for now. Write to us through Help & support to sort it out.
          </ThemedText>
        </Card>
      ) : null}

      <View style={styles.tabs}>
        <TabButton label="Overview" on={tab === 'overview'} onPress={() => setTab('overview')} />
        <TabButton label="Edit page" on={tab === 'edit'} onPress={() => setTab('edit')} />
      </View>

      {tab === 'overview' ? (
        <Overview business={b} wide={wide} onEdit={() => setTab('edit')} />
      ) : (
        <View style={[styles.cols, !wide && { flexDirection: 'column' }]}>
          <View style={{ flex: 2, minWidth: 300, gap: Spacing.three, width: wide ? undefined : '100%' }}>
            <Editor business={b} />
          </View>
          <View style={{ flex: 1, minWidth: 280, gap: Spacing.three, width: wide ? undefined : '100%' }}>
            <ThemedText type="smallBold">How travellers see it</ThemedText>
            <OwnerPreview
              name={b.name}
              photo={cover}
              logo={b.paid ? b.logo_url : null}
              about={b.about}
              offer={b.paid ? b.offer : null}
              offerIcon={b.offer_icon}
              highlights={b.highlights}
              featured={b.paid && b.featured_ok}
              bookDirect={b.paid && !!b.booking_url}
              note="Updates when you save"
            />
            <PageStrength business={b} onEdit={() => setTab('edit')} />
          </View>
        </View>
      )}
    </Screen>
  );
}

function TabButton({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.tab, { borderBottomColor: on ? theme.text : 'transparent' }]}>
      <ThemedText type="smallBold" themeColor={on ? undefined : 'textSecondary'} style={{ fontSize: 16 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Cover photo band with the logo, name, verified mark and plan. */
function OwnerHeader({ business: b, cover, pageHref }: { business: Business; cover: string | null; pageHref: Href }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={[styles.cover, { backgroundColor: theme.backgroundElement }]}>
        {cover ? <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} /> : null}
      </View>
      <View style={styles.headRow}>
        <View style={[styles.logoWrap, { backgroundColor: theme.background, borderColor: theme.background }]}>
          {b.logo_url ? (
            <BusinessLogo url={b.logo_url} size={96} />
          ) : (
            <View style={[styles.logoBlank, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={{ fontSize: 28, fontWeight: '700' }} themeColor="textSecondary">
                {b.name.slice(0, 1)}
              </ThemedText>
            </View>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
          <View style={styles.head}>
            <ThemedText type="subtitle">{b.name}</ThemedText>
            <VerifiedTag />
          </View>
          <View style={styles.head}>
            <View style={[styles.planChip, { backgroundColor: b.paid ? `${Accent}1F` : theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ color: b.paid ? Accent : theme.textSecondary, fontSize: 12 }}>
                {b.paid ? 'Business plan' : 'Free plan'}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {[b.location, b.paid && b.featured_ok ? 'In Featured spots' : null].filter(Boolean).join(' · ')}
            </ThemedText>
            <Link href={pageHref}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                View your page →
              </ThemedText>
            </Link>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Stats first: headline numbers with change, views over time, the funnel, then the details. */
function Overview({ business: b, wide, onEdit }: { business: Business; wide: boolean; onEdit: () => void }) {
  const theme = useTheme();
  const [days, setDays] = useState(30);
  const stats = useBusinessLoad(() => businessStats(b.id, b.paid ? days : 30), `stats:${b.id}:${b.paid ? days : 30}`);
  const s = stats.data;
  const t = s?.totals ?? {};
  const p = s?.previous ?? undefined;
  const period = (s?.days ?? days) === 365 ? 'the year before' : `the ${s?.days ?? days} days before`;
  const series = (key: keyof StatsDay) => (s?.series ?? []).map((d) => ({ day: d.day, value: Number(d[key]) }));
  // Sparklines: weekly sums so a short tile line isn't noise.
  const spark = (key: keyof StatsDay) => {
    const v = series(key).map((d) => d.value);
    const size = v.length > 60 ? 14 : v.length > 14 ? 3 : 1;
    const out: number[] = [];
    for (let i = v.length % size; i < v.length; i += size) out.push(v.slice(i, i + size).reduce((n, x) => n + x, 0));
    return out;
  };

  const side = (
    <View style={{ flex: 1, minWidth: 280, gap: Spacing.three, width: wide ? undefined : '100%' }}>
      <PageStrength business={b} onEdit={onEdit} />
      <PlanCard business={b} />
      <ThemedText type="small" themeColor="textSecondary" style={{ borderTopWidth: 1, borderColor: theme.backgroundSelected, paddingTop: Spacing.two }}>
        Votes, saves and rankings on your page come from travellers. They can’t be edited or bought, on any plan.
      </ThemedText>
    </View>
  );

  if (stats.error) return <ErrorText message={stats.error} />;
  if (!s) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Loading your numbers…
      </ThemedText>
    );
  }

  if (!s.full) {
    return (
      <View style={[styles.cols, !wide && { flexDirection: 'column' }]}>
        <View style={{ flex: 2, minWidth: 300, gap: Spacing.four, width: wide ? undefined : '100%' }}>
          <View style={styles.kpis}>
            <KpiTile label="Page views, last 30 days" value={t.views ?? 0} delta={change(t.views ?? 0, p?.views, p?.complete)} periodLabel={period} />
          </View>
          <Card style={styles.card}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              See the whole picture with the Business plan · {BUSINESS_PRICE_LABEL}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Views, saves, trip adds and taps on your booking, website and phone links, day by day for up to a year, plus how often your
              Featured spot was shown and tapped.
            </ThemedText>
          </Card>
        </View>
        {side}
      </View>
    );
  }

  const clicks = t.clicks ?? 0;
  return (
    <View style={{ gap: Spacing.four }}>
      <View style={styles.rangeRow}>
        <FilterRow>
          {RANGES.map((r) => (
            <Pill key={r.days} label={r.label} selected={days === r.days} onPress={() => setDays(r.days)} />
          ))}
        </FilterRow>
      </View>
      <View style={styles.kpis}>
        <KpiTile label="Page views" value={t.views ?? 0} delta={change(t.views ?? 0, p?.views, p?.complete)} periodLabel={period} spark={spark('views')} />
        <KpiTile label="Saves" value={t.saves ?? 0} delta={change(t.saves ?? 0, p?.saves, p?.complete)} periodLabel={period} spark={spark('saves')} />
        <KpiTile label="Added to trips" value={t.trip_adds ?? 0} delta={change(t.trip_adds ?? 0, p?.trip_adds, p?.complete)} periodLabel={period} spark={spark('trip_adds')} />
        <KpiTile label="Link taps" value={clicks} delta={change(clicks, p?.clicks, p?.complete)} periodLabel={period} spark={spark('clicks')} />
      </View>

      <View style={[styles.cols, !wide && { flexDirection: 'column' }]}>
        <View style={{ flex: 2, minWidth: 300, gap: Spacing.four, width: wide ? undefined : '100%' }}>
          <View style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
            <LineChart data={series('views')} label="Page views" />
          </View>
          <View style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
            <View style={{ gap: 2 }}>
              <ThemedText type="smallBold">From looking to booking</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Of everyone who opened your page, how many saved it, added it to a trip, or tapped through to you.
              </ThemedText>
            </View>
            <Funnel
              steps={[
                { label: 'Page views', value: t.views ?? 0 },
                { label: 'Saves', value: t.saves ?? 0 },
                { label: 'Added to trips', value: t.trip_adds ?? 0 },
                { label: 'Link taps', value: clicks, hint: 'booking, website, phone' },
              ]}
            />
          </View>
          <View style={[styles.panel, { borderColor: theme.backgroundSelected, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four }]}>
            <SmallBars data={series('saves')} label="Saves by day" />
            <SmallBars data={series('trip_adds')} label="Trip adds by day" />
          </View>
          <View style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">Which links people tapped</ThemedText>
            <Breakdown
              rows={Object.entries(CLICK_LABELS)
                .map(([k, label]) => ({ label, value: s.clicks_by_kind?.[k as keyof typeof CLICK_LABELS] ?? 0 }))
                .filter((r) => r.value > 0 || r.label === 'Book direct')}
            />
          </View>
          <View style={styles.kpis}>
            <KpiTile
              label="Featured spot shown"
              value={t.featured_views ?? 0}
              delta={change(t.featured_views ?? 0, p?.featured_views, p?.complete)}
              periodLabel={period}
              spark={spark('featured_views')}
            />
            <KpiTile
              label="Featured spot tapped"
              value={t.featured_clicks ?? 0}
              delta={change(t.featured_clicks ?? 0, p?.featured_clicks, p?.complete)}
              periodLabel={period}
              spark={spark('featured_clicks')}
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Saves count travellers who saved your place. Trip adds count plans added to any trip, private ones too, without saying whose.
            {s.all_time ? ` All time: ${s.all_time.saves.toLocaleString()} saves, in ${s.all_time.trips.toLocaleString()} trips.` : ''} We never
            share who viewed or saved your page.
          </ThemedText>
        </View>
        {side}
      </View>
    </View>
  );
}

/** What makes a page complete, with what's still missing. */
function strengthItems(b: Business) {
  return [
    { label: 'Cover photo', done: !!b.cover_photo },
    { label: 'Logo', done: !!b.logo_url },
    { label: 'About, at least a few lines', done: (b.about ?? '').trim().length >= 80 },
    { label: '3 or more gallery photos', done: b.photos.length >= 3 },
    { label: 'Highlights', done: b.highlights.length >= 2 },
    { label: 'Opening hours', done: b.hours.length === 7 },
    { label: 'Phone or email', done: !!(b.phone || b.contact_email) },
    { label: 'Website', done: !!b.website },
    ...(b.paid ? [{ label: 'Direct booking link', done: !!b.booking_url }] : []),
  ];
}

function PageStrength({ business: b, onEdit }: { business: Business; onEdit: () => void }) {
  const theme = useTheme();
  const items = strengthItems(b);
  const done = items.filter((i) => i.done).length;
  const pct = Math.round((done / items.length) * 100);
  const todo = items.filter((i) => !i.done);
  return (
    <Card style={styles.card}>
      <View style={styles.spread}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          Page strength
        </ThemedText>
        <ThemedText type="smallBold">{pct}%</ThemedText>
      </View>
      <View style={[styles.meter, { backgroundColor: theme.backgroundSelected }]}>
        <View style={[styles.meterFill, { width: `${pct}%`, backgroundColor: Accent }]} />
      </View>
      {todo.length ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            Complete pages get more saves. Still to add:
          </ThemedText>
          {todo.slice(0, 5).map((i) => (
            <Pressable key={i.label} onPress={onEdit} hitSlop={4} style={styles.todo}>
              <View style={[styles.todoDot, { borderColor: theme.textSecondary }]} />
              <ThemedText type="small" style={{ flex: 1 }}>
                {i.label}
              </ThemedText>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                Add
              </ThemedText>
            </Pressable>
          ))}
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Everything’s there. Nice work.
        </ThemedText>
      )}
    </Card>
  );
}

function Editor({ business: b }: { business: Business }) {
  const theme = useTheme();
  const [about, setAbout] = useState(b.about ?? '');
  const [website, setWebsite] = useState(b.website ?? '');
  const [phone, setPhone] = useState(() => splitForField(b.phone));
  const [email, setEmail] = useState(b.contact_email ?? '');
  const [booking, setBooking] = useState(b.booking_url ?? '');
  const [photos, setPhotos] = useState<string[]>(b.photos ?? []);
  const [cover, setCover] = useState<string | null>(b.cover_photo);
  const [logo, setLogo] = useState<string | null>(b.logo_url);
  const [highlights, setHighlights] = useState<string[]>(b.highlights ?? []);
  const [newHighlight, setNewHighlight] = useState('');
  const [hours, setHours] = useState<DayHours[]>(() => (b.hours?.length === 7 ? b.hours : Array(7).fill('')).map(parseDay));
  const [offer, setOffer] = useState(b.offer ?? '');
  const [offerUntil, setOfferUntil] = useState(b.offer_until ?? '');
  const [offerIcon, setOfferIcon] = useState<string>(b.offer_icon ?? OFFER_ICONS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const contact = email.trim().toLowerCase();
      if (contact && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) throw new Error('That email doesn’t look right.');
      const until = offerUntil.trim();
      await updateBusiness(b.id, {
        about,
        website: cleanLink(website, 'Website'),
        phone: joinForSave(phone.country, phone.text),
        contact_email: contact,
        booking_url: cleanLink(booking, 'Booking link'),
        photos,
        cover_photo: cover,
        logo_url: logo,
        highlights: highlights.map((h) => h.trim()).filter(Boolean),
        hours: hours.some((h) => h.state !== 'unset') ? hours.map(serializeDay) : [],
        offer: offer.trim() || null,
        offer_until: offer.trim() && until ? until : null,
        offer_icon: offerIcon,
      });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const upload = async (folder: 'places' | 'avatars', then: (url: string) => void) => {
    setError(null);
    try {
      const url = await pickAndUploadPhoto(folder);
      if (url) then(url);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const addHighlight = () => {
    const h = newHighlight.trim().slice(0, BUSINESS_LIMITS.highlight);
    if (!h || highlights.includes(h) || highlights.length >= BUSINESS_LIMITS.highlights) return;
    setHighlights([...highlights, h]);
    setNewHighlight('');
  };

  return (
    <View style={{ gap: Spacing.three }}>
      <Card style={styles.card}>
        <SectionTitle title="Look" note="Your cover photo leads your page. Your logo (Business plan) shows by your name and on Featured cards." />
        <View style={styles.lookRow}>
          <View style={{ flex: 3, minWidth: 220, gap: Spacing.one }}>
            <ThemedText type="smallBold">Cover photo</ThemedText>
            {cover ? (
              <View style={[styles.coverBox]}>
                <Image source={{ uri: cover }} style={styles.thumb} contentFit="cover" />
                <View style={styles.thumbActions}>
                  <Pressable onPress={() => upload('places', setCover)} hitSlop={6}>
                    <ThemedText type="small" style={styles.thumbBtn}>
                      Change
                    </ThemedText>
                  </Pressable>
                  <Pressable onPress={() => setCover(null)} hitSlop={6} accessibilityLabel="Remove cover photo">
                    <ThemedText type="small" style={styles.thumbBtn}>
                      ✕
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={() => upload('places', setCover)} style={[styles.coverBox, styles.addPhoto, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  ＋ Add a cover photo
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  Wide works best
                </ThemedText>
              </Pressable>
            )}
          </View>
          <View style={{ width: 200, gap: Spacing.one }}>
            <ThemedText type="smallBold">{b.paid ? 'Logo' : 'Logo (Business plan)'}</ThemedText>
            {logo ? (
              <View style={[styles.logoBox, { borderColor: theme.backgroundSelected, backgroundColor: '#fff' }]}>
                <Image source={{ uri: logo }} style={styles.thumb} contentFit="contain" />
                <View style={styles.thumbActions}>
                  <Pressable onPress={() => upload('avatars', setLogo)} hitSlop={6}>
                    <ThemedText type="small" style={styles.thumbBtn}>
                      Change
                    </ThemedText>
                  </Pressable>
                  <Pressable onPress={() => setLogo(null)} hitSlop={6} accessibilityLabel="Remove logo">
                    <ThemedText type="small" style={styles.thumbBtn}>
                      ✕
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={() => upload('avatars', setLogo)} style={[styles.logoBox, styles.addPhoto, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  ＋ Logo
                </ThemedText>
              </Pressable>
            )}
            {!b.paid ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                Shows on your page once you’re on the Business plan ({BUSINESS_PRICE_LABEL}).
              </ThemedText>
            ) : null}
          </View>
        </View>
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">
            Gallery <ThemedText type="small" themeColor="textSecondary">({photos.length}/{BUSINESS_LIMITS.photos})</ThemedText>
          </ThemedText>
          <Grid minWidth={120} max={4} gap={Spacing.two} rowGap={Spacing.two}>
            {[
              ...photos.map((url, i) => (
                <View key={url} style={styles.thumbBox}>
                  <Image source={{ uri: url }} style={styles.thumb} contentFit="cover" />
                  <View style={styles.thumbActions}>
                    {i > 0 ? (
                      <Pressable onPress={() => setPhotos((p) => [url, ...p.filter((x) => x !== url)])} hitSlop={6}>
                        <ThemedText type="small" style={styles.thumbBtn}>
                          Move first
                        </ThemedText>
                      </Pressable>
                    ) : (
                      <View />
                    )}
                    <Pressable onPress={() => setPhotos((p) => p.filter((x) => x !== url))} hitSlop={6} accessibilityLabel="Remove photo">
                      <ThemedText type="small" style={styles.thumbBtn}>
                        ✕
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              )),
              ...(photos.length < BUSINESS_LIMITS.photos
                ? [
                    <Pressable
                      key="add"
                      onPress={() => upload('places', (url) => setPhotos((p) => [...p, url].slice(0, BUSINESS_LIMITS.photos)))}
                      style={[styles.thumbBox, styles.addPhoto, { borderColor: theme.backgroundSelected }]}
                      accessibilityRole="button">
                      <ThemedText type="smallBold" style={{ color: Accent }}>
                        ＋ Add photo
                      </ThemedText>
                    </Pressable>,
                  ]
                : []),
            ]}
          </Grid>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Only photos you own or have the rights to. Our team may remove ones that aren’t of your place.
          </ThemedText>
        </View>
      </Card>

      <Card style={styles.card}>
        <SectionTitle title="About" />
        <Field
          label="Your words (shown as “From the owner”)"
          placeholder="What makes your place worth a visit, in your own words."
          value={about}
          onChangeText={setAbout}
          maxLength={BUSINESS_LIMITS.about}
          multiline
          numberOfLines={5}
        />
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">
            Highlights <ThemedText type="small" themeColor="textSecondary">({highlights.length} of {BUSINESS_LIMITS.highlights}, up to {BUSINESS_LIMITS.highlight} characters each)</ThemedText>
          </ThemedText>
          {highlights.length ? (
            <View style={styles.chips}>
              {highlights.map((h) => (
                <Pressable key={h} onPress={() => setHighlights(highlights.filter((x) => x !== h))} style={[styles.chip, { backgroundColor: theme.background }]} accessibilityLabel={`Remove ${h}`}>
                  <ThemedText type="small">✓ {h}  ✕</ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}
          {highlights.length < BUSINESS_LIMITS.highlights ? (
            <View style={styles.addRow}>
              <View style={{ flex: 1, gap: 4 }}>
              <TextInput
                value={newHighlight}
                onChangeText={setNewHighlight}
                onSubmitEditing={addHighlight}
                maxLength={BUSINESS_LIMITS.highlight}
                placeholder="e.g. Rooftop pool, Dogs welcome, Late kitchen"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { flex: 0, color: theme.text, backgroundColor: theme.background }]}
              />
              <View style={{ alignItems: 'flex-end' }}>
                <CharCount value={newHighlight} max={BUSINESS_LIMITS.highlight} />
              </View>
              </View>
              <Button label="Add" variant="secondary" onPress={addHighlight} />
            </View>
          ) : null}
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.spread}>
          <SectionTitle title="Opening hours" note="Pick Closed, Open (no times) or Open with times for each day. Leave it on “Not shown” to say nothing." />
          <Pressable onPress={() => setHours(Array(7).fill(hours[0]))} hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Copy Monday to every day
            </ThemedText>
          </Pressable>
        </View>
        {WEEKDAYS.map((d, i) => {
          const h = hours[i];
          const setDay = (v: DayHours) => setHours(hours.map((x, j) => (j === i ? v : x)));
          return (
            <View key={d} style={[styles.hoursRow, { zIndex: 10 - i }]}>
              <ThemedText type="small" style={{ width: 100 }}>
                {d}
              </ThemedText>
              <View style={styles.hoursControls}>
                <Chip label="Not shown" selected={h.state === 'unset'} onPress={() => setDay({ state: 'unset' })} />
                <Chip label="Closed" selected={h.state === 'closed'} onPress={() => setDay({ state: 'closed' })} />
                <Chip label="Open" selected={h.state === 'open'} onPress={() => setDay({ state: 'open' })} />
                <Chip label="Open with times" selected={h.state === 'times'} onPress={() => setDay(h.state === 'times' ? h : { state: 'times', from: '09:00', to: '17:00' })} />
                {h.state === 'times' ? (
                  <View style={styles.timesRow}>
                    <TimeSelect label={`${d} opens`} value={h.from} onChange={(from) => setDay({ ...h, from })} />
                    <ThemedText type="small" themeColor="textSecondary">
                      to
                    </ThemedText>
                    <TimeSelect label={`${d} closes`} value={h.to} onChange={(to) => setDay({ ...h, to })} />
                  </View>
                ) : null}
                {h.state === 'text' ? (
                  <View style={styles.timesRow}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Saved as “{h.text}”. Pick a choice above to replace it.
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>

      <Card style={styles.card}>
        <SectionTitle title={b.paid ? 'Special offer' : 'Special offer (Business plan)'} note="One line at the top of your owner section, like “10% off direct bookings” or “Free dessert with dinner on Tuesdays”." />
        <Field label="Offer" placeholder="Leave empty for none" value={offer} onChangeText={setOffer} maxLength={BUSINESS_LIMITS.offer} />
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Icon</ThemedText>
          <View style={styles.chips}>
            {OFFER_ICONS.map((ic) => (
              <Pressable
                key={ic}
                onPress={() => setOfferIcon(ic)}
                accessibilityRole="button"
                accessibilityLabel={`Use ${ic} icon`}
                style={[styles.iconBtn, { backgroundColor: theme.background, borderColor: offerIcon === ic ? Accent : theme.backgroundSelected, borderWidth: offerIcon === ic ? 2 : 1 }]}>
                <ThemedText style={{ fontSize: 22 }}>{ic}</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three, flexWrap: 'wrap' }}>
          <DateField label="Ends on (optional)" value={offerUntil} onChange={setOfferUntil} min={new Date().toISOString().slice(0, 10)} />
          {offerUntil ? <Button label="No end date" variant="tertiary" onPress={() => setOfferUntil('')} /> : null}
        </View>
        {!b.paid ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            You can save it now. It shows on your page while you’re on the Business plan.
          </ThemedText>
        ) : null}
      </Card>

      <Card style={styles.card}>
        <SectionTitle title="Contact and booking" />
        <Grid minWidth={220} max={2} gap={Spacing.three} rowGap={Spacing.three}>
          <Field label="Website" placeholder="https://" value={website} onChangeText={setWebsite} maxLength={BUSINESS_LIMITS.url} autoCapitalize="none" />
          <PhoneField country={phone.country} text={phone.text} onChange={setPhone} />
          <Field label="Email for guests" value={email} onChangeText={setEmail} maxLength={BUSINESS_LIMITS.email} keyboardType="email-address" autoCapitalize="none" />
        </Grid>
        <View style={{ gap: Spacing.one }}>
          <Field
            label={b.paid ? 'Direct booking link' : 'Direct booking link (Business plan)'}
            placeholder="https://your-booking-page"
            value={booking}
            onChangeText={setBooking}
            maxLength={BUSINESS_LIMITS.url}
            autoCapitalize="none"
          />
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {b.paid
              ? 'Shows as a “Book direct” button at the top of your page’s booking box.'
              : 'You can save it now. It shows on your page while you’re on the Business plan.'}
          </ThemedText>
        </View>
      </Card>

      <ErrorText message={error} />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save changes'} disabled={busy} onPress={save} />
        {saved ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Saved. It’s on your page now.
          </ThemedText>
        ) : null}
      </Row>
    </View>
  );
}

function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ gap: 2, flexShrink: 1 }}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {title}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

function PlanCard({ business: b }: { business: Business }) {
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (b.paid) {
    return (
      <Card style={styles.card}>
        <ThemedText type="small" themeColor="textSecondary">
          Your plan
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          Business
        </ThemedText>
        <ThemedText type="small">
          {b.paid_until ? `Paid until ${new Date(`${b.paid_until}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Active.'}{' '}
          {b.featured_ok ? 'Your place takes turns in Featured spots.' : 'Featured spots are paused for your place.'}
        </ThemedText>
      </Card>
    );
  }
  return (
    <Card style={styles.card}>
      <ThemedText type="small" themeColor="textSecondary">
        Your plan: Free
      </ThemedText>
      <ThemedText type="smallBold" style={{ fontSize: 18 }}>
        Business · {BUSINESS_PRICE_LABEL}
      </ThemedText>
      {['“Book direct” button to your own booking page', 'Stats: views, saves, trip adds and taps by day', 'Featured spots, shared at random among paying places'].map((f) => (
        <ThemedText key={f} type="small">
          • {f}
        </ThemedText>
      ))}
      <Button label="Coming soon" disabled onPress={() => undefined} />
      {asked ? (
        <ThemedText type="small" style={{ color: Accent }}>
          Thanks. We’ll let you know as soon as it opens.
        </ThemedText>
      ) : (
        <Pressable
          onPress={async () => {
            try {
              await requestUpgrade(b.id);
              setAsked(true);
            } catch (e) {
              setError((e as Error).message);
            }
          }}
          hitSlop={6}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            Tell me when it opens
          </ThemedText>
        </Pressable>
      )}
      <ErrorText message={error} />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, flexWrap: 'wrap', paddingHorizontal: Spacing.three, marginTop: -Spacing.two },
  cover: { height: 180, borderRadius: 20, overflow: 'hidden' },
  logoWrap: { borderRadius: 24, borderWidth: 4, marginTop: -56 },
  logoBlank: { width: 96, height: 96, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  planChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#8883' },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 2, marginBottom: -1 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  panel: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  card: { gap: Spacing.three, padding: Spacing.four },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.two, flexWrap: 'wrap' },
  meter: { height: 8, borderRadius: 4, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 4 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  todoDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5 },
  lookRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  coverBox: { height: 130, borderRadius: 12, overflow: 'hidden' },
  logoBox: { width: 200, height: 200, borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  thumbBox: { height: 100, borderRadius: 12, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  thumbActions: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', padding: 6, backgroundColor: 'rgba(0,0,0,0.45)' },
  thumbBtn: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  addPhoto: { borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  addRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  input: { flex: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  hoursControls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', flexShrink: 1 },
  iconBtn: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  timesRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
