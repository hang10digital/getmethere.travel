import type { Href } from 'expo-router';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { BonusCard } from '@/components/bonus-card';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { LearnTiles } from '@/components/learn-tiles';
import { newsCoverUrl, NewsTiles } from '@/components/news-ui';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { CARD_GUIDES, cardGuideHref, cardName } from '@/lib/card-guides';
import { CARD_OFFERS, currentOffer, shortDate } from '@/lib/card-offers';
import { NEWS, newsDate, newsPath } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { partnerOf, rewardsById } from '@/lib/rewards';
import { learnCover, LEARN } from '@/lib/rewards-learn';
import { BANK_SHORT } from '@/lib/rewards-overviews';
import { airlinePhoto } from '@/lib/airline-guide';
import { freshNews, mixSlides, turn } from '@/lib/slide-rules';
import { BONUSES_CHECKED, liveBonuses } from '@/lib/transfer-bonuses';
import { CARDS } from '@/lib/wallet';

/**
 * Explore → Rewards → Home, the page Rewards opens on: what's new in points and miles. A slider that
 * refreshes itself daily (slide-rules.ts): the live transfer bonuses ending soonest, a card offer with a
 * deadline, recent points news and a points how-to taking turns; then the same as rows, the
 * biggest welcome offers, a door to every Rewards tab and the beginner how-tos. Everything on it comes
 * from data refreshed in the weekly slot (transfer-bonuses.ts, card-offers.ts, news-data.ts), so the page
 * keeps itself current: ended bonuses and stale offers drop off on their own.
 */

const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/thumb';
// Photos used nowhere else on the site (one photo, one place).
const PLANE = `${COMMONS}/d/db/Sunset_and_wing_of_a_airplane.jpg/1280px-Sunset_and_wing_of_a_airplane.jpg`;
const HOTEL = `${COMMONS}/2/25/Hotel_Room_Bed_(40144499253).jpg/1280px-Hotel_Room_Bed_(40144499253).jpg`;
const LOBBY = `${COMMONS}/7/77/Lobby_Hotel_Polonia_Warszawa.JPG/1280px-Lobby_Hotel_Polonia_Warszawa.JPG`;
const JET = `${COMMONS}/f/f8/Sunset_on_a_Jet_Plane_(15634331688).jpg/1280px-Sunset_on_a_Jet_Plane_(15634331688).jpg`;

/** Big welcome offers worth a look, in this order (only ones with a fresh checked offer show). */
const TOP_OFFERS = ['chase-sapphire-preferred', 'capital-one-venture-x', 'amex-gold', 'chase-sapphire-reserve', 'amex-platinum', 'delta-reserve', 'world-of-hyatt', 'alaska-atmos-summit', 'united-explorer'];

const DOORS: ToolLink[] = [
  { href: '/rewards/airlines', icon: 'plane', title: 'Airline programs', note: 'Earning, status and good uses for each airline’s miles.' },
  { href: '/rewards/hotels', icon: 'bed', title: 'Hotel programs', note: 'Free nights, status and what points are worth.' },
  { href: '/rewards/cards', icon: 'wallet', title: 'Credit cards', note: 'Every travel card side by side, with current offers.' },
  { href: '/rewards/transfers', icon: 'shuffle', title: 'Transfer chart', note: 'Which card points move where, and at what ratio.' },
  { href: '/rewards/bonuses', icon: 'gift', title: 'Transfer bonuses', note: 'Bonuses on now, and how often each comes round.' },
  { href: '/rewards/sweet-spots', icon: 'lightbulb', title: 'Sweet spots', note: 'Awards that cost far fewer points than you’d expect.' },
  { href: '/rewards/learn', icon: 'info', title: 'Points how-tos', note: 'From the basics to stopovers and status matches.' },
  { href: '/rewards/tools', icon: 'sliders', title: 'Points tools', note: 'Award value, transfer and status calculators.' },
];

const START_HERE = ['basics', 'transfers', 'award-seats'];

/** An airline program's own plane photo (its first airline), when we have one. */
function airlineOf(programId: string): string | undefined {
  const code = rewardsById(programId)?.airlines?.[0];
  return code ? airlinePhoto(code)?.url : undefined;
}

export default function RewardsHomeScreen() {
  usePageMeta({
    title: 'Points and miles: new offers, transfer bonuses and news',
    description: 'What’s new in travel rewards: transfer bonuses on now, card welcome offers with a deadline, points and miles news, and guides to every program.',
  });
  const bonuses = liveBonuses();
  const ending = CARD_GUIDES.filter((g) => CARD_OFFERS[g.id]?.ends && currentOffer(g.id)).sort((a, b) => CARD_OFFERS[a.id]!.ends!.localeCompare(CARD_OFFERS[b.id]!.ends!));
  const top = TOP_OFFERS.map((id) => CARD_GUIDES.find((g) => g.id === id)).filter((g): g is (typeof CARD_GUIDES)[number] => !!g && !!currentOffer(g.id) && !ending.includes(g));
  const allNews = NEWS.filter((n) => n.tags.includes('rewards'));
  const newsSlid = freshNews(allNews, 30).slice(0, 1);
  const news = allNews.filter((n) => !newsSlid.includes(n));
  const offerSlid = turn(ending.slice(0, 3), 1, 8);
  const learnSlid = turn(LEARN.filter((g) => !START_HERE.includes(g.id)), 1, 10);
  const starters = START_HERE.map((id) => LEARN.find((g) => g.id === id)).filter((g) => !!g);

  const slides: Slide[] = mixSlides([
    bonuses.slice(0, 2).map((b): Slide => {
      const p = partnerOf(b.to);
      const hotel = rewardsById(b.to)?.kind === 'hotel';
      return {
        key: `bonus-${b.from}-${b.to}`,
        kicker: `Transfer bonus · ends ${shortDate(b.ends)}`,
        title: `+${b.bonus}% from ${BANK_SHORT[b.from]} to ${p.name}`,
        sub: b.note ?? `Move ${BANK_SHORT[b.from]} points to ${p.name} and get ${b.bonus}% more.`,
        cta: 'See every bonus',
        href: '/rewards/bonuses',
        // The partner airline's own plane where we have it, so two bonuses never share a photo.
        photo: (!hotel && airlineOf(b.to)) || (hotel ? HOTEL : PLANE),
      };
    }),
    offerSlid.map((g): Slide => {
      const o = currentOffer(g.id)!;
      const card = CARDS.find((c) => c.id === g.id);
      return {
        key: `offer-${g.id}`,
        kicker: `Card offer · ends ${shortDate(o.ends!)}`,
        title: `${card ? cardName(card) : g.id}: ${o.upTo ? 'up to ' : ''}${o.bonus}`,
        sub: `${o.spend[0].toUpperCase()}${o.spend.slice(1)}. ${g.bestFor}`,
        cta: 'Read the card guide',
        href: cardGuideHref(g.id),
        photo: g.kind === 'hotel' ? LOBBY : JET,
      };
    }),
    newsSlid.map(
      (n): Slide => ({
        key: `news-${n.id}`,
        kicker: `Points news · ${newsDate(n)}`,
        title: n.title,
        sub: n.summary,
        cta: 'Read more',
        href: newsPath(n) as Href,
        photo: newsCoverUrl(n, 1280),
      }),
    ),
    learnSlid.map((g): Slide => ({ key: `learn-${g.id}`, kicker: 'Points how-to', title: g.title, sub: g.blurb, cta: 'Read the how-to', href: `/rewards/learn/${g.id}` as Href, photo: learnCover(g, 1280) })),
  ]);

  return (
    <Screen>
      <RewardsTabs active="home" intro="What’s new in points and miles: bonuses on now, card offers with a deadline and the latest news. Checked every week." />

      <HomeSlider slides={slides} />

      <CitySection title="Transfer bonuses on now" note={`Extra points for moving bank points to a partner. Checked ${shortDate(BONUSES_CHECKED)}.`} more={{ href: '/rewards/bonuses', label: 'View all' }}>
        {bonuses.length ? (
          <Grid minWidth={260} max={3} rowGap={Spacing.three}>
            {bonuses.map((b) => (
              <BonusCard key={`${b.from}-${b.to}`} b={b} />
            ))}
          </Grid>
        ) : (
          <ThemedText themeColor="textSecondary">No transfer bonuses are on right now. They come round a few times a year.</ThemedText>
        )}
      </CitySection>

      {ending.some((g) => !offerSlid.includes(g)) ? (
        <CitySection title="Card offers with a deadline" note="Welcome offers the issuer says end on a set date. Soonest first." more={{ href: '/rewards/cards', label: 'View all' }}>
          <CardGuideTiles guides={ending.filter((g) => !offerSlid.includes(g))} offers />
        </CitySection>
      ) : null}

      {top.length ? (
        <CitySection title="Big welcome offers right now" note="Offers change every few weeks. Each shows the day we checked it." more={{ href: '/rewards/cards', label: 'Compare cards' }}>
          <CardGuideTiles guides={top.slice(0, 6)} offers />
        </CitySection>
      ) : null}

      {news.length ? (
        <CitySection title="Points and miles news" note="New partners, program changes and what to do about them." more={{ href: '/resources/news', label: 'All travel news' }}>
          <NewsTiles posts={news} max={3} />
        </CitySection>
      ) : null}

      <CitySection title="Explore rewards" note="Guides, charts and tools for every part of points and miles.">
        <ToolCards items={DOORS} max={4} />
      </CitySection>

      <CitySection title="New to points? Start here" more={{ href: '/rewards/learn', label: 'All points how-tos' }}>
        <LearnTiles guides={starters} />
      </CitySection>
    </Screen>
  );
}
