import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { LearnTiles } from '@/components/learn-tiles';
import { NewsTiles, newsCoverUrl } from '@/components/news-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { WhereCards } from '@/components/where-cards';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { NEWS, newsDate, newsPath } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { MONTHS, wherePath } from '@/lib/where-to-go';
import { learnCover } from '@/lib/rewards-learn';
import { HOWTO_GROUPS, howtoById, howtoPath, howtoTab, TRAVEL_HOWTOS, type HowtoGroup } from '@/lib/travel-howtos';

const SLIDE_COMPARE = 'airport-to-city';
const SLIDE_HOWTO = 'travel-insurance';
/** How many articles each group shows on Home; the tabs list them all. */
const PER_GROUP = 3;
const OLD_SHOW: Record<string, Href> = { howtos: '/resources/how-tos', compare: '/resources/compare', news: '/resources/news' };

/**
 * Discover → Resources → Home: a slider (the newest news post, a comparison, a how-to everyone needs),
 * the latest news, then a few of each kind of article with a link to its tab. Whatever the slider shows
 * is left out below (one photo, one place). Old ?show= links land on the matching tab.
 */
export default function ResourcesHome() {
  const params = useLocalSearchParams<{ show?: string }>();
  usePageMeta({
    title: 'Travel resources: how-tos, comparisons and news',
    description: 'Short, visual travel how-tos, side-by-side comparisons of airlines and travel services, and dated travel news, checked against official sources.',
  });
  const old = params.show ? OLD_SHOW[params.show] : undefined;
  if (old) return <Redirect href={old} />;

  const lead = NEWS[0];
  const compare = howtoById(SLIDE_COMPARE);
  const essential = howtoById(SLIDE_HOWTO);
  const skip = new Set([SLIDE_COMPARE, SLIDE_HOWTO]);
  const slides: Slide[] = [
    ...(lead ? [{ key: `news-${lead.id}`, kicker: `Travel news · ${newsDate(lead)}`, title: lead.title, sub: lead.summary, cta: 'Read more', href: newsPath(lead) as Href, photo: newsCoverUrl(lead, 1280) }] : []),
    ...(compare ? [{ key: `guide-${compare.id}`, kicker: 'New comparison', title: compare.title, sub: compare.blurb, cta: 'Read the comparison', href: howtoPath(compare) as Href, photo: learnCover(compare, 1280) }] : []),
    ...(essential ? [{ key: `guide-${essential.id}`, kicker: 'Before you go', title: essential.title, sub: essential.blurb, cta: 'Read the how-to', href: howtoPath(essential) as Href, photo: learnCover(essential, 1280) }] : []),
  ];
  const some = (group: HowtoGroup) => TRAVEL_HOWTOS.filter((h) => h.group === group && !skip.has(h.id)).slice(-PER_GROUP).reverse();
  const tabFor = (group: HowtoGroup): Href => howtoTab(group).href;

  const thisMonth = MONTHS[new Date().getMonth()];
  return (
    <Screen>
      <ResourcesTabs active="home" intro="How-tos, comparisons and travel news, checked against official sources." />
      <View style={{ gap: Spacing.five }}>
        <HomeSlider slides={slides} />
        <CitySection title={`Where to go in ${thisMonth.label}`} note={thisMonth.intro.split('.')[0] + '.'} more={{ href: wherePath(thisMonth) as Href, label: 'See all' }}>
          <WhereCards picks={thisMonth.picks.slice(0, 3)} />
        </CitySection>
        <CitySection title="Latest news" note="What changed for travellers recently." more={{ href: '/resources/news', label: 'All news' }}>
          <NewsTiles posts={NEWS.slice(1, 4)} />
        </CitySection>
        {(['compare', 'services', 'before', 'airport', 'planes', 'people', 'trip'] as HowtoGroup[]).map((id) => {
          const grp = HOWTO_GROUPS.find((g) => g.id === id)!;
          const n = TRAVEL_HOWTOS.filter((h) => h.group === id).length;
          return (
            <CitySection key={id} title={grp.title} note={grp.note} more={{ href: tabFor(id), label: `All ${n}` }}>
              <LearnTiles base="/how-to" guides={some(id)} />
            </CitySection>
          );
        })}
        <CitySection title="Handy tools" note="Live advisories, visas, delays and more." more={{ href: '/resources/tools', label: 'All tools' }}>
          <ToolCards
            items={[
              { href: '/resources/countries', icon: 'globe', title: 'Travel advisories and visas', note: 'Every country: advisory level, entry rules, plugs.' },
              { href: '/resources/tools/compensation', icon: 'banknote', title: 'Delay compensation checker', note: 'What you’re owed under EU261, UK and US rules.' },
              { href: '/resources/tools/airport-delays', icon: 'clock', title: 'US airport delays now', note: 'Live FAA ground stops and delays.' },
            ]}
          />
        </CitySection>
      </View>
    </Screen>
  );
}
