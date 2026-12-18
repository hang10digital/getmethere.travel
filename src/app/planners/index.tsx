import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilterRow, SearchBox } from '@/components/explore-ui';
import { HiddenUnlessPro, PlannerCard } from '@/components/planner-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, ErrorText, Grid, Screen } from '@/components/ui';
import { AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePageTitle } from '@/lib/nav-trail';
import { isPro, listPlanners, matchesPlanner, type PlannerCard as Planner, SPECIALTIES } from '@/lib/pro';
import { selectCurrentUser, useStore } from '@/lib/store';
import { usePageMeta } from '@/lib/page-meta';

/** The places planners list most often, for quick filter chips. */
function topDestinations(planners: Planner[], max = 12): string[] {
  const count = new Map<string, { name: string; n: number }>();
  for (const p of planners)
    for (const d of p.destinations) {
      const k = d.trim().toLowerCase();
      if (!k) continue;
      const c = count.get(k) ?? { name: d.trim(), n: 0 };
      c.n += 1;
      count.set(k, c);
    }
  return [...count.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, max).map((c) => c.name);
}

/** Find a travel planner (linked from Trips, the AI planner and planner pages): listed pro planners, searchable by place, specialty or language. */
export default function PlannersRoute() {
  return (
    <HiddenUnlessPro elsewhere="/">
      <PlannersScreen />
    </HiddenUnlessPro>
  );
}

function PlannersScreen() {
  usePageTitle('Find a travel planner');
  usePageMeta({ title: 'Find a travel planner', description: 'Find a professional travel planner to plan your trip, with their specialities, trips and reviews.' });
  const user = useStore(selectCurrentUser);
  const [planners, setPlanners] = useState<Planner[]>([]);
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const { loading, error } = useLoad(() => listPlanners().then(setPlanners), 'planners');
  const shown = planners.filter((p) => matchesPlanner(p, query, specialty) && (!place || p.destinations.some((d) => d.trim().toLowerCase() === place.toLowerCase())));
  // Only offer filters someone actually matches, so a chip never leads to an empty page.
  const specialties = SPECIALTIES.filter((s) => planners.some((p) => p.specialties.includes(s)));
  const places = topDestinations(planners);
  const pro = !!user && isPro(user.plan);

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Find a travel planner</ThemedText>
        <ThemedText themeColor="textSecondary">
          Independent travel advisors who plan trips on Getmethere. Tell one where you want to go and they&apos;ll plan it with you.
        </ThemedText>
      </View>
      <SearchBox value={query} onChange={setQuery} placeholder="Where do you want to go? Japan, safari, honeymoon, Spanish-speaking..." />
      {specialties.length ? (
        <FilterRow>
          <Chip label="Any trip" selected={!specialty} onPress={() => setSpecialty(null)} />
          {specialties.map((s) => (
            <Chip key={s} label={s} selected={specialty === s} onPress={() => setSpecialty(specialty === s ? null : s)} />
          ))}
        </FilterRow>
      ) : null}
      {places.length > 1 ? (
        <FilterRow>
          <Chip label="Anywhere" selected={!place} onPress={() => setPlace(null)} />
          {places.map((d) => (
            <Chip key={d} label={`📍 ${d}`} selected={place === d} onPress={() => setPlace(place === d ? null : d)} />
          ))}
        </FilterRow>
      ) : null}
      <ErrorText message={error} />
      {shown.length ? (
        <Grid minWidth={290} max={3}>
          {shown.map((p) => (
            <PlannerCard key={p.userId} planner={p} />
          ))}
        </Grid>
      ) : loading ? null : (
        <ThemedText themeColor="textSecondary">
          {planners.length ? 'No planners match that yet. Try another place or kind of trip.' : 'No planners are listed yet.'}
        </ThemedText>
      )}
      <View style={[styles.cta, { backgroundColor: AccentTint }]}>
        <ThemedText type="smallBold" style={{ color: '#0B5D52', fontSize: 17 }}>
          Are you a travel planner?
        </ThemedText>
        <ThemedText type="small" style={{ color: '#2d5a54' }}>
          {pro
            ? 'Add a cover photo, your headshot and client reviews to stand out here.'
            : 'Share branded trips with clients, collect their feedback, reuse templates, get trip requests and be listed here.'}
        </ThemedText>
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label={pro ? 'Edit my planner profile' : 'See pro planner tools'} onPress={() => router.push('/pro')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cta: { borderRadius: 18, padding: Spacing.four, gap: Spacing.two, marginTop: Spacing.three },
});
