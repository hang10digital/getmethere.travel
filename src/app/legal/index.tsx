import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { DraftBanner, UpdatedLine } from '@/components/legal-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Card, Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useIsAdmin } from '@/lib/admin';
import { LEGAL_DOCS, LEGAL_DRAFT, OPEN_QUESTIONS } from '@/lib/legal-docs';
import { usePageMeta } from '@/lib/page-meta';
import { selectCurrentUser, useStore } from '@/lib/store';

/** Legal: every policy in one place (footer, sign-up page, Help & support link here). */
export default function LegalIndexScreen() {
  usePageMeta({ title: 'Legal and privacy', description: 'getmethere.travel privacy policy, terms of service, cookies, affiliate disclosure, AI and credits, payments and refunds, and community rules.' });
  const user = useStore(selectCurrentUser);
  const admin = useIsAdmin(user?.id);
  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText {...heading(1)} type="subtitle">Legal and privacy</ThemedText>
        <ThemedText themeColor="textSecondary">The rules for using getmethere, written to be read. Each page starts with the short version.</ThemedText>
        <UpdatedLine />
      </View>
      <DraftBanner />
      <Grid minWidth={300} max={3}>
        {LEGAL_DOCS.map((d) => (
          <Link key={d.id} href={`/legal/${d.id}` as Href} asChild>
            <Pressable style={{ flex: 1 }}>
              <Card style={styles.card}>
                <ThemedText type="smallBold">{d.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {d.summary}
                </ThemedText>
              </Card>
            </Pressable>
          </Link>
        ))}
      </Grid>
      {LEGAL_DRAFT && admin ? (
        <Card>
          <ThemedText type="smallBold">For the lawyer (only admins see this)</ThemedText>
          {OPEN_QUESTIONS.map((q) => (
            <ThemedText key={q} type="small" themeColor="textSecondary">
              • {q}
            </ThemedText>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one, minHeight: 96 },
});
