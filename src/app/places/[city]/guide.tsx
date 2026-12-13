import { Link } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { CityMissing, useCity } from '@/components/city-ui';
import { GuideArticle, GuideEditor, MoreGuides } from '@/components/guide-ui';
import { cityHref, Photo } from '@/components/place-card';
import { SaveToTripLink } from '@/components/trip-save';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityAreas } from '@/lib/areas';
import { useCityCover } from '@/lib/city-photos';
import { guideKey, plainText, useGuide } from '@/lib/guides';
import { cityHeartKey } from '@/lib/hearts';
import { usePageMeta } from '@/lib/page-meta';

/**
 * A city's long-form guide as its own article page (/places/<city>/guide). The city page keeps the
 * short intro and a link here; the neighbourhood guides are linked at the bottom.
 */
export default function CityGuideScreen() {
  const { city, loading, error } = useCity();
  const admin = useAdmin();
  const areas = useCityAreas(city);
  const cover = useCityCover(city);
  const guide = useGuide(city ? guideKey(city.key) : undefined, city?.name ?? '', { includeHidden: admin });
  const [editing, setEditing] = useState(false);
  usePageMeta(guide ? { title: guide.title, description: `${guide.dek} ${plainText(guide.body).slice(0, 200)}`, image: cover?.url } : null);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.top}>
        <Link href={cityHref(city)}>
          <ThemedText type="small" themeColor="textSecondary">
            ← {city.name}
          </ThemedText>
        </Link>
        <AdminEditButton label={guide ? 'Edit guide' : 'Write guide'} onPress={() => setEditing(true)} />
      </View>

      <View>
        <Photo id={city.key} url={cover?.url} icon="📍" height={340} />
        <View style={styles.heroText}>
          <ThemedText style={styles.heroTitle} numberOfLines={2}>
            {city.name}
          </ThemedText>
        </View>
        {cover?.credit ? (
          <Pressable onPress={() => cover.link && Linking.openURL(cover.link)} disabled={!cover.link} style={styles.credit} accessibilityRole="link">
            <ThemedText style={styles.creditText} numberOfLines={1}>
              Photo: {cover.credit}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        City guide{city.country ? ` · ${city.country}` : ''}
      </ThemedText>

      {guide?.hidden ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          Hidden: only admins see this guide.
        </ThemedText>
      ) : null}

      {guide ? (
        <>
          <GuideArticle guide={guide} city={city} areas={areas} />
          <View style={styles.after}>
            <SaveToTripLink thing={{ kind: 'city', key: cityHeartKey(city.key), name: city.name, location: city.country, photoUrl: cover?.url }} />
            <Link href={cityHref(city)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Places, trips and tips in {city.name} →
              </ThemedText>
            </Link>
          </View>
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          We haven&apos;t written a guide to {city.name} yet.{' '}
          <Link href={cityHref(city)}>
            <ThemedText style={{ color: Accent }}>See what travellers do there</ThemedText>
          </Link>
        </ThemedText>
      )}

      <MoreGuides city={city} areas={areas} />

      {editing ? <GuideEditor guideKey={guideKey(city.key)} name={city.name} onClose={() => setEditing(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  credit: { position: 'absolute', right: 8, bottom: 6, maxWidth: '60%', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  creditText: { color: '#ffffff', fontSize: 10, lineHeight: 13, opacity: 0.9 },
  after: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.four, maxWidth: 720 },
});
