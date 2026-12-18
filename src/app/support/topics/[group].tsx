import { Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ArticleList, articlesIn, ContactBand, TopicCards, TopicIcon } from '@/components/help-centre';
import { BackLink } from '@/components/hero-top';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { HELP_GROUPS, type HelpGroup } from '@/lib/app-help';
import { usePageMeta } from '@/lib/page-meta';

/** One help topic: every article in it, then the other topics and the way to contact support. */
export default function HelpTopicScreen() {
  const { group } = useLocalSearchParams<{ group: string }>();
  const g = HELP_GROUPS.find((x) => x.id === group);
  const label = g?.label.replace(/^✨ /, '');
  usePageMeta(g ? { title: `${label} · Help & support`, description: g.note } : null);
  if (!g) return <Redirect href="/support" />;
  const items = articlesIn(g.id as HelpGroup);

  return (
    <Screen>
      <BackLink parent={{ label: 'Help & support', href: '/support' }} title={label} />
      <View style={styles.head}>
        <TopicIcon group={g.id} size={22} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText {...heading(1)} type="subtitle">{label}</ThemedText>
          <ThemedText themeColor="textSecondary">
            {g.note} {items.length} articles.
          </ThemedText>
        </View>
      </View>
      <ArticleList items={items} preview />
      <ContactBand />
      <View style={{ gap: Spacing.three }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          Other topics
        </ThemedText>
        <TopicCards skip={g.id} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
