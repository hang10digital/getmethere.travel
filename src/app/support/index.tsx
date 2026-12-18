import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArticleList, ContactBand, HelpSearch, TopicCards, YourRequests } from '@/components/help-centre';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { APP_HELP, syncProHelp, POPULAR_HELP, type AppHelp } from '@/lib/app-help';
import { useProVisible } from '@/lib/site-settings';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * Help & support home (the Help centre): search every help article, browse them by topic, popular questions, and
 * a clear way to a person (Contact support → /support/contact). Signed-in people also see their latest requests.
 */
export default function HelpCentreScreen() {
  usePageMeta({ title: 'Help & support', description: 'How getmethere works: help articles on planning trips, travelling together, AI, points, alerts and your account, or contact a real person.' });
  const user = useStore(selectCurrentUser);
  const proOn = useProVisible();
  const authReady = useStore(selectAuthReady);
  const wide = useWindowDimensions().width >= 760;
  const [requests, setRequests] = useState(0);
  if (!authReady) return null;

  syncProHelp(proOn);
  const popular = POPULAR_HELP.map((id) => APP_HELP.find((h) => h.id === id)).filter((h): h is AppHelp => !!h);
  const half = Math.ceil(popular.length / 2);

  return (
    <Screen>
      <View style={[styles.head, wide && styles.headWide]}>
        <View style={{ flex: 1, gap: Spacing.one }}>
          <ThemedText {...heading(1)} type="subtitle">Help & support</ThemedText>
          <ThemedText themeColor="textSecondary">Find out how things work, or get in touch with a real person.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Privacy, terms, refunds and community rules are on our{' '}
            <Link href="/legal" style={{ color: Accent }}>
              Legal and privacy
            </Link>{' '}
            pages.
          </ThemedText>
        </View>
        <Button label="Contact support" onPress={() => router.push('/support/contact')} style={!wide && { alignSelf: 'flex-start' }} />
      </View>

      <HelpSearch signedIn={!!user}>
        <View style={{ gap: Spacing.five }}>
          {user ? (
            <View style={[styles.requests, { display: requests ? 'flex' : 'none' }]}>
              <View style={styles.sectionHead}>
                <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                  Your requests
                </ThemedText>
                <Link href="/support/contact">
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    {requests > 3 ? `All ${requests} →` : 'Send another →'}
                  </ThemedText>
                </Link>
              </View>
              <YourRequests userId={user.id} max={3} onCount={setRequests} />
            </View>
          ) : null}

          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              Popular questions
            </ThemedText>
            {wide ? (
              <View style={styles.twoCols}>
                <View style={{ flex: 1 }}>
                  <ArticleList items={popular.slice(0, half)} />
                </View>
                <View style={{ flex: 1 }}>
                  <ArticleList items={popular.slice(half)} />
                </View>
              </View>
            ) : (
              <ArticleList items={popular} />
            )}
          </View>

          <View style={{ gap: Spacing.three }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              Browse by topic
            </ThemedText>
            <TopicCards />
          </View>

          <ContactBand title="Can’t find what you need?" />
        </View>
      </HelpSearch>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: Spacing.three },
  headWide: { flexDirection: 'row', alignItems: 'flex-end' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.three },
  twoCols: { flexDirection: 'row', gap: Spacing.five },
  requests: { gap: Spacing.one },
});
