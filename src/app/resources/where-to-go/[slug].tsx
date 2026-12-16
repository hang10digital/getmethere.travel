import { Link, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Callout, ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { BackLink } from '@/components/hero-top';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Row, Screen } from '@/components/ui';
import { WhereCards } from '@/components/where-cards';
import { Accent, Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { COLLECTIONS, MONTHS, whereBySlug, wherePath } from '@/lib/where-to-go';

/** One "where to go" list: a month (with links to the months either side) or a collection, as city cards. */
export default function WhereList() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const w = whereBySlug(String(slug ?? ''));
  usePageMeta({ title: w?.title ?? 'Where to go', description: w?.intro ?? 'Where to travel, month by month.' });
  if (!w) {
    return (
      <Screen>
        <ResourcesTabs active="where" />
        <Link href="/resources/where-to-go">
          <ThemedText style={{ color: Accent }}>We don’t have that list. See all ideas →</ThemedText>
        </Link>
      </Screen>
    );
  }
  const prev = w.month ? MONTHS[(w.month + 10) % 12] : null;
  const next = w.month ? MONTHS[w.month % 12] : null;
  return (
    <Screen>
      <ResourcesTabs active="where" />
      <View style={{ gap: Spacing.four }}>
        <BackLink parent={{ label: 'Where to go', href: '/resources/where-to-go' }} title={w.title} />
        <View style={{ gap: Spacing.one, maxWidth: 820 }}>
          <ThemedText style={{ fontSize: 34, lineHeight: 40, fontWeight: '800' }}>{w.title}</ThemedText>
          <ThemedText themeColor="textSecondary">{w.intro}</ThemedText>
        </View>
        <WhereCards picks={w.picks} />
        <View style={{ maxWidth: 820, gap: Spacing.three }}>
          {w.tips.map((t) => (
            <Callout key={t} kind="tip" title="Good to know" text={t} />
          ))}
        </View>
        {prev && next ? (
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.three }}>
            <Link href={wherePath(prev) as never}>
              <ThemedText style={{ color: Accent, fontWeight: '600' }}>← {prev.label}</ThemedText>
            </Link>
            <Link href={wherePath(next) as never}>
              <ThemedText style={{ color: Accent, fontWeight: '600' }}>{next.label} →</ThemedText>
            </Link>
          </Row>
        ) : null}
        <CitySection title="More ideas">
          <ToolCards
            max={4}
            items={[
              { href: '/resources/where-to-go/long-weekends', icon: 'plane', title: 'Long weekends', note: 'A short flight from your airport.' },
              ...COLLECTIONS.filter((c) => c.slug !== w.slug).map((c) => ({ href: wherePath(c), icon: 'pin' as const, title: c.title, note: `${c.picks.length} places` })),
              ...(w.month ? [] : [{ href: wherePath(MONTHS[new Date().getMonth()]), icon: 'calendar' as const, title: MONTHS[new Date().getMonth()].title, note: 'Where’s good right now.' }]),
            ]}
          />
        </CitySection>
      </View>
    </Screen>
  );
}
