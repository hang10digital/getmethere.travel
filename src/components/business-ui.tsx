import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PlaceBusiness, PlaceEvent } from '@/lib/business';
import { citySlug } from '@/lib/discover';
import { selectCurrentUser, useStore } from '@/lib/store';

import { ThemedText } from './themed-text';

type Owned = Extract<PlaceBusiness, { id: string }>;

/** A place page's link for a place key, with what it needs to show even without a public trip. */
export function placeHrefFor(p: { key?: string; city_key?: string; slug?: string; name: string; category?: string | null; subtype?: string | null; location?: string | null }): Href {
  const key = p.key ?? `${p.city_key}/${p.slug}`;
  const i = key.indexOf('/');
  return {
    pathname: '/places/[city]/[place]',
    params: {
      city: citySlug(key.slice(0, i)),
      place: key.slice(i + 1),
      name: p.name,
      ...(p.category ? { cat: p.category } : {}),
      ...(p.subtype ? { sub: p.subtype } : {}),
      ...(p.location ? { where: p.location } : {}),
    },
  } as Href;
}

/** The claim link under a place page's photos: claim it, your claim is waiting, or manage it. */
export function ClaimLine({
  place,
  business,
}: {
  place: { placeKey: string; name: string; category: string; subtype?: string; location?: string };
  business: PlaceBusiness;
}) {
  const user = useStore(selectCurrentUser);
  if (business.id && business.mine) {
    return (
      <Link href={`/business/${business.id}` as Href}>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          🏷️ You run this page. Manage it →
        </ThemedText>
      </Link>
    );
  }
  if (business.id && business.claimed) return null;
  if (!business.id && business.pending) {
    return (
      <Link href="/business">
        <ThemedText type="small" themeColor="textSecondary">
          Your claim for this page is waiting. <ThemedText type="small" style={{ color: Accent }}>See it →</ThemedText>
        </ThemedText>
      </Link>
    );
  }
  const href = {
    pathname: '/business/claim',
    params: { place: place.placeKey, name: place.name, cat: place.category, ...(place.subtype ? { sub: place.subtype } : {}), ...(place.location ? { where: place.location } : {}) },
  } as Href;
  return (
    <Pressable onPress={() => router.push(user ? href : '/sign-in')} hitSlop={6} accessibilityRole="link">
      <ThemedText type="small" themeColor="textSecondary">
        Do you run {place.name}? <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>Claim this page for free →</ThemedText>
      </ThemedText>
    </Pressable>
  );
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** A business's logo in a rounded square (or nothing). */
export function BusinessLogo({ url, size = 40 }: { url?: string | null; size?: number }) {
  const theme = useTheme();
  if (!url) return null;
  return (
    <View style={[styles.logo, { width: size, height: size, borderRadius: size * 0.22, borderColor: theme.backgroundSelected, backgroundColor: '#fff' }]}>
      <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="contain" accessibilityLabel="Logo" />
    </View>
  );
}

/** "Ends 31 Jan" for an offer's last day. */
export const offerEnds = (until?: string | null) =>
  until ? `Ends ${new Date(`${until}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : null;

/** "From the owner": their own words, offer, highlights, hours and how to reach them, marked as verified. */
export function OwnerSection({ business, name, onTap }: { business: Owned; name: string; onTap?: (kind: PlaceEvent) => void }) {
  const theme = useTheme();
  const highlights = business.highlights ?? [];
  const hours = business.hours ?? [];
  if (!business.about && !business.contact_email && !business.offer && !highlights.length && !hours.length && !business.logo_url) return <VerifiedLine />;
  const today = (new Date().getDay() + 6) % 7;
  return (
    <View style={[styles.owner, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.ownerHead}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1 }}>
          <BusinessLogo url={business.logo_url} size={36} />
          <ThemedText type="smallBold">From the owner</ThemedText>
        </View>
        <VerifiedTag />
      </View>
      {business.offer ? (
        <View style={[styles.offer, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold">🎁 {business.offer}</ThemedText>
          {business.offer_until ? (
            <ThemedText type="small" themeColor="textSecondary">
              {offerEnds(business.offer_until)}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      {business.about ? <ThemedText>{business.about}</ThemedText> : null}
      {highlights.length ? (
        <View style={styles.chips}>
          {highlights.map((h) => (
            <View key={h} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small">✓ {h}</ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      {hours.length === 7 ? (
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold">Opening hours</ThemedText>
          {WEEKDAYS.map((d, i) => (
            <View key={d} style={styles.hoursRow}>
              <ThemedText type={i === today ? 'smallBold' : 'small'} themeColor={i === today ? undefined : 'textSecondary'}>
                {d}
              </ThemedText>
              <ThemedText type={i === today ? 'smallBold' : 'small'} themeColor={i === today ? undefined : 'textSecondary'}>
                {hours[i] || '–'}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      {business.contact_email ? (
        <Pressable
          onPress={() => {
            onTap?.('website_click');
            void Linking.openURL(`mailto:${business.contact_email}`);
          }}
          hitSlop={6}>
          <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
            ✉️ Email {name}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * How a claimed place shows to travellers, in small: cover with the Featured badge, logo, name, the owner's
 * words, offer and highlights. Used on the For businesses page and beside the owner's editor.
 */
export function OwnerPreview({
  name,
  photo,
  logo,
  about,
  offer,
  highlights,
  featured,
  bookDirect,
  note,
}: {
  name: string;
  photo?: string | null;
  logo?: string | null;
  about?: string | null;
  offer?: string | null;
  highlights?: string[];
  featured?: boolean;
  bookDirect?: boolean;
  note?: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.preview, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <View style={[styles.previewPhoto, { backgroundColor: theme.backgroundElement }]}>
        {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} /> : <ThemedText style={{ fontSize: 44 }}>📷</ThemedText>}
        {featured ? (
          <View style={styles.badgeAt}>
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>FEATURED</ThemedText>
            </View>
          </View>
        ) : null}
      </View>
      <View style={{ padding: Spacing.three, gap: Spacing.two }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <BusinessLogo url={logo} size={32} />
          <ThemedText type="smallBold" style={{ fontSize: 18, flexShrink: 1 }} numberOfLines={1}>
            {name}
          </ThemedText>
          <VerifiedTag />
        </View>
        {offer ? (
          <View style={[styles.offer, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" style={{ fontWeight: '600' }} numberOfLines={1}>
              🎁 {offer}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ letterSpacing: 1, fontSize: 11 }}>
          FROM THE OWNER
        </ThemedText>
        <ThemedText type="small" numberOfLines={3} themeColor={about ? undefined : 'textSecondary'}>
          {about || 'A few lines in your own words: what makes your place special, and who it’s for.'}
        </ThemedText>
        {highlights?.length ? (
          <View style={styles.chips}>
            {highlights.slice(0, 4).map((h) => (
              <View key={h} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ fontSize: 12 }}>
                  ✓ {h}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
        {bookDirect ? (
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
        ) : null}
      </View>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.previewNote}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

function VerifiedLine() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
      <VerifiedTag />
      <ThemedText type="small" themeColor="textSecondary">
        The owner runs this page.
      </ThemedText>
    </View>
  );
}

export function VerifiedTag() {
  return (
    <View style={[styles.tag, { borderColor: Accent }]} accessibilityLabel="Verified owner">
      <ThemedText style={[styles.tagText, { color: Accent }]}>✓ Verified owner</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  owner: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  ownerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  tag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 1, alignSelf: 'flex-start' },
  tagText: { fontSize: 11, lineHeight: 16, fontWeight: '600' },
  logo: { overflow: 'hidden', borderWidth: 1 },
  offer: { borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between', maxWidth: 320 },
  preview: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  previewPhoto: { height: 190, alignItems: 'center', justifyContent: 'center' },
  previewNote: { textAlign: 'center', paddingBottom: Spacing.three, fontSize: 12 },
  fakeBtn: { borderRadius: Radius.button, paddingVertical: 8, paddingHorizontal: Spacing.three },
  badgeAt: { position: 'absolute', top: Spacing.two, left: Spacing.two },
  badge: { backgroundColor: 'rgba(17,24,39,0.82)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { color: '#ffffff', fontSize: 10, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8 },
});
