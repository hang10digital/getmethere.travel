import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { ExploreTabs } from '@/components/explore-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { HOWTO_GROUPS, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/** Discover → How-tos: our travel how-tos as photo cards, grouped by when you'd need them, then tools. */
export default function HowtoIndex() {
  usePageMeta({
    title: 'Travel how-tos',
    description: 'Short, visual guides to the travel questions everyone has: insurance, passports and entry permits, airport security, delays and lost bags, jet lag, phones, money and tipping abroad.',
  });
  return (
    <Screen>
      <ExploreTabs active="howtos" intro="Short, visual answers to the travel questions everyone has. Checked against official sources." />
      <View style={{ gap: Spacing.five }}>
        {HOWTO_GROUPS.map((grp) => (
          <CitySection key={grp.id} title={grp.title} note={grp.note}>
            <LearnTiles base="/how-to" guides={TRAVEL_HOWTOS.filter((h) => h.group === grp.id)} />
          </CitySection>
        ))}
        <CitySection title="Handy tools" note="Quick help while you plan.">
          <ToolCards
            items={[
              { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
              { href: '/documents', icon: 'lock', title: 'Travel documents', note: 'Passport expiry and traveller numbers, kept private.' },
              { href: '/rewards/learn', icon: 'wallet', title: 'Points how-tos', note: 'Getting more from points and miles.' },
            ]}
          />
        </CitySection>
      </View>
    </Screen>
  );
}
