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
import { freshNews, mixSlides, turn } from '@/lib/slide-rules';
import { HOWTO_GROUPS, howtoPath, howtoTab, TRAVEL_HOWTOS, type HowtoGroup } from '@/lib/travel-howtos';

/** How many articles each group shows on Home; the tabs list them all. */
const PER_GROUP = 3;
const OLD_SHOW: Record<string, Href> = { howtos: '/resources/how-tos', compare: '/resources/compare', news: '/resources/news' };

/**
 * Discover → Resources → Home: a slider that refreshes itself daily (slide-rules.ts): the newest news
 * post while it's recent, a comparison, a before-you-go how-to and one more how-to taking turns; the latest news, then a few of each kind of article with a link to its tab. Whatever the slider shows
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

  const newsSlid = freshNews(NEWS, 30).slice(0, 1);
  const lead = newsSlid[0];
  const compare = turn(TRAVEL_HOWTOS.filter((h) => h.group === 'compare'), 1, 2)[0];
  const essential = turn(TRAVEL_HOWTOS.filter((h) => h.group === 'before'), 1, 5)[0];
  const another = turn(TRAVEL_HOWTOS.filter((h) => h.group === 'airport' || h.group === 'services' || h.group === 'trip'), 1, 9)[0];
  const skip = new Set([compare?.id, essential?.id, another?.id].filter((x): x is string => !!x));
  const howtoSlide = (h: (typeof TRAVEL_HOWTOS)[number], kicker: string, cta: string): Slide => ({ key: `guide-${h.id}`, kicker, title: h.title, sub: h.blurb, cta, href: howtoPath(h) as Href, photo: learnCover(h, 1280) });
  const slides: Slide[] = mixSlides([
    lead ? [{ key: `news-${lead.id}`, kicker: `Travel news · ${newsDate(lead)}`, title: lead.title, sub: lead.summary, cta: 'Read more', href: newsPath(lead) as Href, photo: newsCoverUrl(lead, 1280) }] : [],
    compare ? [howtoSlide(compare, 'Compared side by side', 'Read the comparison')] : [],
    essential ? [howtoSlide(essential, 'Before you go', 'Read the how-to')] : [],
    another ? [howtoSlide(another, HOWTO_GROUPS.find((g) => g.id === another.group)?.title ?? 'Travel how-to', 'Read the how-to')] : [],
  ]);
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
        <CitySection title="Latest news" note="What changed for travellers recently." more={{ href: '/resources/news', label: 'View all' }}>
          <NewsTiles posts={NEWS.filter((n) => n !== lead).slice(0, 3)} />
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
        <CitySection title="Handy tools" note="Live advisories, visas, delays and more." more={{ href: '/resources/tools', label: 'View all' }}>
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
