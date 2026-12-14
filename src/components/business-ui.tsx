import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { featuredPlaces, logPlaceEvent, type FeaturedPlace, type PlaceBusiness, type PlaceEvent } from '@/lib/business';
import { citySlug } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { selectCurrentUser, useStore } from '@/lib/store';
import { isListedPlace } from '@/lib/travel-place';

import { Photo, standInFor } from './place-card';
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

/** A small "Featured" label, the same everywhere a paid spot shows. */
export function FeaturedTag({ onPhoto }: { onPhoto?: boolean }) {
  return (
    <View style={[styles.featured, onPhoto && styles.featuredOnPhoto]}>
      <ThemedText style={styles.featuredText}>FEATURED</ThemedText>
    </View>
  );
}

const SECTION_NOUN: Record<FeaturedPlace['section'], string> = { stay: 'hotels', eat: 'places to eat and drink', do: 'places to visit' };

/**
 * One Featured business for a city section, below its list, so the list's own order never changes.
 * Picked at random among every paying business in that section (a new pick each visit). Nothing shows
 * when no business is paying. `exclude` skips places already shown on screen.
 */
export function FeaturedSpot({ city, section, exclude }: { city: string; section: FeaturedPlace['section']; exclude?: string[] }) {
  const theme = useTheme();
  const [pick, setPick] = useState<FeaturedPlace | null>(null);
  const skip = (exclude ?? []).join('|');
  useEffect(() => {
    let live = true;
    void featuredPlaces(city).then((all) => {
      if (!live) return;
      const shown = new Set(skip ? skip.split('|') : []);
      const pool = all.filter((f) => f.section === section && !shown.has(f.key) && isListedPlace(f.key, f.name));
      setPick(pool.length ? pool[Math.floor(Math.random() * pool.length)] : null);
    });
    return () => {
      live = false;
    };
  }, [city, section, skip]);
  useEffect(() => {
    if (pick) logPlaceEvent(pick.key, 'featured_view');
  }, [pick]);
  if (!pick) return null;
  const type = subtypeOf(pick.category, pick.subtype ?? 'other');
  return (
    <Pressable
      onPress={() => {
        logPlaceEvent(pick.key, 'featured_click');
        router.push(placeHrefFor(pick));
      }}
      accessibilityRole="link"
      accessibilityLabel={`Featured: ${pick.name}`}
      style={({ pressed }) => [styles.spot, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }, pressed && { opacity: 0.85 }]}>
      <View style={styles.spotPhoto}>
        {pick.photo_url ? (
          <Image source={{ uri: pick.photo_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} />
        ) : (
          <Photo id={pick.key} icon={type.icon} height={110} standIn={standInFor(pick.category, pick.subtype ?? 'other', pick.name)} />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <FeaturedTag />
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[type.label, pick.location?.split(',')[0]].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
          {pick.name}
        </ThemedText>
        {pick.about ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {pick.about}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
          Featured {SECTION_NOUN[pick.section]} take turns here at random. It never changes votes or rankings.{' '}
          <Link href="/business">
            <ThemedText type="small" style={{ fontSize: 11, color: Accent }}>
              For businesses
            </ThemedText>
          </Link>
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  owner: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  ownerHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  tag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 1, alignSelf: 'flex-start' },
  tagText: { fontSize: 11, lineHeight: 16, fontWeight: '600' },
  featured: { backgroundColor: '#1f2937', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  featuredOnPhoto: { position: 'absolute', top: Spacing.two, left: Spacing.two },
  featuredText: { color: '#ffffff', fontSize: 10, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8 },
  spot: { flexDirection: 'row', gap: Spacing.three, borderWidth: 1, borderRadius: 18, padding: Spacing.two, alignItems: 'center' },
  spotPhoto: { width: 150, height: 110, borderRadius: 12, overflow: 'hidden' },
});
