import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ToolCards } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { ExploreTabs } from '@/components/explore-ui';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { LearnTiles } from '@/components/learn-tiles';
import { NewsTiles, newsCoverUrl } from '@/components/news-ui';
import { Chip, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { NEWS, NEWS_TAGS, newsDate, newsPath, type NewsTag } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { learnCover } from '@/lib/rewards-learn';
import { HOWTO_GROUPS, howtoById, howtoPath, TRAVEL_HOWTOS } from '@/lib/travel-howtos';

const SLIDE_COMPARE = 'sports-gear-by-airline';
const SLIDE_HOWTO = 'travel-insurance';

type Show = 'all' | 'howtos' | 'compare' | 'news';
const SHOWS: { value: Show; label: string }[] = [
  { value: 'all', label: 'Home' },
  { value: 'howtos', label: 'How-tos' },
  { value: 'compare', label: 'Compare airlines' },
  { value: 'news', label: 'News' },
];

/**
 * Discover → Resources: our travel how-tos, airline comparisons and dated travel news in one place.
 * Home (the default) has a slider (the newest news post, the newest comparison, a how-to everyone needs),
 * then the latest news and each group, leaving out what the slider shows (one photo, one place). The chips
 * narrow it to one kind (?show=news etc.).
 */
export default function ResourcesScreen() {
  const params = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<Show>(SHOWS.some((s) => s.value === params.show) ? (params.show as Show) : 'all');
  const [tag, setTag] = useState<NewsTag | null>(null);
  usePageMeta({
    title: 'Travel resources: how-tos, airline comparisons and news',
    description: 'Short, visual travel how-tos, side-by-side airline comparisons (bag fees, legroom, basic economy, Wi-Fi) and dated travel news, checked against official sources.',
  });
  const howtoGroups = HOWTO_GROUPS.filter((g) => g.id !== 'compare');
  const compare = HOWTO_GROUPS.find((g) => g.id === 'compare')!;
  const news = tag ? NEWS.filter((n) => n.tags.includes(tag)) : NEWS;
  const home = show === 'all';
  const lead = NEWS[0];
  const newest = howtoById(SLIDE_COMPARE);
  const essential = howtoById(SLIDE_HOWTO);
  const skip = new Set(home ? [SLIDE_COMPARE, SLIDE_HOWTO] : []);
  const slides: Slide[] = [
    ...(lead ? [{ key: `news-${lead.id}`, kicker: `Travel news · ${newsDate(lead)}`, title: lead.title, sub: lead.summary, cta: 'Read more', href: newsPath(lead) as Href, photo: newsCoverUrl(lead, 1280) }] : []),
    ...(newest ? [{ key: `guide-${newest.id}`, kicker: 'New comparison', title: newest.title, sub: newest.blurb, cta: 'Read the comparison', href: howtoPath(newest) as Href, photo: learnCover(newest, 1280) }] : []),
    ...(essential ? [{ key: `guide-${essential.id}`, kicker: 'Before you go', title: essential.title, sub: essential.blurb, cta: 'Read the how-to', href: howtoPath(essential) as Href, photo: learnCover(essential, 1280) }] : []),
  ];

  return (
    <Screen>
      <ExploreTabs
        active="resources"
        intro="How-tos, airline comparisons and travel news, checked against official sources."
        sub={
          <Row>
            {SHOWS.map((s) => (
              <Chip key={s.value} label={s.label} selected={show === s.value} onPress={() => setShow(s.value)} />
            ))}
          </Row>
        }
      />
      <View style={{ gap: Spacing.five }}>
        {home ? <HomeSlider slides={slides} /> : null}
        {home ? (
          <CitySection title="Latest news" note="What changed for travellers recently." more={{ href: '/resources?show=news', label: 'All news' }}>
            <NewsTiles posts={NEWS.slice(1, 4)} />
          </CitySection>
        ) : null}
        {show === 'news' ? (
          <View style={{ gap: Spacing.four }}>
            <Row>
              <Chip label="All topics" selected={!tag} onPress={() => setTag(null)} />
              {(Object.keys(NEWS_TAGS) as NewsTag[]).map((t) => (
                <Chip key={t} label={NEWS_TAGS[t]} selected={tag === t} onPress={() => setTag(t)} />
              ))}
            </Row>
            <NewsTiles posts={news} />
          </View>
        ) : null}
        {show === 'all' || show === 'compare' ? (
          <CitySection title={compare.title} note={compare.note}>
            <LearnTiles base="/how-to" guides={TRAVEL_HOWTOS.filter((h) => h.group === 'compare' && !skip.has(h.id))} />
          </CitySection>
        ) : null}
        {show === 'all' || show === 'howtos'
          ? howtoGroups.map((grp) => (
              <CitySection key={grp.id} title={grp.title} note={grp.note}>
                <LearnTiles base="/how-to" guides={TRAVEL_HOWTOS.filter((h) => h.group === grp.id && !skip.has(h.id))} />
              </CitySection>
            ))
          : null}
        {show === 'all' ? (
          <CitySection title="Handy tools" note="Quick help while you plan.">
            <ToolCards
              items={[
                { href: '/how-to/currency', icon: 'shuffle', title: 'Currency converter', note: 'What a price abroad is in your own money.' },
                { href: '/documents', icon: 'lock', title: 'Travel documents', note: 'Passport expiry and traveller numbers, kept private.' },
                { href: '/rewards/learn', icon: 'wallet', title: 'Points how-tos', note: 'Getting more from points and miles.' },
              ]}
            />
          </CitySection>
        ) : null}
      </View>
    </Screen>
  );
}
