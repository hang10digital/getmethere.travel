import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { PlannerMark, Tags } from '@/components/planner-ui';
import { ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { Button, Card, Grid, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { formatRange } from '@/lib/dates';
import { usePageTitle } from '@/lib/nav-trail';
import { loadPlannerPage, type PlannerPage, websiteHref, websiteLabel } from '@/lib/pro';

/** A listed pro planner's page: who they are, what they plan, how to reach them, and sample trips. */
export default function PlannerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [page, setPage] = useState<PlannerPage | null>(null);
  const { loading, error } = useLoad(() => loadPlannerPage(id ?? '').then(setPage), id ?? '');
  usePageTitle(page ? page.businessName || page.name : undefined);
  if (loading) return null;
  if (!page)
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">{error ?? "This planner isn't listed right now."}</ThemedText>
        <Pressable onPress={() => router.push('/planners')}>
          <ThemedText style={{ color: Accent }}>See all travel planners</ThemedText>
        </Pressable>
      </Screen>
    );
  const email = page.contactEmail;
  return (
    <Screen>
      <Pressable onPress={() => router.push('/planners')} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent }}>
          ← All travel planners
        </ThemedText>
      </Pressable>
      <View style={styles.head}>
        <PlannerMark planner={page} size={88} />
        <View style={{ flex: 1, minWidth: 220, gap: Spacing.one }}>
          <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
            {page.businessName || page.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{[page.businessName ? page.name : '', page.basedIn].filter(Boolean).join(' · ')}</ThemedText>
          {page.tagline ? <ThemedText>{page.tagline}</ThemedText> : null}
        </View>
      </View>
      <View style={styles.columns}>
        <View style={styles.main}>
          {page.bio ? (
            <Card>
              <ThemedText type="smallBold">About</ThemedText>
              <ThemedText>{page.bio}</ThemedText>
            </Card>
          ) : null}
          {page.samples.length ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                Sample trips
              </ThemedText>
              <Grid minWidth={220} max={3}>
                {page.samples.map((t) => (
                  <Pressable key={t.id} onPress={() => router.push(`/trips/${t.id}`)} accessibilityRole="link">
                    <TripCover trip={{ id: t.id, coverUrl: t.coverUrl, coverEmoji: t.coverEmoji }} height={140} style={{ borderRadius: 14 }} />
                    <ThemedText type="smallBold" numberOfLines={2} style={{ marginTop: Spacing.one }}>
                      {t.title}
                    </ThemedText>
                    {t.startDate && t.endDate ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatRange(t.startDate, t.endDate)}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                ))}
              </Grid>
            </View>
          ) : null}
        </View>
        <View style={styles.side}>
          <Card>
            <ThemedText type="smallBold">Get in touch</ThemedText>
            {email ? (
              <Button label="Email" onPress={() => Linking.openURL(`mailto:${email}?subject=${encodeURIComponent('Planning a trip')}`)} />
            ) : null}
            <Row>
              {page.phone ? <Button label={page.phone} variant="secondary" onPress={() => Linking.openURL(`tel:${page.phone!.replace(/[^\d+]/g, '')}`)} /> : null}
              {page.website ? <Button label={websiteLabel(page.website)!} variant="secondary" onPress={() => Linking.openURL(websiteHref(page.website)!)} /> : null}
            </Row>
            {!email && !page.phone && !page.website ? (
              <ThemedText type="small" themeColor="textSecondary">
                No contact details yet.
              </ThemedText>
            ) : null}
          </Card>
          {page.specialties.length ? (
            <Card>
              <ThemedText type="smallBold">Specialties</ThemedText>
              <Tags items={page.specialties} />
            </Card>
          ) : null}
          {page.destinations.length ? (
            <Card>
              <ThemedText type="smallBold">Destinations</ThemedText>
              <Tags items={page.destinations} />
            </Card>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, flexWrap: 'wrap' },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexBasis: 420, gap: Spacing.four },
  side: { flexGrow: 2, flexBasis: 280, gap: Spacing.four },
});
