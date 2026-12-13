import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { LEARN, learnById } from '@/lib/rewards-learn';

/** A short points how-to, with the other guides and where to go next at the end. */
export default function LearnScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = learnById(id);
  if (!g) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have that guide.</ThemedText>
        <Link href="/rewards">
          <ThemedText style={{ color: Accent }}>See all rewards guides →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← Rewards
        </ThemedText>
      </Link>
      <View style={{ gap: Spacing.one, maxWidth: 760 }}>
        <ThemedText type="title">{g.title}</ThemedText>
        <ThemedText themeColor="textSecondary">{g.blurb}</ThemedText>
      </View>
      {g.sections.map((s) => (
        <CitySection key={s.heading} title={s.heading}>
          <View style={{ gap: Spacing.three, maxWidth: 760 }}>
            {s.lines.map((l) => (
              <ThemedText key={l} style={{ fontSize: 17, lineHeight: 27 }}>
                {l}
              </ThemedText>
            ))}
          </View>
        </CitySection>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
        {g.next.map((n) => (
          <Link key={n.href} href={n.href as Href}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {n.label} →
            </ThemedText>
          </Link>
        ))}
      </View>
      <CitySection title="More guides">
        <View style={{ gap: Spacing.two }}>
          {LEARN.filter((o) => o.id !== g.id).map((o) => (
            <Link key={o.id} href={`/rewards/learn/${o.id}`}>
              <ThemedText>
                <ThemedText style={{ color: Accent }}>{o.title}</ThemedText>
                <ThemedText themeColor="textSecondary">{`  ${o.blurb}`}</ThemedText>
              </ThemedText>
            </Link>
          ))}
        </View>
      </CitySection>
    </Screen>
  );
}
