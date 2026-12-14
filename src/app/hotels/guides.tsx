import { Link, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { RewardsTile } from '@/components/award-ui';
import { CitySection } from '@/components/city-ui';
import { BrandTile } from '@/components/hotel-brand-tile';
import { HotelTabs } from '@/components/hotel-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useKnownCities } from '@/hooks/use-cities';
import { cityKeyOf, citySlug } from '@/lib/discover';
import { GUIDE_SEEDS } from '@/lib/guides-data';
import { hotelBrands } from '@/lib/hotel-brands';
import { townOf, useHomeCity } from '@/lib/hotel-search';
import { rewardsPrograms } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { statusIn } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

const HOW_TOS: { href: Href; title: string; note: string }[] = [
  { href: '/rewards/learn/hotel-points', title: 'Getting more from hotel points', note: 'Free nights on longer stays, and where points go furthest.' },
  { href: '/rewards/learn/status', title: 'Status, and whether to chase it', note: 'Upgrades, late check-out, breakfast: what hotel status brings.' },
  { href: '/rewards/learn/worth', title: 'What points are worth', note: 'When a free night beats paying cash, and when it doesn’t.' },
  { href: '/rewards/learn/transfers', title: 'How transfer partners work', note: 'Moving card points into hotel programs, and when not to.' },
];

/**
 * Explore → Hotels → Guides: where to stay in the traveller's home city (its hotels, neighbourhoods and
 * guide), the hotel groups and their brands (yours first), the hotel programs, and how-tos.
 * The full lists stay at /hotel-brands and /rewards.
 */
export default function HotelGuidesScreen() {
  usePageMeta({ title: 'Hotel guides', description: 'Guides to hotel groups, brands and hotel points programs.' });
  const home = useHomeCity();
  const wallet = useStore(selectMyWallet);
  const key = cityKeyOf(home) ?? '';
  const known = useKnownCities(key ? [key] : []);
  const town = townOf(home);
  const slug = citySlug(key);
  const brands = hotelBrands()
    .filter((b) => !!b.program)
    .sort((x, y) => Number(!!(wallet && y.programInfo && statusIn(wallet, y.programInfo.id))) - Number(!!(wallet && x.programInfo && statusIn(wallet, x.programInfo.id))))
    .slice(0, 8);
  const homeLinks: { href: Href; title: string; note: string }[] =
    home && known.has(key)
      ? [
          { href: `/places/${slug}/stays`, title: `Every hotel in ${town}`, note: 'Where travellers stayed, on a map, with filters for brand, style and price.' },
          { href: `/places/${slug}/areas`, title: `${town} neighbourhoods`, note: 'Which part of town suits you, before you pick a hotel.' },
          ...(GUIDE_SEEDS[key] ? [{ href: `/places/${slug}/guide` as Href, title: `${town} guide`, note: 'Our long read on the city: where to go, eat and stay.' }] : []),
          { href: { pathname: '/hotels/search', params: { where: home } }, title: `Hotel prices in ${town}`, note: 'Every hotel with prices for your dates.' },
        ]
      : [];

  return (
    <Screen>
      <HotelTabs active="guides" intro="Hotel groups and their brands, the programs behind them, and short how-tos for staying better." />

      {homeLinks.length ? (
        <CitySection title={`Where to stay in ${town}`}>
          <Grid minWidth={240} max={4} rowGap={Spacing.three}>
            {homeLinks.map((g) => (
              <GuideLink key={g.title} {...g} />
            ))}
          </Grid>
        </CitySection>
      ) : null}

      <CitySection title="Hotel brands" note="The big groups: their brands, loyalty programs and the hotels travellers stayed at." more={{ href: '/hotel-brands', label: 'All hotel brands' }}>
        <Grid minWidth={240} max={4}>
          {brands.map((b) => (
            <BrandTile key={b.id} b={b} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Hotel programs" note="How each program earns, what a free night costs, and what status gets you." more={{ href: '/rewards', label: 'All rewards programs' }}>
        <Grid minWidth={240} max={3}>
          {rewardsPrograms('hotel').map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="How-tos">
        <Grid minWidth={240} max={4} rowGap={Spacing.three}>
          {HOW_TOS.map((g) => (
            <GuideLink key={g.title} {...g} />
          ))}
        </Grid>
      </CitySection>
      <View style={styles.end} />
    </Screen>
  );
}

function GuideLink({ href, title, note }: { href: Href; title: string; note: string }) {
  return (
    <Link href={href}>
      <ThemedText>
        <ThemedText style={{ color: Accent }}>{title} →</ThemedText>
        {'\n'}
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      </ThemedText>
    </Link>
  );
}

const styles = StyleSheet.create({ end: { height: Spacing.two } });
