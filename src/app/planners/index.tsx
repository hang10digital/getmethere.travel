import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PlannerCard } from '@/components/planner-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, ErrorText, Grid, Row, Screen } from '@/components/ui';
import { AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { usePageTitle } from '@/lib/nav-trail';
import { isPro, listPlanners, matchesPlanner, type PlannerCard as Planner, SPECIALTIES } from '@/lib/pro';
import { selectCurrentUser, useStore } from '@/lib/store';

/** Find a travel planner: pro planners who chose to be listed, searchable by destination or specialty. */
export default function PlannersScreen() {
  usePageTitle('Find a travel planner');
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const [planners, setPlanners] = useState<Planner[]>([]);
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState<string | null>(null);
  const { loading, error } = useLoad(() => listPlanners().then(setPlanners), 'planners');
  const shown = planners.filter((p) => matchesPlanner(p, query, specialty));
  // Only offer specialties someone actually has, so a chip never leads to an empty page.
  const offered = SPECIALTIES.filter((s) => planners.some((p) => p.specialties.includes(s)));

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Find a travel planner</ThemedText>
        <ThemedText themeColor="textSecondary">Independent travel advisors who plan trips on Getmethere. Get in touch with them directly.</ThemedText>
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Where do you want to go? Japan, safari, honeymoon..."
        placeholderTextColor={theme.textSecondary}
        style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}
      />
      {offered.length ? (
        <Row>
          <Chip label="All" selected={!specialty} onPress={() => setSpecialty(null)} />
          {offered.map((s) => (
            <Chip key={s} label={s} selected={specialty === s} onPress={() => setSpecialty(specialty === s ? null : s)} />
          ))}
        </Row>
      ) : null}
      <ErrorText message={error} />
      {shown.length ? (
        <Grid minWidth={300} max={3}>
          {shown.map((p) => (
            <PlannerCard key={p.userId} planner={p} />
          ))}
        </Grid>
      ) : loading ? null : (
        <ThemedText themeColor="textSecondary">
          {planners.length ? 'No planners match that yet. Try another place or specialty.' : 'No planners are listed yet.'}
        </ThemedText>
      )}
      <View style={[styles.cta, { backgroundColor: AccentTint }]}>
        <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
          Are you a travel planner?
        </ThemedText>
        <ThemedText type="small" style={{ color: '#2d5a54' }}>
          {user && isPro(user.plan)
            ? 'Edit your profile and choose whether you are listed here.'
            : 'Share branded trips with clients, collect their feedback, reuse templates and get listed here.'}
        </ThemedText>
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label={user && isPro(user.plan) ? 'Edit my planner profile' : 'See pro planner tools'} onPress={() => router.push('/pro')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 2, fontSize: 16 },
  cta: { borderRadius: 18, padding: Spacing.four, gap: Spacing.two, marginTop: Spacing.three },
});
