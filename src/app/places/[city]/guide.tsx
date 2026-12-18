import { Link, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { CityMissing, useCity } from '@/components/city-ui';
import { CardStats } from '@/components/card-stats';
import { GuideArticle, GuideEditor, GuideEnd, guideHeart, guideMeta, MoreGuides } from '@/components/guide-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { PhotoCredit } from '@/components/photo-credit';
import { cityHref, Photo } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { SaveToTripLink } from '@/components/trip-save';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityAreas } from '@/lib/areas';
import { useCityCover } from '@/lib/city-photos';
import { guideKey, plainText, useGuide } from '@/lib/guides';
import { articleLd, isoDay, usePageMeta } from '@/lib/page-meta';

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
  const pathname = usePathname();
  usePageMeta(guide ? { title: guide.title, description: guide.dek, image: cover?.url, jsonLd: articleLd({ title: guide.title, description: `${guide.dek} ${plainText(guide.body).slice(0, 200)}`, image: cover?.url, path: pathname, updated: isoDay(guide.updated) }) } : null);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const heart = guide ? guideHeart(guide, city.name, cover?.url) : null;

  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={city.key} url={cover?.url} icon="📍" height={340} alt={city.name} hero />
        <HeroTop links={[{ label: `← ${city.name}`, href: cityHref(city) }]}>
          <AdminEditButton label={guide ? 'Edit guide' : 'Write guide'} onPress={() => setEditing(true)} />
        </HeroTop>
        <View style={styles.heroText}>
          <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={2}>
            {city.name}
          </ThemedText>
        </View>
        <PhotoCredit credit={cover?.credit} link={cover?.link} />
      </View>
      <View style={styles.facts}>
        <ThemedText type="small" themeColor="textSecondary">
          City guide{city.country ? ` · ${city.country}` : ''}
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
          <GuideArticle guide={guide} city={city} areas={areas} />
          {heart ? <GuideEnd heart={heart} place={city.name} href={cityHref(city)} linkLabel={`Places, trips and tips in ${city.name}`} /> : null}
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
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two, marginTop: -Spacing.two },
});
