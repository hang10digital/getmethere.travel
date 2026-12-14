import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { placeHrefFor } from '@/components/business-ui';
import { SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { usePageTitle } from '@/lib/nav-trail';
import { searchCatalog, type CatalogPlace } from '@/lib/api';
import { BUSINESS_PRICE_LABEL, useMyBusinesses, type Business, type Claim } from '@/lib/business';
import { subtypeOf } from '@/lib/item-types';
import { selectCurrentUser, useStore } from '@/lib/store';

const FREE = [
  'Claim your place’s page and get the ✓ Verified owner mark',
  'Your own description, shown as “From the owner”',
  'Up to 8 of your own photos at the top of the page',
  'Your phone, website and email',
  'How many people viewed your page this month',
];
const PAID = [
  'Everything in Free',
  'A “Book direct” button to your own booking page',
  'A stats page: views, saves, trip adds and link taps, day by day',
  'Featured spots: your place takes turns at random in your city’s sections, clearly labelled',
];

/** For businesses: what claiming gets you, the yearly plan, your places and claims, and finding yours to claim. */
export default function BusinessHome() {
  usePageTitle('For businesses');
  const user = useStore(selectCurrentUser);
  const mine = useMyBusinesses(user?.id);
  const businesses = mine.data?.businesses ?? [];
  const claims = mine.data?.claims ?? [];

  return (
    <Screen>
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          FOR BUSINESSES
        </ThemedText>
        <ThemedText type="title" style={styles.title}>
          Run a hotel, restaurant or place to visit?
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ maxWidth: 720 }}>
          Travellers already plan trips around your place on getmethere. Claim its page for free to tell them about it in your own
          words. Votes, saves and rankings come from travellers only and are never for sale, on any plan.
        </ThemedText>
      </View>

      {user && (businesses.length > 0 || claims.length > 0) ? (
        <View style={{ gap: Spacing.three }}>
          <ThemedText type="subtitle" style={styles.h2}>
            Your places
          </ThemedText>
          <ErrorText message={mine.error} />
          <Grid minWidth={300} max={3} rowGap={Spacing.three}>
            {[...businesses.map((b) => <BusinessCard key={b.id} business={b} />), ...claims.map((c) => <ClaimCard key={c.id} claim={c} />)]}
          </Grid>
        </View>
      ) : null}

      <FindYourPlace />

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={styles.h2}>
          Plans
        </ThemedText>
        <Grid minWidth={300} max={2} rowGap={Spacing.three}>
          <Card style={styles.plan}>
            <ThemedText type="smallBold" style={{ fontSize: 18 }}>
              Free
            </ThemedText>
            <ThemedText type="subtitle">$0</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              forever, for every place
            </ThemedText>
            {FREE.map((f) => (
              <ThemedText key={f} type="small">
                • {f}
              </ThemedText>
            ))}
          </Card>
          <Card style={styles.plan}>
            <ThemedText type="smallBold" style={{ fontSize: 18 }}>
              Business
            </ThemedText>
            <ThemedText type="subtitle">{BUSINESS_PRICE_LABEL.replace('/year', '')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              per year, per place · opening soon
            </ThemedText>
            {PAID.map((f) => (
              <ThemedText key={f} type="small">
                • {f}
              </ThemedText>
            ))}
          </Card>
        </Grid>
        <ThemedText type="small" themeColor="textSecondary" style={{ maxWidth: 720 }}>
          How Featured works: every paying business in a city section goes into the same hat, and one is drawn at random each time
          someone opens the page. There’s no bidding and no paying more to show more. Featured cards sit below the list, so the list’s
          own order never changes.
        </ThemedText>
      </View>
    </Screen>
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
      <ThemedText type="subtitle" style={styles.h2}>
        Find your place
      </ThemedText>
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
  kicker: { letterSpacing: 1.2, fontSize: 12 },
  title: { fontSize: 34, lineHeight: 40 },
  h2: { fontSize: 22 },
  plan: { gap: Spacing.two, padding: Spacing.four },
  result: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
});
