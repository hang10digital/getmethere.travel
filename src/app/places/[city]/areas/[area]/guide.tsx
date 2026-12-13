import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { AreaPhoto, areaHeart, areaHref, areasHref } from '@/components/area-ui';
import { CityMissing, useCity } from '@/components/city-ui';
import { GuideArticle, GuideEditor, MoreGuides } from '@/components/guide-ui';
import { cityHref } from '@/components/place-card';
import { SaveToTripLink } from '@/components/trip-save';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityAreas } from '@/lib/areas';
import { guideKey, plainText, useGuide } from '@/lib/guides';
import { usePageMeta } from '@/lib/page-meta';

/**
 * A neighbourhood's long-form guide, as its own article page (/places/<city>/areas/<area>/guide), so it
 * can be read, shared and found in search without crowding the area page, which keeps a short intro and
 * a link here.
 */
export default function AreaGuideScreen() {
  const { area: areaParam } = useLocalSearchParams<{ area: string }>();
  const { city, loading, error } = useCity();
  const admin = useAdmin();
  const areas = useCityAreas(city, { includeHidden: admin });
  const area = areas.find((a) => a.key === areaParam);
  const key = city && area ? guideKey(city.key, area.key) : undefined;
  const guide = useGuide(key, area?.name ?? '', { includeHidden: admin });
  const [editing, setEditing] = useState(false);
  usePageMeta(guide && city ? { title: guide.title, description: `${guide.dek} ${plainText(guide.body).slice(0, 200)}`, image: area?.photoUrl } : null);

  if (!city || !area) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
        {city && !area ? (
          <Link href={areasHref(city.key)}>
            <ThemedText style={{ color: Accent }}>See the neighbourhoods of {city.name}</ThemedText>
          </Link>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.top}>
        <ThemedText type="small" themeColor="textSecondary">
          <Link href={cityHref(city)}>
            <ThemedText type="small" themeColor="textSecondary">
              ← {city.name}
            </ThemedText>
          </Link>
          {'  ·  '}
          <Link href={areaHref(area)}>
            <ThemedText type="small" themeColor="textSecondary">
              {area.name}
            </ThemedText>
          </Link>
        </ThemedText>
        <AdminEditButton label={guide ? 'Edit guide' : 'Write guide'} onPress={() => setEditing(true)} />
      </View>

      <View>
        <AreaPhoto area={area} cityName={city.name} height={340} credit />
        <View style={styles.heroText}>
          <ThemedText style={styles.heroTitle} numberOfLines={2}>
            {area.name}
          </ThemedText>
        </View>
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        Neighbourhood guide · {city.name}
      </ThemedText>

      {guide?.hidden ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          Hidden: only admins see this guide.
        </ThemedText>
      ) : null}

      {guide ? (
        <>
          <GuideArticle guide={guide} city={city} areas={areas} ownArea={area.key} />
          <View style={styles.after}>
            <SaveToTripLink thing={areaHeart(area, city.name)} />
            <Link href={areaHref(area)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Places, trips and tips in {area.name} →
              </ThemedText>
            </Link>
          </View>
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          We haven&apos;t written a guide to {area.name} yet.{' '}
          <Link href={areaHref(area)}>
            <ThemedText style={{ color: Accent }}>See what travellers do there</ThemedText>
          </Link>
        </ThemedText>
      )}

      <MoreGuides city={city} areas={areas} skip={area.key} />

      {editing ? <GuideEditor guideKey={guideKey(city.key, area.key)} name={area.name} onClose={() => setEditing(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  after: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.four, maxWidth: 720 },
});
