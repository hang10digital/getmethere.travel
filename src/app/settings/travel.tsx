import { Link, Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FamilyEditor } from '@/components/family-editor';
import { LanguagesField, LicenceField, NationalityField } from '@/components/nationality-field';
import { SettingsCard, SettingsShell } from '@/components/settings-shell';
import { ThemedText } from '@/components/themed-text';
import { TravelDocsPanel } from '@/components/travel-docs-panel';
import { Accent, Spacing } from '@/constants/theme';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

/**
 * Settings → Travel info: everything private about you that trips use. Nationality, licence and languages
 * (visa, driving permit and language notices), your family (kids, grown-ups not on Getmethere, pets) and your
 * travel documents. None of it shows on your profile. Replaces the old /family and /documents pages.
 */
export default function TravelInfoScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <SettingsShell tab="travel" intro="Private details your trips use for visa warnings, family plans and check-in. Never on your profile.">
      <View style={styles.columns}>
        <View style={styles.main}>
          <AboutYouCard />
        </View>
        <View style={styles.side}>
          <FamilyCard user={user} />
        </View>
      </View>
      <TravelDocsPanel />
    </SettingsShell>
  );
}

/** Your citizenship, licence country and languages: private, for visa, driving and language notices (free). */
function AboutYouCard() {
  return (
    <SettingsCard
      title="About you, privately"
      aside="Only you"
      hint="We use these to warn you about visas, entry permits and driving permits on trips abroad, and so Ask AI can tailor its answers.">
      <Label title="Nationality" hint="The countries you're a citizen of. Dual citizen? Add both and we'll show the easiest way in." />
      <NationalityField />
      <Label title="Driving licence from" hint="So we can tell you when a trip with a rental car needs an International Driving Permit." />
      <LicenceField />
      <Label title="Languages you speak" hint="Trip pages say when you won't share a language, and Ask AI suggests phrases and English-friendly options." />
      <LanguagesField />
      <Link href="/resources/tools/visa">
        <ThemedText type="small" style={{ color: Accent }}>
          Visa checker →
        </ThemedText>
      </Link>
    </SettingsCard>
  );
}

function FamilyCard({ user }: { user: User }) {
  return (
    <SettingsCard
      title="Your family"
      aside="Only you"
      hint="Kids, a partner or grandparent who isn't on Getmethere, and pets. Add them once, then bring them on any trip in one tap from Who's going. People on a trip see the first names and pictures of the family on that trip.">
      <FamilyEditor userId={user.id} />
    </SettingsCard>
  );
}

function Label({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {hint}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 1, flexShrink: 1, flexBasis: 420, minWidth: 280 },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: 360, minWidth: 280 },
});
