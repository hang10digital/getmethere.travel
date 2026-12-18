import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArticleList, articlesIn, ContactBand, helpGroup } from '@/components/help-centre';
import { BackLink } from '@/components/hero-top';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { APP_HELP, syncProHelp, helpTopicPath, planGateLabel, planLine } from '@/lib/app-help';
import { useProVisible } from '@/lib/site-settings';
import { usePageMeta } from '@/lib/page-meta';
import { selectCurrentUser, useStore } from '@/lib/store';

/**
 * One help article (a line of the app help map): the question, how it works, where to find it on screen, which
 * plans have it, a button to the page, more in the same topic, and the way to contact support.
 */
export default function HelpArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const proOn = useProVisible();
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const wide = useWindowDimensions().width >= 900;
  syncProHelp(proOn);
  const help = APP_HELP.find((h) => h.id === id);
  usePageMeta(help ? { title: `${help.ask} · Help & support`, description: help.how } : null);
  if (!help) return <Redirect href="/support" />;

  const g = helpGroup(help.group);
  const topic = g.label.replace(/^✨ /, '');
  const related = articlesIn(help.group).filter((h) => h.id !== help.id);
  const gate = planGateLabel(help.plans);
  const plan = !gate ? '' : user ? planLine(help, user.plan) : `Comes with ${gate}.`;
  const steps = help.where.split(/\s+→\s+/);

  const article = (
    <View style={{ gap: Spacing.four }}>
      <ThemedText {...heading(1)} type="subtitle">{help.ask}</ThemedText>
      <ThemedText style={{ fontSize: 18, lineHeight: 28 }}>{help.how}</ThemedText>

      <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold">Where to find it</ThemedText>
        <View style={styles.steps}>
          {steps.map((s, i) => (
            <View key={i} style={styles.stepRow}>
              <ThemedText type="smallBold" style={[styles.stepNum, { borderColor: theme.textSecondary + '55' }]}>
                {i + 1}
              </ThemedText>
              <ThemedText style={{ flex: 1 }}>{s}</ThemedText>
            </View>
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {plan || 'Every plan, including Free.'}
        </ThemedText>
      </View>

      <Button label="Take me there" onPress={() => router.push(help.path as Href)} style={{ alignSelf: 'flex-start' }} />
    </View>
  );

  const more = related.length ? (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        More in {topic}
      </ThemedText>
      <ArticleList items={related.slice(0, 6)} />
      {related.length > 6 ? (
        <Button label={`All ${related.length + 1} articles`} variant="tertiary" onPress={() => router.push(helpTopicPath(help.group) as Href)} style={{ alignSelf: 'flex-start' }} />
      ) : null}
    </View>
  ) : null;

  return (
    <Screen>
      <BackLink parent={{ label: topic, href: helpTopicPath(help.group) as Href }} title={help.ask} />
      {wide ? (
        <View style={styles.cols}>
          <View style={{ flex: 3, minWidth: 0 }}>{article}</View>
          <View style={{ flex: 2, minWidth: 0 }}>{more}</View>
        </View>
      ) : (
        <>
          {article}
          {more}
        </>
      )}
      <ContactBand title="Didn’t answer your question?" about={help.title} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  steps: { gap: Spacing.two },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  stepNum: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, textAlign: 'center', lineHeight: 24, fontSize: 13 },
  cols: { flexDirection: 'row', gap: Spacing.six, alignItems: 'flex-start' },
});
