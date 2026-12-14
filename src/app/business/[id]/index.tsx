import { Image } from 'expo-image';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { placeHrefFor, VerifiedTag } from '@/components/business-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Field, Grid, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  BUSINESS_LIMITS,
  BUSINESS_PRICE_LABEL,
  businessStats,
  cleanLink,
  requestUpgrade,
  updateBusiness,
  useBusinessLoad,
  useMyBusinesses,
  type Business,
} from '@/lib/business';
import { usePageTitle } from '@/lib/nav-trail';
import { pickAndUploadPhoto } from '@/lib/photos';
import { selectCurrentUser, useStore } from '@/lib/store';

/** An owner's page for one business: edit what travellers see, photos, the plan, and a peek at stats. */
export default function BusinessDashboard() {
  const { id, welcome } = useLocalSearchParams<{ id: string; welcome?: string }>();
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
  return <Dashboard key={b.id} business={b} welcome={welcome === '1'} />;
}

function Dashboard({ business: b, welcome }: { business: Business; welcome: boolean }) {
  const theme = useTheme();
  const views = useBusinessLoad(() => businessStats(b.id, 30), `stats30:${b.id}`);
  const pageHref = placeHrefFor({ city_key: b.city_key, slug: b.slug, name: b.name, category: b.category, subtype: b.subtype, location: b.location });

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <Link href="/business">
          <ThemedText type="small" themeColor="textSecondary">
            ← Your places
          </ThemedText>
        </Link>
        <View style={styles.head}>
          <ThemedText type="subtitle">{b.name}</ThemedText>
          <VerifiedTag />
        </View>
        <Row style={{ alignItems: 'center' }}>
          <Link href={pageHref}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              View your page →
            </ThemedText>
          </Link>
          <Link href={`/business/${b.id}/stats` as Href}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Stats →
            </ThemedText>
          </Link>
        </Row>
      </View>

      {welcome ? (
        <Card style={{ borderLeftWidth: 4, borderLeftColor: Accent }}>
          <ThemedText type="smallBold">You’re verified. Welcome!</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Add a few words and your best photos below. They show on your page straight away.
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

      <View style={styles.cols}>
        <View style={{ flex: 2, minWidth: 300, gap: Spacing.three }}>
          <Editor business={b} />
        </View>
        <View style={{ flex: 1, minWidth: 280, gap: Spacing.three }}>
          <Card style={styles.card}>
            <ThemedText type="small" themeColor="textSecondary">
              Last 30 days
            </ThemedText>
            <ThemedText style={styles.big}>{views.data?.totals.views?.toLocaleString() ?? '–'}</ThemedText>
            <ThemedText type="small">views of your page</ThemedText>
            <Link href={`/business/${b.id}/stats` as Href}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                {b.paid ? 'Saves, trip adds and taps →' : 'See saves, trip adds and taps with the Business plan →'}
              </ThemedText>
            </Link>
          </Card>
          <PlanCard business={b} />
          <ThemedText type="small" themeColor="textSecondary" style={{ borderTopWidth: 1, borderColor: theme.backgroundSelected, paddingTop: Spacing.two }}>
            Votes, saves and rankings on your page come from travellers. They can’t be edited or bought, on any plan.
          </ThemedText>
        </View>
      </View>
    </Screen>
  );
}

function Editor({ business: b }: { business: Business }) {
  const theme = useTheme();
  const [about, setAbout] = useState(b.about ?? '');
  const [website, setWebsite] = useState(b.website ?? '');
  const [phone, setPhone] = useState(b.phone ?? '');
  const [email, setEmail] = useState(b.contact_email ?? '');
  const [booking, setBooking] = useState(b.booking_url ?? '');
  const [photos, setPhotos] = useState<string[]>(b.photos ?? []);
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
      await updateBusiness(b.id, {
        about,
        website: cleanLink(website, 'Website'),
        phone,
        contact_email: contact,
        booking_url: cleanLink(booking, 'Booking link'),
        photos,
      });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const addPhoto = async () => {
    setError(null);
    try {
      const url = await pickAndUploadPhoto('places');
      if (url) setPhotos((p) => [...p, url].slice(0, BUSINESS_LIMITS.photos));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={styles.card}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        Your page
      </ThemedText>
      <Field
        label="About (shown as “From the owner”)"
        placeholder="What makes your place worth a visit, in your own words."
        value={about}
        onChangeText={setAbout}
        maxLength={BUSINESS_LIMITS.about}
        multiline
        numberOfLines={5}
      />
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">
          Photos <ThemedText type="small" themeColor="textSecondary">({photos.length}/{BUSINESS_LIMITS.photos}, the first leads your page)</ThemedText>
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
                        Make first
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <ThemedText type="small" style={styles.thumbBtn}>
                      Lead photo
                    </ThemedText>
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
                    onPress={addPhoto}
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
      <Grid minWidth={220} max={2} gap={Spacing.three} rowGap={Spacing.three}>
        <Field label="Website" placeholder="https://" value={website} onChangeText={setWebsite} maxLength={BUSINESS_LIMITS.url} autoCapitalize="none" />
        <Field label="Phone" value={phone} onChangeText={setPhone} maxLength={BUSINESS_LIMITS.phone} keyboardType="phone-pad" />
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
            ? 'Shows as a “Book with ' + b.name + '” button at the top of your page’s booking box.'
            : 'You can save it now. It shows on your page while you’re on the Business plan.'}
        </ThemedText>
      </View>
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save'} disabled={busy} onPress={save} />
        {saved ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Saved. It’s on your page now.
          </ThemedText>
        ) : null}
      </Row>
    </Card>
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
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  card: { gap: Spacing.two, padding: Spacing.four },
  big: { fontSize: 34, lineHeight: 40, fontWeight: '700' },
  thumbBox: { height: 100, borderRadius: 12, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  thumbActions: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', padding: 6, backgroundColor: 'rgba(0,0,0,0.45)' },
  thumbBtn: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  addPhoto: { borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
