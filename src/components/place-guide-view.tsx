import { Link, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import type { PlaceGuide } from '@/lib/place-guides';

import { AutoLinkScope, GlanceBox, Rich, sectionId } from './article-ui';
import { JumpMenu } from './jump-menu';
import { LearnBlockView } from './learn-ui';
import { heading, ThemedText } from './themed-text';

const fmtDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * A place's written guide (place-guides.ts) on its page: the blurb, the facts at a glance, each section
 * with its own h2, then every source and the day it was read.
 */
export function PlaceGuideView({ guide }: { guide: PlaceGuide }) {
  return (
    <AutoLinkScope>
      <JumpMenu />
      <View style={styles.wrap}>
        <Rich text={guide.blurb} />
        {guide.glance.length ? <GlanceBox facts={guide.glance} twoUp /> : null}
        {guide.sections.map((s) => (
          <View key={s.heading} nativeID={sectionId(s.heading)} style={styles.section} {...({ dataSet: { jump: s.heading } } as object)}>
            <ThemedText type="subtitle" style={styles.heading} {...heading(2)}>
              {s.heading}
            </ThemedText>
            {s.blocks.map((b, i) => (
              <LearnBlockView key={i} block={b} />
            ))}
          </View>
        ))}
        <View style={styles.sources}>
          <ThemedText type="smallBold">Sources</ThemedText>
          {guide.sources.map((s) => (
            <Link key={s.url} href={s.url as Href} target="_blank">
              <ThemedText type="small" style={{ color: Accent }}>
                {s.label} ↗
              </ThemedText>
            </Link>
          ))}
          <ThemedText type="small" themeColor="textSecondary">
            Every fact here was read on these pages on {fmtDay(guide.read)}. Hours and prices change, so check the official site before you go.
          </ThemedText>
        </View>
      </View>
    </AutoLinkScope>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  section: { gap: Spacing.two },
  heading: { fontSize: 20, lineHeight: 26, marginTop: Spacing.two },
  sources: { gap: 4, marginTop: Spacing.two },
});
