import { Link, router, type Href } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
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

/** "From the owner": their own words and how to reach them, marked as verified. */
export function OwnerSection({ business, name, onTap }: { business: Owned; name: string; onTap?: (kind: PlaceEvent) => void }) {
  const theme = useTheme();
  if (!business.about && !business.contact_email) return <VerifiedLine />;
  return (
    <View style={[styles.owner, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.ownerHead}>
        <ThemedText type="smallBold">From the owner</ThemedText>
        <VerifiedTag />
      </View>
      {business.about ? <ThemedText>{business.about}</ThemedText> : null}
      {business.contact_email ? (
        <Pressable
          onPress={() => {
            onTap?.('website_click');
            void Linking.openURL(`mailto:${business.contact_email}`);
          }}
          hitSlop={6}>
          <ThemedText type="small" style={{ color: Accent }}>
            ✉️ Email {name}
          </ThemedText>
        </Pressable>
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
});
