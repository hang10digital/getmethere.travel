import { Link, type Href } from 'expo-router';

import { CitySection } from '@/components/city-ui';
import { HotelTabs } from '@/components/hotel-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

const HOW_TOS: { href: Href; title: string; note: string }[] = [
  { href: '/rewards/learn/hotel-points', title: 'Getting more from hotel points', note: 'Free nights on longer stays, and where points go furthest.' },
  { href: '/rewards/learn/status', title: 'Status, and whether to chase it', note: 'Upgrades, late check-out, breakfast: what hotel status brings.' },
  { href: '/rewards/learn/worth', title: 'What points are worth', note: 'When a free night beats paying cash, and when it doesn’t.' },
  { href: '/rewards/learn/transfers', title: 'How transfer partners work', note: 'Moving card points into hotel programs, and when not to.' },
];

/** Explore → Hotels → Tips: short how-tos for staying better. Hotel programs live under Points, brands under Brands. */
export default function HotelTipsScreen() {
  usePageMeta({ title: 'Hotel tips', description: 'Short how-tos for staying better: hotel points, status, what points are worth and transfer partners.' });
  return (
    <Screen>
      <HotelTabs active="tips" intro="Short how-tos for staying better." />
      <CitySection title="How-tos">
        <Grid minWidth={240} max={4} rowGap={Spacing.three}>
          {HOW_TOS.map((g) => (
            <Link key={g.title} href={g.href}>
              <ThemedText>
                <ThemedText style={{ color: Accent }}>{g.title} →</ThemedText>
                {'\n'}
                <ThemedText type="small" themeColor="textSecondary">
                  {g.note}
                </ThemedText>
              </ThemedText>
            </Link>
          ))}
        </Grid>
      </CitySection>
    </Screen>
  );
}
