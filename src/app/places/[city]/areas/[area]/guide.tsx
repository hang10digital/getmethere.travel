import { Link, useLocalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { AreaPhoto, areaHref, areasHref } from '@/components/area-ui';
import { CardStats } from '@/components/card-stats';
import { HeroTop, heroUp } from '@/components/hero-top';
import { CityMissing, useCity } from '@/components/city-ui';
import { GuideArticle, GuideEditor, GuideEnd, guideHeart, guideMeta, MoreGuides } from '@/components/guide-ui';
import { cityHref } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { SaveToTripLink } from '@/components/trip-save';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityAreas } from '@/lib/areas';
import { guideKey, plainText, useGuide } from '@/lib/guides';
import { articleLd, isoDay, usePageMeta } from '@/lib/page-meta';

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
  const pathname = usePathname();
  usePageMeta(guide && city ? { title: guide.title, description: guide.dek, image: area?.photoUrl, jsonLd: articleLd({ title: guide.title, description: `${guide.dek} ${plainText(guide.body).slice(0, 200)}`, image: area?.photoUrl, path: pathname, updated: isoDay(guide.updated) }) } : null);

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

  const heart = guide ? guideHeart(guide, city.name, area.photoUrl) : null;

  return (
    <Screen>
      <View style={heroUp}>
        <AreaPhoto area={area} cityName={city.name} height={340} credit />
        <HeroTop links={[{ label: `← ${area.name}`, href: areaHref(area) }, { label: city.name, href: cityHref(city) }]}>
          <AdminEditButton label={guide ? 'Edit guide' : 'Write guide'} onPress={() => setEditing(true)} />
        </HeroTop>
        <View style={styles.heroText}>
          <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={2}>
            {area.name}
          </ThemedText>
        </View>
      </View>
      <View style={styles.facts}>
        <ThemedText type="small" themeColor="textSecondary">
          Neighbourhood guide · {city.name}
          {guide ? ` · ${guideMeta(guide)}` : ''}
        </ThemedText>
        {heart ? (
          <View style={styles.actions}>
            <CardStats stats={undefined} save={heart} votable={false} />
            <SaveToTripLink thing={heart} label="Add to trip" quiet />
          </View>
        ) : null}
      </View>

      {guide?.hidden ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          Hidden: only admins see this guide.
        </ThemedText>
      ) : null}

      {guide ? (
        <>
          <GuideArticle guide={guide} city={city} areas={areas} ownArea={area.key} />
          {heart ? <GuideEnd heart={heart} place={area.name} href={areaHref(area)} linkLabel={`Places, trips and tips in ${area.name}`} /> : null}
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
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two, marginTop: -Spacing.two },
});
